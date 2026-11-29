"use client";

import TrackerImport from "@/components/TrackerImport";

// Import a player from a tracker.gg profile JSON, then continue on /stats
export default function ImportTrackerPage() {
  return (
    <div className="container py-4" style={{ maxWidth: 860 }}>
      <TrackerImport />
    </div>
  );
}
