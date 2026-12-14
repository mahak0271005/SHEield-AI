# SHEild AI — Coding Agent & Team Engineering Rules (`AGENTS.md`)

These rules apply to all contributors and AI coding agents working in the **SHEild AI** repository.

---

## 1. Source of Truth & Inspection First

1. Always inspect existing files, `docs/`, and the current codebase before proposing edits or writing new code.
2. Respect the document hierarchy:
   - `PRD.md` → `DESIGN.md` → `ARCHITECTURE.md` → `DATABASE.md` → `API.md` → `IMPLEMENTATION_PLAN.md`
3. Treat the attached **ER diagram** and **API Scaling Plan PDF** as the frozen V1 baseline. If a conflict appears, report it and ask before silently changing schemas or architecture.

---

## 2. Code Quality & Modularity

- Write clean, readable, beginner/intermediate-friendly **Java 21** and **React JSX** code.
- Keep classes and components small, focused on one responsibility, and free of premature abstractions or excessive interfaces.
- Follow standard Java (`PascalCase` classes, `camelCase` methods/variables) and React (`PascalCase` components, `camelCase` hooks/services) naming conventions.
- Never duplicate logic across files; extract shared helpers only when genuinely reused.
- Add concise comments explaining *why* non-obvious business rules or safety constraints exist (never narrate obvious syntax).

---

## 3. Architecture & Dependency Boundaries

- **Modular Monolith Only:** Keep all backend modules inside `backend/`. Do not introduce microservices, Kafka, RabbitMQ, SQS, or Kubernetes without explicit approval.
- **Strict Layering (Backend):** `Controller` → `Service` → `Repository` → `Entity`. Controllers use DTOs only (`ApiResponse<T>`) and must never expose JPA entities. Modules must not access another module's repositories directly.
- **Minimal Dependencies:** Do not add new Maven or npm dependencies unless justified and compatible with Java 21 / Spring Boot 4.2.0 / React 19.

---

## 4. Database & Flyway Rules

- **Flyway owns all schema changes** (`src/main/resources/db/migration/V{N}__*.sql`).
- `spring.jpa.hibernate.ddl-auto` must remain `validate`—never `create`, `create-drop`, or `update`.
- Never edit an already-applied Flyway migration; add a new sequential migration instead.
- Never invent tables or columns outside `DATABASE.md` without user approval.

---

## 5. Security & Privacy Rules

- Never hardcode secrets, API keys, passwords, or database credentials—always use environment variables (`.env` stays untracked).
- Never store JWTs, session secrets, or passwords in `localStorage` or `sessionStorage`. Use `HttpOnly`, `SameSite` cookies + CSRF protection.
- Always derive the acting user from Spring Security's `SecurityContextHolder`; never trust a client-supplied `userId`.
- Never expose `password_hash` or stack traces in API responses.
- **SOS Fast Path:** Never rate-limit `/api/emergency/**`; keep SOS idempotent.
- Never request browser geolocation on Login, Registration, or idle views.

---

## 6. Testing, Documentation & Git Discipline

- Run `mvn test` (backend) and `npm run build` (frontend) after changes and report only verified results.
- Keep `API.md` / `API_CONTRACT.md` and `DATABASE.md` updated whenever approved changes occur.
- Do not perform unnecessary rewrites of working code or implement future stages before explicit approval.
- Never commit `.env`, `node_modules/`, `target/`, `dist/`, or real user credentials.
