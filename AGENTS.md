# AGENTS.md — AI Coding Agent Guide for LightWalker Studio

This file gives AI coding agents (Codex, Claude Code, Gemini CLI, Cursor, Windsurf, Copilot, etc.) exact setup commands, architectural boundaries, and domain rules for safely editing, running, or extending **LightWalker Studio**.

---

## 1. Project Identity & Core Domain Concept

**LightWalker Studio** is a clinical simulator and slide-export tool for **Fotona** Er:YAG (2940 nm) and Nd:YAG (1064 nm) dental lasers.

It supports **four hardware models** across **two strictly separated GUI platforms** (`GuiPlatformId` in `src/types/laser.ts` and `GUI_PLATFORMS` in `src/data/laserModels.ts`):

1. **Android GUI (`guiPlatform: 'android'`)**
   - Shared UI (`src/components/AndroidGuiConsole.tsx` → `src/components/LightWalkerConsole.tsx`) across:
     - `skypulse` (**SkyPulse®**: 4.2 W / 40 Hz Er:YAG, 32 W / 100 Hz 1064 nm)
     - `lightwalker-ii` (**LightWalker II**: 20 W / 50 Hz Er:YAG, 15 W / 100 Hz Nd:YAG)
     - `lightwalker-max` (**LightWalker Max**: 20 W / 50 Hz Er:YAG, 30 W / 100 Hz Nd:YAG)
   - **Rule:** When asked to edit the **Android GUI**, update `src/components/LightWalkerConsole.tsx` (and shared Android overlays/assets) so all three Android models share the identical UI, icons, and interactions while preserving per-model hardware ceilings (`clampSettingsToModel` in `src/data/modelClamping.ts`) and per-model preset catalogs (`SKYPULSE_BUILT_IN_PROTOCOLS` vs `BUILT_IN_PROTOCOLS`).
2. **Windows Classic GUI (`guiPlatform: 'windows-classic'`)**
   - Dedicated `800×600` 4:3 UI (`src/classic/WindowsClassicConsole.tsx` → `src/classic/ClassicConsole.tsx`) for:
     - `lightwalker-ne` (**LightWalker NE / AT**: 20 W / 50 Hz Er:YAG, 15 W / 100 Hz Nd:YAG)
   - Preloaded with 242 presets parsed from `src/classic/data/lwfullR.txt` (`parseFotonaClassicTxt`).
   - **Rule:** When asked to edit **LightWalker NE** or the **Windows Classic GUI**, edit inside `src/classic/` without altering `LightWalkerConsole.tsx` unless explicitly asked to sync a shared companion feature.

---

## 2. Environment Setup on a New Machine

### Requirements
- Node.js `>= 20` and `npm` (or Bun; `bun.lock` exists in repo root, `package.json` scripts use standard Vite/TypeScript binaries)

### Commands
```bash
npm install          # Install dependencies
npm run dev          # Start Vite dev server on http://localhost:3000 (host 0.0.0.0)
npm run lint         # Run TypeScript compiler check: tsc --noEmit
npm run build        # Production build to dist/ (copies src/assets + builds Workbox PWA)
npm run preview      # Preview production dist/ locally
```

### Verification Requirement Before Finishing Any Edit
Always run **both** before reporting completion:
1. `npm run lint` (`tsc --noEmit`) — catches type errors across `src/` and `src/classic/`.
2. `npm run build` (`vite build`) — verifies bundling, `?raw` imports, Tailwind v4 CSS, and PWA generation.

### Notes on External Services (Firebase & Google Drive)
- All core simulation features work offline with `localStorage` and no API keys.
- `firebase-applet-config.json` configures Firebase Auth & Firestore:
  - **Google Drive Reference Library** (`src/services/driveAuth.ts`) uses `signInWithPopup` with scope `https://www.googleapis.com/auth/drive.readonly`. Access tokens are held **in memory only** (`cachedAccessToken`) — never persist OAuth tokens in `localStorage`/`sessionStorage`.
  - **Global System Photos** (`src/services/systemAssetsSync.ts`) reads `systemAssets/{modelId}` publicly (`allow get`) and restricts writes to verified admin accounts matching `firestore.rules` (`ADMIN_PUBLISHER_EMAIL` / `/admins/{uid}`).
- Never start a dev server (`npm run dev`) as a blocking background command inside automated tool loops that expect command termination.

---

## 3. Codebase & File Ownership Map

| Area | Primary Files | Notes |
| --- | --- | --- |
| App shell & firing loop | `src/App.tsx` | Holds active model, active Android settings/protocol, Web Audio pulse timer, right-hand studio/drive/admin tabs, quick PNG capture |
| Domain types | `src/types/laser.ts` | Central TypeScript contracts (`LaserModelProfile`, `LaserSettings`, `LaserProtocol`, `TeachingSlide`, etc.) |
| Model profiles & clamping | `src/data/laserModels.ts`, `src/data/modelClamping.ts` | Hardware limits, GUI platform grouping, `getDefaultProtocolsForModel()` |
| Android built-in catalogs & physics | `src/data/protocols.ts`, `src/data/skypulseProtocols.ts` | `HANDPIECES`, `BUILT_IN_PROTOCOLS`, `computeFluenceJcm2`, `computeIrradianceWcm2`, `syncSettingsPowerAndEnergy` |
| Android GUI console | `src/components/AndroidGuiConsole.tsx`, `src/components/LightWalkerConsole.tsx` | 16:10 (`1024×640`) interactive console, SVG circular gauges, R-SWEEPS modal, popovers |
| Android system shade & icons | `src/components/SystemSettingsOverlay.tsx`, `src/components/LightWalkerIcons.tsx`, `src/data/guiAssets.ts` | Pull-down Android settings shade, vector/raster icons, GUI override registry |
| Windows Classic GUI console | `src/classic/WindowsClassicConsole.tsx`, `src/classic/ClassicConsole.tsx`, `src/classic/useClassicConsole.ts` | 4:3 (`800×600`) shell, state machine (`splash`, `categories`, `subcategories`, `procedures`, `treatment`, `more`, `help`), `ClassicLiveSnapshot` sync |
| Windows Classic treatment UI | `src/classic/TreatmentScreen.tsx` | 3-col Top Bar, full-width pulse bar (`MAX \| SSP..VLP \| SWEEPS \| QSP`), 338px 30-LED Power dial, TeGI 5-dot arc, hold-to-mute Water/Air values, `Comfort \| READY/STANDBY \| More` bottom bar |
| Windows Classic screens & data | `src/classic/CategoryGridScreen.tsx`, `ProcedureListScreen.tsx`, `MoreMenuScreen.tsx`, `HelpLegendScreen.tsx`, `SplashScreen.tsx` | Classic navigation screens & settings/history/ranges |
| Windows Classic importer & ranges | `src/classic/classicImporter.ts`, `src/classic/classicRanges.ts`, `src/classic/data/*.txt` | Fotona `.txt` dump parser, CSV/JSON mapper, per-handpiece min/max/step rules |
| Live PNG screenshot capture | `src/utils/exportScreenshot.ts`, `src/components/TeachingStudioPanel.tsx` | `captureLiveConsoleCanvas()` uses `modern-screenshot` (`domToCanvas`) on `[data-console-capture-target="true"]`, skipping `[data-capture-ignore="true"]` |
| Teaching cursor overlay | `src/components/TouchscreenCursorOverlay.tsx` | Green instructional touch dot + ripples; tagged `data-capture-ignore="true"` so PNG captures stay clean |
| Tissue-effect & modals | `src/components/TeGIWidget.tsx`, `src/components/SystemPickerModal.tsx` | TeGI clinical balance curve & grouped System Launcher modal |
| Admin & Drive panels | `src/components/ProcedureAdminPanel.tsx`, `src/components/HandpieceAdminPanel.tsx`, `src/components/GuiAssetsPanel.tsx`, `src/components/DriveReferencePanel.tsx` | CRUD editors, `.txt`/CSV/JSON tools, Drive folder browser |
| PWA offline support | `src/hooks/useOfflinePwa.ts`, `src/components/OfflineControls.tsx`, `vite.config.ts` | Workbox service worker, precaching, install button |

---

## 4. Critical Engineering Guardrails & Conventions

1. **Tailwind CSS v4 Only**: Styling uses `@import "tailwindcss";` in `src/index.css` and Tailwind utility classes. Do not add CSS preprocessors or external component-library CSS frameworks unless refactoring intentionally.
2. **PNG Capture Targets (`modern-screenshot`)**:
   - Both consoles expose `data-console-capture-target="true"` on the wrapper containing their bezel + LCD viewport (excluding web-simulator-only toolbars/footswitch bars).
   - Non-hardware visual overlays (such as `TouchscreenCursorOverlay`) **must** carry `data-capture-ignore="true"` so exported teaching slides do not contain mouse ripples.
   - Because Tailwind v4 emits `oklch()` colors, keep `modern-screenshot` (`domToCanvas`) rather than `html2canvas` (which crashes on `oklch()`).
   - `ClassicConsole` emits `onSnapshotChange(ClassicLiveSnapshot)` so **Teaching Slide** metadata (`protocolName`, `categoryLabel`, `clinicalNotes`, `settings`) stays live when `lightwalker-ne` is active.
3. **Production Asset Copying (`vite.config.ts`)**:
   - Files referenced by root-relative `/src/assets/...` paths are copied into `dist/src/assets` during `vite build` via the custom `copy-unbundled-src-assets` plugin.
   - If adding new static images in `public/assets/aistudio/` that must work offline, also add them to `workbox.globPatterns` in `vite.config.ts`.
4. **Windows Classic 4:3 Stage Scaling**:
   - `ClassicConsole.tsx` scales an exact `800×600` stage inside `stageRef`. Keep `box-content` on `stageRef` (its `2px` border would otherwise eat `4px` from the `600px` viewport height and clip the bottom bar).
5. **Preserving `localStorage` Keys & Migrations**:
   - Per-model catalogs live under `lightwalker_protocols_catalog_<modelId>_v1`, handpieces under `lightwalker_handpieces_catalog_<modelId>_v1`, and Classic state under `classicConsole.*`. Do not silently wipe user-imported catalogs when adding defaults unless gated by a versioned sync flag.
6. **Clinical Safety & UI Hygiene**:
   - Keep numeric readouts tabular (`font-mono-tabular` where defined), clamp all parameter edits through `clampSettingsToModel` (Android) or `clampClassicTreatmentValues` (Classic), and avoid fake telemetry/debug logs in the UI.
   - Do not add unsolicited AI chatbots or LLM panels unless explicitly requested.

---

## 5. Common Task Playbooks

- **To change the Android GUI (layout, dials, popovers, tiles):** Edit `src/components/LightWalkerConsole.tsx` (and `src/utils/exportScreenshot.ts` fallback renderer if needed). Verify SkyPulse, LightWalker II, and LightWalker Max all keep their distinct `LaserModelProfile` ceilings.
- **To change the Windows Classic GUI (LightWalker NE):** Edit components inside `src/classic/` (`TreatmentScreen.tsx`, `MoreMenuScreen.tsx`, `useClassicConsole.ts`, etc.). If new parameters should appear in Teaching Slides, include them in `ClassicLiveSnapshot` inside `src/classic/ClassicConsole.tsx`.
- **To add a new Fotona laser model:** Add its ID to `LaserModelId` (`src/types/laser.ts`), profile to `LASER_MODEL_PROFILES` (`src/data/laserModels.ts`), default protocols in `getDefaultProtocolsForModel()`, and update `firestore.rules` + `firebase-blueprint.json` if it needs global system card photos.
- **To recreate this project in another framework or native stack:** Read [`REBUILD_SPEC.md`](./REBUILD_SPEC.md) for the complete stack-agnostic specification.
