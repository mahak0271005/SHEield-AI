# SHEild AI — Stage 1 API Contract (Proposed)

> **Status:** Proposed contract for Stage 1 (`users` and `emergency_contacts`), aligned with the finalized ER diagram and Spring Boot backend foundation (`ApiResponse` envelope, `HttpOnly` JWT cookie authentication, and CSRF protection).
>
> **Note:** Pending user approval before Stage 1 backend implementation begins.

---

## 1. Base URL, Transport & Security Model

- **Base URL:** `http://localhost:8080/api` (configured on the frontend via `VITE_API_BASE_URL`)
- **Content-Type:** `application/json`
- **Authentication:** Stateless JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`sheild_auth_token`; `Secure=true` in production).
  - The browser sends the cookie automatically when Axios sets `withCredentials: true`.
  - Protected endpoints identify the user strictly from Spring Security's `SecurityContext` principal—never from a `userId` supplied in request bodies or query parameters.
- **Password Hashing:** `BCrypt` (`BCryptPasswordEncoder`).
- **Rate Limiting:** Bucket4j filter on `/api/auth/**` (20 requests/min per IP) to mitigate brute-force login/registration attempts.
- **CSRF Protection:** `CookieCsrfTokenRepository.withHttpOnlyFalse()` issues an `XSRF-TOKEN` cookie readable by the SPA.
  - All state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) must send the `X-XSRF-TOKEN` header matching the `XSRF-TOKEN` cookie (Axios handles this automatically via `xsrfCookieName` and `xsrfHeaderName`).
  - Helper endpoint or initial `GET` (such as `GET /api/auth/csrf` or `GET /api/users/me`) can be called on app startup to ensure the `XSRF-TOKEN` cookie is issued before `POST /api/auth/login` or `POST /api/auth/register`. *(Alternatively, `/api/auth/login` and `/api/auth/register` can be CSRF-exempt while authenticated endpoints enforce CSRF—to be confirmed.)*

---

## 2. Standard Response & Error Format

All endpoints return the backend's `ApiResponse<T>` envelope:

### Success Envelope

```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": { },
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```

### Error Envelope

```json
{
  "success": false,
  "message": "Human-readable error description",
  "data": null,
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```

### Standard HTTP Status Codes

| Code | Meaning |
| --- | --- |
| `200 OK` | Request succeeded |
| `201 Created` | Resource created (`register`, `POST /api/contacts`) |
| `400 Bad Request` | Validation failure or malformed JSON |
| `401 Unauthorized` | Missing, invalid, or expired JWT cookie / invalid credentials |
| `403 Forbidden` | Invalid/missing CSRF token or user does not own the requested resource |
| `404 Not Found` | Requested contact or user record does not exist |
| `409 Conflict` | Duplicate email on registration |
| `429 Too Many Requests` | Rate limit exceeded on `/api/auth/**` |
| `500 Internal Server Error` | Unexpected server failure (no stack traces exposed) |

---

## 3. Authentication Endpoints

### 3.1 Register User

- **Endpoint:** `POST /api/auth/register`
- **Auth Required:** No (Public)
- **CSRF Required:** Per confirmed SPA CSRF policy
- **Purpose:** Create a new user account, hash password with BCrypt, and set the `HttpOnly` JWT authentication cookie.

**Request Body:**
```json
{
  "name": "Ananya Sharma",
  "email": "ananya@example.com",
  "phone": "+91 98765 43210",
  "password": "Password@123"
}
```

**Validation Rules:**
- `name`: Required, non-blank, 2–100 characters.
- `email`: Required, valid email format, max 150 characters, normalized to lowercase, unique in `users`.
- `phone`: Required, non-blank, 8–20 characters matching phone format (`^\+?[\d\s()-]{8,20}$`).
- `password`: Required, 8–72 characters (BCrypt safe limit), must include at least 1 uppercase letter and 1 digit.

**Responses:**
- `201 Created` + `Set-Cookie: sheild_auth_token=<jwt>; HttpOnly; SameSite=Lax; Path=/`
```json
{
  "success": true,
  "message": "Account created successfully.",
  "data": {
    "id": 1,
    "name": "Ananya Sharma",
    "email": "ananya@example.com",
    "phone": "+91 98765 43210"
  },
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```
- `400 Bad Request` — Validation error.
- `409 Conflict` — Email already registered.
- `429 Too Many Requests` — Auth rate limit exceeded.

---

### 3.2 Login User

- **Endpoint:** `POST /api/auth/login`
- **Auth Required:** No (Public)
- **CSRF Required:** Per confirmed SPA CSRF policy
- **Purpose:** Verify credentials against BCrypt `password_hash` and issue an `HttpOnly` JWT cookie.

**Request Body:**
```json
{
  "email": "ananya@example.com",
  "password": "Password@123"
}
```

**Validation Rules:**
- `email`: Required, valid email format.
- `password`: Required, non-blank.

**Responses:**
- `200 OK` + `Set-Cookie: sheild_auth_token=<jwt>; HttpOnly; SameSite=Lax; Path=/`
```json
{
  "success": true,
  "message": "Signed in successfully.",
  "data": {
    "id": 1,
    "name": "Ananya Sharma",
    "email": "ananya@example.com",
    "phone": "+91 98765 43210"
  },
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```
- `400 Bad Request` — Validation error.
- `401 Unauthorized` — Invalid email or password (generic message to prevent email enumeration).
- `429 Too Many Requests` — Auth rate limit exceeded.

---

### 3.3 Logout User

- **Endpoint:** `POST /api/auth/logout`
- **Auth Required:** No (or Authenticated; clears cookie regardless)
- **CSRF Required:** Yes
- **Purpose:** Clear the `sheild_auth_token` cookie (`Max-Age=0`).

**Responses:**
- `200 OK` + `Set-Cookie: sheild_auth_token=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/`
```json
{
  "success": true,
  "message": "Signed out successfully.",
  "data": null,
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```

---

## 4. User Profile Endpoints

All `/api/users/me*` endpoints require a valid authenticated JWT cookie (`401 Unauthorized` if missing/invalid).

### 4.1 Get Current User

- **Endpoint:** `GET /api/users/me`
- **Auth Required:** Yes
- **CSRF Required:** No (`GET`)

**Responses:**
- `200 OK`
```json
{
  "success": true,
  "message": "User profile retrieved.",
  "data": {
    "id": 1,
    "name": "Ananya Sharma",
    "email": "ananya@example.com",
    "phone": "+91 98765 43210"
  },
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```
- `401 Unauthorized` — No active session.

---

### 4.2 Update Current User Profile

- **Endpoint:** `PUT /api/users/me`
- **Auth Required:** Yes
- **CSRF Required:** Yes
- **Purpose:** Update the authenticated user's profile fields (`name`, `phone`). Email changes are excluded in Stage 1 to keep identity simple and safe.

**Request Body:**
```json
{
  "name": "Ananya R. Sharma",
  "phone": "+91 98765 43210"
}
```

**Validation Rules:**
- `name`: Required, non-blank, 2–100 characters.
- `phone`: Required, non-blank, 8–20 characters matching phone format.

**Responses:**
- `200 OK`
```json
{
  "success": true,
  "message": "Profile updated successfully.",
  "data": {
    "id": 1,
    "name": "Ananya R. Sharma",
    "email": "ananya@example.com",
    "phone": "+91 98765 43210"
  },
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```
- `400 Bad Request` — Validation failure.
- `401 Unauthorized` — Not authenticated.

---

### 4.3 Change Password

- **Endpoint:** `PUT /api/users/me/password`
- **Auth Required:** Yes
- **CSRF Required:** Yes
- **Purpose:** Verify `currentPassword` using BCrypt, hash `newPassword`, and update `password_hash`.

**Request Body:**
```json
{
  "currentPassword": "Password@123",
  "newPassword": "NewPassword@456"
}
```

**Validation Rules:**
- `currentPassword`: Required, non-blank, must match existing `password_hash`.
- `newPassword`: Required, 8–72 characters, at least 1 uppercase letter and 1 digit, must differ from `currentPassword`.

**Responses:**
- `200 OK`
```json
{
  "success": true,
  "message": "Password updated successfully.",
  "data": null,
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```
- `400 Bad Request` — Validation failure or current password incorrect (or `401` if treated as auth failure—`400` avoids logging the user out in the UI).
- `401 Unauthorized` — Not authenticated.

---

### 4.4 Delete Current User Account

- **Endpoint:** `DELETE /api/users/me`
- **Auth Required:** Yes
- **CSRF Required:** Yes
- **Purpose:** Delete the authenticated user's account (and cascade delete owned `emergency_contacts`) and clear the `HttpOnly` JWT cookie.

**Responses:**
- `200 OK` + cleared auth cookie
```json
{
  "success": true,
  "message": "Account deleted successfully.",
  "data": null,
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```
- `401 Unauthorized` — Not authenticated.

---

## 5. Emergency Contacts Endpoints

All `/api/contacts*` endpoints require an authenticated user (`401 Unauthorized` otherwise). Ownership is strictly enforced by querying/filtering with the authenticated user's ID from `SecurityContext`.

### 5.1 Create Emergency Contact

- **Endpoint:** `POST /api/contacts`
- **Auth Required:** Yes
- **CSRF Required:** Yes

**Request Body:**
```json
{
  "name": "Priya Nair",
  "phone": "+91 98111 22334",
  "email": "priya.nair@example.com"
}
```

**Validation Rules:**
- `name`: Required, non-blank, 2–100 characters.
- `phone`: Required, non-blank, 8–20 characters matching phone format.
- `email`: Optional (or required if confirmed), valid email format when provided, max 150 characters.

**Responses:**
- `201 Created`
```json
{
  "success": true,
  "message": "Emergency contact added.",
  "data": {
    "id": 10,
    "name": "Priya Nair",
    "phone": "+91 98111 22334",
    "email": "priya.nair@example.com"
  },
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```
- `400 Bad Request` — Validation error.
- `401 Unauthorized` — Not authenticated.

---

### 5.2 List Emergency Contacts

- **Endpoint:** `GET /api/contacts`
- **Auth Required:** Yes
- **CSRF Required:** No (`GET`)

**Responses:**
- `200 OK`
```json
{
  "success": true,
  "message": "Emergency contacts retrieved.",
  "data": [
    {
      "id": 10,
      "name": "Priya Nair",
      "phone": "+91 98111 22334",
      "email": "priya.nair@example.com"
    }
  ],
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```

---

### 5.3 Get Single Emergency Contact

- **Endpoint:** `GET /api/contacts/{id}`
- **Auth Required:** Yes
- **CSRF Required:** No (`GET`)

**Responses:**
- `200 OK` — Returns `{ id, name, phone, email }` inside `data` if owned by the authenticated user.
- `404 Not Found` (or `403 Forbidden`) — Contact does not exist or belongs to another user.

---

### 5.4 Update Emergency Contact

- **Endpoint:** `PUT /api/contacts/{id}`
- **Auth Required:** Yes
- **CSRF Required:** Yes

**Request Body:**
```json
{
  "name": "Priya Nair",
  "phone": "+91 98111 22334",
  "email": "priya.updated@example.com"
}
```

**Validation Rules:** Same as `POST /api/contacts`.

**Responses:**
- `200 OK` — Returns updated `{ id, name, phone, email }` inside `data`.
- `400 Bad Request` — Validation failure.
- `404 Not Found` (or `403 Forbidden`) — Contact not found or not owned by user.

---

## 6. Pending Backend Integration — Email OTP Verification (Step 2)

> **Status:** Not implemented in the backend yet. [otpService.js](../frontend/src/features/auth/services/otpService.js) is separated from the UI and explicitly reports when OTP endpoints are unavailable rather than faking verification.

| Method | Path | Request Body | Expected Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/otp/send` | `{ "email": "ananya@example.com" }` | Generate and dispatch a 6-digit OTP via Email |
| `POST` | `/api/auth/otp/verify` | `{ "email": "ananya@example.com", "code": "123456" }` | Validate the 6-digit Email OTP and mark email verified |


---

### 5.5 Delete Emergency Contact

- **Endpoint:** `DELETE /api/contacts/{id}`
- **Auth Required:** Yes
- **CSRF Required:** Yes

**Responses:**
- `200 OK`
```json
{
  "success": true,
  "message": "Emergency contact deleted.",
  "data": null,
  "timestamp": "2026-12-13T06:52:49.123Z"
}
```
- `404 Not Found` (or `403 Forbidden`) — Contact not found or not owned by user.

---

## 6. Pending Backend Integration — Email OTP Verification (Step 2)

> **Status:** Not implemented in the backend yet. [otpService.js](../frontend/src/features/auth/services/otpService.js) is separated from the UI and explicitly reports when OTP endpoints are unavailable rather than faking verification.

| Method | Path | Request Body | Expected Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/otp/send` | `{ "email": "ananya@example.com" }` | Generate and dispatch a 6-digit OTP via Email |
| `POST` | `/api/auth/otp/verify` | `{ "email": "ananya@example.com", "code": "123456" }` | Validate the 6-digit Email OTP and mark email verified |

