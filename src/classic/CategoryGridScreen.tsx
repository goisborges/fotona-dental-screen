import React from 'react';
import { resolveCategoryArtKey } from './assets';
import { CategoryArtwork } from './CategoryArtwork';
import { ClassicRasterImage } from './ClassicRasterImage';
import { ClassicCategoryTile, ClassicConsoleController } from './useClassicConsole';

interface CategoryGridScreenProps {
  ctrl: ClassicConsoleController;
  mode: 'top' | 'sub';
}

function formatClassicTileLabel(raw: string): string {
  // Allow clean line break after hyphen (e.g. SOFT TISSUE-PERIO -> SOFT TISSUE-\u200BPERIO)
  return raw.replace(/-/g, '-\u200B').trim();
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
    playTone,
  } = ctrl;

  const isSub = mode === 'sub';

  const items: Array<{
    key: string;
    label: string;
    onClick: () => void;
    tile?: ClassicCategoryTile;
  }> = isSub
    ? (activeCategoryTile?.subCategories ?? []).map((subLabel, idx) => ({
        key: `sub-${idx}-${subLabel}`,
        label: subLabel.replace(/\s+/g, ' ').trim(),
        onClick: () => selectSubCategory(subLabel),
      }))
    : categoryTiles.map((tile) => ({
        key: tile.id,
        label: tile.label,
        onClick: () => selectCategoryTile(tile),
        tile,
      }));

  // Use 2x2 only when 4 or fewer options exist (or when user forces 4-Tile paging);
  // automatically switch to the LightWalker NE 3x3 grid whenever > 4 options exist.
  const force4PerPage = !isSub && consoleSettings.categoryLayout === 'classic4';
  const use2x2 = force4PerPage || items.length <= 4;
  const pageSize = use2x2 ? 4 : 9;
  const maxPage = Math.max(0, Math.ceil(items.length / pageSize) - 1);
  const safePage = Math.min(categoryPage, maxPage);
  const visibleItems = items.slice(
    safePage * pageSize,
    (safePage + 1) * pageSize
  );
  const hasMorePages = maxPage > 0;

  const handlePageChange = (nextPage: number) => {
    playTone(960, 0.025, 0.04);
    setCategoryPage(Math.max(0, Math.min(maxPage, nextPage)));
  };

  return (
    <div
      className="w-full h-full flex flex-col select-none overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, #a7a7a7 0%, #9b9b9b 52%, #8e8e8e 100%)',
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* Classic Metallic Silver Embossed Header */}
      <div
        className="h-[62px] px-6 flex items-center justify-center relative shrink-0 rounded-b-[10px] border-b border-black/35"
        style={{
          background:
            'linear-gradient(180deg, #bdbdbd 0%, #9f9f9f 48%, #838383 100%)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.55), 0 3px 6px rgba(0,0,0,0.34)',
        }}
      >
        <h1 className="text-[24px] font-bold tracking-wide text-white text-center drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)] truncate">
          {isSub
            ? `${selectedCategory} · Select Group`
            : 'Select Application Group'}
        </h1>
        {hasMorePages && (
          <span className="absolute right-5 text-[11px] font-bold text-white/85 font-mono-tabular">
            {safePage + 1}/{maxPage + 1}
          </span>
        )}
      </div>

      {/* Category Tile Grid (2x2 for <= 4 options, 3x3 for > 4 options) */}
      <div className="flex-1 px-11 py-4 flex items-stretch justify-center overflow-hidden">
        <div
          className={`w-full h-full grid ${
            use2x2
              ? 'grid-cols-2 grid-rows-2 gap-5 max-w-[620px] mx-auto py-2'
              : 'grid-cols-3 grid-rows-3 gap-x-4 gap-y-3'
          }`}
        >
          {visibleItems.map((item) => {
            const { artKey, tileKey } = resolveCategoryArtKey(
              item.label,
              isSub ? selectedCategory : undefined
            );
            const hasFullTileOverride =
              consoleSettings.useFullTileImages &&
              !isSub &&
              Boolean(assetOverrides[tileKey]);

            const artworkNode = (
              <CategoryArtwork
                label={item.label}
                parentLabel={isSub ? selectedCategory : undefined}
                className={
                  use2x2
                    ? 'h-[124px] w-auto max-w-[180px]'
                    : 'h-[86px] w-auto max-w-[140px]'
                }
              />
            );

            if (hasFullTileOverride) {
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    playTone(1020, 0.025, 0.04);
                    item.onClick();
                  }}
                  className="relative rounded-[6px] overflow-hidden cursor-pointer active:translate-y-px transition-transform min-h-[44px]"
                  style={{
                    background:
                      'linear-gradient(180deg, #efefef 0%, #dcdcdc 52%, #c7c7c7 100%)',
                    border: '1px solid #8a8a8a',
                    boxShadow:
                      'inset 1px 1px 0 rgba(255,255,255,0.92), 0 3px 5px rgba(0,0,0,0.36)',
                  }}
                >
                  <ClassicRasterImage
                    assetKey={tileKey}
                    overrides={assetOverrides}
                    alt={item.label}
                    className="w-full h-full object-cover"
                    fallback={artworkNode}
                  />
                </button>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  playTone(1020, 0.025, 0.04);
                  item.onClick();
                }}
                className={`relative rounded-[6px] flex flex-col items-center justify-between text-center cursor-pointer hover:brightness-[1.03] active:translate-y-px transition-all min-h-[44px] overflow-hidden ${
                  use2x2 ? 'pt-3 pb-0 px-3' : 'pt-2 pb-0 px-2'
                }`}
                style={{
                  background:
                    'linear-gradient(180deg, #efefef 0%, #dcdcdc 52%, #c7c7c7 100%)',
                  border: '1px solid #8a8a8a',
                  boxShadow:
                    'inset 1px 1px 0 rgba(255,255,255,0.94), inset -1px -1px 0 rgba(120,120,120,0.2), 0 3px 5px rgba(0,0,0,0.36)',
                }}
              >
                <span
                  className={`w-full uppercase text-[#141414] font-medium leading-[1.12] tracking-[0.01em] line-clamp-2 shrink-0 ${
                    use2x2 ? 'text-[18px]' : 'text-[15px]'
                  }`}
                >
                  {formatClassicTileLabel(item.label)}
                </span>

                <div className="min-h-0 w-full flex-1 flex items-end justify-center overflow-hidden pt-0.5">
                  <ClassicRasterImage
                    assetKey={artKey}
                    overrides={assetOverrides}
                    alt={item.label}
                    className={
                      use2x2
                        ? 'h-full max-h-[144px] w-auto object-contain object-bottom'
                        : 'h-full max-h-[100px] w-auto object-contain object-bottom'
                    }
                    fallback={artworkNode}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Classic 3-Zone Metallic Footer with Dotted Separators */}
      <div
        className="h-[56px] grid grid-cols-3 border-t border-slate-500/80 shrink-0"
        style={{
          background:
            'linear-gradient(180deg, #f3f3f3 0%, #dcdcdc 52%, #b5b5b5 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.85)',
        }}
      >
        {/* Left Zone: Back (in subcategories) or Up on multi-page intermediate pages */}
        <div className="border-r-2 border-dotted border-slate-700/80 flex items-center justify-center p-1">
          {isSub ? (
            <button
              type="button"
              onClick={() => {
                playTone(900, 0.025, 0.04);
                setCategoryPage(0);
                setScreen('categories');
              }}
              className="w-full h-full rounded-[2px] border border-slate-700/85 text-[19px] font-bold text-slate-950 hover:brightness-105 active:translate-y-px cursor-pointer"
              style={{
                background:
                  'linear-gradient(180deg, #efefef 0%, #d8d8d8 52%, #bebebe 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
              }}
            >
              &lt; Back
            </button>
          ) : maxPage > 1 && safePage > 0 ? (
            <button
              type="button"
              onClick={() => handlePageChange(safePage - 1)}
              className="w-full h-full text-[20px] font-bold text-slate-950 hover:bg-white/30 active:bg-black/10 transition-colors cursor-pointer"
            >
              Up ↑
            </button>
          ) : null}
        </div>

        {/* Center Zone: < Home */}
        <div className="border-r-2 border-dotted border-slate-700/80 flex items-center justify-center p-1">
          <button
            type="button"
            onClick={() => {
              playTone(880, 0.025, 0.04);
              setCategoryPage(0);
              setScreen('splash');
            }}
            className="w-full h-full rounded-[2px] border border-slate-700/90 text-[20px] font-bold text-slate-950 hover:brightness-105 active:translate-y-px cursor-pointer"
            style={{
              background:
                'linear-gradient(180deg, #efefef 0%, #d8d8d8 52%, #bebebe 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            &lt; Home
          </button>
        </div>

        {/* Right Zone: Down ↓ / Up ↑ when > 1 page */}
        <div className="flex items-center justify-center p-1">
          {hasMorePages ? (
            <button
              type="button"
              onClick={() =>
                handlePageChange(safePage < maxPage ? safePage + 1 : safePage - 1)
              }
              className="w-full h-full text-[20px] font-bold text-slate-950 hover:bg-white/30 active:bg-black/10 transition-colors cursor-pointer"
            >
              {safePage < maxPage ? 'Down ↓' : 'Up ↑'}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
