"use client";

import { useEffect, useState } from "react";
import { useCSSFramework } from "./CSSFrameworkProvider";
import { usePlayerStore } from "@/store/usePlayerStore";
import {
  loadTrackerUrls,
  normalizeTrackerUrl,
  notePinnedImport,
  parseCopiedJson,
  persistTrackerUrls,
  trackerApiUrl,
  type PinnedTrackerUrl,
} from "@/store/trackerUrls";

type Message = { kind: "ok" | "error" | "info"; text: string } | null;

// Profile id from a normalized URL, for labelling an unnamed pin
const urlLabel = (url: string) => url.split("/").slice(-2, -1)[0] ?? url;

// Import stats from a tracker.gg profile. The app cannot call api.tracker.gg
// (no CORS, bot protection): "Import" opens the profile JSON in a new tab, the
// user copies it, and "Paste & Import" reads it from the clipboard.
// Shared by the Bootstrap and Tailwind stats pages.
export default function TrackerImport() {
  const { framework } = useCSSFramework();
  const tw = framework === "tailwind";
  const importTrackerStats = usePlayerStore((s) => s.importTrackerStats);

  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [pins, setPins] = useState<PinnedTrackerUrl[]>([]);
  const [message, setMessage] = useState<Message>(null);
  const [showPaste, setShowPaste] = useState(false);
  const [pasted, setPasted] = useState("");
  // Profile URL whose JSON tab was opened last (to name its pin after import)
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);

  useEffect(() => {
    setPins(loadTrackerUrls());
  }, []);

  const normalized = normalizeTrackerUrl(url);
  const isPinned = !!normalized && pins.some((p) => p.url === normalized);

  const openJsonTab = (target: string) => {
    const clean = normalizeTrackerUrl(target);
    const api = trackerApiUrl(target);
    if (!clean || !api) {
      setMessage({
        kind: "error",
        text: "Enter a tracker.gg BF6 profile URL, e.g. https://tracker.gg/bf6/profile/3001638327/overview",
      });
      return;
    }
    setUrl(clean);
    setPendingUrl(clean);
    window.open(api, "_blank", "noopener");
    setMessage({
      kind: "info",
      text: "In the new tab press Ctrl+A then Ctrl+C, come back here and press 📋 Paste & Import.",
    });
  };

  const importText = (text: string) => {
    try {
      const stats = importTrackerStats(parseCopiedJson(text));
      const pinUrl = pendingUrl ?? pins.find((p) => p.url.includes(`/${stats.id}/`))?.url;
      if (pinUrl) setPins(notePinnedImport(pinUrl, stats.userName));
      setPendingUrl(null);
      setPasted("");
      setShowPaste(false);
      setMessage({
        kind: "ok",
        text: `Imported ${stats.userName}: ${stats.kills.toLocaleString()} kills, ${stats.matchesPlayed.toLocaleString()} matches.`,
      });
    } catch (err) {
      setMessage({
        kind: "error",
        text:
          err instanceof SyntaxError
            ? "The copied text is not the tracker.gg JSON. Copy the whole page of the JSON tab (Ctrl+A, Ctrl+C) and try again."
            : err instanceof Error
              ? err.message
              : String(err),
      });
    }
  };

  const pasteAndImport = async () => {
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      setShowPaste(true);
      setMessage({
        kind: "error",
        text: "The browser did not allow reading the clipboard. Paste with Ctrl+V in the box below instead.",
      });
      return;
    }
    if (!text.trim()) {
      setMessage({ kind: "error", text: "The clipboard is empty. Copy the JSON tab first (Ctrl+A, Ctrl+C)." });
      return;
    }
    importText(text);
  };

  const togglePin = () => {
    if (!normalized) return;
    const next = isPinned
      ? pins.filter((p) => p.url !== normalized)
      : [...pins, { url: normalized }];
    setPins(next);
    persistTrackerUrls(next);
  };

  const removePin = (target: string) => {
    const next = pins.filter((p) => p.url !== target);
    setPins(next);
    persistTrackerUrls(next);
  };

  const cls = {
    card: tw ? "tw-glass-card tw-glass-static p-4 mb-4" : "stats-card p-3 mb-4",
    input: tw ? "tw-input flex-1 min-w-0" : "form-control form-control-sm flex-1 min-w-0",
    btn: tw ? "tw-btn" : "btn btn-sm btn-outline-info",
    primary: tw ? "tw-btn tw-btn-primary" : "btn btn-sm btn-info",
    chip: tw ? "tw-btn" : "btn btn-sm btn-outline-secondary",
  };
  const messageColor = {
    ok: "var(--bf6-success, #22c55e)",
    error: "var(--bf6-error, #ef4444)",
    info: "var(--bf6-text-muted)",
  };

  if (!open) {
    return (
      <button className={cls.btn} onClick={() => setOpen(true)} title="Import stats from a tracker.gg profile">
        📥 tracker.gg
      </button>
    );
  }

  return (
    <div className={`${cls.card} w-full text-start`}>
      <div className="flex items-center justify-between mb-2">
        <strong style={{ color: "var(--bf6-text-strong)" }}>📥 Import from tracker.gg</strong>
        <button className={cls.btn} onClick={() => setOpen(false)} aria-label="Close tracker.gg import">
          ✕
        </button>
      </div>

      <form
        className="flex flex-wrap gap-2 items-center"
        onSubmit={(e) => {
          e.preventDefault();
          openJsonTab(url);
        }}
      >
        <input
          className={cls.input}
          type="url"
          placeholder="https://tracker.gg/bf6/profile/3001638327/overview"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-label="tracker.gg profile URL"
        />
        <button
          type="button"
          className={cls.btn}
          onClick={togglePin}
          disabled={!normalized}
          title={isPinned ? "Unpin this URL" : "Pin this URL"}
        >
          {isPinned ? "⭐" : "📌"}
        </button>
        <button type="submit" className={pendingUrl ? cls.btn : cls.primary} disabled={!url.trim()}>
          Import
        </button>
        <button type="button" className={pendingUrl ? cls.primary : cls.btn} onClick={pasteAndImport}>
          📋 Paste &amp; Import
        </button>
      </form>

      {pins.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {pins.map((p) => (
            <span key={p.url} className="inline-flex items-center gap-1">
              <button className={cls.chip} onClick={() => openJsonTab(p.url)} title={p.url}>
                📌 {p.name ?? urlLabel(p.url)}
              </button>
              <button
                className={cls.chip}
                onClick={() => removePin(p.url)}
                aria-label={`Remove pinned ${p.name ?? p.url}`}
                title="Remove"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}

      {message && (
        <div className="mt-2 text-sm small" style={{ color: messageColor[message.kind] }} role="status">
          {message.text}
        </div>
      )}

      <div className="mt-2 text-xs small" style={{ color: "var(--bf6-text-muted)" }}>
        Import opens the profile JSON on api.tracker.gg in a new tab.{" "}
        <button
          type="button"
          className="bg-transparent border-0 p-0 underline"
          style={{ color: "var(--bf6-accent)" }}
          onClick={() => setShowPaste((v) => !v)}
        >
          {showPaste ? "Hide paste box" : "Paste or upload manually"}
        </button>
      </div>

      {showPaste && (
        <div className="mt-2 flex flex-col gap-2">
          <textarea
            className={tw ? "tw-input w-full" : "form-control form-control-sm"}
            style={tw ? { borderRadius: 14 } : undefined}
            rows={4}
            placeholder='{"data":{"platformInfo":…,"segments":[…]}}'
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            aria-label="tracker.gg profile JSON"
          />
          <div className="flex flex-wrap gap-2 items-center">
            <button className={cls.primary} onClick={() => importText(pasted)} disabled={!pasted.trim()}>
              Import JSON
            </button>
            <label className={cls.btn} style={{ marginBottom: 0 }}>
              Upload .json
              <input
                type="file"
                accept="application/json,.json"
                hidden
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) importText(await file.text());
                }}
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
