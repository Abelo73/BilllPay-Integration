-- Invite friends: each person has an invite code; a new account opened from someone's link is credited to them once.
-- Who invited whom is kept so the top inviters can be shown, and rewards can be added later.
ALTER TABLE users ADD COLUMN invite_code VARCHAR(12) UNIQUE;

CREATE TABLE invite_referrals (
    id          BIGSERIAL PRIMARY KEY,
    inviter_id  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invitee_id  UUID        NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT invite_not_self CHECK (inviter_id <> invitee_id)
);
CREATE INDEX ix_invite_referrals_inviter ON invite_referrals (inviter_id, created_at);
CREATE INDEX ix_invite_referrals_created ON invite_referrals (created_at);
