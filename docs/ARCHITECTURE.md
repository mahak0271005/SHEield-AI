# SHEild AI — Technical Architecture (`ARCHITECTURE.md`)

> **Hierarchy:** Defines *how* SHEild AI is structured across frontend, backend, data, security, reliability, and external integrations. Aligns strictly with [PRD.md](./PRD.md), [DATABASE.md](./DATABASE.md), [API.md](./API.md), [AGENTS.md](./AGENTS.md), and **SHEild AI – API Scaling Plan & Updated Architecture.pdf**.

---

## 1. Architectural Style: Modular Monolith

SHEild AI V1 is a **single Spring Boot modular monolith** paired with a **React + Vite SPA**.
- **No Microservices:** All feature modules run inside one Spring Boot process, organized by domain boundaries to allow independent feature-by-feature development without network/distributed-systems overhead (no Kafka, no Kubernetes in V1).
- **Stateless Backend Rule:** Zero user session state in server memory, allowing horizontal scaling in Stage 5 via configuration rather than code rewrites.

---

## 2. Six Logical Backend Layers

1. **Presentation Layer (`controller/`, `dto/`):** REST controllers under `/api`, Bean Validation (`@Valid`), thin request/response mapping via DTOs and `ApiResponse<T>`. Never contains business logic or exposes JPA entities.
2. **Application / Service Layer (`service/`, `mapper/`):** Orchestrates use cases, `@Transactional` boundaries, cross-module service calls, and server-side ownership checks using the authenticated user principal.
3. **Domain / Business Logic Layer (`domain/`, `engine/`):** Pure domain rules independent of HTTP controllers—emergency SOS lifecycle, journey check-in/grace rules, deterministic Risk Engine scoring, and route safety evaluation.
4. **Persistence Layer (`repository/`, `entity/`):** Spring Data JPA + Hibernate ORM (`spring.jpa.hibernate.ddl-auto=validate`). **Flyway** owns all schema creation and versioning.
5. **Integration Layer (`integration/`):** Modular adapters for external services (Google Gemini via Spring AI, OSRM primary routing, optional OpenRouteService, Nominatim geocoding, Overpass safety places, and configurable SMS/Email providers).
6. **Cross-Cutting Infrastructure (`config/`, `security/`, `common/`):** Spring Security, JWT/HttpOnly cookies, CSRF, CORS, Caffeine caching, WebSocket/STOMP, `@Async`/`@Scheduled` workers, global exception handling, logging, and auditing.

---

## 3. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, JavaScript (JSX), Tailwind CSS v4, React Router DOM, Axios, Lucide React, Leaflet + OpenStreetMap (Stage 2) |
| Backend | Java 21 LTS, Spring Boot 4.2.0, Spring Security, Spring Data JPA / Hibernate (`ddl-auto=validate`), Spring WebSocket / STOMP |
| Auth & Security | Stateless JWT in `HttpOnly` cookies, BCrypt password hashing, `CookieCsrfTokenRepository` CSRF protection, Bucket4j rate limiting |
| Database | PostgreSQL 17 + `pgvector`, Flyway migrations, HikariCP connection pooling (PostGIS only if later spatial queries justify it) |
| Caching & Async | Spring Cache + Caffeine (in-memory V1), Spring `@Async` / `@Scheduled` + PostgreSQL `OUTBOX` table |
| AI / RAG | Spring AI 2.1.0 BOM, Google Gemini Free API (separate chat model & embedding model configs), PostgreSQL + `pgvector` |
| Maps & Routing | OpenStreetMap (OSM), OSRM (primary routing), OpenRouteService (modular alternative), Nominatim (geocoding), Overpass API (`safety_places`) |
| Build & Testing | Maven, Docker / Docker Compose, JUnit 5, Spring Security Test, Postman |

---

## 4. Complete Backend Package Structure (`backend/src/main/java/com/sheildai`)

```text
com.sheildai/
├── SheildAiApplication.java
├── config/          # AsyncConfig, CacheConfig, CorsConfig, WebSocketConfig, Jackson
├── security/        # SecurityConfig, JwtProperties, (Stage 1: JWT filter/service, auth context, cookie/CSRF helpers)
├── common/
│   ├── exception/   # ApiException, GlobalExceptionHandler
│   ├── response/    # ApiResponse<T>
│   ├── validation/  # Shared custom validators
│   ├── constants/   # Shared domain/API constants
│   └── util/        # Pure utility helpers
├── user/            # controller, service, repository, entity, dto, mapper, exception
├── contact/         # controller, service, repository, entity, dto, mapper
├── emergency/       # controller, service, repository, entity, dto, mapper, domain
├── location/        # controller, service, repository, entity, dto, integration, domain
├── journey/         # controller, service, repository, entity, dto, mapper, domain
├── route/           # controller, service, repository, entity, dto, integration, domain
├── risk/            # controller, service, repository, entity, dto, engine, domain
├── notification/    # controller, service, repository, entity, dto, integration, delivery, outbox
├── ai/              # controller, service, config, dto, conversation, integration
│   └── rag/         # ingestion, embedding, retrieval, prompt, source
└── dashboard/       # controller, service, dto
```

---

## 5. Module Responsibilities & Key Safety Rules

- **`user`:** Registration, profile view/update, password changes, account deletion (authentication filters/JWT mechanics live in `security`).
- **`contact`:** Emergency contact CRUD, primary contact rules, ownership validation.
- **`emergency`:** One-tap SOS lifecycle, `(user_id, idem_key)` idempotency, single `ACTIVE` SOS constraint, audit trail. Never claims emergency services (112/911) were contacted unless verified.
- **`location`:** Browser GPS ingestion, last-known coordinates, authorized share views, retention cleanup. Never assumes GPS pings always arrive.
- **`journey`:** Safe Journey planning/lifecycle, check-ins, grace periods, escalations, `share_token`. Missed check-ins or GPS pauses are not automatically treated as proof of danger.
- **`route`:** Route comparison via OSRM (and modular ORS), Nominatim geocoding, Overpass safety places. Route calculation is strictly separated from safety scoring.
- **`risk`:** Deterministic rule-based Risk Engine (`LOW`, `MODERATE`, `HIGH`, `CRITICAL`) with transparent `signals`. LLM never decides danger levels or triggers emergency actions.
- **`ai`:** Single RAG-powered Safety Assistant using Gemini chat + separate Gemini embedding model + `pgvector` retrieval, source citations, and safe fallback when context is insufficient. No multi-agent or autonomous tool execution in V1.
- **`notification`:** Transactional `outbox`, scheduled/async retry worker, configurable SMS/Email sender interfaces (no provider hardcoded yet), WebSocket/STOMP push.
- **`dashboard`:** Read-only aggregated status, active alerts, and summaries without duplicating domain logic.

---

## 6. Inter-Module Communication & Reliability

- **Service-to-Service Only:** Modules never access another module's JPA repositories directly; cross-module calls use public service methods (avoiding circular dependencies).
- **Reliability Patterns:**
  - **SOS Fast Path:** `/api/emergency/**` is never throttled by rate limits; duplicate taps use `idempotency_keys`.
  - **Transactional Outbox:** `emergency` and `journey` save state + `outbox` rows in one DB transaction and return immediately; the background worker handles delivery and retries.
  - **Durable Deadlines:** Journey `next_checkin_due` and `grace_expires_at` live in PostgreSQL and are evaluated by scheduled workers—not in-memory timers.
  - **WebSocket Reconnect Sync:** Upon STOMP reconnect, the client re-fetches active SOS/journey state over REST.

---

## 7. Security Boundaries & Environment Configuration

- **Stateless Cookie Auth:** `HttpOnly`, `SameSite` JWT cookie + `CookieCsrfTokenRepository` (`XSRF-TOKEN` / `X-XSRF-TOKEN`). No tokens in `localStorage`.
- **Server-Side Ownership:** Always extract the acting user ID from `SecurityContextHolder`; never trust client-supplied `userId`.
- **Profiles:**
  - `src/main/resources/application.properties` — Shared defaults (`ddl-auto=validate`, Flyway enabled, gzip compression).
  - `src/main/resources/application-local.properties` — Local development overrides.
  - `src/test/resources/application-test.properties` — Isolated test profile settings.
  - `src/main/resources/application-prod.properties` — Strict production environment-variable config (`JWT_COOKIE_SECURE=true`).
  - `.env.example` — Template for DB, JWT, Gemini, OSRM/ORS/Nominatim/Overpass, and future SMS/Email keys.

---

## 8. Testing & Deployment Strategy

- **Testing Architecture (Planned Stages 1–4):**
  - Unit tests for domain rules (`risk/engine`, `journey/domain`, `emergency/domain`, `security`).
  - Service tests with mocked repositories/integrations.
  - Repository & Flyway migration integration tests against PostgreSQL.
  - `@WebMvcTest` / `MockMvc` controller, validation, CSRF, and cross-user ownership (`401`/`403`/`404`) tests.
- **Deployment (V1 vs. Stage 5):**
  - **V1:** Single Dockerized Spring Boot container + PostgreSQL/`pgvector` + Vite React static hosting.
  - **Future Scaling (only if justified by load tests):** Load balancer + 2+ backend containers, Redis for shared Caffeine cache & STOMP broker relay, PostgreSQL read replica.
