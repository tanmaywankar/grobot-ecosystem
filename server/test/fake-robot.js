import "dotenv/config";
import WebSocket from "ws";

const WS_URL = process.env.WS_URL || "ws://localhost:8080/ws/robot";
const API_KEY = process.argv[2] || process.env.ROBOT_API_KEY;

if (!API_KEY) {
  console.error(
    "[FakeRobot] Missing API key. Set ROBOT_API_KEY in server/.env or pass it as an argument: npm run fake-robot -- <apiKey>"
  );
  process.exit(1);
}

let temp = 27.5;
let humidity = 58;  
let soil = 52;
let light = 1850;

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
const drift = (v, step, min, max) =>
  Number(clamp(v + (Math.random() - 0.5) * 2 * step, min, max).toFixed(1));

console.log(`[FakeRobot] Connecting to ${WS_URL}...`);
const ws = new WebSocket(WS_URL, {
  headers: {
    "x-api-key": API_KEY,
    "x-device-id": "FakeGrobot-Sim",
  },
});

let timer = null;

function sendReading() {
  if (ws.readyState !== WebSocket.OPEN) return;

  temp = drift(temp, 0.4, 20, 36);
  humidity = Math.round(drift(humidity, 1.5, 30, 85));
  soil = Math.round(drift(soil, 1.2, 15, 85));
  light = Math.round(drift(light, 120, 200, 3900));

  const payload = {
    type: "telemetry",
    temperature: temp,
    humidity,
    light,
    soilMoisture: soil,
    rawAdc: 4095 - Math.round((soil / 100) * 2500),
  };

  ws.send(JSON.stringify(payload));
  console.log(
    `[FakeRobot] Sent -> Temp: ${temp}°C | Hum: ${humidity}% | Soil: ${soil}% | Light: ${light}`
  );
}

ws.on("open", () => {
  console.log("[FakeRobot] Connected! Streaming telemetry every 5s (Ctrl+C to stop)...");
  sendReading();
  timer = setInterval(sendReading, 5000);
});

ws.on("message", (raw) => {
  console.log("[FakeRobot] Command received from server:", raw.toString());
});

ws.on("close", (code, reason) => {
  clearInterval(timer);
  console.log(`[FakeRobot] Disconnected (Code: ${code}, Reason: ${reason?.toString() || "none"})`);
  process.exit(0);
});

ws.on("error", (err) => {
  console.error("[FakeRobot] Connection error:", err.message);
});

process.on("SIGINT", () => {
  console.log("\n[FakeRobot] Shutting down...");
  clearInterval(timer);
  ws.close(1000, "Simulator stopped");
});
