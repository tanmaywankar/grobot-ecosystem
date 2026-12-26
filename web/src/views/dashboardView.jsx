import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  useDevices,
  getStoredActiveDeviceId,
  setStoredActiveDeviceId,
} from "../lib/devices.js";
import { buildDashboardTelemetry } from "../lib/telemetry.js";
import { getPreferences, convertTemp } from "../lib/preferences.js";
import RadialGaugeCard from "../components/dashboard/RadialGaugeCard.jsx";
import ProgressBarCard from "../components/dashboard/ProgressBarCard.jsx";
import AreaChartCard from "../components/dashboard/AreaChartCard.jsx";
import OverallConditionCard from "../components/dashboard/OverallConditionCard.jsx";
import OfflineDeviceView from "../components/dashboard/OfflineDeviceView.jsx";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

export default function DashboardView() {
  const { devices, liveTelemetryByDevice, isLoading, error, refreshDevices } = useDevices();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefs = getPreferences();
  const [viewingCachedDeviceId, setViewingCachedDeviceId] = useState(null);
  const [chartRange, setChartRange] = useState(prefs.defaultChartRange);
  const [historyData, setHistoryData] = useState({ key: "", logs: [], latest: null });

  // 1. Resolve selected device from URL or localStorage fallback
  const urlId = searchParams.get("id");
  const selectedId =
    urlId && devices.some((d) => d.id === urlId)
      ? urlId
      : getStoredActiveDeviceId(devices);

  const currentDevice =
    devices.find((d) => d.id === selectedId) || devices[0];

  // 2. Keep URL in sync if user landed on /dashboard without ?id=
  useEffect(() => {
    if (!selectedId) return;
    if (!urlId) {
      setSearchParams({ id: selectedId }, { replace: true });
    } else {
      setStoredActiveDeviceId(urlId);
    }
  }, [urlId, selectedId, setSearchParams]);

  // 3. Fetch aggregated telemetry history + latest reading for the selected device
  const currentDeviceId = currentDevice?.id;
  const activeHistoryKey = currentDeviceId ? `${currentDeviceId}:${chartRange}` : "";
  useEffect(() => {
    if (!currentDeviceId) return;
    let active = true;

    fetch(`${API_BASE}/api/v1/telemetry/${currentDeviceId}?range=${chartRange}`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        if (!active || !body?.success) return;
        setHistoryData({
          key: `${currentDeviceId}:${chartRange}`,
          logs: body.data || [],
          latest: body.latest || null,
        });
      })
      .catch((err) => {
        if (active) console.error("[Dashboard] Telemetry history error:", err);
      });

    return () => {
      active = false;
    };
  }, [currentDeviceId, chartRange]);

  if (isLoading) {
    return (
      <div className="w-full min-h-[60vh] flex items-center justify-center text-text-muted text-xl md:text-2xl font-medium text-center">
        <span className="animate-pulse">Loading dashboard...</span>
      </div>
    );
  }

  if (!currentDevice) {
    if (error) {
      return (
        <div className="w-full min-h-[50vh] flex flex-col items-center justify-center gap-3 text-center select-none">
          <p className="text-lg font-medium text-[#FFB4AB]">
            Could not load dashboard
          </p>
          <p className="text-sm font-light text-text-muted max-w-sm">
            {error}
          </p>
          <button
            type="button"
            onClick={refreshDevices}
            className="mt-1 px-6 py-2.5 rounded-full bg-mint text-[#181A19] font-medium text-sm hover:brightness-105 cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }

    return (
      <div className="w-full min-h-[50vh] flex flex-col items-center justify-center gap-3 text-center select-none">
        <p className="text-xl font-medium text-text-main">No devices connected yet</p>
        <p className="text-sm font-light text-text-muted">
          Add your first Grobot on the Devices page to view its live data.
        </p>
        <Link
          to="/devices"
          className="mt-2 px-6 py-2.5 rounded-full bg-mint text-[#181A19] font-medium text-sm hover:brightness-105 transition-all"
        >
          Go to Devices
        </Link>
      </div>
    );
  }

  const matchedHistory =
    historyData.key === activeHistoryKey
      ? historyData
      : { logs: [], latest: null };

  const liveReading = liveTelemetryByDevice?.[currentDevice.id] || null;
  const telemetry =
    buildDashboardTelemetry(
      matchedHistory.logs,
      currentDevice,
      chartRange,
      liveReading || matchedHistory.latest
    ) || currentDevice.telemetry;
  const isOffline = currentDevice.status === "offline";
  const showCachedForOffline = viewingCachedDeviceId === currentDevice.id;

  // Switch to first online device
  const handleSwitchToOnline = () => {
    const firstOnline = devices.find((d) => d.status === "online") || devices[0];
    setStoredActiveDeviceId(firstOnline.id);
    setSearchParams({ id: firstOnline.id });
  };

  const tempUnit = prefs.tempUnit;
  const displayUnit = tempUnit === "F" ? "°F" : "°C";
  const displayTemperature = convertTemp(telemetry.temperature, tempUnit);
  const displayChartData =
    tempUnit === "F"
      ? (telemetry.chartData || []).map((pt) => ({
          ...pt,
          temp: convertTemp(pt.temp, "F"),
        }))
      : telemetry.chartData;

  return (
    <div className="h-full w-full overflow-y-auto md:overflow-visible flex flex-col items-center select-none pt-2 md:pt-4 pb-8">
      {/* If device is offline and user hasn't explicitly requested cached data, show the Material Design Offline view */}
      {isOffline && !showCachedForOffline ? (
        <OfflineDeviceView
          device={currentDevice}
          onSwitchToOnline={handleSwitchToOnline}
          onViewCachedData={() => setViewingCachedDeviceId(currentDevice.id)}
        />
      ) : (
        <div className="w-full flex flex-col items-center">
          {/* Subtle notice when viewing cached data for an offline device */}
          {isOffline && showCachedForOffline && (
            <div className="w-full max-w-[600px] mb-4 p-3 px-5 rounded-2xl bg-[#292D29] text-text-muted flex items-center justify-between text-sm shadow-md">
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-red-400" />
                Viewing last recorded telemetry (Offline)
              </span>
              <button
                type="button"
                onClick={() => setViewingCachedDeviceId(null)}
                className="text-mint hover:underline cursor-pointer font-medium"
              >
                Back to Offline status
              </button>
            </div>
          )}

          {/* Main Cards Grid: 2 columns constrained to max-w-[600px] so cards are closer to square rather than wide rectangles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full max-w-[600px] mx-auto items-start">
            {/* Left Column (Total height: 210 + 125 + 210 + 2*gap = 585px) */}
            <div className="flex flex-col gap-5 w-full">
              <RadialGaugeCard
                title="Current Temperature"
                value={displayTemperature}
                unit={displayUnit}
                status={telemetry.temperatureStatus}
                min={tempUnit === "F" ? 32 : 0}
                max={tempUnit === "F" ? 122 : 50}
              />

              <ProgressBarCard
                title="Sunlight intensity"
                value={telemetry.sunlight}
                labels={["Low", "Optimal", "High"]}
              />

              <RadialGaugeCard
                title="Current Humidity"
                value={telemetry.humidity}
                unit="%"
                status={telemetry.humidityStatus}
                min={0}
                max={100}
              />
            </div>

            {/* Right Column (Total height: 125 + 280 + 140 + 2*gap = 585px) */}
            <div className="flex flex-col gap-5 w-full">
              <ProgressBarCard
                title="Soil Moisture"
                value={telemetry.soilMoisture}
                labels={["Dry", "Perfect", "Wet"]}
              />

              <AreaChartCard
                title="Temperature Chart"
                data={displayChartData}
                unit={displayUnit}
                range={chartRange}
                onRangeChange={setChartRange}
              />

              <OverallConditionCard
                title="Overall Condition"
                status={telemetry.condition}
                score={telemetry.healthScore}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
