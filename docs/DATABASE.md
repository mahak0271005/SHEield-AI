# SHEild AI — Complete V1 Database Design (`DATABASE.md`)

> **Primary Source of Truth:** Attached **SHEild AI ER diagrams PDF** (10 core tables: `USER`, `EMERGENCY_CONTACT`, `SOS_EVENT`, `IDEMPOTENCY_KEY`, `AUDIT_LOG`, `OUTBOX`, `LOCATION_POINT`, `JOURNEY`, `SAFETY_PLACE`, `RISK_ASSESSMENT`).  
> **Schema Management:** **Flyway** creates and versions all tables (`src/main/resources/db/migration/`). Hibernate runs strictly with `spring.jpa.hibernate.ddl-auto=validate`.

---

## 1. Implementation Status (Incremental Stages)

| Migration / Stage | Tables | Status |
| --- | --- | --- |
| `V1__enable_pgvector.sql` (Stage 0) | Extension: `vector` (`pgvector`) | **Implemented** |
| `V2__create_users_and_contacts.sql` (Stage 1) | `users`, `emergency_contacts` | **Implemented (Stage 1)** |
| `V3__add_audit_timestamps.sql` (Stage 1) | `created_at`, `updated_at` on `users` & `emergency_contacts` | **Implemented (Stage 1)** |
| Future Stage 2 Migrations | `sos_events`, `idempotency_keys`, `audit_logs`, `journeys`, `safety_places`, `location_points`, `outbox` | **Documented only — DO NOT migrate yet** |
| Future Stage 3 Migrations | `risk_assessments`, plus approved RAG/vector tables | **Documented only — DO NOT migrate yet** |

---

## 2. Complete V1 Entity-Relationship Overview

```text
users (1) ──< (0..*) emergency_contacts
users (1) ──< (0..*) sos_events
users (1) ──< (0..*) journeys
users (1) ──< (0..*) location_points
users (1) ──< (0..*) risk_assessments
users (1) ──< (0..*) idempotency_keys

sos_events (1) ── (0..1) idempotency_keys
sos_events (1) ──< (0..*) audit_logs
sos_events (1) ──< (0..*) outbox            (XOR with journeys)
sos_events (1) ──< (0..*) location_points   (XOR with journeys)

journeys (1) ──< (0..*) outbox              (XOR with sos_events)
journeys (1) ──< (0..*) location_points     (XOR with sos_events)
journeys (1) ──< (0..*) risk_assessments    (journey_id nullable for non-journey SOS risk)

emergency_contacts (1) ──< (0..*) outbox

safety_places (standalone — no foreign keys; queried via spatial distance against polylines/points)
```

---

## 3. Complete V1 Table Specifications

### 3.1 `users` (ERD: `USER`) — *Implemented in Stage 1*

Stores registered SHEild AI user accounts.

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | Surrogate key |
| `name` | `VARCHAR(100)` | `NOT NULL` | — | User display name |
| `phone` | `VARCHAR(20)` | `NOT NULL` | — | User contact phone |
| `email` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE` | — | Normalized lowercase login identifier |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | — | BCrypt password hash (never exposed in APIs) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Account creation timestamp (added in `V3`) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Last profile update timestamp (added in `V3`) |

- **Indexes:** Automatic unique index on `email`.
- **Ownership / Auth:** Authenticated user ID is resolved from `SecurityContextHolder`; never accept `user_id` from client payloads.

---

### 3.2 `emergency_contacts` (ERD: `EMERGENCY_CONTACT`) — *Implemented in Stage 1*

Stores trusted contacts nominated by each user (`USER` `1` ── `0..*` `EMERGENCY_CONTACT`).

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | Surrogate key |
| `user_id` | `BIGINT` | `NOT NULL`, `FOREIGN KEY REFERENCES users(id) ON DELETE CASCADE` | — | Owning user |
| `name` | `VARCHAR(100)` | `NOT NULL` | — | Contact name |
| `phone` | `VARCHAR(20)` | `NOT NULL` | — | SMS / call phone |
| `email` | `VARCHAR(150)` | Nullable | `NULL` | Email alert address (optional if phone-only) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Contact creation timestamp (added in `V3`) |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Last contact update timestamp (added in `V3`) |

- **Indexes:** `CREATE INDEX idx_emergency_contacts_user_id ON emergency_contacts (user_id);`
- **Ownership:** Every `GET`, `PUT`, and `DELETE` verifies `contact.user_id == authenticatedUserId`.

---

### 3.3 `sos_events` (ERD: `SOS_EVENT`) — *Future Stage 2*

Tracks emergency SOS activations (`USER` `1` ── `0..*` `SOS_EVENT`).

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | — |
| `user_id` | `BIGINT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | — | — |
| `status` | `VARCHAR(20)` | `NOT NULL`, `CHECK (status IN ('ACTIVE', 'RESOLVED'))` | `'ACTIVE'` | Active vs resolved state |
| `triggered_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | — |
| `resolved_at` | `TIMESTAMPTZ` | Nullable | `NULL` | Set when user resolves SOS |

- **Indexes:** Partial unique index `CREATE UNIQUE INDEX uq_sos_active_per_user ON sos_events (user_id) WHERE status = 'ACTIVE';` (guarantees at most 1 active SOS per user), plus `(user_id, triggered_at DESC)`.

---

### 3.4 `idempotency_keys` (ERD: `IDEMPOTENCY_KEY`) — *Future Stage 2*

Prevents duplicate SOS creation when users tap SOS multiple times or retry over weak signal.

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | — |
| `user_id` | `BIGINT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | — | — |
| `idem_key` | `UUID` | `NOT NULL` | — | Client-generated UUID per SOS action |
| `sos_event_id` | `BIGINT` | `NOT NULL`, `UNIQUE`, `REFERENCES sos_events(id) ON DELETE CASCADE` | — | Links key 1:1 to resulting SOS |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | — |

- **Constraints:** `UNIQUE (user_id, idem_key)` so 5 taps create 1 SOS event.

---

### 3.5 `audit_logs` (ERD: `AUDIT_LOG`) — *Future Stage 2*

Immutable audit trail for SOS lifecycle events (`SOS_EVENT` `1` ── `0..*` `AUDIT_LOG`).

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | — |
| `sos_event_id` | `BIGINT` | `NOT NULL`, `REFERENCES sos_events(id) ON DELETE CASCADE` | — | — |
| `action` | `VARCHAR(100)` | `NOT NULL` | — | e.g., `SOS_TRIGGERED`, `SOS_RESOLVED` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | — |

- **Indexes:** `(sos_event_id, created_at DESC)`.

---

### 3.6 `journeys` (ERD: `JOURNEY`) — *Future Stage 2*

Stores Safe Journey route, check-in timers, grace window, and contact share token (`USER` `1` ── `0..*` `JOURNEY`).

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | — |
| `user_id` | `BIGINT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | — | — |
| `status` | `VARCHAR(30)` | `NOT NULL`, `CHECK (status IN ('PLANNED','ACTIVE','CHECKIN_DUE','GRACE_PERIOD','CONTACTS_NOTIFIED','COMPLETED','CANCELLED'))` | `'PLANNED'` | State machine |
| `dest_name` | `VARCHAR(255)` | `NOT NULL` | — | Destination label |
| `dest_lat` | `DOUBLE PRECISION` | `NOT NULL` | — | Latitude |
| `dest_lng` | `DOUBLE PRECISION` | `NOT NULL` | — | Longitude |
| `route_polyline` | `TEXT` | `NOT NULL` | — | Chosen route polyline |
| `distance_m` | `INTEGER` | `NOT NULL`, `CHECK (distance_m >= 0)` | — | Route length in meters |
| `duration_s` | `INTEGER` | `NOT NULL`, `CHECK (duration_s >= 0)` | — | Estimated duration in seconds |
| `safety_score` | `INTEGER` | `NOT NULL`, `CHECK (safety_score BETWEEN 0 AND 100)` | — | Computed route score |
| `check_in_interval` | `INTEGER` | `NOT NULL`, `CHECK (check_in_interval > 0)` | — | Minutes/seconds per check-in |
| `next_checkin_due` | `TIMESTAMPTZ` | Nullable | `NULL` | Used by escalation worker |
| `grace_seconds` | `INTEGER` | `NOT NULL`, `CHECK (grace_seconds >= 0)` | `120` | Grace window before alert |
| `grace_expires_at` | `TIMESTAMPTZ` | Nullable | `NULL` | Deadline for missed check-in escalation |
| `extend_count` | `INTEGER` | `NOT NULL`, `CHECK (extend_count >= 0)` | `0` | Caps "Need more time" retries |
| `last_location_at` | `TIMESTAMPTZ` | Nullable | `NULL` | Last received GPS timestamp |
| `share_token` | `VARCHAR(128)` | `UNIQUE` | `NULL` | Random token for live contact link; invalidated when `ended_at` is set |
| `started_at` | `TIMESTAMPTZ` | Nullable | `NULL` | — |
| `ended_at` | `TIMESTAMPTZ` | Nullable | `NULL` | — |

- **Indexes:** `(user_id, started_at DESC)`, `(status, next_checkin_due)`, `(status, grace_expires_at)`, `UNIQUE (share_token)`.

---

### 3.7 `outbox` (ERD: `OUTBOX`) — *Future Stage 2*

Transactional notification queue shared between SOS events and missed journey check-ins.

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | — |
| `sos_event_id` | `BIGINT` | Nullable, `REFERENCES sos_events(id) ON DELETE CASCADE` | `NULL` | Set for SOS notifications |
| `journey_id` | `BIGINT` | Nullable, `REFERENCES journeys(id) ON DELETE CASCADE` | `NULL` | Set for missed check-in alerts |
| `contact_id` | `BIGINT` | Nullable, `REFERENCES emergency_contacts(id) ON DELETE SET NULL` | `NULL` | Recipient contact (nullable so deleting a contact preserves SOS audit history; recipient details are snapshotted in `payload`) |
| `channel` | `VARCHAR(10)` | `NOT NULL`, `CHECK (channel IN ('SMS', 'EMAIL'))` | — | Delivery channel |
| `payload` | `TEXT` | `NOT NULL` | — | Rendered message/link payload |
| `status` | `VARCHAR(15)` | `NOT NULL`, `CHECK (status IN ('PENDING', 'SENT', 'FAILED'))` | `'PENDING'` | Delivery status |
| `attempts` | `INTEGER` | `NOT NULL`, `CHECK (attempts >= 0)` | `0` | Retry counter |
| `next_attempt_at` | `TIMESTAMPTZ` | Nullable | `NOW()` | Backoff schedule timestamp |
| `last_error` | `VARCHAR(500)` | Nullable | `NULL` | Last provider failure reason |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | — |

- **Critical CHECK Constraint:** `CHECK (num_nonnulls(sos_event_id, journey_id) = 1)` (enforces that every row belongs to **either** an SOS event **or** a journey, never both or neither).
- **Indexes:** `(status, next_attempt_at)` for worker polling.

---

### 3.8 `location_points` (ERD: `LOCATION_POINT`) — *Future Stage 2*

Shared GPS stream for active journeys and 10–15s SOS updates.

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | — |
| `user_id` | `BIGINT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | — | — |
| `journey_id` | `BIGINT` | Nullable, `REFERENCES journeys(id) ON DELETE CASCADE` | `NULL` | — |
| `sos_event_id` | `BIGINT` | Nullable, `REFERENCES sos_events(id) ON DELETE CASCADE` | `NULL` | — |
| `latitude` | `DOUBLE PRECISION` | `NOT NULL`, `CHECK (latitude BETWEEN -90 AND 90)` | — | — |
| `longitude` | `DOUBLE PRECISION` | `NOT NULL`, `CHECK (longitude BETWEEN -180 AND 180)` | — | — |
| `accuracy` | `DOUBLE PRECISION` | Nullable, `CHECK (accuracy >= 0)` | `NULL` | GPS accuracy in meters |
| `recorded_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Client/server timestamp |

- **Constraints:** `CHECK (num_nonnulls(journey_id, sos_event_id) = 1)` (each location ping belongs to either a journey or an SOS event).
- **Indexes:** `(journey_id, recorded_at DESC)`, `(sos_event_id, recorded_at DESC)`, `(user_id, recorded_at DESC)`.
- **Retention & Privacy:** Scheduled retention job deletes/archives old `location_points` after `journeys.ended_at` or `sos_events.resolved_at` passes the retention window.

---

### 3.9 `safety_places` (ERD: `SAFETY_PLACE`) — *Future Stage 2*

Standalone spatial lookup cache for police stations and hospitals fetched from Overpass API.

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | — |
| `type` | `VARCHAR(20)` | `NOT NULL`, `CHECK (type IN ('POLICE', 'HOSPITAL'))` | — | Place category |
| `name` | `VARCHAR(255)` | `NOT NULL` | — | Station / hospital name |
| `latitude` | `DOUBLE PRECISION` | `NOT NULL`, `CHECK (latitude BETWEEN -90 AND 90)` | — | — |
| `longitude` | `DOUBLE PRECISION` | `NOT NULL`, `CHECK (longitude BETWEEN -180 AND 180)` | — | — |
| `source` | `VARCHAR(100)` | `NOT NULL` | `'OVERPASS'` | Data source identifier |

- **Relationships:** Has **no foreign keys**. Route safety & Risk Engine compute distances (police within 300 m, hospitals within 500 m) against points on `route_polyline`.
- **Indexes:** `(type, latitude, longitude)` for bounding-box pre-filtering.

---

### 3.10 `risk_assessments` (ERD: `RISK_ASSESSMENT`) — *Future Stage 3*

Stores deterministic Risk Engine evaluations (`USER` `1` ── `0..*` `RISK_ASSESSMENT`, optional `JOURNEY` `1` ── `0..*` `RISK_ASSESSMENT`).

| Column | PostgreSQL Type | Constraints | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | `BIGINT` | `PRIMARY KEY GENERATED ALWAYS AS IDENTITY` | — | — |
| `user_id` | `BIGINT` | `NOT NULL`, `REFERENCES users(id) ON DELETE CASCADE` | — | — |
| `journey_id` | `BIGINT` | Nullable, `REFERENCES journeys(id) ON DELETE CASCADE` | `NULL` | Null when assessed outside a journey (e.g., SOS) |
| `level` | `VARCHAR(20)` | `NOT NULL`, `CHECK (level IN ('LOW', 'MODERATE', 'HIGH', 'CRITICAL'))` | — | Active SOS forces `CRITICAL` |
| `total_score` | `INTEGER` | `NOT NULL` | — | Rule points sum |
| `signals` | `JSONB` | `NOT NULL` | `'[]'::jsonb` | List of fired rules (`label` + points) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | — |

- **Indexes:** `(user_id, created_at DESC)`, `(journey_id, created_at DESC)`.

---

## 4. Sensitive Data, Migration, Seeding & Backup Strategy

- **Sensitive Data Handling:** Passwords stored strictly as BCrypt hashes (`password_hash`), never returned in DTOs or logs. `location_points` pruned after journey/SOS closure. `share_token` invalidated once `ended_at` is non-null.
- **Migration Strategy:** Flyway SQL migrations only (`src/main/resources/db/migration/V{N}__{description}.sql`). Never modify an already-applied migration; create a new sequential version instead. Hibernate uses `ddl-auto=validate`.
- **Seeding Strategy:** No personal/production user rows seeded in SQL migrations. Approved static seed data (such as public safety reference data or RAG documents in later stages) uses dedicated versioned Flyway migrations or controlled ingestion pipelines.
- **Backup & Recovery:** Use PostgreSQL `pg_dump` / automated managed backups with Point-in-Time Recovery (PITR) in production; test restoring Flyway schema + pgvector extensions cleanly in staging.

---

## 5. ERD Technical Review — Approved Decisions

1. **Reserved SQL Keyword `USER`:** Approved — renamed to `users` in PostgreSQL (and plural snake_case for all 10 tables).
2. **Missing `UNIQUE` Constraint on `users.email`:** Approved — `UNIQUE` constraint added in `V2` so registration conflict detection and login lookups work safely.
3. **Audit Timestamps on `users` & `emergency_contacts`:** Approved — `created_at` and `updated_at` (`TIMESTAMPTZ NOT NULL DEFAULT NOW()`) added to both `users` and `emergency_contacts` in `V3__add_audit_timestamps.sql`.
4. **`emergency_contacts` Deletion vs. `outbox` History (Stage 2 Impact):** Approved — `outbox.contact_id` is nullable with `ON DELETE SET NULL`, and recipient details (`name`, `phone`, `email`) are snapshotted into `outbox.payload` so contacts can always be deleted without losing SOS audit history.
5. **Frontend Stage 1 Field Alignment:** Approved — frontend Auth, Contacts, Profile, and Dashboard DTOs/forms are aligned to the ERD columns (`name`, `phone`, `email`), removing prototype-only `relationship`/`isPrimary` and `city`/`checkInIntervalMinutes`/`alertChannels`/`emergencyNote` fields.
6. **Future AI/RAG Vector Table:** `V1__enable_pgvector.sql` enables `pgvector`, while the 10-table core ERD does not yet include the Stage 3 `safety_documents` / `vector_store` table—this will be proposed for approval before Stage 3.

---

## 6. Complete Reference PostgreSQL DDL (Documentation Only)

> **Important:** Only `V1__enable_pgvector.sql`, `V2__create_users_and_contacts.sql`, and `V3__add_audit_timestamps.sql` (`users`, `emergency_contacts`) exist as Flyway migrations today. The remaining 8 tables below are documented as the approved blueprint for future stages and are **not implemented yet**.

```sql
-- ============================================================================
-- STAGE 1 (Implemented in V2__create_users_and_contacts.sql & V3__add_audit_timestamps.sql)
-- ============================================================================
CREATE TABLE users (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE emergency_contacts (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name       VARCHAR(100) NOT NULL,
    phone      VARCHAR(20)  NOT NULL,
    email      VARCHAR(150),
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_emergency_contacts_user_id ON emergency_contacts (user_id);

-- ============================================================================
-- STAGE 2 & STAGE 3 BLUEPRINT (Documentation Only — Not Migrated Yet)
-- ============================================================================
CREATE TABLE sos_events (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status       VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RESOLVED')),
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at  TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_sos_active_per_user ON sos_events (user_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_sos_events_user_triggered ON sos_events (user_id, triggered_at DESC);

CREATE TABLE idempotency_keys (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    idem_key     UUID        NOT NULL,
    sos_event_id BIGINT      NOT NULL UNIQUE REFERENCES sos_events (id) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_idempotency_user_key UNIQUE (user_id, idem_key)
);

CREATE TABLE audit_logs (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sos_event_id BIGINT       NOT NULL REFERENCES sos_events (id) ON DELETE CASCADE,
    action       VARCHAR(100) NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_logs_sos_created ON audit_logs (sos_event_id, created_at DESC);

CREATE TABLE journeys (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id           BIGINT           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status            VARCHAR(30)      NOT NULL DEFAULT 'PLANNED'
                      CHECK (status IN ('PLANNED','ACTIVE','CHECKIN_DUE','GRACE_PERIOD','CONTACTS_NOTIFIED','COMPLETED','CANCELLED')),
    dest_name         VARCHAR(255)     NOT NULL,
    dest_lat          DOUBLE PRECISION NOT NULL,
    dest_lng          DOUBLE PRECISION NOT NULL,
    route_polyline    TEXT             NOT NULL,
    distance_m        INTEGER          NOT NULL CHECK (distance_m >= 0),
    duration_s        INTEGER          NOT NULL CHECK (duration_s >= 0),
    safety_score      INTEGER          NOT NULL CHECK (safety_score BETWEEN 0 AND 100),
    check_in_interval INTEGER          NOT NULL CHECK (check_in_interval > 0),
    next_checkin_due  TIMESTAMPTZ,
    grace_seconds     INTEGER          NOT NULL DEFAULT 120 CHECK (grace_seconds >= 0),
    grace_expires_at  TIMESTAMPTZ,
    extend_count      INTEGER          NOT NULL DEFAULT 0 CHECK (extend_count >= 0),
    last_location_at  TIMESTAMPTZ,
    share_token       VARCHAR(128)     UNIQUE,
    started_at        TIMESTAMPTZ,
    ended_at          TIMESTAMPTZ
);
CREATE INDEX idx_journeys_user_started ON journeys (user_id, started_at DESC);
CREATE INDEX idx_journeys_checkin_due ON journeys (status, next_checkin_due);
CREATE INDEX idx_journeys_grace_exp   ON journeys (status, grace_expires_at);

CREATE TABLE safety_places (
    id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    type      VARCHAR(20)      NOT NULL CHECK (type IN ('POLICE', 'HOSPITAL')),
    name      VARCHAR(255)     NOT NULL,
    latitude  DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    source    VARCHAR(100)     NOT NULL DEFAULT 'OVERPASS'
);
CREATE INDEX idx_safety_places_type_coords ON safety_places (type, latitude, longitude);

CREATE TABLE outbox (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sos_event_id    BIGINT      REFERENCES sos_events (id) ON DELETE CASCADE,
    journey_id      BIGINT      REFERENCES journeys (id) ON DELETE CASCADE,
    contact_id      BIGINT      REFERENCES emergency_contacts (id) ON DELETE SET NULL,
    channel         VARCHAR(10) NOT NULL CHECK (channel IN ('SMS', 'EMAIL')),
    payload         TEXT        NOT NULL,
    status          VARCHAR(15) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
    attempts        INTEGER     NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    next_attempt_at TIMESTAMPTZ DEFAULT NOW(),
    last_error      VARCHAR(500),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_outbox_exactly_one_parent CHECK (num_nonnulls(sos_event_id, journey_id) = 1)
);
CREATE INDEX idx_outbox_pending ON outbox (status, next_attempt_at);

CREATE TABLE location_points (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      BIGINT           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    journey_id   BIGINT           REFERENCES journeys (id) ON DELETE CASCADE,
    sos_event_id BIGINT           REFERENCES sos_events (id) ON DELETE CASCADE,
    latitude     DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude    DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    accuracy     DOUBLE PRECISION CHECK (accuracy >= 0),
    recorded_at  TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_location_exactly_one_parent CHECK (num_nonnulls(journey_id, sos_event_id) = 1)
);
CREATE INDEX idx_location_journey_time ON location_points (journey_id, recorded_at DESC);
CREATE INDEX idx_location_sos_time     ON location_points (sos_event_id, recorded_at DESC);
CREATE INDEX idx_location_user_time    ON location_points (user_id, recorded_at DESC);

CREATE TABLE risk_assessments (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    journey_id  BIGINT      REFERENCES journeys (id) ON DELETE CASCADE,
    level       VARCHAR(20) NOT NULL CHECK (level IN ('LOW', 'MODERATE', 'HIGH', 'CRITICAL')),
    total_score INTEGER     NOT NULL,
    signals     JSONB       NOT NULL DEFAULT '[]'::jsonb,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_risk_user_created    ON risk_assessments (user_id, created_at DESC);
CREATE INDEX idx_risk_journey_created ON risk_assessments (journey_id, created_at DESC);
```

