import express from "express";
import cors from "cors";
import "dotenv/config";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { auth } from "./auth.js";
import deviceRoutes from "./routes/device.js";
import telemetryRouter, { sendBufferToDB, telemetryBuffer, bufferTelemetryReading } from "./routes/telemetry.js";
import http from "http";
import { WebSocketServer } from "ws";
import { prisma } from "./db.js";

const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);
const PORT = process.env.PORT || 8080;

// Setup native WebSocket servers
const robotWss = new WebSocketServer({ noServer: true });
const dashboardWss = new WebSocketServer({ noServer: true });

const robotClients = new Map(); // key: deviceId, value: ws 
const dashboardClients = new Set(); // set of active browser sockets so that there are no two devices with same id

app.set("robotClients", robotClients);

// Route incoming WebSocket connections by URL path
server.on("upgrade", async (request, socket, head) => {
  let pathname = "";
  try {
    pathname = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`).pathname;
  } catch {
    socket.destroy();
    return;
  }
  //check if the current communication is with robo or with dashboard
  if (pathname === "/ws/robot") {
    robotWss.handleUpgrade(request, socket, head, (ws) => {
      // if its from robo then use the robo server to emit connection request
      robotWss.emit("connection", ws, request);
    });
  } else if (pathname === "/ws/dashboard") {
    // Authenticate dashboard WebSocket using Better Auth session cookie
    try {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      });

      if (!session || !session.user) {
        socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
        socket.destroy();
        return;
      }

      dashboardWss.handleUpgrade(request, socket, head, (ws) => {
        ws.userId = session.user.id;
        dashboardWss.emit("connection", ws, request);
      });
    } catch (err) {
      console.error("[WS Dashboard Auth Error]:", err.message);
      socket.write("HTTP/1.1 500 Internal Server Error\r\n\r\n");
      socket.destroy();
    }
  } else {
    //if its from neither then just exit
    socket.destroy();
  }
});

// Broadcast helper for web browsers (scoped strictly to the device owner's userId)
function broadcastToDashboard(payload, ownerUserId) {
  if (!ownerUserId) return;
  const message = JSON.stringify(payload);
  for (const client of dashboardClients) {
    if (client.readyState === 1 && client.userId === ownerUserId) {
      client.send(message);
    }
  }
}

// 1. ESP32 Robot WebSocket Handler
robotWss.on("connection", async (ws, req) => {
  ws.on("error", (err) => {
    console.error("[WS Robot Socket Error]:", err.message);
  });

  const apiKey = req.headers["x-api-key"];
  const clientId = req.headers["x-device-id"] || "Unknown";

  if (!apiKey) {
    console.log("[WS Robot] Rejected: Missing x-api-key");
    ws.close(4001, "API Key Required");
    return;
  }

  try {
    const device = await prisma.device.findUnique({ where: { apiKey } });
    if (!device) {
      console.log(`[WS Robot] Rejected: Invalid key (${clientId})`);
      ws.close(4002, "Device Not Recognized");
      return;
    }

    ws.deviceId = device.id;
    ws.userId = device.userId;
    ws.lastSeen = Date.now();

    // If there is an existing socket for this device, clean up the old zombie connection
    if (robotClients.has(device.id)) {
      const oldWs = robotClients.get(device.id);
      if (oldWs && oldWs !== ws) {
        oldWs.isReplaced = true;
        oldWs.terminate();
      }
    }

    //adds the device in in our roboclients list
    robotClients.set(device.id, ws);

    await prisma.device.update({
      where: { id: device.id },
      data: { status: "ONLINE", lastSeen: new Date() },
    });

    broadcastToDashboard({
      event: "device:status",
      deviceId: device.id,
      status: "ONLINE",
    }, device.userId);

    console.log(`[WS Robot] Online: ${device.name} (${device.id})`);

    let lastMetricsLog = 0;

    ws.on("message", (data, isBinary) => {
      if (isBinary) return; 

      ws.lastSeen = Date.now();

      try {
        const raw = JSON.parse(data.toString());
        if (raw.type === "telemetry") {
          const temperature = Number(raw.temperature);
          const humidity = Number(raw.humidity);
          const light = Number(raw.light);
          const soilMoisture = Number(raw.soilMoisture);

          if (
            !Number.isFinite(temperature) ||
            !Number.isFinite(humidity) ||
            !Number.isFinite(light) ||
            !Number.isFinite(soilMoisture)
          ) {
            return;
          }

          const rawAdcNum =
            raw.rawAdc !== undefined && raw.rawAdc !== null ? Number(raw.rawAdc) : null;

          const newReading = {
            deviceId: device.id,
            temperature,
            humidity,
            light,
            soilMoisture,
            rawAdc: Number.isFinite(rawAdcNum) ? rawAdcNum : null,
            createdAt: new Date(),
          };

          // Always stream 5s live updates to browser; downsample DB writes to 1 per 5 min
          bufferTelemetryReading(newReading);
          broadcastToDashboard({
            event: "telemetry:new",
            data: newReading,
          }, device.userId);

          // Log real-time metrics once every ~60 seconds to avoid spamming the log
          const now = Date.now();
          if (now - lastMetricsLog >= 60000) {
            lastMetricsLog = now;
            console.log(
              `[Telemetry] ${device.name} | Temp: ${newReading.temperature}°C | Hum: ${newReading.humidity}% | Soil: ${newReading.soilMoisture}% (Raw: ${newReading.rawAdc ?? "N/A"}) | Light: ${newReading.light} | Buffer: ${telemetryBuffer.length}`
            );
          }
        }
      } catch (err) {
        console.error("[WS Telemetry Parse Error]:", err.message);
      }
    });

    ws.on("close", async (code, reason) => {
      // If this socket was replaced by a newer connection, don't delete from map or mark OFFLINE
      if (ws.isReplaced) {
        return;
      }

      if (robotClients.get(device.id) === ws) {
        robotClients.delete(device.id);
      }

      const reasonStr = reason ? reason.toString() : "No reason provided";
      console.log(`[WS Robot] Disconnected: ${device.name} (${device.id}) [Code: ${code}, Reason: ${reasonStr}]`);

      try {
        await prisma.device.update({
          where: { id: device.id },
          data: { status: "OFFLINE", lastSeen: new Date() },
        });

        broadcastToDashboard({
          event: "device:status",
          deviceId: device.id,
          status: "OFFLINE",
        }, device.userId);
      } catch (err) {
        console.error("[WS Disconnect Error]:", err.message);
      }
    });
  } catch (err) {
    console.error("[WS Auth Error]:", err.message);
    ws.close(1011, "Internal Server Error");
  }
});

// 2. Web Dashboard WebSocket Handler
dashboardWss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.on("pong", () => {
    ws.isAlive = true;
  });
  ws.on("error", (err) => {
    console.error("[WS Dashboard Socket Error]:", err.message);
  });

  dashboardClients.add(ws);
  console.log("[WS Dashboard] Web client connected");

  ws.on("close", () => {
    dashboardClients.delete(ws);
    console.log("[WS Dashboard] Web client disconnected");
  });
});

// Keep idle dashboard WebSockets alive through Render's proxy
const dashboardHeartbeat = setInterval(() => {
  for (const ws of dashboardClients) {
    if (ws.isAlive === false) {
      dashboardClients.delete(ws);
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);
dashboardHeartbeat.unref?.();

// REST Middleware & Routes
const allowedOrigins = new Set([
  "http://localhost:5173",
  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map((u) => u.trim().replace(/\/+$/, ""))
    .filter(Boolean),
]);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
}));

// Intercept Better Auth's default error page and redirect to frontend 404/error view
app.get("/api/auth/error", (req, res) => {
  const frontendUrl =
    (process.env.FRONTEND_URL || "")
      .split(",")
      .map((u) => u.trim().replace(/\/+$/, ""))
      .find(Boolean) || "http://localhost:5173";
  const errorQuery = req.query.error ? `?error=${encodeURIComponent(req.query.error)}` : "";
  res.redirect(`${frontendUrl}/404${errorQuery}`);
});

// Mount Better Auth handler (must be mounted before express.json body parser)
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.use("/api/v1/devices", deviceRoutes);
app.use("/api/v1/telemetry", telemetryRouter);

// Lightweight health check route for uptime monitors (UptimeRobot, cron jobs)
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

// Check every 10s if connected robots have sent telemetry recently
// (ESP32 sends every 5s; if silent for >20s, the socket is dead)
const heartbeatInterval = setInterval(() => {
  const now = Date.now();
  for (const [deviceId, ws] of robotClients.entries()) {
    if (now - (ws.lastSeen || 0) > 20000) {
      console.log(`[WS Inactivity] Robot ${deviceId} quiet for >20s (missed telemetry), terminating dead socket.`);
      ws.terminate();
    }
  }
}, 10000);

// Graceful Shutdown (SIGINT = Ctrl+C locally, SIGTERM = Render/cloud stopping the process)
async function gracefulShutdown(signal) {
  console.log(`${signal} received. Shutting down... Flushing buffer to database.`);
  clearInterval(heartbeatInterval);
  await sendBufferToDB();
  process.exit(0);
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

server.listen(PORT, async () => {
  console.log(`HTTP and native WebSockets running on port: ${PORT}`);
  try {
    // Clear any stale ONLINE statuses left over from a prior server restart/sleep
    await prisma.device.updateMany({
      where: { status: "ONLINE" },
      data: { status: "OFFLINE" },
    });
  } catch (err) {
    console.error("[Startup Status Reset Error]:", err.message);
  }
});
