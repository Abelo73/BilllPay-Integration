-- "What's new" emails to members (Admin -> Announcements), and each member's choice to get them.
ALTER TABLE users ADD COLUMN news_emails BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE announcements (
    id          BIGSERIAL PRIMARY KEY,
    subject     VARCHAR(200) NOT NULL,
    headline    VARCHAR(200) NOT NULL,
    body        TEXT         NOT NULL,
    headline_am VARCHAR(200),
    body_am     TEXT,
    cta_label   VARCHAR(60),
    cta_url     VARCHAR(300),
    audience    INT          NOT NULL DEFAULT 0,
    sent        INT          NOT NULL DEFAULT 0,
    failed      INT          NOT NULL DEFAULT 0,
    skipped     INT          NOT NULL DEFAULT 0,
    status      VARCHAR(20)  NOT NULL DEFAULT 'SENDING' CHECK (status IN ('SENDING', 'DONE')),
    created_by  VARCHAR(200),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    finished_at TIMESTAMPTZ
);
