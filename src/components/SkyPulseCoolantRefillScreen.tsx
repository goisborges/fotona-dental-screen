import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

interface SkyPulseCoolantRefillScreenProps {
  onClose: () => void;
}

type RefillPhase = 'instructions' | 'filling' | 'done';

/**
 * SkyPulse® "Coolant refill procedure" guided screen matching the real
 * hardware touchscreen photo (accessed via gear icon → "refill" command).
 */
export const SkyPulseCoolantRefillScreen: React.FC<
  SkyPulseCoolantRefillScreenProps
> = ({ onClose }) => {
  const [phase, setPhase] = useState<RefillPhase>('instructions');
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimer();
  }, []);

  const handleStart = () => {
    clearTimer();
    setProgress(0);
    setPhase('filling');
    timerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        const next = Math.min(100, prev + 4);
        if (next >= 100) {
          clearTimer();
          setPhase('done');
        }
        return next;
      });
    }, 120);
  };

  const handleCancelFill = () => {
    clearTimer();
    setProgress(0);
    setPhase('instructions');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Coolant refill procedure"
      className="absolute inset-0 z-[55] bg-[#F4F5F3] flex flex-col select-none overflow-hidden text-[#33363B]"
    >
      {/* Top Charcoal Header Bar (matches SkyPulse photo) */}
      <div
        className="h-[58px] shrink-0 px-6 flex items-center justify-between text-white border-b border-[#3F4140]"
        style={{
          background:
            'linear-gradient(180deg, #6B6C6A 0%, #585A58 60%, #4C4E4C 100%)',
        }}
      >
        <h2 className="text-[28px] font-medium tracking-[-0.01em] leading-none text-[#F8F9F7]">
          Coolant refill procedure
        </h2>
        <button
          type="button"
          onClick={() => {
            clearTimer();
            onClose();
          }}
          aria-label="Close coolant refill procedure"
          title="Close"
          className="w-[38px] h-[38px] rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
        >
          <X className="w-6 h-6" strokeWidth={2.2} />
        </button>
      </div>

      {/* Main Content Body */}
      <div className="flex-1 min-h-0 px-7 pt-5 pb-6 flex flex-col justify-between bg-[#F4F5F3]">
        {/* 6 Numbered Steps (exact wording & red/green highlights from photo) */}
        <ol className="space-y-3 text-[17.5px] leading-[1.35] font-normal text-[#3B3E42] tracking-[-0.005em]">
          <li>
            1. In case of device with detachable laser modules, make sure a module is attached.
          </li>
          <li>
            2. Connect the supplied water bag to the{' '}
            <span className="text-[#DC2626] font-medium">red</span> connector on the back of device.
          </li>
          <li>
            3. Connect the outlet tubing marked with{' '}
            <span className="text-[#16A34A] font-medium">green</span> color to the{' '}
            <span className="text-[#16A34A] font-medium">green</span> connector on the back of device.
          </li>
          <li>
            4. Insert the loose end of the outlet tubing into an empty container. Some water will flow out of this tubing during the refill process.
          </li>
          <li>
            5. Raise the water bag above the device. Wait until water comes out the outlet tubing.
          </li>
          <li>
            6. Press the »Start« button below to fill up the device using the pump and follow on-screen instructions.
          </li>
        </ol>

        {/* Bottom Area: Real Connector Photo (left) + Start / Progress Control (right) */}
        <div className="flex items-center mt-3">
          <div className="w-[292px] h-[310px] shrink-0 overflow-hidden bg-[#E5E7E4] border border-[#D4D7D4] shadow-xs">
            <img
              src="/assets/aistudio/skypulse_coolant_connectors.jpg"
              alt="Rear coolant connectors showing green outlet tubing and red water bag tubing"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 flex flex-col items-center justify-center px-8">
            {phase === 'instructions' && (
              <button
                type="button"
                onClick={handleStart}
                className="w-[162px] h-[54px] rounded-[2px] border border-[#D3D7DA] bg-[#F7F8F7] hover:bg-[#ECEFED] active:bg-[#E1E5E2] text-[18px] font-normal text-[#33363B] shadow-[0_1px_1px_rgba(0,0,0,0.04)] transition-colors cursor-pointer"
              >
                Start
              </button>
            )}

            {phase === 'filling' && (
              <div className="w-full max-w-[340px] flex flex-col items-center gap-4">
                <div className="text-[17px] font-medium text-[#2C3238]">
                  Filling coolant reservoir... ({progress}%)
                </div>
                <div className="w-full h-[10px] rounded-full bg-[#DCE0DD] overflow-hidden border border-[#C7CCC8]">
                  <div
                    className="h-full bg-[#16A34A] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="text-[13px] text-[#64748B] text-center">
                  Simulated refill pump running. Keep the water bag raised above the device.
                </div>
                <button
                  type="button"
                  onClick={handleCancelFill}
                  className="w-[136px] h-[44px] rounded-[2px] border border-[#CBD0D4] bg-white hover:bg-[#F1F3F2] text-[15px] font-medium text-[#334155] cursor-pointer"
                >
                  Stop
                </button>
              </div>
            )}

            {phase === 'done' && (
              <div className="w-full max-w-[360px] flex flex-col items-center gap-3 text-center">
                <CheckCircle2 className="w-11 h-11 text-[#16A34A]" strokeWidth={1.8} />
                <div className="text-[19px] font-medium text-[#1E293B]">
                  Coolant refill complete (simulated)
                </div>
                <div className="text-[13.5px] text-[#64748B]">
                  Disconnect the outlet tubing and water bag before resuming normal operation.
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 w-[154px] h-[48px] rounded-[2px] border border-[#B8BEC2] bg-white hover:bg-[#ECEFED] text-[16px] font-medium text-[#1E293B] cursor-pointer"
                >
                  Finish
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
