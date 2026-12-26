import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import DeviceCard from "../components/deviceCard.jsx";
import AddDeviceModal from "../components/AddDeviceModal.jsx";
import { EditDeviceModal, DeleteDeviceModal } from "../components/DeviceActionModals.jsx";
import { useDevices, setStoredActiveDeviceId } from "../lib/devices.js";

export default function DevicesView() {
  const navigate = useNavigate();
  const { devices, isLoading, error, refreshDevices } = useDevices();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [deletingDevice, setDeletingDevice] = useState(null);

  const handleDeviceClick = (device) => {
    setStoredActiveDeviceId(device.id);
    navigate(`/dashboard?id=${device.id}`);
  };

  return (
    <div className="h-full md:h-auto w-full rounded-3xl md:rounded-2xl overflow-y-auto md:overflow-visible flex flex-col gap-6 select-none">
      <h1 className="text-3xl font-medium tracking-tight text-text-main ml-1">
        My Devices
      </h1>

      {isLoading ? (
        <div className="w-full min-h-[60vh] flex items-center justify-center text-text-muted text-xl md:text-2xl font-medium text-center">
          <span className="animate-pulse">Loading your devices...</span>
        </div>
      ) : error && devices.length === 0 ? (
        <div className="w-full min-h-[50vh] flex flex-col items-center justify-center gap-3 text-center">
          <p className="text-lg font-medium text-[#FFB4AB]">
            Could not load your devices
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
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6 items-start justify-items-center">
          {devices.map((device) => (
            <DeviceCard
              key={device.id}
              name={device.name}
              plantType={device.plantType}
              status={device.status}
              apiKey={device.apiKey}
              onClick={() => handleDeviceClick(device)}
              onEdit={() => setEditingDevice(device)}
              onDelete={() => setDeletingDevice(device)}
            />
          ))}

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            aria-label="Add new device"
            className="w-full max-w-[380px] aspect-[17/11] rounded-3xl border-2 border-dashed border-placeholder hover:border-text-main text-placeholder hover:text-text-main flex flex-col items-center justify-center gap-3 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] hover:opacity-95 active:opacity-90 cursor-pointer hover:bg-card/30 group outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-mint"
          >
            <div className="size-16 rounded-full border-2 border-dashed border-placeholder group-hover:border-text-main group-focus-visible:border-mint flex items-center justify-center transition-colors">
              <Plus size={32} />
            </div>
            <span className="text-sm font-medium text-text-muted group-hover:text-text-main transition-colors">
              Add Device
            </span>
          </button>
        </div>
      )}

      <AddDeviceModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onDeviceSaved={refreshDevices}
      />

      <EditDeviceModal
        key={editingDevice?.id || "edit-none"}
        device={editingDevice}
        onClose={() => setEditingDevice(null)}
        onSaved={refreshDevices}
      />

      <DeleteDeviceModal
        key={deletingDevice?.id || "delete-none"}
        device={deletingDevice}
        onClose={() => setDeletingDevice(null)}
        onDeleted={refreshDevices}
      />
    </div>
  );
}
