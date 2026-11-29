-- Backup history and "Backup now" requests (Admin -> Backups). Written by ops/backup scripts and read by the admin page.
-- Not personal data itself: no passwords, tokens or message content are stored here.

CREATE TABLE backup_runs (
    id          BIGSERIAL PRIMARY KEY,
    kind        TEXT NOT NULL CHECK (kind IN ('DB', 'MEDIA')),
    status      TEXT NOT NULL CHECK (status IN ('OK', 'FAILED')),
    file_name   TEXT,
    bytes       BIGINT NOT NULL DEFAULT 0,
    sha256      TEXT,
    message     TEXT,
    finished_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX backup_runs_finished_idx ON backup_runs (finished_at DESC);

-- A staff member asks for a backup from the admin page. The host runner (ops/backup/backup-runner.sh) picks it up.
CREATE TABLE backup_requests (
    id           BIGSERIAL PRIMARY KEY,
    kind         TEXT NOT NULL DEFAULT 'DB' CHECK (kind IN ('DB', 'MEDIA')),
    status       TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RUNNING', 'DONE', 'FAILED')),
    requested_by TEXT,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at  TIMESTAMPTZ
);
CREATE INDEX backup_requests_open_idx ON backup_requests (status, requested_at) WHERE status IN ('PENDING', 'RUNNING');
