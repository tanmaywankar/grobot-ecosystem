import { useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function PrivacyView() {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen w-full bg-canvas text-text-main flex items-center justify-center p-4 sm:p-8 select-none">
      <div className="w-full max-w-2xl bg-card rounded-3xl p-6 sm:p-10 shadow-2xl flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="self-start px-4 py-2 rounded-full bg-track hover:bg-placeholder text-text-main text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-track text-mint flex items-center justify-center shrink-0">
              <ShieldCheck size={24} strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-medium tracking-tight">
                Privacy Policy
              </h1>
              <p className="text-xs text-text-muted font-light">
                Grobot Ecosystem &bull; Last updated December 2026
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 text-sm font-light text-text-muted leading-relaxed">
          <section>
            <h2 className="text-base font-medium text-text-main mb-1">
              1. Information We Collect
            </h2>
            <p>
              When you sign in to Grobot using Email, Google, or GitHub, we
              collect only your name, email address, and profile avatar to
              create and manage your account. When you register a Grobot
              device, we store its device name, plant type, and sensor
              telemetry (temperature, humidity, ambient light, and soil
              moisture).
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-text-main mb-1">
              2. How We Use Your Data
            </h2>
            <p>
              Your account details are used strictly for authentication and
              linking your Grobot hardware devices to your dashboard. Sensor
              telemetry is used solely to display live status, historical
              charts, and plant health metrics on your account. We do not sell,
              rent, or share your personal data with third parties.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-text-main mb-1">
              3. Data Storage &amp; Deletion
            </h2>
            <p>
              Account and telemetry data are stored securely in PostgreSQL. You
              may delete any registered robot and all of its recorded telemetry
              history at any time directly from the Devices page.
            </p>
          </section>

          <section>
            <h2 className="text-base font-medium text-text-main mb-1">
              4. Contact
            </h2>
            <p>
              For privacy questions or account deletion requests, contact{" "}
              <a
                href="mailto:tanmaywankar4@gmail.com"
                className="text-mint hover:underline font-medium"
              >
                tanmaywankar4@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
