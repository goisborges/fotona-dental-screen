# LightWalker Studio — GUI Platform Architecture

This project models four Fotona dental laser hardware profiles organized under **two distinct GUI platforms** defined via `GuiPlatformId` (`'android' | 'windows-classic'`) in `src/types/laser.ts` and `GUI_PLATFORMS` in `src/data/laserModels.ts`.

## 1. Android GUI (`guiPlatform: 'android'`)

**Shared by three models:**
- **SkyPulse** (`skypulse`) — 2940 nm Er:YAG (4.2 W / 40 Hz max) + optional 1064 nm module (32 W / 100 Hz max)
- **LightWalker II** (`lightwalker-ii`) — Dual Er:YAG (20 W / 50 Hz) + Nd:YAG (15 W / 100 Hz)
- **LightWalker Max** (`lightwalker-max`) — Dual Er:YAG (20 W / 50 Hz) + Nd:YAG (30 W / 100 Hz)

**Shared vs. per-model behavior:**
- **Shared across all 3 models**: Console component (`AndroidGuiConsole` / `src/components/LightWalkerConsole.tsx`), icons (`src/components/LightWalkerIcons.tsx`, `public/assets/gui/*.png`), settings shade (`SystemSettingsOverlay.tsx`), TeGI tissue visualization (`TeGIWidget.tsx`), and GUI Assets overrides (`src/data/guiAssets.ts`, `GuiAssetsPanel.tsx`).
- **Per-model behavior**: Hardware ceilings (`maxPowerErW`, `maxPowerNdW`, `maxEnergyErMj`, `maxFrequencyErHz`, wavelengths) and default protocol catalogs (`SKYPULSE_BUILT_IN_PROTOCOLS` vs `BUILT_IN_PROTOCOLS`) live inside each model's `LaserModelProfile` and `getDefaultProtocolsForModel()` in `src/data/laserModels.ts`.

> **Rule for future updates**: Saying **"change the Android GUI"** targets `AndroidGuiConsole` (`src/components/LightWalkerConsole.tsx`) and `src/data/guiAssets.ts`, updating **SkyPulse**, **LightWalker II**, and **LightWalker Max** together automatically while preserving each model's clinical specs.

## 2. Windows Classic GUI (`guiPlatform: 'windows-classic'`)

**Used by:**
- **LightWalker NE** (`lightwalker-ne`) — Classic 4:3 Windows-style interface (20 W Er / 15 W Nd)

**Dedicated modules & assets:**
- **Console**: `WindowsClassicConsole` (`src/classic/WindowsClassicConsole.tsx` → `src/classic/ClassicConsole.tsx`) and screens inside `src/classic/` (`CategoryGridScreen.tsx`, `ProcedureListScreen.tsx`, `TreatmentScreen.tsx`, `MoreMenuScreen.tsx`, `useClassicConsole.ts`).
- **Catalog & Icons**: Preloaded with the expanded sub-grouped `lwfullR` catalog (`src/classic/data/lwfullR.txt`) and classic category/key artwork (`src/classic/assets.ts` + `public/assets/aistudio/`).

> **Rule for future updates**: Saying **"change the Windows Classic GUI"** (or **LightWalker NE**) targets `WindowsClassicConsole` (`src/classic/`).

## 3. Shared Workspace & Global Assets

- **System Launcher (`SystemPickerModal.tsx`)**, **Top Bar Model Switcher (`App.tsx`)**, and **GUI Assets (`GuiAssetsPanel.tsx`)** group models by `GUI_PLATFORMS`.
- **Global Laser System Card Photos** (`src/services/systemAssetsSync.ts`) apply across all 4 models in the System Launcher.
- **Teaching Cursor Overlay** (`src/components/TouchscreenCursorOverlay.tsx`) wraps both `AndroidGuiConsole` (`LightWalkerConsole.tsx`) and `WindowsClassicConsole` (`ClassicConsole.tsx`).
