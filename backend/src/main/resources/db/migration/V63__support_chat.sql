-- Support chat: one thread per customer, with the Sodo Gebeya team (admin staff). Separate from buyer-seller chat.
-- Media is stored under private/support/... and served only through an authenticated endpoint.

CREATE TABLE support_threads (
    id               BIGSERIAL PRIMARY KEY,
    user_id          UUID NOT NULL UNIQUE REFERENCES users (id),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_message_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_preview     TEXT,
    user_last_read_at  TIMESTAMPTZ,
    staff_last_read_at TIMESTAMPTZ
);
CREATE INDEX support_threads_last_idx ON support_threads (last_message_at DESC);

CREATE TABLE support_messages (
    id          BIGSERIAL PRIMARY KEY,
    thread_id   BIGINT NOT NULL REFERENCES support_threads (id) ON DELETE CASCADE,
    from_staff  BOOLEAN NOT NULL,
    -- which staff member wrote it: kept for the team's own record, never shown to the customer
    staff_email TEXT,
    kind        TEXT NOT NULL CHECK (kind IN ('TEXT', 'IMAGE', 'AUDIO')),
    body        TEXT,
    media_key   TEXT,
    seconds     INTEGER,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX support_messages_thread_idx ON support_messages (thread_id, id);
