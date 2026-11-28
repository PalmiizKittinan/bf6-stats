// ==UserScript==
// @name         BF6 Stats — tracker.gg export
// @namespace    bf6-stats
// @version      1.2.0
// @description  On a tracker.gg Battlefield 6 profile, loads the profile JSON from your own browser session and sends it to BF6 Stats (Import by URL), or copies it for pasting.
// @match        https://tracker.gg/bf6/profile/*
// @grant        GM_setClipboard
// @grant        unsafeWindow
// @run-at       document-start
// ==/UserScript==

(function () {
  "use strict";

  const W = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
  const MESSAGE_TYPE = "bf6-tracker-import";
  const PLATFORMS = new Set(["ign", "origin", "ea", "steam", "xbl", "psn"]);

  // Read the hand-off before the site's router sees it:
  // #bf6import_<hex app origin>_<nonce>, added by BF6 Stats when it opens this tab
  const handoff = (() => {
    const m = location.hash.match(/^#bf6import_((?:[0-9a-f]{2})+)_([\w-]+)$/);
    if (!m) return null;
    const origin = m[1].replace(/../g, (h) => String.fromCharCode(parseInt(h, 16)));
    return /^https?:\/\/[^/]+$/.test(origin) ? { origin, nonce: m[2] } : null;
  })();
  // Remove it so tracker.gg routes the page as usual
  if (location.hash.startsWith("#bf6import")) {
    history.replaceState(history.state, "", location.pathname + location.search);
  }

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
    let res;
    try {
      res = await W.fetch(url, { credentials: "include", headers: { accept: "application/json" } });
    } catch {
      // Retry without cookies in case the API rejects credentialed CORS
      res = await W.fetch(url, { headers: { accept: "application/json" } });
    }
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
    if (panel || !document.body) return;
    panel = document.createElement("div");
    panel.style.cssText =
      "position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#111827;color:#e5e7eb;" +
      "border:1px solid #374151;border-radius:12px;padding:10px 12px;font:13px/1.4 system-ui,sans-serif;" +
      "box-shadow:0 8px 24px rgba(0,0,0,.4);max-width:320px";
    const title = document.createElement("div");
    title.textContent = "BF6 Stats export v1.2.0";
    title.style.cssText = "font-weight:700;margin-bottom:4px";
    // Diagnostics for Import by URL: was the tab opened by BF6 Stats, and is
    // the link back to it still there?
    const diag = document.createElement("div");
    diag.style.cssText = "font-size:11px;color:#9ca3af;margin-bottom:4px";
    diag.textContent =
      `hand-off: ${handoff ? handoff.origin : "none"} · opener: ${getOpener() ? "connected" : "missing"}`;
    title.after(diag);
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
    if (!statusEl) return;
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
    status("Copied. Paste it in BF6 Stats → 📥 tracker.gg → Paste JSON.", "#86efac");
  }

  function download(json) {
    const handle = json.data.platformInfo?.platformUserHandle || "tracker";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(json)], { type: "application/json" }));
    a.download = `tracker-${handle}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function getOpener() {
    try {
      return W.opener || window.opener || null;
    } catch {
      return null;
    }
  }

  function sendToApp(payload) {
    const opener = getOpener();
    if (!handoff || !opener) return false;
    try {
      opener.postMessage({ type: MESSAGE_TYPE, nonce: handoff.nonce, ...payload }, handoff.origin);
      return true;
    } catch (err) {
      console.warn("[BF6 Stats] postMessage failed", err);
      return false;
    }
  }

  let loadedId = null;

  async function run() {
    const ref = profileRef();
    if (!ref || ref.id === loadedId) return;
    loadedId = ref.id;
    lastJson = null;
    status(`Loading ${ref.id}…`);
    // Tell BF6 Stats the script is running (it gives up quickly without this)
    sendToApp({ status: "loading" });
    try {
      const json = await loadProfile(ref);
      lastJson = json;
      const name = json.data.platformInfo?.platformUserHandle || ref.id;
      if (sendToApp({ data: json })) {
        status(`Sent ${name} to BF6 Stats. Closing this tab…`, "#86efac");
        setTimeout(() => window.close(), 800);
      } else if (handoff) {
        // Opened by BF6 Stats but the link to it was cut (e.g. opener policy)
        copy(json);
      } else {
        status(`${name} ready. Copy or download for BF6 Stats.`);
      }
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      sendToApp({ error: msg });
      status(`Failed: ${msg}. Reload the page and try again.`, "#fca5a5");
      loadedId = null;
    }
  }

  function start() {
    run();
    // tracker.gg is a single-page app: follow profile changes without reloads
    let path = location.pathname;
    setInterval(() => {
      if (location.pathname !== path) {
        path = location.pathname;
        run();
      }
    }, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
