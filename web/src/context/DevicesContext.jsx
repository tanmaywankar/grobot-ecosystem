import { useState, useEffect, useCallback } from "react";
import { useSession } from "../lib/auth-client.js";
import { DevicesContext } from "../lib/devices.js";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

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

  return (
    <DevicesContext.Provider
      value={{
        devices,
        setDevices,
        isLoading,
        error,
        refreshDevices,
      }}
    >
      {children}
    </DevicesContext.Provider>
  );
}
