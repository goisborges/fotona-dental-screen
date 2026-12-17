# REBUILD_SPEC.md — Stack-Agnostic Specification for LightWalker Studio

Use this blueprint to recreate **LightWalker Studio** from scratch in **any tech stack** (e.g., Next.js, Vue/Nuxt, SvelteKit, Electron, Tauri, Flutter, SwiftUI, Kotlin Multiplatform, Qt/C++, .NET MAUI, or Python/PySide) without depending on React, Vite, or Tailwind CSS.

---

## 1. Product Goal

Build a desktop/tablet clinical simulator and teaching-deck generator for **Fotona** dental lasers (**2940 nm Er:YAG** + **1064 nm Nd:YAG**) consisting of:
1. A **System Launcher** grouping four laser hardware models under **two distinct GUI platforms**.
2. An interactive **Laser Console Viewport** on the left (~60–65% width on desktop) with realistic touch/click/hold physics, audio clicks, and safety arming (`STANDBY` / `READY` / `Hold Pedal`).
3. A **Companion Studio Panel** on the right (~35–40% width) for:
   - **Teaching Slide PNG Capture & Deck Export**
   - **Cloud Reference Image Comparison** (e.g., Google Drive or local reference folder)
   - **Catalog, Handpiece & GUI Asset Administration**

---

## 2. Hardware Models & Two GUI Platforms

Implement a registry of **2 GUI Platforms** and **4 Hardware Profiles**:

### Platform A: `android` (**Android GUI**, fixed `16:10` logical canvas e.g. `1024×640`)
Shared layout, icons, dials, overlays, and interactions across three hardware models, parameterized solely by `ModelProfile` limits and default preset lists:
1. `skypulse` — **SkyPulse®**
   - Er:YAG 2940 nm: max `4.2 W`, max `400 mJ`, max `40 Hz`
   - 1064 nm module: max `32 W`, max `300 mJ`, max `100 Hz`
2. `lightwalker-ii` — **LightWalker II**
   - Er:YAG 2940 nm: max `20 W`, max `1500 mJ`, max `50 Hz`
   - Nd:YAG 1064 nm: max `15 W`, max `300 mJ`, max `100 Hz`
3. `lightwalker-max` — **LightWalker Max**
   - Er:YAG 2940 nm: max `20 W`, max `1500 mJ`, max `50 Hz`
   - Nd:YAG 1064 nm: max `30 W`, max `300 mJ`, max `100 Hz`

### Platform B: `windows-classic` (**Windows Classic GUI**, fixed `4:3` logical canvas e.g. `800×600`)
Isolated classic Windows-style multi-screen UI:
4. `lightwalker-ne` — **LightWalker NE / AT**
   - Er:YAG 2940 nm: max `20 W`, max `1500 mJ`, max `50 Hz`
   - Nd:YAG 1064 nm: max `15 W`, max `300 mJ`, max `100 Hz`
   - Supports importing Fotona memory dump `.txt` files (`lwfullR.txt` format) and CSV/JSON catalogs.

---

## 3. Core Data Schemas (Language-Agnostic)

```text
enum Wavelength = "Er:YAG" | "Nd:YAG"
enum ErPulseMode = "QSP" | "USP" | "SSP" | "MSP" | "SP" | "LP" | "VLP" | "SMOOTH" | "SWEEPS" | "R-SWEEPS"
enum NdPulseMode = "MSP" | "SP" | "LP" | "VLP" | "FRAC3" | "PIANO" | "15ms" | "25ms"
enum EnergyDisplayMetric = "mJ" | "mW" | "W" | "J/cm2" | "W/cm2"

struct HandpieceSpec {
  id: string
  shortCode: string            // e.g. "H02", "H14", "R16", "PS04", "300"
  name: string
  wavelength: Wavelength
  spotDiameterMm: number       // e.g. 0.9, 0.6, 0.4, 3.0, 7.0, 0.3
  availableSpotSizesMm?: number[]
  type: "Non-contact" | "Fiber-tip" | "Scanner / Patterned" | "Collimated / PBM"
  defaultMetric?: EnergyDisplayMetric
  tipLengthOrNote: string
}

struct RSweepsConfig {
  arch: "Up" | "Lo"
  tooth: int                   // 1..7
  side?: "L" | "R"
  size: "Small" | "Medium" | "Large"
  fiber: "Flat 300" | "Flat 400" | "Radial 400"
  depth: "Shallow" | "Medium" | "Deep"
}

struct LaserSettings {
  wavelength: Wavelength
  pulseMode: PulseMode
  energyMj: number
  minEnergyMj?: number
  maxEnergyMj?: number
  scaleMaxEnergyMj?: number
  powerW: number
  minPowerW?: number
  maxPowerW?: number
  scaleMaxPowerW?: number
  centerDialMetric?: EnergyDisplayMetric
  fluenceJcm2?: number
  irradianceWcm2?: number
  dualPulse?: boolean          // true for SWEEPS / R-SWEEPS
  frequencyHz: number
  maxFrequencyHz?: number
  timerSec: number
  timerEnabled?: boolean
  waterLevel: int              // 0..10 (Android) or 0..20 (Classic)
  airLevel: int                // 0..10 (Android) or 0..20 (Classic)
  maxSprayLevel?: int
  airEnabled?: boolean         // independent spray mute state
  waterEnabled?: boolean       // independent spray mute state
  aimingBeam: int              // 0..5 (or 1..7 in Classic)
  handpieceId: string
  spotDiameterMm?: number
  rSweepsConfig?: RSweepsConfig
  smoothPulses?: int
  classicEffectIndex?: int     // 0..4 TeGI index
  classicMaxPulseTag?: boolean
}

struct LaserProtocol {
  id: string
  name: string
  category: string
  indication: string
  clinicalNote: string
  settings: LaserSettings
  allowedHandpieceIds?: string[]
  steps?: { stepNumber: int, label: string, settings: LaserSettings }[]
  classicTopCategory?: string
  classicSubCategory?: string
}
```

---

## 4. Laser Physics & Parameter Math

Reimplement these exact deterministic equations so clinical readouts remain accurate across stacks:

1. **Pulse Multiplier (SWEEPS Dual Pulse):**
   - `multiplier = (pulseMode == "SWEEPS" || pulseMode == "R-SWEEPS" || dualPulse == true) ? 2 : 1`
2. **Average Power (Watts):**
   - `powerW = round((energyMj * frequencyHz * multiplier) / 1000, 2)`
   - Conversely, when adjusting `powerW` directly (e.g., Nd:YAG):
     `energyMj = round((powerW * 1000) / max(0.1, frequencyHz * multiplier), 1)`
3. **Spot Area & Fluence (`J/cm²`):**
   - `areaCm2 = PI * (spotDiameterMm / 20)^2`  *(converting mm diameter → cm radius)*
   - `fluenceJcm2 = (energyMj / 1000) / areaCm2`
4. **Power Density / Irradiance (`W/cm²`):**
   - `irradianceWcm2 = powerW / areaCm2`
5. **TeGI (Thermal vs. Ablative Balance, 5 levels `0..4`):**
   - Ordered from **Ablative** (`0`) to **Thermal** (`4`):
     - `QSP` / `USP` / `SSP` → `0` (strongly ablative)
     - `MSP` → `1`
     - `SP` → `2` (balanced)
     - `LP` → `3`
     - `VLP` / `SMOOTH` / `PIANO` → `4` (deeply thermal)
6. **Model Clamping Invariant:**
   - Whenever settings change or a model is loaded, clamp:
     - `frequencyHz` ≤ `model.maxFrequencyErHz` (or `NdHz`)
     - `energyMj` ≤ `model.maxEnergyErMj` (or `NdMj`)
     - `powerW` ≤ `model.maxPowerErW` (or `NdW`); if `energyMj * frequencyHz * multiplier / 1000` exceeds `maxPowerW`, reduce `energyMj` (or `frequencyHz`) so average power never exceeds the hardware rating.
7. **Simulated Firing Loop (`READY` + `Hold Pedal`):**
   - While pedal is held and state is `READY`:
     - Integrate `deltaTimeSec * frequencyHz` pulses per frame.
     - Accumulate delivered energy: `deltaJ = (energyMj / 1000) * multiplier * pulses`.
     - If Nd:YAG timer is enabled, count `timerSec` down to `0`, emit end-beep, and auto-stop firing.
     - Play brief acoustic oscillator click/tone at pulse rate (throttled cleanly for audio hardware).

---

## 5. Required Screens & Interactions

### A. System Launcher
- Grouped into two clear platform sections: **Android GUI** (`SkyPulse`, `LightWalker II`, `LightWalker Max`) and **Windows Classic GUI** (`LightWalker NE`).
- Each card displays device photo, max Er/Nd power ratings, GUI platform badge, and preset count.

### B. Android GUI (`16:10` Scaled Touchscreen)
- **Top Header Bar (inside LCD):** Current category label, pull-down **System Settings** handle (reveals General, Device Maintenance, User/Device Settings, Pulse Counters, Logs, Export/Import, Device Info tabs), and 3 top-right dark tiles: **Wavelength (`2940`/`1064`)**, **Handpiece (`H02`/`H14`/...)**, **Pulse Mode (`SSP`, `QSP`, `SWEEPS`, ...)**.
- **Lower Workspace (`3` Circular Gauges):**
  - **Left Gauge (Hz / Timer):** Top red arc = Frequency; bottom dark arc = Timer (`s`). Dragging adjusts value; long-press on bottom half toggles Timer ON/OFF.
  - **Center Gauge (Energy / Power / Fluence / Irradiance):** Red arc from `min` to `current` with inner treatment-max tick; displays numeric readout, secondary conversion `( X.XX W )` or `( XXX mJ )`, and **12-ray laser starburst** standby/ready indicator button at the bottom.
  - **Right Gauge (Air / Water Spray):** Top arc = Air, bottom arc = Water. Long-press top or bottom half toggles Air/Water spray ON/OFF (greying out arc + value); adjusting steps re-enables spray.
- **Popovers & Wizards:**
  - Tapping the top-left tooth/category card opens the specialty/protocol drawer (`CONSERVATIVE`, `ENDODONTICS`, `PERIODONTICS`, `NIGHTLASE`, etc.).
  - Selecting `R-SWEEPS` opens the guided arch/tooth (`1–7`), size (`Small`/`Medium`/`Large`), fiber (`Flat 300`/`Flat 400`/`Radial 400`), and depth (`Shallow`/`Medium`/`Deep`) selector and updates the top blue summary strip.

### C. Windows Classic GUI (`4:3` `800×600` Scaled Touchscreen)
1. **Splash Screen:** Metallic silver/blue frame with Fotona logo, progress bar, and tap-to-enter.
2. **Category Grid (`3×3` or `2×2`):** Color-coded specialty tiles (`HARD TISSUE`, `SOFT TISSUE-PERIO`, `ORAL SURGERY`, `AESTHETIC`, `PBM, PAIN MANAGEMENT`, `EXPERT`, `FAVOURITES`, `R-SWEEPS UPPER TEETH`, `R-SWEEPS LOWER TEETH`), plus Subcategory & Numbered Procedure List screens.
3. **Treatment Screen (Exact Layout):**
   - **Top Bar (3 equal 1/3 columns):**
     - Col 1: `Er | Nd` segmented toggle (active = black background + amber text).
     - Col 2: Open Folder button | circular `?` Help button | Save Floppy button.
     - Col 3: Digital handpiece badge (black background + amber code, blinking while firing).
   - **Pulse Mode Bar (full width):** House-shaped `MAX` | `SSP | MSP | SP | LP | VLP` | `SWEEPS` | house-shaped `QSP` (for Er:YAG) or `MSP | SP | VLP` (for Nd:YAG).
   - **3-Column Instrument Body:**
     - Left: Energy (`mJ` or `J/cm²`, clickable unit toggle) + split `- | +` bar; Frequency (`Hz`) + split `- | +` bar (or Nd:YAG `Σ→ J` session energy + Frequency).
     - Center: Large circular **Power** dial with 30 perimeter red/silver LED dots, glossy inner disc (`Power`, large `W` value, `TeGI` 5-dot arc or `SWEEPS`), integrated bottom `- | +` power stepper, and conditional `Hold Pedal` button when `READY`.
     - Right: **Water** and **Air** (blue icons + **black** bold numeric values when active + split `- | +` bars). **Pressing and holding (~450 ms) directly on top of the Water or Air numeric value toggles it disabled (greyed-out number) vs. enabled (black number)**; tapping `-` or `+` re-enables and steps. (In Nd:YAG mode, displays **Timer** + ON/OFF button.)
   - **Bottom Bar (full width to bottom edge, 3 equal columns):** `Comfort` | oversized circular `READY` & `STANDBY` keys overflowing upward above the bar edge (hold `STANDBY` for 1.2 s to power off) | `More`.
4. **More Menu & Help Legend:** Brightness, Sound/Melody, Language (`EN/PT/FR/ES`), Category Grid (`3×3` / `2×2`), Bezel toggle, Lifetime Counters, Data Import (`.txt`/CSV/JSON) & Min/Max Range Editor, and Raster Asset Overrides.

### D. Teaching Studio & Slide PNG Export
- **Requirement:** Always capture the **live rendered console viewport** (excluding simulator cursor/ripple overlays) regardless of which GUI platform (`android` or `windows-classic`) or screen (Treatment, Splash, Category Grid, Popover, More Menu) is currently open.
- Provide three export formats (`1600 px` wide PNG):
  1. **Teaching Slide:** Title + subtitle header, live captured console on the left, structured clinical parameter card & notes on the right.
  2. **Console Only:** Clean framed screenshot scaled proportionally to the captured console's aspect ratio (`16:10` or `4:3`).
  3. **Drive / Reference Split:** Reference screenshot on left + live captured console on right + Clinical Teaching Notes footer.

---

## 6. Stack Migration Suggestions

| Target Stack | Recommended Implementation Mapping |
| --- | --- |
| **Desktop App (Electron / Tauri)** | Keep the React/TypeScript frontend as-is inside Electron or Tauri; use native filesystem dialogs for `.txt`/CSV import & PNG export, plus hardware serial/USB HID foot-pedal integration if desired. |
| **Cross-Platform Tablet / Mobile (Flutter)** | Model `LaserModelProfile` and `LaserSettings` with Riverpod/Bloc; render the `1024×640` Android dials & `800×600` Classic Power dial with `CustomPainter`; capture live PNGs with `RepaintBoundary.toImage()`. |
| **Apple / iPadOS (SwiftUI)** | Use Swift `Observable` state + `Canvas` / `Shape` radial arcs for the dials; wrap the console view in `ImageRenderer` for instant PNG slide export. |
| **Web (Next.js / Vue / SvelteKit)** | Port `src/data/` and `src/classic/classicImporter.ts` directly as pure TypeScript modules; store shared studio decks in PostgreSQL/SQLite if multi-user cloud persistence is needed; capture live DOM with `modern-screenshot` or server-side Playwright. |
| **Native C++ / Qt (Embedded Linux)** | Implement `LaserSettings` and `clampClassicTreatmentValues` in C++ (`QObject` properties); build the `800×600` Classic & `1024×640` Android screens in **Qt Quick (QML)**; export PNGs via `QQuickItem::grabToImage()`. |
