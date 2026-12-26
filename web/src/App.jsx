import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useSession } from "./lib/auth-client.js";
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
  const { data: session, isPending } = useSession();
  const [showWakeHint, setShowWakeHint] = useState(false);

  useEffect(() => {
    if (!isPending) return;
    const timer = setTimeout(() => setShowWakeHint(true), 3500);
    return () => clearTimeout(timer);
  }, [isPending]);

  if (isPending) {
    return (
      <div className="min-h-screen w-full bg-canvas flex flex-col items-center justify-center gap-2 text-text-muted px-4 text-center">
        <div className="text-xl md:text-2xl font-medium animate-pulse">
          Loading Grobot...
        </div>
        {showWakeHint && (
          <p className="text-xs sm:text-sm font-light text-text-muted/80">
            Waking up server, this may take up to 30 seconds...
          </p>
        )}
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
