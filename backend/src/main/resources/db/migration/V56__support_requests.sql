-- "Talk to us" requests from the Help page: forgot password without email access, a locked or blocked account, or
-- anything else. The team answers by phone or message and marks them done.
CREATE TABLE support_requests (
    id          BIGSERIAL PRIMARY KEY,
    topic       VARCHAR(20)  NOT NULL,            -- FORGOT_PASSWORD, LOCKED, BLOCKED, OTHER
    full_name   VARCHAR(200) NOT NULL,
    phone       VARCHAR(30)  NOT NULL,
    email       VARCHAR(200),
    message     VARCHAR(2000),
    user_id     UUID REFERENCES users (id) ON DELETE SET NULL,  -- the signed-in person, if any
    ip          VARCHAR(45),
    status      VARCHAR(10)  NOT NULL DEFAULT 'OPEN',            -- OPEN, DONE
    note        VARCHAR(500),
    done_by     VARCHAR(200),
    done_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX support_requests_status ON support_requests (status, created_at);
CREATE INDEX support_requests_ip ON support_requests (ip, created_at);
