import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Check, X, LogOut, Link2, Loader2 } from "lucide-react";
import { authClient, useSession, signOut } from "../lib/auth-client.js";
import { useDevices } from "../lib/devices.js";
import { GROBOT_AVATARS, DEFAULT_AVATAR, resolveGrobotAvatar } from "../lib/avatars.js";

export default function ProfileView() {
  const navigate = useNavigate();
  const { data: session, refetch } = useSession();
  const { devices } = useDevices();

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);

  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_AVATAR);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);

  const [linkedProviders, setLinkedProviders] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [linkingProvider, setLinkingProvider] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    const loadAccounts = async () => {
      try {
        const res = await authClient.listAccounts();
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setLinkedProviders(list.map((acc) => acc.providerId));
      } catch {
        // Ignore if accounts cannot be fetched right now
      } finally {
        if (!cancelled) setAccountsLoading(false);
      }
    };
    loadAccounts();
    return () => {
      cancelled = true;
    };
  }, []);

  const currentAvatar = resolveGrobotAvatar(
    session?.user?.image,
    session?.user?.id || session?.user?.email
  );
  const memberSince = session?.user?.createdAt
    ? new Date(session.user.createdAt).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      })
    : "Member";

  const startEditingName = () => {
    setNameDraft(session?.user?.name || "");
    setErrorMsg("");
    setStatusMsg("");
    setIsEditingName(true);
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    setIsSavingName(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await authClient.updateUser({ name: trimmed });
      if (res?.error) {
        setErrorMsg(res.error.message || "Failed to update name.");
      } else {
        await refetch();
        setIsEditingName(false);
        setStatusMsg("Display name updated.");
      }
    } catch {
      setErrorMsg("Could not reach server to update name.");
    } finally {
      setIsSavingName(false);
    }
  };

  const openAvatarModal = () => {
    setSelectedAvatar(currentAvatar);
    setErrorMsg("");
    setStatusMsg("");
    setIsAvatarModalOpen(true);
  };

  const handleSaveAvatar = async () => {
    setIsSavingAvatar(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await authClient.updateUser({ image: selectedAvatar });
      if (res?.error) {
        setErrorMsg(res.error.message || "Failed to update avatar.");
      } else {
        await refetch();
        setIsAvatarModalOpen(false);
        setStatusMsg("Avatar updated.");
      }
    } catch {
      setErrorMsg("Could not reach server to update avatar.");
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const handleLinkProvider = async (provider) => {
    setErrorMsg("");
    setStatusMsg("");
    setLinkingProvider(provider);
    try {
      const res = await authClient.linkSocial({
        provider,
        callbackURL: `${window.location.origin}/profile`,
      });
      if (res?.error) {
        setErrorMsg(res.error.message || `Could not link ${provider}.`);
        setLinkingProvider(null);
      }
    } catch {
      setErrorMsg(`Could not link ${provider} right now.`);
      setLinkingProvider(null);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut({
        fetchOptions: {
          onSuccess: () => navigate("/login"),
        },
      });
    } catch {
      // fallback
    } finally {
      navigate("/login");
    }
  };

  const hasGoogle = linkedProviders.includes("google");
  const hasGithub = linkedProviders.includes("github");

  return (
    <div className="h-full overflow-y-auto md:h-auto md:overflow-visible w-full max-w-xl mx-auto flex flex-col gap-5 select-none pb-12 pt-2 md:pt-4">
      {linkingProvider && <div className="top-loading-bar" />}
      <h1 className="text-2xl md:text-3xl font-medium text-text-main tracking-tight">
        My Profile
      </h1>

      {(statusMsg || errorMsg) && (
        <div
          className={`px-4 py-3 rounded-2xl text-xs sm:text-sm font-light ${
            errorMsg
              ? "bg-[#3A1E1E] text-[#FFB4AB]"
              : "bg-[#1C3229] text-mint"
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {/* User Info Card */}
      <div className="bg-card rounded-3xl p-5 md:p-6 shadow-md flex flex-col gap-5">
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Avatar + Edit Button */}
          <div className="relative shrink-0">
            <img
              src={currentAvatar}
              alt="User Profile"
              className="size-18 sm:size-20 rounded-full border-[3px] border-mint object-cover bg-track"
            />
            <button
              type="button"
              onClick={openAvatarModal}
              aria-label="Change avatar"
              className="absolute -bottom-1 -right-1 size-8 rounded-full bg-mint text-[#181A19] flex items-center justify-center shadow-md hover:brightness-105 active:scale-95 transition-all cursor-pointer"
            >
              <Pencil size={14} strokeWidth={2.5} />
            </button>
          </div>

          {/* Name & Email */}
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            {isEditingName ? (
              <form onSubmit={handleSaveName} className="flex items-center gap-2">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={40}
                  autoFocus
                  className="w-full min-w-0 bg-track rounded-xl px-3 py-1.5 text-sm sm:text-base text-text-main outline-none border-2 border-mint"
                />
                <button
                  type="submit"
                  disabled={isSavingName || !nameDraft.trim()}
                  aria-label="Save name"
                  className="size-9 shrink-0 rounded-full bg-mint text-[#181A19] flex items-center justify-center hover:brightness-105 cursor-pointer disabled:opacity-50"
                >
                  <Check size={16} strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  aria-label="Cancel editing name"
                  className="size-9 shrink-0 rounded-full bg-track text-text-muted hover:text-text-main flex items-center justify-center cursor-pointer"
                >
                  <X size={16} strokeWidth={2.25} />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-lg md:text-xl font-medium text-text-main truncate">
                  {session?.user?.name || "Grobot User"}
                </h2>
                <button
                  type="button"
                  onClick={startEditingName}
                  aria-label="Edit display name"
                  className="size-7 shrink-0 rounded-full bg-track hover:bg-placeholder text-text-muted hover:text-text-main flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Pencil size={13} strokeWidth={2.2} />
                </button>
              </div>
            )}

            <span className="text-sm font-light text-text-muted truncate">
              {session?.user?.email || "user@grobot.io"}
            </span>
          </div>
        </div>

        {/* Account Summary Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="px-3.5 py-1.5 rounded-full bg-track text-xs font-light text-text-muted">
            Joined <span className="text-text-main font-medium">{memberSince}</span>
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-track text-xs font-light text-text-muted">
            <span className="text-mint font-medium">{devices.length}</span>{" "}
            {devices.length === 1 ? "Device" : "Devices"} connected
          </span>
        </div>
      </div>

      {/* Linked Accounts Card */}
      <div className="bg-card rounded-3xl p-3.5 md:p-4 shadow-md flex flex-col gap-2.5">
        <div className="flex items-center gap-2 text-base font-medium text-text-main px-1.5 pt-0.5">
          <Link2 size={18} className="text-mint" />
          <span>Linked Accounts</span>
        </div>

        <div className="flex flex-col gap-2">
          {/* Google */}
          <div className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#242724]">
            <div className="flex items-center gap-3">
              <svg className="size-4 fill-current text-text-muted" viewBox="0 0 24 24">
                <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
              </svg>
              <span className="text-sm font-medium text-text-main">Google</span>
            </div>
            {accountsLoading ? (
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-track text-text-muted">
                ...
              </span>
            ) : hasGoogle ? (
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-[#1C3229] text-mint">
                Connected
              </span>
            ) : (
              <button
                type="button"
                disabled={Boolean(linkingProvider)}
                onClick={() => handleLinkProvider("google")}
                className="text-xs font-medium px-3.5 py-1.5 rounded-full bg-track hover:bg-placeholder text-text-main transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {linkingProvider === "google" && <Loader2 size={12} className="animate-spin" />}
                <span>{linkingProvider === "google" ? "Connecting..." : "Connect"}</span>
              </button>
            )}
          </div>

          {/* GitHub */}
          <div className="flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#242724]">
            <div className="flex items-center gap-3">
              <svg className="size-4 fill-current text-text-muted" viewBox="0 0 24 24">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
              <span className="text-sm font-medium text-text-main">GitHub</span>
            </div>
            {accountsLoading ? (
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-track text-text-muted">
                ...
              </span>
            ) : hasGithub ? (
              <span className="text-xs font-medium px-3 py-1 rounded-full bg-[#1C3229] text-mint">
                Connected
              </span>
            ) : (
              <button
                type="button"
                disabled={Boolean(linkingProvider)}
                onClick={() => handleLinkProvider("github")}
                className="text-xs font-medium px-3.5 py-1.5 rounded-full bg-track hover:bg-placeholder text-text-main transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {linkingProvider === "github" && <Loader2 size={12} className="animate-spin" />}
                <span>{linkingProvider === "github" ? "Connecting..." : "Connect"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sign Out Action */}
      <button
        type="button"
        onClick={handleSignOut}
        className="w-full bg-card hover:bg-[#3A1E1E] text-[#FF6B6B] p-4 rounded-3xl font-medium text-base flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm active:scale-[0.99]"
      >
        <LogOut size={18} strokeWidth={2} />
        <span>Sign Out</span>
      </button>

      {/* Grobot Avatar Picker Modal */}
      {isAvatarModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E0D]/80 p-4 select-none"
          onClick={() => setIsAvatarModalOpen(false)}
        >
          <div
            className="w-full max-w-[400px] bg-card rounded-3xl p-6 shadow-2xl flex flex-col gap-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-text-main">
                Choose a Grobot Avatar
              </h2>
              <button
                type="button"
                onClick={() => setIsAvatarModalOpen(false)}
                aria-label="Close avatar picker"
                className="size-9 rounded-full bg-track hover:bg-placeholder text-text-muted hover:text-text-main flex items-center justify-center cursor-pointer"
              >
                <X size={18} strokeWidth={2.25} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {GROBOT_AVATARS.map((avatar) => {
                const isSelected = selectedAvatar === avatar.src;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => setSelectedAvatar(avatar.src)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl bg-[#242724] transition-all cursor-pointer ${
                      isSelected
                        ? "border-2 border-mint"
                        : "border-2 border-transparent hover:bg-track"
                    }`}
                  >
                    <img
                      src={avatar.src}
                      alt={avatar.label}
                      className="size-16 rounded-full object-cover"
                    />
                    <span className="text-xs font-light text-text-muted">
                      {avatar.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setIsAvatarModalOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-full bg-track hover:bg-placeholder text-text-main text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingAvatar}
                onClick={handleSaveAvatar}
                className="flex-1 py-2.5 px-4 rounded-full bg-mint text-[#181A19] text-sm font-medium hover:brightness-105 cursor-pointer disabled:opacity-50"
              >
                {isSavingAvatar ? "Saving..." : "Save Avatar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
