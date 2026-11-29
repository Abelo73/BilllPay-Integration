# Restore guide (Sodo Gebeya)

Read this before you need it. Restores are slow and careful by design: they never overwrite the live database.

## Find the backup

```bash
ls -lt ~/sodo-backups/db/ | head        # the newest database backups (name: db-YYYYmmdd-HHMMSS.dump.enc)
cat ~/sodo-backups/status-db.json       # the last run: OK/FAILED, file name, checksum
```
Pick the file you want. Tagged `db-pre-deploy-…` files are from just before a release.

## 1. Check the copy (always do this first)

```bash
cd ~/billpay
BACKUP_CONFIG=~/.config/sodo-backup/backup.env ./ops/backup/restore.sh ~/sodo-backups/db/db-YYYYmmdd-HHMMSS.dump.enc --db restore_check
```
This checks the checksum, decrypts the file, creates a **new** database named `restore_check`, restores into it, and prints row counts for users, orders and products. It does not touch the live database.

If it says `Checksum mismatch`, the copy is damaged: use an older one.

## 2. Compare

Compare the row counts with what you expect (roughly the same as the live database for a backup from the same day). Log in to Admin with a restored copy only through a separate test server, never the live one.

## 3. Put the data back (manual, reviewed, rare)

Only do this when the live data is lost or wrong and you have decided which copy to use. Each step is deliberate.

1. Stop the backend so nothing writes: `./deploy/deploy-server.sh stop` (this stops the shop only, not Blink).
2. Take a fresh backup of the current state, even if it is damaged: `./ops/backup/backup-db.sh`.
3. Rename the damaged database rather than dropping it: `ALTER DATABASE shop RENAME TO shop_damaged_<date>;` (run inside the Postgres container as the owner, after step 1 has been checked).
4. Rename the restored copy to the live name: `ALTER DATABASE restore_check RENAME TO shop;`
5. Start the shop: `./deploy/deploy-server.sh deploy` (this will make another pre-deploy backup first; that is fine).
6. Check the site, a login, an order, a photo. Keep `shop_damaged_<date>` for at least 7 days.

Do not delete the damaged database until the restored one has been used for a day.

## Photos and files (media)

Media archives are a full archive plus increments, in order.

```bash
cd ~/sodo-backups/media
# 1. the full archive of the chain
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass file:$HOME/.config/sodo-backup/passphrase -in media-<full>.tar.gz.enc | tar -xzf - -C /restore/media
# 2. each increment of the same chain, oldest first
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass file:$HOME/.config/sodo-backup/passphrase -in media-<incr>.tar.gz.enc | tar -xzf - -C /restore/media --listed-incremental=/dev/null
```
Restore into an empty folder first and compare file lists. Copying back into the SeaweedFS volume is a manual step, done with the photo service stopped.

## Practice (do this once a quarter)

The e2e test in `ops/backup/tests/e2e-backup-restore.sh` does the whole path in Docker on the laptop. Run it after any change to the backup scripts. The last passing output is in [restore-drill-proof-2026-11-29.txt](restore-drill-proof-2026-11-29.txt).

On the server, do step 1 of the restore above at least monthly, with the newest backup. A backup that has never been restored does not count.
