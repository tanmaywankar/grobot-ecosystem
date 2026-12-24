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
├── Readme.md              # Public GitHub overview
├── firmware/
│   ├── Grobot_OS/         # ESP32 FreeRTOS dual-core firmware (Arduino / C++)
│   └── libraries/         # Vendored libs (Grobot_Animations, TFT_eSPI, WiFiManager, WebSockets, etc.)
├── server/
│   ├── auth.js            # Better Auth config (Prisma adapter, Google/GitHub OAuth, hooks)
│   ├── db.js              # PrismaClient + @prisma/adapter-pg + explicit .env path loading
│   ├── server.js          # Express 5 app, Better Auth mount, WebSocket servers (/ws/robot, /ws/dashboard)
│   ├── middleware/        # Legacy authGuard.js (to be migrated to Better Auth)
│   ├── routes/            # auth.js (legacy), device.js, telemetry.js
│   └── prisma/
│       └── schema.prisma  # User, Session, Account, Verification, Device, TelemetryLog
└── web/
    ├── src/
    │   ├── App.jsx        # React Router v7 + ProtectedRoute / PublicOnlyRoute + 404 fallback
    │   ├── index.css      # Tailwind v4 @theme design tokens + top-loading-bar CSS
    │   ├── lib/           # auth-client.js (Better Auth React client)
    │   ├── data/          # devices.js (MOCK data — to be replaced by live API/WS)
    │   ├── layouts/       # rootLayout.jsx (TopNavbar + LeftNavbar + BottomNavbar)
    │   ├── components/    # topNavbar, leftNavbar, bottomNavbar, deviceCard, dashboard/*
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
* **Design Tokens ([`web/src/index.css`](file:///d:/Work/grobot-ecosystem/web/src/index.css)):**
  * Canvas background: `#181A19` (`bg-canvas`)
  * Card background: `#1F211F` (`bg-card`)
  * Track / secondary surface: `#292D29` (`bg-track`)
  * Placeholder / subtle border: `#3C423C` (`border-placeholder`)
  * Primary accent (Mint): `#99FFD5` (`text-mint`, `bg-mint`)
  * Primary text: `#DEFFF2` (`text-text-main`)
  * Muted text: `#879B93` (`text-text-muted`)
  * Font: `"Poppins", sans-serif` (weights `font-medium` 500 and `font-light` 300)
* **Auth UI Layout:**
  * Desktop-only left hero panel (`hidden lg:flex`, hidden on mobile and tablets `< 1024px`).
  * Max container width capped at `max-w-[1180px]` on wide displays.
  * Notifications and Support/About pages were intentionally removed — **do not re-add them** unless explicitly asked.
* **Verification:** Always run `npm run lint` and `npm run build` in `web/` after frontend changes.

### Firmware (`firmware/Grobot_OS/`) Rules
* **Dual-Core FreeRTOS Separation:**
  * **Core 1 (`loop()`):** Runs `updateDisplay()` (`TFT_eSPI` + `TFT_eSprite` + `Grobot_Animations`) with `vTaskDelay(pdMS_TO_TICKS(10))` to feed the Task Watchdog Timer. **Never block Core 1 with network or sensor delays.**
  * **Core 0:** Runs `sensorTask`, `wifiTask`, and `networkTask`.

---

## 4. Current Progress Audit (What Works vs. What's Mock/Unbuilt)

### ✅ Completed & Verified
1. **Database & Auth Backend (`server/`):**
   * Better Auth (`better-auth@^1.4.22`) integrated with Prisma + Neon PostgreSQL.
   * Email/Password sign-up & sign-in, Google OAuth, and GitHub OAuth working.
   * `databaseHooks.user.create.before` sets `emailVerified: true` and `accountLinking.trustedProviders: ["google", "github"]` prevents `account_not_linked` errors.
   * `/api/auth/error` intercepted and redirected to `${FRONTEND_URL}/404`.
2. **Auth & Navigation Frontend (`web/`):**
   * `web/src/lib/auth-client.js` configured (`createAuthClient` pointing to `VITE_API_URL || http://localhost:8080`).
   * `loginView.jsx` & `signupView.jsx` wired to Better Auth (email/password + Google/GitHub + top `.top-loading-bar` animation + error alerts).
   * `ProtectedRoute` & `PublicOnlyRoute` guards in `App.jsx`.
   * `NotFoundView` (`/404` & wildcard `*` catch-all).
   * `topNavbar.jsx` & `profileView.jsx` display live `session.user` data and working `signOut()`.
3. **Visual UI Components (`web/`):**
   * `devicesView.jsx` + `deviceCard.jsx` (tactile hover/click scale & opacity transitions).
   * `dashboardView.jsx` + `RadialGaugeCard`, `ProgressBarCard`, `AreaChartCard`, `OverallConditionCard`, `OfflineDeviceView`, `RobotSelector`.
4. **Firmware (`firmware/Grobot_OS/`):**
   * Procedural eye animations (`Grobot_Animations`), touch patting, mood timeline (`GrobotMoods`), BME280/ADC sensors (`Sensor`), Wi-Fi captive portal (`WiFiPortal`), and WebSocket client (`GrobotNetwork`).

---

## 5. Known Bugs & Technical Debt (Fix Before Production)

1. **Legacy JWT Auth on Device Routes (`server/routes/device.js` & `server/routes/telemetry.js`):**
   * `device.js` still protects routes with the old `authGuard` (`req.user.userId` from JWT) instead of Better Auth's `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`. Logged-in Better Auth users cannot call `/api/v1/devices` yet until this is bridged.
2. **Global WebSocket Broadcast Privacy Leak (`server/server.js`):**
   * `dashboardClients` is currently a flat `Set()`. `broadcastToDashboard(payload)` sends **every robot's telemetry to every connected browser**. Needs to be scoped by `userId` (authenticate `/ws/dashboard` via Better Auth session cookie and only send a user their own devices' updates).
3. **Telemetry DB Volume (`server/routes/telemetry.js` & `server/server.js`):**
   * ESP32 streams every 5 seconds into `telemetryBuffer`, flushed every 10 minutes. At scale, 5-second raw inserts will quickly exhaust Neon's 0.5 GB free tier. Should downsample/aggregate (e.g. save 1 DB snapshot per device every 5–15 minutes while still streaming 5-second live updates over WebSockets) and/or prune old logs.
4. **Broken Link on Login Screen (`web/src/views/loginView.jsx`):**
   * `"Forgot password?"` links to `/forgot-password`, which currently falls through to `NotFoundView`. Either implement password reset flow or remove/hide the link until ready.
5. **Account/Device Sub-pages are Placeholders:**
   * `settingsView.jsx` is a stub (`<h1>Settings</h1>`).
   * `profileView.jsx` `"Personal Information"` row has no action/modal yet, and `"Pro Plan • Active"` is static text.
   * `devicesView.jsx` `handleAddDevice` only logs to console.

---

## 6. Remaining Roadmap to v1 Launch

### Phase 1: Backend API & WebSocket Wiring (`server/`)
1. Replace `authGuard` in `device.js` (and protected endpoints in `telemetry.js`) with a Better Auth session middleware (`auth.api.getSession`).
2. Add `GET /api/v1/telemetry/:deviceId` (if missing or verify existing) to return recent historical readings for `AreaChartCard`.
3. Scope `dashboardClients` in `server.js` by `userId` using the Better Auth session cookie during WebSocket upgrade.
4. Downsample DB telemetry writes (keep 5s WebSocket live stream, persist to Postgres at a sustainable interval).

### Phase 2: Frontend Live Data & Device Management (`web/`)
1. Replace mock `INITIAL_DEVICES` in `devicesView.jsx` and `RobotSelector.jsx` with live `GET /api/v1/devices` calls.
2. Build **Add Device Modal** (`POST /api/v1/devices`) that displays the generated `apiKey` once (with copy button) + **Rename / Delete** device actions (`PATCH` / `DELETE /api/v1/devices/:id`).
3. Connect `dashboardView.jsx` to live `/ws/dashboard` WebSocket events + historical telemetry API.
4. Build out `settingsView.jsx` (units `°C`/`°F`, thresholds `minSoilMoisture`, `idealTempMin`, etc. backed by `Device` model fields already in Prisma!).

### Phase 3: Firmware v1 Pairing & Production Sync (`firmware/Grobot_OS/`)
1. Ensure `WiFiPortal.cpp` lets makers enter **Server Host/URL + Device `apiKey`** alongside Wi-Fi credentials in the captive portal (so users don't have to hardcode `Secrets.h`).
2. Verify WSS (`wss://`) connection from ESP32 to the Render-hosted backend.

### Phase 4: Production Deployment
1. Push `server/` to **Render** and configure env vars: `DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `FRONTEND_URL`, `GITHUB_CLIENT_ID/SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `HARDWARE_API_KEY`.
2. Deploy `web/` to **Cloudflare Pages** (build command: `npm run build`, output: `dist`, env: `VITE_API_URL`).
3. Add production OAuth callback URLs (`https://<render-domain>/api/auth/callback/google` and `/github`) in Google Cloud Console & GitHub Developer Settings.
