# SHEild AI — Frontend

AI-Powered Personal Safety, Safe Journey Monitoring, and Emergency Assistance Platform (React + Vite + Tailwind CSS).

> **Current Phase:** Frontend architecture setup + Authentication module (`/login` and `/register`).
> Future modules (Dashboard, Emergency SOS, Trusted Contacts, Safe Journey, AI Safety Assistant, Notifications, Profile) have route placeholders and folder structure prepared for incremental development.

## Tech Stack

- React + Vite (JSX)
- Tailwind CSS v4 (design tokens configured in `src/index.css`)
- React Router DOM
- Axios
- Lucide React

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` if needed:
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api
   VITE_USE_MOCK_AUTH=true
   ```
   - When `VITE_USE_MOCK_AUTH=true`, the in-memory mock adapter (`src/services/mock/mockAuthAdapter.js`) lets you test registration and login UI flows locally without a running backend.
   - Demo test account in mock mode: `demo@sheild.ai` / `Password@123`.
   - Note: Mock mode is strictly for UI testing and does **not** provide real security.

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

## Connecting the Spring Boot Backend

1. Set `VITE_USE_MOCK_AUTH=false` and verify `VITE_API_BASE_URL=http://localhost:8080/api` in `.env`.
2. Configure CORS in Spring Security to allow your frontend origin (e.g. `http://localhost:5173`) with `allowCredentials(true)`.
3. Issue `HttpOnly`, `Secure` (in production), `SameSite` cookies for JWT/session auth, and expose CSRF protection compatible with `XSRF-TOKEN` / `X-XSRF-TOKEN` (or adjust `src/services/api.js`).
4. Align endpoint payloads with `docs/API_CONTRACT.md` inside `src/features/auth/services/authService.js`.

