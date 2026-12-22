import React, { useEffect } from 'react';
import { Wavelength } from '../types/laser';

export interface ClassicHandpieceOption {
  code: string;
  wavelength: Wavelength;
}

const ER_STANDARD: ClassicHandpieceOption[] = [
  { code: 'H02', wavelength: 'Er:YAG' },
  { code: 'H14', wavelength: 'Er:YAG' },
  { code: 'R17', wavelength: 'Er:YAG' },
  { code: 'SX', wavelength: 'Er:YAG' },
];

const ER_DERM: ClassicHandpieceOption[] = [
  { code: 'R15', wavelength: 'Er:YAG' },
  { code: 'R16', wavelength: 'Er:YAG' },
  { code: 'PS04', wavelength: 'Er:YAG' },
];

const ND_STANDARD: ClassicHandpieceOption[] = [
  { code: '200', wavelength: 'Nd:YAG' },
  { code: '300', wavelength: 'Nd:YAG' },
  { code: 'R24', wavelength: 'Nd:YAG' },
];

const ND_DERM: ClassicHandpieceOption[] = [
  { code: 'R30A', wavelength: 'Nd:YAG' },
];

interface SelectHandpieceDialogProps {
  currentHandpieceCode: string;
  currentWavelength: Wavelength;
  onSelect: (option: ClassicHandpieceOption) => void;
  onCancel: () => void;
}

export const SelectHandpieceDialog: React.FC<SelectHandpieceDialogProps> = ({
  currentHandpieceCode,
  currentWavelength,
  onSelect,
  onCancel,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const normalizedCurrent = currentHandpieceCode.trim().toUpperCase().replace(/\s+/g, '');

  const renderKey = (opt: ClassicHandpieceOption) => {
    const normCode = opt.code.toUpperCase().replace(/\s+/g, '');
    const isActive =
      opt.wavelength === currentWavelength &&
      (normalizedCurrent === normCode ||
        normalizedCurrent === normCode.replace('-', ''));
    const isEr = opt.wavelength === 'Er:YAG';

    return (
      <button
        key={`${opt.wavelength}-${opt.code}`}
        type="button"
        onClick={() => onSelect(opt)}
        className={`h-[68px] px-3 rounded-[2px] border text-left flex items-center cursor-pointer active:translate-y-px transition-all ${
          isActive
            ? 'border-[#1f2937] ring-2 ring-[#eab308]/80'
            : 'border-[#73767b] hover:border-[#374151]'
        }`}
        style={{
          background: isActive
            ? 'linear-gradient(180deg, #ffffff 0%, #dcdde0 58%, #bfc2c7 100%)'
            : 'linear-gradient(180deg, #f5f6f7 0%, #dadce0 58%, #c3c5c9 100%)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.92), 0 1px 2px rgba(15,23,42,0.22)',
        }}
      >
        <span
          className={`text-[24px] font-medium tracking-tight leading-none ${
            isEr ? 'text-[#6c5f14]' : 'text-[#7f1d1d]'
          }`}
        >
          {opt.code}
        </span>
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Handpiece"
      className="absolute inset-0 z-50 flex flex-col select-none rounded-[2px] overflow-hidden"
      style={{
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* Classic Metallic Header Bar */}
      <div
        className="h-[66px] shrink-0 flex items-center justify-center border-b border-[#6e7075] relative"
        style={{
          background:
            'linear-gradient(180deg, #eaebed 0%, #d4d5d8 24%, #b5b7bb 64%, #8d8f94 100%)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 3px rgba(0,0,0,0.25)',
        }}
      >
        <h2 className="text-[22px] font-bold tracking-wide text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
          Select Handpiece
        </h2>
      </div>

      {/* Main Split Metallic Body: Er:YAG (left 60%) | Nd:YAG (right 40%) */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Column: Er:YAG & Er:YAG D */}
        <div
          className="w-[60%] px-5 py-4 flex flex-col justify-between border-r border-[#8d9096]/60"
          style={{
            background:
              'linear-gradient(180deg, #bdbec1 0%, #c6c7ca 50%, #b7b8bc 100%)',
          }}
        >
          {/* Er:YAG Section */}
          <div className="space-y-2">
            <div className="text-center text-[15px] font-bold text-[#111827] tracking-tight">
              Er:YAG
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {ER_STANDARD.map(renderKey)}
            </div>
          </div>

          {/* Er:YAG D Section */}
          <div className="space-y-2 pb-1">
            <div className="text-center text-[15px] font-bold text-[#111827] tracking-tight">
              Er:YAG D
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {ER_DERM.map(renderKey)}
            </div>
          </div>
        </div>

        {/* Right Column: Nd:YAG & Nd:YAG D */}
        <div
          className="w-[40%] px-5 py-4 flex flex-col justify-between"
          style={{
            background:
              'linear-gradient(180deg, #9a9ba0 0%, #b2b3b8 48%, #a1a2a7 100%)',
          }}
        >
          {/* Nd:YAG Section */}
          <div className="space-y-2">
            <div className="text-center text-[15px] font-bold text-[#111827] tracking-tight">
              Nd:YAG
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {ND_STANDARD.map(renderKey)}
            </div>
          </div>

          {/* Nd:YAG D Section */}
          <div className="space-y-2 pb-1">
            <div className="text-center text-[15px] font-bold text-[#111827] tracking-tight">
              Nd:YAG D
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {ND_DERM.map(renderKey)}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Metallic Cancel Footer matching Classic Console Bar */}
      <div
        className="h-[58px] shrink-0 grid grid-cols-3 border-t border-[#727479]"
        style={{
          background:
            'linear-gradient(180deg, #e7e8ea 0%, #d2d4d8 45%, #b8babf 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
        }}
      >
        <div className="border-r-2 border-dotted border-slate-700/75" />
        <button
          type="button"
          onClick={onCancel}
          className="h-full w-full flex items-center justify-center text-[20px] font-bold tracking-tight text-[#111827] hover:bg-white/25 active:brightness-95 transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <div className="border-l-2 border-dotted border-slate-700/75" />
      </div>
    </div>
  );
};
