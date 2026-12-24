import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { prisma } from "../db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = path.resolve(__dirname, "..");
const TEST_PORT = 8099;
const BASE_URL = `http://localhost:${TEST_PORT}`;
const WS_BASE_URL = `ws://localhost:${TEST_PORT}`;
const TEST_EMAIL = `smoke_${Date.now()}@grobot.io`;

let serverProc;
let sessionCookie = "";
let createdDeviceId = "";
let createdApiKey = "";

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/health`);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Timed out waiting for test server to start");
}

describe("Grobot Server Smoke & Auth Integration Tests", () => {
  before(async () => {
    serverProc = spawn(process.execPath, ["server.js"], {
      cwd: SERVER_DIR,
      env: {
        ...process.env,
        PORT: String(TEST_PORT),
        BETTER_AUTH_URL: BASE_URL,
      },
      stdio: "pipe",
    });

    await waitForServer(BASE_URL);
  });

  after(async () => {
    try {
      await prisma.session.deleteMany({ where: { user: { email: TEST_EMAIL } } });
      await prisma.account.deleteMany({ where: { user: { email: TEST_EMAIL } } });
      await prisma.user.deleteMany({ where: { email: TEST_EMAIL } });
    } catch (err) {
      console.error("Test cleanup warning:", err.message);
    }

    if (serverProc && !serverProc.killed) {
      serverProc.kill("SIGTERM");
    }
    await prisma.$disconnect();
  });

  it("GET /health returns 200 ok", async () => {
    const res = await fetch(`${BASE_URL}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
  });

  it("GET /api/auth/ok returns 200 ok", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/ok`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
  });

  it("GET /api/auth/error redirects to frontend /404", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/error?error=test_err`, {
      redirect: "manual",
    });
    assert.equal(res.status, 302);
    const location = res.headers.get("location");
    assert.ok(location?.includes("/404?error=test_err"));
  });

  it("rejects unauthenticated requests to protected routes with 401", async () => {
    const devRes = await fetch(`${BASE_URL}/api/v1/devices`);
    assert.equal(devRes.status, 401);

    const flushRes = await fetch(`${BASE_URL}/api/v1/telemetry/flush`, {
      method: "POST",
    });
    assert.equal(flushRes.status, 401);
  });

  it("rejects unauthenticated /ws/dashboard WebSocket connections", async () => {
    await assert.rejects(
      () =>
        new Promise((resolve, reject) => {
          const ws = new WebSocket(`${WS_BASE_URL}/ws/dashboard`);
          ws.on("open", () => {
            ws.close();
            resolve();
          });
          ws.on("error", reject);
          ws.on("unexpected-response", (_req, res) => {
            reject(new Error(`HTTP ${res.statusCode}`));
          });
        }),
      /HTTP 401|401/
    );
  });

  it("signs up via Better Auth and receives session cookie", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:5173",
      },
      body: JSON.stringify({
        email: TEST_EMAIL,
        password: "TestPassword123!",
        name: "Smoke Test User",
      }),
    });
    assert.equal(res.status, 200);
    sessionCookie = res.headers.get("set-cookie") || "";
    assert.ok(sessionCookie.length > 0, "Expected Better Auth session cookie");
  });

  it("accepts authenticated /ws/dashboard WebSocket connections", async () => {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(`${WS_BASE_URL}/ws/dashboard`, {
        headers: { Cookie: sessionCookie },
      });
      ws.on("open", () => {
        ws.close();
        resolve();
      });
      ws.on("error", reject);
    });
  });

  it("creates, lists, and updates a device with Better Auth session", async () => {
    const createRes = await fetch(`${BASE_URL}/api/v1/devices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: sessionCookie,
      },
      body: JSON.stringify({ name: "TestBot", plantType: "Fern" }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.success, true);
    assert.ok(created.device?.id);
    assert.ok(created.device?.apiKey?.startsWith("gb_"));
    createdDeviceId = created.device.id;
    createdApiKey = created.device.apiKey;

    const listRes = await fetch(`${BASE_URL}/api/v1/devices`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.ok(listBody.devices.some((d) => d.id === createdDeviceId));

    const patchRes = await fetch(`${BASE_URL}/api/v1/devices/${createdDeviceId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: sessionCookie,
      },
      body: JSON.stringify({ name: "TestBot Renamed" }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = await patchRes.json();
    assert.equal(patchBody.device.name, "TestBot Renamed");
  });

  it("ingests telemetry, flushes to DB, and reads telemetry history", async () => {
    const ingestRes = await fetch(`${BASE_URL}/api/v1/telemetry`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "grobot-key": createdApiKey,
      },
      body: JSON.stringify({
        temperature: 25.5,
        humidity: 60.0,
        light: 450,
        soilMoisture: 55,
      }),
    });
    assert.equal(ingestRes.status, 200);

    const flushRes = await fetch(`${BASE_URL}/api/v1/telemetry/flush`, {
      method: "POST",
      headers: { Cookie: sessionCookie },
    });
    assert.equal(flushRes.status, 200);

    const historyRes = await fetch(
      `${BASE_URL}/api/v1/telemetry/${createdDeviceId}`,
      { headers: { Cookie: sessionCookie } }
    );
    assert.equal(historyRes.status, 200);
    const historyBody = await historyRes.json();
    assert.ok(historyBody.count >= 1);
  });

  it("deletes the test device", async () => {
    const delRes = await fetch(`${BASE_URL}/api/v1/devices/${createdDeviceId}`, {
      method: "DELETE",
      headers: { Cookie: sessionCookie },
    });
    assert.equal(delRes.status, 200);
  });
});
