-- Stage 1 auth verification, login lockout, rate-limit tracking, and contact relationship.

ALTER TABLE users
    ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN locked_until TIMESTAMPTZ;

ALTER TABLE emergency_contacts
    ADD COLUMN relationship VARCHAR(50);

CREATE TABLE email_otp_challenges (
    id                       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id                  BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    email                    VARCHAR(150) NOT NULL,
    otp_hash                 VARCHAR(255) NOT NULL,
    expires_at               TIMESTAMPTZ  NOT NULL,
    attempt_count            INTEGER      NOT NULL DEFAULT 0,
    resend_count             INTEGER      NOT NULL DEFAULT 1,
    resend_window_started_at TIMESTAMPTZ  NOT NULL,
    last_sent_at             TIMESTAMPTZ  NOT NULL,
    verified_at              TIMESTAMPTZ,
    invalidated_at           TIMESTAMPTZ,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_active_otp_per_user
    ON email_otp_challenges (user_id)
    WHERE verified_at IS NULL AND invalidated_at IS NULL;

CREATE INDEX idx_email_otp_expires_at
    ON email_otp_challenges (expires_at);

CREATE TABLE rate_limit_records (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    limit_key         VARCHAR(180) NOT NULL UNIQUE,
    attempt_count     INTEGER      NOT NULL DEFAULT 0,
    window_started_at TIMESTAMPTZ  NOT NULL,
    expires_at        TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_rate_limit_expires_at
    ON rate_limit_records (expires_at);
