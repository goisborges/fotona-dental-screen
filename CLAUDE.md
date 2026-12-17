# CLAUDE.md

Read [`AGENTS.md`](./AGENTS.md) first for the full setup guide, file ownership map, and strict GUI platform boundaries, and [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the **Android GUI** vs **Windows Classic GUI** split.

## Quick Commands

```bash
npm install      # Install dependencies
npm run dev      # Dev server on port 3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Production Vite build + Workbox PWA + asset copy
```

## Non-Negotiable Rules

1. **Two Separate GUIs:**
   - **Android GUI** (`src/components/LightWalkerConsole.tsx`): shared across `skypulse`, `lightwalker-ii`, and `lightwalker-max`, keeping per-model hardware ceilings (`src/data/modelClamping.ts`).
   - **Windows Classic GUI** (`src/classic/`): isolated 4:3 `800×600` interface for `lightwalker-ne`.
2. **Always verify before finishing:** Run both `npm run lint` and `npm run build` cleanly after edits.
3. **Live PNG Capture:** Both consoles expose `[data-console-capture-target="true"]` for `modern-screenshot` in `src/utils/exportScreenshot.ts`; any simulator-only overlays must carry `data-capture-ignore="true"`.
4. **Stack-Agnostic Rebuild:** If porting or rebuilding in another stack, follow [`REBUILD_SPEC.md`](./REBUILD_SPEC.md).
