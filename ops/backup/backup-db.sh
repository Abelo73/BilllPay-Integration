#!/usr/bin/env bash
# Dumps the Sodo Gebeya database, encrypts it, checksums it, reads it back to prove it is a valid dump,
# writes the status file, prunes old copies (retention.py) and copies off the server when configured.
#
#   ./ops/backup/backup-db.sh             one backup now (used by the daily timer and before deploys)
#   ./ops/backup/backup-db.sh --dry-run   show what would be pruned, do not prune
#
# Never overwrites an existing backup: every file name has a time stamp.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"

load_config
DRY=""
[ "${1:-}" = "--dry-run" ] && DRY="dry-run"
PRUNE="$(BACKUP_PRUNE="${DRY:-${BACKUP_PRUNE:-apply}}" prune_mode)"

OUT_DIR="$BACKUP_DIR/db"
mkdir -p "$OUT_DIR"; chmod 700 "$OUT_DIR"
# One backup at a time (the timer and a manual run must not collide).
exec 9>"$BACKUP_DIR/.lock-db"
flock -n 9 || die "another database backup is running"
TS="$(date -u +%Y%m%d-%H%M%S)"
TAG="${BACKUP_TAG:-}"   # e.g. pre-deploy: these are kept longer (see retention.py)
FINAL="$OUT_DIR/db-${TAG:+$TAG-}$TS.dump.enc"
TMP="$OUT_DIR/.partial-$TS.dump"
# Never overwrite: if the name is taken (should not happen with the lock), stop rather than replace a backup.
[ ! -e "$FINAL" ] || die "$(basename "$FINAL") already exists; refusing to overwrite it"

fail() {
  local msg="$1"
  rm -f "$TMP" "$FINAL" "$FINAL.sha256"
  write_status db "failed" "$msg"
  [ -x "$HERE/notify.sh" ] && "$HERE/notify.sh" "Sodo Gebeya DB backup FAILED: $msg" || true
  die "$msg"
}
trap 'fail "backup stopped unexpectedly (line $LINENO)"' ERR

PG="$(pg_container)"
log "Dumping database from container $PG"
# pg_dump in custom format: compressed, restorable with pg_restore selectively.
docker exec -i "$PG" sh -c 'pg_dump -Fc --no-owner --no-privileges -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$TMP"
[ -s "$TMP" ] || fail "the dump is empty"

# Read the raw dump back: pg_restore -l parses the table of contents. A truncated or corrupt dump fails here.
docker exec -i "$PG" pg_restore -l < "$TMP" >/dev/null 2>&1 || fail "the dump does not read back as a valid pg_dump archive"

encrypt_to "$TMP" "$FINAL"
rm -f "$TMP"
# Decrypt the whole encrypted file and read the archive back. This proves the passphrase works and the stored copy is valid.
decrypt_to_stdout "$FINAL" | docker exec -i "$PG" pg_restore -l >/dev/null 2>&1 \
  || fail "the encrypted copy does not decrypt back to a valid dump"
sha_sidecar "$FINAL"
verify_sidecar "$FINAL"
BYTES="$(stat -c %s "$FINAL")"
SHA="$(cut -d' ' -f1 < "$FINAL.sha256")"
log "Saved $(basename "$FINAL") ($BYTES bytes)"

# Record it in the database as well (the admin Backups page reads this table). Best effort: the status file is the record that counts.
docker exec -i "$PG" sh -c 'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' >/dev/null 2>&1 <<SQL || log "note: backup_runs not written (table missing until migration V54 is applied); status file still updated"
insert into backup_runs (kind, status, file_name, bytes, sha256, finished_at)
values ('DB', 'OK', '$(basename "$FINAL")', $BYTES, '$SHA', now());
SQL

write_status db "ok" "database backup written and verified" "$FINAL" "$SHA" "$BYTES"

# Retention applies to the DB folder only (media has its own folder and chain rule).
python3 "$HERE/retention.py" "$OUT_DIR" --daily "$BACKUP_RETENTION_DAILY" --weekly "$BACKUP_RETENTION_WEEKLY" \
  --monthly "$BACKUP_RETENTION_MONTHLY" --tagged-days "${BACKUP_KEEP_TAGGED_DAYS:-30}" $PRUNE

offsite_copy
log "Done"
