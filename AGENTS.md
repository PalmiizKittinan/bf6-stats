<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

## Language / ภาษาที่ใช้สื่อสาร

- ตอบและสื่อสารกับผู้ใช้เป็น **ภาษาไทย** เสมอ
- คำศัพท์เฉพาะทาง (technical terms) เช่น component, state, props, hook, CSS variable, build, commit ให้ใช้ **ภาษาอังกฤษ** ตามเดิม ไม่ต้องแปล
- ชื่อไฟล์ โค้ด คำสั่ง และ commit message ใช้ภาษาอังกฤษ

---

# BF6 Stats Dashboard — Project Guide

> A web application for viewing **Battlefield 6** multiplayer statistics, built with **Next.js 16 (App Router)**, **TypeScript**, **Bootstrap 5.3**, **Tailwind CSS 4**, and **Zustand** for state management.

Data is powered by the [GameTools Network API](https://gametools.network).

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [File Descriptions](#file-descriptions)
4. [Routing](#routing)
5. [API Integration](#api-integration)
6. [Component Architecture](#component-architecture)
7. [State Management](#state-management)
8. [Theming System](#theming-system)
9. [Dual CSS Framework](#dual-css-framework)
10. [DataTable Component](#datatable-component)
11. [Development Commands](#development-commands)
12. [Docker](#docker)
13. [CI/CD & Semantic Release](#cicd--semantic-release)
14. [Environment & Config](#environment--config)
15. [Coding Conventions](#coding-conventions)
16. [Key Patterns](#key-patterns)

---

## Tech Stack

| Layer        | Technology                              |
| ------------ | --------------------------------------- |
| Framework    | Next.js 16 (App Router, Turbopack)      |
| Language     | TypeScript                              |
| UI Library   | Bootstrap 5.3 + Tailwind CSS 4          |
| Font         | Google Sans (Google Fonts)              |
| Styling      | CSS variables (dark/light themes) + Tailwind `@theme` tokens |
| State Mgmt   | Zustand 5.x                             |
| API          | GameTools Network REST API (external)   |
| Runtime      | Node.js 20+                             |
| Package Mgr  | npm                                     |
| CI/CD        | GitHub Actions + semantic-release       |
| Container    | Docker + Docker Compose                 |

---

## Project Structure

```text
bf6-stats/
├── AGENTS.md                       # Project guide for AI agents (this file)
├── CLAUDE.md                       # Claude-specific instructions
├── README.md                       # User-facing documentation with badges
├── next.config.ts                  # Next.js configuration (image domains, etc.)
├── tsconfig.json                   # TypeScript configuration
├── postcss.config.mjs              # PostCSS config (Tailwind CSS v4 plugin)
├── eslint.config.mjs               # ESLint configuration
├── package.json                    # Dependencies & scripts
├── Dockerfile                      # Docker build (node:20-alpine)
├── docker-compose.yaml             # Docker Compose for development
├── .dockerignore                   # Docker ignore rules
├── .releaserc.json                 # semantic-release config (branches: [master])
├── CHANGELOG.md                    # Auto-generated changelog
│
├── .github/
│   └── workflows/
│       ├── ci.yml                  # CI: build & lint on push/PR to master, then semantic-release on push to master
│       └── nextjs.yml              # Deploy: build & publish to GitHub Pages on push to release/*
│
├── public/                         # Static assets
├── userscripts/
│   └── bf6-tracker-export.user.js  # Optional Tampermonkey/Violentmonkey helper: Copy/Download the tracker.gg profile JSON on a profile page
│
└── src/
    ├── app/
    │   ├── globals.css             # Global styles: Bootstrap + Tailwind imports, CSS variables, theme overrides
    │   ├── layout.tsx              # Root layout: ThemeProvider, CSSFrameworkProvider, SearchProvider
    │   ├── page.tsx                # Entry page → redirects to /profile
    │   ├── profile/
    │   │   └── page.tsx            # /profile route: switches Bootstrap/Tailwind Profile
    │   ├── stats/
    │   │   └── page.tsx            # /stats route: switches Bootstrap/Tailwind Stats
    │   └── multiple/
    │       └── page.tsx            # /multiple route: compare several players (Bootstrap page + switches to TW)
    │
    ├── components/
    │   ├── Navbar.tsx              # Bootstrap navbar with BS/TW toggle
    │   ├── NavbarWrapper.tsx       # Switches between Bootstrap/Tailwind navbar
    │   ├── FooterWrapper.tsx       # Switches between Bootstrap/Tailwind footer
    │   ├── CSSFrameworkProvider.tsx # Context for Bootstrap/Tailwind selection (persisted to localStorage)
    │   ├── SearchProvider.tsx      # Thin React Context wrapper delegating to Zustand store
    │   ├── Profile.tsx             # Bootstrap Profile page (reads from Zustand store)
    │   ├── PlayerHeader.tsx        # Bootstrap player header (avatar, name, best class, time, XP)
    │   ├── StatCards.tsx            # Bootstrap stat cards grid
    │   ├── DamageBreakdown.tsx     # Damage & assists breakdown with progress bars
    │   ├── ClassesTable.tsx        # Class cards (Assault, Engineer, Support, Recon)
    │   ├── GameModesTable.tsx      # Game mode cards in a carousel (6 per page, sorted by Matches)
    │   ├── WeaponsTable.tsx        # Weapons DataTable with images
    │   ├── VehiclesTable.tsx       # Vehicles DataTable with images
    │   ├── MapsTable.tsx           # Maps DataTable with thumbnails
    │   ├── GadgetsTable.tsx        # Gadgets DataTable with images
    │   ├── DataTable.tsx           # Generic reusable DataTable (search, sort, pagination)
    │   ├── CompareTable.tsx        # Multi-player stat comparison table (best value, rank, delta vs reference)
    │   ├── PerSeasonCarousel.tsx   # Per-season stats carousel
    │   ├── perSeason.ts            # Data helpers for the per-season carousels
    │   ├── useSlideHeight.ts       # Hook: height of the active carousel slide (dynamic carousel height)
    │   ├── useAccountChoices.ts    # Hook: account picker choices (platform + kills) for the navbar
    │   ├── TrackerView.tsx         # /import-tracker: all imported tracker.gg data (reads only useTrackerStore)
    │   ├── TrackerImport.tsx       # /import-tracker page panel: pinned profile URLs, Import (opens the JSON tab) + 📋 Paste & Import, manual paste/upload (both frameworks)
    │   ├── ThemeProvider.tsx       # Context provider for theme (dark/light/system) using useSyncExternalStore
    │   ├── ThemeToggle.tsx         # Bootstrap theme toggle buttons
    │   ├── Dashboard.tsx           # Legacy single-page dashboard (unused by routing)
    │   ├── Footer.tsx              # Bootstrap footer
    │   └── tailwind/               # Tailwind CSS theme components
    │       ├── NavbarTW.tsx        # Tailwind navbar (CSS variables, teal accent)
    │       ├── ThemeToggleTW.tsx   # Tailwind theme toggle buttons
    │       ├── FooterTW.tsx        # Tailwind footer
    │       ├── PlayerHeaderTW.tsx  # Tailwind player header with glow effects
    │       ├── StatCardsTW.tsx     # Tailwind glass-morphism stat cards
    │       ├── TailwindShared.tsx  # Shared Tailwind UI primitives (SectionTitle, StatGrid, StatCard, MiniStat, Empty/Loading/Error states)
    │       ├── ProfileTW.tsx       # Full Tailwind Profile page
    │       ├── StatsPageTW.tsx     # Full Tailwind Stats page (reuses shared sub-components)
    │       ├── MultiplePageTW.tsx  # Full Tailwind Multiple (compare) page
    │       └── PerSeasonCarouselTW.tsx # Tailwind per-season carousel
    │
    ├── store/
    │   ├── usePlayerStore.ts       # Zustand store: search state, stats/profile/multiple data, fetching, timeout, stats cache, last-fetch snapshots
    │   ├── savedNames.ts           # Saved player names (localStorage) + auto-load flag, shared by both navbars and SearchProvider
    │   ├── useTrackerStore.ts      # Zustand store for /import-tracker: imported stats + extras, per-player localStorage cache (`bf6-tracker-cache:{name}`, no TTL)
    │   ├── trackerImport.ts        # trackerToStats(): tracker.gg profile JSON -> BF6Stats
    │   └── trackerUrls.ts          # tracker.gg page/API URL parsing, pinned URLs (localStorage), parseCopiedJson()
    │
    └── types/
        └── bf6.ts                  # TypeScript interfaces for all API response types
```

---

## File Descriptions

### App Layer (`src/app/`)

| File              | Role | Details |
| ----------------- | ---- | ------- |
| `layout.tsx`      | Root layout | Wraps `<html>` and `<body>`. Imports `globals.css`, Google Sans font. Wraps children with `ThemeProvider` → `CSSFrameworkProvider` → `SearchProvider` → `NavbarWrapper` + `<main>` + `FooterWrapper`. Sets initial `data-bs-theme="dark"` on `<html>`. |
| `page.tsx`        | Entry page | Server component that redirects `/` to `/profile`. |
| `profile/page.tsx`| Profile page | Client component. Reads framework from `useCSSFramework()`, renders Bootstrap `<Profile />` or Tailwind `<ProfileTW />`. |
| `stats/page.tsx`  | Stats page | Client component. Reads framework from `useCSSFramework()`, renders Bootstrap `StatsPageBootstrap` (a local function defined in this file, includes the season stats pagination logic) or Tailwind `<StatsPageTW />`. |
| `multiple/page.tsx` | Multiple page | Client component. Sets `multipleActive` in the store while mounted. Renders Bootstrap `MultiplePageBootstrap` (local function) or Tailwind `<MultiplePageTW />`. Shows `CompareTable` plus a "Details" picker that renders the full stats sections for one selected player. |
| `globals.css`     | Global styles | Imports Tailwind CSS + Bootstrap CSS. Defines CSS variables for dark/light themes. `[data-framework="tailwind"]` selector overrides variables for Tailwind theme (teal accent, navy background). Glass-morphism card classes. |

### Components (`src/components/`)

| Component         | Type          | Purpose |
| ----------------- | ------------- | ------- |
| `Navbar.tsx`      | Client Component | Bootstrap navbar. Contains: tabs, search form, saved names (localStorage), BS/TW toggle, ThemeToggle. |
| `NavbarWrapper.tsx` | Client Component | Switches between `Navbar.tsx` (Bootstrap) and `NavbarTW.tsx` (Tailwind) based on `useCSSFramework()`. |
| `FooterWrapper.tsx` | Client Component | Switches between `Footer.tsx` (Bootstrap) and `FooterTW.tsx` (Tailwind) based on `useCSSFramework()`. |
| `CSSFrameworkProvider.tsx` | Client Component (Context) | Manages Bootstrap/Tailwind selection. Persists to localStorage key `bf6-css-framework`. Sets `data-framework` attribute on `<html>` for CSS variable overrides. |
| `SearchProvider.tsx`| Client Component (Context) | Thin React Context wrapper that delegates all state to the Zustand store (`usePlayerStore`). |
| `Profile.tsx`     | Client Component | Bootstrap Profile page. Reads profile data from Zustand store. |
| `PlayerHeader.tsx`| Client Component | Bootstrap player header. Best class calculated from classes data (excluding "All"). |
| `StatCards.tsx`    | Client Component | Bootstrap stat cards grid. |
| `tailwind/NavbarTW.tsx` | Client Component | Tailwind navbar using CSS variables for theme-aware colors. All colors use `var(--bf6-*)` — no hardcoded hex. |
| `tailwind/TailwindShared.tsx` | Client Component | Shared UI primitives (`SectionTitle`, `StatGrid`, `StatCard`, `MiniStat`, `EmptyState`, `LoadingState`, `RefreshingBar`, `ErrorState`) reused by `ProfileTW`, `StatCardsTW`, and `StatsPageTW`. |
| `tailwind/ProfileTW.tsx` | Client Component | Full Tailwind Profile page using glass-morphism cards (`tw-glass-card`). |
| `tailwind/StatsPageTW.tsx` | Client Component | Tailwind Stats page. Reuses Bootstrap sub-components (DamageBreakdown, ClassesTable, etc.) since they use shared CSS classes. |
| `CompareTable.tsx` | Client Component | Comparison table for 2+ players (renders nothing for fewer). Rows grouped as Combat / Damage & Score / Matches / Support. Per row: 🏆 on the best value (Deaths and Losses are lower-is-better), `#n` rank when 3+ players, ▲/▼ delta vs a reference player (click a header to change it, default first). Header shows how many rows each player leads. Uses shared markup (`stats-card`, `table table-dark`) so it works in both frameworks. |
| `tailwind/MultiplePageTW.tsx` | Client Component | Tailwind Multiple page. Same data/behavior as the Bootstrap version, TW primitives for states. |

### Store (`src/store/`)

| File              | Contents |
| ----------------- | -------- |
| `usePlayerStore.ts` | Zustand store managing all app state: search (`searchInput`, `playerName`, `platform`), stats data (`stats`, `statsLoading`, `statsError`), profile data (`profile`, `profileLoading`, `profileError`), multiple data (`multiple`, `multipleMissing`, `multipleLoading`, `multipleError`, `multipleActive`). Handles fetching with AbortController, 10-second timeout, a 7-day localStorage stats cache, last-fetch snapshots (`profileWarning` / `statsWarning` when a fetch fails and the snapshot is shown), and shared state across pages. Exports `parseNames()`, `formatSyncedAt()`, `readSnapshot()`. |
| `savedNames.ts` | `SavedName` (`name`, `platform`, `autoLoad`), `loadSavedNames()`, `persistSavedNames()`, `toggleAutoLoad()` (only one name can auto-load). |

### Types (`src/types/`)

| File    | Contents |
| ------- | -------- |
| `bf6.ts` | All TypeScript interfaces: `BF6Stats`, `Season`, `GameMode`, `WeaponDetail`, `VehicleDetail`, `WeaponGroup`, `VehicleGroup`, `ClassDetail`, `MapDetail`, `GameModeDetail`, `GameModeGroup`, `GadgetDetail`, `GadgetGroup`, `MeleeDetail`, `MeleeGroup`, `VehicleArchetype`, `ProfileStat`, `PlayerCard`, `CompetitiveRank`, `BF6Profile` |

---

## Routing

| Route       | Page Component | Description |
| ----------- | -------------- | ----------- |
| `/`         | `page.tsx`     | Redirects to `/profile` |
| `/profile`  | `profile/page.tsx` | Player profile page (default landing) |
| `/stats`    | `stats/page.tsx`   | Full stats dashboard |
| `/multiple` | `multiple/page.tsx` | Compare several players stat by stat |
| `/import-tracker` | `import-tracker/page.tsx` | own page for tracker.gg data: import panel (`TrackerImport`) + everything imported (`TrackerView`, two sub tabs: **Normal** = header with rank, stat cards, damage, classes, modes, weapons, vehicles, gadgets, maps; **Tracker.gg** = every overview stat as emoji stat cards grouped by category). Independent of `/profile` and `/stats` |
| `/_not-found` | (auto)       | 404 page |

Navigation between pages is handled by `next/link` in the `Navbar` component. Tab state is URL-based (not in React state).

---

## API Integration

### Stats Endpoint

```text
GET https://api.gametools.network/bf6/stats/?categories=multiplayer&raw=false&format_values=true&seperation=false&name={playerName}&platform={platform}&skip_battlelog=true&lang=en-us
```

### Profile Endpoint

```text
GET https://api.gametools.network/bf6/profile/?name={playerName}&platform={platform}&skip_battlelog=true&lang=en-us
```

### Multiple Players (client-side, no API routes)

```text
GET https://api.gametools.network/bf6/player/?name={name}&limit=10     -> ids (personaId, nucleusId)
GET https://api.gametools.network/bf6/stats/?...&playerid={personaId}&nucleus_id={nucleusId}&platform={platform}
```

- The release branches deploy to GitHub Pages with `output: "export"` (injected by `actions/configure-pages` in `.github/workflows/nextjs.yml`). **Route Handlers (`src/app/api/*`) break that build** — never add them; call GameTools directly from the browser.
- `POST /bf6/multiple/` returns the same data but is **not CORS enabled** (preflight answers `allow-methods: GET`), so it cannot be called from the browser. `GET /bf6/stats/` with `playerid` + `nucleus_id` returns identical data, so `/multiple` fires one stats request per player in parallel.
- There is **no platform selector** and no autocomplete. On Search, `findAccounts()` calls `GET /bf6/player/?name=` (exact name only, one call covers all platforms) and loads stats by id for each hit. If the search finds nothing it tries `/bf6/stats/?name=` on `ea`, `steam`, `xbox`, `psn`. One account -> load it; several -> the navbar shows a picker (`useAccountChoices`: platform + kills); none -> "Player not found".
- The chosen account is pinned per name (`pins`); `fetchStats` / `fetchProfile` then use `playerid` + `nucleus_id` (name lookup misses some accounts, e.g. Xbox). Saved names pin their platform only.
- `/multiple` does not ask: per name it uses the pinned account, else the one with the most kills.
- `/bf6/player/` is silently rate limited: ~10 calls within a few seconds -> `200 {"results":[]}` for ~30 s, indistinguishable from "no match". Do not call it per keystroke. Responses are Cloudflare-cached for 10 min.
- With `playerid` + `nucleus_id` the `platform` param has no effect. Search returns `platform` values like `ea`, `steam`, `xboxone` (mapped to `ea` / `steam` / `xbox` / `psn` by `toStatsPlatform`).
- `userName` / `avatar` can be `null` in the stats response — the store fills `userName` from the search hit.

### tracker.gg Import

Some accounts are missing from GameTools (name search and `/stats?name=` both miss). `/stats` can import a tracker.gg profile instead.

- `api.tracker.gg` blocks non-browser clients and has no CORS for this site — **never call it from the app or try to get around the block**. Data only comes from JSON the user copies in their own browser.
- Flow (on the `/import-tracker` tab): the user enters a profile URL (tracker.gg page or `api.tracker.gg` link, normalized by `normalizeTrackerUrl()`). **Import** opens `trackerApiUrl()` (`https://api.tracker.gg/api/v2/bf6/standard/profile/{ign|origin|…}/{id}`) in a new tab; the user copies the page (Ctrl+A, Ctrl+C) and presses **📋 Paste & Import**, which reads `navigator.clipboard.readText()`. If clipboard access is refused, a paste box / `.json` upload is shown. `parseCopiedJson()` ignores text around the JSON (Chrome's "Pretty-print" label).
- A tab hand-off with the userscript (`window.opener.postMessage`) was tried and dropped: on tracker.gg the userscript often does not run, and a hash in the URL broke the page's router. The userscript in `userscripts/` is now only an optional Copy/Download helper.
- `useTrackerStore.importJson()` maps the JSON with `trackerToStats()` (+ `trackerToExtras()`: every overview stat grouped by category), shows it on `/import-tracker` and caches it per player. tracker.gg data **never** goes into `usePlayerStore`, `/profile` or `/stats`. Fields tracker.gg lacks (XP, human %, spot assists, seasons, …) are 0 / empty.
- Pinned URLs: localStorage `bf6-tracker-urls` (`{ url, name?, importedAt? }`).

### Query Parameters

| Parameter         | Value              | Description |
| ----------------- | ------------------ | ----------- |
| `name`            | `{playerName}`     | Player username to search |
| `platform`        | `ea` / `pc` / `xbox` / `psn` | Platform selector |
| `skip_battlelog`  | `true`             | Skip Battlelog lookup |
| `lang`            | `en-us`            | Language |

### Fetching Pattern

Data is fetched client-side from the Zustand store (`usePlayerStore`). The store uses `AbortController` with a **10-second timeout**. Fetching is triggered only when the user clicks the Search button — not on page load or page navigation.

```typescript
// In usePlayerStore.ts
const timeoutId = setTimeout(() => controller.abort(), 10_000);
const res = await fetch(url, { signal: controller.signal });
```

Data persists in the Zustand store across page navigation (`/profile` ↔ `/stats` ↔ `/multiple`). It is only cleared on browser refresh or when the user clicks "Clear Search".

---

## Component Architecture

```text
layout.tsx
  ├── ThemeProvider
  │   └── CSSFrameworkProvider
  │       └── SearchProvider (delegates to Zustand store)
  │           ├── NavbarWrapper
  │           │   ├── Bootstrap: Navbar.tsx (with BS/TW toggle + ThemeToggle)
  │           │   └── Tailwind: NavbarTW.tsx (with BS/TW toggle + ThemeToggleTW)
  │           ├── <main>
  │           │   └── {children} (page.tsx)
  │           │       ├── /profile → switches Profile.tsx / ProfileTW.tsx
  │           │       ├── /multiple → switches MultiplePageBootstrap / MultiplePageTW.tsx
  │           │       │   ├── CompareTable (shared)
  │           │       │   └── player details: same sections as /stats for the selected player
  │           │       └── /stats → switches StatsPageBootstrap / StatsPageTW.tsx
  │           │           ├── PlayerHeader / PlayerHeaderTW
  │           │           ├── StatCards / StatCardsTW
  │           │           ├── DamageBreakdown (shared)
  │           │           ├── ClassesTable (shared)
  │           │           ├── GameModesTable (shared)
  │           │           ├── WeaponsTable → DataTable (shared)
  │           │           ├── VehiclesTable → DataTable (shared)
  │           │           ├── MapsTable → DataTable (shared)
  │           │           └── GadgetsTable → DataTable (shared)
  │           └── FooterWrapper
  │               ├── Bootstrap: Footer.tsx
  │               └── Tailwind: FooterTW.tsx
```

**Data flow**: The Zustand store (`usePlayerStore`) holds all shared state — search input, player name, platform, stats data, and profile data. When the user clicks Search, `loadAll()` runs: on `/profile` and `/stats` it calls `fetchProfile()` then `fetchStats()` (cache reused if play time is unchanged); on `/multiple` (`multipleActive` is true) it calls `fetchMultiple()` instead. Pages read directly from the store — no prop drilling or page-local fetching.

---

## State Management

State is managed with **Zustand** (`src/store/usePlayerStore.ts`):

| State              | Description |
| ------------------ | ----------- |
| `searchInput`      | Current text in the search input |
| `playerName`       | Active searched player name (set on Search click) |
| `platform`         | Selected platform (ea/pc/xbox/psn) |
| `stats` / `statsLoading` / `statsError` | Stats API data and fetch status |
| `profile` / `profileLoading` / `profileError` | Profile API data and fetch status |
| `multiple` / `multipleMissing` / `multipleLoading` / `multipleError` / `multipleSyncedAt` | `BF6Stats[]` for the compared players (request order), names that could not be resolved, fetch status |
| `multipleActive` | True while `/multiple` is mounted; makes Search call `fetchMultiple()` |

Additional state:
- **React Context** (`ThemeProvider`) for global theme state using `useSyncExternalStore`
- **React Context** (`CSSFrameworkProvider`) for Bootstrap/Tailwind selection, persisted to localStorage
- **React Context** (`SearchProvider`) — thin wrapper delegating to Zustand store
- **`localStorage`** for theme persistence (`bf6-theme`), CSS framework persistence (`bf6-css-framework`), saved player names (`bf6-saved-names`), the stats cache (`bf6-stats-cache:{platform}:{name}:{separation}`, 7-day TTL), last-fetch snapshots (`bf6-last-fetch:{name}` + index `bf6-last-fetch-index`, no TTL, newest 10 kept plus every saved name), pinned tracker.gg URLs (`bf6-tracker-urls`), and tracker.gg import cache (`bf6-tracker-cache:{name}`)

Key behaviors:
- **Search-on-click**: Data is only fetched when user clicks Search or selects a saved name — no auto-fetch on page load
- **Cross-page persistence**: Data persists in Zustand when navigating between `/profile`, `/stats` and `/multiple`
- **Multiple names**: On `/multiple` the search box takes comma-separated names (unique, max 10). Each is resolved in parallel, then loaded with its own stats request. Unresolved names show a "Not found" notice; the rest still load
- **Multiple page no auto-fetch**: opening `/multiple` with an existing name shows a "Load Stats" button instead of fetching
- **10-second timeout**: API requests are aborted with a timeout error message if no response within 10 seconds
- **Last-fetch fallback**: every successful profile/stats fetch is saved as a snapshot for that name. If a later fetch fails (error, timeout) and a snapshot exists, the snapshot stays on screen with a warning banner instead of the error state. Stats fall back only when `separation` matches
- **Auto-load saved name**: each saved name has a checkbox (one at a time). On site open, `SearchProvider` shows that name's snapshot with no API call; Refresh/Search fetches again
- **Refresh**: Each page has its own refresh button to re-fetch its specific data

---

## Theming System

### Architecture

1. `ThemeProvider.tsx` — Context provider wrapping the entire app
2. `ThemeToggle.tsx` / `ThemeToggleTW.tsx` — UI buttons to switch modes (in Navbar)
3. `globals.css` — CSS variables for both themes + Tailwind overrides

### Theme Modes

| Mode     | Behavior |
| -------- | -------- |
| `dark`   | Forces dark theme via `data-bs-theme="dark"` |
| `light`  | Forces light theme via `data-bs-theme="light"` |
| `system` | Uses `useSyncExternalStore` to listen to OS `prefers-color-scheme` |

### Persistence

Theme mode is saved to `localStorage` key `bf6-theme` and restored after hydration via `useEffect`.

### CSS Variables

All colors use CSS custom properties defined under `[data-bs-theme="dark"]` and `[data-bs-theme="light"]` selectors in `globals.css`. Key variables: `--bf6-bg`, `--bf6-text`, `--bf6-text-strong`, `--bf6-text-muted`, `--bf6-accent`, `--bf6-border`, `--bf6-card-gradient`, `--bf6-header-bg`, `--bf6-search-bg`, `--bf6-bar-bg`.

---

## Dual CSS Framework

The app supports both **Bootstrap** and **Tailwind CSS** simultaneously. Users can switch via **BS/TW** toggle buttons in the navbar.

### How it Works

1. **`CSSFrameworkProvider.tsx`** — React Context storing `"bootstrap"` or `"tailwind"`. Persisted to `localStorage` key `bf6-css-framework`. Sets `data-framework` attribute on `<html>`.

2. **`globals.css`** — Contains `[data-framework="tailwind"]` selector that overrides CSS variables for Tailwind theme:
   - **Dark** (`[data-framework="tailwind"][data-bs-theme="dark"]`): near-black background (#0a0a1a), light-blue accent (#6dafdb), gradient #45a1e9 → #204a96
   - **Light** (`[data-framework="tailwind"][data-bs-theme="light"]`): soft blue background (#eef1f9), navy accent (#204a96)
   - The dark selector must include `[data-bs-theme="dark"]` (specificity 0,2,0) — otherwise the Bootstrap `:root, [data-bs-theme="dark"]` block later in the file overrides it

3. **Wrapper components** (`NavbarWrapper`, `FooterWrapper`) — Conditionally render Bootstrap or Tailwind components.

4. **Page components** (`profile/page.tsx`, `stats/page.tsx`) — Use `useCSSFramework()` to render Bootstrap or Tailwind versions.

### Bootstrap Theme
- Red accent (#e94560), blue-gray gradient background
- Bootstrap classes: `container`, `row`, `col-*`, `d-flex`, `btn`, etc.
- Custom CSS classes: `stats-card`, `stat-value`, `stat-highlight`

### Tailwind Theme
- Look: "floating glass dashboard" — deliberately different from the Bootstrap version
- Page background: grid pattern + ambient radial glow (`[data-framework="tailwind"] body`)
- Floating, rounded navbar/footer (`tw-navbar-shell`), segmented tabs, combined search pill (`tw-search-group`)
- Glass cards (`tw-glass-card`, radius 20px) + left-aligned stat tiles (`tw-stat-tile`, `tw-stat-tile-highlight`, `tw-stat-label`, `tw-stat-value`)
- Section headers: icon badge + title + trailing rule (`tw-section-head`) instead of Bootstrap's uppercase underline
- Extra primitives: `tw-mini-stat`, `tw-avatar-ring`, `tw-gauge`, `tw-spinner`, `tw-eyebrow`, `tw-rise`
- Theme tokens specific to TW: `--bf6-accent-3`, `--bf6-accent-rgb`, `--bf6-grad-text`, `--bf6-grad-fill`, `--bf6-grid-line`, `--bf6-glow-1/2`, `--bf6-inset-highlight`
- Shared Bootstrap-markup components (DataTable, ClassesTable, …) are restyled in TW mode by `html[data-framework="tailwind"] …` overrides at the end of `globals.css`
- Uses CSS variables via inline styles for theme-aware colors

### Shared Components
Some components (DamageBreakdown, ClassesTable, GameModesTable, WeaponsTable, VehiclesTable, MapsTable, GadgetsTable, DataTable) use shared custom CSS classes that work in both frameworks. Tailwind pages reuse these Bootstrap sub-components.

---

## DataTable Component

### Usage Pattern

```tsx
import DataTable from "./DataTable";

<DataTable
  columns={columns}           // Column definitions with key, label, sortable, align, render
  data={items}                // Array of items extending { id: string }
  pageSize={10}               // Items per page
  searchable                  // Enable search input
  searchKeys={["name", "type"]} // Fields to search on
  searchPlaceholder="Search..."
  title="Section Title"
  icon="🔫"
  defaultSortKey="kills"      // Initial sort column
  defaultSortDir="desc"       // Initial sort direction
/>
```

### Features

- **Sorting**: Click column headers to toggle asc/desc. Supports numeric and string comparison.
- **Search**: Filters rows by matching `searchKeys` against input text.
- **Pagination**: Page navigation with first/prev/page numbers/next/last buttons. Shows max 5 page buttons.
- **Custom renderers**: Each column can have a `render` function for custom cell content (images, badges, formatted numbers).

---

## Development Commands

```bash
npm install          # Install dependencies
npm run dev          # Start dev server (Turbopack) on http://localhost:3000
npm run build        # Production build
npm start            # Start production server
npm run lint         # Run ESLint
```

---

## Docker

### Dockerfile

Multi-stage build using `node:20-alpine` (Next.js 16 requires Node.js >= 20.9.0).

```bash
# Development
docker compose up --build
# Access at http://localhost:3022
```

### docker-compose.yaml

- Mounts `src/` and `public/` for live code editing (hot reload)
- Maps port `3022:3000` (host:container)
- Sets `NODE_ENV=development` and `NEXT_TELEMETRY_DISABLED=1`

---

## CI/CD & Semantic Release

### GitHub Actions

- **`ci.yml`**: Build & lint on push/PR to `master`; on push to `master` (not `[skip ci]`) also runs `npx semantic-release`
- **`nextjs.yml`**: Builds and deploys to GitHub Pages on push to `release/*`

### Semantic Release (`.releaserc.json`)

- Branches: `master`
- Commit conventions: Angular preset
  - `feat:` → minor release
  - `fix:`, `perf:`, `refactor:` → patch release
  - `docs:`, `chore:`, `ci:`, `test:`, `style:`, `build:` → no release
- Plugins: commit-analyzer, release-notes-generator, changelog, npm (no publish), git (commits package.json + CHANGELOG.md), github (creates GitHub Release)

### Release Flow

```text
develop → master (--no-ff) → [semantic-release] → release/* (--no-ff)
                                  ↓
                        master → develop (--ff-only)
```

`develop` → `master` (CI + semantic-release) → `release/v<major>.x` (GitHub Pages deploy via `nextjs.yml`), then `master` is merged back into `develop`.

When the user asks to "release" / "ทำ release flow", run these steps in order (pushing is authorized by that request):

1. **develop**: commit with Conventional Commits (`fix:` / `feat:` …), then `git push origin develop`.
2. **master**: `git checkout master && git pull --ff-only origin master`, then `git merge --no-ff develop -m "Merge branch 'develop'"` and `git push origin master`.
3. **Wait for semantic-release**: CI (`ci.yml`) builds, then semantic-release pushes a `chore(release): X.Y.Z [skip ci]` commit (bumps `package.json` + `CHANGELOG.md`) to `master`. Poll `git fetch origin master` until `origin/master` moves past the merge commit, then `git pull --ff-only origin master`.
4. **release/v<major>.x**: `git checkout release/v1.x && git pull --ff-only origin release/v1.x`, then `git merge --no-ff master -m "Merge branch 'master' into release/v1.x"` and `git push origin release/v1.x`. This push triggers the GitHub Pages deploy. Use the branch matching the current major version (`v1.x` while `package.json` is 1.x.x; create `release/v2.x` when a major bump ships).
5. **Sync back**: `git checkout develop && git merge --ff-only master` so `develop` carries the release commit (version + changelog). Do not push unless needed — pushing `develop` is safe and keeps it level with `master`.

Why these merge strategies:
- `release/*` → `--no-ff`: it already carries merge commits that `master` lacks, so it is not an ancestor of `master` and `--ff-only` is rejected. `--no-ff` always works and each deploy leaves one merge commit. `release/*` is only a deploy trigger — never commit on it.
- `master` → `develop` → `--ff-only`: `develop` only falls behind `master` (the release commit), so it can always fast-forward. If it fails, `develop` has diverged — stop and report.

Notes:
- Only `docs/chore/ci/test/style/build` commits produce no release — step 3 would never see a new commit, so skip the wait and steps 4–5 unless the user still wants to deploy.
- Never force-push `master` or `release/*`. Never skip hooks.

---

## Environment & Config

### `next.config.ts`

```typescript
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "eaassets-a.akamaihd.net" },
    ],
  },
};
```

No environment variables are needed — the API is public and requires no authentication.

### `postcss.config.mjs`

Configured with `@tailwindcss/postcss` plugin for Tailwind CSS v4.

### ESLint Config

- Extends `next/core-web-vitals` and `next/typescript`
- Disabled rules: `react-hooks/set-state-in-effect` (needed for data fetching pattern), `@next/next/no-img-element` (external API images)

---

## Coding Conventions

1. **All components are Client Components** (`"use client"`) since they use hooks, state, or event handlers.
2. **TypeScript strict mode** — all props and data are fully typed.
3. **Bootstrap components** use Bootstrap classes (`container`, `row`, `col-*`, `g-3`, `d-flex`, etc.)
4. **Tailwind components** use Tailwind utility classes + CSS variables via inline styles for theme-aware colors
5. **Custom CSS classes** shared between frameworks (`stats-card`, `stat-value`, `stat-label`, `stat-highlight`, `section-title`, `weapon-bar`, `season-badge`, `header-section`)
6. **Tailwind-specific classes** (`tw-glass-card`, `tw-accent-glow`, `tw-bar-fill`)
7. **Emoji icons** used for visual indicators (💀, 🎯, 📊, 🏆, etc.)
8. **Conditional rendering** — sections only render when their data exists
9. **Images** use `onError` fallback handlers to hide broken images gracefully
10. **Number formatting** — `toLocaleString()` for large numbers, `toFixed()` for decimals
11. **Font** — Google Sans as primary font family
12. **Footer** — Version from `package.json` displayed as a badge

---

## Key Patterns

### Adding a New Page

1. Create `src/app/<route>/page.tsx` as a client component
2. Read data from `usePlayerStore()` (Zustand) for playerName/platform/stats/profile
3. Use `useCSSFramework()` to conditionally render Bootstrap or Tailwind version
4. Add navigation link in `Navbar.tsx` and `NavbarTW.tsx` using `next/link`

### Adding a New Stats Section

1. Define the TypeScript interface in `src/types/bf6.ts`
2. Create Bootstrap component in `src/components/`
3. Create Tailwind component in `src/components/tailwind/`
4. Import and add to both page versions with conditional rendering
5. For table-heavy data, wrap `<DataTable>` with column definitions

### Adding a Tailwind Component

1. Create file in `src/components/tailwind/`
2. Use CSS variables via inline styles: `style={{ color: "var(--bf6-accent)" }}`
3. Use Tailwind utility classes for layout: `flex`, `rounded-md`, `border`
4. Use `tw-glass-card` class for card elements (glass-morphism)
5. Use `tw-accent-glow` class for highlighted text (glow effect)
6. Register in the appropriate wrapper/page component

### Modifying Theme Colors

- **Bootstrap**: Edit CSS variables in `src/app/globals.css` under `[data-bs-theme="dark"]` or `[data-bs-theme="light"]`
- **Tailwind**: Edit under `[data-framework="tailwind"]` or `[data-framework="tailwind"][data-bs-theme="light"]`

---

## Dependencies

| Package    | Version | Purpose |
| ---------- | ------- | ------- |
| `next`     | 16.2.x  | React framework with App Router |
| `react`    | 19.x    | UI library |
| `react-dom`| 19.x    | React DOM rendering |
| `bootstrap`| 5.3.3   | CSS framework (Bootstrap theme) |
| `tailwindcss` | 4.x  | CSS framework (Tailwind theme) |
| `@tailwindcss/postcss` | 4.x | PostCSS plugin for Tailwind v4 |
| `zustand`  | 5.x     | State management |

All dev dependencies are standard Next.js defaults (TypeScript, ESLint, semantic-release).
