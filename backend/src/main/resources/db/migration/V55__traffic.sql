-- Visits to the website, for the team's Traffic page: where people came from (Telegram, Facebook, a QR poster, an
-- invite link...), what they looked at and searched for, phone or computer, and roughly where they are.
-- The full IP address is kept for app.traffic.full-ip-days (30) days to look into abuse or fake orders, then cut to
-- its network part (196.188.12.0). Everything else is kept 13 months.
CREATE TABLE traffic_visits (
    id            UUID PRIMARY KEY,                    -- made by the browser, one per visit (30 minutes idle ends it)
    visitor_id    UUID         NOT NULL,               -- made by the browser once, kept on the phone
    new_visitor   BOOLEAN      NOT NULL DEFAULT false,
    started_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_seen_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    ip            VARCHAR(45),
    ip_trimmed    BOOLEAN      NOT NULL DEFAULT false,
    country       VARCHAR(2),
    region        VARCHAR(80),
    city          VARCHAR(80),
    source        VARCHAR(30)  NOT NULL,               -- Telegram, Facebook, Google, QR code, Direct, Other site...
    campaign      VARCHAR(80),                         -- the name on a tracked link (?c=wsu-students)
    referrer_host VARCHAR(255),
    landing_path  VARCHAR(300),
    invite_code   VARCHAR(12),
    user_id       UUID REFERENCES users (id) ON DELETE SET NULL,
    device        VARCHAR(10),                         -- Phone, Tablet, Computer
    os            VARCHAR(20),
    browser       VARCHAR(30),
    pages         INT          NOT NULL DEFAULT 0
);
CREATE INDEX traffic_visits_started ON traffic_visits (started_at);
CREATE INDEX traffic_visits_seen ON traffic_visits (last_seen_at);
CREATE INDEX traffic_visits_visitor ON traffic_visits (visitor_id, started_at);
CREATE INDEX traffic_visits_invite ON traffic_visits (invite_code) WHERE invite_code IS NOT NULL;
CREATE INDEX traffic_visits_user ON traffic_visits (user_id) WHERE user_id IS NOT NULL;

CREATE TABLE traffic_events (
    id       BIGSERIAL PRIMARY KEY,
    visit_id UUID        NOT NULL REFERENCES traffic_visits (id) ON DELETE CASCADE,
    at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    kind     VARCHAR(10) NOT NULL,                     -- PAGE, SEARCH
    path     VARCHAR(300),
    term     VARCHAR(100),
    results  INT
);
CREATE INDEX traffic_events_at ON traffic_events (at);
CREATE INDEX traffic_events_visit ON traffic_events (visit_id, at);

-- where the person who joined first came from (Telegram, Facebook, QR code...), for the team's invite list
ALTER TABLE invite_referrals ADD COLUMN source VARCHAR(30);
