import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Delete,
  Eye,
  EyeOff,
  Globe,
  X,
} from 'lucide-react';

interface ServicePasswordKeyboardProps {
  /** Called when the user enters the valid 'OTPS' command (case-insensitive). */
  onUnlockServiceMode: () => void;
  /** Optional model-specific handler for the 'REFILL' command (SkyPulse® coolant refill). */
  onCommandRefill?: () => void;
  /** Called when the user cancels out via the red X key or Escape. */
  onClose: () => void;
}

const ROW_1_ALPHA = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
const ROW_2_ALPHA = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'];
const ROW_3_ALPHA = ['z', 'x', 'c', 'v', 'b', 'n', 'm', ','];

const ROW_1_NUM = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const ROW_2_NUM = ['-', '/', ':', ';', '(', ')', '$', '&', '@'];
const ROW_3_NUM = ['.', '?', '!', '#', '%', '+', '=', '_'];

/**
 * Dark QWERTY "Service screen password" keyboard matching Fotona's
 * Android GUI service firmware entry screen (114632 SM LightWalker II ENG/1, p. 67).
 * Recognizes "OTPS" (case-insensitive) to enter Service Mode.
 */
export const ServicePasswordKeyboard: React.FC<ServicePasswordKeyboardProps> = ({
  onUnlockServiceMode,
  onCommandRefill,
  onClose,
}) => {
  const [value, setValue] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [showText, setShowText] = useState(true);
  const [isUpper, setIsUpper] = useState(false);
  const [isNumeric, setIsNumeric] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const insertText = (ch: string) => {
    setErrorMessage(null);
    setValue((prev) => {
      if (prev.length >= 32) return prev;
      const pos = Math.min(cursorPos, prev.length);
      const next = prev.slice(0, pos) + ch + prev.slice(pos);
      setCursorPos(pos + ch.length);
      return next;
    });
  };

  const handleBackspace = () => {
    setErrorMessage(null);
    setValue((prev) => {
      const pos = Math.min(cursorPos, prev.length);
      if (pos === 0) return prev;
      const next = prev.slice(0, pos - 1) + prev.slice(pos);
      setCursorPos(pos - 1);
      return next;
    });
  };

  const handleMoveCursor = (delta: number) => {
    setCursorPos((prev) => Math.max(0, Math.min(value.length, prev + delta)));
  };

  const handleSubmit = () => {
    const normalized = value.trim().toUpperCase();
    if (!normalized) {
      setErrorMessage('Please enter a service command.');
      return;
    }
    if (normalized === 'OTPS') {
      setErrorMessage(null);
      onUnlockServiceMode();
      return;
    }
    if (normalized === 'REFILL' && onCommandRefill) {
      setErrorMessage(null);
      onCommandRefill();
      return;
    }
    setErrorMessage(
      onCommandRefill
        ? `Unrecognized command "${value.trim()}". Enter OTPS or REFILL.`
        : `Unrecognized command "${value.trim()}". Enter OTPS for Service Mode.`
    );
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleMoveCursor(-1);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleMoveCursor(1);
        return;
      }
      if (e.key === 'Shift') {
        setIsUpper((prev) => !prev);
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        insertText(e.key);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const row1 = isNumeric ? ROW_1_NUM : ROW_1_ALPHA;
  const row2 = isNumeric ? ROW_2_NUM : ROW_2_ALPHA;
  const row3 = isNumeric ? ROW_3_NUM : ROW_3_ALPHA;

  const formatKey = (k: string) => (!isNumeric && isUpper ? k.toUpperCase() : k);

  const keyClass =
    'h-[76px] rounded-[4px] bg-[#2D2F33] hover:bg-[#3A3D42] active:bg-[#4B4F56] border border-[#191B1E] text-white text-[24px] font-normal flex items-center justify-center transition-colors select-none cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Service screen password"
      className="absolute inset-0 z-[55] bg-[#0B0D10] flex flex-col justify-between select-none overflow-hidden"
    >
      {/* Top Bar: Title + White Input Field + Eye Toggle */}
      <div className="px-2 pt-2 pb-1.5 flex flex-col shrink-0">
        <div className="text-[19px] font-semibold tracking-tight text-white leading-tight mb-1.5 px-1">
          Service screen password
        </div>

        <div className="flex items-stretch h-[60px] bg-white rounded-[3px] overflow-hidden border border-[#2C3138] shadow-inner">
          <div className="relative flex-1 flex items-center px-3">
            <input
              ref={inputRef}
              type={showText ? 'text' : 'password'}
              value={value}
              readOnly
              aria-label="Service command password"
              placeholder="Enter command (e.g. OTPS)"
              className="w-full bg-transparent text-[28px] font-medium tracking-wide text-[#111317] placeholder:text-slate-400 placeholder:text-[20px] placeholder:font-normal focus:outline-none font-mono-tabular"
            />
            {/* Subtle caret indicator */}
            {value.length > 0 && (
              <span
                aria-hidden="true"
                className="sr-only"
              >
                cursor {cursorPos}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowText((prev) => !prev)}
            aria-label={showText ? 'Hide password' : 'Show password'}
            title={showText ? 'Hide text' : 'Show text'}
            className="w-[62px] bg-[#1D2024] hover:bg-[#2A2E34] text-white flex items-center justify-center border-l border-[#373C44] transition-colors cursor-pointer shrink-0"
          >
            {showText ? (
              <Eye className="w-6 h-6 text-slate-200" strokeWidth={1.9} />
            ) : (
              <EyeOff className="w-6 h-6 text-slate-300" strokeWidth={1.9} />
            )}
          </button>
        </div>

        {/* Inline error feedback bar */}
        <div className="min-h-[24px] px-1 flex items-center">
          {errorMessage ? (
            <span className="text-[13px] font-medium text-[#FCA5A5]">
              {errorMessage}
            </span>
          ) : (
            <span className="text-[12px] text-slate-500">
              {onCommandRefill
                ? 'Enter OTPS for Service Mode or REFILL for Coolant refill procedure.'
                : 'Enter OTPS and tap the green checkmark to open Service Mode.'}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Dark QWERTY On-Screen Keyboard (matches Fotona screenshot) */}
      <div className="flex-1 bg-[#050608] px-1.5 pt-2 pb-1.5 flex flex-col justify-end gap-[7px]">
        {/* Row 1: q-p + Backspace */}
        <div className="grid grid-cols-11 gap-[6px]">
          {row1.map((k) => {
            const ch = formatKey(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => insertText(ch)}
                className={keyClass}
              >
                {ch}
              </button>
            );
          })}
          <button
            type="button"
            aria-label="Backspace"
            onClick={handleBackspace}
            className="h-[76px] rounded-[4px] bg-[#1E2024] hover:bg-[#2D3036] active:bg-[#3B3F46] border border-[#141619] text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Delete className="w-6 h-6" strokeWidth={1.8} />
          </button>
        </div>

        {/* Row 2: a-l + Green Confirm Checkmark */}
        <div className="flex items-stretch gap-[6px] pl-[30px]">
          <div className="grid grid-cols-9 gap-[6px] flex-1">
            {row2.map((k) => {
              const ch = formatKey(k);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => insertText(ch)}
                  className={keyClass}
                >
                  {ch}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            aria-label="Confirm service command"
            onClick={handleSubmit}
            className="w-[144px] h-[76px] rounded-[4px] bg-[#1A201B] hover:bg-[#1E2B20] active:bg-[#243928] border border-[#142016] text-[#16A34A] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Check className="w-9 h-9" strokeWidth={3} />
          </button>
        </div>

        {/* Row 3: Shift + z-m + , + Shift */}
        <div className="flex items-stretch gap-[6px]">
          <button
            type="button"
            aria-label="Toggle uppercase"
            aria-pressed={isUpper}
            onClick={() => setIsUpper((prev) => !prev)}
            className={`w-[86px] h-[76px] rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isUpper && !isNumeric
                ? 'bg-[#3C414A] border-[#64748B] text-white'
                : 'bg-[#1E2024] hover:bg-[#2D3036] border-[#141619] text-slate-200'
            }`}
          >
            <ArrowUp className="w-6 h-6" strokeWidth={2.2} />
          </button>

          <div className="grid grid-cols-8 gap-[6px] flex-1">
            {row3.map((k) => {
              const ch = formatKey(k);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => insertText(ch)}
                  className={keyClass}
                >
                  {ch}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Toggle uppercase right"
            aria-pressed={isUpper}
            onClick={() => setIsUpper((prev) => !prev)}
            className={`w-[86px] h-[76px] rounded-[4px] border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isUpper && !isNumeric
                ? 'bg-[#3C414A] border-[#64748B] text-white'
                : 'bg-[#1E2024] hover:bg-[#2D3036] border-[#141619] text-slate-200'
            }`}
          >
            <ArrowUp className="w-6 h-6" strokeWidth={2.2} />
          </button>
        </div>

        {/* Row 4: &123 | Globe | Space | ' | ← | → | Red Cancel X */}
        <div className="flex items-stretch gap-[6px]">
          <button
            type="button"
            onClick={() => setIsNumeric((prev) => !prev)}
            className={`w-[86px] h-[76px] rounded-[4px] border text-[18px] font-medium flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isNumeric
                ? 'bg-[#3C414A] border-[#64748B] text-white'
                : 'bg-[#1E2024] hover:bg-[#2D3036] border-[#141619] text-slate-200'
            }`}
          >
            {isNumeric ? 'ABC' : '&123'}
          </button>

          <button
            type="button"
            aria-label="Keyboard language"
            onClick={() => setErrorMessage('English layout active.')}
            className="w-[86px] h-[76px] rounded-[4px] bg-[#1E2024] hover:bg-[#2D3036] border border-[#141619] text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Globe className="w-6 h-6" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            aria-label="Space"
            onClick={() => insertText(' ')}
            className="flex-1 h-[76px] rounded-[4px] bg-[#2D2F33] hover:bg-[#3A3D42] active:bg-[#4B4F56] border border-[#191B1E] text-slate-400 text-[15px] flex items-center justify-center transition-colors cursor-pointer"
          />

          <button
            type="button"
            onClick={() => insertText("'")}
            className="w-[76px] h-[76px] rounded-[4px] bg-[#2D2F33] hover:bg-[#3A3D42] border border-[#191B1E] text-white text-[24px] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            &apos;
          </button>

          <button
            type="button"
            aria-label="Cursor left"
            onClick={() => handleMoveCursor(-1)}
            className="w-[76px] h-[76px] rounded-[4px] bg-[#1E2024] hover:bg-[#2D3036] border border-[#141619] text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-6 h-6" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            aria-label="Cursor right"
            onClick={() => handleMoveCursor(1)}
            className="w-[76px] h-[76px] rounded-[4px] bg-[#1E2024] hover:bg-[#2D3036] border border-[#141619] text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ArrowRight className="w-6 h-6" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            aria-label="Cancel service password"
            onClick={onClose}
            className="w-[100px] h-[76px] rounded-[4px] bg-[#241616] hover:bg-[#331B1B] active:bg-[#472222] border border-[#2C1414] text-[#DC2626] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-8 h-8" strokeWidth={3} />
          </button>
        </div>
      </div>
    </div>
  );
};
