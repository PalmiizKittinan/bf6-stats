// tracker.gg import: profile URL parsing, pinned URLs (localStorage) and the
// hand-off with the userscript (userscripts/bf6-tracker-export.user.js).
//
// The app cannot call api.tracker.gg itself (no CORS, bot protection), so it
// opens the profile page in a new tab with `#bf6import_<hex app origin>_<nonce>`.
// The userscript running in that tab loads the profile JSON from the user's own
// session and sends it back with `window.opener.postMessage`, then closes the tab.

const TRACKER_ORIGIN = "https://tracker.gg";
const STORAGE_KEY = "bf6-tracker-urls";
const MESSAGE_TYPE = "bf6-tracker-import";
// The userscript says hello as soon as it starts; without one it is not running
const HELLO_TIMEOUT_MS = 10_000;
// After the hello: time for api.tracker.gg to answer
const DATA_TIMEOUT_MS = 30_000;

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
  // "loading": the userscript started and is calling api.tracker.gg
  status?: "loading";
  data?: unknown;
  error?: string;
}

let cancelPending: (() => void) | null = null;

// Opens the profile in a new tab and resolves with the JSON the userscript sends
// back. Must be called from a click handler (popup blockers). `onProgress`
// reports what the import is waiting for.
export function requestTrackerData(
  url: string,
  onProgress?: (text: string) => void
): Promise<unknown> {
  cancelPending?.();
  const nonce =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : String(Math.random()).slice(2);
  // Only [A-Za-z0-9_-] in the hash: tracker.gg's router runs it through
  // querySelector, and "=", "%" or "|" make that throw and stop the page loading
  const origin = Array.from(new TextEncoder().encode(window.location.origin), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
  const tab = window.open(`${url}#bf6import_${origin}_${nonce.replace(/[^\w-]/g, "")}`, "_blank");
  if (!tab) {
    return Promise.reject(new Error("The browser blocked the new tab. Allow pop-ups for this site and try again."));
  }

  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    const done = () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(timer);
      clearInterval(closedPoll);
      cancelPending = null;
    };
    const fail = (text: string) => {
      done();
      reject(new Error(text));
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== TRACKER_ORIGIN) return;
      const msg = e.data as HandoffMessage | null;
      if (!msg || msg.type !== MESSAGE_TYPE || msg.nonce !== nonce) return;
      if (msg.status === "loading") {
        onProgress?.("Userscript connected. Loading the profile from tracker.gg…");
        clearTimeout(timer);
        timer = setTimeout(
          () => fail("tracker.gg did not answer in time. Reload the tracker.gg tab, or paste the JSON instead."),
          DATA_TIMEOUT_MS
        );
        return;
      }
      done();
      if (msg.error) reject(new Error(`tracker.gg: ${msg.error}`));
      else resolve(msg.data);
    };
    timer = setTimeout(
      () =>
        fail(
          "The userscript did not respond. Check that it is installed and enabled in Tampermonkey (Chrome/Edge: turn on \"Allow User Scripts\" for Tampermonkey in the extension details), then try again. Or paste the JSON instead."
        ),
      HELLO_TIMEOUT_MS
    );
    // Closed by the user, or tracker.gg cut the link between the tabs
    // (then the handle reports closed right away)
    const closedPoll = setInterval(() => {
      if (tab.closed) {
        fail(
          "Lost the link to the tracker.gg tab before any data arrived. If the userscript copied the JSON, use \"Paste JSON instead\"."
        );
      }
    }, 500);
    cancelPending = () => fail("Import cancelled.");
    onProgress?.("Waiting for the userscript in the tracker.gg tab…");
    window.addEventListener("message", onMessage);
  });
}

export function cancelTrackerRequest() {
  cancelPending?.();
}
