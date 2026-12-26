# Grobot Ecosystem: All that you need to make your own Grobot.

## About the Project

Grobot is a **work-in-progress**, fully open source, interactive plant monitoring robot. Its goal is to encourage both kids and adults to take better care of their plants through a gamified experience, adapting its behaviour and responses based on how the user interacts with it.

> **Live Public Beta:** [grobot-dashboard.pages.dev](https://grobot-dashboard.pages.dev) — *(Note: the free backend sleeps after 15 min of inactivity; use the in-app **Wake Server** button if prompted.)*

---

## Intro Video

<!-- YouTube embed – Grobot introduction short -->
<a href="https://youtube.com/shorts/FiVdCFkAqFk?si=NA1cAENFp8xfccr_" target="_blank">
  <img src="https://img.youtube.com/vi/FiVdCFkAqFk/hqdefault.jpg" alt="Grobot Intro Video" width="360" />
</a>

*(Click the thumbnail to watch on YouTube)*

---

## System Blueprint

<img width="600" alt="Grobot System Blueprint" src="https://github.com/user-attachments/assets/71b983c1-0fbb-4478-a665-a268b9af661c" />

---

## Folder Structure

```
grobot-ecosystem/
├── firmware/          # ESP32 embedded OS — eye animations, sensors, Wi-Fi, WebSockets
├── server/            # Node.js backend — Express 5 REST API, Better Auth, WebSockets, Prisma
└── web/               # React 19 + Tailwind v4 frontend — Auth, Devices, Live Dashboard
```

---

## What's Working Right Now

### Firmware (`/firmware`)
- Dual-core FreeRTOS execution (eyes on Core 1, sensors + Wi-Fi on Core 0)
- Procedural spring-physics eye animations driven by mood state
- Capacitive touch pat detection
- Soil moisture, temperature, humidity, light sensor readings (BME280 + ADC)
- Wi-Fi auto-connect with captive portal fallback for credential setup
- Live WebSocket telemetry streaming to the backend server
- Mood-based idle behaviour system (happy → bored → sleepy → neglected timeline)

**To run the firmware you need:**
- An **ESP32** board (Dev Module or equivalent)
- **TFT_eSPI** library — display driver
- **Grobot_Animations** library — spring-physics eye rendering engine
- **ArduinoJson** (v7.x) — JSON serialisation
- **WebSockets** by Markus Sattler — WebSocket client
- **Adafruit BME280** + **Adafruit Unified Sensor** — environmental sensor drivers

### Server (`/server`)
- Express 5 REST API with **Better Auth** (Email/Password, Google & GitHub OAuth, session cookies)
- Device registration, API key management, and remote command dispatch
- Native WebSocket server — dual path routing (`/ws/robot` for ESP32, user-scoped `/ws/dashboard` for browser)
- Live telemetry ingestion from Grobot into an in-memory buffer, auto-flushed to PostgreSQL (Neon)
- Automated smoke & integration test suite (`npm test`)
- Prisma ORM with PostgreSQL (tested with [Neon](https://neon.tech))

**To run the server you need:**
- **Node.js** v18 or later
- **npm** (comes with Node)
- A **PostgreSQL database** — Neon (serverless Postgres) is recommended and free to start
- All npm dependencies (installed via `npm install`) — key ones: Express, Better Auth, Prisma, ws, zod, dotenv

### Frontend (`/web`)
- **React 19 + Vite + Tailwind CSS v4** responsive web app (desktop, tablet, mobile)
- Better Auth login/signup UI (Email/Password + Google & GitHub OAuth) + protected routes + custom 404 page
- Live device list connected to `/api/v1/devices`
- Dashboard UI with radial gauges, progress bars, area charts, and offline state

---

## Public Beta (v1) Roadmap

### Completed
- [x] **ESP32 Firmware Core:** Dual-core FreeRTOS, procedural eye animations (`Grobot_Animations`), touch patting, sensors, Wi-Fi captive portal, WebSocket streaming
- [x] **Backend Auth & DB:** Better Auth (Email, Google, GitHub), Prisma + Neon PostgreSQL, user-scoped `/ws/dashboard` WebSockets, automated `npm test` suite
- [x] **Frontend Auth & Shell:** Responsive Login/Signup UI, protected routes, profile & sign-out flow, custom 404 fallback
- [x] **Live Devices Connection:** Removed mock data and connected `/devices`, `/dashboard`, and `TopNavbar` to `/api/v1/devices`
- [x] **Add / Pair / Delete Robot UI:** 2-step Add Robot modal (`apiKey` reveal + copy), card menu (`Copy API Key`, `Edit`), and 10s safety-timer Delete confirmation
- [x] **Live Dashboard Telemetry:** Connected `dashboardView` to `/api/v1/telemetry/:deviceId` (`1D`/`1W`/`1M` aggregation) + live `/ws/dashboard` WebSocket updates
- [x] **Telemetry DB Downsampling:** Kept 5s live WS stream while throttling Postgres writes to 1 reading per 5 min per robot
- [x] **Profile & Frontend Polish:** Built Profile view with Hotstar-style Grobot avatar picker, random Grobot avatars on signup/OAuth, display name editing, linked accounts, and removed the 8.65 MB placeholder image
- [x] **Production Deployment:** Hosted `server/` on Render, `web/` on Cloudflare Pages, restricted CORS, and enabled Google & GitHub OAuth

### Remaining / Post-Beta
- [ ] **Firmware Captive Portal:** Allow entering `apiKey` & server URL in `WiFiPortal` without editing code
- [ ] **Settings View & Mood Table:** Design preferences page (`settingsView.jsx`) and expanded mood table logic

---

## Going Deeper

The above is a quick overview of what's needed to get each part running.

> For a full step-by-step setup guide — including exact configuration, environment variables, database setup, and flashing instructions — check each folder's own README:
> - **[firmware/Readme.md](./firmware/Readme.md)** — complete firmware setup and flashing guide
> - **[server/Readme.md](./server/Readme.md)** — complete server setup, database config, and API reference

