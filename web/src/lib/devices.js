import { createContext, useContext } from "react";

const STORAGE_KEY = "grobot_active_device_id";

export const DevicesContext = createContext(null);

export function getStoredActiveDeviceId(devices = []) {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && devices.some((d) => d.id === saved)) {
    return saved;
  }
  return devices[0]?.id || "";
}

export function setStoredActiveDeviceId(id) {
  if (id) {
    localStorage.setItem(STORAGE_KEY, id);
  }
}

export function useDevices() {
  const ctx = useContext(DevicesContext);
  if (!ctx) {
    throw new Error("useDevices must be used inside DevicesProvider");
  }
  return ctx;
}
