import React from 'react';
import { motion } from 'motion/react';
import { FolderOpen, Save, Zap } from 'lucide-react';
import { PulseMode } from '../types/laser';
import { ClassicHoldButton } from './ClassicHoldButton';
import { ClassicRasterImage } from './ClassicRasterImage';
import { formatDecimalComma } from './classicRanges';
import {
  AblativeEffectIcon,
  AirFlowIcon,
  DurationClockIcon,
  FluenceIcon,
  FrequencyIcon,
  LaserEnergyIcon,
  SpotSizeIcon,
  ThermalEffectIcon,
  WaterFlowIcon,
} from './icons';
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
}: {
  onDecrement: () => void;
  onIncrement: () => void;
  minusLabel: string;
  plusLabel: string;
  disabled?: boolean;
}) {
  return (
    <div className="w-[154px] h-[36px] grid grid-cols-2 rounded-[5px] overflow-hidden border border-slate-600/80 shadow-[0_2px_4px_rgba(15,23,42,0.18)]">
      <ClassicHoldButton
        onStep={onDecrement}
        disabled={disabled}
        ariaLabel={minusLabel}
        className="flex items-center justify-center text-[22px] font-bold text-slate-900 border-r border-slate-500/70 disabled:opacity-40 active:brightness-95 cursor-pointer"
      >
        <span
          className="w-full h-full flex items-center justify-center"
          style={{
            background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
          }}
        >
          -
        </span>
      </ClassicHoldButton>
      <ClassicHoldButton
        onStep={onIncrement}
        disabled={disabled}
        ariaLabel={plusLabel}
        className="flex items-center justify-center text-[22px] font-bold text-slate-900 disabled:opacity-40 active:brightness-95 cursor-pointer"
      >
        <span
          className="w-full h-full flex items-center justify-center"
          style={{
            background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
          }}
        >
          +
        </span>
      </ClassicHoldButton>
    </div>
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
    setFootPedalPressed,
    saveCurrentToFavourites,
    setScreen,
    playTone,
  } = ctrl;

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

  const adjustWater = (deltaSign: 1 | -1) => {
    playTone(840, 0.02, 0.03);
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      waterLevel: prev.waterLevel + deltaSign,
    }));
  };

  const adjustAir = (deltaSign: 1 | -1) => {
    playTone(860, 0.02, 0.03);
    updateTreatmentWithClamp((prev) => ({
      ...prev,
      airLevel: prev.airLevel + deltaSign,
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
    (treatment.pulseMode === 'SWEEPS' ||
      treatment.pulseMode === 'R-SWEEPS' ||
      treatment.pulseMode === 'SMOOTH' ||
      treatment.pulseMode === 'USP');

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between select-none overflow-hidden px-4 py-3"
      style={{
        background: 'linear-gradient(180deg, #c9d3e3 0%, #b2bfd4 52%, #9aa7bd 100%)',
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* TOP BAR */}
      <div className="flex items-center justify-between gap-3 h-[54px] shrink-0">
        {/* Er | Nd Segmented Control */}
        <div className="flex items-center rounded-[5px] overflow-hidden border border-slate-700 shadow-sm h-[44px]">
          <button
            type="button"
            onClick={() => switchWavelength('Er:YAG')}
            className={`w-[54px] h-full text-[20px] font-bold transition-colors cursor-pointer ${
              isEr
                ? 'bg-[#111111] text-[#f2c200]'
                : 'bg-gradient-to-b from-white to-slate-200 text-slate-800 hover:brightness-95'
            }`}
          >
            Er
          </button>
          <button
            type="button"
            onClick={() => switchWavelength('Nd:YAG')}
            className={`w-[54px] h-full text-[20px] font-bold border-l border-slate-600 transition-colors cursor-pointer ${
              !isEr
                ? 'bg-[#111111] text-[#f2c200]'
                : 'bg-gradient-to-b from-white to-slate-200 text-slate-800 hover:brightness-95'
            }`}
          >
            Nd
          </button>
        </div>

        {/* Center Action Icons: Open Procedure, ?, Save Memory */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Open procedure list"
            title="Open procedure"
            onClick={() => setScreen('procedures')}
            className="w-[46px] h-[44px] rounded-[6px] border border-slate-600 flex items-center justify-center active:translate-y-px cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            <ClassicRasterImage
              assetKey="open_application_folder"
              overrides={assetOverrides}
              alt="Open procedure"
              className="w-7 h-7 object-contain"
              fallback={<FolderOpen className="w-6 h-6 text-amber-600" />}
            />
          </button>

          <button
            type="button"
            aria-label="Symbol help legend"
            title="Help & Icon Legend"
            onClick={() => setScreen('help')}
            className="w-[44px] h-[44px] rounded-full border border-slate-600 flex items-center justify-center text-[22px] font-bold text-[#2a63c8] active:translate-y-px cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, #ffffff 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.95)',
            }}
          >
            ?
          </button>

          <button
            type="button"
            aria-label="Save into favourites memory"
            title="Save into Favourites"
            onClick={saveCurrentToFavourites}
            className="w-[46px] h-[44px] rounded-[6px] border border-slate-600 flex items-center justify-center active:translate-y-px cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            <ClassicRasterImage
              assetKey="save_memory"
              overrides={assetOverrides}
              alt="Save memory"
              className="w-7 h-7 object-contain"
              fallback={<Save className="w-6 h-6 text-[#2a63c8]" />}
            />
          </button>
        </div>

        {/* Center Compact Procedure Indicator / Comfort Badge */}
        <div className="flex-1 min-w-0 px-2 flex flex-col items-center justify-center">
          <div className="text-[12px] font-bold uppercase tracking-wide text-slate-700 truncate max-w-[260px]">
            {treatment.procedureName}
          </div>
          {consoleSettings.comfortDisplay && (
            <div className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-900/85 text-white mt-0.5 truncate max-w-[260px]">
              Windows Mode · {treatment.categoryLabel}
            </div>
          )}
        </div>

        {/* Right Black Digital Handpiece / Fiber Display */}
        <motion.button
          type="button"
          onClick={() => setScreen('more')}
          animate={{ opacity: isFiring ? [1, 0.38, 1] : 1 }}
          transition={
            isFiring ? { duration: 0.4, repeat: Infinity, ease: 'easeInOut' } : undefined
          }
          title="Active handpiece / fiber (click More to change)"
          className="min-w-[116px] h-[44px] px-3 rounded-[5px] bg-[#111111] border-2 border-slate-600 shadow-inner flex items-center justify-center gap-2 cursor-pointer"
        >
          {!isEr && (
            <span className="flex items-center gap-[3px]" aria-hidden="true">
              <span className="w-[4px] h-[18px] bg-[#dc2626] rounded-[1px]" />
              <span className="w-[4px] h-[18px] bg-[#dc2626] rounded-[1px]" />
            </span>
          )}
          <span className="text-[24px] font-bold tracking-wider text-[#f2c200] font-mono-tabular">
            {treatment.handpieceCode}
          </span>
        </motion.button>
      </div>

      {/* PULSE MODE ROW */}
      <div className="flex items-center justify-center gap-3 h-[48px] shrink-0">
        {isEr ? (
          <>
            {/* House-shaped MAX button */}
            <button
              type="button"
              onClick={toggleMaxTag}
              className="w-[68px] h-[42px] flex items-center justify-center text-[15px] font-extrabold tracking-wide cursor-pointer active:translate-y-px"
              style={{
                clipPath: 'polygon(50% 0%, 100% 34%, 100% 100%, 0% 100%, 0% 34%)',
                background: treatment.isMaxTag
                  ? '#111111'
                  : 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
                color: treatment.isMaxTag ? '#f2c200' : '#dc2626',
                border: '1px solid #475569',
                paddingTop: '7px',
              }}
            >
              MAX
            </button>

            {/* Segmented SSP | MSP | SP | LP | VLP */}
            <div className="flex items-center rounded-[5px] overflow-hidden border border-slate-700 h-[40px] shadow-sm">
              {ER_STANDARD_TABS.map((mode, idx) => {
                const isActive = treatment.pulseMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => selectPulseMode(mode)}
                    className={`w-[68px] h-full text-[16px] font-bold transition-colors cursor-pointer ${
                      idx > 0 ? 'border-l border-slate-600' : ''
                    } ${
                      isActive
                        ? 'bg-[#111111] text-[#f2c200]'
                        : 'bg-gradient-to-b from-white to-slate-200 text-slate-900 hover:brightness-95'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            {/* House-shaped QSP button */}
            <button
              type="button"
              onClick={() => selectPulseMode('QSP')}
              className="w-[68px] h-[42px] flex items-center justify-center text-[15px] font-extrabold tracking-wide cursor-pointer active:translate-y-px"
              style={{
                clipPath: 'polygon(50% 0%, 100% 34%, 100% 100%, 0% 100%, 0% 34%)',
                background:
                  treatment.pulseMode === 'QSP'
                    ? '#111111'
                    : 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
                color: treatment.pulseMode === 'QSP' ? '#f2c200' : '#991b1b',
                border: '1px solid #475569',
                paddingTop: '7px',
              }}
            >
              QSP
            </button>

            {isSpecialErMode && (
              <span className="px-2.5 py-1 rounded bg-[#111111] text-[#f2c200] text-xs font-bold tracking-wide border border-slate-700">
                {treatment.pulseMode}
              </span>
            )}
          </>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-[5px] overflow-hidden border border-slate-700 h-[40px] shadow-sm">
              {ND_STANDARD_TABS.map((mode, idx) => {
                const isActive = treatment.pulseMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => selectPulseMode(mode)}
                    className={`w-[82px] h-full text-[16px] font-bold transition-colors cursor-pointer ${
                      idx > 0 ? 'border-l border-slate-600' : ''
                    } ${
                      isActive
                        ? 'bg-[#111111] text-[#f2c200]'
                        : 'bg-gradient-to-b from-white to-slate-200 text-slate-900 hover:brightness-95'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
            {!ND_STANDARD_TABS.includes(treatment.pulseMode) && (
              <span className="px-2.5 py-1 rounded bg-[#111111] text-[#f2c200] text-xs font-bold border border-slate-700">
                {treatment.pulseMode}
              </span>
            )}
          </div>
        )}
      </div>

      {/* MAIN 3-COLUMN INSTRUMENT AREA */}
      <div className="flex-1 grid grid-cols-12 items-center gap-2 py-1">
        {/* LEFT COLUMN */}
        <div className="col-span-4 h-full flex flex-col justify-between items-center py-2">
          {isEr ? (
            <>
              {/* Energy or Fluence */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#2a63c8]">
                  {treatment.metric === 'J/cm2' ? (
                    <FluenceIcon size={22} className="text-[#2a63c8]" />
                  ) : (
                    <LaserEnergyIcon size={22} className="text-[#2a63c8]" />
                  )}
                  <button
                    type="button"
                    onClick={toggleFluenceMode}
                    title="Toggle Energy (mJ) / Fluence (J/cm²)"
                    className="text-[19px] font-bold text-[#2a63c8] hover:underline cursor-pointer"
                  >
                    {treatment.metric === 'J/cm2' ? 'J/cm²' : 'mJ'}
                  </button>
                  {treatment.metric === 'J/cm2' && activeHp && (
                    <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#2a63c8]">
                      <SpotSizeIcon size={16} />
                      {activeHp.spotDiameterMm}mm
                    </span>
                  )}
                </div>
                <div className="text-[58px] font-bold leading-none text-slate-950 font-mono-tabular my-1">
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
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#2a63c8]">
                  <FrequencyIcon size={22} className="text-[#2a63c8]" />
                  <span className="text-[19px] font-bold">Hz</span>
                </div>
                <div className="text-[58px] font-bold leading-none text-slate-950 font-mono-tabular my-1">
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
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#2a63c8]">
                  <span className="text-[20px] font-extrabold tracking-tight">Σ→</span>
                  <span className="text-[19px] font-bold">J</span>
                </div>
                <div className="text-[56px] font-bold leading-none text-slate-950 font-mono-tabular my-2">
                  {formatDecimalComma(sessionEnergyJ, 1)}
                </div>
                <div className="text-[11px] font-bold text-slate-600 uppercase">
                  Session Delivered
                </div>
              </div>

              {/* Nd:YAG Frequency */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#2a63c8]">
                  <FrequencyIcon size={22} className="text-[#2a63c8]" />
                  <span className="text-[19px] font-bold">Hz</span>
                </div>
                <div className="text-[58px] font-bold leading-none text-slate-950 font-mono-tabular my-1">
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

        {/* CENTER DIAL */}
        <div className="col-span-4 h-full flex flex-col items-center justify-center relative">
          <div className="relative w-[278px] h-[278px] flex items-center justify-center">
            {/* 30 Circular LED Dots */}
            {Array.from({ length: 30 }, (_, idx) => {
              // Start bottom-left (~135deg) and move clockwise 270deg to bottom-right (~405deg)
              const deg = 135 + (idx / 29) * 270;
              const rad = (deg * Math.PI) / 180;
              const radius = 128;
              const x = 139 + radius * Math.cos(rad);
              const y = 139 + radius * Math.sin(rad);

              const isLit = isEr ? idx < litDotCount : idx === ndMarkerIndex;
              return (
                <motion.div
                  key={idx}
                  animate={
                    isFiring && isLit
                      ? {
                          scale: [1, 1.3, 0.9, 1.2],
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
                    left: `${x - 5.5}px`,
                    top: `${y - 5.5}px`,
                    backgroundColor: isLit ? '#dc2626' : '#64748b',
                    boxShadow: isLit
                      ? '0 0 8px rgba(220,38,38,0.85)'
                      : 'inset 0 1px 1px rgba(15,23,42,0.5)',
                  }}
                  className="absolute w-[11px] h-[11px] rounded-full"
                />
              );
            })}

            {/* Glossy Central Disc */}
            <div
              className="w-[216px] h-[216px] rounded-full border-2 border-slate-500 flex flex-col items-center justify-center relative px-4"
              style={{
                background:
                  'radial-gradient(circle at 50% 25%, #f8fafc 0%, #dce3ee 58%, #b9c5d8 100%)',
                boxShadow:
                  'inset 0 2px 4px rgba(255,255,255,0.9), 0 6px 14px rgba(15,23,42,0.28)',
              }}
            >
              {/* Pilot Beam Aiming Dot when READY */}
              {isReady && (
                <div
                  title={`Pilot beam active (level ${consoleSettings.pilotBrightness})`}
                  className="absolute top-3.5 right-10 w-3 h-3 rounded-full bg-red-600 shadow-[0_0_10px_rgba(239,68,68,0.95)]"
                  style={{
                    opacity: Math.min(1, 0.35 + consoleSettings.pilotBrightness * 0.1),
                  }}
                />
              )}

              <div className="text-[17px] font-bold text-[#2a63c8] leading-none mb-1">
                Power (W)
              </div>

              <div className="text-[52px] font-bold text-slate-950 leading-none font-mono-tabular tracking-tight my-1">
                {formatDecimalComma(
                  treatment.powerW,
                  treatment.powerW >= 10 ? 1 : 2
                )}
              </div>

              {isEr ? (
                <div className="mt-2 flex flex-col items-center">
                  <div className="flex items-center gap-2.5 text-[#2a63c8]">
                    <ThermalEffectIcon size={26} className="text-[#2a63c8]" />
                    <span className="text-[17px] font-bold tracking-wide text-[#2a63c8]">
                      TeGI
                    </span>
                    <AblativeEffectIcon size={26} className="text-[#2a63c8]" />
                  </div>
                  {/* 5-dot Thermal <-> Ablative Balance Arc */}
                  <div className="flex items-center gap-2 mt-1.5">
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
              ) : (
                <div className="mt-2 text-xs font-bold text-[#2a63c8] uppercase tracking-wider">
                  {treatment.pulseMode} · 1064 nm
                </div>
              )}
            </div>
          </div>

          {!isEr && (
            <div className="mt-1">
              <SplitStepButtons
                onDecrement={() => adjustNdPower(-1)}
                onIncrement={() => adjustNdPower(1)}
                minusLabel="Decrease Nd:YAG power"
                plusLabel="Increase Nd:YAG power"
              />
            </div>
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-span-4 h-full flex flex-col justify-between items-center py-2">
          {isEr ? (
            <>
              {/* Water Flow */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#2a63c8]">
                  <WaterFlowIcon size={22} className="text-[#2a63c8]" />
                  <span className="text-[17px] font-bold">Water</span>
                </div>
                <div className="text-[58px] font-bold leading-none text-slate-950 font-mono-tabular my-1">
                  {treatment.waterLevel}
                </div>
                <SplitStepButtons
                  onDecrement={() => adjustWater(-1)}
                  onIncrement={() => adjustWater(1)}
                  minusLabel="Decrease water flow"
                  plusLabel="Increase water flow"
                />
              </div>

              {/* Air Flow */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#2a63c8]">
                  <AirFlowIcon size={22} className="text-[#2a63c8]" />
                  <span className="text-[17px] font-bold">Air</span>
                </div>
                <div className="text-[58px] font-bold leading-none text-slate-950 font-mono-tabular my-1">
                  {treatment.airLevel}
                </div>
                <SplitStepButtons
                  onDecrement={() => adjustAir(-1)}
                  onIncrement={() => adjustAir(1)}
                  minusLabel="Decrease air flow"
                  plusLabel="Increase air flow"
                />
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center gap-3">
              <div
                className={`flex flex-col items-center ${
                  treatment.timerEnabled ? 'text-[#2a63c8]' : 'text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  <DurationClockIcon
                    size={22}
                    className={
                      treatment.timerEnabled ? 'text-[#2a63c8]' : 'text-slate-400'
                    }
                  />
                  <span className="text-[19px] font-bold">sec</span>
                </div>
                <div
                  className={`text-[60px] font-bold leading-none font-mono-tabular my-2 ${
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

      {/* BOTTOM BAR */}
      <div className="h-[64px] grid grid-cols-3 items-center border-t border-slate-500/75 pt-1 shrink-0">
        {/* Comfort Toggle */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() =>
              setConsoleSettings((prev) => ({
                ...prev,
                comfortDisplay: !prev.comfortDisplay,
              }))
            }
            className={`px-5 h-[44px] rounded-[5px] border text-[16px] font-bold cursor-pointer active:translate-y-px ${
              consoleSettings.comfortDisplay
                ? 'border-sky-800 bg-[#1e40af] text-white'
                : 'border-slate-600/80 text-slate-900'
            }`}
            style={
              consoleSettings.comfortDisplay
                ? undefined
                : {
                    background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
                  }
            }
          >
            Comfort
          </button>
        </div>

        {/* READY / STANDBY + Hold Foot Pedal when READY */}
        <div className="flex items-center justify-center gap-3 relative">
          <button
            type="button"
            aria-label="READY"
            onClick={() => toggleReady(true)}
            className={`w-[54px] h-[54px] rounded-full flex items-center justify-center transition-all cursor-pointer ${
              isReady
                ? 'ring-4 ring-red-500/80 shadow-[0_0_18px_rgba(220,38,38,0.85)] scale-105'
                : 'opacity-70 hover:opacity-100'
            }`}
          >
            <ClassicRasterImage
              assetKey="ready_key"
              overrides={assetOverrides}
              alt="READY"
              className="w-[52px] h-[52px] object-contain rounded-full"
              fallback={
                <span className="w-[50px] h-[50px] rounded-full bg-[#0f4c5c] border-2 border-slate-300 flex flex-col items-center justify-center text-red-500 shadow-inner">
                  <Zap className="w-5 h-5" />
                  <span className="text-[8px] font-bold text-white leading-none">READY</span>
                </span>
              }
            />
          </button>

          <button
            type="button"
            aria-label="STANDBY"
            onClick={() => toggleReady(false)}
            className={`w-[54px] h-[54px] rounded-full flex items-center justify-center transition-all cursor-pointer ${
              !isReady
                ? 'ring-3 ring-amber-400/80 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                : 'opacity-45 hover:opacity-90'
            }`}
          >
            <ClassicRasterImage
              assetKey="standby_key"
              overrides={assetOverrides}
              alt="STANDBY"
              className="w-[52px] h-[52px] object-contain rounded-full"
              fallback={
                <span className="w-[50px] h-[50px] rounded-full bg-[#111827] border-2 border-slate-400 flex flex-col items-center justify-center text-[#f2c200]">
                  <span className="text-[9px] font-bold leading-none">STBY</span>
                </span>
              }
            />
          </button>

          {isReady && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setFootPedalPressed(true);
              }}
              onPointerUp={() => setFootPedalPressed(false)}
              onPointerLeave={() => setFootPedalPressed(false)}
              onPointerCancel={() => setFootPedalPressed(false)}
              className={`px-3.5 h-[44px] rounded-[6px] border text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-all whitespace-nowrap ${
                isFiring
                  ? 'bg-red-600 text-white border-red-900 shadow-[0_0_16px_rgba(220,38,38,0.9)] scale-95'
                  : 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-800 shadow'
              }`}
            >
              {isFiring ? 'Firing...' : 'Hold Pedal'}
            </button>
          )}
        </div>

        {/* More Button */}
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() => setScreen('more')}
            className="px-6 h-[44px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 cursor-pointer active:translate-y-px"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            More
          </button>
        </div>
      </div>
    </div>
  );
};
