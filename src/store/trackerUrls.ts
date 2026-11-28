// tracker.gg import: profile URL parsing, pinned URLs (localStorage) and the
// hand-off with the userscript (userscripts/bf6-tracker-export.user.js).
//
// The app cannot call api.tracker.gg itself (no CORS, bot protection), so it
// opens the profile page in a new tab with `#bf6import=<app origin>|<nonce>`.
// The userscript running in that tab loads the profile JSON from the user's own
// session and sends it back with `window.opener.postMessage`, then closes the tab.

const TRACKER_ORIGIN = "https://tracker.gg";
const STORAGE_KEY = "bf6-tracker-urls";
const MESSAGE_TYPE = "bf6-tracker-import";
const HANDOFF_TIMEOUT_MS = 60_000;

export interface PinnedTrackerUrl {
  url: string;
  // Player handle from the last import of this URL
  name?: string;
  importedAt?: number;
}

// Platform segments tracker.gg may put before the id in a profile URL
const PLATFORM_SEGMENTS = new Set(["ign", "origin", "ea", "steam", "xbl", "psn"]);

// Any tracker.gg BF6 profile URL -> "https://tracker.gg/bf6/profile/[platform/]id/overview",
// or null when it is not one
export function normalizeTrackerUrl(input: string): string | null {
  let u: URL;
  try {
    u = new URL(input.trim().replace(/^(?!https?:\/\/)/, "https://"));
  } catch {
    return null;
  }
  if (u.hostname !== "tracker.gg" && u.hostname !== "www.tracker.gg") return null;
  const parts = u.pathname.split("/").filter(Boolean);
  if (parts[0] !== "bf6" || parts[1] !== "profile" || !parts[2]) return null;
  const idParts = PLATFORM_SEGMENTS.has(parts[2]) && parts[3] ? parts.slice(2, 4) : [parts[2]];
  return `${TRACKER_ORIGIN}/bf6/profile/${idParts.map(encodeURIComponent).join("/")}/overview`;
}

export function loadTrackerUrls(): PinnedTrackerUrl[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function persistTrackerUrls(list: PinnedTrackerUrl[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage full or unavailable
  }
}

// Records the player name of an import on its pinned URL (no-op when not pinned)
export function notePinnedImport(url: string, name: string): PinnedTrackerUrl[] {
  const list = loadTrackerUrls().map((p) =>
    p.url === url ? { ...p, name, importedAt: Date.now() } : p
  );
  persistTrackerUrls(list);
  return list;
}

interface HandoffMessage {
  type: typeof MESSAGE_TYPE;
  nonce: string;
  data?: unknown;
  error?: string;
}

let cancelPending: (() => void) | null = null;

// Opens the profile in a new tab and resolves with the JSON the userscript sends
// back. Must be called from a click handler (popup blockers).
export function requestTrackerData(url: string): Promise<unknown> {
  cancelPending?.();
  const nonce =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : String(Math.random()).slice(2);
  const tab = window.open(
    `${url}#bf6import=${encodeURIComponent(window.location.origin)}|${nonce}`,
    "_blank"
  );
  if (!tab) {
    return Promise.reject(new Error("The browser blocked the new tab. Allow pop-ups for this site and try again."));
  }

  return new Promise((resolve, reject) => {
    const done = () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer);
      cancelPending = null;
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== TRACKER_ORIGIN) return;
      const msg = e.data as HandoffMessage | null;
      if (!msg || msg.type !== MESSAGE_TYPE || msg.nonce !== nonce) return;
      done();
      if (msg.error) reject(new Error(`tracker.gg: ${msg.error}`));
      else resolve(msg.data);
    };
    const timer = setTimeout(() => {
      done();
      reject(
        new Error(
          "No data came back from the tracker.gg tab. Check that the BF6 Stats userscript is installed and enabled, or paste the JSON instead."
        )
      );
    }, HANDOFF_TIMEOUT_MS);
    cancelPending = () => {
      done();
      reject(new Error("Import cancelled."));
    };
    window.addEventListener("message", onMessage);
  });
}

export function cancelTrackerRequest() {
  cancelPending?.();
}
