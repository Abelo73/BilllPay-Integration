#!/usr/bin/env bash
# Backs up the photo and file store (SeaweedFS data volume) as a weekly full archive plus daily increments.
# Each archive is encrypted and checksummed like the database backup. Run it from the daily timer.
#
#   ./ops/backup/backup-media.sh           full on Sundays (UTC) or when no chain exists yet, increment otherwise
#   ./ops/backup/backup-media.sh --full    force a new full archive (starts a new chain)
#
# Restoring: decrypt the full archive, extract it, then each increment of the same chain in date order.
# See docs/ops-recovery-2026-11-29/ops/RESTORE_GUIDE.md.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"

load_config
: "${BACKUP_MEDIA_VOLUME:?Set BACKUP_MEDIA_VOLUME to the docker volume holding the photos (e.g. billpay-staging_mediadata)}"
docker volume inspect "$BACKUP_MEDIA_VOLUME" >/dev/null 2>&1 || die "volume $BACKUP_MEDIA_VOLUME does not exist"

OUT_DIR="$BACKUP_DIR/media"
STATE="$BACKUP_DIR/media-state"
mkdir -p "$OUT_DIR" "$STATE"; chmod 700 "$OUT_DIR" "$STATE"
SNAR="$STATE/media.snar"
SNAR_BEFORE="$STATE/media.snar.before"

KIND="incr"
if [ "${1:-}" = "--full" ] || [ "$(date -u +%u)" = "${BACKUP_MEDIA_FULL_WEEKDAY:-7}" ] || [ ! -f "$SNAR" ]; then KIND="full"; fi

TS="$(date -u +%Y%m%d-%H%M%S)"
TMP="$OUT_DIR/.partial-$TS.tar.gz"
FINAL="$OUT_DIR/media-$TS-$KIND.tar.gz.enc"

# Keep the snapshot state from before this run, so a failed run can be undone.
if [ "$KIND" = "full" ]; then rm -f "$SNAR" "$SNAR_BEFORE"; else cp -f "$SNAR" "$SNAR_BEFORE"; fi

fail() {
  local msg="$1"
  rm -f "$TMP" "$FINAL" "$FINAL.sha256"
  # Undo the snapshot change so the next run does not skip files that were never archived.
  if [ -f "$SNAR_BEFORE" ]; then mv -f "$SNAR_BEFORE" "$SNAR"; else rm -f "$SNAR"; fi
  write_status media "failed" "media backup failed: $msg"
  [ -x "$HERE/notify.sh" ] && "$HERE/notify.sh" "Sodo Gebeya media backup FAILED: $msg" || true
  die "$msg"
}
trap 'fail "stopped unexpectedly (line $LINENO)"' ERR

log "Media $KIND archive from volume $BACKUP_MEDIA_VOLUME (mounted read-only)"
# GNU tar is needed for --listed-incremental; the alpine image installs it on each run.
docker run --rm \
  -v "$BACKUP_MEDIA_VOLUME":/src:ro \
  -v "$STATE":/state \
  alpine:3.20 sh -c 'apk add --no-cache -q tar && tar -C /src -czf - --listed-incremental=/state/media.snar .' \
  > "$TMP" || fail "tar in the container failed"
[ -s "$TMP" ] || fail "the media archive is empty"

encrypt_to "$TMP" "$FINAL"
rm -f "$TMP"
# Decrypt and list the whole archive: proves the stored copy is complete and the passphrase works.
decrypt_to_stdout "$FINAL" | tar -tzf - >/dev/null 2>&1 || fail "the encrypted media archive does not list back"
sha_sidecar "$FINAL"
verify_sidecar "$FINAL"
BYTES="$(stat -c %s "$FINAL")"
SHA="$(cut -d' ' -f1 < "$FINAL.sha256")"
rm -f "$SNAR_BEFORE"
log "Saved $(basename "$FINAL") ($BYTES bytes)"

write_status media "ok" "media $KIND archive written and verified" "$FINAL" "$SHA" "$BYTES"

PRUNE="$(prune_mode)"
python3 "$HERE/retention.py" "$OUT_DIR" --media-chains "$BACKUP_MEDIA_FULL_CHAINS" $PRUNE
log "Done"
