import { useState, useEffect, useCallback } from "react";
import { useSession } from "../lib/auth-client.js";
import { DevicesContext } from "../lib/devices.js";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";
const WS_BASE = API_BASE.replace(/^http/, "ws");

function deriveBasicMood(device, telemetry) {
  if ((device.status || "").toUpperCase() !== "ONLINE") {
    return "Sleeping";
  }
  if (!telemetry || telemetry.soilMoisture === undefined || telemetry.soilMoisture === null) {
    return "Happy";
  }
  const min = device.minSoilMoisture ?? 30;
  const max = device.maxSoilMoisture ?? 80;
  return telemetry.soilMoisture < min || telemetry.soilMoisture > max ? "Sad" : "Happy";
}

function normalizeDevice(device) {
  const status = (device.status || "OFFLINE").toLowerCase();
  const mood = deriveBasicMood(device, device.telemetry);

  return {
    ...device,
    status,
    mood,
    telemetry: device.telemetry || {
      temperature: 0,
      temperatureStatus: "Normal",
      humidity: 0,
      humidityStatus: "Medium",
      sunlight: 0,
      sunlightStatus: "Optimal",
      soilMoisture: 0,
      soilStatus: "Perfect",
      condition: "Waiting",
      healthScore: 0,
      chartData: [],
    },
  };
}

export function DevicesProvider({ children }) {
  const { data: session } = useSession();
  const [devices, setDevices] = useState([]);
  const [liveTelemetryByDevice, setLiveTelemetryByDevice] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDevicesList = useCallback(async () => {
    if (!session?.user) {
      return [];
    }
    const res = await fetch(`${API_BASE}/api/v1/devices`, {
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch devices (${res.status})`);
    }
    const data = await res.json();
    return Array.isArray(data.devices) ? data.devices.map(normalizeDevice) : [];
  }, [session?.user]);

  const refreshDevices = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const list = await fetchDevicesList();
      setDevices(list);
    } catch (err) {
      console.error("[DevicesProvider] Fetch error:", err);
      setError(err.message || "Could not load devices");
      setDevices([]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchDevicesList]);

  useEffect(() => {
    let active = true;
    fetchDevicesList()
      .then((list) => {
        if (!active) return;
        setDevices(list);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        console.error("[DevicesProvider] Fetch error:", err);
        setError(err.message || "Could not load devices");
        setDevices([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchDevicesList]);

  // Live /ws/dashboard WebSocket listener for real-time status & telemetry
  useEffect(() => {
    if (!session?.user) return;

    let ws = null;
    let reconnectTimer = null;
    let unmounted = false;

    function connect() {
      if (unmounted) return;
      ws = new WebSocket(`${WS_BASE}/ws/dashboard`);

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.event === "device:status" && msg.deviceId) {
            const nextStatus = (msg.status || "OFFLINE").toLowerCase();
            setDevices((prev) =>
              prev.map((d) =>
                d.id === msg.deviceId
                  ? {
                      ...d,
                      status: nextStatus,
                      mood: deriveBasicMood({ ...d, status: nextStatus }, d.telemetry),
                    }
                  : d
              )
            );
          }

          if (msg.event === "telemetry:new" && msg.data?.deviceId) {
            const reading = msg.data;
            setLiveTelemetryByDevice((prev) => ({
              ...prev,
              [reading.deviceId]: reading,
            }));
            setDevices((prev) =>
              prev.map((d) =>
                d.id === reading.deviceId
                  ? {
                      ...d,
                      status: "online",
                      mood: deriveBasicMood({ ...d, status: "ONLINE" }, reading),
                    }
                  : d
              )
            );
          }
        } catch {
          // Ignore malformed WS frames
        }
      };

      ws.onclose = () => {
        if (!unmounted) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
    }

    connect();

    return () => {
      unmounted = true;
      clearTimeout(reconnectTimer);
      if (ws) {
        ws.onclose = null;
        ws.close();
      }
    };
  }, [session?.user]);

  return (
    <DevicesContext.Provider
      value={{
        devices,
        setDevices,
        liveTelemetryByDevice,
        isLoading,
        error,
        refreshDevices,
      }}
    >
      {children}
    </DevicesContext.Provider>
  );
}
