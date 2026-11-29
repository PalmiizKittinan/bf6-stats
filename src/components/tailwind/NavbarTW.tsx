"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import ThemeToggleTW from "./ThemeToggleTW";
import { useSearch } from "@/components/SearchProvider";
import { useCSSFramework } from "@/components/CSSFrameworkProvider";
import { usePlayerStore } from "@/store/usePlayerStore";
import { loadSavedNames, persistSavedNames, toggleAutoLoad, type SavedName } from "@/store/savedNames";
import { useAccountChoices, PLATFORM_LABELS, formatKills } from "@/components/useAccountChoices";

export default function NavbarTW() {
  const pathname = usePathname();
  const {
    searchInput,
    setSearchInput,
    platform,
    separation,
    setSeparation,
    handleSearch,
  } = useSearch();
  const { framework, setFramework } = useCSSFramework();
  const { wrapperRef: accountsRef, ...accounts } = useAccountChoices();
  const pinPlatform = usePlayerStore((st) => st.pinPlatform);

  const [savedNames, setSavedNames] = useState<SavedName[]>([]);
  const [showSavedMenu, setShowSavedMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSavedNames(loadSavedNames());
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowSavedMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const saveCurrentName = useCallback(() => {
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    const current: SavedName = { name: trimmed, platform };
    setSavedNames((prev) => {
      const exists = prev.some(
        (s) => s.name.toLowerCase() === current.name.toLowerCase() && s.platform === current.platform
      );
      if (exists) return prev;
      const updated = [...prev, current];
      persistSavedNames(updated);
      return updated;
    });
  }, [searchInput, platform]);

  const deleteSavedName = useCallback((index: number) => {
    setSavedNames((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      persistSavedNames(updated);
      return updated;
    });
  }, []);

  const toggleSavedAutoLoad = useCallback((index: number) => {
    setSavedNames((prev) => {
      const updated = toggleAutoLoad(prev, index);
      persistSavedNames(updated);
      return updated;
    });
  }, []);

  const selectSavedName = useCallback(
    (saved: SavedName) => {
      pinPlatform(saved.name, saved.platform);
      setShowSavedMenu(false);
    },
    [pinPlatform]
  );

  const isSaved = savedNames.some(
    (s) =>
      s.name.toLowerCase() === searchInput.trim().toLowerCase() &&
      s.platform === platform
  );

  const navLinks = [
    { href: "/profile", label: "Profile", icon: "👤", active: pathname === "/profile" || pathname === "/" },
    { href: "/stats", label: "Stats", icon: "📊", active: pathname === "/stats" },
    { href: "/multiple", label: "Multiple", icon: "📈", active: pathname === "/multiple" },
    { href: "/import-tracker", label: "Tracker", icon: "📥", active: pathname === "/import-tracker" },
  ];

  return (
    <nav className="tw-navbar-sticky w-full px-3 pt-3">
      <div className="tw-navbar-shell max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3 px-4 py-2.5">
        {/* Brand */}
        <span className="flex items-center gap-2.5 font-bold text-lg">
          <span className="tw-brand-mark">BF6</span>
          <span className="leading-tight">
            <span className="block tracking-tight" style={{ color: "var(--bf6-text-strong)" }}>Stats Dashboard</span>
            <span className="block tw-eyebrow" style={{ fontSize: "0.58rem" }}>Battlefield 6</span>
          </span>
        </span>

        {/* Nav Tabs */}
        <div className="tw-segmented">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`tw-segmented-btn ${link.active ? "tw-segmented-btn-active" : ""}`}
            >
              {link.icon} {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap ml-auto">
          {/* Search Form: platform | input | button in one pill */}
          <form className="flex items-center gap-2" onSubmit={(e) => {
            accounts.dismiss();
            handleSearch(e);
          }}>
            <div className="tw-search-group">
              <div className="relative flex-1" ref={accountsRef}>
                <input
                  id="player-search-input-tw"
                  type="text"
                  placeholder={pathname === "/multiple" ? "Players, comma separated..." : "Search player..."}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && accounts.dismiss()}
                  style={{ minWidth: "160px", width: "100%" }}
                />
                {(accounts.loading || accounts.choices) && (
                  <div
                    className="tw-fade-in tw-glass-card tw-glass-static tw-scrollbar-thin absolute left-0 mt-3 z-50 overflow-y-auto p-1.5"
                    // Inline position: .tw-glass-card sets position: relative, which beats the `absolute` utility
                    style={{ position: "absolute", top: "100%", minWidth: "280px", maxHeight: "300px", background: "var(--bf6-dark)" }}
                  >
                    {accounts.loading ? (
                      <span className="block px-3 py-2 text-sm" style={{ color: "var(--bf6-text-muted)" }}>
                        Finding accounts...
                      </span>
                    ) : (
                      <>
                        <div className="tw-eyebrow px-3 pt-2 pb-1">Found on several platforms, pick one</div>
                        {accounts.choices?.map((c) => (
                          <button
                            key={`${c.platform}-${c.personaId}`}
                            type="button"
                            className="flex w-full items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-colors text-left"
                            style={{ backgroundColor: "transparent" }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bf6-search-bg)")}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                            onClick={() => accounts.choose(c)}
                          >
                            <span>
                              <span className="font-semibold" style={{ color: "var(--bf6-text-strong)" }}>{c.name}</span>
                              <span className="tw-pill ml-2 py-0 text-[0.65rem]">
                                {PLATFORM_LABELS[c.platform] ?? c.platform.toUpperCase()}
                              </span>
                            </span>
                            <span className="ml-3 text-xs" style={{ color: "var(--bf6-text-muted)" }}>
                              {formatKills(c.kills)}
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
              <button
                id="search-button-tw"
                type="submit"
                className="tw-btn tw-btn-primary"
              >
                🔍 Search
              </button>
            </div>

            {/* Separate stats per season */}
            <label
              htmlFor="separation-checkbox-tw"
              className="flex items-center gap-1.5 text-sm cursor-pointer select-none"
              style={{ color: "var(--bf6-text)" }}
              title="If it also needs to return the stats seperated by gamemode and season"
            >
              <input
                id="separation-checkbox-tw"
                type="checkbox"
                checked={separation}
                onChange={(e) => setSeparation(e.target.checked)}
                style={{ accentColor: "var(--bf6-accent)" }}
              />
              &nbsp;By Season
            </label>

            {/* Save button */}
            <button
              id="save-name-button-tw"
              type="button"
              className="tw-btn tw-btn-icon"
              style={{
                borderColor: isSaved ? "var(--bf6-accent)" : "var(--bf6-success, #22c55e)",
                color: isSaved ? "var(--bf6-accent)" : "var(--bf6-success, #22c55e)",
              }}
              title={isSaved ? "Already saved" : "Save this player name"}
              onClick={saveCurrentName}
              disabled={isSaved || !searchInput.trim()}
            >
              {isSaved ? "⭐" : "💾"}
            </button>

            {/* Saved names dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                id="saved-names-toggle-tw"
                type="button"
                className="tw-btn"
                style={{ height: 34, padding: "0 12px" }}
                title="Saved player names"
                onClick={() => setShowSavedMenu((prev) => !prev)}
              >
                📋
                {savedNames.length > 0 && (
                  <span
                    className="min-w-[18px] h-[18px] px-1 inline-flex items-center justify-center rounded-full text-[0.65rem] font-bold text-white"
                    style={{ background: "var(--bf6-grad-fill)" }}
                  >
                    {savedNames.length}
                  </span>
                )}
              </button>

              {showSavedMenu && (
                <div
                  className="tw-fade-in tw-glass-card tw-glass-static tw-scrollbar-thin absolute right-0 mt-2 z-50 overflow-y-auto p-1.5"
                  style={{
                    position: "absolute",
                    top: "100%",
                    minWidth: "260px",
                    maxHeight: "300px",
                    background: "var(--bf6-dark)",
                  }}
                >
                  <div className="tw-eyebrow px-3 pt-2 pb-1">Saved players</div>
                  {savedNames.length === 0 ? (
                    <span className="block px-3 py-3 text-sm" style={{ color: "var(--bf6-text-muted)" }}>
                      No saved names yet
                    </span>
                  ) : (
                    savedNames.map((saved, index) => (
                      <div
                        key={`${saved.name}-${saved.platform}-${index}`}
                        className="flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-colors"
                        style={{ backgroundColor: "transparent" }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--bf6-search-bg)")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <span
                          onClick={() => selectSavedName(saved)}
                          className="flex-grow"
                        >
                          <span className="font-semibold" style={{ color: "var(--bf6-text-strong)" }}>{saved.name}</span>
                          <span className="tw-pill ml-2 py-0 text-[0.65rem]">
                            {saved.platform.toUpperCase()}
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          className="cursor-pointer"
                          title="Show this player's last fetched profile and stats when the site opens"
                          checked={!!saved.autoLoad}
                          onChange={() => toggleSavedAutoLoad(index)}
                          onClick={(e) => e.stopPropagation()}
                          // Inline margin: Bootstrap reboot's `input { margin: 0 }` beats the ml-/mr- utilities
                          style={{ accentColor: "var(--bf6-accent)", margin: "0 12px 0 8px" }}
                        />
                        <button
                          type="button"
                          className="tw-btn tw-btn-xs ml-2"
                          title="Delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSavedName(index);
                          }}
                        >
                          🗑️
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </form>

          {/* Divider */}
          <div className="tw-divider hidden lg:block mx-1" />

          {/* CSS Framework Toggle */}
          <div className="tw-segmented">
            <button
              type="button"
              onClick={() => setFramework("bootstrap")}
              className={`tw-segmented-btn ${framework === "bootstrap" ? "tw-segmented-btn-active" : ""}`}
            >
              BS
            </button>
            <button
              type="button"
              onClick={() => setFramework("tailwind")}
              className={`tw-segmented-btn ${framework === "tailwind" ? "tw-segmented-btn-active" : ""}`}
            >
              TW
            </button>
          </div>

          {/* Theme Toggle */}
          <ThemeToggleTW />
        </div>
      </div>
    </nav>
  );
}
