import { WifiOff, History, ArrowRightLeft } from "lucide-react";

export default function OfflineDeviceView({
  device,
  onSwitchToOnline,
  onViewCachedData,
}) {
  return (
    <div className="w-full min-h-[55vh] flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-[420px] bg-card rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center gap-4">
        <div className="size-16 rounded-full bg-[#3A1E1E] text-[#FFB4AB] flex items-center justify-center">
          <WifiOff size={28} strokeWidth={2} />
        </div>

        <div className="flex flex-col gap-1.5">
          <h2 className="text-xl sm:text-2xl font-medium text-text-main tracking-tight">
            {device?.name ? `${device.name} is Offline` : "System is Offline"}
          </h2>
          <p className="text-sm font-light text-text-muted leading-relaxed">
            This Grobot isn&rsquo;t streaming live telemetry right now. You can
            still inspect its last recorded readings or switch to another robot.
          </p>
        </div>

        <div className="w-full flex flex-col gap-2.5 mt-2">
          {onViewCachedData && (
            <button
              type="button"
              onClick={onViewCachedData}
              className="w-full py-3 px-6 rounded-full bg-mint text-[#181A19] text-sm font-medium hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <History size={16} />
              <span>View Last Recorded Data</span>
            </button>
          )}

          {onSwitchToOnline && (
            <button
              type="button"
              onClick={onSwitchToOnline}
              className="w-full py-2.5 px-6 rounded-full bg-track hover:bg-placeholder text-text-main text-sm font-medium transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <ArrowRightLeft size={15} />
              <span>Switch Robot</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
