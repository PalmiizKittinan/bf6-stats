"use client";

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
import { SectionTitle } from "./tailwind/TailwindShared";
import type { TrackerExtras } from "@/store/trackerImport";

// Everything the imported tracker.gg profile has, shown with the same sections
// as /stats. Reads only from useTrackerStore (never the GameTools store).
export default function TrackerView() {
  const { framework } = useCSSFramework();
  const tw = framework === "tailwind";
  const { stats, extras, syncedAt, fromCache } = useTrackerStore();

  if (!stats) return null;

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

      {tw ? <PlayerHeaderTW stats={stats} /> : <PlayerHeader stats={stats} />}
      {tw ? <StatCardsTW stats={stats} /> : <StatCards stats={stats} />}
      <DamageBreakdown stats={stats} />

      {!!stats.classes?.length && <ClassesTable classes={stats.classes!} />}
      {!!stats.gameModes?.length && <GameModesTable gameModes={stats.gameModes!} />}
      {!!stats.weapons?.length && <WeaponsTable weapons={stats.weapons!} />}
      {!!stats.vehicles?.length && <VehiclesTable vehicles={stats.vehicles!} />}
      {!!stats.gadgets?.length && <GadgetsTable gadgets={stats.gadgets!} />}
      {!!stats.maps?.length && <MapsTable maps={stats.maps!} />}

      {extras && extras.groups.length > 0 && <AllStats extras={extras} tw={tw} />}
    </div>
  );
}

// Every overview stat from tracker.gg, grouped like on its site
function AllStats({ extras, tw }: { extras: TrackerExtras; tw: boolean }) {
  return (
    <div className="mb-4">
      {tw ? (
        <SectionTitle icon="📋" title="All tracker.gg stats" />
      ) : (
        <h5 className="section-title mb-3">📋 All tracker.gg stats</h5>
      )}
      {extras.country && (
        <div className="mb-3 small" style={{ color: "var(--bf6-text-muted)" }}>
          Country: <b style={{ color: "var(--bf6-text-strong)" }}>{extras.country}</b>
        </div>
      )}
      {extras.groups.map((g) => (
        <div key={g.category} className="mb-3">
          <div className="tw-eyebrow mb-2" style={{ color: "var(--bf6-text-muted)", fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            {g.category}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10 }}>
            {g.items.map((it) => (
              <div key={it.label} className={tw ? "tw-glass-card tw-glass-static p-3" : "stats-card p-3"}>
                <div className="stat-label" style={{ fontSize: "0.75rem", color: "var(--bf6-text-muted)" }}>{it.label}</div>
                <div className="stat-value" style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--bf6-text-strong)" }}>{it.value}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
