const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

let inflightWake = null;

/**
 * Silently pings /health once to wake a sleeping Render instance
 * while the user is still typing on Login/Signup.
 */
export function wakeServer() {
  if (inflightWake) return inflightWake;
  inflightWake = fetch(`${API_BASE}/health`, { mode: "cors" })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      inflightWake = null;
    });
  return inflightWake;
}

/**
 * Checks /health with retries so cold-starting free-tier servers
 * get a chance to boot before showing an offline error modal.
 */
export async function ensureServerReady({
  onWaking,
  maxAttempts = 3,
  delayMs = 4000,
} = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${API_BASE}/health`, {
        mode: "cors",
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) return true;
    } catch {
      clearTimeout(timeout);
    }

    if (attempt < maxAttempts) {
      onWaking?.(attempt);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  return false;
}
