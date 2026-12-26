import { z } from "zod";
import { Router } from "express";
import { prisma } from "../db.js";
import { authGuard } from "../middleware/authGuard.js";

const router = Router();

// In-memory buffer & DB downsampling (persist 1 reading per device every 5 min)
export const telemetryBuffer = [];
const sendInterval = 10 * 60 * 1000; // 10 minutes
const DB_SAMPLE_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes per device
const lastPersistedAt = new Map();

export function bufferTelemetryReading(reading) {
  const now = Date.now();
  const last = lastPersistedAt.get(reading.deviceId) || 0;
  if (now - last < DB_SAMPLE_INTERVAL_MS) {
    return false;
  }
  lastPersistedAt.set(reading.deviceId, now);
  telemetryBuffer.push(reading);
  return true;
}

const telemetrySchema = z.object({
  temperature: z.number(),
  humidity: z.number(),
  light: z.number(),
  soilMoisture: z.number(),
  rawAdc: z.number().int().optional(),
});

// Flush function that writes all queued items in bulk
export async function sendBufferToDB() {
  if (telemetryBuffer.length === 0) {
    console.log("nothing in buffer");
    return;
  }

  const dataToWrite = telemetryBuffer.splice(0, telemetryBuffer.length);

  try {
    await prisma.telemetryLog.createMany({
      data: dataToWrite,
    });

    console.log(`Successfully saved ${dataToWrite.length} records to database`);
  } catch (err) {
    console.error("error pushing to database", err);
    // Restore unsaved data back to buffer if database write fails
    telemetryBuffer.unshift(...dataToWrite);
  }
}

setInterval(sendBufferToDB, sendInterval);

// 1. Ingest telemetry -> save to RAM buffer
router.post("/", async (req, res) => {
  const apiKey = req.headers["grobot-key"];

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: "invalid or missing api key",
    });
  }

  const validation = telemetrySchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      error: "Invalid Sensor Data",
      issues: validation.error.issues,
    });
  }

  try {
    const device = await prisma.device.findUnique({
      where: {
        apiKey: apiKey,
      },
    });

    if (!device) {
      return res.status(401).json({
        success: false,
        error: "invalid api key: device not recognised",
      });
    }

    const { temperature, humidity, light, soilMoisture, rawAdc } =
      validation.data;
    
    const newReading = {
      deviceId: device.id,
      temperature,
      humidity,
      light,
      soilMoisture,
      rawAdc: rawAdc ?? null,
      createdAt: new Date(),
    };

    // Downsample DB writes to 1 reading per 5 min per device
    const stored = bufferTelemetryReading(newReading);

    return res.status(200).json({
      success: true,
      message: stored ? "Telemetry stored in RAM buffer" : "Telemetry accepted (downsampled)",
      bufferedCount: telemetryBuffer.length,
    });
  } catch (err) {
    console.error("Lookup error:", err);
    return res.status(500).json({
      success: false,
      error: "server error during lookup",
    });
  }
});

// 2. Manual flush route for testing
router.post("/flush", authGuard, async (req, res) => {
  await sendBufferToDB();
  return res.status(200).json({
    success: true,
    remainingBuffer: telemetryBuffer.length,
  });
});

function downsampleBuckets(rows, maxPoints) {
  if (rows.length <= maxPoints) return rows;
  const step = (rows.length - 1) / (maxPoints - 1);
  const sampled = [];
  for (let i = 0; i < maxPoints; i++) {
    sampled.push(rows[Math.round(i * step)]);
  }
  return sampled;
}

router.get("/:deviceId", authGuard, async (req, res) => {
  const { deviceId } = req.params;
  const range = typeof req.query.range === "string" ? req.query.range.toLowerCase() : "";
  const limit = Math.max(1, Math.min(parseInt(req.query.limit, 10) || 50, 100));

  try {
    const device = await prisma.device.findFirst({
      where: {
        id: deviceId,
        userId: req.user.userId,
      },
    });

    if (!device) {
      return res.status(404).json({
        success: false,
        error: "Device not found or not authorized",
      });
    }

    if (range === "1d" || range === "1w" || range === "1m") {
      const latest = await prisma.telemetryLog.findFirst({
        where: { deviceId },
        orderBy: { createdAt: "desc" },
      });

      if (!latest) {
        return res.status(200).json({
          success: true,
          deviceName: device.name,
          range,
          latest: null,
          count: 0,
          data: [],
        });
      }

      const endAnchor = new Date(latest.createdAt);
      const lookbackMs =
        range === "1d"
          ? 24 * 60 * 60 * 1000
          : range === "1w"
            ? 7 * 24 * 60 * 60 * 1000
            : 30 * 24 * 60 * 60 * 1000;
      const startDate = new Date(endAnchor.getTime() - lookbackMs);
      const truncUnit = range === "1d" ? "hour" : "day";
      const maxPoints = range === "1w" ? 7 : range === "1m" ? 12 : 10;

      const grouped =
        truncUnit === "hour"
          ? await prisma.$queryRaw`
              SELECT DATE_TRUNC('hour', "createdAt") AS bucket,
                     AVG("temperature") AS temperature,
                     AVG("humidity") AS humidity,
                     AVG("light") AS light,
                     AVG("soilMoisture") AS "soilMoisture"
              FROM "TelemetryLog"
              WHERE "deviceId" = ${deviceId} AND "createdAt" >= ${startDate}
              GROUP BY bucket
              ORDER BY bucket ASC
            `
          : await prisma.$queryRaw`
              SELECT DATE_TRUNC('day', "createdAt") AS bucket,
                     AVG("temperature") AS temperature,
                     AVG("humidity") AS humidity,
                     AVG("light") AS light,
                     AVG("soilMoisture") AS "soilMoisture"
              FROM "TelemetryLog"
              WHERE "deviceId" = ${deviceId} AND "createdAt" >= ${startDate}
              GROUP BY bucket
              ORDER BY bucket ASC
            `;

      const normalized = downsampleBuckets(grouped, maxPoints).map((row) => ({
        createdAt: new Date(row.bucket).toISOString(),
        temperature: Number(row.temperature),
        humidity: Number(row.humidity),
        light: Number(row.light),
        soilMoisture: Number(row.soilMoisture),
      }));

      return res.status(200).json({
        success: true,
        deviceName: device.name,
        range,
        latest,
        count: normalized.length,
        data: normalized,
      });
    }

    const logs = await prisma.telemetryLog.findMany({
      where: { deviceId },
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 100),
    });

    return res.status(200).json({
      success: true,
      deviceName: device.name,
      count: logs.length,
      data: logs,
    });
  } catch (err) {
    console.error("Fetch telemetry history error:", err);
    return res.status(500).json({
      success: false,
      error: "Failed to fetch telemetry history",
    });
  }
});

export default router;
