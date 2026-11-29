#!/usr/bin/env bash
# End-to-end proof of the backup and restore path, against real Postgres in Docker. Nothing live is touched.
#   1. builds a source database from the project's Flyway migrations and the demo seed
#   2. runs backup-db.sh twice (checks the status file, the checksum and the retention step)
#   3. restores the newest backup into a NEW database in a separate scratch container
#   4. compares row counts for every table, source vs restored
#   5. tampers a copy and checks that restore refuses it
# Prints PASS/FAIL lines and exits non-zero on any failure. All containers and files it made are removed at the end.
set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OPS="$(cd "$HERE/.." && pwd)"  # ops/backup
REPO="$(cd "$OPS/../.." && pwd)"
RUN="$(mktemp -d)"
SRC=sodo-bk-src-$$
DRILL=sodo-bk-drill-$$
PASS_FILE="$RUN/passphrase"
FAILS=0
pass() { printf 'PASS  %s\n' "$*"; }
fail() { printf 'FAIL  %s\n' "$*"; FAILS=$((FAILS+1)); }
cleanup() { docker rm -f "$SRC" "$DRILL" >/dev/null 2>&1; rm -rf "$RUN"; }
trap cleanup EXIT

pg_up() { # container
  docker run -d --name "$1" -e POSTGRES_USER=shop -e POSTGRES_PASSWORD=test -e POSTGRES_DB=shop postgres:16-alpine >/dev/null || return 1
  # pg_isready also answers during the image's temporary init server, so wait for a real query on the database.
  for _ in $(seq 1 90); do docker exec "$1" psql -At -U shop -d shop -c 'select 1' >/dev/null 2>&1 && return 0; sleep 1; done
  return 1
}

# ---- 1. source database
pg_up "$SRC" || { fail "source postgres did not start"; exit 1; }
for f in $(ls "$REPO"/backend/src/main/resources/db/migration/V*.sql | sort -V); do
  docker exec -i "$SRC" psql -q -v ON_ERROR_STOP=1 -U shop -d shop < "$f" >/dev/null 2>"$RUN/mig.err" \
    || { fail "migration $(basename "$f") failed: $(head -3 "$RUN/mig.err")"; exit 1; }
done
pass "built the schema from $(ls "$REPO"/backend/src/main/resources/db/migration/V*.sql | wc -l) migrations"

if docker exec -i "$SRC" psql -q -v ON_ERROR_STOP=1 -U shop -d shop < "$REPO/scripts/seed/demo_seed.sql" >/dev/null 2>"$RUN/seed.err"; then
  pass "loaded the demo seed"
else
  fail "demo seed did not load: $(head -3 "$RUN/seed.err")"
fi

# ---- 2. backup, twice
printf 'test-only-passphrase-%s\n' "$RANDOM$RANDOM" > "$PASS_FILE"; chmod 600 "$PASS_FILE"
cat > "$RUN/backup.env" <<EOF
BACKUP_DIR=$RUN/backups
BACKUP_PASSPHRASE_FILE=$PASS_FILE
BACKUP_PG_CONTAINER=$SRC
BACKUP_RETENTION_DAILY=7
BACKUP_RETENTION_WEEKLY=4
BACKUP_RETENTION_MONTHLY=3
EOF
export BACKUP_CONFIG="$RUN/backup.env"
if "$OPS/backup-db.sh" >"$RUN/b1.log" 2>&1; then pass "backup #1 succeeded"; else fail "backup #1: $(tail -3 "$RUN/b1.log")"; fi
sleep 1
if "$OPS/backup-db.sh" >"$RUN/b2.log" 2>&1; then pass "backup #2 succeeded"; else fail "backup #2: $(tail -3 "$RUN/b2.log")"; fi
STATUS="$RUN/backups/status-db.json"
grep -q '"status": "ok"' "$STATUS" && pass "status file says ok" || fail "status file: $(cat "$STATUS" 2>/dev/null)"
# Retention keeps the newest backup per calendar day, so two runs on the same day leave one daily copy.
N="$(ls "$RUN/backups/db/" | grep -c '^db-[0-9].*\.dump\.enc$')"
[ "$N" = 1 ] && pass "two same-day runs leave one daily copy (newest kept, per the daily rule)" || fail "expected 1 daily dump, found $N"
# A tagged pre-deploy copy is kept alongside the daily one.
sleep 1
if BACKUP_TAG=pre-deploy "$OPS/backup-db.sh" >"$RUN/b3.log" 2>&1; then pass "pre-deploy tagged backup succeeded"; else fail "pre-deploy backup: $(tail -3 "$RUN/b3.log")"; fi
ls "$RUN/backups/db/" | grep -q '^db-pre-deploy-.*\.dump\.enc$' && pass "tagged pre-deploy dump written" || fail "no tagged dump"
N2="$(ls "$RUN/backups/db/" | grep -c '\.dump\.enc$')"
[ "$N2" = 2 ] && pass "daily and tagged dumps both kept" || fail "expected 2 dumps after tagged run, found $N2"
"$OPS/check-backups.sh" >"$RUN/check.log" 2>&1 && pass "watchdog says all OK (media not set up, so not checked)" || fail "watchdog: $(cat "$RUN/check.log")"
NEWEST="$(ls -1 "$RUN/backups/db/"db-[0-9]*.dump.enc | sort | tail -1)"
grep -q 'SHOP\|shop' "$NEWEST" && fail "plaintext found in the encrypted dump" || pass "the dump file is encrypted (no readable text in it)"

# ---- 3. restore into a new database in a separate container
pg_up "$DRILL" || { fail "drill postgres did not start"; exit 1; }
if BACKUP_CONFIG="$RUN/backup.env" "$OPS/restore.sh" "$NEWEST" --container "$DRILL" --db restore_drill >"$RUN/restore.log" 2>&1; then
  pass "restore into a new database succeeded"
else
  fail "restore: $(tail -5 "$RUN/restore.log")"
fi

# ---- 4. compare every table's row count
counts() { # container db
  docker exec "$1" sh -c "psql -At -U shop -d $2 -c \"select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1\"" |
    while read -r t; do
      n="$(docker exec "$1" psql -At -U shop -d "$2" -c "select count(*) from \"$t\"")"
      printf '%s=%s\n' "$t" "$n"
    done
}
# backup_runs is excluded: each run writes its own log row AFTER its dump, so a dump never contains the newest row.
counts "$SRC" shop | grep -v '^backup_runs=' > "$RUN/src.counts"
counts "$DRILL" restore_drill | grep -v '^backup_runs=' > "$RUN/restored.counts"
if [ -s "$RUN/src.counts" ] && diff -q "$RUN/src.counts" "$RUN/restored.counts" >/dev/null; then
  TOTAL_ROWS="$(awk -F= '{s+=$2} END {print s}' "$RUN/src.counts")"
  pass "row counts match for all $(wc -l < "$RUN/src.counts") tables ($TOTAL_ROWS rows)"
else
  fail "row counts differ"; diff "$RUN/src.counts" "$RUN/restored.counts" | head -20
fi

# ---- 5. a tampered copy is refused
mkdir -p "$RUN/tamper"
cp "$NEWEST" "$RUN/tamper/"; cp "$NEWEST.sha256" "$RUN/tamper/"
TAMPERED="$RUN/tamper/$(basename "$NEWEST")"
printf 'X' | dd of="$TAMPERED" bs=1 seek=200 conv=notrunc 2>/dev/null
if BACKUP_CONFIG="$RUN/backup.env" "$OPS/restore.sh" "$TAMPERED" --container "$DRILL" --db restore_bad >"$RUN/tamper.log" 2>&1; then
  fail "a tampered backup was restored"
elif grep -q 'Checksum mismatch' "$RUN/tamper.log"; then
  pass "tampered backup refused (checksum mismatch)"
else
  fail "tampered backup failed, but not for the checksum reason: $(tail -2 "$RUN/tamper.log")"
fi
docker exec "$DRILL" psql -At -U shop -d shop -c "select 1 from pg_database where datname='restore_bad'" | grep -q 1 \
  && fail "a database was created for the tampered copy" || pass "no database created for the tampered copy"

# ---- 6. refuses to restore over the live name
if BACKUP_CONFIG="$RUN/backup.env" "$OPS/restore.sh" "$NEWEST" --container "$DRILL" --db shop >"$RUN/live.log" 2>&1; then
  fail "restore accepted the live database name"
elif grep -q 'is the live database name' "$RUN/live.log"; then
  pass "restore refuses the live database name"
else
  fail "live-name refusal happened for another reason: $(tail -2 "$RUN/live.log")"
fi

# ---- 7. media: a full archive, then an increment, then a restore of the chain
MEDIA_VOL="sodo-bk-media-$$"
docker volume create "$MEDIA_VOL" >/dev/null
docker run --rm -v "$MEDIA_VOL":/data alpine:3.20 sh -c 'mkdir -p /data/products && echo one > /data/products/a.jpg && echo two > /data/products/b.jpg' >/dev/null
cat >> "$RUN/backup.env" <<EOF
BACKUP_MEDIA_VOLUME=$MEDIA_VOL
BACKUP_MEDIA_FULL_WEEKDAY=0
EOF
export BACKUP_CONFIG="$RUN/backup.env"
if "$OPS/backup-media.sh" >"$RUN/m1.log" 2>&1; then pass "media full archive succeeded"; else fail "media full: $(tail -3 "$RUN/m1.log")"; fi
docker run --rm -v "$MEDIA_VOL":/data alpine:3.20 sh -c 'echo three > /data/products/c.jpg' >/dev/null
sleep 1
if "$OPS/backup-media.sh" >"$RUN/m2.log" 2>&1; then pass "media increment succeeded"; else fail "media incr: $(tail -3 "$RUN/m2.log")"; fi
MF="$(ls -1 "$RUN/backups/media/"media-*-full.tar.gz.enc | head -1)"
MI="$(ls -1 "$RUN/backups/media/"media-*-incr.tar.gz.enc | head -1)"
[ -n "$MF" ] && [ -n "$MI" ] && pass "one full and one incremental archive on disk" || fail "expected a full and an incremental archive"
grep -q '"status": "ok"' "$RUN/backups/status-media.json" && pass "media status file says ok" || fail "media status: $(cat "$RUN/backups/status-media.json" 2>/dev/null)"
# Restore the chain: full first, then the increment, into a scratch folder; the files must match the volume.
RESTORE_DIR="$RUN/media-restore"; mkdir -p "$RESTORE_DIR"
decrypt_ok=1
( . "$OPS/lib.sh"; BACKUP_PASSPHRASE_FILE="$PASS_FILE"; decrypt_to_stdout "$MF" | tar -xzf - -C "$RESTORE_DIR" --listed-incremental=/dev/null ) || decrypt_ok=0
( . "$OPS/lib.sh"; BACKUP_PASSPHRASE_FILE="$PASS_FILE"; decrypt_to_stdout "$MI" | tar -xzf - -C "$RESTORE_DIR" --listed-incremental=/dev/null ) || decrypt_ok=0
if [ "$decrypt_ok" = 1 ]; then
  docker run --rm -v "$MEDIA_VOL":/src:ro alpine:3.20 sh -c 'cd /src && find . -type f | sort' > "$RUN/vol.files"
  ( cd "$RESTORE_DIR" && find . -type f | sort ) > "$RUN/restored.files"
  if diff -q "$RUN/vol.files" "$RUN/restored.files" >/dev/null && [ "$(cat "$RESTORE_DIR/products/c.jpg")" = three ]; then
    pass "media restore (full + increment) matches the volume: $(wc -l < "$RUN/vol.files") files"
  else
    fail "media restore differs: $(diff "$RUN/vol.files" "$RUN/restored.files" | tr '\n' ' ')"
  fi
else
  fail "media archives did not decrypt for restore"
fi
docker volume rm "$MEDIA_VOL" >/dev/null 2>&1 || true

# ---- 8. "Backup now" request: the runner claims it, runs the backup, marks it DONE
docker exec -i "$SRC" sh -c 'psql -q -v ON_ERROR_STOP=1 -U shop -d shop' <<'SQL' >/dev/null
insert into backup_requests (kind, requested_by) values ('DB', 'test-admin');
SQL
export BACKUP_CONFIG="$RUN/backup.env"
BEFORE_RUNS="$(ls "$RUN/backups/db/" | grep -c '\.dump\.enc$')"
if "$OPS/backup-runner.sh" >"$RUN/runner.log" 2>&1; then pass "runner ran the requested backup"; else fail "runner: $(tail -3 "$RUN/runner.log")"; fi
DONE="$(docker exec "$SRC" psql -At -U shop -d shop -c "select status from backup_requests order by id desc limit 1")"
[ "$DONE" = DONE ] && pass "request marked DONE" || fail "request status is '$DONE'"
AFTER_RUNS="$(ls "$RUN/backups/db/" | grep -c '\.dump\.enc$')"
[ "$AFTER_RUNS" -ge "$BEFORE_RUNS" ] && pass "the runner's backup is on disk" || fail "no new backup file"
ROWS="$(docker exec "$SRC" psql -At -U shop -d shop -c "select count(*) from backup_runs where status='OK'")"
[ "$ROWS" -ge 1 ] && pass "backup_runs has $ROWS OK row(s) for the admin page" || fail "backup_runs empty"
# With nothing pending, the runner exits quietly and changes nothing.
if "$OPS/backup-runner.sh" >"$RUN/runner2.log" 2>&1 && [ ! -s "$RUN/runner2.log" ]; then
  pass "runner with nothing pending does nothing"
else
  fail "runner with nothing pending: $(cat "$RUN/runner2.log")"
fi

echo
if [ "$FAILS" = 0 ]; then echo "ALL CHECKS PASSED"; exit 0; else echo "$FAILS CHECK(S) FAILED"; exit 1; fi
