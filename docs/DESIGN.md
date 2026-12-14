# SHEild AI — Design System & UX Specification

> **Hierarchy:** Defines *how* SHEild AI looks, feels, and behaves across desktop and mobile browsers.

---

## 1. Visual Direction & Design Principles

SHEild AI uses an **editorial, dark-burgundy personal safety aesthetic**—calm, trustworthy, human-centered, and immediately legible in low-light environments without generic bright-white SaaS dashboards or noisy gradients.

- **Emergency Clarity:** High-contrast controls for SOS and active journey states; calm muted tones during standby.
- **Privacy Visibility:** Explicit status indicators (`"Private by design"`, `"You control sharing"`, `"Location sharing is paused"`).
- **Minimalist Depth:** Elevated dark-plum cards (`backdrop-blur-md`) over deep burgundy canvas and decorative city-map imagery.

---

## 2. Color Tokens (Design System)

Defined in `src/index.css` via Tailwind v4 `@theme`:

| Token | Hex | Role |
| --- | --- | --- |
| `--color-burgundy` | `#24151E` | Primary page background |
| `--color-wine` | `#301C28` | Form inputs, active navigation pills, subtle surface panels |
| `--color-plum` | `#1A1219` | Elevated cards, headers, modal/drawer containers |
| `--color-rose` | `#AD6685` | Primary action buttons, SOS emphasis, focus rings |
| `--color-muted-pink` | `#C0809A` | Primary button hover, validation error text/borders |
| `--color-teal` | `#277D78` | Safe status indicators, Safe Journey accent, met password rules |
| `--color-champagne` | `#C6A96B` | Brand accent (`AI`), links, primary badges, informational icons |
| `--color-mauve` | `#72505F` | Subtle borders and dividers |
| `--color-grey-pink` | `#A58A98` | Secondary body copy, helper text, inactive nav items |
| `--color-warm-white` | `#E9DCE2` | Primary headings, labels, input text |

---

## 3. Typography

- **Display / Headings (`--font-serif`):** `"Playfair Display", Georgia, serif` — Used for `SHEild AI` wordmark, hero headlines, authentication card titles, and section headers.
- **UI / Body (`--font-sans`):** `"Inter", system-ui, -apple-system, sans-serif` — Used for form labels, inputs, buttons, badges, tables, and alerts.
- **Scale & Discipline:** Keep weights limited to `400`, `500`, `600`, `700`; avoid decorative fonts or all-caps clutter.

---

## 4. Spacing, Layout & Responsive Behavior

- **Auth & Onboarding Layout (`AuthLayout`):** Full-viewport decorative abstract city-map background (`auth-map-bg.jpg`) with subtle dark-burgundy overlay; 2-column grid on desktop (`lg:grid-cols-12`: brand/headline/privacy pills left, `max-w-[440px]` card right) collapsing cleanly to single column on tablet/mobile (`< 1024px`).
- **App Shell (`DashboardLayout`):** Sticky top bar (`max-w-7xl`), desktop horizontal nav (`lg:flex`), mobile 2-column collapsible drawer (`Menu`/`X`), zero horizontal overflow (`overflow-x: hidden`).
- **Touch Targets:** Inputs (`py-2.5`) and buttons (`py-2.5` / `min-h-[40px]`) sized comfortably for mobile tapping.

---

## 5. Reusable UI Components

Located in `src/components/`:
- `BrandMark`: Shield icon + serif `SHEild AI` wordmark.
- `InputField`: Labeled input with required indicator, optional right action slot (`Show`/`Hide`), `aria-invalid`, and `aria-describedby` error linking.
- `Button`: `primary` (dusty rose) and `secondary` (dark wine + mauve border) variants with built-in loading spinner and disabled guard.
- `AlertBanner`: `error`, `success`, and `info` status alerts (`role="alert"` / `role="status"`).

---

## 6. Forms, Navigation & States

- **Validation Feedback:** Validate on submit (and clear per-field errors on change); show live requirement checklist for new passwords.
- **Loading States:** Replace CTA label with active verb + spinner (`"Signing in..."`) and block duplicate submissions.
- **Empty States:** Dashed mauve container explaining the next action (e.g., `"No trusted contacts added yet"`).
- **Error States:** Clear human-readable message; never display raw HTTP codes or stack traces.
- **Map & Geolocation UX:** Request GPS only on explicit Safe Journey / SOS start. If the browser tab goes to background or GPS pauses, display a clear `"Tracking paused — keep this page open"` banner.

---

## 7. Accessibility

- Explicit `<label htmlFor>` on every control, keyboard-navigable toggles with `aria-pressed` / `aria-label`, visible `focus-visible:ring-2` outlines, and WCAG-friendly light-on-dark contrast (`#E9DCE2` / `#C6A96B` on `#1A1219`).

---

## 8. Page-Level Guidance

- **Login / Register:** Keep visual hierarchy faithful to the approved dark-burgundy map layout; avoid extra marketing clutter.
- **Dashboard:** Top readiness bar + 3 core pillar cards (SOS, Safe Journey, AI Assistant) + Map Overview + Trusted Contacts summary + Activity log.
- **Emergency SOS:** Prominent, unambiguous trigger with brief accidental-tap safeguard and clear active alert status.
- **Safe Journey:** Split map + route comparison cards (`Ultra Safe`, `Moderate`, `Higher Risk`) + active check-in countdown.
