import { useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { ChevronDown, ArrowLeft } from "lucide-react";
import { useSession, signOut } from "../lib/auth-client.js";
import RobotSelector from "./dashboard/RobotSelector.jsx";
import {
  useDevices,
  getStoredActiveDeviceId,
  setStoredActiveDeviceId,
} from "../lib/devices.js";

export default function TopNavbar({ logoUrl, placeholder }) {
  const { data: session } = useSession();
  const { devices } = useDevices();
  const [activeMenu, setActiveMenu] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const handleSignOut = async () => {
    closeMenu();
    try {
      await signOut({
        fetchOptions: {
          onSuccess: () => {
            navigate("/login");
          },
        },
      });
    } catch {
      // fallback in case of network or redirect issues
    } finally {
      navigate("/login");
    }
  };

  const isDashboard = location.pathname.startsWith("/dashboard");

  const urlId = searchParams.get("id");
  const selectedDeviceId =
    urlId && devices.some((d) => d.id === urlId)
      ? urlId
      : getStoredActiveDeviceId(devices);

  const handleSelectDevice = (newId) => {
    setStoredActiveDeviceId(newId);
    setSearchParams({ id: newId });
  };

  const toggleMenu = (menuName) => {
    setActiveMenu((prev) => (prev === menuName ? null : menuName));
  };

  const closeMenu = () => setActiveMenu(null);

  const handleProfileClick = () => {
    if (window.innerWidth < 768) {
      closeMenu();
      navigate("/profile");
    } else {
      toggleMenu("profile");
    }
  };

  const handleBackToDevices = () => {
    closeMenu();
    navigate("/devices");
  };

  return (
    <div className="relative w-full h-18 md:h-20 bg-cover flex flex-row justify-between items-center">
      {activeMenu && (
        <div
          onClick={closeMenu}
          className="fixed inset-0 z-40"
          aria-hidden="true"
        />
      )}

      {/* Left Slot: Mobile Back Button on /dashboard, otherwise Grobot Logo */}
      <div className="flex items-center shrink-0 z-10">
        {isDashboard ? (
          <>
            {/* Accessible Mobile Back Arrow (< md) */}
            <button
              type="button"
              onClick={handleBackToDevices}
              aria-label="Back to devices list"
              className="md:hidden size-11.5 flex items-center justify-center bg-card hover:bg-track active:scale-95 text-text-main rounded-full cursor-pointer transition-all duration-200 focus-visible:ring-2 focus-visible:ring-mint focus-visible:outline-none shadow-xs"
            >
              <ArrowLeft className="size-6 stroke-2" />
            </button>

            {/* Desktop Grobot Logo (md+) */}
            <Link
              to="/"
              onClick={closeMenu}
              aria-label="Grobot Home"
              className="hidden md:block cursor-pointer focus-visible:ring-2 focus-visible:ring-mint focus-visible:outline-none rounded-xl"
            >
              <img
                src={logoUrl}
                className="h-20 w-auto opacity-50 object-cover hover:opacity-95 transition-opacity"
                alt="Grobot logo"
              />
            </Link>
          </>
        ) : (
          <Link
            to="/"
            onClick={closeMenu}
            aria-label="Grobot Home"
            className="cursor-pointer focus-visible:ring-2 focus-visible:ring-mint focus-visible:outline-none rounded-xl"
          >
            <img
              src={logoUrl}
              className="h-14 md:h-20 w-auto opacity-80 md:opacity-50 object-contain md:object-cover hover:opacity-95 transition-opacity"
              alt="Grobot logo"
            />
          </Link>
        )}
      </div>

      {/* Robot Selector in Top Heading when on /dashboard */}
      {isDashboard && devices.length > 0 && (
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center z-30">
          <RobotSelector
            devices={devices}
            selectedDeviceId={selectedDeviceId}
            onSelectDevice={handleSelectDevice}
          />
        </div>
      )}

      {/* Right Controls */}
      <div className="mr-0 md:mr-5 flex flex-row items-center gap-3 md:gap-5 shrink-0 z-50">
        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={handleProfileClick}
            aria-label="User profile"
            className="p-0.5 md:p-1 bg-card hover:bg-track rounded-full items-center flex flex-row cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-mint focus-visible:outline-none"
          >
            <img
              src={session?.user?.image || placeholder}
              alt="userplaceholder"
              className="size-10 md:size-11 rounded-full border-[2.5px] md:border-4 border-mint object-cover"
            />
            <ChevronDown
              strokeWidth={1.5}
              className={`size-5 md:size-7 stroke-[2.25] md:stroke-[1.5] ml-0.5 md:ml-1 transition-transform duration-200 hidden md:inline-block ${
                activeMenu === "profile" ? "rotate-180" : ""
              }`}
            />
          </button>

          {activeMenu === "profile" && (
            <div className="hidden md:flex absolute right-0 top-15 md:top-16 w-56 md:w-64 bg-card rounded-2xl p-3 shadow-2xl z-50 flex-col gap-1 border border-placeholder/20 pointer-events-auto">
              <Link
                to="/profile"
                onClick={closeMenu}
                className="px-3 py-2 hover:bg-track rounded-xl transition-colors cursor-pointer"
              >
                <p className="text-sm font-medium text-text-main truncate">
                  {session?.user?.name || "My Account"}
                </p>
                <p className="text-xs text-text-muted truncate">
                  {session?.user?.email || "user@grobot.io"}
                </p>
              </Link>

              <div className="h-0.5 bg-track rounded-full my-1" />

              <Link
                to="/profile"
                onClick={closeMenu}
                className="w-full text-left px-3 py-2 text-sm text-text-muted hover:text-text-main hover:bg-track rounded-xl transition-colors cursor-pointer"
              >
                Profile Details
              </Link>
              <Link
                to="/profile"
                onClick={closeMenu}
                className="w-full text-left px-3 py-2 text-sm text-text-muted hover:text-text-main hover:bg-track rounded-xl transition-colors cursor-pointer"
              >
                Preferences
              </Link>

              <div className="h-0.5 bg-track rounded-full my-1" />

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-track rounded-xl transition-colors cursor-pointer active:opacity-75"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
