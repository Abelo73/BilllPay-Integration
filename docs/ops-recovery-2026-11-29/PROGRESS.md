# Progress: Sodo Gebeya operations and recovery

Updated: 29 Nov 2026. Branch: `ops/backups-recovery` (worktree `sodo-gebeya-ops`, from `dev` at ce6ee2d). Not pushed. Not merged.
Time available: 1–2 hours a day.

## Phase status

| Phase | Status | Notes |
|---|---|---|
| 0 Recon | done | Reported 29 Nov |
| 1 Backups and recovery | **done in code and tests; not installed on the server** | e2e drill passes (27 checks). Needs: off-server copy chosen, timers installed, migration V54 applied |
| 2 Audit | done (report written) | `docs/ops-recovery-2026-11-29/audit/2026-11-29.md`. No security fixes made yet; waiting for your choice |
| 3 Email | plan done; **not built** | `docs/ops-recovery-2026-11-29/ops/EMAIL_PLAN.md`. Waiting for vendor (Brevo or Resend) and sending domain |
| 4 Call the seller | plan only, as asked | `docs/ops-recovery-2026-11-29/PLAN_CALL_SELLER.md`. Waiting for your choice (recommended: option A) |

## Done

- Backup scripts: `ops/backup/` (db, media, restore, drill, retention, watchdog, alerts, "Backup now" runner). Tests: 7 retention unit tests, 5 CSV unit tests, e2e drill (27 checks, all pass).
- Retention: 7 daily, 4 weekly, 3 monthly; tagged pre-deploy copies kept 30 days; media 4 weekly chains. Dry-run available.
- Pre-deploy backup in `deploy/deploy-server.sh deploy`; the deploy stops if the backup fails.
- Admin → Backups and exports (ADMIN only): status, Backup now, CSV exports (users, sellers, listings; no password or lock fields). Backend: `backend/.../backup/BackupAdminController.java`, migration `V54__backup_runs.sql` (not applied anywhere). Frontend: `frontend/src/pages/admin/backups.tsx`. Type check passes; not run in a browser yet.
- Security: `/api/admin/backups/**` and `/api/admin/exports/**` are ADMIN-only (`SecurityConfig`).
- Docs: `docs/ops-recovery-2026-11-29/ops/BACKUP_PLAN.md`, `RESTORE_GUIDE.md`, `DISASTER_RUNBOOK.md`, proof `restore-drill-proof-2026-11-29.txt`.

## Open decisions (yours)

1. **Off-server backup location** (required before the backups count as safe).
2. **Email vendor** (Brevo recommended) and **sending domain**.
3. **Audit fixes**: order of S3 (nginx forwarded header), S1 (default secrets), S2 (default admin password). Each goes on its own branch with a test.
4. **Call the seller**: option A now?
5. Media backup: 4 weekly chains instead of 7 daily (deviation, explained in the plan).
6. Go-ahead to apply migration V54 and install the timers on the server.

## Not done (and why)

- Nothing was installed or changed on the production server. No migrations were run anywhere except a scratch test database.
- Email code: waits for the vendor choice.
- Security fixes: waits for your choice of order.
- Browser test of the Backups page: not done.

## Next steps

1. Your answers to the open decisions above.
2. On the server (after your go-ahead): install timers, apply V54, run one backup, check the Backups page.
3. Fix S3 on its own branch with a test.
