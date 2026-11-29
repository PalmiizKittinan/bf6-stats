import type {
  BF6Stats,
  ClassDetail,
  GadgetDetail,
  GameModeDetail,
  MapDetail,
  VehicleDetail,
  WeaponDetail,
} from "@/types/bf6";

// Converts a tracker.gg profile response
// (GET https://api.tracker.gg/api/v2/bf6/standard/profile/{platform}/{id})
// into the BF6Stats shape the stats components render.
// tracker.gg has no equivalent for some GameTools fields (XP, human %, spot
// assists, distance on foot, …); those are left at 0.

interface TrackerStat {
  displayName?: string;
  displayCategory?: string;
  displayValue?: string;
  value: number | null;
  metadata?: { imageUrl?: string | null; rankName?: string | null };
}

interface TrackerSegment {
  type: string;
  attributes?: { key?: string };
  metadata?: {
    name?: string;
    subtitle?: string | null;
    imageUrl?: string | null;
    categoryName?: string | null;
  };
  stats: Record<string, TrackerStat | undefined>;
}

interface TrackerProfile {
  userInfo?: { countryCode?: string | null };
  platformInfo?: {
    platformSlug?: string;
    platformUserHandle?: string;
    platformUserIdentifier?: string;
    avatarUrl?: string | null;
  };
  segments: TrackerSegment[];
}

// tracker.gg platform slug -> stats platform
const PLATFORMS: Record<string, string> = {
  origin: "ea",
  ea: "ea",
  steam: "steam",
  xbl: "xbox",
  psn: "psn",
};

// tracker.gg weapon category name -> BF6Stats.dividedKills.weapons key
const WEAPON_KEYS: Record<string, keyof BF6Stats["dividedKills"]["weapons"]> = {
  "Assault Rifles": "AR",
  SMG: "SMG",
  LMG: "LMG",
  DMR: "DMR",
  Pistols: "Pistols",
  Snipers: "Snipers",
  Shotguns: "Shotguns",
};

const pct = (v: number) => `${v.toFixed(2)}%`;
const ratio = (a: number, b: number) => (b > 0 ? a / b : 0);

// Seconds -> "h:mm:ss" (same format as GameTools' timePlayed)
function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(s / 3600)}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

// Accepts the raw response ({ data: {...} }) or its `data` object
function unwrap(json: unknown): TrackerProfile {
  const root = json as { data?: unknown } | null;
  const data = (root && typeof root === "object" && "data" in root ? root.data : root) as
    | TrackerProfile
    | null;
  if (!data || typeof data !== "object" || !Array.isArray(data.segments)) {
    throw new Error(
      "Not a tracker.gg profile response (expected data.segments). Copy the JSON from api.tracker.gg/api/v2/bf6/standard/profile/…"
    );
  }
  return data;
}

// Career level + rank name (e.g. 116 / "SECOND LIEUTENANT II") from the overview
function playerRank(overview: TrackerSegment): BF6Stats["playerRank"] {
  const r = overview.stats.careerPlayerRank;
  if (!r || typeof r.value !== "number" || r.value <= 0) return undefined;
  return { level: r.value, name: r.metadata?.rankName ?? "", image: r.metadata?.imageUrl ?? "" };
}

// Every overview stat tracker.gg returns, as shown on its site, grouped by its
// category (Game, Combat, Weapons, ...). Covers what BF6Stats has no field for
export interface TrackerExtras {
  country?: string;
  // `key`: tracker.gg stat key (e.g. "kdRatio"); missing in caches saved by 1.11.0
  groups: { category: string; items: { key?: string; label: string; value: string }[] }[];
}

export function trackerToExtras(json: unknown): TrackerExtras {
  const data = unwrap(json);
  const overview = data.segments.find((s) => s.type === "overview");
  const byCategory = new Map<string, TrackerExtras["groups"][number]["items"]>();
  for (const [key, stat] of Object.entries(overview?.stats ?? {})) {
    if (!stat || stat.value === null || stat.value === undefined) continue;
    const category = stat.displayCategory ?? "Other";
    const list = byCategory.get(category) ?? [];
    list.push({ key, label: stat.displayName ?? key, value: stat.displayValue ?? String(stat.value) });
    byCategory.set(category, list);
  }
  return {
    country: data.userInfo?.countryCode ?? undefined,
    groups: [...byCategory].map(([category, items]) => ({ category, items })),
  };
}

export function trackerToStats(json: unknown): BF6Stats {
  const data = unwrap(json);
  const overview = data.segments.find((s) => s.type === "overview");
  if (!overview) throw new Error("The tracker.gg response has no overview segment.");

  const of = (type: string) => data.segments.filter((s) => s.type === type);
  const n = (seg: TrackerSegment, key: string) => {
    const v = seg.stats[key]?.value;
    return typeof v === "number" && Number.isFinite(v) ? v : 0;
  };
  const sum = (segs: TrackerSegment[], key: string) =>
    segs.reduce((t, s) => t + n(s, key), 0);
  const base = (s: TrackerSegment) => ({
    id: s.attributes?.key ?? s.metadata?.name ?? "",
    name: s.metadata?.name ?? "",
    image: s.metadata?.imageUrl ?? "",
  });
  const o = (key: string) => n(overview, key);

  const classes: ClassDetail[] = of("kit").map((s) => ({
    ...base(s),
    className: s.metadata?.name ?? "",
    altImage: "",
    translationId: "",
    kills: n(s, "kills"),
    deaths: n(s, "deaths"),
    kpm: n(s, "killsPerMinute"),
    killDeath: n(s, "kdRatio"),
    spawns: n(s, "deployments"),
    score: n(s, "score"),
    assists: n(s, "assists"),
    revives: n(s, "revives"),
    secondsPlayed: n(s, "timePlayed"),
  }));

  const gameModes: GameModeDetail[] = of("gamemode").map((s) => ({
    ...base(s),
    gamemodeName: s.metadata?.name ?? "",
    altImage: "",
    kills: n(s, "kills"),
    deaths: n(s, "deaths"),
    wins: n(s, "matchesWon"),
    losses: n(s, "matchesLost"),
    killDeath: n(s, "kdRatio"),
    winPercent: pct(n(s, "wlPercentage")),
    killAssists: n(s, "assists"),
    matches: n(s, "matchesPlayed"),
    repairs: 0,
    revives: n(s, "revives"),
    spots: n(s, "spots"),
    respawns: 0,
    objectiveTime: n(s, "objectiveTime"),
    objectivesCaptured: n(s, "objectivesCaptured"),
    objectivesDefended: n(s, "defendedObjectives"),
    objectivesDestroyed: n(s, "objectivesDestroyed"),
    objectivesArmed: n(s, "objectivesArmed"),
    objectivesDisarmed: n(s, "objectivesDisarmed"),
    vehiclesDestroyedWith: n(s, "vehiclesDestroyed"),
    sectorsDefended: n(s, "defendedSectors"),
    intelPickups: n(s, "intelPickedUp"),
    scoreIn: n(s, "score"),
    health: n(s, "healthRestored"),
    killsWith: n(s, "killsWithVehicles"),
    headshotKills: n(s, "headshotKills"),
    headshots: pct(ratio(n(s, "headshotKills"), n(s, "kills")) * 100),
    kpm: n(s, "killsPerMinute"),
    dpm: n(s, "damagePerMinute"),
    secondsPlayed: n(s, "timePlayed"),
    topOfLeaderboard: { topTwo: 0, topThree: 0, topFour: 0, topFive: 0, topTen: 0 },
  }));

  const weapons: WeaponDetail[] = of("weapon").map((s) => ({
    ...base(s),
    type: s.metadata?.categoryName ?? "",
    weaponName: s.metadata?.name ?? "",
    altImage: "",
    translationId: "",
    kills: n(s, "kills"),
    damage: n(s, "damageDealt"),
    assistsDamage: n(s, "assistDamage"),
    bodyKills: n(s, "bodyKills"),
    headshotKills: n(s, "headshotKills"),
    hipfireKills: n(s, "hipfireKills"),
    multiKills: n(s, "multiKills"),
    accuracy: pct(n(s, "shotsAccuracy")),
    killsPerMinute: n(s, "killsPerMinute"),
    damagePerMinute: n(s, "damagePerMinute"),
    headshots: pct(n(s, "headshotPercentage")),
    hitVKills: 0,
    shotsHit: n(s, "shotsHit"),
    shotsFired: n(s, "shotsFired"),
    scopedKills: n(s, "adsKills"),
    spawns: n(s, "deployments"),
    timeEquipped: n(s, "timePlayed"),
  }));

  const vehicles: VehicleDetail[] = of("vehicle").map((s) => ({
    ...base(s),
    type: s.metadata?.categoryName ?? "",
    vehicleName: s.metadata?.name ?? "",
    altImage: "",
    translationId: null,
    kills: n(s, "kills"),
    killsPerMinute: n(s, "killsPerMinute"),
    damage: n(s, "damageDealt"),
    spawns: n(s, "deployments"),
    roadKills: n(s, "roadKills"),
    passengerAssists: n(s, "passengerAssists"),
    multiKills: n(s, "multiKills"),
    distanceTraveled: n(s, "distanceTraveled"),
    driverAssists: n(s, "driverAssists"),
    vehiclesDestroyedWith: n(s, "destroyedWith"),
    assists: n(s, "assists"),
    damageTo: n(s, "damageDealtTo"),
    destroyed: n(s, "destroyedOfType"),
    airtime: 0,
    timeIn: n(s, "timePlayed"),
  }));

  const gadgets: GadgetDetail[] = of("gadget").map((s) => ({
    ...base(s),
    type: s.metadata?.subtitle || s.metadata?.categoryName || "",
    gadgetName: s.metadata?.name ?? "",
    translationId: null,
    kills: n(s, "kills"),
    assistsDamage: n(s, "assistDamage"),
    assists: n(s, "assists"),
    explosiveDamageWith: 0,
    spotAssists: n(s, "spotAssists"),
    spots: n(s, "spots"),
    spawns: n(s, "deployments3"),
    damage: n(s, "damageDealt"),
    repairs: n(s, "repairs"),
    uses: n(s, "uses"),
    multiKills: n(s, "multiKills"),
    vehiclesDestroyedWith: 0,
    kpm: n(s, "killsPerMinute"),
    dpm: n(s, "damagePerMinute"),
    secondsPlayed: n(s, "timePlayed"),
  }));

  const maps: MapDetail[] = of("level").map((s) => ({
    ...base(s),
    mapName: s.metadata?.name ?? "",
    translationId: "",
    wins: n(s, "matchesWon"),
    losses: n(s, "matchesLost"),
    matches: n(s, "matchesPlayed"),
    winPercent: pct(n(s, "wlPercentage")),
    secondsPlayed: n(s, "timePlayed"),
  }));

  const weaponKills: BF6Stats["dividedKills"]["weapons"] = {
    SMG: 0, LMG: 0, DMR: 0, AR: 0, MG: 0, Pistols: 0, Snipers: 0, Shotguns: 0,
  };
  for (const s of of("weapon-category")) {
    const key = WEAPON_KEYS[s.metadata?.name ?? ""];
    if (key) weaponKills[key] = n(s, "kills");
  }
  const grenadeKills = sum(
    of("gadget-category").filter((s) => s.metadata?.name === "Grenades"),
    "kills"
  );
  const vehicleCategories = of("vehicle-category").filter(
    (s) => s.metadata?.name !== "Vehicles" // the all-vehicles total
  );

  const info = data.platformInfo ?? {};
  const id = info.platformUserIdentifier ?? "";
  const bestClass = classes.reduce<ClassDetail | null>(
    (b, c) => (!b || c.score > b.score ? c : b),
    null
  );

  return {
    userId: id,
    id,
    userName: info.platformUserHandle || id || "tracker.gg player",
    avatar: info.avatarUrl ?? "",
    humanPrecentage: "N/A",
    score: o("score"),
    kills: o("kills"),
    deaths: o("deaths"),
    wins: o("matchesWon"),
    loses: o("matchesLost"),
    assists: o("assists"),
    killsPerMinute: o("killsPerMinute"),
    damagePerMinute: o("damagePerMinute"),
    killsPerMatch: o("killsPerMatch"),
    damagePerMatch: o("damagePerMatch"),
    headShots: o("headshotKills"),
    winPercent: pct(o("wlPercentage")),
    headshots: pct(o("headshotPercentage")),
    killDeath: o("kdRatio"),
    infantryKillDeath: o("playerKd"),
    damage: o("damageDealt"),
    timePlayed: formatDuration(o("timePlayed")),
    accuracy: pct(ratio(o("shotsHit"), o("shotsFired")) * 100),
    revives: o("revives"),
    heals: o("healthRestored"),
    resupplies: o("playersResupplied"),
    repairs: o("repairs"),
    squadmateRevive: 0,
    thrownThrowables: 0,
    inRound: { revives: 0, resupplies: 0, spotAssists: 0, thrownThrowables: 0, playerTakeDowns: 0 },
    gadgetsDestoyed: 0,
    playerTakeDowns: o("takedownKills"),
    matchesPlayed: o("matchesPlayed"),
    secondsPlayed: o("timePlayed"),
    dividedSecondsPlayed: { flying: 0, driving: o("vehicleTimePlayed") },
    saviorKills: 0,
    shotsFired: o("shotsFired"),
    shotsHit: o("shotsHit"),
    humanShotsHit: 0,
    killAssists: o("assists"),
    vehiclesDestroyed: o("vehiclesDestroyed"),
    enemiesSpotted: o("spots"),
    lastPlacement: 0,
    dividedKills: {
      confirmed: 0,
      fullConfirmed: 0,
      ads: o("adsKills"),
      grenades: grenadeKills,
      hipfire: o("hipfireKills"),
      longDistance: o("killsLongDist"),
      melee: o("meleeKills"),
      multiKills: o("multiKills"),
      passenger: 0,
      vehicle: o("vehicleKills"),
      roadkills: o("roadKills"),
      parachute: 0,
      human: o("playerKills"),
      weapons: weaponKills,
      inRound: {
        total: 0, grenade: 0, headshots: 0, melee: 0, multiKills: 0,
        weapons: { SMG: 0, AR: 0, DMR: 0 },
      },
    },
    devidedDamage: {
      human: o("weaponDamageDealt"),
      explosive: o("gadgetDamageDealt"),
      passenger: 0,
      vehicleDriver: 0,
      toVehicle: 0,
      withVehicle: o("vehicleDamageDealt"),
      inRound: { asVehicle: 0 },
    },
    devidedAssists: {
      human: Math.max(0, o("assists") - o("vehicleAssists")),
      driver: o("driverAssists"),
      passenger: o("passengerAssists"),
      spot: 0,
      pilot: 0,
      inRound: { total: 0 },
    },
    distanceTraveled: {
      foot: 0,
      passenger: 0,
      vehicle: sum(vehicleCategories, "distanceTraveled"),
    },
    sector: { captured: 0 },
    objective: {
      time: { total: o("objectiveTime"), attacked: 0, defended: 0 },
      armed: o("objectivesArmed"),
      captured: o("objectivesCaptured"),
      neutralized: 0,
      defused: o("objectivesDisarmed"),
      destroyed: o("objectivesDestroyed"),
      inRound: { armed: 0, captured: 0, neutralized: 0, defused: 0, destroyed: 0 },
    },
    XP: [],
    playerRank: playerRank(overview),
    bestClass: bestClass?.className ?? "",
    hasResults: true,
    platform: PLATFORMS[info.platformSlug ?? ""] ?? info.platformSlug ?? "ea",
    platformId: 0,
    seasons: [],
    redsec: [],
    classes,
    gameModes,
    weapons,
    vehicles,
    gadgets,
    maps,
  };
}
