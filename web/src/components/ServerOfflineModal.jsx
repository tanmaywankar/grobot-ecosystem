import { WifiOff, X } from "lucide-react";

export default function ServerOfflineModal({
  isOpen,
  onClose,
  title = "Could not reach Grobot backend",
  message = "Your internet is connected, but the Grobot backend did not respond. It may still be waking up, restarting, or temporarily rate-limited.",
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E0D]/80 p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] bg-card rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center gap-4 relative"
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

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 px-6 rounded-full bg-mint text-[#181A19] text-sm font-medium hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer mt-2"
        >
          Okay
        </button>
      </div>
    </div>
  );
}
