import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { PowerButtonIcon } from './icons';
import { ClassicRasterImage } from './ClassicRasterImage';
import { CommandCodeDialog } from './CommandCodeDialog';
import { ClassicConsoleController } from './useClassicConsole';

interface SplashScreenProps {
  ctrl: ClassicConsoleController;
}

const COMMAND_HOLD_MS = 900;

export const SplashScreen: React.FC<SplashScreenProps> = ({ ctrl }) => {
  const { consoleSettings, assetOverrides, playBootChime, playTone, setScreen } = ctrl;
  const [showCommandDialog, setShowCommandDialog] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const holdTriggeredRef = useRef<boolean>(false);

  const cancelHold = () => {
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
      }
    };
  }, []);

  const handlePowerPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (showCommandDialog) return;
    e.preventDefault();
    holdTriggeredRef.current = false;
    holdStartRef.current = performance.now();
    const tick = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const ratio = Math.min(1, elapsed / COMMAND_HOLD_MS);
      setHoldProgress(ratio);
      if (ratio >= 1) {
        holdTriggeredRef.current = true;
        cancelHold();
        playTone(1040, 0.04, 0.05);
        setShowCommandDialog(true);
        return;
      }
      holdRafRef.current = window.requestAnimationFrame(tick);
    };
    holdRafRef.current = window.requestAnimationFrame(tick);
  };

  const handlePowerOn = () => {
    if (holdTriggeredRef.current) {
      holdTriggeredRef.current = false;
      return;
    }
    playBootChime();
    setScreen('categories');
  };

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-8 select-none overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #c9d3e3 0%, #b2bfd4 52%, #9aa7bd 100%)',
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* Top spacer */}
      <div className="h-3" />

      {/* Center White Card */}
      <div className="mx-auto w-[620px] bg-white rounded-[18px] border border-slate-400/80 shadow-[0_8px_24px_rgba(30,41,59,0.22)] overflow-hidden">
        <div className="px-10 pt-8 pb-6 flex flex-col items-center justify-center bg-white">
          <ClassicRasterImage
            assetKey="fotona_logo"
            overrides={assetOverrides}
            alt="Fotona — choose perfection"
            className="max-h-[115px] w-auto object-contain"
            fallback={
              <div className="flex flex-col items-center py-3">
                <div className="text-[64px] font-serif tracking-tight text-slate-900 leading-none flex items-start">
                  <span>Fotona</span>
                  <span className="inline-block w-4 h-4 rounded-full bg-[#dc2626] -ml-1 mt-1" />
                </div>
                <div className="text-sm tracking-wide text-slate-500 mt-1">
                  Ultra Performance Lasers
                </div>
              </div>
            }
          />
          <div className="mt-2 text-[15px] italic tracking-wide text-slate-600">
            choose perfection
          </div>
        </div>

        {/* Full-width red glossy model bar */}
        <div
          className="w-full py-3.5 px-6 text-center border-t border-red-900/40"
          style={{
            background:
              'linear-gradient(180deg, #e53935 0%, #c62828 48%, #9b1616 52%, #b71c1c 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
          }}
        >
          <span className="text-[28px] font-bold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
            {consoleSettings.modelBarText || 'LightWalker NE'}
          </span>
        </div>
      </div>

      {/* Prompt Text & Bottom-Right Power Button */}
      <div className="relative flex items-center justify-center pb-6">
        <p className="text-[22px] font-bold text-[#c62828] tracking-wide drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]">
          Press the ON button
        </p>

        <motion.button
          type="button"
          aria-label="Power on (press and hold for command code)"
          title="Click to power on · Press & hold for Command Code"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          onPointerDown={handlePowerPointerDown}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onPointerCancel={cancelHold}
          onClick={handlePowerOn}
          className="absolute right-2 -bottom-1 rounded-full p-1 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-red-400/60 hover:drop-shadow-[0_0_16px_rgba(220,38,38,0.65)] transition-shadow touch-none"
        >
          <PowerButtonIcon size={96} title="Power ON" />
          {holdProgress > 0 && (
            <svg
              viewBox="0 0 108 108"
              className="absolute -inset-0.5 w-[108px] h-[108px] -rotate-90 pointer-events-none"
              aria-hidden="true"
            >
              <circle
                cx="54"
                cy="54"
                r="49"
                fill="none"
                stroke="#1565c0"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 49}
                strokeDashoffset={2 * Math.PI * 49 * (1 - holdProgress)}
              />
            </svg>
          )}
        </motion.button>
      </div>

      {showCommandDialog && (
        <CommandCodeDialog
          onClose={() => setShowCommandDialog(false)}
          onPlayKeyTone={playTone}
        />
      )}
    </div>
  );
};
