export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

let inflightWake = null;

/**
 * Returns true when an error looks like a network/CORS failure or a
 * transient gateway/cold-start/rate-limit HTTP status worth retrying.
 */
export function isTransientServerError(errOrError) {
  if (!errOrError) return false;
  if (errOrError instanceof TypeError) return true;
  const status = errOrError.status;
  if (status === 429 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = (errOrError.message || "").toLowerCase();
  return !status && (msg.includes("fetch") || msg.includes("network") || msg.includes("connect"));
}

/**
 * Maps an HTTP status code or network error to a clear user-facing title and message
 * distinguishing device offline, rate limits, backend unavailability, and auth errors.
 */
export function describeServerError(errOrStatus) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      title: "No internet connection",
      message:
        "Your device appears to be offline. Check your Wi-Fi or mobile data and try again.",
    };
  }

  const status =
    typeof errOrStatus === "number" ? errOrStatus : errOrStatus?.status || null;

  if (status === 429) {
    return {
      title: "Too many requests (429)",
      message:
        "The Grobot backend is temporarily rate-limiting requests. Please wait a minute and try again.",
    };
  }

  if (status === 502 || status === 503 || status === 504) {
    return {
      title: `Backend unavailable (${status})`,
      message:
        "The Grobot server is currently starting up or restarting. Please wait a few seconds and try again.",
    };
  }

  if (status && status >= 500) {
    return {
      title: `Server error (${status})`,
      message:
        "The Grobot backend ran into an internal error. Please try again shortly.",
    };
  }

  if (status === 401 || status === 403) {
    return {
      title: `Authentication error (${status})`,
      message: "Your session expired or was rejected. Please sign in again.",
    };
  }

  if (status === 404) {
    return {
      title: "Endpoint not found (404)",
      message: "The requested backend route could not be found.",
    };
  }

  return {
    title: "Could not reach Grobot backend",
    message:
      "Your internet is connected, but the Grobot backend did not respond. It may still be waking up, restarting, or temporarily rate-limited.",
  };
}

/**
 * Silently pings /health once to wake a sleeping Render instance
 * while the user is still typing on Login/Signup.
 */
export function wakeServer() {
  if (inflightWake) return inflightWake;
  inflightWake = fetch(`${API_BASE}/health`, {
    mode: "cors",
    credentials: "include",
  })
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
 * Returns { ready, status } where status is the last readable HTTP status if any.
 */
export async function ensureServerReady({
  onWaking,
  maxAttempts = 8,
  delayMs = 5000,
} = {}) {
  let lastStatus = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${API_BASE}/health`, {
        mode: "cors",
        credentials: "include",
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) return { ready: true, status: res.status };
      lastStatus = res.status;
    } catch {
      clearTimeout(timeout);
    }

    if (attempt < maxAttempts) {
      onWaking?.(attempt);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  return { ready: false, status: lastStatus };
}
