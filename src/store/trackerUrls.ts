// tracker.gg import: profile / API URL parsing and pinned URLs (localStorage).
//
// The app cannot call api.tracker.gg itself (no CORS, bot protection). Import
// opens the profile's API URL in a new tab; the user copies the JSON there and
// comes back to "Paste & Import".

const TRACKER_ORIGIN = "https://tracker.gg";
const API_BASE = "https://api.tracker.gg/api/v2/bf6/standard/profile";
const STORAGE_KEY = "bf6-tracker-urls";

export interface PinnedTrackerUrl {
  url: string;
  // Player handle from the last import of this URL
  name?: string;
  importedAt?: number;
}

// Platform segments tracker.gg may put before the id
const PLATFORM_SEGMENTS = new Set(["ign", "origin", "ea", "steam", "xbl", "psn"]);

interface ProfileRef {
  platform?: string;
  id: string;
}

// tracker.gg profile page or api.tracker.gg profile URL -> platform + id
function parseTrackerUrl(input: string): ProfileRef | null {
  let u: URL;
  try {
    u = new URL(input.trim().replace(/^(?!https?:\/\/)/, "https://"));
  } catch {
    return null;
  }
  const parts = u.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  let rest: string[];
  if (u.hostname === "tracker.gg" || u.hostname === "www.tracker.gg") {
    // /bf6/profile/[platform/]id/...
    if (parts[0] !== "bf6" || parts[1] !== "profile") return null;
    rest = parts.slice(2);
  } else if (u.hostname === "api.tracker.gg") {
    // /api/v2/bf6/standard/profile/platform/id
    if (parts.slice(0, 5).join("/") !== "api/v2/bf6/standard/profile") return null;
    rest = parts.slice(5);
  } else {
    return null;
  }
  if (!rest[0]) return null;
  return PLATFORM_SEGMENTS.has(rest[0]) && rest[1]
    ? { platform: rest[0], id: rest[1] }
    : { id: rest[0] };
}

// Any tracker.gg BF6 profile or API URL -> "https://tracker.gg/bf6/profile/[platform/]id/overview",
// or null when it is not one
export function normalizeTrackerUrl(input: string): string | null {
  const ref = parseTrackerUrl(input);
  if (!ref) return null;
  const path = [ref.platform, ref.id].filter((p): p is string => !!p && p !== "ign");
  return `${TRACKER_ORIGIN}/bf6/profile/${path.map(encodeURIComponent).join("/")}/overview`;
}

// Profile JSON URL for a tracker.gg profile (the request tracker.gg's own page makes)
export function trackerApiUrl(input: string): string | null {
  const ref = parseTrackerUrl(input);
  if (!ref) return null;
  const platform = !ref.platform || ref.platform === "ign" ? "ign" : ref.platform === "ea" ? "origin" : ref.platform;
  return `${API_BASE}/${platform}/${encodeURIComponent(ref.id)}`;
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

// Parses copied JSON, ignoring text around it (e.g. Chrome's "Pretty-print"
// label when the whole JSON viewer page is selected)
export function parseCopiedJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end < start) throw new SyntaxError("No JSON object found");
  return JSON.parse(text.slice(start, end + 1));
}
