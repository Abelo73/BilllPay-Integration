#!/usr/bin/env bash
# Restores an encrypted database backup into a NEW database. It never overwrites the live database.
#
#   ./ops/backup/restore.sh <db-....dump.enc> [--container <postgres container>] [--db <new name>]
#
# Defaults: the Postgres container of BACKUP_COMPOSE_PROJECT, and a new database named restore_<timestamp>.
# Steps: check the checksum, decrypt, read the archive back, create the empty database, restore, then print row counts.
# Putting the data back into the live database is a manual, reviewed step; see docs/ops-recovery-2026-11-29/ops/RESTORE_GUIDE.md.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"

FILE=""; CONTAINER=""; NEWDB=""
while [ $# -gt 0 ]; do
  case "$1" in
    --container) CONTAINER="$2"; shift 2 ;;
    --db) NEWDB="$2"; shift 2 ;;
    -*) die "unknown option $1" ;;
    *) FILE="$1"; shift ;;
  esac
done
[ -n "$FILE" ] && [ -f "$FILE" ] || die "usage: restore.sh <db-....dump.enc> [--container X] [--db NAME]"

load_config
[ -n "$CONTAINER" ] && export BACKUP_PG_CONTAINER="$CONTAINER"
PG="$(pg_container)"
NEWDB="${NEWDB:-restore_$(date -u +%Y%m%d_%H%M%S)}"
[[ "$NEWDB" =~ ^[a-z][a-z0-9_]{0,40}$ ]] || die "database name must be lowercase letters, digits and _ (got $NEWDB)"

# Refuse to touch the live database name.
LIVE="$(docker exec "$PG" sh -c 'printf %s "$POSTGRES_DB"')"
[ "$NEWDB" != "$LIVE" ] || die "$NEWDB is the live database name. Pick another with --db."

if [ -f "$FILE.sha256" ]; then
  log "Checking checksum"
  verify_sidecar "$FILE"
else
  die "no checksum file next to the backup ($FILE.sha256): refusing to restore an unverified copy"
fi

EXISTS="$(docker exec "$PG" sh -c "psql -At -U \"\$POSTGRES_USER\" -d postgres -c \"select 1 from pg_database where datname='$NEWDB'\"")"
[ -z "$EXISTS" ] || die "database $NEWDB already exists; choose another --db name"

log "Creating empty database $NEWDB in $PG"
docker exec "$PG" sh -c "psql -q -v ON_ERROR_STOP=1 -U \"\$POSTGRES_USER\" -d postgres -c 'create database $NEWDB'"

log "Restoring (this can take a few minutes)"
decrypt_to_stdout "$FILE" | docker exec -i "$PG" sh -c \
  "pg_restore --no-owner --no-privileges --exit-on-error -U \"\$POSTGRES_USER\" -d $NEWDB" \
  || die "restore failed; the empty database $NEWDB is left in place for inspection (drop it when done)"

log "Restored into $NEWDB. Row counts:"
docker exec "$PG" sh -c "psql -At -U \"\$POSTGRES_USER\" -d $NEWDB -c \"select 'users='||count(*) from users\"" || true
docker exec "$PG" sh -c "psql -At -U \"\$POSTGRES_USER\" -d $NEWDB -c \"select 'orders='||count(*) from orders\"" || true
docker exec "$PG" sh -c "psql -At -U \"\$POSTGRES_USER\" -d $NEWDB -c \"select 'products='||count(*) from products\"" || true
log "Done. Live database untouched: $LIVE"
