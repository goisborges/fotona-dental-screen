# LightWalker Studio — Dual-GUI Dental Laser Simulator & Teaching Deck

Interactive training, clinical protocol, and teaching-slide simulator for **Fotona** dual-wavelength dental laser systems (**2940 nm Er:YAG** + **1064 nm Nd:YAG**). It pairs photorealistic console UIs across two distinct GUI platforms with live **TeGI** tissue-effect visualization, interactive procedure/handpiece administration, Google Drive reference comparison, and one-click PNG teaching-slide export.

---

## Supported Hardware & GUI Platforms

The simulator models four Fotona laser hardware profiles organized under **two isolated GUI platforms** (`GuiPlatformId` in `src/types/laser.ts`):

| Model | GUI Platform | Screen Aspect | Max Output | Notes |
| --- | --- | --- | --- | --- |
| **SkyPulse®** | **Android GUI** | 16:10 (`1024×640`) | 4.2 W Er:YAG (40 Hz) · 32 W 1064 nm (100 Hz) | Compact portable unit with dedicated SkyPulse presets & diode module |
| **LightWalker II** | **Android GUI** | 16:10 (`1024×640`) | 20 W Er:YAG (50 Hz) · 15 W Nd:YAG (100 Hz) | Full clinical OPTOflex® dual-wavelength suite |
| **LightWalker Max** | **Android GUI** | 16:10 (`1024×640`) | 20 W Er:YAG (50 Hz) · 30 W Nd:YAG (100 Hz) | Expanded multi-specialty dental & facial aesthetic suite (Fotona4D®, NightLase®) |
| **LightWalker NE / AT** | **Windows Classic GUI** | 4:3 (`800×600`) | 20 W Er:YAG (50 Hz) · 15 W Nd:YAG (100 Hz) | Classic 4:3 interface preloaded with 242 `lwfullR.txt` presets across 11 groups & R-SWEEPS teeth |

> **Design separation:** All three **Android GUI** models share the exact same layout, SVG gauges, icons, and overlays while enforcing each model's hardware power/frequency/energy limits. **Windows Classic GUI** lives in an isolated module (`src/classic/`). See [`ARCHITECTURE.md`](./ARCHITECTURE.md).

---

## Key Features

- **Dual Interactive Consoles**
  - **Android GUI (`src/components/LightWalkerConsole.tsx`)**: Touch-drag & long-press circular gauges (`Energy / Power / Fluence`, `Hz / Timer`, `Air / Water`), pulse mode & handpiece tile popovers, **R-SWEEPS** Tooth/Fiber/Depth wizard, pull-down **System Settings** shade, **STANDBY / READY** arming, and live **Hold Pedal** pulse simulation with Web Audio acoustic synthesis.
  - **Windows Classic GUI (`src/classic/`)**: Authentic 4:3 boot splash, `3×3` / `2×2` category grid, sub-category & numbered procedure lists, treatment screen (`Er / Nd`, `MAX | SSP..VLP | SWEEPS | QSP`, 30-LED Power dial, **TeGI** 5-dot balance, click-and-hold **Water/Air** mute toggles, **Comfort / READY / STANDBY / More** bottom bar), and `.txt` / `.csv` / `.json` catalog + min/max range importer.
- **TeGI Widget (`src/components/TeGIWidget.tsx`)**: Live Thermal vs. Ablative tissue interaction curve reflecting pulse mode and energy density.
- **Teaching Screenshot Studio (`src/components/TeachingStudioPanel.tsx`)**: Captures the exact currently visible console screen (either Android GUI or Windows Classic GUI, including open menus and popovers) via `modern-screenshot` (`src/utils/exportScreenshot.ts`) and exports **Teaching Slide**, **Console Only**, or **Drive Split** 1600 px PNGs and multi-slide decks.
- **Procedure, Handpiece & GUI Asset Admins**: Edit clinical protocols, add/map handpieces (`mJ`, `J/cm²`, `W`, `mW`, `W/cm²`), customize GUI icons/logos/category art, and import/export JSON or Fotona `.txt` / `.csv` files.
- **Google Drive Reference Library & Global System Photos**: Sign in with Google to browse reference screenshot folders side-by-side (`src/services/driveAuth.ts`), and sync global System Launcher device photos via Firebase Firestore (`src/services/systemAssetsSync.ts`).
- **Offline PWA Support (`src/hooks/useOfflinePwa.ts`)**: Installable Progressive Web App with Workbox asset & font precaching.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling & Animation:** Tailwind CSS v4 (`@tailwindcss/vite`), Motion (`motion/react`), Lucide React
- **Screenshot Capture:** `modern-screenshot` (`domToCanvas`) + HTML5 2D Canvas compositor
- **Cloud / Auth (Optional):** Firebase Auth (Google Sign-In + Drive `drive.readonly` scope) & Cloud Firestore
- **Offline / PWA:** `vite-plugin-pwa` (Workbox)

---

## Running on Another Computer

### 1. Prerequisites

- **Node.js 20+** (or **Bun 1.1+**) and `npm`
- **Git**

### 2. Install Dependencies

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install
```

### 3. Environment Variables (Optional)

Copy `.env.example` to `.env` if you configure custom server or AI keys:

```bash
cp .env.example .env
```

- The core simulator, both consoles, TeGI visualization, `.txt`/CSV/JSON importers, `localStorage` persistence, and PNG slide export all run **100% client-side with zero backend or API keys required**.
- **Firebase & Google Drive (`firebase-applet-config.json`)**:
  - Client Firebase configuration is loaded from `firebase-applet-config.json`. If you deploy under your own domain or GCP project, update `firebase-applet-config.json`, deploy `firestore.rules`, and add your host (`localhost:3000`, production domain) to **Firebase Console → Authentication → Settings → Authorized domains**, plus enable the **Google Drive API** in Google Cloud Console for the Drive Reference tab.

### 4. Start, Type-Check, and Build

```bash
# Start local development server on http://localhost:3000
npm run dev

# Run TypeScript type check
npm run lint

# Build production bundle to dist/ (includes unbundled src/assets + PWA service worker)
npm run build

# Preview production build locally
npm run preview
```

---

## Project Structure

```text
├── index.html                  # App shell, Open Sans font, metadata
├── metadata.json               # App name, description, capabilities
├── vite.config.ts              # Vite + Tailwind v4 + VitePWA + asset copy plugin
├── firestore.rules             # Firestore security rules for global system photos
├── firebase-blueprint.json     # Firestore entity & collection schema
├── README.md                   # Project overview & local setup (this file)
├── ARCHITECTURE.md             # Android GUI vs Windows Classic GUI split guide
├── AGENTS.md                   # AI coding agent instructions, setup & edit guardrails
├── CLAUDE.md                   # Claude Code quickstart pointer
├── REBUILD_SPEC.md             # Stack-agnostic specification to rebuild in any tech stack
├── public/
│   ├── assets/                 # GUI icons, classic artwork, bundled Fotona .txt dumps
│   └── icons/                  # PWA manifest icons
└── src/
    ├── App.tsx                 # Top-level app shell, model profiles, firing loop, drawers
    ├── main.tsx                # React mount
    ├── index.css               # Tailwind v4 import & typography utilities
    ├── types/laser.ts          # Canonical TypeScript domain types
    ├── data/                   # Model profiles, built-in protocols, handpieces, clamping, assets
    ├── components/             # Android GUI console, TeGI, Teaching Studio, Admin panels
    ├── classic/                # Isolated Windows Classic GUI (LightWalker NE 4:3)
    ├── services/               # Google Drive OAuth + Firestore global system photos
    ├── hooks/                  # Offline PWA install & precache hook
    └── utils/                  # Live PNG export, CSV/JSON preset import/export
```

---

## Additional Documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Rules for separating **Android GUI** vs **Windows Classic GUI**.
- [`AGENTS.md`](./AGENTS.md) — Setup, editing rules, architecture map, and task playbooks for AI coding agents.
- [`REBUILD_SPEC.md`](./REBUILD_SPEC.md) — Stack-agnostic domain, physics, UI, and interaction blueprint for porting or recreating the app in another framework or language.
