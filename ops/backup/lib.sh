#!/usr/bin/env bash
# Shared helpers for the Sodo Gebeya backup scripts. Sourced, not run directly.
# Secrets come from the config file or the environment; nothing secret is printed.

OPS_BACKUP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

log() { printf '[backup %s] %s\n' "$(date -u +%FT%TZ)" "$*"; }
die() { printf '[backup %s] ERROR: %s\n' "$(date -u +%FT%TZ)" "$*" >&2; exit 1; }

# Loads backup.env (path in BACKUP_CONFIG, default ~/.config/sodo-backup/backup.env).
# Values already set in the environment win over the file.
load_config() {
  local cfg="${BACKUP_CONFIG:-$HOME/.config/sodo-backup/backup.env}"
  if [ -f "$cfg" ]; then
    # shellcheck disable=SC1090
    set -a; . "$cfg"; set +a
  fi
  : "${BACKUP_DIR:?Set BACKUP_DIR (where backups are written), see backup.env.example}"
  : "${BACKUP_PASSPHRASE_FILE:?Set BACKUP_PASSPHRASE_FILE (a file with the encryption passphrase, chmod 600)}"
  [ -r "$BACKUP_PASSPHRASE_FILE" ] || die "Cannot read BACKUP_PASSPHRASE_FILE"
  local mode; mode="$(stat -c %a "$BACKUP_PASSPHRASE_FILE")"
  case "$mode" in 400|600) ;; *) die "BACKUP_PASSPHRASE_FILE must be chmod 600 (it is $mode)" ;; esac
  mkdir -p "$BACKUP_DIR"; chmod 700 "$BACKUP_DIR"
  BACKUP_RETENTION_DAILY="${BACKUP_RETENTION_DAILY:-7}"
  BACKUP_RETENTION_WEEKLY="${BACKUP_RETENTION_WEEKLY:-4}"
  BACKUP_RETENTION_MONTHLY="${BACKUP_RETENTION_MONTHLY:-3}"
  BACKUP_MEDIA_FULL_CHAINS="${BACKUP_MEDIA_FULL_CHAINS:-4}"
}

# Writes a status file the admin page and the watchdog read. One file per kind (db, media). Never contains secrets.
write_status() { # kind status message [file] [sha256] [bytes]
  local kind="$1" status="$2" message="$3" file="${4:-}" sha="${5:-}" bytes="${6:-0}"
  local path="$BACKUP_DIR/status-$kind.json"
  local now; now="$(date -u +%FT%TZ)"
  local prev_ok=""
  [ -f "$path" ] && prev_ok="$(sed -n 's/.*"last_success_utc": *"\([^"]*\)".*/\1/p' "$path")"
  if [ "$status" = "ok" ]; then prev_ok="$now"; fi
  printf '{\n  "kind": "%s",\n  "status": "%s",\n  "message": "%s",\n  "last_run_utc": "%s",\n  "last_success_utc": "%s",\n  "file": "%s",\n  "sha256": "%s",\n  "bytes": %s\n}\n' \
    "$kind" "$status" "$(printf '%s' "$message" | tr -d '"\\' )" "$now" "$prev_ok" "$(basename "${file:-}")" "$sha" "$bytes" \
    > "$path.tmp"
  mv "$path.tmp" "$path"
}

# Retention is applied unless BACKUP_PRUNE=dry-run (or the script got --dry-run).
prune_mode() { [ "${BACKUP_PRUNE:-apply}" = "dry-run" ] && echo "" || echo "--apply"; }

# Finds the running Postgres container of a compose project (no port has to be open on the host).
pg_container() {
  if [ -n "${BACKUP_PG_CONTAINER:-}" ]; then printf '%s' "$BACKUP_PG_CONTAINER"; return; fi
  : "${BACKUP_COMPOSE_PROJECT:?Set BACKUP_COMPOSE_PROJECT or BACKUP_PG_CONTAINER}"
  local id
  id="$(docker ps -q --filter "label=com.docker.compose.project=$BACKUP_COMPOSE_PROJECT" \
                          --filter "label=com.docker.compose.service=postgres" | head -1)"
  [ -n "$id" ] || die "No running postgres container in compose project $BACKUP_COMPOSE_PROJECT"
  printf '%s' "$id"
}

encrypt_to() { # plain_path out_path
  openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass "file:$BACKUP_PASSPHRASE_FILE" -in "$1" -out "$2"
}

decrypt_to_stdout() { # enc_path
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass "file:$BACKUP_PASSPHRASE_FILE" -in "$1"
}

sha_sidecar() { # file -> writes file.sha256
  ( cd "$(dirname "$1")" && sha256sum "$(basename "$1")" > "$(basename "$1").sha256" )
}

verify_sidecar() { # file
  ( cd "$(dirname "$1")" && sha256sum --check --status "$(basename "$1").sha256" ) || die "Checksum mismatch for $1"
}

# Copies the backup folders to the off-server target when one is configured (rsync over SSH or a mounted folder).
offsite_copy() {
  [ -n "${BACKUP_OFFSITE_TARGET:-}" ] || { log "Off-server copy: not configured (BACKUP_OFFSITE_TARGET is empty)"; return 0; }
  command -v rsync >/dev/null || die "rsync is needed for the off-server copy"
  rsync -a --partial --timeout=300 "$BACKUP_DIR/" "$BACKUP_OFFSITE_TARGET/"
  log "Copied to the off-server target"
}
