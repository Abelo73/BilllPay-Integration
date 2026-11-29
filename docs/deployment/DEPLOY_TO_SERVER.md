# Deploy Sodo Gebeya to the server: step by step

Written 29 Nov 2026. Read it from top to bottom once before you start. Nothing here runs by itself: each step is a
command you run and check.

## 0. What is going out

Two branches, both based on `dev` (commit `ce6ee2d`):

| Branch | What it adds | Migrations |
|---|---|---|
| `feat/social-links` (6 commits) | Social links with one username + Instagram (`sodogebeya7`), phone number in footer, calls switch, support chat (customer and admin), in-app voice calls (off by default) | `V55__support_chat.sql` |
| `ops/backups-recovery` (7 commits) | Encrypted backups, restore drill, Backups page for admins, CSV exports, pre-deploy backup in the deploy script | `V54__backup_runs.sql` |

Both are **not** yet merged into `dev`, and they both touch the admin menu and routes. Merge them into one release branch
first (step 2), so the server gets one tested build.

Migrations are additive (new tables only). Old code ignores the new tables, so rolling the code back is safe.

## 1. Check the server is ready

From your laptop:

```bash
ssh blink@188.245.91.56
cd ~/billpay
git status                 # must be clean: no edits on the server
git log --oneline -3       # what is running now
cat deploy/.deployed | tail -3
./deploy/deploy-server.sh status
free -h                    # the server is shared with Blink: check memory first
df -h /                    # check disk space
```

If `git status` shows changes on the server, stop and find out what they are before you deploy. The deploy uses `git push`
and will refuse to overwrite them.

Check `.env` on the server (do not paste its values anywhere):

```bash
grep -E '^(BILLPAY_MODE|APP_PUBLIC_BASE_URL)=' .env
```

`BILLPAY_MODE` must be `SANDBOX` (the script refuses LIVE). Payments are an open question (see the status report), so do
not change it during this deploy.

## 2. Make one release branch on your laptop

```bash
cd /home/abel-adisu/Desktop/Projects/sodo-gebeya-social      # the feature worktree
git switch -c release/2026-11-29
git merge --no-ff ops/backups-recovery -m "Merge backups and recovery into release"
# If there are conflicts in frontend/src/pages/admin/routes.tsx or layout.tsx, keep BOTH sides:
# the Backups page and the Support chats page both belong in the menu.
```

Then run the checks **on the merged branch**:

```bash
cd backend && ./mvnw -o -q test          # the whole backend suite (takes a while)
cd ../frontend && ./node_modules/.bin/tsc -p tsconfig.app.json --noEmit && ./node_modules/.bin/vite build
node --experimental-strip-types --test tests/social-links.test.ts tests/interests-core.test.ts
cd .. && ops/backup/tests/e2e-backup-restore.sh    # the restore drill; the merge brings ops/ in (needs Docker)
```

If a test fails, do not deploy. Tell me which one.

Do **not** push this branch to GitHub `main`. The server is updated from its own `main` checkout, as in step 4.

## 3. Take a backup first (before anything changes)

On the server:

```bash
cd ~/billpay
./deploy/deploy-server.sh backup
ls -lh ~/billpay-backups | tail -3
```

The new deploy script also makes a backup before it deploys, but only once the backup timers are installed. Take this one
by hand now.

## 4. Send the code to the server

From your laptop, on the release branch (this pushes to the **server's** `main`, which is the deploy target; it is not
GitHub):

```bash
git push ssh://blink@188.245.91.56/home/blink/billpay release/2026-11-29:main
```

The server repo is set to accept this (`receive.denyCurrentBranch updateInstead`). Check on the server:

```bash
cd ~/billpay && git log --oneline -3
```

The top commit must be your merge.

## 5. Optional settings (only if you want them now)

These have safe defaults. Skip them for this deploy unless you have decided:

| Setting | Default | When to set it |
|---|---|---|
| `APP_CALLS_TURN_URL`, `APP_CALLS_TURN_USERNAME`, `APP_CALLS_TURN_CREDENTIAL` | empty | Only after a TURN server exists (calls over mobile networks need it). Leave empty now |
| `APP_CALLS_STUN_URLS` | Google STUN | Change only if you run your own STUN |
| `BACKUP_*` (backup config) | not installed | Step 8, after you choose the off-server location |

Calls stay **off** until you switch them on in Admin → Features → Calls.

## 6. Deploy

```bash
cd ~/billpay
./deploy/deploy-server.sh deploy
```

What this does, in order: checks `.env`, makes sure the Caddy network exists, makes a `pre-deploy` backup (if the backup
config is installed), builds the images, starts the containers, waits until the shop answers. Flyway runs V54 and V55 on
the backend's first start.

It takes several minutes. Do not stop it halfway. If it fails, it prints the reason; read it before retrying.

## 7. Check it works

```bash
./deploy/deploy-server.sh status          # all containers up, memory per container
./deploy/deploy-server.sh logs            # Ctrl+C to stop; look for ERROR lines
curl -sI https://sodogebeya.blinkethio.com | head -1      # expect HTTP/2 200
```

In the browser (phone and laptop):

1. Home page loads. The footer shows the Instagram link (`sodogebeya7`). Facebook, Telegram, TikTok, WhatsApp stay hidden
   until you switch them on.
2. Sign in as a customer. Footer → **Contact Sodo Gebeya** opens `/support`. Send a message.
3. Sign in to Admin (`/admin`). **Support chats** shows the message. Reply. The customer sees it.
4. Admin → **Features**: groups **Social media** and **Calls** appear. Calls is still off.
5. Admin → **Backups** (after step 8): status shows.

If any check fails, stop and send me the output of `deploy-server.sh logs`.

## 8. Install the backup timers (separate step, after your decisions)

Needs two decisions from you first: the off-server copy location (`BACKUP_OFFSITE_TARGET`) and the passphrase.
The full steps are in `docs/ops-recovery-2026-11-29/ops/BACKUP_PLAN.md` ("Installing on the server"). In short:

1. Copy `ops/backup/backup.env.example` to `~/.config/sodo-backup/backup.env` and fill it in. `chmod 600`.
2. Create the passphrase file `~/.config/sodo-backup/passphrase`. `chmod 600`. Keep a copy in your password manager.
3. Install and start the three timers (`sodo-backup-db`, `sodo-backup-check`, `sodo-backup-runner`) from `ops/backup/systemd/`.
4. Run `./ops/backup/backup-db.sh` once by hand. Then `./ops/backup/check-backups.sh --test`.

## 9. If something goes wrong: roll back

Code rollback (safe, because the migrations only add tables):

```bash
cd ~/billpay
git log --oneline -5                      # find the commit before your merge
git checkout <previous-commit> -- .       # or the commit you want
./deploy/deploy-server.sh deploy
```

Database rollback: only if the data itself is wrong. Follow `docs/ops-recovery-2026-11-29/ops/DISASTER_RUNBOOK.md`
section 2 (restore the `db-pre-deploy-...` copy into a new database first, never over the live one).

Stop the shop without deleting anything: `./deploy/deploy-server.sh stop`.

## 10. Known gaps to know about before you deploy

- **Rate-limit bypass (audit S3) is not fixed.** Deploying does not fix it. The one-line nginx fix is on the list.
- **Default secrets (audit S1)** are still used if an environment variable is missing. Check every value in `.env` is set.
- **Calls** have not been tested on two real phones, and no TURN server exists yet.
- **Payments status** is still unresolved (live or off). Keep `BILLPAY_MODE=SANDBOX`.
- **The server is shared with Blink.** The shop's deploy does not touch Blink, but memory is limited (about 2 GB for the shop).

## Who to ask

- Something unclear in this guide: ask me before you run the command.
- A command prints an error: send me the exact text and the output of `./deploy/deploy-server.sh logs`.
