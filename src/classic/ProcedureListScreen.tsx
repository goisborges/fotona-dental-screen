import React from 'react';
import { Upload } from 'lucide-react';
import { ClassicConsoleController } from './useClassicConsole';

interface ProcedureListScreenProps {
  ctrl: ClassicConsoleController;
  onOpenImportModal: () => void;
}

export const ProcedureListScreen: React.FC<ProcedureListScreenProps> = ({
  ctrl,
  onOpenImportModal,
}) => {
  const {
    selectedCategory,
    selectedSubCategory,
    activeCategoryTile,
    visibleProcedures,
    procedurePage,
    setProcedurePage,
    loadProcedure,
    setScreen,
  } = ctrl;

  const pageSize = 5;
  const maxPage = Math.max(0, Math.ceil(visibleProcedures.length / pageSize) - 1);
  const safePage = Math.min(procedurePage, maxPage);
  const pageRows = visibleProcedures.slice(
    safePage * pageSize,
    (safePage + 1) * pageSize
  );

  const hasSubGroups = (activeCategoryTile?.subCategories.length ?? 0) > 1;
  const headerTitle = selectedSubCategory
    ? `${selectedCategory} · ${selectedSubCategory.replace(/\s+/g, ' ').trim()} Procedure Open`
    : `${selectedCategory} Procedure Open`;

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
          background: 'linear-gradient(180deg, #3a6fd0 0%, #2753b4 52%, #1f46a0 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
        }}
      >
        <h1 className="text-[20px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)] truncate">
          {headerTitle}
        </h1>
        {visibleProcedures.length > 0 && (
          <span className="text-xs font-bold text-white/90 font-mono-tabular shrink-0 ml-2">
            {safePage + 1} / {maxPage + 1}
          </span>
        )}
      </div>

      {/* 5 Rows Per Page or Empty State */}
      <div className="flex-1 p-5 flex flex-col justify-center gap-3 overflow-hidden">
        {visibleProcedures.length === 0 ? (
          <div className="mx-auto max-w-md w-full rounded-[10px] border-2 border-dashed border-slate-600/60 bg-white/75 px-6 py-8 text-center shadow-inner">
            <p className="text-[19px] font-bold text-slate-800">
              No procedures loaded — import data
            </p>
            <p className="text-sm text-slate-600 mt-1.5">
              Load your Fotona `.txt` memory config, CSV, or JSON catalog to populate LightWalker NE procedures.
            </p>
            <button
              type="button"
              onClick={onOpenImportModal}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-[6px] border border-slate-700 text-sm font-bold text-white bg-[#2a63c8] hover:bg-[#1f4fa8] shadow"
            >
              <Upload className="w-4 h-4" />
              <span>Import .txt / CSV / JSON</span>
            </button>
          </div>
        ) : (
          Array.from({ length: pageSize }, (_, slotIdx) => {
            const proc = pageRows[slotIdx];
            if (!proc) {
              return (
                <div
                  key={`empty-${slotIdx}`}
                  className="h-[74px] rounded-[8px] border border-slate-400/35 bg-slate-200/25"
                />
              );
            }
            const displayNumber = safePage * pageSize + slotIdx + 1;
            const hpLabel = proc.settings.handpieceId.replace('-N', '');

            return (
              <button
                key={proc.id}
                type="button"
                onClick={() => loadProcedure(proc)}
                className="h-[74px] w-full rounded-[8px] px-5 flex items-center justify-between gap-4 text-left active:scale-[0.99] transition-transform"
                style={{
                  background: 'linear-gradient(180deg, #f3f5f8 0%, #d2d9e4 100%)',
                  border: '1.5px solid #475569',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 5px rgba(15,23,42,0.18)',
                }}
              >
                <span className="w-10 text-[28px] font-bold text-slate-900 font-mono-tabular shrink-0">
                  {displayNumber}
                </span>
                <span className="flex-1 text-[19px] font-bold uppercase tracking-tight text-slate-900 truncate">
                  {proc.name}
                </span>
                <span className="text-[22px] font-bold text-[#2a63c8] font-mono-tabular shrink-0">
                  {hpLabel}
                </span>
              </button>
            );
          })
        )}
      </div>

      {/* 3-Zone Footer */}
      <div
        className="h-[58px] grid grid-cols-3 border-t border-slate-500/80 shrink-0"
        style={{
          background: 'linear-gradient(180deg, #dde4ef 0%, #b9c4d6 100%)',
        }}
      >
        <div className="border-r-2 border-dotted border-slate-500/75 flex items-center justify-center px-3">
          <button
            type="button"
            disabled={safePage <= 0}
            onClick={() => setProcedurePage((p) => Math.max(0, p - 1))}
            className="w-full h-[42px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 disabled:opacity-40 active:translate-y-px"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            Previous
          </button>
        </div>

        <div className="border-r-2 border-dotted border-slate-500/75 flex items-center justify-center px-3">
          <button
            type="button"
            onClick={() => setScreen(hasSubGroups ? 'subcategories' : 'categories')}
            className="w-full h-[42px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 active:translate-y-px"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            Back
          </button>
        </div>

        <div className="flex items-center justify-center px-3">
          <button
            type="button"
            disabled={safePage >= maxPage}
            onClick={() => setProcedurePage((p) => Math.min(maxPage, p + 1))}
            className="w-full h-[42px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 disabled:opacity-40 active:translate-y-px"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
