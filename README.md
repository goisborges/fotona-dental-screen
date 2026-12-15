# LightWalker Studio — Dual-GUI Dental Laser Simulator

Interactive training and parameter simulator for **Fotona** dental laser systems, supporting both the modern **SkyPulse® / LightWalker II / LightWalker Max** interface and the **Classic LightWalker NE / AT (`800×600` 4:3)** touchscreen skin.

---

## Switching Systems & Skins

- On startup (or via **Open System Launcher...** in the top header dropdown / **Switch System** button above the Classic console), pick any of the four isolated systems:
  - **SkyPulse®** (`4.2 W Er:YAG` + `32 W 1064 nm`)
  - **LightWalker II** (`20 W Er:YAG` + `15 W Nd:YAG`)
  - **LightWalker Max** (`20 W Er:YAG` + `30 W Nd:YAG`)
  - **LightWalker NE (Classic 4:3)** (`20 W Er:YAG` + `15 W Nd:YAG`)
- Selecting **LightWalker NE** mounts the isolated `src/classic/` 4:3 touchscreen (`Splash -> Select Application Group -> Procedure Open -> Treatment -> More / Help`) without altering any presets, handpieces, or UI of the other three systems.

---

## Adding Data to LightWalker NE (`.txt`, CSV, JSON & Ranges)

LightWalker NE ships with zero hardcoded treatments (`[]`) and populates dynamically from your data files:

1. **Fotona `.txt` Memory Configs (1-Click or Custom Upload)**
   - Click **Quick Load `lwmemcfg03.txt`** in the bar above the Classic console, or open **Import .txt / CSV** (also reachable from **More Menu → Import .txt / CSV** or **Admin → Procedures → Load LightWalker .txt Config / Classic CSV Mapper**).
   - Select any of the built-in uploaded configs (`lwmemcfg03`, `lwmemcfg01`, `lwfullR`, `lwfull`, `lwrswp`) or upload your own `.txt` memory dump.
   - Imported procedures are written directly into `lightwalker_protocols_catalog_lightwalker-ne_v1` in `localStorage` so both the Classic screen and the right-hand Admin / Teaching drawers share the same live catalog.
2. **CSV & JSON Imports**
   - Upload any `.csv` or `.json` file. Unknown CSV headers open an interactive column-mapping table (`category`, `subCategory`, `procedureIndex`, `procedureName`, `laser`, `handpiece`, `pulseMode`, `energy_mJ`, `frequency_Hz`, `power_W`, `water`, `air`, `time_s`, `spotSize`, `effect`, `fluence`, `notes`) with a validation report (`importedCount`, `skippedCount`, warnings/reasons).
3. **Min/Max Parameter Range Files**
   - Upload a custom `.csv` or `.json` parameter range file from **More Menu → Ranges & Icons** or inside the importer modal to customize min/max/step limits per wavelength, handpiece, and pulse mode (`localStorage` key `classicConsole.rangeRules`).

---

## Adding & Replacing Classic Icons and Assets

Classic UI icons are split into two clean layers:

1. **Vector Parameter Glyphs + Power Button (`src/classic/icons.tsx`)**
   - `LaserEnergyIcon`, `FrequencyIcon`, `WaterFlowIcon`, `AirFlowIcon`, `SpotSizeIcon`, `FluenceIcon`, `DurationClockIcon`, `ThermalEffectIcon`, `AblativeEffectIcon`, and `PowerButtonIcon` are typed SVG React components.
   - Single-colour glyphs use `currentColor` (`text-[#2a63c8]` by default, `text-slate-400` when disabled) and share a uniform `24`-unit viewBox height so any `size` prop aligns on one baseline.
   - To refine a glyph, edit its `<path>` / `<circle>` geometry directly inside `src/classic/icons.tsx`—never embed these glyphs via `<img src="...svg">`.

2. **Raster Buttons & Category Artwork (`src/classic/assets.ts` & Google Drive Overrides)**
   - Full-colour console buttons (`open_application_folder.png`, `save_memory.png`, `ready_key.png`, `standby_key.png`), Fotona logos (`fotona_logo`, `fotona_bezel_logo`), and category artwork (`public/classic-icons/category_art/*.png`, `public/classic-icons/categories/tile_*.png`) are mapped in `src/classic/assets.ts`.
   - Missing PNGs render cleanly with built-in vector/Lucide fallbacks via `ClassicRasterImage`.
   - You can override any asset key at runtime via **More Menu → Ranges & Icons** (paste an image URL, upload a local PNG, or apply a **Pinned Drive Image** from the **Drive Files** tab). Overrides persist in `localStorage` under `classicConsole.assetOverrides`.
