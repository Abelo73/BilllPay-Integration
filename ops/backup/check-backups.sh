#!/usr/bin/env bash
# Watchdog: alerts if a backup failed, has not succeeded for 26 hours, or its file has gone missing.
# Run hourly by its own timer, so it still works when the database or the app is down.
#   ./ops/backup/check-backups.sh          check and alert when something is wrong (at most once every 6 hours)
#   ./ops/backup/check-backups.sh --test   send a test alert now, to prove the channel works
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"
load_config

MAX_AGE_HOURS="${BACKUP_MAX_AGE_HOURS:-26}"
if [ "${1:-}" = "--test" ]; then
  "$HERE/notify.sh" "Sodo Gebeya backup alert test: alerts are working ($(date -u +%FT%TZ))"
  exit 0
fi

PROBLEMS=()
now_epoch="$(date -u +%s)"
KINDS="db"
[ -n "${BACKUP_MEDIA_VOLUME:-}" ] && KINDS="db media"  # media is checked only when it is set up
for kind in $KINDS; do
  f="$BACKUP_DIR/status-$kind.json"
  if [ ! -f "$f" ]; then
    PROBLEMS+=("$kind: no backup has ever run")
    continue
  fi
  status="$(sed -n 's/.*"status": *"\([^"]*\)".*/\1/p' "$f")"
  last_ok="$(sed -n 's/.*"last_success_utc": *"\([^"]*\)".*/\1/p' "$f")"
  if [ "$status" != "ok" ]; then
    PROBLEMS+=("$kind: last run failed")
  fi
  if [ -z "$last_ok" ]; then
    PROBLEMS+=("$kind: no successful backup recorded")
  else
    ok_epoch="$(date -u -d "$last_ok" +%s 2>/dev/null || echo 0)"
    age_h=$(( (now_epoch - ok_epoch) / 3600 ))
    [ "$age_h" -le "$MAX_AGE_HOURS" ] || PROBLEMS+=("$kind: last good backup is ${age_h}h old (limit ${MAX_AGE_HOURS}h)")
  fi
  file="$(sed -n 's/.*"file": *"\([^"]*\)".*/\1/p' "$f")"
  if [ -n "$file" ] && ! find "$BACKUP_DIR/$kind" -name "$file" -print -quit 2>/dev/null | grep -q .; then
    PROBLEMS+=("$kind: the file $file is missing from the backup folder")
  fi
done

if [ "${#PROBLEMS[@]}" -eq 0 ]; then
  log "all backups OK"
  exit 0
fi

MSG="Sodo Gebeya BACKUP PROBLEM: $(IFS='; '; echo "${PROBLEMS[*]}")"
log "$MSG"
# Alert at most every 6 hours while the problem lasts.
MARK="$BACKUP_DIR/.last-alert"
if [ ! -f "$MARK" ] || [ $(( now_epoch - $(stat -c %Y "$MARK") )) -ge 21600 ]; then
  "$HERE/notify.sh" "$MSG"
  touch "$MARK"
fi
exit 1
