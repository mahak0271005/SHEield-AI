-- Stage 1 initial authentication and emergency contact tables.
-- Matches USER and EMERGENCY_CONTACT in the approved SHEild AI V1 ER diagram.

CREATE TABLE users (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);

CREATE TABLE emergency_contacts (
    id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name    VARCHAR(100) NOT NULL,
    phone   VARCHAR(20)  NOT NULL,
    email   VARCHAR(150)
);

CREATE INDEX idx_emergency_contacts_user_id
    ON emergency_contacts (user_id);
