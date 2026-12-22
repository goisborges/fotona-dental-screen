import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Zap } from 'lucide-react';
import { PulseMode } from '../types/laser';
import { ClassicHoldButton } from './ClassicHoldButton';
import { ClassicRasterImage } from './ClassicRasterImage';
import { formatDecimalComma } from './classicRanges';
import {
  AblativeEffectIcon,
  AirFlowIcon,
  ClassicOpenFolderIcon,
  ClassicSaveFloppyIcon,
  DurationClockIcon,
  FluenceIcon,
  FrequencyIcon,
  LaserEnergyIcon,
  SpotSizeIcon,
  ThermalEffectIcon,
  WaterFlowIcon,
} from './icons';
import {
  ClassicHandpieceOption,
  SelectHandpieceDialog,
} from './SelectHandpieceDialog';
import { ClassicConsoleController } from './useClassicConsole';

interface TreatmentScreenProps {
  ctrl: ClassicConsoleController;
}

const ER_STANDARD_TABS: PulseMode[] = ['SSP', 'MSP', 'SP', 'LP', 'VLP'];
const ND_STANDARD_TABS: PulseMode[] = ['MSP', 'SP', 'VLP'];

function SplitStepButtons({
  onDecrement,
  onIncrement,
  minusLabel,
  plusLabel,
  disabled = false,
  className = 'w-full h-[42px]',
}: {
  onDecrement: () => void;
  onIncrement: () => void;
  minusLabel: string;
  plusLabel: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`${className} grid grid-cols-2 rounded-[3px] overflow-hidden border border-[#5b6f8d] shadow-[0_1px_2px_rgba(15,23,42,0.18)]`}
    >
      <ClassicHoldButton
        onStep={onDecrement}
        disabled={disabled}
        ariaLabel={minusLabel}
        className="flex items-center justify-center text-[26px] font-semibold text-slate-900 disabled:opacity-40 active:brightness-95 cursor-pointer"
      >
        <span
          className="w-full h-full flex items-center justify-center leading-none"
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #e4ebf4 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.92)',
          }}
        >
          -
        </span>
      </ClassicHoldButton>
      <ClassicHoldButton
        onStep={onIncrement}
        disabled={disabled}
        ariaLabel={plusLabel}
        className="flex items-center justify-center text-[26px] font-semibold text-slate-900 border-l-2 border-dotted border-slate-500/85 disabled:opacity-40 active:brightness-95 cursor-pointer"
      >
        <span
          className="w-full h-full flex items-center justify-center leading-none"
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #e4ebf4 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.92)',
          }}
        >
          +
        </span>
      </ClassicHoldButton>
    </div>
  );
}

function HoldToggleSettingValue({
  value,
  enabled,
  ariaLabel,
  title,
  onToggleHold,
}: {
  value: number | string;
  enabled: boolean;
  ariaLabel: string;
  title: string;
  onToggleHold: () => void;
}) {
  const holdTimerRef = useRef<number | null>(null);
  const toggleRef = useRef(onToggleHold);
  toggleRef.current = onToggleHold;

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => clearHoldTimer, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    clearHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      toggleRef.current();
    }, 450);
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={!enabled}
      title={title}
      onPointerDown={handlePointerDown}
      onPointerUp={clearHoldTimer}
      onPointerLeave={clearHoldTimer}
      onPointerCancel={clearHoldTimer}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleRef.current();
        }
      }}
      className={`text-[54px] font-bold leading-none font-mono-tabular mt-0.5 mb-2 px-4 rounded cursor-pointer select-none transition-colors active:scale-[0.98] ${
        enabled ? 'text-slate-950' : 'text-slate-400'
      }`}
    >
      {value}
    </button>
  );
}

export const TreatmentScreen: React.FC<TreatmentScreenProps> = ({ ctrl }) => {
  const {
    consoleSettings,
    setConsoleSettings,
    assetOverrides,
    treatment,
    activeRule,
    isReady,
    isFiring,
    sessionEnergyJ,
    handpieces,
    switchWavelength,
    updateTreatmentWithClamp,
    toggleReady,
    shutdownUnit,
    setFootPedalPressed,
    saveCurrentToFavourites,
    setScreen,
    playTone,
  } = ctrl;

  const [shutdownProgress, setShutdownProgress] = useState(0);
  const [showHandpieceDialog, setShowHandpieceDialog] = useState(false);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const holdTriggeredRef = useRef<boolean>(false);

  const cancelShutdownHold = () => {
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setShutdownProgress(0);
  };

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
      }
    };
  }, []);

  const handleStandbyPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    holdTriggeredRef.current = false;
    if (isReady) {
      toggleReady(false);
    }
    holdStartRef.current = performance.now();
    const HOLD_MS = 1200;

    const tick = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const pct = Math.min(1, elapsed / HOLD_MS);
      setShutdownProgress(pct);
      if (pct >= 1) {
        holdTriggeredRef.current = true;
        cancelShutdownHold();
        shutdownUnit();
        return;
      }
      holdRafRef.current = window.requestAnimationFrame(tick);
    };

    cancelShutdownHold();
    holdRafRef.current = window.requestAnimationFrame(tick);
  };

  const isEr = treatment.wavelength === 'Er:YAG';
  const activeHp = handpieces.find(
    (h) =>
      h.shortCode.toUpperCase() === treatment.handpieceCode.toUpperCase() ||
      h.id.toUpperCase() === treatment.handpieceCode.toUpperCase()
  );

  // Compute dial proportions (30 LEDs clockwise from bottom-left 135deg to 405deg)
  const powerRatio = Math.min(
    1,
    Math.max(0, treatment.powerW / Math.max(0.1, activeRule.maxPowerW))
  );
  const litDotCount = Math.round(powerRatio * 30);
  const ndMarkerIndex = Math.min(29, Math.max(0, Math.round(powerRatio * 29)));

  // TeGI 5-dot arc: Left = Thermal (index 4), Right = Ablative (index 0)
  const activeTegiDotLeftToRight = Math.min(4, Math.max(0, 4 - treatment.tegiIndex));

  const adjustEnergyOrFluence = (deltaSign: 1 | -1) => {
    playTone(920, 0.025, 0.04);
    updateTreatmentWithClamp((prev) => {
      if (prev.metric === 'J/cm2' && prev.fluenceJcm2 !== undefined) {
        const step = activeRule.stepFluenceJcm2 ?? 0.5;
        return {
          ...prev,
          fluenceJcm2: Number((prev.fluenceJcm2 + deltaSign * step).toFixed(1)),
        };
      }
      const step = activeRule.stepEnergyMj || 10;
      return {
        ...prev,
        energyMj: prev.energyMj + deltaSign * step,
      };
    });
  };

  const adjustFrequency = (deltaSign: 1 | -1) => {
    playTone(980, 0.025, 0.04);
    const step = activeRule.stepFreqHz || 1;
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      frequencyHz: Number((prev.frequencyHz + deltaSign * step).toFixed(1)),
    }));
  };

  const adjustNdPower = (deltaSign: 1 | -1) => {
    playTone(960, 0.025, 0.04);
    const step = activeRule.stepPowerW || 0.25;
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      powerW: Number((prev.powerW + deltaSign * step).toFixed(2)),
    }));
  };

  const adjustErPower = (deltaSign: 1 | -1) => {
    playTone(960, 0.025, 0.04);
    updateTreatmentWithClamp((prev) => {
      const freqStep = activeRule.stepFreqHz || 1;
      const energyStep = activeRule.stepEnergyMj || 10;
      const nextFreq = Number((prev.frequencyHz + deltaSign * freqStep).toFixed(1));
      const freqAtBound =
        deltaSign > 0
          ? prev.frequencyHz >= activeRule.maxFreqHz
          : prev.frequencyHz <= activeRule.minFreqHz;
      if (!freqAtBound) {
        return { ...prev, frequencyHz: nextFreq };
      }
      return {
        ...prev,
        energyMj: prev.energyMj + deltaSign * energyStep,
      };
    });
  };

  const adjustWater = (deltaSign: 1 | -1) => {
    playTone(840, 0.02, 0.03);
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      waterLevel: prev.waterLevel + deltaSign,
      waterEnabled: true,
    }));
  };

  const adjustAir = (deltaSign: 1 | -1) => {
    playTone(860, 0.02, 0.03);
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      airLevel: prev.airLevel + deltaSign,
      airEnabled: true,
    }));
  };

  const toggleWaterEnabled = () => {
    const nextEnabled = !treatment.waterEnabled;
    playTone(nextEnabled ? 920 : 620, 0.05, 0.05);
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      waterEnabled: !prev.waterEnabled,
    }));
  };

  const toggleAirEnabled = () => {
    const nextEnabled = !treatment.airEnabled;
    playTone(nextEnabled ? 920 : 620, 0.05, 0.05);
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      airEnabled: !prev.airEnabled,
    }));
  };

  const adjustTimer = (deltaSign: 1 | -1) => {
    playTone(880, 0.02, 0.03);
    const step = activeRule.stepTimeSec ?? 5;
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      timerSec: prev.timerSec + deltaSign * step,
    }));
  };

  const selectPulseMode = (mode: PulseMode) => {
    playTone(1040, 0.03, 0.05);
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      pulseMode: mode,
      isMaxTag: false,
    }));
  };

  const toggleMaxTag = () => {
    playTone(1080, 0.03, 0.05);
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      pulseMode: 'SSP',
      isMaxTag: !prev.isMaxTag,
      energyMj: !prev.isMaxTag ? Math.max(prev.energyMj, 300) : prev.energyMj,
    }));
  };

  const toggleFluenceMode = () => {
    if (!isEr) return;
    updateTreatmentWithClamp((prev) => {
      if (prev.metric === 'J/cm2') {
        return { ...prev, metric: 'mJ' };
      }
      const spotMm = activeHp?.spotDiameterMm ?? 7;
      const areaCm2 = Math.PI * Math.pow(spotMm / 20, 2);
      const fl = prev.fluenceJcm2 ?? Number((prev.energyMj / (areaCm2 * 1000)).toFixed(1));
      return { ...prev, metric: 'J/cm2', fluenceJcm2: fl };
    });
  };

  const isSpecialErMode =
    isEr &&
    (treatment.pulseMode === 'R-SWEEPS' ||
      treatment.pulseMode === 'SMOOTH' ||
      treatment.pulseMode === 'USP');

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between select-none overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #c9d3e3 0%, #b2bfd4 52%, #9aa7bd 100%)',
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* TOP BAR: Edge-to-edge metallic bar split into 3 equal 1/3 columns */}
      <div
        className="w-full h-[54px] grid grid-cols-3 items-center shrink-0 border-b border-[#5b6f8d]"
        style={{
          background:
            'linear-gradient(180deg, #b8c7dc 0%, #e4ecf6 36%, #b2c2d8 78%, #8599b5 100%)',
          boxShadow:
            'inset 0 1px 0 rgba(255,255,255,0.85), 0 2px 4px rgba(15,23,42,0.2)',
        }}
      >
        {/* Column 1 (1/3 width): Er | Nd Wavelength Toggle */}
        <div className="h-full px-4 flex items-center justify-center border-r-2 border-dotted border-slate-700/80">
          <div
            className="w-full h-[38px] grid grid-cols-2 rounded-[2px] overflow-hidden border border-[#475569]"
            style={{
              boxShadow:
                'inset 0 1px 1px rgba(0,0,0,0.3), 0 1px 0 rgba(255,255,255,0.85)',
            }}
          >
            <button
              type="button"
              onClick={() => switchWavelength('Er:YAG')}
              className={`h-full flex items-center justify-center text-[21px] font-normal tracking-wide transition-colors cursor-pointer ${
                isEr
                  ? 'text-[#eab308]'
                  : 'text-slate-800 hover:brightness-95'
              }`}
              style={{
                background: isEr
                  ? 'linear-gradient(180deg, #1b1b1b 0%, #050505 100%)'
                  : 'linear-gradient(180deg, #ffffff 0%, #e2e8f0 100%)',
              }}
            >
              Er
            </button>
            <button
              type="button"
              onClick={() => switchWavelength('Nd:YAG')}
              className={`h-full flex items-center justify-center text-[21px] font-normal tracking-wide border-l border-[#64748b] transition-colors cursor-pointer ${
                !isEr
                  ? 'text-[#eab308]'
                  : 'text-slate-800 hover:brightness-95'
              }`}
              style={{
                background: !isEr
                  ? 'linear-gradient(180deg, #1b1b1b 0%, #050505 100%)'
                  : 'linear-gradient(180deg, #ffffff 0%, #e2e8f0 100%)',
              }}
            >
              Nd
            </button>
          </div>
        </div>

        {/* Column 2 (1/3 width): Folder | ? Help Sphere | Save Memory */}
        <div className="h-full px-5 flex items-center justify-between border-r-2 border-dotted border-slate-700/80">
          <button
            type="button"
            aria-label="Open procedure list"
            title="Open procedure"
            onClick={() => setScreen('procedures')}
            className="w-[46px] h-[38px] rounded-[2px] border border-[#4b5e78] flex items-center justify-center active:translate-y-px cursor-pointer"
            style={{
              background:
                'linear-gradient(180deg, #ffffff 0%, #dce4ef 55%, #c5d1e2 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.95), 0 1px 2px rgba(15,23,42,0.2)',
            }}
          >
            <ClassicRasterImage
              assetKey="open_application_folder"
              overrides={assetOverrides}
              alt="Open procedure"
              className="w-7 h-7 object-contain"
              fallback={<ClassicOpenFolderIcon size={28} />}
            />
          </button>

          <button
            type="button"
            aria-label="Symbol help legend"
            title="Help & Icon Legend"
            onClick={() => setScreen('help')}
            className="w-[40px] h-[40px] rounded-full flex items-center justify-center text-[23px] font-semibold text-[#2a4f8d] active:translate-y-px cursor-pointer"
            style={{
              background:
                'radial-gradient(circle at 35% 28%, #ffffff 0%, #dce3ef 44%, #9aa8be 84%, #7d8ca3 100%)',
              boxShadow:
                '0 2px 4px rgba(15,23,42,0.28), inset 0 2px 3px rgba(255,255,255,0.95)',
            }}
          >
            ?
          </button>

          <button
            type="button"
            aria-label="Save into favourites memory"
            title="Save into Favourites"
            onClick={saveCurrentToFavourites}
            className="w-[46px] h-[38px] rounded-[2px] border border-[#4b5e78] flex items-center justify-center active:translate-y-px cursor-pointer"
            style={{
              background:
                'linear-gradient(180deg, #ffffff 0%, #dce4ef 55%, #c5d1e2 100%)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.95), 0 1px 2px rgba(15,23,42,0.2)',
            }}
          >
            <ClassicRasterImage
              assetKey="save_memory"
              overrides={assetOverrides}
              alt="Save memory"
              className="w-7 h-7 object-contain"
              fallback={<ClassicSaveFloppyIcon size={27} />}
            />
          </button>
        </div>

        {/* Column 3 (1/3 width): Active Handpiece Digital Display */}
        <div className="h-full px-4 flex items-center justify-center">
          <motion.button
            type="button"
            onClick={() => setShowHandpieceDialog(true)}
            animate={{ opacity: isFiring ? [1, 0.38, 1] : 1 }}
            transition={
              isFiring ? { duration: 0.4, repeat: Infinity, ease: 'easeInOut' } : undefined
            }
            title="Click to select handpiece"
            className="w-full h-[38px] px-3 rounded-[2px] border border-[#475569] flex items-center justify-center gap-2.5 cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, #1b1b1b 0%, #050505 100%)',
              boxShadow:
                'inset 0 1px 3px rgba(0,0,0,0.85), 0 1px 0 rgba(255,255,255,0.85)',
            }}
          >
            {!isEr && (
              <span className="flex items-center gap-[3px]" aria-hidden="true">
                <span className="w-[4px] h-[17px] bg-[#dc2626] rounded-[1px]" />
                <span className="w-[4px] h-[17px] bg-[#dc2626] rounded-[1px]" />
              </span>
            )}
            <span className="text-[22px] font-medium tracking-wider text-[#eab308] font-mono-tabular leading-none">
              {treatment.handpieceCode}
            </span>
          </motion.button>
        </div>
      </div>

      {/* PADDED WORKSPACE BODY */}
      <div className="flex-1 min-h-0 flex flex-col justify-between px-3.5 pt-1 pb-0">
        {/* Compact Active Procedure Name Strip */}
        <div className="h-[18px] flex items-center justify-center gap-2 px-2 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-700 truncate max-w-[460px]">
            {treatment.procedureName}
          </span>
          {(isSpecialErMode || (!isEr && !ND_STANDARD_TABS.includes(treatment.pulseMode))) && (
            <span className="px-1.5 py-0.5 rounded bg-[#111111] text-[#eab308] text-[10px] font-bold tracking-wide border border-slate-700 shrink-0">
              {treatment.pulseMode}
            </span>
          )}
          {consoleSettings.comfortDisplay && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-900/85 text-white shrink-0">
              {treatment.categoryLabel}
            </span>
          )}
        </div>

      {/* PULSE MODE ROW: Full screen width MAX | SSP..VLP | SWEEPS | QSP */}
      <div className="w-full flex items-center gap-1.5 h-[46px] shrink-0">
        {isEr ? (
          <>
            {/* House-shaped MAX button */}
            <button
              type="button"
              onClick={toggleMaxTag}
              className="relative w-[72px] h-[44px] shrink-0 flex items-center justify-center cursor-pointer active:translate-y-px"
            >
              <svg
                viewBox="0 0 82 48"
                className="absolute inset-0 w-full h-full drop-shadow-[0_1px_1px_rgba(15,23,42,0.28)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="lwMaxInactive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="55%" stopColor="#eef2f8" />
                    <stop offset="100%" stopColor="#cbd5e1" />
                  </linearGradient>
                  <linearGradient id="lwMaxActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1e1e1e" />
                    <stop offset="100%" stopColor="#050505" />
                  </linearGradient>
                </defs>
                <polygon
                  points="41,2 80,15 80,46 2,46 2,15"
                  fill={treatment.isMaxTag ? 'url(#lwMaxActive)' : 'url(#lwMaxInactive)'}
                  stroke="#5b6f8d"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <polyline
                  points="3.5,16 41,3.5 78.5,16"
                  fill="none"
                  stroke={treatment.isMaxTag ? 'rgba(255,255,255,0.2)' : '#ffffff'}
                  strokeWidth="1.1"
                />
              </svg>
              <span
                className={`relative z-10 pt-2 text-[14px] font-bold tracking-wide ${
                  treatment.isMaxTag ? 'text-[#eab308]' : 'text-[#dc2626]'
                }`}
              >
                MAX
              </span>
            </button>

            {/* Segmented SSP | MSP | SP | LP | VLP */}
            <div
              className="flex-1 min-w-0 grid grid-cols-5 rounded-[3px] overflow-hidden border border-[#5b6f8d] h-[36px]"
              style={{
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(15,23,42,0.2)',
              }}
            >
              {ER_STANDARD_TABS.map((mode, idx) => {
                const isActive = treatment.pulseMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => selectPulseMode(mode)}
                    className={`h-full flex items-center justify-center text-[17px] font-normal tracking-wide transition-colors cursor-pointer ${
                      idx > 0 ? 'border-l border-dotted border-slate-500/85' : ''
                    } ${
                      isActive
                        ? 'text-[#eab308]'
                        : 'text-slate-900 hover:brightness-95'
                    }`}
                    style={{
                      background: isActive
                        ? 'linear-gradient(180deg, #1b1b1b 0%, #050505 100%)'
                        : 'linear-gradient(180deg, #ffffff 0%, #e4ebf4 100%)',
                    }}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            {/* Separate SWEEPS mode button between VLP and QSP */}
            <button
              type="button"
              onClick={() => selectPulseMode('SWEEPS')}
              className={`w-[88px] h-[36px] shrink-0 rounded-[3px] border border-[#5b6f8d] flex items-center justify-center text-[16px] font-semibold tracking-tight transition-colors cursor-pointer ${
                treatment.pulseMode === 'SWEEPS' || treatment.pulseMode === 'R-SWEEPS'
                  ? 'text-[#eab308]'
                  : 'text-slate-900 hover:brightness-95'
              }`}
              style={{
                background:
                  treatment.pulseMode === 'SWEEPS' || treatment.pulseMode === 'R-SWEEPS'
                    ? 'linear-gradient(180deg, #1b1b1b 0%, #050505 100%)'
                    : 'linear-gradient(180deg, #ffffff 0%, #e4ebf4 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.45), 0 1px 2px rgba(15,23,42,0.2)',
              }}
            >
              SWEEPS
            </button>

            {/* House-shaped QSP button */}
            <button
              type="button"
              onClick={() => selectPulseMode('QSP')}
              className="relative w-[72px] h-[44px] shrink-0 flex items-center justify-center cursor-pointer active:translate-y-px"
            >
              <svg
                viewBox="0 0 82 48"
                className="absolute inset-0 w-full h-full drop-shadow-[0_1px_1px_rgba(15,23,42,0.28)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="lwQspInactive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="55%" stopColor="#eef2f8" />
                    <stop offset="100%" stopColor="#cbd5e1" />
                  </linearGradient>
                  <linearGradient id="lwQspActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1e1e1e" />
                    <stop offset="100%" stopColor="#050505" />
                  </linearGradient>
                </defs>
                <polygon
                  points="41,2 80,15 80,46 2,46 2,15"
                  fill={
                    treatment.pulseMode === 'QSP'
                      ? 'url(#lwQspActive)'
                      : 'url(#lwQspInactive)'
                  }
                  stroke="#5b6f8d"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <polyline
                  points="3.5,16 41,3.5 78.5,16"
                  fill="none"
                  stroke={
                    treatment.pulseMode === 'QSP' ? 'rgba(255,255,255,0.2)' : '#ffffff'
                  }
                  strokeWidth="1.1"
                />
              </svg>
              <span
                className={`relative z-10 pt-2 text-[14px] font-bold tracking-wide ${
                  treatment.pulseMode === 'QSP' ? 'text-[#eab308]' : 'text-[#991b1b]'
                }`}
              >
                QSP
              </span>
            </button>
          </>
        ) : (
          <div
            className="w-full grid grid-cols-3 rounded-[3px] overflow-hidden border border-[#5b6f8d] h-[36px]"
            style={{
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(15,23,42,0.2)',
            }}
          >
            {ND_STANDARD_TABS.map((mode, idx) => {
              const isActive = treatment.pulseMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => selectPulseMode(mode)}
                  className={`h-full flex items-center justify-center text-[18px] font-normal tracking-wide transition-colors cursor-pointer ${
                    idx > 0 ? 'border-l border-dotted border-slate-500/85' : ''
                  } ${
                    isActive
                      ? 'text-[#eab308]'
                      : 'text-slate-900 hover:brightness-95'
                  }`}
                  style={{
                    background: isActive
                      ? 'linear-gradient(180deg, #1b1b1b 0%, #050505 100%)'
                      : 'linear-gradient(180deg, #ffffff 0%, #e4ebf4 100%)',
                  }}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* MAIN 3-COLUMN INSTRUMENT AREA matching hardware proportions */}
      <div className="flex-1 min-h-0 grid grid-cols-[206px_1fr_206px] items-center gap-2 pt-0.5 pb-1">
        {/* LEFT COLUMN: Energy & Frequency */}
        <div className="h-full flex flex-col justify-center gap-5 items-center pb-5">
          {isEr ? (
            <>
              {/* Energy or Fluence */}
              <div className="w-full flex flex-col items-center">
                <div className="w-full flex items-center justify-between px-1 text-[#2a63c8]">
                  <div className="flex items-center gap-1.5">
                    {treatment.metric === 'J/cm2' ? (
                      <FluenceIcon size={24} className="text-[#2a63c8]" />
                    ) : (
                      <LaserEnergyIcon size={24} className="text-[#2a63c8]" />
                    )}
                    {treatment.metric === 'J/cm2' && activeHp && (
                      <span className="inline-flex items-center gap-0.5 text-[12px] font-bold text-[#2a63c8]">
                        <SpotSizeIcon size={15} />
                        {activeHp.spotDiameterMm}mm
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={toggleFluenceMode}
                    title="Toggle Energy (mJ) / Fluence (J/cm²)"
                    className="text-[20px] font-medium text-[#2a63c8] hover:underline cursor-pointer leading-none"
                  >
                    {treatment.metric === 'J/cm2' ? 'J/cm²' : 'mJ'}
                  </button>
                </div>
                <div className="text-[54px] font-bold leading-none text-slate-950 font-mono-tabular mt-0.5 mb-2">
                  {treatment.metric === 'J/cm2' && treatment.fluenceJcm2 !== undefined
                    ? formatDecimalComma(treatment.fluenceJcm2, 1)
                    : Math.round(treatment.energyMj)}
                </div>
                <SplitStepButtons
                  onDecrement={() => adjustEnergyOrFluence(-1)}
                  onIncrement={() => adjustEnergyOrFluence(1)}
                  minusLabel="Decrease energy"
                  plusLabel="Increase energy"
                />
              </div>

              {/* Frequency */}
              <div className="w-full flex flex-col items-center">
                <div className="w-full flex items-center justify-between px-1 text-[#2a63c8]">
                  <FrequencyIcon size={24} className="text-[#2a63c8]" />
                  <span className="text-[20px] font-medium leading-none">Hz</span>
                </div>
                <div className="text-[54px] font-bold leading-none text-slate-950 font-mono-tabular mt-0.5 mb-2">
                  {Number.isInteger(treatment.frequencyHz)
                    ? treatment.frequencyHz
                    : formatDecimalComma(treatment.frequencyHz, 1)}
                </div>
                <SplitStepButtons
                  onDecrement={() => adjustFrequency(-1)}
                  onIncrement={() => adjustFrequency(1)}
                  minusLabel="Decrease frequency"
                  plusLabel="Increase frequency"
                />
              </div>
            </>
          ) : (
            <>
              {/* Nd:YAG Cumulative Energy Counter */}
              <div className="w-full flex flex-col items-center">
                <div className="w-full flex items-center justify-between px-1 text-[#2a63c8]">
                  <span className="text-[20px] font-extrabold tracking-tight">Σ→</span>
                  <span className="text-[20px] font-medium">J</span>
                </div>
                <div className="text-[52px] font-bold leading-none text-slate-950 font-mono-tabular my-2">
                  {formatDecimalComma(sessionEnergyJ, 1)}
                </div>
                <div className="text-[11px] font-bold text-slate-600 uppercase">
                  Session Delivered
                </div>
              </div>

              {/* Nd:YAG Frequency */}
              <div className="w-full flex flex-col items-center">
                <div className="w-full flex items-center justify-between px-1 text-[#2a63c8]">
                  <FrequencyIcon size={24} className="text-[#2a63c8]" />
                  <span className="text-[20px] font-medium leading-none">Hz</span>
                </div>
                <div className="text-[54px] font-bold leading-none text-slate-950 font-mono-tabular mt-0.5 mb-2">
                  {Math.round(treatment.frequencyHz)}
                </div>
                <SplitStepButtons
                  onDecrement={() => adjustFrequency(-1)}
                  onIncrement={() => adjustFrequency(1)}
                  minusLabel="Decrease frequency"
                  plusLabel="Increase frequency"
                />
              </div>
            </>
          )}
        </div>

        {/* CENTER DIAL: Larger 338px instrument dial with integrated bottom +/- control */}
        <div className="h-full flex flex-col items-center justify-center relative pb-6">
          <div className="relative w-[338px] h-[338px] flex items-center justify-center">
            {/* Outer Translucent Silver Bezel Ring holding the 30 LED dots */}
            <div
              className="absolute inset-0 rounded-full border border-white/65 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.12) 58%, rgba(255,255,255,0.52) 72%, rgba(203,213,225,0.55) 100%)',
                boxShadow:
                  'inset 0 1px 2px rgba(255,255,255,0.85), 0 4px 12px rgba(15,23,42,0.18)',
              }}
            />

            {/* 30 Circular LED Dots sweeping clockwise from bottom-left (148deg) to bottom-right (392deg) */}
            {Array.from({ length: 30 }, (_, idx) => {
              const deg = 148 + (idx / 29) * 244;
              const rad = (deg * Math.PI) / 180;
              const radius = 151;
              const x = 169 + radius * Math.cos(rad);
              const y = 169 + radius * Math.sin(rad);

              const isLit = isEr ? idx < litDotCount : idx === ndMarkerIndex;
              return (
                <motion.div
                  key={idx}
                  animate={
                    isFiring && isLit
                      ? {
                          scale: [1, 1.28, 0.9, 1.18],
                          opacity: [1, 0.55, 1],
                        }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={
                    isFiring && isLit
                      ? {
                          duration: 0.25,
                          repeat: Infinity,
                          delay: (idx % 4) * 0.04,
                        }
                      : undefined
                  }
                  style={{
                    left: `${x - 6.5}px`,
                    top: `${y - 6.5}px`,
                    backgroundColor: isLit ? '#dc2626' : '#cbd5e1',
                    boxShadow: isLit
                      ? '0 0 8px rgba(220,38,38,0.88)'
                      : 'inset 0 1px 1px rgba(100,116,139,0.5)',
                  }}
                  className="absolute w-[13px] h-[13px] rounded-full"
                />
              );
            })}

            {/* Glossy Central Disc */}
            <div
              className="w-[262px] h-[262px] rounded-full border border-slate-500/75 flex flex-col items-center justify-start pt-8 relative px-4"
              style={{
                background:
                  'radial-gradient(circle at 50% 24%, #f8fafc 0%, #dce3ee 58%, #b9c5d8 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255,255,255,0.9), 0 4px 12px rgba(15,23,42,0.24)',
              }}
            >
              {/* Pilot Beam Aiming Dot / Emission Symbol when READY */}
              {isReady &&
                (isFiring ? (
                  <motion.div
                    animate={{ scale: [1, 1.15, 1], opacity: [0.85, 1, 0.85] }}
                    transition={{ duration: 0.35, repeat: Infinity }}
                    title="Laser emission active"
                    className="absolute top-3.5 right-10 w-5 h-5 flex items-center justify-center"
                  >
                    <ClassicRasterImage
                      assetKey="ready_symbol"
                      overrides={assetOverrides}
                      alt="Laser emission active"
                      className="w-5 h-5 object-contain"
                      fallback={
                        <span className="w-3.5 h-3.5 rounded-full bg-red-600 shadow-[0_0_12px_rgba(239,68,68,0.95)]" />
                      }
                    />
                  </motion.div>
                ) : (
                  <div
                    title={`Pilot beam active (level ${consoleSettings.pilotBrightness})`}
                    className="absolute top-4 right-12 w-3 h-3 rounded-full bg-red-600 shadow-[0_0_10px_rgba(239,68,68,0.95)]"
                    style={{
                      opacity: Math.min(1, 0.35 + consoleSettings.pilotBrightness * 0.1),
                    }}
                  />
                ))}

              <div className="text-[20px] font-medium text-slate-900 leading-none mb-1">
                Power
              </div>

              <div className="flex items-baseline justify-center gap-1.5 my-1">
                <span className="text-[58px] font-bold text-slate-950 leading-none font-mono-tabular tracking-tight">
                  {formatDecimalComma(
                    treatment.powerW,
                    treatment.powerW >= 10 ? 1 : 2
                  )}
                </span>
                <span className="text-[22px] font-medium text-slate-900">W</span>
              </div>

              {isEr ? (
                treatment.pulseMode === 'SWEEPS' || treatment.pulseMode === 'R-SWEEPS' ? (
                  <div className="mt-1 flex flex-col items-center">
                    <div className="text-[17px] font-semibold text-slate-900 tracking-wide">
                      {treatment.pulseMode}
                    </div>
                  </div>
                ) : (
                  <div className="mt-1 flex flex-col items-center">
                    <div className="flex items-center gap-2 text-[#2a63c8]">
                      <ThermalEffectIcon size={22} className="text-[#2a63c8]" />
                      <span className="text-[15px] font-bold tracking-wide text-[#2a63c8]">
                        TeGI
                      </span>
                      <AblativeEffectIcon size={22} className="text-[#2a63c8]" />
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {[0, 1, 2, 3, 4].map((dotPos) => {
                        const active = dotPos === activeTegiDotLeftToRight;
                        const arcOffsets = [2, 0.5, 0, 0.5, 2];
                        return (
                          <span
                            key={dotPos}
                            style={{
                              transform: `translateY(-${arcOffsets[dotPos]}px)`,
                            }}
                            className={`rounded-full transition-colors ${
                              active
                                ? 'w-2.5 h-2.5 bg-[#2a63c8] shadow-[0_0_4px_rgba(42,99,200,0.75)]'
                                : 'w-2 h-2 bg-slate-400'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                )
              ) : (
                <div className="mt-1 text-xs font-bold text-[#2a63c8] uppercase tracking-wider">
                  {treatment.pulseMode} · 1064 nm
                </div>
              )}
            </div>

            {/* Integrated Split - / + Step Buttons along lower edge of the Central Dial */}
            <div className="absolute bottom-[26px] left-1/2 -translate-x-1/2 w-[206px] z-10">
              <SplitStepButtons
                onDecrement={() => (isEr ? adjustErPower(-1) : adjustNdPower(-1))}
                onIncrement={() => (isEr ? adjustErPower(1) : adjustNdPower(1))}
                minusLabel="Decrease power"
                plusLabel="Increase power"
                className="w-full h-[42px]"
              />
            </div>
          </div>

          {isReady && (
            <div className="absolute bottom-[18px] left-1/2 -translate-x-1/2 z-20">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setFootPedalPressed(true);
                }}
                onPointerUp={() => setFootPedalPressed(false)}
                onPointerLeave={() => setFootPedalPressed(false)}
                onPointerCancel={() => setFootPedalPressed(false)}
                className={`px-4 h-[28px] rounded-[4px] border text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-all whitespace-nowrap inline-flex items-center gap-1.5 ${
                  isFiring
                    ? 'bg-red-600 text-white border-red-900 shadow-[0_0_16px_rgba(220,38,38,0.9)] scale-95'
                    : 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-800 shadow hover:brightness-105'
                }`}
              >
                <ClassicRasterImage
                  assetKey="ready_symbol"
                  overrides={assetOverrides}
                  alt=""
                  className={`w-3.5 h-3.5 object-contain ${
                    isFiring ? 'brightness-0 invert' : ''
                  }`}
                  fallback={<Zap className="w-3.5 h-3.5" />}
                />
                <span>{isFiring ? 'Firing...' : 'Hold Pedal'}</span>
              </button>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Water & Air */}
        <div className="h-full flex flex-col justify-center gap-5 items-center pb-5">
          {isEr ? (
            <>
              {/* Water Flow */}
              <div className="w-full flex flex-col items-center">
                <div className="w-full flex items-center justify-between px-1 text-[#2a63c8]">
                  <WaterFlowIcon size={24} className="text-[#2a63c8]" />
                  <span className="text-[12px] font-semibold text-[#2a63c8]/80 sr-only">
                    Water
                  </span>
                </div>
                <HoldToggleSettingValue
                  value={treatment.waterLevel}
                  enabled={treatment.waterEnabled}
                  ariaLabel={`Water flow ${treatment.waterLevel}, ${
                    treatment.waterEnabled ? 'enabled' : 'disabled'
                  }. Press and hold to toggle.`}
                  title="Click and hold to enable/disable water"
                  onToggleHold={toggleWaterEnabled}
                />
                <SplitStepButtons
                  onDecrement={() => adjustWater(-1)}
                  onIncrement={() => adjustWater(1)}
                  minusLabel="Decrease water flow"
                  plusLabel="Increase water flow"
                />
              </div>

              {/* Air Flow */}
              <div className="w-full flex flex-col items-center">
                <div className="w-full flex items-center justify-between px-1 text-[#2a63c8]">
                  <AirFlowIcon size={24} className="text-[#2a63c8]" />
                  <span className="text-[12px] font-semibold text-[#2a63c8]/80 sr-only">
                    Air
                  </span>
                </div>
                <HoldToggleSettingValue
                  value={treatment.airLevel}
                  enabled={treatment.airEnabled}
                  ariaLabel={`Air flow ${treatment.airLevel}, ${
                    treatment.airEnabled ? 'enabled' : 'disabled'
                  }. Press and hold to toggle.`}
                  title="Click and hold to enable/disable air"
                  onToggleHold={toggleAirEnabled}
                />
                <SplitStepButtons
                  onDecrement={() => adjustAir(-1)}
                  onIncrement={() => adjustAir(1)}
                  minusLabel="Decrease air flow"
                  plusLabel="Increase air flow"
                />
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center gap-3 w-full">
              <div
                className={`w-full flex flex-col items-center ${
                  treatment.timerEnabled ? 'text-[#2a63c8]' : 'text-slate-400'
                }`}
              >
                <div className="w-full flex items-center justify-between px-1">
                  <DurationClockIcon
                    size={24}
                    className={
                      treatment.timerEnabled ? 'text-[#2a63c8]' : 'text-slate-400'
                    }
                  />
                  <span className="text-[20px] font-medium leading-none">sec</span>
                </div>
                <div
                  className={`text-[58px] font-bold leading-none font-mono-tabular my-2 ${
                    treatment.timerEnabled ? 'text-slate-950' : 'text-slate-400'
                  }`}
                >
                  {treatment.timerEnabled ? treatment.timerSec : '--'}
                </div>
                <SplitStepButtons
                  onDecrement={() => adjustTimer(-1)}
                  onIncrement={() => adjustTimer(1)}
                  minusLabel="Decrease duration"
                  plusLabel="Increase duration"
                  disabled={!treatment.timerEnabled}
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  updateTreatmentWithClamp((prev) => ({
                    ...prev,
                    timerEnabled: !prev.timerEnabled,
                  }))
                }
                className="px-3 py-1 rounded border border-slate-500 text-xs font-bold text-slate-800 bg-white/80 hover:bg-white cursor-pointer"
              >
                {treatment.timerEnabled ? 'Timer: ON' : 'Timer: OFF'}
              </button>
            </div>
          )}
        </div>
      </div>
      </div>

      {/* BOTTOM BAR: Full-width metallic bar extending to bottom edge, split into 3 equal columns */}
      <div
        className="w-full h-[58px] grid grid-cols-3 items-center shrink-0 border-t border-[#8a9ab0]/80 overflow-visible relative z-10"
        style={{
          background:
            'linear-gradient(180deg, #b8c4d4 0%, #f5f8fc 18%, #e4ebf4 54%, #b5c2d6 84%, #9aa7bd 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.92)',
        }}
      >
        {/* Dotted column dividers at 1/3 and 2/3 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/3 top-1 bottom-1.5 border-l-2 border-dotted border-slate-700/75 z-10"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2/3 top-1 bottom-1.5 border-l-2 border-dotted border-slate-700/75 z-10"
        />

        {/* Column 1 (1/3 width): Comfort */}
        <button
          type="button"
          onClick={() =>
            setConsoleSettings((prev) => ({
              ...prev,
              comfortDisplay: !prev.comfortDisplay,
            }))
          }
          className={`h-full w-full pb-2 flex items-center justify-center text-[18px] font-bold tracking-tight transition-colors cursor-pointer active:brightness-95 ${
            consoleSettings.comfortDisplay
              ? 'bg-[#1e40af]/15 text-[#1e3a8a]'
              : 'text-slate-950 hover:bg-white/20'
          }`}
        >
          Comfort
        </button>

        {/* Column 2 (1/3 width): Overflowing Large Round READY & STANDBY Buttons */}
        <div className="h-full w-full flex items-center justify-center gap-7 relative overflow-visible">
          {/* LEFT: Red Beam Laser READY Button */}
          <button
            type="button"
            aria-label="READY — Arm laser"
            title="Click to arm laser (READY)"
            onClick={() => toggleReady(true)}
            className={`relative -translate-y-[17px] w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 z-20 ${
              isReady
                ? 'ring-4 ring-red-500/85 shadow-[0_0_20px_rgba(220,38,38,0.85)] scale-[1.03]'
                : 'shadow-[0_3px_8px_rgba(15,23,42,0.38)] hover:scale-[1.03]'
            }`}
          >
            <ClassicRasterImage
              assetKey="ready_key"
              overrides={assetOverrides}
              alt="READY"
              className="w-[68px] h-[68px] object-contain rounded-full"
              fallback={
                <span className="w-[66px] h-[66px] rounded-full bg-slate-100 border-2 border-slate-400 flex flex-col items-center justify-center text-red-600 shadow-inner">
                  <Zap className="w-6 h-6" />
                  <span className="text-[9px] font-bold leading-none">READY</span>
                </span>
              }
            />
          </button>

          {/* RIGHT: Black Background STANDBY (Click = Standby, Press & Hold = Shut Down Unit) */}
          <div className="relative -translate-y-[17px] flex items-center justify-center shrink-0 z-20">
            {shutdownProgress > 0 && (
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-950/90 text-[#f2c200] text-[10px] font-bold whitespace-nowrap pointer-events-none shadow">
                Hold to shut down...
              </div>
            )}
            <button
              type="button"
              aria-label="STANDBY — Click for Standby, press and hold to shut down"
              title="Click for Standby · Press & hold to shut down"
              onPointerDown={handleStandbyPointerDown}
              onPointerUp={cancelShutdownHold}
              onPointerLeave={cancelShutdownHold}
              onPointerCancel={cancelShutdownHold}
              onClick={() => {
                if (holdTriggeredRef.current) return;
                toggleReady(false);
              }}
              className={`relative w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer ${
                !isReady
                  ? 'ring-3 ring-amber-400/85 shadow-[0_3px_12px_rgba(245,158,11,0.45)]'
                  : 'shadow-[0_3px_8px_rgba(15,23,42,0.38)] hover:scale-[1.03]'
              }`}
            >
              <ClassicRasterImage
                assetKey="standby_key"
                overrides={assetOverrides}
                alt="STANDBY"
                className="w-[68px] h-[68px] object-contain rounded-full"
                fallback={
                  <span className="w-[66px] h-[66px] rounded-full bg-[#111827] border-2 border-slate-400 flex flex-col items-center justify-center text-[#f2c200]">
                    <span className="text-[10px] font-bold leading-none">STBY</span>
                  </span>
                }
              />
              {shutdownProgress > 0 && (
                <svg
                  viewBox="0 0 76 76"
                  className="absolute -inset-1 w-[76px] h-[76px] -rotate-90 pointer-events-none"
                >
                  <circle
                    cx="38"
                    cy="38"
                    r="34"
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 34}
                    strokeDashoffset={2 * Math.PI * 34 * (1 - shutdownProgress)}
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Column 3 (1/3 width): More */}
        <button
          type="button"
          onClick={() => setScreen('more')}
          className="h-full w-full pb-2 flex items-center justify-center text-[18px] font-bold tracking-tight text-slate-950 hover:bg-white/20 transition-colors cursor-pointer active:brightness-95"
        >
          More
        </button>
      </div>

      {showHandpieceDialog && (
        <SelectHandpieceDialog
          currentHandpieceCode={treatment.handpieceCode}
          currentWavelength={treatment.wavelength}
          onCancel={() => setShowHandpieceDialog(false)}
          onSelect={(opt: ClassicHandpieceOption) => {
            if (isReady) {
              toggleReady(false);
            }
            const matched = handpieces.find(
              (h) =>
                h.shortCode.toUpperCase().replace(/\s+/g, '') ===
                  opt.code.toUpperCase().replace(/\s+/g, '') ||
                h.id.toUpperCase().replace(/\s+/g, '') ===
                  opt.code.toUpperCase().replace(/\s+/g, '')
            );
            const nextCode = matched?.shortCode ?? opt.code;
            const switchingWl = treatment.wavelength !== opt.wavelength;
            updateTreatmentWithClamp((prev) => {
              if (!switchingWl) {
                return {
                  ...prev,
                  handpieceCode: nextCode,
                };
              }
              const isNextEr = opt.wavelength === 'Er:YAG';
              return {
                ...prev,
                wavelength: opt.wavelength,
                handpieceCode: nextCode,
                pulseMode: isNextEr ? 'SSP' : 'MSP',
                isMaxTag: false,
                metric: isNextEr ? 'mJ' : 'W',
                powerW: isNextEr ? prev.powerW : 2.0,
                energyMj: isNextEr ? 200 : prev.energyMj,
                frequencyHz: isNextEr ? Math.min(50, prev.frequencyHz) : 20,
                waterLevel: isNextEr ? 4 : 0,
                airLevel: isNextEr ? 4 : 0,
                waterEnabled: isNextEr,
                airEnabled: isNextEr,
                timerEnabled: !isNextEr,
                timerSec: 60,
              };
            });
            playTone(960, 0.03, 0.04);
            setShowHandpieceDialog(false);
          }}
        />
      )}
    </div>
  );
};
