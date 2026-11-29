"use client";

import { useState } from "react";
import { useCSSFramework } from "./CSSFrameworkProvider";
import { useTrackerStore } from "@/store/useTrackerStore";
import { formatSyncedAt } from "@/store/usePlayerStore";
import PlayerHeader from "./PlayerHeader";
import PlayerHeaderTW from "./tailwind/PlayerHeaderTW";
import StatCards from "./StatCards";
import StatCardsTW from "./tailwind/StatCardsTW";
import DamageBreakdown from "./DamageBreakdown";
import ClassesTable from "./ClassesTable";
import GameModesTable from "./GameModesTable";
import WeaponsTable from "./WeaponsTable";
import VehiclesTable from "./VehiclesTable";
import MapsTable from "./MapsTable";
import GadgetsTable from "./GadgetsTable";
import { SectionTitle, StatCard as StatCardTW, StatGrid } from "./tailwind/TailwindShared";
import type { TrackerExtras } from "@/store/trackerImport";

type Tab = "normal" | "tracker";

// Everything the imported tracker.gg profile has, in two sub tabs:
// - Normal: the same sections as /stats
// - Tracker.gg: every overview stat tracker.gg returns, grouped by category
// Reads only from useTrackerStore (never the GameTools store).
export default function TrackerView() {
  const { framework } = useCSSFramework();
  const tw = framework === "tailwind";
  const { stats, extras, syncedAt, fromCache } = useTrackerStore();
  const [tab, setTab] = useState<Tab>("normal");

  if (!stats) return null;
  const hasTracker = !!extras?.groups.length;

  return (
    <div className="mt-4">
      {syncedAt && (
        <div
          className={tw ? "text-xs text-right mb-3" : "small text-end mb-3"}
          style={{ color: "var(--bf6-text-muted)" }}
        >
          {fromCache ? "Cached" : "Imported"} : {formatSyncedAt(syncedAt)}
        </div>
      )}

      <SubTabs tab={tab} setTab={setTab} tw={tw} hasTracker={hasTracker} />

      {tab === "tracker" && extras && hasTracker ? (
        <AllStats extras={extras} tw={tw} />
      ) : (
        <>
          {tw ? <PlayerHeaderTW stats={stats} /> : <PlayerHeader stats={stats} />}
          {tw ? <StatCardsTW stats={stats} /> : <StatCards stats={stats} />}
          <DamageBreakdown stats={stats} />

          {!!stats.classes?.length && <ClassesTable classes={stats.classes} />}
          {!!stats.gameModes?.length && <GameModesTable gameModes={stats.gameModes} />}
          {!!stats.weapons?.length && <WeaponsTable weapons={stats.weapons} />}
          {!!stats.vehicles?.length && <VehiclesTable vehicles={stats.vehicles} />}
          {!!stats.gadgets?.length && <GadgetsTable gadgets={stats.gadgets} />}
          {!!stats.maps?.length && <MapsTable maps={stats.maps} />}
        </>
      )}
    </div>
  );
}

function SubTabs({
  tab,
  setTab,
  tw,
  hasTracker,
}: {
  tab: Tab;
  setTab: (t: Tab) => void;
  tw: boolean;
  hasTracker: boolean;
}) {
  const tabs: { id: Tab; label: string; disabled?: boolean }[] = [
    { id: "normal", label: "📊 Normal" },
    { id: "tracker", label: "📋 Tracker.gg", disabled: !hasTracker },
  ];

  if (tw) {
    return (
      <div className="flex justify-center mb-6">
        <div className="tw-segmented" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              disabled={t.disabled}
              className={`tw-segmented-btn ${tab === t.id ? "tw-segmented-btn-active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <ul className="nav nav-tabs mb-4" role="tablist">
      {tabs.map((t) => (
        <li key={t.id} className="nav-item">
          <button
            role="tab"
            aria-selected={tab === t.id}
            disabled={t.disabled}
            className={`nav-link ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

const CATEGORY_ICONS: Record<string, string> = {
  Game: "🎮",
  Combat: "⚔️",
  Weapons: "🔫",
  Vehicles: "🚁",
  Gadgets: "🧰",
  Objective: "🚩",
  Support: "💉",
};

// tracker.gg overview stat key -> card icon (unknown keys use the category icon)
const STAT_ICONS: Record<string, string> = {
  // Game
  score: "⭐",
  careerPlayerRank: "🏅",
  matchesPlayed: "🎮",
  matchesWon: "🏆",
  matchesLost: "😔",
  timePlayed: "⏱️",
  deployments: "🪂",
  kitDeployments: "🎖️",
  multiKills: "⚡",
  scorePerMinute: "📈",
  wlPercentage: "📊",
  killsLongDist: "🔭",
  // Combat
  kills: "💀",
  playerKills: "🧍",
  meleeKills: "🔪",
  takedownKills: "🤼",
  assists: "🤝",
  revives: "💉",
  deaths: "☠️",
  damageDealt: "💥",
  killsPerMinute: "⏱️",
  killsPerMatch: "🎯",
  damagePerMinute: "🔥",
  damagePerMatch: "📈",
  kdRatio: "📊",
  kdaRatio: "📊",
  playerKd: "🎖️",
  playerKillsPerMinute: "⏱️",
  // Weapons
  weaponKills: "🔫",
  headshotKills: "🎯",
  bodyKills: "🫁",
  adsKills: "🔭",
  hipfireKills: "🔫",
  weaponMultiKills: "⚡",
  weaponDamageDealt: "💥",
  shotsFired: "🔥",
  shotsHit: "✅",
  headshotPercentage: "🎯",
  // Vehicles
  vehicleTimePlayed: "⏱️",
  vehicleDeployments: "🛞",
  vehicleKills: "🚁",
  vehicleMultiKills: "⚡",
  roadKills: "🛻",
  vehicleAssists: "🤝",
  passengerAssists: "💺",
  driverAssists: "🚗",
  vehicleDamageDealt: "💥",
  vehiclesDestroyed: "💣",
  vehicleCallIns: "📞",
  // Gadgets
  gadgetKills: "🧨",
  gadgetMultiKills: "⚡",
  gadgetDamageDealt: "💥",
  gadgetUses: "🧰",
  repairs: "🔧",
  // Objective
  defendedObjectives: "🛡️",
  objectiveTime: "⏰",
  objectivesDestroyed: "💣",
  objectivesCaptured: "🚩",
  objectivesArmed: "🧨",
  objectivesDisarmed: "✂️",
  intelPickedUp: "📁",
  defendedSectors: "🛡️",
  playersResupplied: "🎒",
  objectiveTimePct: "📊",
  // Support
  healthRestored: "❤️",
  spots: "👁️",
};

// Ratios / percentages get the highlighted card, like K/D and Win % on /stats
const HIGHLIGHT = new Set([
  "careerPlayerRank",
  "kdRatio",
  "kdaRatio",
  "playerKd",
  "wlPercentage",
  "headshotPercentage",
]);

// Every overview stat from tracker.gg, one card section per category
function AllStats({ extras, tw }: { extras: TrackerExtras; tw: boolean }) {
  return (
    <>
      {extras.country && (
        <div className="mb-3 small text-sm" style={{ color: "var(--bf6-text-muted)" }}>
          🌍 Country: <b style={{ color: "var(--bf6-text-strong)" }}>{extras.country}</b>
        </div>
      )}

      {extras.groups.map((g) => {
        const icon = CATEGORY_ICONS[g.category] ?? "📋";
        const cards = g.items.map((it) => ({
          id: it.key ?? it.label,
          label: it.label,
          value: it.value,
          icon: (it.key && STAT_ICONS[it.key]) || icon,
          highlight: !!it.key && HIGHLIGHT.has(it.key),
        }));

        if (tw) {
          return (
            <div key={g.category} className="mb-8">
              <SectionTitle icon={icon} title={g.category} />
              <StatGrid cols={6}>
                {cards.map((c) => (
                  <StatCardTW key={c.id} icon={c.icon} label={c.label} value={c.value} highlight={c.highlight} />
                ))}
              </StatGrid>
            </div>
          );
        }

        return (
          <div key={g.category} className="mb-4">
            <h5 className="section-title">
              {icon} {g.category}
            </h5>
            <div className="row g-3">
              {cards.map((c) => (
                <div key={c.id} className="col-6 col-md-4 col-lg-2">
                  <div className="stats-card p-3 text-center h-100">
                    <div className="fs-4 mb-1">{c.icon}</div>
                    <div className={`stat-value ${c.highlight ? "stat-highlight" : ""}`}>{c.value}</div>
                    <div className="stat-label">{c.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}
