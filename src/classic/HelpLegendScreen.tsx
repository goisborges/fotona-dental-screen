import React from 'react';
import { CLASSIC_ICON_LEGEND, classicIcons } from './icons';
import { ClassicConsoleController } from './useClassicConsole';

interface HelpLegendScreenProps {
  ctrl: ClassicConsoleController;
}

export const HelpLegendScreen: React.FC<HelpLegendScreenProps> = ({ ctrl }) => {
  const { setScreen } = ctrl;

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
        <h1 className="text-[22px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
          Parameter Symbols & Help Legend
        </h1>
        <span className="text-xs font-bold text-white/85">
          LightWalker NE Classic
        </span>
      </div>

      {/* Data-driven Legend Grid */}
      <div className="flex-1 p-4 grid grid-cols-2 gap-2.5 overflow-y-auto">
        {CLASSIC_ICON_LEGEND.map((item) => {
          const IconComponent = classicIcons[item.key];
          return (
            <div
              key={item.key}
              className="rounded-[7px] border border-slate-500/70 bg-white/80 px-3.5 py-2.5 flex items-center gap-3.5 shadow-sm"
            >
              <div className="w-[62px] h-[40px] rounded bg-slate-100 border border-slate-300 flex items-center justify-center shrink-0">
                <IconComponent
                  size={28}
                  className={item.isFullColor ? undefined : 'text-[#2a63c8]'}
                  title={item.label}
                />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-slate-900 leading-tight">
                  {item.label}
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3-Zone Footer */}
      <div
        className="h-[58px] grid grid-cols-3 border-t border-slate-500/80 shrink-0"
        style={{
          background: 'linear-gradient(180deg, #dde4ef 0%, #b9c4d6 100%)',
        }}
      >
        <div className="border-r-2 border-dotted border-slate-500/75" />
        <div className="border-r-2 border-dotted border-slate-500/75 flex items-center justify-center px-3">
          <button
            type="button"
            onClick={() => setScreen('treatment')}
            className="w-full h-[42px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 active:translate-y-px cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            Back
          </button>
        </div>
        <div />
      </div>
    </div>
  );
};
