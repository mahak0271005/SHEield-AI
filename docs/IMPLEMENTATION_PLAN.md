# SHEild AI — V1 Staged Implementation Plan (`IMPLEMENTATION_PLAN.md`)

> **Note on 20 Development Prompts:** Your request referenced 20 development prompts, which were not attached as a separate file in this message. Below is the complete, dependency-ordered V1 implementation plan structured into **20 sequential work units across 6 stages**, matching the approved V1 architecture, scaling plan, and ER diagram. Once you share the exact 20 prompt texts, each slot can be mapped 1-to-1.

---

## Stage 0 — Foundations & Database Bootstrap *(Current Stage)*

- **Goal:** Establish documentation, clean frontend/backend folder architecture, Java 21 Maven setup, Flyway, Hibernate `validate`, security/WebSocket/cache skeletons, and initial DB migrations (`users`, `emergency_contacts`).
- **Prompt Units:**
  - **P01:** Project documentation (`PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `AGENTS.md`, `IMPLEMENTATION_PLAN.md`).
  - **P02:** Complete frontend & backend directory structure, `pom.xml` (Java 21 + Spring Boot 4.2.0 + Spring AI 2.1.0 BOM), `.env.example`, Dockerfiles.
  - **P03:** Flyway infrastructure + `V1__enable_pgvector.sql` + `V2__create_users_and_contacts.sql` + `V3__add_audit_timestamps.sql` + Hibernate `ddl-auto=validate`.
- **Completion Criteria:** Clean directory tree, valid Maven build, Flyway SQL files ready, zero unapproved feature implementations.

---

## Stage 1 — Authentication, User Profile & Emergency Contacts

- **Goal:** Deliver end-to-end stateless `HttpOnly` JWT cookie auth, BCrypt password security, user profile CRUD, and ownership-enforced emergency contacts.
- **Prerequisites:** Stage 0 complete; `DATABASE.md` and `API.md` approved.
- **Prompt Units:**
  - **P04:** `user` entity, repository, DTOs, mappers, and `AuthController`/`UserService` (`/api/auth/register`, `login`, `logout`, `csrf`).
  - **P05:** User profile endpoints (`GET/PUT /api/users/me`, `PUT /api/users/me/password`, `DELETE /api/users/me`) + Spring Security `UserDetails` wiring.
  - **P06:** `contact` entity, repository, service, and controller (`/api/contacts/**` with strict ownership verification).
  - **P07:** Connect React Login, Register, Contacts, and Profile UI to live Spring Boot API (`VITE_USE_MOCK_AUTH=false`), align DTO field names, and test via Postman + browser.
- **Database Changes:** `V2` and `V3` (already migrated in Stage 0/1 bootstrap).
- **Tests:** JUnit/Spring Security MockMvc tests for auth cookies, CSRF, duplicate email `409`, rate limit `429`, and cross-user `404`/`403` isolation.

---

## Stage 2A — SOS Emergency, Idempotency & Notification Outbox

- **Goal:** Implement resilient one-tap SOS with idempotency, transactional outbox, async delivery worker, and live STOMP WebSocket status updates.
- **Prerequisites:** Stage 1 complete; SMS/Email provider choice or interface stubs confirmed.
- **Prompt Units:**
  - **P08:** Flyway `V4` (`sos_events`, `idempotency_keys`, `audit_logs`, `outbox`, `location_points`—SOS + shared columns).
  - **P09:** `emergency` module (`POST /api/emergency/sos` with `Idempotency-Key`, active SOS uniqueness, `OUTBOX` + `AUDIT_LOG` single transaction, resolve & history).
  - **P10:** `notification` module (`OutboxWorker` scheduled/async processor, pluggable `SmsNotificationSender` / `EmailNotificationSender` interfaces, retry backoff, STOMP broadcast).
  - **P11:** Frontend SOS button, brief cancel safeguard, 10–15s GPS updates, and WebSocket reconnect/REST reload handling.
- **Completion Criteria:** 5 rapid SOS taps create 1 SOS event; SOS endpoints never throttled; outbox rows transition `PENDING` → `SENT`/`FAILED`.

---

## Stage 2B — Maps, Route Safety & Safe Journey Tracker

- **Goal:** Implement Leaflet + OSM map views, OSRM routing (modular ORS option), Overpass safety places, Safe Journey check-in state machine, and live `share_token` tracking.
- **Prerequisites:** Stage 2A complete (`outbox` and `location_points` tables exist).
- **Prompt Units:**
  - **P12:** Flyway `V5` (`journeys`, `safety_places` + `location_points`/`outbox` journey constraints).
  - **P13:** `route` & `location` modules (`RoutingProvider` + OSRM client, optional ORS adapter, Nominatim geocoding, Overpass `SAFETY_PLACE` sync, Caffeine caching for places/routes).
  - **P14:** Safe Journey lifecycle (`PLANNED` → `ACTIVE` → `CHECKIN_DUE` → `GRACE_PERIOD` → `CONTACTS_NOTIFIED` / `COMPLETED` / `CANCELLED`), scheduled deadline escalation worker, `share_token` public endpoint, and location retention cleanup job.
  - **P15:** Frontend Leaflet Safe Journey UI, route safety cards (`Ultra Safe` / `Moderate` / `Higher Risk`), check-in timer, and `"Tracking paused"` browser-visibility warning.

---

## Stage 3 — Deterministic Risk Engine, AI Safety Assistant (RAG) & Dashboard

- **Goal:** Implement rule-based Risk Engine, Gemini + `pgvector` RAG assistant, and live Dashboard aggregation.
- **Prerequisites:** Stage 2B complete.
- **Prompt Units:**
  - **P16:** Flyway `V6` (`risk_assessments`, plus approved RAG document/vector table).
  - **P17:** `risk` module (`RiskEngine` reading journey, check-in/grace, GPS freshness, active SOS `CRITICAL` override, and spatial nearby police signals).
  - **P18:** `ai` module (Spring AI 2.1.0 Gemini chat + separate Gemini embedding model + `pgvector` retrieval, rate-limited `/api/ai/chat`, source citations, risk explanation without altering risk level).
  - **P19:** `dashboard` module (`GET /api/dashboard/summary` + full live React Dashboard integration for map, status, contacts, risk, and paginated history).

---

## Stage 4 & 5 — Hardening, Verification & Deployment

- **Goal:** Load testing, security audit, Docker multi-instance readiness, and production deployment.
- **Prompt Units:**
  - **P20:** Comprehensive integration tests, k6/JMeter load tests (verifying SOS fast path & Caffeine/Redis decision), Docker Compose / reverse proxy + HTTPS + health check verification.
