#!/usr/bin/env bash
# Sends one alert line to Telegram and/or email. Used by the backup scripts and check-backups.sh.
#   ./ops/backup/notify.sh "text of the alert"
# Configured in backup.env: BACKUP_ALERT_TELEGRAM_TOKEN + BACKUP_ALERT_TELEGRAM_CHAT_ID, and/or
# BACKUP_ALERT_EMAIL with SMTP_HOST, SMTP_PORT, MAIL_USERNAME, MAIL_PASSWORD. Nothing is sent if neither is set.
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"
load_config 2>/dev/null || true

MSG="${1:-Sodo Gebeya backup alert}"
SENT=0

if [ -n "${BACKUP_ALERT_TELEGRAM_TOKEN:-}" ] && [ -n "${BACKUP_ALERT_TELEGRAM_CHAT_ID:-}" ]; then
  # The token goes in the URL, so keep it out of the command line output: curl -sS prints only the status.
  if curl -sS -o /dev/null -w '%{http_code}' --max-time 20 \
      "https://api.telegram.org/bot${BACKUP_ALERT_TELEGRAM_TOKEN}/sendMessage" \
      --data-urlencode "chat_id=${BACKUP_ALERT_TELEGRAM_CHAT_ID}" \
      --data-urlencode "text=${MSG}" | grep -q '^200$'; then
    SENT=1; log "alert sent to Telegram"
  else
    log "alert to Telegram FAILED"
  fi
fi

if [ -n "${BACKUP_ALERT_EMAIL:-}" ] && [ -n "${SMTP_HOST:-}" ]; then
  MAIL_FROM_ADDR="${MAIL_FROM:-backups@localhost}"
  # Address in MAIL_FROM is "Name <addr>"; extract the address for SMTP.
  FROM_ADDR="$(printf '%s' "$MAIL_FROM_ADDR" | sed -n 's/.*<\(.*\)>.*/\1/p')"; FROM_ADDR="${FROM_ADDR:-$MAIL_FROM_ADDR}"
  TMP="$(mktemp)"
  {
    printf 'From: Sodo Gebeya backups <%s>\r\n' "$FROM_ADDR"
    printf 'To: %s\r\n' "$BACKUP_ALERT_EMAIL"
    printf 'Subject: Sodo Gebeya backup alert\r\n'
    printf 'Content-Type: text/plain; charset=UTF-8\r\n\r\n'
    printf '%s\r\n' "$MSG"
  } > "$TMP"
  if curl -sS --max-time 30 --url "smtp://${SMTP_HOST}:${SMTP_PORT:-587}" --ssl-reqd \
       --user "${MAIL_USERNAME:-}:${MAIL_PASSWORD:-}" \
       --mail-from "$FROM_ADDR" --mail-rcpt "$BACKUP_ALERT_EMAIL" --upload-file "$TMP" >/dev/null 2>&1; then
    SENT=1; log "alert sent by email"
  else
    log "alert by email FAILED"
  fi
  rm -f "$TMP"
fi

[ "$SENT" = 1 ] || log "no alert channel configured or both failed: $MSG"
exit 0
