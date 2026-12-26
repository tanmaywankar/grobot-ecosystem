const PREFS_KEY = "grobot_preferences";

const DEFAULT_PREFS = {
  tempUnit: "C",
  defaultChartRange: "1w",
};

export function getPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      tempUnit: parsed.tempUnit === "F" ? "F" : "C",
      defaultChartRange: ["1d", "1w", "1m"].includes(parsed.defaultChartRange)
        ? parsed.defaultChartRange
        : "1w",
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePreferences(patch) {
  const next = { ...getPreferences(), ...patch };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function resetPreferences() {
  try {
    localStorage.removeItem(PREFS_KEY);
    localStorage.removeItem("grobot_active_device_id");
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_PREFS };
}

export function convertTemp(celsius, unit) {
  if (typeof celsius !== "number" || Number.isNaN(celsius)) return celsius;
  if (unit !== "F") return celsius;
  return Math.round(((celsius * 9) / 5 + 32) * 10) / 10;
}
