// ==UserScript==
// @name         BF6 Stats — tracker.gg export
// @namespace    bf6-stats
// @version      2.0.0
// @description  Optional helper. On a tracker.gg Battlefield 6 profile, loads the profile JSON from your own browser session and lets you copy or download it for BF6 Stats (📥 tracker.gg → Paste & Import).
// @match        https://tracker.gg/bf6/profile/*
// @grant        GM_setClipboard
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  const PLATFORMS = new Set(["ign", "origin", "ea", "steam", "xbl", "psn"]);

  // /bf6/profile/<id>/... or /bf6/profile/<platform>/<id>/...
  function profileRef() {
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts[0] !== "bf6" || parts[1] !== "profile" || !parts[2]) return null;
    return PLATFORMS.has(parts[2]) && parts[3]
      ? { platform: parts[2] === "ea" ? "origin" : parts[2], id: parts[3] }
      : { platform: "ign", id: parts[2] };
  }

  async function loadProfile(ref) {
    const url = `https://api.tracker.gg/api/v2/bf6/standard/profile/${ref.platform}/${encodeURIComponent(ref.id)}`;
    const res = await fetch(url, { credentials: "include", headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`api.tracker.gg answered ${res.status}`);
    const json = await res.json();
    if (!json || !json.data || !Array.isArray(json.data.segments)) {
      throw new Error("unexpected response from api.tracker.gg");
    }
    return json;
  }

  // ---- small floating panel ----
  let panel, statusEl, copyBtn, downloadBtn;
  let lastJson = null;

  function ensurePanel() {
    if (panel) return;
    panel = document.createElement("div");
    panel.style.cssText =
      "position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#111827;color:#e5e7eb;" +
      "border:1px solid #374151;border-radius:12px;padding:10px 12px;font:13px/1.4 system-ui,sans-serif;" +
      "box-shadow:0 8px 24px rgba(0,0,0,.4);max-width:320px";
    const title = document.createElement("div");
    title.textContent = "BF6 Stats export v2.0.0";
    title.style.cssText = "font-weight:700;margin-bottom:4px";
    statusEl = document.createElement("div");
    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:6px;margin-top:8px";
    const mk = (label, onClick) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.style.cssText =
        "background:#1f2937;color:#e5e7eb;border:1px solid #4b5563;border-radius:8px;padding:4px 10px;cursor:pointer";
      b.addEventListener("click", onClick);
      row.appendChild(b);
      return b;
    };
    copyBtn = mk("Copy JSON", () => lastJson && copy(lastJson));
    downloadBtn = mk("Download", () => lastJson && download(lastJson));
    mk("✕", () => panel.remove());
    panel.append(title, statusEl, row);
    document.body.appendChild(panel);
  }

  function status(text, color) {
    ensurePanel();
    statusEl.textContent = text;
    statusEl.style.color = color || "#e5e7eb";
    const ready = !!lastJson;
    copyBtn.disabled = downloadBtn.disabled = !ready;
    copyBtn.style.opacity = downloadBtn.style.opacity = ready ? "1" : ".5";
  }

  function copy(json) {
    const text = JSON.stringify(json);
    if (typeof GM_setClipboard === "function") GM_setClipboard(text, "text");
    else navigator.clipboard.writeText(text);
    status("Copied. In BF6 Stats press 📋 Paste & Import.", "#86efac");
  }

  function download(json) {
    const handle = json.data.platformInfo?.platformUserHandle || "tracker";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(json)], { type: "application/json" }));
    a.download = `tracker-${handle}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  let loadedId = null;

  async function run() {
    const ref = profileRef();
    if (!ref || ref.id === loadedId) return;
    loadedId = ref.id;
    lastJson = null;
    status(`Loading ${ref.id}…`);
    try {
      lastJson = await loadProfile(ref);
      const name = lastJson.data.platformInfo?.platformUserHandle || ref.id;
      status(`${name} ready. Copy it, then Paste & Import in BF6 Stats.`);
    } catch (err) {
      status(`Failed: ${err && err.message ? err.message : err}. Reload the page and try again.`, "#fca5a5");
      loadedId = null;
    }
  }

  run();
  // tracker.gg is a single-page app: follow profile changes without reloads
  let path = location.pathname;
  setInterval(() => {
    if (location.pathname !== path) {
      path = location.pathname;
      run();
    }
  }, 1000);
})();
