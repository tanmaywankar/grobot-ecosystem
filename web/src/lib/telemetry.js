const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

function getTemperatureStatus(temp, device) {
  const min = device?.idealTempMin ?? 18;
  const max = device?.idealTempMax ?? 30;
  if (temp < min) return "Low";
  if (temp > max) return "High";
  return "Normal";
}

function getHumidityStatus(humidity) {
  if (humidity < 35) return "Dry";
  if (humidity > 75) return "Humid";
  return "Medium";
}

function getSoilStatus(soil, device) {
  const min = device?.minSoilMoisture ?? 30;
  const max = device?.maxSoilMoisture ?? 80;
  if (soil < min) return "Dry";
  if (soil > max) return "Wet";
  return "Perfect";
}

function computeHealthScore(latest, device) {
  if (!latest) return 0;

  let score = 100;
  const minSoil = device?.minSoilMoisture ?? 30;
  const maxSoil = device?.maxSoilMoisture ?? 80;
  const minTemp = device?.idealTempMin ?? 18;
  const maxTemp = device?.idealTempMax ?? 30;

  if (latest.soilMoisture < minSoil) {
    score -= Math.min(45, (minSoil - latest.soilMoisture) * 1.5);
  } else if (latest.soilMoisture > maxSoil) {
    score -= Math.min(35, (latest.soilMoisture - maxSoil) * 1.2);
  }

  if (latest.temperature < minTemp) {
    score -= Math.min(30, (minTemp - latest.temperature) * 2.5);
  } else if (latest.temperature > maxTemp) {
    score -= Math.min(30, (latest.temperature - maxTemp) * 2.5);
  }

  if (latest.humidity < 30 || latest.humidity > 85) {
    score -= 10;
  }

  return Math.round(clamp(score, 0, 100));
}

function getOverallCondition(score) {
  if (score >= 75) return "Excellent";
  if (score >= 50) return "Fair";
  return "Needs Care";
}

export function formatAxisLabel(isoString, range = "1d") {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (range === "1d") {
    return date.toLocaleTimeString([], {
      hour: "numeric",
      hour12: true,
    });
  }
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

export function formatFullDateTime(isoString, range = "1d") {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (range === "1d") {
    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Converts aggregated bucket rows (oldest -> newest) + latest reading
 * into the exact shape expected by DashboardView cards.
 */
export function buildDashboardTelemetry(
  logs = [],
  device = {},
  range = "1d",
  latestReading = null
) {
  const latest = latestReading || (logs.length > 0 ? logs[logs.length - 1] : null);
  if (!latest) {
    return null;
  }

  const score = computeHealthScore(latest, device);
  const chartData = (Array.isArray(logs) ? logs : []).map((item, idx, arr) => {
    const showLabel =
      arr.length <= 7 ||
      idx === 0 ||
      idx === arr.length - 1 ||
      idx === Math.floor(arr.length / 2);

    return {
      time: showLabel ? formatAxisLabel(item.createdAt, range) : "",
      fullDate: formatFullDateTime(item.createdAt, range),
      temp: Number(Number(item.temperature).toFixed(1)),
    };
  });

  // Normalize raw ADC / light reading to 0-100% for ProgressBarCard
  const sunlightPct = clamp(Math.round((Number(latest.light) / 4095) * 100), 0, 100);

  return {
    temperature: Number(Number(latest.temperature).toFixed(1)),
    temperatureStatus: getTemperatureStatus(latest.temperature, device),
    humidity: Math.round(latest.humidity),
    humidityStatus: getHumidityStatus(latest.humidity),
    sunlight: latest.light <= 100 ? Math.round(latest.light) : sunlightPct,
    soilMoisture: Math.round(latest.soilMoisture),
    soilStatus: getSoilStatus(latest.soilMoisture, device),
    condition: getOverallCondition(score),
    healthScore: score,
    chartData,
  };
}
