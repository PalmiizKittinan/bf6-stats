import { create } from "zustand";
import type { BF6Stats } from "@/types/bf6";
import { trackerToExtras, trackerToStats, type TrackerExtras } from "./trackerImport";

// State of the /import-tracker page. Separate from usePlayerStore on purpose:
// tracker.gg data never touches the GameTools profile / stats pages.
//
// Each import is cached in localStorage per player name (no TTL), so a pinned
// profile can be shown again without opening api.tracker.gg.

const CACHE_PREFIX = "bf6-tracker-cache";

interface CachedImport {
  stats: BF6Stats;
  extras?: TrackerExtras;
  savedAt: number;
}

const cacheKey = (name: string) => `${CACHE_PREFIX}:${name.toLowerCase()}`;

export function readTrackerCache(name: string): CachedImport | null {
  try {
    const raw = localStorage.getItem(cacheKey(name));
    return raw ? (JSON.parse(raw) as CachedImport) : null;
  } catch {
    return null;
  }
}

function writeTrackerCache(name: string, entry: CachedImport) {
  try {
    localStorage.setItem(cacheKey(name), JSON.stringify(entry));
  } catch {
    // Storage full or unavailable — cache is best-effort
  }
}

interface TrackerStore {
  stats: BF6Stats | null;
  extras: TrackerExtras | null;
  syncedAt: number | null;
  // True when the data on screen came from the cache, not a fresh import
  fromCache: boolean;

  // Parses a tracker.gg profile response, shows it and caches it.
  // Throws when the JSON is not a tracker.gg profile. Returns the stats.
  importJson: (json: unknown) => BF6Stats;
  // Shows a player's cached import. False when there is none.
  showCached: (name: string) => boolean;
  clear: () => void;
}

export const useTrackerStore = create<TrackerStore>((set) => ({
  stats: null,
  extras: null,
  syncedAt: null,
  fromCache: false,

  importJson: (json) => {
    const stats = trackerToStats(json);
    const extras = trackerToExtras(json);
    const savedAt = Date.now();
    writeTrackerCache(stats.userName, { stats, extras, savedAt });
    set({ stats, extras, syncedAt: savedAt, fromCache: false });
    return stats;
  },

  showCached: (name) => {
    const cached = readTrackerCache(name);
    if (!cached) return false;
    set({ stats: cached.stats, extras: cached.extras ?? null, syncedAt: cached.savedAt, fromCache: true });
    return true;
  },

  clear: () => set({ stats: null, extras: null, syncedAt: null, fromCache: false }),
}));
