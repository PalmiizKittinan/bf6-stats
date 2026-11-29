"use client";

import { useCSSFramework } from "@/components/CSSFrameworkProvider";
import TrackerImport from "@/components/TrackerImport";
import TrackerView from "@/components/TrackerView";

// Own page for tracker.gg data: import a profile JSON and see all of it here.
// Independent of /profile and /stats (they keep using GameTools only).
export default function ImportTrackerPage() {
  const { framework } = useCSSFramework();
  return (
    <div className={framework === "tailwind" ? "max-w-7xl mx-auto px-4 py-6" : "container py-4"}>
      <TrackerImport />
      <TrackerView />
    </div>
  );
}
