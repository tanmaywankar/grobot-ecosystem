# GROBOT ECOSYSTEM — Architecture, Rules & Roadmap (`DESIGN.md`)

> **Purpose of this file:** This is the single source of truth for any AI coding agent or developer working on **Grobot Ecosystem**. Read this completely before making edits so you understand the end goal, current state, architectural constraints, and what **not** to break.

---

## 1. Vision & End Goal

**Concept:** *"What if WALL-E was a planting robot?"* — A fully self-hosted, open-source, interactive ESP32 plant companion robot paired with a full-stack web platform.

* **Own the entire stack (no 3rd-party IoT clouds):** Firmware (`C++` on ESP32), Backend (`Node.js` + `Express 5` + `ws` + `Prisma`), Database (`PostgreSQL` on Neon), and Web App (`React 19` + `Vite` + `Tailwind v4`).
* **Target Hosting:**
  * **Frontend (`web/`):** Cloudflare Pages (static build from `web/dist`, `VITE_API_URL` env var).
  * **Backend (`server/`):** Render (Node.js web service with persistent HTTP + native WebSocket server).
  * **Database:** Neon Serverless PostgreSQL.

---

## 2. Repository & Branch Structure

```text
grobot-ecosystem/
├── DESIGN.md              # This handoff & architecture spec
├── Readme.md              # Public GitHub overview & Public Beta checklist
├── firmware/
│   ├── Grobot_OS/         # ESP32 FreeRTOS dual-core firmware (Arduino / C++)
│   └── libraries/         # Vendored libs (Grobot_Animations, TFT_eSPI, WiFiManager, WebSockets, etc.)
├── server/
│   ├── auth.js            # Better Auth config (Prisma adapter, Google/GitHub OAuth, hooks)
│   ├── db.js              # PrismaClient + @prisma/adapter-pg + explicit .env path loading
│   ├── server.js          # Express 5 app, Better Auth mount, WebSocket servers (/ws/robot, /ws/dashboard)
│   ├── middleware/        # authGuard.js (Better Auth session verification)
│   ├── routes/            # device.js, telemetry.js
│   ├── test/              # api.test.js (Node built-in smoke & integration tests)
│   └── prisma/
│       └── schema.prisma  # User, Session, Account, Verification, Device, TelemetryLog
└── web/
    ├── src/
    │   ├── App.jsx        # React Router v7 + ProtectedRoute / PublicOnlyRoute + 404 fallback
    │   ├── index.css      # Tailwind v4 @theme design tokens + top-loading-bar CSS
    │   ├── context/       # DevicesContext.jsx (shared live device state)
    │   ├── lib/           # auth-client.js, devices.js
    │   ├── layouts/       # rootLayout.jsx (TopNavbar + LeftNavbar + BottomNavbar)
    │   ├── components/    # topNavbar, leftNavbar, bottomNavbar, deviceCard, AddDeviceModal, DeviceActionModals, dashboard/*
    │   └── views/         # devicesView, dashboardView, settingsView, profileView, loginView, signupView, notFoundView
```

### Git Branches
* **`main`:** Active v1 development branch (where all full-stack v1 work continues).
* **`og-fullstack`:** Frozen archive snapshot on GitHub preserving the original full-stack milestone for resume/portfolio reference. **Do not force-push or delete `og-fullstack`.**

---

## 3. Strict Rules for AI Agents (DOs & DON'Ts)

### Database & Data Integrity
* **NEVER** run `prisma migrate reset`, `prisma db push --force-reset`, or drop tables. The live Neon database contains real users, devices, and thousands of telemetry logs.
* **KEEP `User.passwordHash` as `String?`** in [`server/prisma/schema.prisma`](file:///d:/Work/grobot-ecosystem/server/prisma/schema.prisma) so legacy user rows remain intact.
* All Better Auth timestamp columns (`updatedAt`) must retain `@default(now()) @updatedAt` so existing rows don't fail schema pushes.

### Backend (`server/`) Rules & Gotchas
* **Express 5 Wildcard Syntax:** Express 5 uses `path-to-regexp` v6+. **NEVER** use `app.all("/api/auth/*", ...)`. Always use named wildcards:
  `app.all("/api/auth/*splat", toNodeHandler(auth));`
* **Middleware Order in [`server/server.js`](file:///d:/Work/grobot-ecosystem/server/server.js):**
  1. `cors({ origin: ..., credentials: true })`
  2. Custom `/api/auth/error` redirect interceptor (forwards to `${FRONTEND_URL}/404`)
  3. `app.all("/api/auth/*splat", toNodeHandler(auth))` **MUST stay BEFORE `express.json()`** — Better Auth reads the raw request stream; putting `express.json()` before it breaks auth endpoints.
  4. `app.use(express.json())`
* **`.env` Path Resolution:** [`server/db.js`](file:///d:/Work/grobot-ecosystem/server/db.js) explicitly resolves `server/.env` via `fileURLToPath` so running `node server/server.js` from the repo root still loads `DATABASE_URL` and OAuth keys.
* **Never commit secrets:** Never hardcode or print `.env` secrets (`DATABASE_URL`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `HARDWARE_API_KEY`).
* **Mandatory Backend Verification:** After any edit in `server/`, run `cd server && npm test` and verify all tests pass before finishing.

### Frontend (`web/`) Rules & Design System
* **Scope Discipline:** Only modify files directly relevant to the user's request. Do not refactor or alter unrelated components/views.
* **Solid Material Design Style (No Glassmorphism):**
  * Use solid surfaces (`bg-card`, `bg-[#242724]`, `bg-[#3A1E1E]`), **not** frosted glass (`backdrop-blur-*`) or translucent washes (`bg-track/60`).
  * No thin outer card/modal outlines; use solid elevation + shadows. Where inputs or pill buttons have outlines, use chonky `border-2` (`border-placeholder` / `border-mint`).
* **Design Tokens ([`web/src/index.css`](file:///d:/Work/grobot-ecosystem/web/src/index.css)):**
  * Canvas background: `#181A19` (`bg-canvas`)
  * Card background: `#1F211F` (`bg-card`)
  * Track / secondary surface: `#292D29` (`bg-track`)
  * Placeholder / subtle border: `#3C423C` (`border-placeholder`)
  * Primary accent (Mint): `#99FFD5` (`text-mint`, `bg-mint`)
  * Primary text: `#DEFFF2` (`text-text-main`)
  * Muted text: `#879B93` (`text-text-muted`)
  * Font: `"Poppins", sans-serif` (weights `font-medium` 500 and `font-light` 300)
* **Auth & App Layout:**
  * Desktop-only left hero panel (`hidden lg:flex`, hidden on mobile and tablets `< 1024px`).
  * Max container width capped at `max-w-[1180px]` on wide displays.
  * Notifications and Support/About pages were intentionally removed — **do not re-add them** unless explicitly asked.
* **Verification:** Always run `npm run lint` and `npm run build` in `web/` after frontend changes.

### Firmware (`firmware/Grobot_OS/`) Rules
* **Dual-Core FreeRTOS Separation:**
  * **Core 1 (`loop()`):** Runs `updateDisplay()` (`TFT_eSPI` + `TFT_eSprite` + `Grobot_Animations`) with `vTaskDelay(pdMS_TO_TICKS(10))` to feed the Task Watchdog Timer. **Never block Core 1 with network or sensor delays.**
  * **Core 0:** Runs `sensorTask`, `wifiTask`, and `networkTask`.

---

## 4. Current Progress Audit (What Works vs. What's Remaining)

### ✅ Completed & Verified
1. **Database & Auth Backend (`server/`):**
   * Better Auth (`better-auth@^1.7.12`) integrated with Prisma + Neon PostgreSQL.
   * Email/Password sign-up & sign-in, Google OAuth, and GitHub OAuth working.
   * `databaseHooks.user.create.before` sets `emailVerified: true` and `accountLinking.trustedProviders: ["google", "github"]` prevents `account_not_linked` errors.
   * `/api/auth/error` intercepted and redirected to `${FRONTEND_URL}/404`.
   * [`server/middleware/authGuard.js`](file:///d:/Work/grobot-ecosystem/server/middleware/authGuard.js) migrated to Better Auth session verification (`auth.api.getSession`), legacy `server/routes/auth.js` removed, and `POST /api/v1/telemetry/flush` protected.
   * `/ws/dashboard` WebSocket upgrades authenticated via Better Auth cookie, and `broadcastToDashboard` scoped strictly by `device.userId`.
   * Automated 10-test smoke & integration suite added in [`server/test/api.test.js`](file:///d:/Work/grobot-ecosystem/server/test/api.test.js) (`npm test`).
2. **Auth & Navigation Frontend (`web/`):**
   * `web/src/lib/auth-client.js` configured (`createAuthClient` pointing to `VITE_API_URL || http://localhost:8080`).
   * `loginView.jsx` & `signupView.jsx` wired to Better Auth (email/password + Google/GitHub + top `.top-loading-bar` animation + error alerts).
   * `ProtectedRoute` & `PublicOnlyRoute` guards in `App.jsx` with centered loading states.
   * `NotFoundView` (`/404` & wildcard `*` catch-all).
   * `topNavbar.jsx` & `profileView.jsx` display live `session.user` data and working `signOut()`.
3. **Live Devices & Material Management UI (`web/`):**
   * Deleted mock `web/src/data/devices.js`; created [`DevicesContext.jsx`](file:///d:/Work/grobot-ecosystem/web/src/context/DevicesContext.jsx) + [`lib/devices.js`](file:///d:/Work/grobot-ecosystem/web/src/lib/devices.js) wired to `GET /api/v1/devices` (plus basic v1 `"Sleeping"` / `"Happy"` / `"Sad"` mood derivation).
   * [`AddDeviceModal.jsx`](file:///d:/Work/grobot-ecosystem/web/src/components/AddDeviceModal.jsx): 2-step Material Design modal (Step 1: Name + Plant Type &rarr; `POST /api/v1/devices`; Step 2: `apiKey` reveal + Copy button).
   * [`deviceCard.jsx`](file:///d:/Work/grobot-ecosystem/web/src/components/deviceCard.jsx): Displays truncated `plantType` + `...` menu (`Copy API Key`, `Edit`, `Delete`).
   * [`DeviceActionModals.jsx`](file:///d:/Work/grobot-ecosystem/web/src/components/DeviceActionModals.jsx): Solid Material `EditDeviceModal` (`PATCH`) and `DeleteDeviceModal` with a 10-second safety countdown timer (`DELETE`).
4. **Dashboard UI & Firmware (`web/` & `firmware/Grobot_OS/`):**
   * Dashboard visual components (`RadialGaugeCard`, `ProgressBarCard`, `AreaChartCard`, `OverallConditionCard`, `OfflineDeviceView`, `RobotSelector`) ready for live telemetry wiring.
   * Firmware: Procedural eye animations (`Grobot_Animations`), touch patting, mood timeline (`GrobotMoods`), BME280/ADC sensors (`Sensor`), Wi-Fi captive portal (`WiFiPortal`), and WebSocket client (`GrobotNetwork`).

---

## 5. Known Bugs & Technical Debt (Fix Before Production)

1. **Dashboard Telemetry Still Static ([`web/src/views/dashboardView.jsx`](file:///d:/Work/grobot-ecosystem/web/src/views/dashboardView.jsx)):**
   * `DevicesContext` initializes default `telemetry` (`0`s and `[]` chartData). Needs wiring to `GET /api/v1/telemetry/:deviceId` and live `/ws/dashboard` WebSocket events (`telemetry:new` & `device:status`).
2. **Telemetry DB Volume (`server/routes/telemetry.js` & `server/server.js`):**
   * ESP32 streams every 5 seconds into `telemetryBuffer`, flushed every 10 minutes. At scale, 5-second raw inserts will quickly exhaust Neon's 0.5 GB free tier. Downsample DB writes (e.g. persist 1 snapshot every few minutes while keeping 5-second live WebSocket updates).
3. **CORS Wildcard & Unused Packages (`server/server.js` & `server/package.json`):**
   * CORS currently returns `callback(null, true)` for all origins; restrict to `localhost:5173` + `process.env.FRONTEND_URL` before production. Unused `socket.io`, `bcryptjs`, `jsonwebtoken` can also be removed.
4. **Frontend Polish (`web/`):**
   * `accountPlaceholder.png` is **8.65 MB** — compress to WebP.
   * `"Forgot password?"` in `loginView.jsx` links to `/forgot-password` (hits `NotFoundView`).
   * `settingsView.jsx` is a stub (`<h1>Settings</h1>`) — can be completed post-Beta or v1.1.

---

## 6. Remaining Roadmap to Public Beta (v1)

1. **Live Dashboard Telemetry (`web/`):**
   * Fetch historical telemetry from `GET /api/v1/telemetry/:deviceId` for `AreaChartCard`.
   * Connect to `/ws/dashboard` WebSocket so sensor gauges, progress bars, and `ONLINE`/`OFFLINE` card status update live.
2. **Telemetry DB Downsampling (`server/`):**
   * Keep 5s live WebSocket broadcasts, throttle DB persistence per device, and clean up unused npm packages + tighten CORS.
3. **Frontend Polish (`web/`):**
   * Compress `accountPlaceholder.png` (8.65 MB &rarr; WebP) and clean up/hide `"Forgot password?"` link for Beta.
4. **Firmware Captive Portal (`firmware/Grobot_OS/WiFiPortal.cpp`):**
   * Allow makers to enter their `apiKey` & server URL in the Wi-Fi portal without editing `Secrets.h`.
5. **Production Deployment:**
   * Host `server/` on **Render** and `web/` on **Cloudflare Pages** (`VITE_API_URL`), configure env vars, and publish Google & GitHub OAuth apps with production callback URLs.
