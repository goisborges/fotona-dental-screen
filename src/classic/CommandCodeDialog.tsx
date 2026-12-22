import React, { useEffect, useState } from 'react';

const FIRMWARE_VERSION_STRING =
  'A0051 C0030 E0020 F0024 H0017 N0012 W0002 G0017, S00004';

const KEY_ROW_1 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const KEY_ROW_2 = ['Q', 'W', 'E', 'R', 'T', 'Z', 'U', 'I', 'O', 'P'];
const KEY_ROW_3 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const KEY_ROW_4 = ['Y', 'X', 'C', 'V', 'B', 'N', 'M'];

interface CommandCodeDialogProps {
  onClose: () => void;
  onPlayKeyTone?: (freqHz: number, durationSec: number, gainPeak?: number) => void;
}

export const CommandCodeDialog: React.FC<CommandCodeDialogProps> = ({
  onClose,
  onPlayKeyTone,
}) => {
  const [value, setValue] = useState('');
  const [shiftUpper, setShiftUpper] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const tapSound = (freq = 920) => {
    onPlayKeyTone?.(freq, 0.025, 0.035);
  };

  const appendChar = (ch: string) => {
    setStatusMessage(null);
    setValue((prev) => (prev.length < 32 ? prev + ch : prev));
    tapSound(960);
  };

  const handleBackspace = () => {
    setStatusMessage(null);
    setValue((prev) => prev.slice(0, -1));
    tapSound(760);
  };

  const handleClear = () => {
    setValue('');
    setStatusMessage(null);
    tapSound(720);
  };

  const handleOk = () => {
    const trimmed = value.trim();
    if (!trimmed) {
      setStatusMessage('Please enter a command code.');
      tapSound(540);
      return;
    }
    setStatusMessage(`Command "${trimmed}" submitted (simulator mode).`);
    tapSound(1080);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        handleOk();
        return;
      }
      if (e.key === 'Shift') {
        setShiftUpper((prev) => !prev);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        appendChar(' ');
        return;
      }
      if (/^[a-zA-Z0-9]$/.test(e.key)) {
        e.preventDefault();
        appendChar(shiftUpper ? e.key.toUpperCase() : e.key.toLowerCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const renderKeyButton = (
    label: string,
    onClick: () => void,
    extraClass = 'w-[61px]',
    ariaLabel?: string
  ) => (
    <button
      key={ariaLabel ?? label}
      type="button"
      aria-label={ariaLabel ?? label}
      onClick={onClick}
      className={`${extraClass} h-[56px] rounded-[5px] border border-[#5f6267] flex items-center justify-center text-[26px] font-normal text-[#2b2e33] cursor-pointer active:translate-y-px active:brightness-95 transition-all select-none`}
      style={{
        background:
          'linear-gradient(180deg, #fafafb 0%, #e4e6e9 52%, #c9ccd0 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(255,255,255,0.95), 0 1px 2px rgba(0,0,0,0.35)',
      }}
    >
      {label}
    </button>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Enter Command Code"
      className="absolute inset-0 z-50 flex flex-col bg-[#9fa1a6] select-none overflow-hidden"
      style={{
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* Classic Metallic Top Title Bar */}
      <div
        className="h-[80px] shrink-0 flex items-center justify-center border-b border-[#6e7075] rounded-b-[14px] relative z-10"
        style={{
          background:
            'linear-gradient(180deg, #f3f4f6 0%, #cfd1d4 22%, #a8aab0 58%, #85878d 100%)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.95), 0 2px 5px rgba(0,0,0,0.28)',
        }}
      >
        <h2 className="text-[28px] font-bold tracking-wide text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.38)]">
          Enter Command Code
        </h2>
      </div>

      {/* Firmware Version String + Input Box Section */}
      <div
        className="px-[72px] pt-[14px] pb-[20px] shrink-0 flex flex-col justify-center"
        style={{
          background:
            'linear-gradient(180deg, #989aa0 0%, #b0b2b7 60%, #9b9da3 100%)',
        }}
      >
        <div className="text-[18px] font-semibold tracking-[0.01em] text-[#111317] mb-[6px] font-mono-tabular">
          {FIRMWARE_VERSION_STRING}
        </div>
        <div
          className="w-full h-[54px] px-3 flex items-center rounded-[2px] border border-[#6e7075] bg-[#d4d6d9]"
          style={{
            boxShadow:
              'inset 1px 1px 3px rgba(0,0,0,0.28), inset -1px -1px 0 rgba(255,255,255,0.55)',
          }}
        >
          <span className="text-[26px] font-mono-tabular text-[#111827] whitespace-pre tracking-wide">
            {value}
          </span>
          <span
            aria-hidden="true"
            className="inline-block w-[18px] h-[3px] bg-[#1565c0] mt-[22px] ml-[1px] animate-pulse shrink-0"
          />
        </div>
        {statusMessage && (
          <div className="mt-1.5 text-[12.5px] font-semibold text-[#1e293b]">
            {statusMessage}
          </div>
        )}
      </div>

      {/* On-Screen Keyboard Well (QWERTZ layout matching Fotona hardware) */}
      <div
        className="flex-1 min-h-0 px-3 pt-[12px] pb-[10px] flex flex-col justify-between items-center border-t border-[#5b5e63]"
        style={{
          background:
            'linear-gradient(180deg, #74767b 0%, #63666b 55%, #585b60 100%)',
        }}
      >
        {/* Row 1: 1-0 + Backspace */}
        <div className="flex items-center justify-center gap-[6px]">
          {KEY_ROW_1.map((digit) =>
            renderKeyButton(digit, () => appendChar(digit))
          )}
          {renderKeyButton('←', handleBackspace, 'w-[66px]', 'Backspace')}
        </div>

        {/* Row 2: QWERTZUIOP */}
        <div className="flex items-center justify-center gap-[6px]">
          {KEY_ROW_2.map((letter) => {
            const shown = shiftUpper ? letter : letter.toLowerCase();
            return renderKeyButton(shown, () => appendChar(shown));
          })}
        </div>

        {/* Row 3: ASDFGHJKL */}
        <div className="flex items-center justify-center gap-[6px]">
          {KEY_ROW_3.map((letter) => {
            const shown = shiftUpper ? letter : letter.toLowerCase();
            return renderKeyButton(shown, () => appendChar(shown));
          })}
        </div>

        {/* Row 4: YXCVBNM + Shift */}
        <div className="flex items-center justify-center gap-[6px]">
          {KEY_ROW_4.map((letter) => {
            const shown = shiftUpper ? letter : letter.toLowerCase();
            return renderKeyButton(shown, () => appendChar(shown));
          })}
          <button
            type="button"
            aria-label="Toggle uppercase"
            aria-pressed={shiftUpper}
            onClick={() => {
              setShiftUpper((prev) => !prev);
              tapSound(840);
            }}
            className={`w-[64px] h-[56px] rounded-[5px] border flex items-center justify-center text-[26px] cursor-pointer active:translate-y-px transition-all select-none ${
              shiftUpper
                ? 'border-[#334155] text-[#111827] ring-1 ring-white/50'
                : 'border-[#5f6267] text-[#4b5563]'
            }`}
            style={{
              background: shiftUpper
                ? 'linear-gradient(180deg, #ffffff 0%, #dde4ee 52%, #bcc5d1 100%)'
                : 'linear-gradient(180deg, #fafafb 0%, #e4e6e9 52%, #c9ccd0 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.95), 0 1px 2px rgba(0,0,0,0.35)',
            }}
          >
            ⇧
          </button>
        </div>

        {/* Row 5: Centered Space Bar */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            aria-label="Space"
            onClick={() => appendChar(' ')}
            className="w-[216px] h-[54px] rounded-[5px] border border-[#5f6267] cursor-pointer active:translate-y-px active:brightness-95 transition-all select-none"
            style={{
              background:
                'linear-gradient(180deg, #fafafb 0%, #e4e6e9 52%, #c9ccd0 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.95), 0 1px 2px rgba(0,0,0,0.35)',
            }}
          />
        </div>
      </div>

      {/* Bottom 3-Column Metallic Footer: OK | Clear | Cancel */}
      <div
        className="h-[60px] shrink-0 grid grid-cols-3 border-t border-[#717378]"
        style={{
          background:
            'linear-gradient(180deg, #f3f4f6 0%, #d4d6da 42%, #b7b9be 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
        }}
      >
        <button
          type="button"
          onClick={handleOk}
          className="h-full flex items-center justify-center text-[22px] font-bold tracking-tight text-[#111827] border-r-2 border-dotted border-slate-700/75 hover:bg-white/25 active:brightness-95 transition-colors cursor-pointer"
        >
          OK
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="h-full flex items-center justify-center text-[22px] font-bold tracking-tight text-[#111827] border-r-2 border-dotted border-slate-700/75 hover:bg-white/25 active:brightness-95 transition-colors cursor-pointer"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-full flex items-center justify-center text-[22px] font-bold tracking-tight text-[#111827] hover:bg-white/25 active:brightness-95 transition-colors cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
