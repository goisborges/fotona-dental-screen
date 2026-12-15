# Google AI Studio Prompt — Fotona LightWalker NE/AT "Classic GUI" Skin

## ROLE
You are a senior React/TypeScript engineer. I already have a working laser-console simulator for the newer Fotona GUI (SkyPulse / LightWalker II / MAX). I need you to ADD a second, selectable UI skin that reproduces the CLASSIC LightWalker NE/AT touchscreen (4:3, 800x600 logical resolution), reusing my existing data layer.

## EXISTING STACK (do not change)
React 19 + TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion (animations). Persistence: localStorage (laser model selection, protocol catalogs, handpieces, console settings, imported CSV/JSON presets). Firebase Auth (Google Sign-In) + Google Drive REST API (drive.readonly) for reference images/assets. No custom backend. Do NOT add express or @google/genai usage.

## DELIVERABLE
- A new laser model option "LightWalker NE/AT (Classic)" in the existing model selector.
- A new `ClassicConsole` component tree (suggested folder `src/classic/`) with one component per screen, plus a small state machine/context (`useClassicConsole`).
- Reuse the existing CSV/JSON importers and localStorage catalogs. Add a column-mapping step if the classic CSV differs (see DATA below).
- Do not break existing models. Give me only changed/new files in full.

## SCREEN FLOW (state machine)
`splash -> categories -> procedures -> treatment`, with `more` and `help` reachable from `treatment`.

### 1. Splash screen
- Light blue-grey gradient background. White rounded panel with the "Fotona — choose perfection" logo (red dot over the "a"). Under it a full-width red glossy bar with the model name ("LightWalker AT" / "LightWalker NE", configurable).
- Centered red text "Press the ON button". Bottom-right: round red power button (white power glyph). Tapping it goes to `categories` (play short boot chime, fade/scale transition via Motion).

### 2. "Select Application Group" (category screen)
- Title bar "Select Application Group" (white text on grey-blue gradient). Glossy tiles in a 3-column grid (scrollable; footer button "Down ↓" / "Up ↑" when more than 9 tiles). Footer bar with 3 zones: left empty, center "< Home" (returns to splash), right "Down ↓".
- Tiles (all must exist), each with a small illustration icon area at the bottom of the tile (use my supplied images; fall back to a Lucide icon):
  1. HARD TISSUE (blue)
  2. SOFT TISSUE-PERIO (purple)
  3. ORAL SURGERY (orange/amber)
  4. AESTHETIC (teal/green)
  5. PBM, PAIN MANAGEMENT
  6. EXPERT (blue head with sliders icon) -> goes straight to a free-parameter treatment screen with no preset
  7. FAVOURITES (folder with person silhouette) -> lists presets the user saved with the floppy icon (persist in localStorage)
  8. R-SWEEPS UPPER TEETH
  9. R-SWEEPS LOWER TEETH
- Older firmware shows only the first four tiles in a 2x2 grid: add a setting `categoryLayout: "classic4" | "full9"`.
- Tile style: rounded 6px, glossy vertical gradient, subtle white inner highlight, dark uppercase label at top-left (older version: white label on a saturated colour).

### 3. Procedure list ("HARD TISSUE Procedure Open")
- Blue glossy header showing "<CATEGORY NAME> Procedure Open".
- 5 rows per page. Each row: large bold index number on the left (1-5), procedure name in uppercase (e.g. "Er:YAG PREP ENAMEL FILLING") in the middle, handpiece code in bold blue on the right (e.g. H14, H02). Rows are light grey rounded buttons.
- Footer with 3 zones: "Previous", "Back", "Next". Paging over the full list from my data. "Back" returns to categories.
- Tapping a row loads that procedure's parameters into the treatment screen.

### 4. Treatment screen (main console)
Layout on an 800x600 canvas (scale responsively, keep 4:3):
- TOP BAR (left to right): laser selector segmented control `Er | Nd` (active side = black background + yellow text; inactive = white/light with dark text); "Open procedure" folder icon button (returns to the procedure list); round "?" help button; floppy "Save into memory" button (adds to Favourites); right black display showing the handpiece code (e.g. "H02", yellow digits). In Nd:YAG mode the right display shows the fibre diameter (e.g. "300" with a red pause bars glyph).
- PULSE MODE ROW: `MAX` house-shaped button (red text) at left, segmented tabs `SSP | MSP | SP | LP | VLP` (active = black + yellow text), `QSP` house-shaped button (dark red text) at right. In Nd:YAG mode only `MSP | SP | VLP` are shown, centered, and no MAX/QSP.
- LEFT COLUMN (Er:YAG mode): energy field (laser-energy icon, unit mJ, big bold number, `-`/`+` split button underneath) ABOVE frequency field (frequency icon, unit Hz, `-`/`+`).
  In Nd:YAG mode: left shows the cumulative energy counter (Σ-arrow icon, unit J, value starts at 0, resets on each Ready) and frequency (Hz) below it.
- CENTER DIAL: circular ring of 30 LED dots around a grey glossy disc. Label "Power", large bold power value in W (decimal COMMA formatting, e.g. "6,00" or "20,0"; power = energy(J) x frequency(Hz)), below it the text "TeGI" (Er:YAG dentistry mode) in blue, flanked by the thermal-effect icon (left) and ablative-effect icon (right). Below the text a short arc of 5 small dots indicating the thermal<->ablative balance with the active dot in blue (this reflects pulse mode: SSP/MSP/SP/LP/VLP). Ring: lit dots in red clockwise from the bottom-left proportional to power / max power of the selected handpiece & mode. In Nd:YAG mode the dial has a "-" / "+" power control beneath it and shows a single red marker dot.
- RIGHT COLUMN (Er:YAG): water flow (three-drops icon, 0-20 scale) ABOVE air flow (air icon, 0-20 scale), each with a `-`/`+` split button. In Nd:YAG mode the right column shows time (clock icon, unit "sec") with `-`/`+`, greyed out/disabled when not applicable.
- BOTTOM BAR: left label "Comfort" (toggles "Windows mode"/comfort display), center two round buttons: READY (red laser starburst on dark teal disc) and STANDBY (yellow crossed-out starburst on black disc), right label "More".
- READY/STANDBY behaviour: the system starts in STANDBY. Pressing READY switches to READY state: READY button gets a glowing ring, STANDBY dims, parameter +/- buttons stay active, a "foot pedal" control appears (hold = firing). While firing: play a pulse sound at the selected Hz, flicker the dial ring and accumulate energy in the counter; handpiece code display flashes. Pressing STANDBY exits READY. Add an on-screen "pilot beam" indicator (red dot) when in READY.
- Every +/- button supports tap and press-and-hold auto-repeat. Values must clamp and step according to the data (see below). Changing energy/frequency/pulse mode recomputes power; if power exceeds the handpiece/mode max, clamp frequency first, then energy.
- Other icons for the legend/help screen: spot size, fluence (aesthetic mode only), laser application duration.

### 5. "More Menu" screen
Title "More Menu". Three columns of grey rounded buttons:
- Column 1: Pilot, Language, Melody, Spray, HP/Fiber Tip, Counter
- Column 2: Calibration, Default, History, Welcome, Initial Window, Spray Refill
- Column 3: Info
Footer: center "Back". Implement simple modals: Pilot (pilot-beam brightness slider), Language (EN/PT/FR/ES list), Melody (volume + tone select), Spray (Water/Air preset test with animated droplets), HP/Fiber Tip (choose handpiece/fibre; updates the top-right display and the allowed ranges), Counter (total pulses/energy since reset, persisted), Calibration (shows a decorative fake calibration wizard — clearly labelled "simulation"), Default (resets console settings), History (last 20 treatments), Welcome (edit splash model text), Initial Window (choose start screen), Spray Refill (fake progress animation), Info (software version, model, serial — configurable). All persisted in localStorage under `classicConsole.*` keys.

## VISUAL DESIGN SPEC
- Emulate the real LCD: soft blue-grey gradient background (#c9d3e3 to #9aa7bd, top-lighter), glossy buttons (light grey gradient with 1px dark outline, white inner highlight), dotted vertical separators between footer zones.
- Numbers: bold sans-serif (Arial/Helvetica style, e.g. `font-family: Arial, "Liberation Sans"`), values ~64px on the 800x600 canvas. Units and icons in mid-blue (#2a63c8). Active tab = background #111, text #f2c200.
- Header bars: blue glossy gradient (#3a6fd0 to #1f46a0) with white bold text.
- Render the console inside an optional photographic bezel (Fotona logo on top). Toggle `showBezel`.
- Use Motion for screen transitions (150-250 ms) and the dial LED animation. Avoid layout shift. Touch-friendly (min 44px targets).
- Glyph icons are supplied as typed SVG React components and button/illustration assets as PNGs (see "Icons and assets" below). Use them exactly; do not redraw. Use Lucide only for UI chrome outside the emulated screen.

### Icons and assets

**A. Vector glyphs + power button: React components (I will paste `icons.tsx` as `src/classic/icons.tsx`)**
Use these components. Do NOT redraw them, do NOT use PNGs or Lucide for them, and do NOT change their paths or viewBoxes.

| Component | Used for | viewBox |
|---|---|---|
| `LaserEnergyIcon` | Energy field label (mJ), Er:YAG | 0 0 48 24 |
| `FrequencyIcon` | Frequency field label (Hz) | 0 0 48 24 |
| `WaterFlowIcon` | Water flow field label | 0 0 48 24 |
| `AirFlowIcon` | Air flow field label | 0 0 48 24 |
| `SpotSizeIcon` | Spot size (help/legend, aesthetic) | 0 0 48 24 |
| `FluenceIcon` | Fluence (aesthetic mode only) | 0 0 24 24 |
| `DurationClockIcon` | Time field (sec), Nd:YAG mode | 0 0 24 24 |
| `ThermalEffectIcon` | Left of "TeGI" in the dial | 0 0 24 24 |
| `AblativeEffectIcon` | Right of "TeGI" in the dial | 0 0 24 24 |
| `PowerButtonIcon` | Red ON button on the splash screen (full colour) | 0 0 64 64 |

API (already defined in the file; don't redefine it):
```ts
export interface ClassicIconProps extends Omit<SVGProps<SVGSVGElement>, 'width' | 'height'> {
  size?: number;      // rendered HEIGHT in px; width follows the viewBox ratio
  className?: string;
  title?: string;     // accessible label; omit = aria-hidden decorative icon
}
export const classicIcons: Record<ClassicIconName, (p: ClassicIconProps) => JSX.Element>;
```
Rules:
- The 9 glyphs are single-colour and use `currentColor`. Tint them with Tailwind text colour: default `text-[#2a63c8]` (console blue); greyed/disabled state `text-slate-400`.
- Sizing on the 800x600 canvas: field-label glyphs `size={22}`; TeGI flank glyphs `size={26}`; legend/help `size={28}`. Since every glyph has the same 24-unit height, glyphs line up on one baseline when given the same `size`.
- `PowerButtonIcon`: render at `size={96}` inside a `<button aria-label="Power on">`; add a Motion press effect (scale 0.94) and a soft red glow on hover/focus. Keep its own colours (don't apply currentColor).
- Never render these through `<img src=...svg>` (that turns them black and stops the tint from working).
- Data-driven help/legend screen: iterate over `classicIcons` to show the icon + meaning (Laser energy, Fluence, Air flow, Water flow, Laser application duration, Thermal effect, Ablative effect, Frequency / pulse repetition rate, Spot size).

**B. Raster assets: PNG files (in `public/classic-icons/`)**
These stay as images because they are full-colour, glossy console buttons or photos:
- `open_application_folder.png` (procedure folder button), `save_memory.png` (floppy / save to Favourites), `ready_key.png` (READY), `standby_key.png` (STANDBY)
- `fotona_logo.png` (transparent; splash panel and optional bezel)
- Category illustrations in `public/classic-icons/category_art/`: `hard_tissue.png`, `soft_tissue_perio.png`, `oral_surgery.png`, `aesthetic.png`, `pbm_pain_management.png`, `expert.png`, `favourites.png`, `rsweeps_upper.png`, `rsweeps_lower.png` (art only, no text; the tile label is rendered as HTML text above the art).
- Optional full-tile images (art + label) in `public/classic-icons/categories/tile_<name>.png`. Use them only when setting `useFullTileImages` is true.
- Keep one asset map, `src/classic/assets.ts`, that maps logical names to paths, so I can override any of them with an image from my existing Google Drive asset browser (store overrides in localStorage `classicConsole.assetOverrides`).
- If any PNG fails to load, show a neutral rounded placeholder with the asset name. Never crash.

## DATA (I will attach files after this prompt)
I will provide JSON and/or CSV exported from the laser's own TXT files. Behave as follows:
1. Do NOT hardcode treatments. Everything on screens 2-4 is data-driven.
2. Hierarchy: Category -> Procedure -> Parameter set. Expected fields per procedure row (map flexible header names, case-insensitive, with a mapping UI if unknown): `category`, `procedureIndex`, `procedureName`, `laser` (Er:YAG | Nd:YAG), `handpiece` (e.g. H02, H14, R02, X-Runner, fibre size), `pulseMode` (SSP/MSP/SP/LP/VLP/MAX/QSP), `energy_mJ`, `frequency_Hz`, `power_W`, `water`, `air`, `time_s`, `spotSize`, `effect` (thermal/ablative balance), `fluence`, `notes`.
3. The first column(s) of my files define which category a procedure belongs to; the order in the file is the order shown in the procedure list (5 per page).
4. Parameter ranges (min/max/step per handpiece and pulse mode) will come from a separate file; if missing, use sensible defaults and expose them in a settings panel.
5. Importers must write into my existing localStorage protocol catalog so the classic and modern skins share the same data. Show a validation report (rows imported, rows skipped, reasons).
6. A category with zero procedures shows an empty state: "No procedures loaded — import data".

## ACCEPTANCE CRITERIA
- All parameter glyphs render from `icons.tsx` (tinted via currentColor), the ON button uses `PowerButtonIcon`, and no glyph is loaded as an `<img>`.
- Splash -> ON -> 9 (or 4) category tiles -> category -> paged procedure list -> treatment screen with the values from the data -> +/- adjusts and clamps -> READY/STANDBY toggles -> More menu and Back work.
- Switching Er/Nd updates visible controls exactly as described.
- Layout matches the reference screenshots at 800x600 and scales cleanly on tablet and desktop.
- TypeScript strict, no `any`, no new heavy dependencies. Everything works offline except Google sign-in/Drive.
- Finish with a short README section: how to add data, how to add/replace icons (SVG components vs PNG assets, Drive overrides), how to switch skins.

Ask me before starting if any data field is ambiguous, otherwise begin by listing the files you'll add/change, then output the code.
