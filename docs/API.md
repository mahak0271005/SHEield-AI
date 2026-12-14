# SHEild AI — Complete V1 API Specification (`API.md`)

> **Hierarchy:** Complete V1 REST & WebSocket API design.  
> **Stage 1 Scope (Section 3):** Authentication, User Profile, and Emergency Contacts (ready for approval, **not implemented in Java controllers yet**).  
> **Future Scope (Section 4):** SOS, Location, Safe Journey, Risk Engine, AI/RAG, Notifications, Dashboard.

---

## 1. Transport, Security & Conventions

- **Base URL:** `http://localhost:8080/api` (no API versioning in V1 single-client web app).
- **Auth Mechanism:** Stateless JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`sheild_auth_token`; `Secure=true` in production). Axios sends `withCredentials: true`.
- **Ownership Rule:** Authenticated user ID is always read from Spring Security's `SecurityContext`—never from client-supplied `userId` fields.
- **CSRF Protection:** `CookieCsrfTokenRepository.withHttpOnlyFalse()` sets `XSRF-TOKEN`; mutating requests send `X-XSRF-TOKEN`. (`GET /api/auth/csrf` or initial `GET` ensures the token cookie is present before `POST /api/auth/login` or `/register`.)
- **Rate Limiting:** Bucket4j throttles `/api/auth/**` (20 req/min/IP) and later `/api/ai/**` & location updates. **`/api/emergency/**` is never throttled.**
- **Pagination:** List endpoints (`history`, `notifications`) use `?page=0&size=20` with lightweight DTOs.

### Standard `ApiResponse<T>` Envelope

```json
{
  "success": true,
  "message": "Operation completed.",
  "data": {},
  "timestamp": "2026-12-13T17:30:00Z"
}
```

Errors return `success: false`, a human-readable `message`, `data: null` (or optional field map if approved), and appropriate HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`).

---

## 2. Environment Variables Required Across Integrations

`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION_MS`, `JWT_COOKIE_NAME`, `JWT_COOKIE_SECURE`, `CORS_ALLOWED_ORIGINS`, `LLM_API_KEY`, `GEMINI_CHAT_MODEL`, `GEMINI_EMBEDDING_MODEL`, `OSRM_BASE_URL`, `ORS_API_KEY`, `NOMINATIM_BASE_URL`, `OVERPASS_BASE_URL`, and future `SMS_*` / `MAIL_*` credentials.

---

## 3. Stage 1 API Scope (Auth, User Profile & Emergency Contacts)

### 3.1 Authentication

| Method | Path | Auth | CSRF | Purpose |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Per SPA policy | Create user (`name`, `phone`, `email`, `password`), BCrypt hash, set JWT cookie (`201`, `400`, `409`, `429`) |
| `POST` | `/api/auth/login` | Public | Per SPA policy | Verify BCrypt password, set `HttpOnly` JWT cookie (`200`, `400`, `401`, `429`) |
| `POST` | `/api/auth/logout` | Public/Auth | Yes | Expire `sheild_auth_token` cookie (`Max-Age=0`) (`200`) |

**Register Request:** `{ "name": "Ananya Sharma", "phone": "+91 98765 43210", "email": "ananya@example.com", "password": "Password@123" }`  
**Login Request:** `{ "email": "ananya@example.com", "password": "Password@123" }`  
**Auth User DTO Response:** `{ "id": 1, "name": "Ananya Sharma", "phone": "+91 98765 43210", "email": "ananya@example.com" }` (never returns `password_hash`).

### 3.2 User Profile

| Method | Path | Auth | CSRF | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/api/users/me` | Required | No | Return authenticated user profile (`200`, `401`) |
| `PUT` | `/api/users/me` | Required | Yes | Update `name` and `phone` (`200`, `400`, `401`) |
| `PUT` | `/api/users/me/password` | Required | Yes | Verify `currentPassword`, update BCrypt `password_hash` with `newPassword` (`200`, `400`, `401`) |
| `DELETE` | `/api/users/me` | Required | Yes | Delete authenticated user & cascade contacts, clear JWT cookie (`200`, `401`) |

### 3.3 Emergency Contacts

All endpoints enforce `contact.user_id == authenticatedUserId`.

| Method | Path | Auth | CSRF | Purpose |
| --- | --- | --- | --- | --- |
| `POST` | `/api/contacts` | Required | Yes | Add contact (`name`, `phone`, optional `email`) (`201`, `400`, `401`) |
| `GET` | `/api/contacts` | Required | No | List authenticated user's contacts (`200`, `401`) |
| `GET` | `/api/contacts/{id}` | Required | No | Get single owned contact (`200`, `401`, `404`) |
| `PUT` | `/api/contacts/{id}` | Required | Yes | Update owned contact (`200`, `400`, `401`, `404`) |
| `DELETE` | `/api/contacts/{id}` | Required | Yes | Delete owned contact (`200`, `401`, `404`) |

*(Full JSON payload examples and validation regex rules are also maintained in [API_CONTRACT.md](./API_CONTRACT.md).)*

---

## 4. Future V1 APIs (Stages 2–3 — Not Implemented in Stage 1)

### 4.1 SOS Emergency (`emergency`) — *Stage 2*
- `POST /api/emergency/sos` (requires `Idempotency-Key` UUID header; **never rate-limited**; saves `SOS_EVENT`, `IDEMPOTENCY_KEY`, `OUTBOX` rows, and `AUDIT_LOG` in one transaction).
- `POST /api/emergency/sos/{id}/location` (compact GPS `{ latitude, longitude, accuracy, recordedAt }` every 10–15s while active).
- `POST /api/emergency/sos/{id}/resolve` (resolves active SOS, logs `AUDIT_LOG`).
- `GET /api/emergency/sos/active` & `GET /api/emergency/sos/history?page=0&size=20`.

### 4.2 Safe Journey & Route Comparison (`route`, `journey`, `location`) — *Stage 2*
- `POST /api/journeys/routes/compare` (queries OSRM for up to 3 routes, scores against `SAFETY_PLACE` data, returns `safety_score` & label; does not persist unselected routes).
- `POST /api/journeys` (create/start journey, generates `share_token`), `POST /api/journeys/{id}/checkin`, `POST /api/journeys/{id}/extend`, `POST /api/journeys/{id}/location`, `POST /api/journeys/{id}/complete`, `POST /api/journeys/{id}/cancel`.
- `GET /api/journeys/active` & `GET /api/journeys/history?page=0&size=20`.
- `GET /api/share/{shareToken}` (public read-only endpoint returning only the latest `LOCATION_POINT` while `ended_at` is null; returns `410 Gone` or `404` once ended).

### 4.3 Risk Engine, AI Assistant, Notifications & Dashboard — *Stages 2–3*
- `GET /api/risk/current` & `GET /api/risk/history?page=0&size=20` (rule-based `LOW`/`MODERATE`/`HIGH`/`CRITICAL` + `signals` reasons).
- `POST /api/ai/chat` (rate-limited; Gemini chat + `pgvector` RAG retrieval + source citations).
- `GET /api/notifications?page=0&size=20` & WebSocket `/ws` STOMP topics (`/user/queue/alerts`, `/user/queue/journey`).
- `GET /api/dashboard/summary` (lightweight aggregated overview).

---

## 5. External Integrations & Failure Handling

- **Nominatim / Overpass / OSRM / ORS:** Respect public usage limits (User-Agent header, request throttling, Caffeine caching for place & route lookups). If external maps/routing degrades, fail gracefully with clear fallback messages; **never block SOS trigger** even if geocoding/routing fails.
- **Privacy:** Never persist or broadcast GPS coordinates unless the user actively triggered a journey or SOS. Treat missing browser GPS updates as `"tracking paused"`, not as an automatic emergency.
