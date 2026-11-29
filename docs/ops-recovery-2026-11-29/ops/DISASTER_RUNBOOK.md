# Disaster runbook (Sodo Gebeya)

One page. Work top to bottom for the case you are in. Keep a phone copy.

**Who:** Abel (developer and operator). Telegram/email alerts go to the ops channel set in `backup.env`.

## 0. First five minutes, any case

1. Note the time and what you saw. Do not change anything yet.
2. Check the site: `curl -sI https://sodogebeya.blinkethio.com | head -1`
3. Check the server: `./deploy/deploy-server.sh status`
4. Check the last backup: `cat ~/sodo-backups/status-db.json`

## 1. Site is down (502, blank page)

- If the containers are stopped: `./deploy/deploy-server.sh logs` for the reason; then `./deploy/deploy-server.sh deploy` to start with the current code.
- If Blink's Caddy is down: check `docker ps` for the `edge` network and Blink's staging deploy. Blink is not touched by the shop scripts.
- If the server is unreachable: check the provider's panel, then the reboot option. Then step 6.

## 2. Bad release (site works, but something is broken after a deploy)

**Roll back the code first:**
```bash
cd ~/billpay
git log --oneline -5                       # find the last good commit
git checkout <good-commit> -- .            # or: git reset --hard <good-commit> (only if you are sure nothing else is unsaved)
./deploy/deploy-server.sh deploy
```

**Only if the database change itself broke things** (for example a migration that removed or changed data):
1. Stop the shop: `./deploy/deploy-server.sh stop`.
2. Restore the **pre-deploy** copy into a new database, following RESTORE_GUIDE.md step 1 and step 3. The pre-deploy file name starts with `db-pre-deploy-`.
3. Migrations cannot be undone by the code rollback. Do not roll the code back to a version that is older than the schema without checking the migration files first.

## 3. Corrupted or wrong data (someone or something changed the database)

1. Stop writes: `./deploy/deploy-server.sh stop`.
2. Take a backup of the current state: `./ops/backup/backup-db.sh`.
3. Find the last good copy from before the problem (`ls ~/sodo-backups/db/`).
4. Restore it into a new database and compare (RESTORE_GUIDE.md steps 1–2).
5. Decide, with the copy in front of you, whether to put the data back (RESTORE_GUIDE.md step 3).

## 4. Accidental delete (a product, a shop, a user)

- Deleted a product or shop by mistake: restore the latest copy into `restore_check`, find the row, and copy only that row back by hand (`insert ... select` into the live table). Do not put the whole copy back for one row.
- Deleted photos: restore the media chain into an empty folder and copy only the missing files back.

## 5. Server lost (disk failure, provider deletes it, account locked)

1. Get a new server (same size or bigger). Install Docker and Git.
2. Get the code: `git clone` the repo (from GitHub or the other server copy).
3. Get the **off-server backup** (this is why it matters). If no off-server copy exists, the last backups are lost and you start from what the shop still has (sellers may have the data in their phones; say so to users).
4. Copy `.env` from the password manager into the repo folder (`chmod 600`).
5. Copy the passphrase from the password manager to `~/.config/sodo-backup/passphrase` (`chmod 600`).
6. `./deploy/deploy-server.sh deploy`, then restore the database (RESTORE_GUIDE.md), then restore the photos.
7. Point the domain's DNS record at the new server IP. Tell Blink's Caddy setup (see deploy/README.md) to include the shop again.

## 6. Backups are failing (watchdog alert)

1. `cat ~/sodo-backups/status-db.json` and read the message.
2. Common causes: the database container is down (`docker ps`); the disk is full (`df -h ~/sodo-backups`); the passphrase file is missing or not 600.
3. Run once by hand: `./ops/backup/backup-db.sh`. If it works, the alert was an old failure: check `check-backups.sh`.
4. Do not turn retention off to make room. Free disk space by removing old files **only** after `./ops/backup/retention.py ~/sodo-backups/db --apply` has been run once and shows what goes.

## 7. Leaked or compromised secret

- `JWT_SECRET`: change it in `.env`, `./deploy/deploy-server.sh deploy`. Everyone is signed out.
- `ADMIN_PASSWORD` or a staff account: reset in Admin → Staff accounts; check sign-in history.
- BillPay or SMS/email keys: rotate at the provider, update `.env`, deploy.
- Passphrase: make a new passphrase and keep old backups until they expire; note the change in the password manager.

## 8. Contacts to have ready

- Hosting provider support and the account owner.
- BillPay support (payments).
- SMS and email providers (AfroMessage, Brevo).
- The domain registrar (DNS).

## After any incident

Write three lines in `docs/daily/` or the audit file: what happened, what was done, what changed to stop it happening again.
