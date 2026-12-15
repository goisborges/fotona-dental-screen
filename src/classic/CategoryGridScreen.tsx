import React from 'react';
import {
  Activity,
  FolderHeart,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { resolveCategoryArtKey } from './assets';
import { ClassicRasterImage } from './ClassicRasterImage';
import { ClassicCategoryTile, ClassicConsoleController } from './useClassicConsole';

interface CategoryGridScreenProps {
  ctrl: ClassicConsoleController;
  mode: 'top' | 'sub';
}

const TILE_THEMES: Record<
  ClassicCategoryTile['colorTheme'],
  { bg: string; border: string; accent: string }
> = {
  blue: {
    bg: 'linear-gradient(180deg, #eaf2ff 0%, #bfd6fb 100%)',
    border: '#3b6fc8',
    accent: '#1d4ed8',
  },
  purple: {
    bg: 'linear-gradient(180deg, #f3ebff 0%, #d9c2f9 100%)',
    border: '#7c3aed',
    accent: '#6d28d9',
  },
  amber: {
    bg: 'linear-gradient(180deg, #fff5e6 0%, #fad6a5 100%)',
    border: '#d97706',
    accent: '#b45309',
  },
  teal: {
    bg: 'linear-gradient(180deg, #e6fbf6 0%, #a9e9da 100%)',
    border: '#0d9488',
    accent: '#0f766e',
  },
  cyan: {
    bg: 'linear-gradient(180deg, #e8faff 0%, #b5e7f8 100%)',
    border: '#0284c7',
    accent: '#0369a1',
  },
  indigo: {
    bg: 'linear-gradient(180deg, #eef0ff 0%, #c6cdfc 100%)',
    border: '#4338ca',
    accent: '#3730a3',
  },
  rose: {
    bg: 'linear-gradient(180deg, #ffedf2 0%, #fbc5d2 100%)',
    border: '#e11d48',
    accent: '#be123c',
  },
  slate: {
    bg: 'linear-gradient(180deg, #f5f7fa 0%, #cfd8e6 100%)',
    border: '#475569',
    accent: '#334155',
  },
};

function renderClassicFallbackArt(label: string, accent: string) {
  const u = label.toUpperCase();
  if (u.includes('EXPERT')) {
    return <SlidersHorizontal className="w-10 h-10" style={{ color: accent }} />;
  }
  if (u.includes('FAVOUR') || u.includes('FAVOR')) {
    return <FolderHeart className="w-10 h-10" style={{ color: accent }} />;
  }
  if (u.includes('SURG') || u.includes('PERIO')) {
    return <Scissors className="w-10 h-10" style={{ color: accent }} />;
  }
  if (u.includes('AESTH') || u.includes('NIGHT')) {
    return <Sparkles className="w-10 h-10" style={{ color: accent }} />;
  }
  if (u.includes('PBM') || u.includes('PAIN') || u.includes('SWEEP')) {
    return <Activity className="w-10 h-10" style={{ color: accent }} />;
  }
  return <Stethoscope className="w-10 h-10" style={{ color: accent }} />;
}

export const CategoryGridScreen: React.FC<CategoryGridScreenProps> = ({
  ctrl,
  mode,
}) => {
  const {
    consoleSettings,
    assetOverrides,
    categoryTiles,
    activeCategoryTile,
    selectedCategory,
    categoryPage,
    setCategoryPage,
    selectCategoryTile,
    selectSubCategory,
    setScreen,
  } = ctrl;

  const isSub = mode === 'sub';
  const isClassic4 = !isSub && consoleSettings.categoryLayout === 'classic4';

  const items: Array<{
    key: string;
    label: string;
    colorTheme: ClassicCategoryTile['colorTheme'];
    countBadge?: string;
    onClick: () => void;
    tile?: ClassicCategoryTile;
  }> = isSub
    ? (activeCategoryTile?.subCategories ?? []).map((subLabel, idx) => ({
        key: `sub-${idx}-${subLabel}`,
        label: subLabel.replace(/\s+/g, ' ').trim(),
        colorTheme: activeCategoryTile?.colorTheme ?? 'blue',
        onClick: () => selectSubCategory(subLabel),
      }))
    : categoryTiles.map((tile) => ({
        key: tile.id,
        label: tile.label,
        colorTheme: tile.colorTheme,
        countBadge: tile.isExpert ? undefined : `${tile.procedureCount}`,
        onClick: () => selectCategoryTile(tile),
        tile,
      }));

  const pageSize = isClassic4 ? 4 : 9;
  const maxPage = Math.max(0, Math.ceil(items.length / pageSize) - 1);
  const safePage = Math.min(categoryPage, maxPage);
  const visibleItems = isClassic4
    ? items.slice(0, 4)
    : items.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const hasMorePages = !isClassic4 && items.length > pageSize;

  return (
    <div
      className="w-full h-full flex flex-col select-none overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #c9d3e3 0%, #b2bfd4 52%, #9aa7bd 100%)',
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* Blue Glossy Header */}
      <div
        className="h-[54px] px-5 flex items-center justify-between border-b border-slate-800/40 shrink-0"
        style={{
          background: 'linear-gradient(180deg, #527ec4 0%, #2a56a8 52%, #1f4694 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
        }}
      >
        <h1 className="text-[22px] font-bold tracking-wide text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)] truncate">
          {isSub ? `${selectedCategory} · Select Group` : 'Select Application Group'}
        </h1>
        {hasMorePages && (
          <span className="text-xs font-bold text-white/85 font-mono-tabular">
            Page {safePage + 1}/{maxPage + 1}
          </span>
        )}
      </div>

      {/* Category Tile Grid */}
      <div className="flex-1 p-5 flex items-stretch justify-center overflow-hidden">
        <div
          className={`w-full h-full grid gap-3.5 ${
            isClassic4
              ? 'grid-cols-2 grid-rows-2 max-w-[660px] mx-auto'
              : 'grid-cols-3 grid-rows-3'
          }`}
        >
          {visibleItems.map((item) => {
            const theme = TILE_THEMES[item.colorTheme];
            const { artKey, tileKey } = resolveCategoryArtKey(
              isSub ? selectedCategory : item.label
            );

            if (consoleSettings.useFullTileImages && !isSub) {
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  className="relative rounded-[6px] overflow-hidden border border-slate-700/70 shadow-[0_2px_6px_rgba(15,23,42,0.2)] active:scale-[0.98] transition-transform min-h-[44px]"
                  style={{
                    background: theme.bg,
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.85), 0 2px 5px rgba(15,23,42,0.18)',
                  }}
                >
                  <ClassicRasterImage
                    assetKey={tileKey}
                    overrides={assetOverrides}
                    alt={item.label}
                    className="w-full h-full object-cover"
                    fallback={
                      <div className="w-full h-full flex flex-col justify-between p-3 text-left">
                        <span className="text-[14px] font-bold uppercase text-slate-900 leading-tight">
                          {item.label}
                        </span>
                        <div className="flex items-end justify-end">
                          {renderClassicFallbackArt(item.label, theme.accent)}
                        </div>
                      </div>
                    }
                  />
                </button>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                className="relative rounded-[6px] p-3 flex flex-col justify-between text-left active:scale-[0.98] transition-transform min-h-[44px]"
                style={{
                  background: theme.bg,
                  border: `1.5px solid ${theme.border}`,
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 5px rgba(15,23,42,0.2)',
                }}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <span className="text-[14px] font-bold uppercase tracking-tight text-slate-900 leading-tight line-clamp-2">
                    {item.label}
                  </span>
                  {item.countBadge !== undefined && (
                    <span className="text-[11px] font-bold text-slate-600 font-mono-tabular shrink-0">
                      {item.countBadge}
                    </span>
                  )}
                </div>

                <div className="w-full flex items-end justify-center pt-1 flex-1">
                  <ClassicRasterImage
                    assetKey={artKey}
                    overrides={assetOverrides}
                    alt={item.label}
                    className="max-h-[62px] w-auto object-contain"
                    fallback={
                      <div className="w-12 h-12 rounded-lg bg-white/70 border border-white flex items-center justify-center shadow-inner">
                        {renderClassicFallbackArt(item.label, theme.accent)}
                      </div>
                    }
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Zone Footer Bar with Dotted Vertical Separators */}
      <div
        className="h-[58px] grid grid-cols-3 border-t border-slate-500/80 shrink-0"
        style={{
          background: 'linear-gradient(180deg, #dde4ef 0%, #b9c4d6 100%)',
        }}
      >
        <div className="border-r-2 border-dotted border-slate-500/75 flex items-center justify-center px-3">
          {isSub ? (
            <button
              type="button"
              onClick={() => setScreen('categories')}
              className="w-full h-[42px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 active:translate-y-px"
              style={{
                background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
              }}
            >
              &lt; Categories
            </button>
          ) : null}
        </div>

        <div className="border-r-2 border-dotted border-slate-500/75 flex items-center justify-center px-3">
          <button
            type="button"
            onClick={() => setScreen('splash')}
            className="w-full h-[42px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 active:translate-y-px"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            &lt; Home
          </button>
        </div>

        <div className="flex items-center justify-center px-3">
          {hasMorePages ? (
            <button
              type="button"
              onClick={() =>
                setCategoryPage(safePage >= maxPage ? 0 : safePage + 1)
              }
              className="w-full h-[42px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 active:translate-y-px"
              style={{
                background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
              }}
            >
              {safePage >= maxPage ? 'Up ↑' : 'Down ↓'}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
