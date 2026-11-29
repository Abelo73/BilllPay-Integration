#!/usr/bin/env bash
# Picks up one "Backup now" request from the admin page and runs it. Run every 2 minutes by its timer.
# It only ever claims a PENDING request, so two runners cannot take the same one.
#   ./ops/backup/backup-runner.sh   (no request waiting: exits quietly)
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"
load_config

PG="$(pg_container)" || exit 1
psql_in() { docker exec -i "$PG" sh -c 'psql -At -F"|" -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'; }

# Claim the oldest pending request (atomically marks it RUNNING).
# WITH ... SELECT so psql prints only the row, not the "UPDATE n" command tag.
CLAIM="$(psql_in <<SQL 2>/dev/null
with c as (
  update backup_requests set status = 'RUNNING'
  where id = (select id from backup_requests where status = 'PENDING' order by requested_at limit 1 for update skip locked)
  returning id, kind
) select id, kind from c;
SQL
)"
[ -n "$CLAIM" ] || exit 0
ID="${CLAIM%%|*}"; KIND="${CLAIM#*|}"
log "Running requested $KIND backup #$ID"

case "$KIND" in
  DB) "$HERE/backup-db.sh" ;;
  MEDIA) "$HERE/backup-media.sh" --full ;;
  *) log "unknown kind $KIND"; false ;;
esac
RC=$?

RESULT=DONE; [ "$RC" = 0 ] || RESULT=FAILED
psql_in <<SQL >/dev/null 2>&1 || log "could not mark request #$ID as $RESULT"
update backup_requests set status = '$RESULT', finished_at = now() where id = $ID;
SQL
log "Request #$ID $RESULT"
exit "$RC"
