import { useState, useEffect, useCallback } from "react";
import { WifiOff, X, ExternalLink, RefreshCw } from "lucide-react";
import { API_BASE, wakeServer } from "../lib/serverWake.js";

export default function ServerOfflineModal({
  isOpen,
  onClose,
  onServerReady,
  title = "Could not reach Grobot backend",
  message = "Your internet is connected, but the Grobot backend did not respond. It may still be waking up, restarting, or temporarily rate-limited.",
}) {
  const [hasOpenedWakeTab, setHasOpenedWakeTab] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [statusNote, setStatusNote] = useState("");

  const checkHealthNow = useCallback(async () => {
    setIsChecking(true);
    setStatusNote("");
    const ok = await wakeServer();
    setIsChecking(false);
    if (ok) {
      setHasOpenedWakeTab(false);
      onClose?.();
      onServerReady?.();
    } else {
      setStatusNote(
        'Not ready yet — wait until you see {"ok":true} in that tab, then click Check Again.'
      );
    }
  }, [onClose, onServerReady]);

  useEffect(() => {
    if (!isOpen || !hasOpenedWakeTab) return;
    const handleReturn = () => {
      if (document.visibilityState === "visible") {
        checkHealthNow();
      }
    };
    window.addEventListener("focus", checkHealthNow);
    document.addEventListener("visibilitychange", handleReturn);
    return () => {
      window.removeEventListener("focus", checkHealthNow);
      document.removeEventListener("visibilitychange", handleReturn);
    };
  }, [isOpen, hasOpenedWakeTab, checkHealthNow]);

  if (!isOpen) return null;

  const handleOpenHealthTab = () => {
    setHasOpenedWakeTab(true);
    setStatusNote(
      'Wait for {"ok":true} to load in the new tab, then switch back here.'
    );
    window.open(`${API_BASE}/health`, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E0D]/80 p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] bg-card rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center gap-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 size-9 rounded-full bg-track hover:bg-placeholder text-text-muted hover:text-text-main flex items-center justify-center transition-colors cursor-pointer"
        >
          <X size={18} strokeWidth={2.25} />
        </button>

        <div className="size-16 rounded-full bg-[#3A1E1E] text-[#FFB4AB] flex items-center justify-center mt-1">
          <WifiOff size={28} strokeWidth={2} />
        </div>

        <h2 className="text-xl font-medium text-text-main tracking-tight">
          {title}
        </h2>

        <p className="text-sm font-light text-text-muted leading-relaxed">
          {message}
        </p>

        <div className="w-full rounded-2xl bg-track px-4 py-3 text-xs font-light text-text-muted leading-relaxed">
          Our free backend sleeps when idle and may need a quick browser check to wake up. Click{" "}
          <span className="text-text-main font-medium">Wake Server</span>, wait for{" "}
          <code className="text-mint font-mono">{"{\"ok\":true}"}</code>, then return here to sign in.
        </div>

        {statusNote && (
          <p className="text-xs font-light text-mint leading-relaxed">
            {statusNote}
          </p>
        )}

        <div className="w-full flex flex-col gap-2.5 mt-1">
          <button
            type="button"
            onClick={handleOpenHealthTab}
            className="w-full py-3 px-6 rounded-full bg-mint text-[#181A19] text-sm font-medium hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Wake Server</span>
            <ExternalLink size={16} />
          </button>

          <button
            type="button"
            disabled={isChecking}
            onClick={checkHealthNow}
            className="w-full py-2.5 px-6 rounded-full bg-track hover:bg-placeholder text-text-main text-sm font-medium transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RefreshCw size={15} className={isChecking ? "animate-spin" : ""} />
            <span>{isChecking ? "Checking..." : "Check Again"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
