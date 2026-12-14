# SHEild AI — Product Requirements Document (PRD)

> **Version:** V1.0 Baseline  
> **Hierarchy:** Defines *what* SHEild AI V1 must do. Visual tokens live in [DESIGN.md](./DESIGN.md); software structure in [ARCHITECTURE.md](./ARCHITECTURE.md); schema in [DATABASE.md](./DATABASE.md); endpoints in [API.md](./API.md).

---

## 1. Problem Statement & Value Proposition

Individuals commuting alone—especially late at night or through unfamiliar areas—lack a single privacy-respecting web platform that combines **one-tap emergency response**, **route-aware journey check-ins**, **deterministic risk transparency**, and **grounded safety guidance**.

**Value Proposition:**  
SHEild AI gives users a responsive browser-based safety companion where **they stay in full control of location sharing**: GPS stays paused until a Safe Journey or SOS is explicitly started, alerts notify only chosen trusted contacts, and every risk assessment shows clear rule-based reasons rather than opaque black-box guesses.

---

## 2. Target Users

1. **Primary User (Protected Individual):** Desktop and mobile browser users (students, commuters, solo travelers) seeking proactive route monitoring, check-ins, and instant SOS alerts.
2. **Secondary User (Trusted / Emergency Contact):** Family members, partners, or friends who receive SMS/email alerts and time-limited live location share links (`share_token`) during an active journey or SOS (no account required to view an active share link).

---

## 3. Core User Journeys (V1)

1. **Onboarding & Account Setup:** Register (`name`, `phone`, `email`, `password`) → Add at least one Emergency Contact → Open User Dashboard.
2. **Emergency SOS Flow:** Tap **SOS** → Optional brief confirm/cancel → Browser captures GPS (with graceful fallback if denied) → Backend creates idempotent `SOS_EVENT`, `IDEMPOTENCY_KEY`, `OUTBOX` notifications, and `AUDIT_LOG` in one transaction → Live WebSocket status + SMS/email alerts to trusted contacts → Periodic 10–15s GPS updates until user resolves SOS.
3. **Safe Journey Monitoring Flow:** Select destination → OSRM compares up to 3 candidate routes scored against `SAFETY_PLACE` data (police within 300 m, hospitals within 500 m) → Pick route & check-in interval → Start journey (generates `share_token`) → Periodic GPS & check-in prompts → If missed, enters grace period (`extend_count` caps retries) → Escalates to trusted contacts via `OUTBOX` if unconfirmed → Marks `COMPLETED` or `CANCELLED` (expires `share_token`).
4. **AI Safety Assistant & Risk Explanation:** User asks safety questions → Spring AI retrieves grounded chunks via RAG (`pgvector`) + Gemini chat model → Explains deterministic `RISK_ASSESSMENT` signals without overriding the rule engine's risk level.

---

## 4. User Stories

- As a new user, I want to register securely and add my emergency contacts so the right people are alerted if I need help.
- As a user, I want my location to stay private and unshared unless I explicitly start a Safe Journey or trigger SOS.
- As a commuter, I want to compare candidate routes with safety scores based on nearby police stations and hospitals before I travel.
- As an active traveler, I want clear check-in prompts and a short grace period before my contacts are alerted, so accidental missed taps don't cause false alarms.
- As a user in distress, I want repeated SOS taps to safely trigger a single active emergency event without rate-limit blocking.
- As a trusted contact, I want a simple link that shows the latest location while the journey is active and stops working automatically once the journey ends.

---

## 5. Functional Requirements

| ID | Module | Requirement |
| --- | --- | --- |
| FR-1 | Authentication & Profile | Register, login, logout using `HttpOnly` JWT cookies, BCrypt hashing, profile view/update, password change, and account deletion. |
| FR-2 | Emergency Contacts | Create, list, view, update, and delete user-owned emergency contacts. |
| FR-3 | SOS Emergency | Trigger one-tap SOS with idempotency key; enforce max 1 `ACTIVE` SOS per user; track 10–15s GPS updates; resolve SOS; record `AUDIT_LOG`. |
| FR-4 | Maps & Route Safety | Geocode via Nominatim, fetch routes via OSRM (pluggable ORS), fetch safety places via Overpass/DB, compute `safety_score` (0–100: `>=80` Ultra Safe, `65–79` Moderate, `<65` Higher Risk). |
| FR-5 | Safe Journey Tracker | Lifecycle (`PLANNED`, `ACTIVE`, `CHECKIN_DUE`, `GRACE_PERIOD`, `CONTACTS_NOTIFIED`, `COMPLETED`, `CANCELLED`), check-in confirmation, grace-period extension, background escalation, `share_token` contact view. |
| FR-6 | Deterministic Risk Engine | Evaluate check-in/grace timers, GPS freshness, route score, active SOS (`CRITICAL` override), and nearby police signals; store `level`, `total_score`, and `signals` JSON. |
| FR-7 | Notifications & Real-Time | Transactional PostgreSQL `OUTBOX` (`SMS`/`EMAIL`), async retry worker, and WebSocket/STOMP live status updates in the browser. |
| FR-8 | AI Safety Assistant | Single RAG-powered assistant using Gemini chat + separate Gemini embedding model + `pgvector` retrieval with source citations; safe fallback when context is lacking; never sets risk level or runs autonomous agentic tools. |
| FR-9 | Dashboard | Displays current safety status, map overview, trusted contacts summary, and paginated history. |

---

## 6. Non-Functional Requirements

- **Security:** Stateless Spring Security, `HttpOnly` + `SameSite` JWT cookies, CSRF protection (`XSRF-TOKEN`), server-derived user ownership (`SecurityContext`), zero leaked secrets or password hashes.
- **Availability & SOS Resilience:** Rate limiting (Bucket4j) must **never** throttle `/api/emergency/**`; SOS creation uses `(user_id, idem_key)` idempotency and single-transaction outbox persistence.
- **Privacy:** Browser geolocation is never requested on Login, Registration, or idle Dashboard views. Missing GPS updates when a browser tab sleeps/locks are treated as `"tracking paused"`, never automatically as an emergency. Location points are retained/cleaned up per retention rules after journeys end.
- **Performance:** Lightweight DTO payloads, gzip compression, paginated history, Caffeine caching for slow-changing read data (places, routes, profiles, contacts—never live GPS or SOS state).

---

## 7. Pages & Screens (Frontend)

- **Public:** `/login`, `/register`, `/share/:token` (read-only trusted contact live view while journey active)
- **Onboarding (Authenticated):** `/onboarding/trusted-contact`, `/onboarding/safety-profile`
- **Authenticated App:** `/dashboard`, `/contacts`, `/emergency`, `/journey`, `/ai-assistant`, `/notifications`, `/profile`

---

## 8. Roles & Permissions

- **V1 Roles:** Single authenticated user role (`USER`) + anonymous read-only access strictly scoped to an active, unexpired `share_token`.
- **Authorization:** Every `/api/contacts/**`, `/api/users/me*`, `/api/journeys/**`, `/api/emergency/**`, and `/api/risk/**` resource verifies ownership against the authenticated user's ID from `SecurityContext`.

---

## 9. Loading, Empty & Error States

- **Loading:** Non-blocking inline spinners and disabled submit buttons to prevent duplicate submissions.
- **Empty:** Clear onboarding prompts when no emergency contacts, journeys, or notifications exist yet.
- **Error:** Normalized `ApiResponse` errors rendered in accessible `AlertBanner` / field error labels; WebSocket disconnects show reconnection status and reload current state over REST.

---

## 10. V1 Scope & Out-of-Scope

### In Scope (V1)
Responsive React web app + Spring Boot modular monolith + PostgreSQL/`pgvector` + OSRM/Nominatim/Overpass + Gemini RAG + WebSocket/STOMP + Outbox worker.

### Out of Scope (Deferred Beyond V1)
- Native iOS/Android mobile apps & mobile push notifications / PWA install flows.
- Microservices, Kafka, RabbitMQ, SQS, Redis cluster, or database sharding.
- Background OS-level GPS tracking when the mobile browser is locked or closed.
- Automatic calling of 112/911 dispatch centers.

---

## 11. Success Criteria

1. End-to-end authentication, ownership-enforced contact CRUD, idempotent SOS, and Safe Journey flows pass integration & manual tests.
2. Zero SOS throttling or synchronous notification-provider blocking on emergency API calls.
3. Full traceability between `PRD.md`, `DATABASE.md`, `API.md`, and implemented code.
