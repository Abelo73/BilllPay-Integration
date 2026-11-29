# Backup plan (Sodo Gebeya)

Written 29 Nov 2026. Scripts: `ops/backup/`. Tested end to end by `ops/backup/tests/e2e-backup-restore.sh`
(proof: [restore-drill-proof-2026-11-29.txt](restore-drill-proof-2026-11-29.txt)).

## What must be recoverable

| Thing | Where it lives | Backed up by | Notes |
|---|---|---|---|
| Database (users, shops, listings, chats, orders, payments, refunds, sign-in history) | Postgres container, volume `pgdata` | `backup-db.sh`, daily and before each deploy | Custom-format dump, encrypted |
| Photos and uploaded files (product, shop, pro, job photos; CV files) | SeaweedFS volume `mediadata` | `backup-media.sh`, weekly full + daily increments | Encrypted |
| Config and secrets | `.env` on the server, the passphrase file | **Not automated on purpose.** Keep a copy in a password manager | See "Secrets" below |
| Admin settings (features, fees, areas, banners) | inside the database | database backup | |
| Email, SMS and consent data | database (`users`, `notification_prefs`, `sms_messages`) | database backup | |
| Code | git (`dev` branch, GitHub or the server's git) | git | Not a backup of data |

## How it runs

- **Daily 23:30 UTC (02:30 Addis)**: `sodo-backup-db.timer` runs `backup-db.sh`, then `backup-media.sh`.
- **Every 2 minutes**: `sodo-backup-runner.timer` picks up a "Backup now" request from Admin → Backups.
- **Hourly**: `sodo-backup-check.timer` runs `check-backups.sh`. It alerts if a backup failed, is older than 26 hours, or its file is missing. It alerts at most every 6 hours while a problem lasts.
- **Before every deploy**: `deploy/deploy-server.sh deploy` runs `backup-db.sh` with tag `pre-deploy`. If the backup fails, the deploy stops and nothing changes.

Each backup is:
1. dumped (`pg_dump -Fc`), then read back with `pg_restore -l`;
2. encrypted with AES-256 (openssl, PBKDF2, 200 000 iterations) using the passphrase file;
3. decrypted again and read back, to prove the encrypted copy is good;
4. checksummed (SHA-256 sidecar file), and the checksum is checked again;
5. recorded in `status-db.json` (and in the `backup_runs` table when migration V54 is applied);
6. pruned by the retention rules, then copied off the server if a target is configured.

A backup that fails any step is deleted, the status file says FAILED, and an alert is sent.

## Retention

| Rule | Keeps |
|---|---|
| Database daily | newest backup of each of the last **7** days |
| Database weekly | newest backup of each of the last **4** ISO weeks |
| Database monthly | newest backup of each of the last **3** months |
| Pre-deploy (tagged) | all pre-deploy copies from the last **30** days |
| Media | the newest **4** weekly chains. A chain is one full archive plus its increments; a whole chain is removed, never part of one |

Dry run: `BACKUP_PRUNE=dry-run` in the config, or `backup-db.sh --dry-run`. The default is to prune.

**Deviation from the brief:** media keeps 4 weekly chains rather than 7 daily copies. A daily copy of photos would need a full archive of every day, or a long chain of increments, and a missing link breaks the chain. Four weeks of complete chains is the simpler, safer rule. Tell me if you want daily media copies instead.

## Where the copies live

Default: `BACKUP_DIR` on the server's own disk. **That is not enough.** If the server is lost, the backups go with it.

**Off-server copy is not set up yet. This is a decision for you.** The script copies to `BACKUP_OFFSITE_TARGET` (an rsync destination). Options:

| Option | Cost (approx.) | Effort | Notes |
|---|---|---|---|
| Another small VPS with SSH | a few USD/month | S | Simplest. Keep it in a different provider or country if possible |
| An external disk at home, copied by hand weekly | 0 | S | Good for a small team; must be done manually |
| Cloud object storage (Backblaze B2, Wasabi, etc.) | low | M | Needs an rclone setup; not implemented |

Until one is chosen, the watchdog reports the copy as "not configured", and the backups exist only on the server.

## Secrets

- The passphrase file (`BACKUP_PASSPHRASE_FILE`) is needed to open every backup. **Lose it and the backups are unreadable.** Keep a copy in a password manager, not on the server.
- `.env` is not in git. Keep a copy of it in the password manager too. Losing `JWT_SECRET` logs everyone out; losing `POSTGRES_PASSWORD` stops the database from starting with the existing data.
- Do not paste the passphrase or `.env` into chat, a ticket or a screenshot.

## Alerts

- Telegram: a separate ops bot and chat (`BACKUP_ALERT_TELEGRAM_*`), not the shop's customer channel.
- Email: `BACKUP_ALERT_EMAIL` with the shop's SMTP settings.
- Test: `ops/backup/check-backups.sh --test`.

## Admin page

Admin → **Backups and exports** (ADMIN only, including the CSV exports):
- last database and photo backup, with OK/FAILED and time, and a warning if the last good one is older than 26 hours;
- list of the last 30 runs;
- **Backup now** (queues a request; the runner picks it up within 2 minutes; one at a time);
- CSV exports: users, sellers and shops, listings. Passwords, tokens and lock fields are never exported. The files contain personal data.

## Installing on the server (not done yet)

Nothing has been installed on the production server. Steps, once you say go:

1. `git push` this branch to the server and merge it (not to `main` from here).
2. `mkdir -p ~/.config/sodo-backup` and copy `ops/backup/backup.env.example` there; fill it in; `chmod 600`.
3. Create the passphrase file (`openssl rand -base64 48 > ...`); `chmod 600`; save a copy in the password manager.
4. `sudo cp ops/backup/systemd/*.{service,timer} /etc/systemd/system/` (adjust paths and user if needed), `sudo systemctl daemon-reload`, then `sudo systemctl enable --now sodo-backup-db.timer sodo-backup-check.timer sodo-backup-runner.timer`.
5. Apply migration V54 (`backup_runs`, `backup_requests`) through the normal deploy. It is not run anywhere yet.
6. Run `ops/backup/backup-db.sh` once by hand and read `status-db.json`. Then `check-backups.sh --test`.
7. Do a restore drill (see RESTORE_GUIDE.md) and save its output.

## Known gaps

- Off-server copy: not chosen.
- Media daily copies: not implemented (see deviation above).
- The `ExecStartPost` in `sodo-backup-db.service` runs the media backup only if the database backup succeeded. If the database backup fails, the media backup is skipped that night, and the watchdog reports the database failure.
- The e2e test runs against Postgres 16 in Docker and a demo seed, not the server's real data volume.
