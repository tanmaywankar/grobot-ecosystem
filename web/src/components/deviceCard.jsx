import { useState, useRef, useEffect } from "react";
import { MoreVertical, Copy, Check, Pencil, Trash2 } from "lucide-react";
import grobotSvg from "../assets/grobotCard.svg";

export default function DeviceCard({
  name = "Grobotaro",
  plantType = "general",
  status = "offline",
  apiKey = "",
  onClick,
  onEdit,
  onDelete,
}) {
  const isOnline = status === "online";
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick?.();
    }
  };

  const handleCopyKey = async (e) => {
    e.stopPropagation();
    if (!apiKey) return;
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setMenuOpen(false);
      }, 900);
    } catch {
      setMenuOpen(false);
    }
  };

  return (
    <div
      tabIndex={0}
      role="button"
      onClick={onClick}
      onKeyDown={handleKeyDown}
      aria-label={`${name}, plant: ${plantType}, status: ${status}`}
      className={`relative w-full max-w-95 aspect-17/11 rounded-3xl px-6 pt-4 pb-0 flex flex-col justify-between overflow-hidden shadow-xl cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] hover:opacity-95 active:opacity-90 group outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-mint ${
        !isOnline ? "grayscale border border-slate-800" : "border border-mist-800"
      }`}
    >
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          background: isOnline
            ? "radial-gradient(ellipse 120% 90% at 50% 90%, rgba(66, 238, 96, 0.28) 0%, rgba(31, 33, 31, 0.85) 65%)"
            : "radial-gradient(ellipse 60% 50% at 50% 68%, rgba(50, 60, 52, 0.2) 0%, rgba(31, 33, 31, 0.9) 70%, transparent 100%)",
        }}
      />

      {/* Top Header */}
      <div className="relative z-20 flex items-start justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <h2 className="text-2xl font-medium tracking-tight text-text-main truncate">
            {name}
          </h2>
          <span className="text-sm font-medium text-text-muted mt-0.5 truncate max-w-[180px] sm:max-w-[200px]">
            {plantType}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 -mr-2.5" ref={menuRef}>
          <span
            className={`px-3 py-1 my-1 rounded-full text-xs font-light tracking-wide transition-colors ${
              isOnline
                ? "bg-[#2C694E] text-text-main"
                : "bg-track text-text-muted"
            }`}
          >
            {isOnline ? "Online" : "Offline"}
          </span>

          <div className="relative">
            <button
              type="button"
              aria-label="Device options"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
              className="size-7 rounded-full flex items-center justify-center text-text-muted hover:text-text-main hover:bg-track transition-colors cursor-pointer"
            >
              <MoreVertical size={17} />
            </button>

            {menuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-9 w-44 bg-[#242724] rounded-2xl p-2 shadow-2xl z-30 flex flex-col gap-1"
              >
                <button
                  type="button"
                  onClick={handleCopyKey}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-text-main hover:bg-track rounded-xl transition-colors cursor-pointer text-left"
                >
                  {copied ? (
                    <Check size={14} className="text-mint shrink-0" />
                  ) : (
                    <Copy size={14} className="text-text-muted shrink-0" />
                  )}
                  <span>{copied ? "Copied!" : "Copy API Key"}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onEdit?.();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-text-main hover:bg-track rounded-xl transition-colors cursor-pointer text-left"
                >
                  <Pencil size={14} className="text-text-muted shrink-0" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onDelete?.();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-track rounded-xl transition-colors cursor-pointer text-left"
                >
                  <Trash2 size={14} className="shrink-0" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stage */}
      <div className="relative z-10 w-full flex items-end justify-center">
        <img
          src={grobotSvg}
          alt={name}
          className="w-full h-auto max-h-34 object-contain pointer-events-none drop-shadow-[0_8px_16px_rgba(0,0,0,0.4)] block -mb-px"
        />
      </div>
    </div>
  );
}
