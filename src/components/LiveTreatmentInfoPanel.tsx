import React, { useEffect, useRef, useState } from 'react';
import { HandpieceSpec, PulseMode, Wavelength } from '../types/laser';

export interface LiveTreatmentSessionRecord {
  id: number;
  pulses: number;
  joules: number;
}

/**
 * Live Treatment Info is available in READY state for:
 * PS04, R15, R16, R17, MarcCo (incl. MarC-S/M/L shortCodes on SkyPulse), and R30-A (R30A).
 */
export function isLiveTreatmentInfoHandpiece(
  handpiece: HandpieceSpec | null | undefined
): boolean {
  if (!handpiece) return false;
  const combined = `${handpiece.id} ${handpiece.shortCode}`
    .toUpperCase()
    .replace(/\s+/g, '');
  if (combined.includes('PS04')) return true;
  if (combined.includes('R15')) return true;
  if (combined.includes('R16')) return true;
  if (combined.includes('R17')) return true;
  if (combined.includes('MARCCO') || combined.includes('MARC-')) return true;
  if (combined.includes('R30-A') || combined.includes('R30A')) return true;
  return false;
}

function formatStopwatch(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function useLiveTreatmentSession(
  isReady: boolean,
  isFiring: boolean,
  pulseCount: number,
  cumulativeEnergyJ: number
) {
  const [history, setHistory] = useState<LiveTreatmentSessionRecord[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [stopwatchActive, setStopwatchActive] = useState(false);

  const baselineRef = useRef<{ pulses: number; energyJ: number } | null>(null);
  const wasReadyRef = useRef(false);
  const nextIdRef = useRef(1);
  const latestTotalsRef = useRef({ pulseCount, cumulativeEnergyJ });
  latestTotalsRef.current = { pulseCount, cumulativeEnergyJ };

  // Enter / exit READY tracking & commit last 4 stored sessions
  useEffect(() => {
    if (isReady && !wasReadyRef.current) {
      baselineRef.current = {
        pulses: latestTotalsRef.current.pulseCount,
        energyJ: latestTotalsRef.current.cumulativeEnergyJ,
      };
      setElapsedSec(0);
      setStopwatchActive(false);
    } else if (!isReady && wasReadyRef.current) {
      const base = baselineRef.current;
      if (base) {
        const sessionPulses = Math.max(
          0,
          latestTotalsRef.current.pulseCount - base.pulses
        );
        const sessionJoules = Math.max(
          0,
          latestTotalsRef.current.cumulativeEnergyJ - base.energyJ
        );
        if (sessionPulses > 0) {
          const rec: LiveTreatmentSessionRecord = {
            id: nextIdRef.current++,
            pulses: sessionPulses,
            joules: sessionJoules,
          };
          setHistory((prev) => [rec, ...prev].slice(0, 4));
        }
      }
      baselineRef.current = null;
      setElapsedSec(0);
      setStopwatchActive(false);
    }
    wasReadyRef.current = isReady;
  }, [isReady]);

  const livePulses =
    isReady && baselineRef.current
      ? Math.max(0, pulseCount - baselineRef.current.pulses)
      : 0;
  const liveEnergyJ =
    isReady && baselineRef.current
      ? Math.max(0, cumulativeEnergyJ - baselineRef.current.energyJ)
      : 0;

  // Start stopwatch on first pulse or footswitch activation during READY
  useEffect(() => {
    if (!isReady) return;
    if ((isFiring || livePulses > 0) && !stopwatchActive) {
      setStopwatchActive(true);
    }
  }, [isReady, isFiring, livePulses, stopwatchActive]);

  useEffect(() => {
    if (!isReady || !stopwatchActive) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isReady, stopwatchActive]);

  return {
    livePulses,
    liveEnergyJ,
    elapsedSec,
    history,
  };
}

interface LiveTreatmentInfoPanelProps {
  wavelength: Wavelength;
  handpieceShortCode: string;
  pulseMode: PulseMode;
  livePulses: number;
  liveEnergyJ: number;
  elapsedSec: number;
  history: LiveTreatmentSessionRecord[];
  onTopPullPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onTopPullPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onTopPullPointerUp?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onTopPullPointerCancel?: () => void;
}

export const LiveTreatmentInfoPanel: React.FC<LiveTreatmentInfoPanelProps> = ({
  wavelength,
  handpieceShortCode,
  pulseMode,
  livePulses,
  liveEnergyJ,
  elapsedSec,
  history,
  onTopPullPointerDown,
  onTopPullPointerMove,
  onTopPullPointerUp,
  onTopPullPointerCancel,
}) => {
  const wlLabel = wavelength === 'Er:YAG' ? '2940' : '1064';
  const energyDisplay =
    liveEnergyJ === 0 ? '0.000' : liveEnergyJ.toFixed(2);

  return (
    <div
      aria-label="Live Treatment Info"
      className="absolute top-0 left-0 right-0 h-[342px] bg-black text-white z-[15] pointer-events-auto select-none"
    >
      {/* Subtle top-edge pull gesture strip so System Settings remains reachable */}
      {onTopPullPointerDown && (
        <div
          onPointerDown={onTopPullPointerDown}
          onPointerMove={onTopPullPointerMove}
          onPointerUp={onTopPullPointerUp}
          onPointerCancel={onTopPullPointerCancel}
          title="Drag down for System Settings"
          className="absolute top-0 left-[300px] right-[300px] h-[24px] pointer-events-auto touch-none cursor-ns-resize z-30"
        />
      )}

      {/* Top-center: Laser source and selected parameters */}
      <div className="absolute top-[22px] left-1/2 -translate-x-1/2 text-[17px] font-medium tracking-[0.03em] text-white/95 whitespace-nowrap">
        {wlLabel} <span className="text-white/55 mx-1">|</span> {handpieceShortCode}{' '}
        <span className="text-white/55 mx-1">|</span> {pulseMode}
      </div>

      {/* Top-left: Logger — last 4 stored sessions (or placeholder dashes) */}
      <div className="absolute top-[20px] left-[28px] w-[260px] flex flex-col gap-5">
        {history.length === 0 ? (
          <div className="text-[15px] leading-[1.35] text-white/75 font-screen-tabular">
            <div>-- pulses</div>
            <div>-- Joules</div>
          </div>
        ) : (
          history.map((rec) => (
            <div
              key={rec.id}
              className="text-[15px] leading-[1.3] text-white/85 font-screen-tabular"
            >
              <div>{rec.pulses} pulses</div>
              <div>{rec.joules.toFixed(2)} Joules</div>
            </div>
          ))
        )}
      </div>

      {/* Right column: Stopwatch, Delivered laser pulses, Delivered cumulative energy */}
      <div className="absolute top-[18px] right-[32px] w-[265px] flex flex-col items-center text-center">
        {/* Stopwatch */}
        <div className="flex flex-col items-center">
          <span className="text-[38px] font-screen-tabular font-normal leading-none tracking-tight text-white">
            {formatStopwatch(elapsedSec)}
          </span>
          <span className="text-[11px] text-white/60 tracking-wide mt-1">
            time
          </span>
        </div>

        {/* Delivered laser pulses */}
        <div className="flex flex-col items-center mt-6">
          <span className="text-[54px] font-screen-tabular font-normal leading-none tracking-tight text-white">
            {livePulses}
          </span>
          <span className="text-[12px] text-white/60 tracking-wide mt-1">
            pulses
          </span>
        </div>

        {/* Delivered cumulative energy */}
        <div className="flex flex-col items-center mt-5">
          <span className="text-[50px] font-screen-tabular font-normal leading-none tracking-tight text-white">
            {energyDisplay}
          </span>
          <span className="text-[12px] text-white/60 tracking-wide mt-1">
            Joules
          </span>
        </div>
      </div>
    </div>
  );
};
