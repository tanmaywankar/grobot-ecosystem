import { useState, useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

export function EditDeviceModal({ device, onClose, onSaved }) {
  const [name, setName] = useState(device?.name || "");
  const [plantType, setPlantType] = useState(device?.plantType || "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  if (!device) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Robot name must be at least 2 characters.");
      return;
    }

    setIsSaving(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/devices/${device.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: trimmed,
          plantType: plantType.trim() || "general",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update device.");
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || "Could not update device.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E0D]/80 p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[390px] bg-card rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-medium text-text-main tracking-tight">
            Edit device
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="size-9 rounded-full bg-track hover:bg-placeholder text-text-muted hover:text-text-main flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} strokeWidth={2.25} />
          </button>
        </div>

        {error && (
          <div className="bg-[#3A1E1E] text-[#FFB4AB] text-xs font-medium rounded-2xl px-4 py-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-sm font-medium text-text-main mb-2 block">
              Robot Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-card border-2 border-placeholder focus:border-mint rounded-2xl px-4 py-3 text-sm text-text-main outline-none transition-colors"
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
              className="w-full bg-card border-2 border-placeholder focus:border-mint rounded-2xl px-4 py-3 text-sm text-text-main outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-4 rounded-full border-2 border-placeholder text-text-main hover:bg-track text-sm font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="py-3 px-4 rounded-full bg-mint text-[#181A19] text-sm font-medium hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteDeviceModal({ device, onClose, onDeleted }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!device) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [device]);

  if (!device) return null;

  const isLocked = countdown > 0;

  const handleDelete = async () => {
    setIsDeleting(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/devices/${device.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete device.");
      }
      onDeleted?.();
      onClose();
    } catch (err) {
      setError(err.message || "Could not delete device.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E0D]/80 p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[390px] bg-card rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-medium text-text-main tracking-tight">
            Delete device?
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="size-9 rounded-full bg-track hover:bg-placeholder text-text-muted hover:text-text-main flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} strokeWidth={2.25} />
          </button>
        </div>

        <div className="bg-[#3A1E1E] rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle size={20} className="text-[#FFB4AB] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm font-light text-[#FFDAD6] leading-relaxed">
            You are about to delete{" "}
            <span className="font-medium text-white">{device.name}</span>. Once
            deleted, <span className="font-medium">all sensor data and history will be permanently lost</span> and
            cannot be reverted.
          </p>
        </div>

        {error && (
          <div className="bg-[#3A1E1E] text-[#FFB4AB] text-xs font-medium rounded-2xl px-4 py-3">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mt-2">
          <button
            type="button"
            onClick={onClose}
            className="py-3 px-4 rounded-full border-2 border-placeholder text-text-main hover:bg-track text-sm font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting || isLocked}
            onClick={handleDelete}
            className="py-3 px-4 rounded-full bg-[#E5484D] hover:bg-[#F2555A] text-white text-sm font-medium active:scale-[0.98] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isDeleting
              ? "Deleting..."
              : isLocked
                ? `Delete (${countdown}s)`
                : "Delete permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}
