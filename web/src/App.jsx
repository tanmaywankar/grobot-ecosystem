import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { useSession } from "./lib/auth-client.js";
import { API_BASE, ensureServerReady, describeServerError } from "./lib/serverWake.js";
import { DevicesProvider } from "./context/DevicesContext.jsx";
import RootLayout from "./layouts/rootLayout.jsx";
import DevicesView from "./views/devicesView.jsx";
import DashboardView from "./views/dashboardView.jsx";
import SettingsView from "./views/settingsView.jsx";
import ProfileView from "./views/profileView.jsx";
import LoginView from "./views/loginView.jsx";
import SignupView from "./views/signupView.jsx";
import NotFoundView from "./views/notFoundView.jsx";
import PrivacyView from "./views/privacyView.jsx";

function ProtectedRoute({ children }) {
  const { data: session, isPending, error, refetch } = useSession();
  const [showWakeHint, setShowWakeHint] = useState(false);
  const [retryingWake, setRetryingWake] = useState(false);
  const [wakeErrorInfo, setWakeErrorInfo] = useState(null);

  useEffect(() => {
    if (!isPending && !retryingWake) return;
    const timer = setTimeout(() => setShowWakeHint(true), 3500);
    return () => clearTimeout(timer);
  }, [isPending, retryingWake]);

  useEffect(() => {
    if (isPending || session || !error) return;
    let cancelled = false;
    const wakeAndRetry = async () => {
      setRetryingWake(true);
      setWakeErrorInfo(null);
      const { ready, status } = await ensureServerReady();
      if (cancelled) return;
      if (ready) {
        await refetch();
      } else {
        setWakeErrorInfo(describeServerError(status || error));
      }
      if (!cancelled) setRetryingWake(false);
    };
    wakeAndRetry();
    return () => {
      cancelled = true;
    };
  }, [isPending, session, error, refetch]);

  if (isPending || retryingWake) {
    return (
      <div className="min-h-screen w-full bg-canvas flex flex-col items-center justify-center gap-2 text-text-muted px-4 text-center">
        <div className="text-xl md:text-2xl font-medium animate-pulse">
          Loading Grobot...
        </div>
        {(showWakeHint || retryingWake) && (
          <p className="text-xs sm:text-sm font-light text-text-muted/80">
            Waking up server, this may take up to 30 seconds...
          </p>
        )}
      </div>
    );
  }

  if (error && !session && wakeErrorInfo) {
    return (
      <div className="min-h-screen w-full bg-canvas flex flex-col items-center justify-center gap-4 text-text-main px-4 text-center">
        <div className="text-xl font-medium">{wakeErrorInfo.title}</div>
        <p className="text-sm font-light text-text-muted max-w-md">
          {wakeErrorInfo.message}
        </p>
        <p className="text-xs font-light text-text-muted/80 max-w-md">
          Our free backend sleeps when idle and may need a quick browser check. Click Wake Server, wait for {`{"ok":true}`}, then click Retry.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.open(`${API_BASE}/health`, "_blank", "noopener,noreferrer")}
            className="py-2.5 px-6 rounded-full bg-mint text-[#181A19] font-medium text-sm hover:brightness-105 cursor-pointer"
          >
            Wake Server
          </button>
          <button
            type="button"
            onClick={() => {
              setWakeErrorInfo(null);
              refetch();
            }}
            className="py-2.5 px-6 rounded-full bg-[#242724] text-text-main font-medium text-sm hover:bg-[#2B2F2B] cursor-pointer"
          >
            Retry
          </button>
          <Link
            to="/login"
            className="py-2.5 px-6 rounded-full bg-[#242724] text-text-muted font-medium text-sm hover:bg-[#2B2F2B]"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function PublicOnlyRoute({ children }) {
  const { data: session, isPending } = useSession();

  if (isPending) {
    return null;
  }

  if (session) {
    return <Navigate to="/devices" replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Full-screen Auth Pages (redirect to /devices if already logged in) */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginView />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/signup"
          element={
            <PublicOnlyRoute>
              <SignupView />
            </PublicOnlyRoute>
          }
        />

        {/* Protected Dashboard & App Pages (redirect to /login if unauthenticated) */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DevicesProvider>
                <RootLayout />
              </DevicesProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/devices" replace />} />
          <Route path="devices" element={<DevicesView />} />
          <Route path="dashboard" element={<DashboardView />} />
          <Route path="settings" element={<SettingsView />} />
          <Route path="profile" element={<ProfileView />} />
        </Route>

        {/* Public Legal / Info Pages */}
        <Route path="/privacy" element={<PrivacyView />} />

        {/* 404 & Auth Error Fallback Route */}
        <Route path="*" element={<NotFoundView />} />
      </Routes>
    </BrowserRouter>
  );
}
