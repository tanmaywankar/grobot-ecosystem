import { useState } from "react";
import { X, Copy, Check } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

export default function AddDeviceModal({ isOpen, onClose, onDeviceSaved }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [plantType, setPlantType] = useState("");
  const [createdDevice, setCreatedDevice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const resetAndClose = () => {
    const hadCreated = Boolean(createdDevice);
    setStep(1);
    setName("");
    setPlantType("");
    setCreatedDevice(null);
    setError("");
    setCopied(false);
    onClose();
    if (hadCreated) {
      onDeviceSaved?.();
    }
  };

  const handleNext = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Robot name must be at least 2 characters.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const isUpdating = Boolean(createdDevice?.id);
      const url = isUpdating
        ? `${API_BASE}/api/v1/devices/${createdDevice.id}`
        : `${API_BASE}/api/v1/devices`;

      const res = await fetch(url, {
        method: isUpdating ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: trimmedName,
          plantType: plantType.trim() || "general",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save device.");
      }

      setCreatedDevice(data.device);
      setStep(2);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyKey = async () => {
    if (!createdDevice?.apiKey) return;
    try {
      await navigator.clipboard.writeText(createdDevice.apiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E0D]/80 p-4 select-none"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-[390px] bg-card rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-medium text-text-main tracking-tight">
            Add a new device
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="size-9 rounded-full bg-track hover:bg-placeholder text-text-muted hover:text-text-main flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} strokeWidth={2.25} />
          </button>
        </div>

        {/* 2-Step Stepper */}
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex items-center justify-center gap-2">
            <span
              className={`size-8 rounded-full text-sm font-medium flex items-center justify-center transition-colors ${
                step === 2
                  ? "bg-mint text-[#181A19]"
                  : "border-2 border-mint text-mint bg-card"
              }`}
            >
              1
            </span>
            <div
              className={`w-14 transition-colors ${
                step === 2
                  ? "border-t-2 border-mint"
                  : "border-t-2 border-dashed border-placeholder"
              }`}
            />
            <span
              className={`size-8 rounded-full text-sm font-medium flex items-center justify-center transition-colors ${
                step === 2
                  ? "border-2 border-mint text-mint bg-card"
                  : "border-2 border-placeholder text-text-muted bg-card"
              }`}
            >
              2
            </span>
          </div>

          {step === 2 && createdDevice && (
            <p className="text-xs font-medium text-mint truncate max-w-full">
              Added &ldquo;{createdDevice.name}&rdquo;
            </p>
          )}
        </div>

        {/* Solid Error Alert */}
        {error && (
          <div className="bg-[#3A1E1E] text-[#FFB4AB] text-xs font-medium rounded-2xl px-4 py-3">
            {error}
          </div>
        )}

        {/* Step 1: Name & Plant Type */}
        {step === 1 ? (
          <form onSubmit={handleNext} className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium text-text-main mb-2 block">
                Robot Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Grobotaro"
                className="w-full bg-card border-2 border-placeholder focus:border-mint rounded-2xl px-4 py-3 text-sm text-text-main placeholder-text-muted outline-none transition-colors"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-text-main mb-2 block">
                Plant Type
              </label>
              <input
                type="text"
                value={plantType}
                onChange={(e) => setPlantType(e.target.value)}
                placeholder="e.g. Monstera Deliciosa"
                className="w-full bg-card border-2 border-placeholder focus:border-mint rounded-2xl px-4 py-3 text-sm text-text-main placeholder-text-muted outline-none transition-colors"
              />
            </div>

            {/* Footer Buttons */}
            <div className="grid grid-cols-2 gap-3 mt-2">
              <button
                type="button"
                disabled
                className="py-3 px-4 rounded-full border-2 border-placeholder text-text-muted text-sm font-medium cursor-not-allowed opacity-50"
              >
                Previous
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="py-3 px-4 rounded-full bg-mint text-[#181A19] text-sm font-medium hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Next"}
              </button>
            </div>
          </form>
        ) : (
          /* Step 2: API Key Reveal */
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium text-text-main mb-2 block">
                Api Key
              </label>
              <div className="relative bg-card border-2 border-placeholder rounded-2xl p-4 pr-12 min-h-[92px] flex items-center">
                <code className="text-xs text-text-main font-mono break-all select-all">
                  {createdDevice?.apiKey}
                </code>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  aria-label="Copy API key"
                  className="absolute bottom-3 right-3 size-8 rounded-xl bg-track hover:bg-placeholder text-text-muted hover:text-mint flex items-center justify-center transition-colors cursor-pointer"
                >
                  {copied ? <Check size={16} className="text-mint" /> : <Copy size={16} />}
                </button>
              </div>
              <p className="text-xs font-light text-text-muted leading-relaxed mt-3">
                This is your robot api key. Paste this key into your Grobot firmware / Wi-Fi portal to connect it to the internet.
              </p>
            </div>

            {/* Footer Buttons */}
            <div className="grid grid-cols-2 gap-3 mt-1">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep(1);
                }}
                className="py-3 px-4 rounded-full border-2 border-placeholder text-text-main hover:bg-track text-sm font-medium transition-colors cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="py-3 px-4 rounded-full bg-mint text-[#181A19] text-sm font-medium hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
