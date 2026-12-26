import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Thermometer,
  Calendar,
  Server,
  User,
  Shield,
  RotateCcw,
  ChevronRight,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  getPreferences,
  savePreferences,
  resetPreferences,
} from "../lib/preferences.js";
import { API_BASE, wakeServer } from "../lib/serverWake.js";

const RANGE_OPTIONS = [
  { key: "1d", label: "1D" },
  { key: "1w", label: "1W" },
  { key: "1m", label: "1M" },
];

export default function SettingsView() {
  const [prefs, setPrefs] = useState(() => getPreferences());
  const [serverStatus, setServerStatus] = useState("checking"); // "checking" | "online" | "sleeping"
  const [statusNote, setStatusNote] = useState("");

  const checkServer = useCallback(async () => {
    setServerStatus("checking");
    const ok = await wakeServer();
    setServerStatus(ok ? "online" : "sleeping");
  }, []);

  useEffect(() => {
    let cancelled = false;
    wakeServer().then((ok) => {
      if (!cancelled) setServerStatus(ok ? "online" : "sleeping");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleTempUnit = (unit) => {
    const next = savePreferences({ tempUnit: unit });
    setPrefs(next);
    setStatusNote(`Temperature unit set to °${unit}.`);
  };

  const handleChartRange = (range) => {
    const next = savePreferences({ defaultChartRange: range });
    setPrefs(next);
    setStatusNote(`Default chart range set to ${range.toUpperCase()}.`);
  };

  const handleReset = () => {
    const defaults = resetPreferences();
    setPrefs(defaults);
    setStatusNote("App preferences and cached device selection cleared.");
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-5 select-none pb-12 pt-2 md:pt-4">
      <h1 className="text-2xl md:text-3xl font-medium text-text-main tracking-tight">
        Settings
      </h1>

      {statusNote && (
        <div className="px-4 py-3 rounded-2xl bg-[#1C3229] text-mint text-xs sm:text-sm font-light">
          {statusNote}
        </div>
      )}

      {/* Display & Units */}
      <div className="bg-card rounded-3xl p-3.5 md:p-4 shadow-md flex flex-col gap-2.5">
        <h2 className="text-sm font-medium text-text-muted px-1.5 pt-0.5">
          Display & Units
        </h2>

        <div className="flex flex-col gap-2">
          {/* Temperature Unit */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#242724]">
            <div className="flex items-center gap-3 min-w-0">
              <Thermometer size={18} className="text-mint shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-text-main">
                  Temperature Unit
                </span>
                <span className="text-xs font-light text-text-muted">
                  Applies to Dashboard gauge & chart
                </span>
              </div>
            </div>

            <div className="flex items-center bg-track rounded-full p-1 shrink-0">
              {["C", "F"].map((unit) => {
                const active = prefs.tempUnit === unit;
                return (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => handleTempUnit(unit)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-mint text-[#181A19]"
                        : "text-text-muted hover:text-text-main"
                    }`}
                  >
                    °{unit}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Default Chart Range */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#242724]">
            <div className="flex items-center gap-3 min-w-0">
              <Calendar size={18} className="text-mint shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-text-main">
                  Default Chart Range
                </span>
                <span className="text-xs font-light text-text-muted">
                  Initial timeframe on Dashboard
                </span>
              </div>
            </div>

            <div className="flex items-center bg-track rounded-full p-1 shrink-0">
              {RANGE_OPTIONS.map((opt) => {
                const active = prefs.defaultChartRange === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleChartRange(opt.key)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-mint text-[#181A19]"
                        : "text-text-muted hover:text-text-main"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Server & Connection */}
      <div className="bg-card rounded-3xl p-3.5 md:p-4 shadow-md flex flex-col gap-2.5">
        <h2 className="text-sm font-medium text-text-muted px-1.5 pt-0.5">
          Server & Connection
        </h2>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#242724]">
            <div className="flex items-center gap-3 min-w-0">
              <Server size={18} className="text-mint shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-text-main">
                  Backend Status
                </span>
                <span className="text-xs font-light text-text-muted">
                  {serverStatus === "checking"
                    ? "Checking Grobot server..."
                    : serverStatus === "online"
                    ? "Connected & ready"
                    : "Sleeping or unreachable"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`text-xs font-medium px-3 py-1 rounded-full ${
                  serverStatus === "online"
                    ? "bg-[#1C3229] text-mint"
                    : serverStatus === "sleeping"
                    ? "bg-[#3A1E1E] text-[#FFB4AB]"
                    : "bg-track text-text-muted"
                }`}
              >
                {serverStatus === "checking"
                  ? "Checking..."
                  : serverStatus === "online"
                  ? "Online"
                  : "Sleeping"}
              </span>

              <button
                type="button"
                disabled={serverStatus === "checking"}
                onClick={checkServer}
                aria-label="Check server status"
                className="size-8 rounded-full bg-track hover:bg-placeholder text-text-main flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={serverStatus === "checking" ? "animate-spin" : ""}
                />
              </button>

              {serverStatus === "sleeping" && (
                <button
                  type="button"
                  onClick={() =>
                    window.open(`${API_BASE}/health`, "_blank", "noopener,noreferrer")
                  }
                  className="text-xs font-medium px-3 py-1.5 rounded-full bg-mint text-[#181A19] hover:brightness-105 cursor-pointer flex items-center gap-1"
                >
                  <span>Wake</span>
                  <ExternalLink size={12} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Account & About */}
      <div className="bg-card rounded-3xl p-3.5 md:p-4 shadow-md flex flex-col gap-2.5">
        <h2 className="text-sm font-medium text-text-muted px-1.5 pt-0.5">
          Account & About
        </h2>

        <div className="flex flex-col gap-2">
          <Link
            to="/profile"
            className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#242724] hover:bg-track transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <User size={18} className="text-text-muted" />
              <div className="flex flex-col">
                <span className="text-sm font-medium text-text-main">
                  Account & Linked Apps
                </span>
                <span className="text-xs font-light text-text-muted">
                  Avatar, display name & OAuth connections
                </span>
              </div>
            </div>
            <ChevronRight size={18} className="text-text-muted" />
          </Link>

          <Link
            to="/privacy"
            className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#242724] hover:bg-track transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Shield size={18} className="text-text-muted" />
              <span className="text-sm font-medium text-text-main">
                Privacy Policy
              </span>
            </div>
            <ChevronRight size={18} className="text-text-muted" />
          </Link>

          <a
            href="https://github.com/tanmaywankar/grobot-ecosystem"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#242724] hover:bg-track transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <svg className="size-4.5 fill-current text-text-muted" viewBox="0 0 24 24">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
              <div className="flex flex-col">
                <span className="text-sm font-medium text-text-main">
                  Grobot Ecosystem
                </span>
                <span className="text-xs font-light text-text-muted">
                  v1.0 Public Beta • Open Source
                </span>
              </div>
            </div>
            <ExternalLink size={16} className="text-text-muted" />
          </a>

          <button
            type="button"
            onClick={handleReset}
            className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#242724] hover:bg-[#3A1E1E] text-[#FF6B6B] transition-colors cursor-pointer text-left"
          >
            <div className="flex items-center gap-3">
              <RotateCcw size={18} />
              <span className="text-sm font-medium">Reset App Preferences</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
