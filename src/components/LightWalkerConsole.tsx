import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Heart,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import {
  applyHandpieceToSettings,
  areSettingsModified,
  computeFluenceJcm2,
  computeIrradianceWcm2,
  computePowerW,
  computePowerWFromFluence,
  computeRSweepsParams,
  computeSpotAreaCm2,
  formatPowerReadout,
  getEffectiveSpotMm,
  syncSettingsPowerAndEnergy,
} from '../data/protocols';
import {
  HandpieceSpec,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
  ProtocolCategory,
  ProtocolStep,
  PulseMode,
  RSweepsConfig,
  RSweepsDepth,
  RSweepsFiber,
  RSweepsSize,
  SystemSettings,
  Wavelength,
} from '../types/laser';
import { GuiAssetOverrides } from '../data/guiAssets';
import {
  HandpieceTileIcon,
  PulseModeIcon,
  PulseTileIcon,
  SpecialtyIcon,
  StarburstLaserIcon,
  WaveTileIcon,
} from './LightWalkerIcons';
import { TeGIWidget } from './TeGIWidget';
import { SystemSettingsOverlay } from './SystemSettingsOverlay';
import { LightWalkerIISettingsOverlay } from './LightWalkerIISettingsOverlay';
import {
  isLiveTreatmentInfoHandpiece,
  LiveTreatmentInfoPanel,
  useLiveTreatmentSession,
} from './LiveTreatmentInfoPanel';
import { TouchscreenCursorOverlay } from './TouchscreenCursorOverlay';
import { AndroidPowerPhase, AndroidPowerScreen } from './AndroidPowerScreen';
import { ServicePasswordKeyboard } from './ServicePasswordKeyboard';
import { AndroidServiceModeOverlay } from './AndroidServiceModeOverlay';
import { SkyPulseCoolantRefillScreen } from './SkyPulseCoolantRefillScreen';
import { AndroidUserAuthScreen } from './AndroidUserAuthScreen';

interface LightWalkerConsoleProps {
  activeModelProfile: LaserModelProfile;
  consoleSessionKey: number;
  settings: LaserSettings;
  activeProtocol: LaserProtocol;
  activeStepNumber: number;
  allProtocols: LaserProtocol[];
  handpieces: HandpieceSpec[];
  systemState: 'STANDBY' | 'READY';
  cumulativeEnergyJ: number;
  pulseCount: number;
  isFiring: boolean;
  guiAssets: GuiAssetOverrides;
  systemSettings: SystemSettings;
  onUpdateSystemSettings: (patch: Partial<SystemSettings>) => void;
  onUpdateSettings: (patch: Partial<LaserSettings>) => void;
  onSwitchWavelength: (wavelength: Wavelength) => void;
  onSelectProtocol: (protocol: LaserProtocol) => void;
  onSwitchStep: (stepNumber: number) => void;
  onToggleSystemState: () => void;
  onFootswitchChange: (pressed: boolean) => void;
  onResetCounter: () => void;
  onSaveCustomPreset: (name: string, indication: string, note: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onRequestSystemPicker: () => void;
}

type ScreenView = 'treatment' | 'home';
type ActiveTilePopover = 'wavelength' | 'handpiece' | 'pulse' | null;

// SVG arc helpers (clockwise from startDeg where 0 deg = 12 o'clock)
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const sweep = endDeg - startDeg;
  const largeArc = Math.abs(sweep) > 180 ? 1 : 0;
  const sweepFlag = sweep >= 0 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const LightWalkerConsole: React.FC<LightWalkerConsoleProps> = ({
  activeModelProfile,
  consoleSessionKey,
  settings,
  activeProtocol,
  activeStepNumber,
  allProtocols,
  handpieces,
  systemState,
  cumulativeEnergyJ,
  pulseCount,
  isFiring,
  guiAssets,
  systemSettings,
  onUpdateSystemSettings,
  onUpdateSettings,
  onSwitchWavelength,
  onSelectProtocol,
  onSwitchStep,
  onToggleSystemState,
  onFootswitchChange,
  onResetCounter,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onRequestSystemPicker,
}) => {
  const [screenView, setScreenView] = useState<ScreenView>('home');
  const [menuCategory, setMenuCategory] = useState<ProtocolCategory | null>(null);
  const [activePopover, setActivePopover] = useState<ActiveTilePopover>(null);
  const [showTegiTray, setShowTegiTray] = useState(false);
  const [showShutdownDialog, setShowShutdownDialog] = useState(false);
  const [powerPhase, setPowerPhase] = useState<AndroidPowerPhase>('initializing');
  const [bootFading, setBootFading] = useState(false);
  const [showServicePassword, setShowServicePassword] = useState(false);
  const [showServiceMode, setShowServiceMode] = useState(false);
  const [showCoolantRefill, setShowCoolantRefill] = useState(false);
  const [showUserAuth, setShowUserAuth] = useState(true);
  const powerTimersRef = useRef<number[]>([]);
  const isPoweredOff = powerPhase === 'off';
  const isPowerTransitioning =
    powerPhase === 'initializing' || powerPhase === 'shutting-down';
  const isServiceLocked =
    showUserAuth || showServicePassword || showServiceMode || showCoolantRefill;
  const clearPowerTimers = () => {
    powerTimersRef.current.forEach((id) => window.clearTimeout(id));
    powerTimersRef.current = [];
  };
  const [showSettingsShade, setShowSettingsShade] = useState(false);
  const [settingsDragPx, setSettingsDragPx] = useState<number | null>(null);
  const settingsDragRef = useRef<{
    mode: 'open' | 'close';
    startY: number;
    currentPx: number;
    moved: boolean;
    clickAction?: 'open-settings' | 'go-treatment' | 'close-settings';
  } | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const DEFAULT_R_SWEEPS_CONFIG: RSweepsConfig = {
    arch: 'Up',
    tooth: 1,
    side: 'L',
    size: 'Medium',
    fiber: 'Flat 400',
    depth: 'Medium',
  };
  const [showRSweepsModal, setShowRSweepsModal] = useState(false);
  const [rSweepsDraft, setRSweepsDraft] = useState<RSweepsConfig>(
    DEFAULT_R_SWEEPS_CONFIG
  );
  const [customName, setCustomName] = useState('');
  const [customIndication, setCustomIndication] = useState('');
  const [customNote, setCustomNote] = useState('');

  const screenHostRef = useRef<HTMLDivElement>(null);
  const [screenScale, setScreenScale] = useState(1);
  const energySvgRef = useRef<SVGSVGElement>(null);
  const freqSvgRef = useRef<SVGSVGElement>(null);
  const spraySvgRef = useRef<SVGSVGElement>(null);
  const sprayDialDragRef = useRef<{
    half: 'air' | 'water';
    startX: number;
    startY: number;
    moved: boolean;
    holdTriggered: boolean;
    holdTimeoutId: number | null;
  } | null>(null);
  const activeDragDialRef = useRef<'energy' | null>(null);
  const leftDialDragRef = useRef<{
    half: 'freq' | 'timer';
    startX: number;
    startY: number;
    moved: boolean;
    holdTriggered: boolean;
    holdTimeoutId: number | null;
    dragMaxTimer: number;
  } | null>(null);

  useEffect(() => {
    const initial = activeProtocol.steps?.[0]?.settings ?? activeProtocol.settings;
    if (initial.pulseMode === 'R-SWEEPS') {
      setRSweepsDraft(initial.rSweepsConfig ?? DEFAULT_R_SWEEPS_CONFIG);
      setShowRSweepsModal(true);
    } else {
      setShowRSweepsModal(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProtocol.id]);

  useEffect(() => {
    clearPowerTimers();
    setShowShutdownDialog(false);
    setShowSettingsShade(false);
    setShowServicePassword(false);
    setShowServiceMode(false);
    setShowCoolantRefill(false);
    setShowUserAuth(true);
    setActivePopover(null);
    setMenuCategory(null);
    setScreenView('home');
    setPowerPhase('initializing');
    setBootFading(false);
    const fadeId = window.setTimeout(() => {
      setBootFading(true);
    }, 1750);
    const doneId = window.setTimeout(() => {
      setPowerPhase('running');
      setBootFading(false);
    }, 2050);
    powerTimersRef.current = [fadeId, doneId];
    return () => {
      clearPowerTimers();
    };
  }, [consoleSessionKey]);

  useEffect(() => {
    const el = screenHostRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScreenScale(w / 1024);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (leftDialDragRef.current?.holdTimeoutId !== null && leftDialDragRef.current?.holdTimeoutId !== undefined) {
        window.clearTimeout(leftDialDragRef.current.holdTimeoutId);
      }
      if (sprayDialDragRef.current?.holdTimeoutId !== null && sprayDialDragRef.current?.holdTimeoutId !== undefined) {
        window.clearTimeout(sprayDialDragRef.current.holdTimeoutId);
      }
    };
  }, []);

  const protocolSteps: ProtocolStep[] =
    activeProtocol.steps && activeProtocol.steps.length > 0
      ? activeProtocol.steps
      : activeProtocol.twinLightSecondStep
      ? [
          { stepNumber: 1, label: 'Step 1', settings: activeProtocol.settings },
          {
            stepNumber: 2,
            label: activeProtocol.twinLightSecondStep.label || 'Step 2',
            settings: activeProtocol.twinLightSecondStep.settings,
          },
        ]
      : [];
  const activeStep = protocolSteps.find((s) => s.stepNumber === activeStepNumber);
  const activeStepDefaultSettings = activeStep?.settings ?? activeProtocol.settings;
  const isModifiedFromDefault = areSettingsModified(
    settings,
    activeStepDefaultSettings
  );

  const supportsNd = activeModelProfile.wavelengths.includes('Nd:YAG');
  const isEr = settings.wavelength === 'Er:YAG';
  const availableModes = isEr
    ? activeModelProfile.erPulseModes
    : activeModelProfile.ndPulseModes;
  const modelMaxPowerW = isEr
    ? activeModelProfile.maxPowerErW
    : activeModelProfile.maxPowerNdW || activeModelProfile.maxPowerErW;
  const modelMaxEnergyMj = isEr
    ? activeModelProfile.maxEnergyErMj
    : activeModelProfile.maxEnergyNdMj || activeModelProfile.maxEnergyErMj;
  const modelMaxFreqHz = isEr
    ? activeModelProfile.maxFrequencyErHz
    : activeModelProfile.maxFrequencyNdHz || activeModelProfile.maxFrequencyErHz;

  const allWavelengthHandpieces = handpieces.filter(
    (hp) => hp.wavelength === settings.wavelength
  );
  const allowedIds =
    activeStep?.allowedHandpieceIds && activeStep.allowedHandpieceIds.length > 0
      ? activeStep.allowedHandpieceIds
      : activeProtocol.allowedHandpieceIds;
  const filteredWavelengthHandpieces =
    allowedIds && allowedIds.length > 0
      ? allWavelengthHandpieces.filter((hp) => allowedIds.includes(hp.id))
      : allWavelengthHandpieces;
  const wavelengthHandpieces =
    filteredWavelengthHandpieces.length > 0
      ? filteredWavelengthHandpieces
      : allWavelengthHandpieces;
  const currentHandpiece =
    wavelengthHandpieces.find((hp) => hp.id === settings.handpieceId) ||
    handpieces.find((hp) => hp.id === settings.handpieceId) ||
    wavelengthHandpieces[0] ||
    handpieces[0];

  const liveSession = useLiveTreatmentSession(
    systemState === 'READY',
    isFiring,
    pulseCount,
    cumulativeEnergyJ
  );
  const showLiveTreatmentInfo =
    screenView === 'treatment' &&
    systemState === 'READY' &&
    systemSettings.liveTreatmentInfo !== false &&
    isLiveTreatmentInfoHandpiece(currentHandpiece);

  const centerMetric = settings.centerDialMetric ?? 'mJ';
  const isMwMetric = centerMetric === 'mW';
  const isPowerWMetric = centerMetric === 'W';
  const isFluenceMetric = centerMetric === 'J/cm2';
  const isIrradianceMetric = centerMetric === 'W/cm2';
  const effectiveSpotMm = getEffectiveSpotMm(settings, currentHandpiece);
  const effectiveAreaCm2 = computeSpotAreaCm2(effectiveSpotMm);

  const activeRSweepsConfig =
    settings.rSweepsConfig ??
    (settings.pulseMode === 'R-SWEEPS' ? DEFAULT_R_SWEEPS_CONFIG : undefined);

  const maxPowerMw =
    settings.maxPowerMw ?? (settings.pulseMode === 'R-SWEEPS' ? 900 : 600);
  const midPowerMw =
    settings.midPowerMw ??
    (settings.pulseMode === 'R-SWEEPS' ? 600 : Math.round(maxPowerMw / 2));
  const currentPowerMw = Math.round(settings.powerW * 1000);

  const scaleMaxPowerW = Math.min(modelMaxPowerW, settings.scaleMaxPowerW ?? 10);
  const treatmentMaxPowerW = Math.min(
    scaleMaxPowerW,
    settings.maxPowerW ?? scaleMaxPowerW
  );
  const minPowerW = settings.minPowerW ?? 0.25;

  const scaleMaxEnergy = Math.min(
    modelMaxEnergyMj,
    settings.scaleMaxEnergyMj ?? (isEr ? Math.min(700, modelMaxEnergyMj) : 300)
  );
  const treatmentMaxEnergy = Math.min(
    scaleMaxEnergy,
    settings.maxEnergyMj ?? scaleMaxEnergy
  );
  const minEnergy = settings.minEnergyMj ?? 5;

  const currentFluence =
    settings.fluenceJcm2 ??
    Number(Math.max(0.1, computeFluenceJcm2(settings.energyMj, effectiveSpotMm)).toFixed(1));
  const scaleMaxFluence = settings.scaleMaxFluenceJcm2 ?? 10;
  const treatmentMaxFluence = Math.min(
    scaleMaxFluence,
    settings.maxFluenceJcm2 ?? scaleMaxFluence
  );
  const minFluence = settings.minFluenceJcm2 ?? 0.5;

  const currentIrradiance =
    settings.irradianceWcm2 ??
    Number(Math.max(0.05, computeIrradianceWcm2(settings.powerW, effectiveSpotMm)).toFixed(2));
  const scaleMaxIrradiance = settings.scaleMaxIrradianceWcm2 ?? 1.2;
  const treatmentMaxIrradiance = Math.min(
    scaleMaxIrradiance,
    settings.maxIrradianceWcm2 ?? scaleMaxIrradiance
  );
  const minIrradiance = settings.minIrradianceWcm2 ?? 0.05;

  const dialScaleMax = isPowerWMetric
    ? scaleMaxPowerW
    : isFluenceMetric
    ? scaleMaxFluence
    : isIrradianceMetric
    ? scaleMaxIrradiance
    : scaleMaxEnergy;
  const dialTreatmentMax = isPowerWMetric
    ? treatmentMaxPowerW
    : isFluenceMetric
    ? treatmentMaxFluence
    : isIrradianceMetric
    ? treatmentMaxIrradiance
    : treatmentMaxEnergy;
  const dialMin = isPowerWMetric
    ? minPowerW
    : isFluenceMetric
    ? minFluence
    : isIrradianceMetric
    ? minIrradiance
    : minEnergy;
  const dialCurrent = isPowerWMetric
    ? settings.powerW
    : isFluenceMetric
    ? currentFluence
    : isIrradianceMetric
    ? currentIrradiance
    : settings.energyMj;

  const formatDialScaleLabel = (val: number) => {
    if (isPowerWMetric) {
      return Number.isInteger(val) ? `${val}` : val.toFixed(2).replace(/0$/, '');
    }
    if (isFluenceMetric) return Number.isInteger(val) ? `${val}` : val.toFixed(1);
    if (isIrradianceMetric) return val.toFixed(2).replace(/0$/, '');
    return `${val}`;
  };

  const maxFreq = Math.min(modelMaxFreqHz, settings.maxFrequencyHz ?? modelMaxFreqHz);
  const minFreq = 1;
  const timerEnabled = settings.timerEnabled !== false;
  const displayTimerSec = settings.timerSec ?? 60;
  const timerExpired = timerEnabled && displayTimerSec <= 0;
  const maxTimer =
    (activeStepDefaultSettings.timerSec ?? 60) <= 30 && displayTimerSec <= 30
      ? 30
      : displayTimerSec > 60
      ? 120
      : 60;
  const airEnabled = settings.airEnabled ?? settings.sprayEnabled !== false;
  const waterEnabled = settings.waterEnabled ?? settings.sprayEnabled !== false;
  const anySprayEnabled = airEnabled || waterEnabled;
  const maxSpray = settings.maxSprayLevel ?? 9;

  // Dial ratios
  const treatmentMaxMw = Math.min(
    maxPowerMw,
    Math.max(midPowerMw, currentPowerMw)
  );
  const mwTrackEndDeg = 230 + (treatmentMaxMw / maxPowerMw) * 260;
  const energyTrackEndDeg = 230 + (dialTreatmentMax / dialScaleMax) * 260;
  const energyMinDeg = 230 + (dialMin / dialScaleMax) * 260;
  const currentEnergyDeg =
    230 +
    (Math.min(dialTreatmentMax, Math.max(dialMin, dialCurrent)) / dialScaleMax) *
      260;
  const currentMwDeg =
    230 + (Math.min(maxPowerMw, Math.max(0, currentPowerMw)) / maxPowerMw) * 260;

  const freqRatio = Math.min(1, Math.max(0, settings.frequencyHz / maxFreq));
  const timerRatio = Math.min(1, Math.max(0, displayTimerSec / maxTimer));
  const airRatio = Math.min(1, Math.max(0, settings.airLevel / maxSpray));
  const waterRatio = Math.min(1, Math.max(0, settings.waterLevel / maxSpray));

  // Interactive dial pointer scrubbers
  const updateEnergyFromPoint = (clientX: number, clientY: number) => {
    const svg = energySvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    // Arc runs from 230 deg clockwise through 0 to 130 deg (total span = 260 deg)
    let offset = deg >= 230 ? deg - 230 : deg + 130;
    if (offset > 260) {
      offset = offset > 310 ? 0 : 260;
    }
    const pct = Math.min(1, Math.max(0, offset / 260));
    if (isMwMetric) {
      const capMw = activeRSweepsConfig ? maxPowerMw : midPowerMw;
      const nextMw = Math.min(
        capMw,
        Math.max(15, Math.round((pct * maxPowerMw) / 15) * 15)
      );
      const pulses = settings.dualPulse ? 2 : 1;
      const nextEnergyMj = Number(
        (nextMw / (pulses * Math.max(1, settings.frequencyHz))).toFixed(1)
      );
      onUpdateSettings({
        powerW: Number((nextMw / 1000).toFixed(3)),
        energyMj: nextEnergyMj,
      });
      return;
    }

    if (isPowerWMetric) {
      const stepW = scaleMaxPowerW <= 10 ? 0.25 : 0.5;
      const rawW = Math.round((pct * scaleMaxPowerW) / stepW) * stepW;
      const nextW = Number(
        Math.min(treatmentMaxPowerW, Math.max(minPowerW, rawW)).toFixed(2)
      );
      const pulses = settings.dualPulse ? 2 : 1;
      const nextEnergyMj = Number(
        ((nextW * 1000) / (Math.max(0.5, settings.frequencyHz) * pulses)).toFixed(1)
      );
      onUpdateSettings({
        powerW: nextW,
        energyMj: nextEnergyMj,
      });
      return;
    }

    if (isFluenceMetric) {
      const step = scaleMaxFluence <= 15 ? 0.1 : scaleMaxFluence >= 100 ? 5 : 0.5;
      const rawFluence = Math.round((pct * scaleMaxFluence) / step) * step;
      const nextFluence = Number(
        Math.min(treatmentMaxFluence, Math.max(minFluence, rawFluence)).toFixed(1)
      );
      const nextEnergyMj = Number((nextFluence * effectiveAreaCm2 * 1000).toFixed(1));
      onUpdateSettings({
        fluenceJcm2: nextFluence,
        energyMj: nextEnergyMj,
        powerW: computePowerWFromFluence(
          nextFluence,
          effectiveSpotMm,
          settings.frequencyHz,
          settings.dualPulse
        ),
      });
      return;
    }

    if (isIrradianceMetric) {
      const step = 0.05;
      const rawIrr = Math.round((pct * scaleMaxIrradiance) / step) * step;
      const nextIrr = Number(
        Math.min(treatmentMaxIrradiance, Math.max(minIrradiance, rawIrr)).toFixed(2)
      );
      const nextPowerW = Number((nextIrr * effectiveAreaCm2).toFixed(3));
      const pulses = settings.dualPulse ? 2 : 1;
      const nextEnergyMj = Number(
        ((nextPowerW * 1000) / (Math.max(0.5, settings.frequencyHz) * pulses)).toFixed(1)
      );
      onUpdateSettings({
        irradianceWcm2: nextIrr,
        powerW: nextPowerW,
        energyMj: nextEnergyMj,
      });
      return;
    }

    const raw = Math.round((pct * scaleMaxEnergy) / 5) * 5;
    const pulses = settings.dualPulse ? 2 : 1;
    const powerCapEnergy =
      modelMaxPowerW > 0
        ? Math.max(
            minEnergy,
            Math.floor(
              ((modelMaxPowerW * 1000) /
                (Math.max(0.5, settings.frequencyHz) * pulses)) /
                5
            ) * 5
          )
        : treatmentMaxEnergy;
    const next = Math.min(
      Math.min(treatmentMaxEnergy, powerCapEnergy),
      Math.max(minEnergy, raw)
    );
    onUpdateSettings({
      energyMj: next,
      powerW: computePowerW(next, settings.frequencyHz, settings.dualPulse),
    });
  };

  const updateFreqFromPoint = (clientX: number, clientY: number) => {
    const svg = freqSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    // Upper arc runs from 270 deg clockwise through 0 to 90 deg (span = 180 deg)
    const offset = dy > 0 ? (dx < 0 ? 0 : 180) : deg >= 180 ? deg - 270 : deg + 90;
    const pct = Math.min(1, Math.max(0, offset / 180));
    const next =
      maxFreq <= 10
        ? Math.min(maxFreq, Math.max(minFreq, Math.round(pct * maxFreq * 2) / 2))
        : Math.min(maxFreq, Math.max(minFreq, Math.round(pct * maxFreq)));
    if (isPowerWMetric || isMwMetric) {
      const pulses = settings.dualPulse ? 2 : 1;
      onUpdateSettings({
        frequencyHz: next,
        energyMj: Number(
          ((settings.powerW * 1000) / (Math.max(0.5, next) * pulses)).toFixed(1)
        ),
      });
      return;
    }
    if (isFluenceMetric) {
      onUpdateSettings({
        frequencyHz: next,
        powerW: computePowerWFromFluence(
          currentFluence,
          effectiveSpotMm,
          next,
          settings.dualPulse
        ),
      });
      return;
    }
    if (isIrradianceMetric) {
      const pulses = settings.dualPulse ? 2 : 1;
      const nextPowerW = Number((currentIrradiance * effectiveAreaCm2).toFixed(3));
      onUpdateSettings({
        frequencyHz: next,
        powerW: nextPowerW,
        energyMj: Number(((nextPowerW * 1000) / (Math.max(0.5, next) * pulses)).toFixed(1)),
      });
      return;
    }
    const pulses = settings.dualPulse ? 2 : 1;
    let nextEnergy = settings.energyMj;
    let nextPower = computePowerW(nextEnergy, next, settings.dualPulse);
    if (modelMaxPowerW > 0 && nextPower > modelMaxPowerW) {
      nextEnergy = Math.max(
        minEnergy,
        Math.floor(((modelMaxPowerW * 1000) / (Math.max(0.5, next) * pulses)) / 5) * 5
      );
      nextPower = computePowerW(nextEnergy, next, settings.dualPulse);
    }
    onUpdateSettings({
      frequencyHz: next,
      energyMj: nextEnergy,
      powerW: nextPower,
    });
  };

  const updateTimerFromPoint = (
    clientX: number,
    clientY: number,
    dialMaxTimer: number
  ) => {
    const svg = freqSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    // Bottom arc runs counter-clockwise from 266 deg (left) through 180 deg to 104 deg (162 deg span)
    const offsetFromLeft = dy <= 0 ? (dx < 0 ? 0 : 180) : 270 - deg;
    const pct = Math.min(1, Math.max(0, (offsetFromLeft - 4) / 162));
    const nextTimer = Math.min(
      dialMaxTimer,
      Math.max(1, Math.round(pct * dialMaxTimer))
    );
    onUpdateSettings({ timerSec: nextTimer, timerEnabled: true });
  };

  const handleLeftDialPointerDown = (e: React.PointerEvent<SVGCircleElement>) => {
    const svg = freqSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cy = rect.top + rect.height / 2;
    const half: 'freq' | 'timer' = e.clientY <= cy ? 'freq' : 'timer';

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if synthetic event
    }

    if (half === 'freq') {
      leftDialDragRef.current = {
        half: 'freq',
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        holdTriggered: false,
        holdTimeoutId: null,
        dragMaxTimer: maxTimer,
      };
      updateFreqFromPoint(e.clientX, e.clientY);
    } else {
      const currentEnabled = settings.timerEnabled !== false;
      const holdTimeoutId = window.setTimeout(() => {
        if (leftDialDragRef.current && !leftDialDragRef.current.moved) {
          leftDialDragRef.current.holdTriggered = true;
          onUpdateSettings({ timerEnabled: !currentEnabled });
        }
      }, 450);

      leftDialDragRef.current = {
        half: 'timer',
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        holdTriggered: false,
        holdTimeoutId,
        dragMaxTimer: maxTimer,
      };
    }
  };

  const handleLeftDialPointerMove = (e: React.PointerEvent<SVGCircleElement>) => {
    const state = leftDialDragRef.current;
    if (!state) return;

    if (state.half === 'freq') {
      updateFreqFromPoint(e.clientX, e.clientY);
      return;
    }

    if (state.holdTriggered) return;

    const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
    if (!state.moved && dist > 6) {
      state.moved = true;
      if (state.holdTimeoutId !== null) {
        window.clearTimeout(state.holdTimeoutId);
        state.holdTimeoutId = null;
      }
    }
    if (state.moved) {
      updateTimerFromPoint(e.clientX, e.clientY, state.dragMaxTimer);
    }
  };

  const handleLeftDialPointerUp = (e: React.PointerEvent<SVGCircleElement>) => {
    const state = leftDialDragRef.current;
    leftDialDragRef.current = null;
    if (!state) return;

    if (state.holdTimeoutId !== null) {
      window.clearTimeout(state.holdTimeoutId);
    }

    if (state.half === 'timer' && !state.moved && !state.holdTriggered) {
      const svg = freqSvgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const svgX = ((e.clientX - rect.left) / rect.width) * 220;
      const svgY = ((e.clientY - rect.top) / rect.height) * 220;
      const distFromCenter = Math.hypot(svgX - 110, svgY - 110);

      if (distFromCenter < 56) {
        if (svgX < 88) {
          onUpdateSettings({
            timerSec: Math.max(1, (settings.timerSec ?? 60) - 5),
            timerEnabled: true,
          });
        } else if (svgX > 132) {
          const presetSec = activeProtocol.settings.timerSec ?? 60;
          const nextSec =
            settings.timerSec === presetSec
              ? Math.min(state.dragMaxTimer, presetSec + 5)
              : presetSec;
          onUpdateSettings({
            timerSec: nextSec,
            timerEnabled: true,
          });
        } else {
          const cur = settings.timerSec ?? 60;
          const nextSec = cur + 5 > state.dragMaxTimer ? 5 : cur + 5;
          onUpdateSettings({
            timerSec: nextSec,
            timerEnabled: true,
          });
        }
      } else {
        updateTimerFromPoint(e.clientX, e.clientY, state.dragMaxTimer);
      }
    }
  };

  const handleLeftDialPointerCancel = () => {
    if (leftDialDragRef.current?.holdTimeoutId !== null && leftDialDragRef.current?.holdTimeoutId !== undefined) {
      window.clearTimeout(leftDialDragRef.current.holdTimeoutId);
    }
    leftDialDragRef.current = null;
  };

  const updateSprayFromPoint = (
    clientX: number,
    clientY: number,
    half: 'air' | 'water'
  ) => {
    const svg = spraySvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    if (half === 'air') {
      // Top 180° adjusts Air (0 on left 9 o'clock clockwise over top to maxSpray on right)
      const offsetFromLeft =
        dy > 0 ? (dx < 0 ? 0 : 180) : deg >= 180 ? deg - 270 : deg + 90;
      const pct = Math.min(1, Math.max(0, (offsetFromLeft - 2) / 168));
      const nextAir = Math.min(maxSpray, Math.max(0, Math.round(pct * maxSpray)));
      onUpdateSettings({ airLevel: nextAir, airEnabled: true });
    } else {
      // Bottom 180° adjusts Water (0 on left 9 o'clock counter-clockwise along bottom to maxSpray on right)
      const offsetFromLeft = dy <= 0 ? (dx < 0 ? 0 : 180) : 270 - deg;
      const pct = Math.min(1, Math.max(0, (offsetFromLeft - 2) / 168));
      const nextWater = Math.min(maxSpray, Math.max(0, Math.round(pct * maxSpray)));
      onUpdateSettings({ waterLevel: nextWater, waterEnabled: true });
    }
  };

  const handleSprayPointerDown = (e: React.PointerEvent<SVGCircleElement>) => {
    const svg = spraySvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cy = rect.top + rect.height / 2;
    const half: 'air' | 'water' = e.clientY <= cy ? 'air' : 'water';
    const currentHalfEnabled = half === 'air' ? airEnabled : waterEnabled;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if synthetic event
    }

    const holdTimeoutId = window.setTimeout(() => {
      if (sprayDialDragRef.current && !sprayDialDragRef.current.moved) {
        sprayDialDragRef.current.holdTriggered = true;
        if (half === 'air') {
          onUpdateSettings({ airEnabled: !currentHalfEnabled });
        } else {
          onUpdateSettings({ waterEnabled: !currentHalfEnabled });
        }
      }
    }, 450);

    sprayDialDragRef.current = {
      half,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      holdTriggered: false,
      holdTimeoutId,
    };
  };

  const handleSprayPointerMove = (e: React.PointerEvent<SVGCircleElement>) => {
    const state = sprayDialDragRef.current;
    if (!state || state.holdTriggered) return;

    const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
    if (!state.moved && dist > 6) {
      state.moved = true;
      if (state.holdTimeoutId !== null) {
        window.clearTimeout(state.holdTimeoutId);
        state.holdTimeoutId = null;
      }
    }
    if (state.moved) {
      updateSprayFromPoint(e.clientX, e.clientY, state.half);
    }
  };

  const handleSprayPointerUp = (e: React.PointerEvent<SVGCircleElement>) => {
    const state = sprayDialDragRef.current;
    sprayDialDragRef.current = null;
    if (!state) return;

    if (state.holdTimeoutId !== null) {
      window.clearTimeout(state.holdTimeoutId);
    }

    if (!state.moved && !state.holdTriggered) {
      const halfEnabled = state.half === 'air' ? airEnabled : waterEnabled;
      if (!halfEnabled) return;
      const svg = spraySvgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const svgX = ((e.clientX - rect.left) / rect.width) * 220;
      const svgY = ((e.clientY - rect.top) / rect.height) * 220;
      const distFromCenter = Math.hypot(svgX - 110, svgY - 110);
      if (distFromCenter >= 52) {
        updateSprayFromPoint(e.clientX, e.clientY, state.half);
      }
    }
  };

  const handleSprayPointerCancel = () => {
    if (
      sprayDialDragRef.current?.holdTimeoutId !== null &&
      sprayDialDragRef.current?.holdTimeoutId !== undefined
    ) {
      window.clearTimeout(sprayDialDragRef.current.holdTimeoutId);
    }
    sprayDialDragRef.current = null;
  };

  const handleResetToPreset = () => {
    const base = activeStepDefaultSettings;
    onUpdateSettings({
      minEnergyMj: undefined,
      maxEnergyMj: undefined,
      scaleMaxEnergyMj: undefined,
      minPowerW: undefined,
      maxPowerW: undefined,
      scaleMaxPowerW: undefined,
      centerDialMetric: undefined,
      fluenceJcm2: undefined,
      minFluenceJcm2: undefined,
      maxFluenceJcm2: undefined,
      scaleMaxFluenceJcm2: undefined,
      irradianceWcm2: undefined,
      minIrradianceWcm2: undefined,
      maxIrradianceWcm2: undefined,
      scaleMaxIrradianceWcm2: undefined,
      maxPowerMw: undefined,
      midPowerMw: undefined,
      dualPulse: undefined,
      maxFrequencyHz: undefined,
      timerEnabled: undefined,
      maxSprayLevel: undefined,
      sprayEnabled: undefined,
      airEnabled: undefined,
      waterEnabled: undefined,
      spotDiameterMm: undefined,
      tipDiameterUm: undefined,
      sweepsMode: undefined,
      rSweepsConfig: undefined,
      smoothPulses: undefined,
      subpulseLabel: undefined,
      ...base,
    });
  };

  const openRSweepsModal = () => {
    const cfg = activeRSweepsConfig;
    if (!cfg) return;
    setRSweepsDraft({ ...cfg });
    setShowRSweepsModal(true);
  };

  const applyRSweepsDraft = () => {
    const { powerW, energyMj, tipDiameterUm } = computeRSweepsParams(
      rSweepsDraft,
      settings.frequencyHz
    );
    onUpdateSettings({
      rSweepsConfig: { ...rSweepsDraft },
      centerDialMetric: 'mW',
      maxPowerMw: 900,
      midPowerMw: 600,
      maxEnergyMj: 30,
      maxFrequencyHz: 20,
      powerW,
      energyMj,
      tipDiameterUm,
    });
    setShowRSweepsModal(false);
  };

  const handleSavePresetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onSaveCustomPreset(
      customName.trim(),
      customIndication.trim() || `Saved ${activeModelProfile.name} teaching setting`,
      customNote.trim() || activeProtocol.clinicalNote
    );
    setCustomName('');
    setCustomIndication('');
    setCustomNote('');
    setShowSaveModal(false);
  };

  const handleConfirmShutdown = () => {
    onFootswitchChange(false);
    if (systemState === 'READY') {
      onToggleSystemState();
    }
    setShowShutdownDialog(false);
    setShowSettingsShade(false);
    setShowServicePassword(false);
    setShowServiceMode(false);
    setShowCoolantRefill(false);
    setShowUserAuth(false);
    clearPowerTimers();
    setBootFading(false);
    setPowerPhase('shutting-down');
    const offId = window.setTimeout(() => {
      setPowerPhase('off');
    }, 2000);
    powerTimersRef.current = [offId];
  };

  const handlePowerOn = () => {
    clearPowerTimers();
    setBootFading(false);
    setPowerPhase('initializing');
    setShowShutdownDialog(false);
    setMenuCategory(null);
    setScreenView('home');
    onRequestSystemPicker();
  };

  const handleTopPullPointerDown = (
    e: React.PointerEvent<HTMLElement>,
    clickAction?: 'open-settings' | 'go-treatment'
  ) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
    settingsDragRef.current = {
      mode: 'open',
      startY: e.clientY,
      currentPx: 0,
      moved: false,
      clickAction,
    };
  };

  const handleTopPullPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = settingsDragRef.current;
    if (!drag || drag.mode !== 'open') return;
    const rawDy = e.clientY - drag.startY;
    if (!drag.moved && rawDy > 10) {
      drag.moved = true;
    }
    if (drag.moved) {
      const scaledDy = rawDy / Math.max(0.25, screenScale);
      const nextPx = Math.min(640, Math.max(0, scaledDy));
      drag.currentPx = nextPx;
      setSettingsDragPx(nextPx);
    }
  };

  const handleTopPullPointerUp = () => {
    const drag = settingsDragRef.current;
    settingsDragRef.current = null;
    if (!drag || drag.mode !== 'open') return;
    setSettingsDragPx(null);
    if (!drag.moved) {
      if (drag.clickAction === 'open-settings') {
        setShowSettingsShade(true);
      } else if (drag.clickAction === 'go-treatment') {
        setScreenView('treatment');
      }
      return;
    }
    if (drag.currentPx > 120) {
      setShowSettingsShade(true);
    } else {
      setShowSettingsShade(false);
    }
  };

  const handleTopPullPointerCancel = () => {
    settingsDragRef.current = null;
    setSettingsDragPx(null);
  };

  const handleBottomShadePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
    settingsDragRef.current = {
      mode: 'close',
      startY: e.clientY,
      currentPx: 640,
      moved: false,
      clickAction: 'close-settings',
    };
  };

  const handleBottomShadePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = settingsDragRef.current;
    if (!drag || drag.mode !== 'close') return;
    const rawDy = e.clientY - drag.startY;
    if (!drag.moved && Math.abs(rawDy) > 8) {
      drag.moved = true;
    }
    if (drag.moved) {
      const scaledDy = rawDy / Math.max(0.25, screenScale);
      const nextPx = Math.min(640, Math.max(0, 640 + scaledDy));
      drag.currentPx = nextPx;
      setSettingsDragPx(nextPx);
    }
  };

  const handleBottomShadePointerUp = () => {
    const drag = settingsDragRef.current;
    settingsDragRef.current = null;
    if (!drag || drag.mode !== 'close') return;
    setSettingsDragPx(null);
    if (!drag.moved) {
      setShowSettingsShade(false);
      return;
    }
    if (drag.currentPx < 500) {
      setShowSettingsShade(false);
    } else {
      setShowSettingsShade(true);
    }
  };

  const handleBottomShadePointerCancel = () => {
    settingsDragRef.current = null;
    setSettingsDragPx(null);
  };

  const menuProcedures = menuCategory
    ? allProtocols.filter((p) => p.category === menuCategory)
    : [];
  const customProtocols = allProtocols.filter((p) => p.isCustom);
  const protocolCategoriesPresent = new Set(
    allProtocols.filter((p) => p.category !== 'CUSTOM').map((p) => p.category)
  );
  const visibleCategories: ProtocolCategory[] = Array.from(
    new Set([
      ...activeModelProfile.categories.filter(
        (cat) => cat === 'EXPERT' || protocolCategoriesPresent.has(cat) || allProtocols.length === 0
      ),
      ...allProtocols
        .filter((p) => p.category !== 'CUSTOM')
        .map((p) => p.category),
    ])
  );

  const renderCategoryIcon = (category: ProtocolCategory, size: number) => {
    const customUrl = guiAssets.categoryIcons[category];
    if (customUrl) {
      return (
        <img
          src={customUrl}
          alt={category}
          style={{ width: size, height: size }}
          className="rounded-full object-contain scale-[1.12] shrink-0"
        />
      );
    }
    return <SpecialtyIcon category={category} size={size} />;
  };

  return (
    <div className="bg-[#23262B] rounded-2xl border border-[#383D45] p-3.5 sm:p-5 shadow-md">
      <div data-console-capture-target="true" className="bg-[#23262B] rounded-xl p-1 -m-1">
      {/* Embossed Fotona Bezel Branding */}
      <div className="flex items-center justify-between px-2 pb-2.5">
        <span className="text-[11px] font-medium text-slate-400">
          {activeModelProfile.bezelTitle}
        </span>
        <div className="text-center select-none flex flex-col items-center">
          {guiAssets.fotonaLogoUrl ? (
            <img
              src={guiAssets.fotonaLogoUrl}
              alt="Fotona"
              className="h-7 w-auto object-contain"
            />
          ) : (
            <>
              <div className="text-base font-bold tracking-tight text-slate-300 leading-none">
                Fotona
              </div>
              <div className="text-[9px] tracking-wide text-slate-500 mt-0.5">
                choose perfection
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowTegiTray((prev) => !prev)}
          className="text-[11px] font-medium text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap"
        >
          {showTegiTray ? 'Hide TeGI Drawer' : 'TeGI & Telemetry'}
        </button>
      </div>

      {/* Inner Matte Screen Glass Frame (Fixed 16:10 Fotona Screen Ratio = 1024x640, Responsively Scaled) */}
      <div
        ref={screenHostRef}
        className="teaching-cursor-surface relative w-full aspect-[16/10] bg-[#F2F6F8] text-[#1E242B] rounded-lg border-2 border-[#141619] overflow-hidden shadow-inner"
      >
        <div
          style={{
            width: 1024,
            height: 640,
            transform: `scale(${screenScale})`,
            transformOrigin: 'top left',
            filter: `brightness(${(0.65 + (systemSettings.brightness / 100) * 0.7).toFixed(2)})`,
          }}
          className="absolute top-0 left-0 flex flex-col"
        >
        {screenView === 'home' ? (
          /* ================= HOME / SPECIALTY MENU SCREEN ================= */
          <div className="flex flex-col w-full h-full">
            {/* Top Thin LightWalker II Header (supports top-down swipe to open System Settings) */}
            <div
              onPointerDown={(e) => handleTopPullPointerDown(e)}
              onPointerMove={handleTopPullPointerMove}
              onPointerUp={handleTopPullPointerUp}
              onPointerCancel={handleTopPullPointerCancel}
              className="h-[42px] flex items-center justify-between px-6 bg-[#ECEFF2] border-b border-[#D9DFE5] shrink-0 relative touch-none"
            >
              <div className="flex items-center gap-2">
                {guiAssets.fotonaScreenLogoUrl ? (
                  <img
                    src={guiAssets.fotonaScreenLogoUrl}
                    alt="Fotona"
                    className="h-[28px] w-auto object-contain mix-blend-multiply"
                  />
                ) : (
                  <span className="text-[20px] font-bold tracking-tight text-slate-700 leading-none">
                    Fotona
                    <sup className="text-[#B91C1C] font-bold ml-0.5 text-[14px]">•</sup>
                  </span>
                )}
              </div>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  handleTopPullPointerDown(e, 'open-settings');
                }}
                onPointerMove={handleTopPullPointerMove}
                onPointerUp={handleTopPullPointerUp}
                onPointerCancel={handleTopPullPointerCancel}
                title="Open System Settings (click or drag down)"
                aria-label="Open System Settings"
                className="absolute left-1/2 -translate-x-1/2 top-2 flex flex-col items-center px-4 py-0.5 text-slate-600 hover:text-slate-900 transition-colors touch-none cursor-ns-resize"
              >
                <span className="w-14 h-[2px] bg-slate-500/75 rounded-full mb-1" />
                <svg viewBox="0 0 24 10" className="w-6 h-2.5" fill="currentColor">
                  <polygon points="0,0 24,0 12,10" />
                </svg>
              </button>
              <span className="text-[16px] font-normal text-slate-500 tracking-tight">
                {activeModelProfile.screenTitle}
              </span>
            </div>

            {/* Split Content: Left 3xN Specialty Grid + Right Procedure List */}
            <div className="flex-1 min-h-0 grid grid-cols-12">
              {/* Left Specialty Grid */}
              <div className="col-span-7 px-5 pt-5 pb-4 bg-[#F4F6F8] border-r border-[#DFE4E8] overflow-y-auto">
                <div className="grid grid-cols-3 gap-x-3 gap-y-4">
                  {visibleCategories.map((cat) => {
                    const isSelected = menuCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setMenuCategory(cat)}
                        className="flex flex-col items-center gap-1.5 group focus:outline-none"
                      >
                        <div
                          className={`w-[126px] h-[126px] flex items-center justify-center rounded-full overflow-hidden transition-all ${
                            isSelected
                              ? 'ring-[3.5px] ring-[#2B5B84] shadow-sm'
                              : 'group-hover:ring-2 group-hover:ring-slate-300'
                          }`}
                        >
                          {renderCategoryIcon(cat, 126)}
                        </div>
                        <span
                          className={`text-[13.5px] font-semibold tracking-tight text-center leading-tight uppercase ${
                            isSelected ? 'text-[#2B5B84]' : 'text-[#2C3238]'
                          }`}
                        >
                          {cat}
                        </span>
                      </button>
                    );
                  })}

                  {customProtocols.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMenuCategory('CUSTOM')}
                      className="flex flex-col items-center gap-1.5 group focus:outline-none"
                    >
                      <div
                        className={`w-[126px] h-[126px] flex items-center justify-center rounded-full overflow-hidden transition-all ${
                          menuCategory === 'CUSTOM'
                            ? 'ring-[3.5px] ring-[#2B5B84] shadow-sm'
                            : 'group-hover:ring-2 group-hover:ring-slate-300'
                        }`}
                      >
                        {renderCategoryIcon('CUSTOM', 126)}
                      </div>
                      <span
                        className={`text-[13.5px] font-semibold tracking-tight text-center leading-tight uppercase ${
                          menuCategory === 'CUSTOM' ? 'text-[#2B5B84]' : 'text-[#2C3238]'
                        }`}
                      >
                        FAVORITES ({customProtocols.length})
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Right Procedure Drawer */}
              <div className="col-span-5 flex flex-col bg-[#F6F8F9] min-h-0">
                {/* Right Drawer Header */}
                <div className="h-[70px] flex items-stretch justify-between bg-[#D8DEE4] border-b border-[#C8D0D8] shrink-0">
                  {menuCategory ? (
                    <button
                      type="button"
                      onClick={() => setScreenView('treatment')}
                      className="flex-1 flex items-center gap-5 px-5 text-left hover:bg-[#CFD6DD] transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5 text-white shrink-0" />
                      <span className="text-[17px] font-medium tracking-wide text-[#2B5B84] uppercase">
                        {menuCategory}
                      </span>
                    </button>
                  ) : (
                    <div className="flex-1 flex items-center pl-[74px] pr-5">
                      <span className="text-[18px] font-normal tracking-tight text-[#2B5B84]">
                        Fotona
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowShutdownDialog(true)}
                    title="Shut Down Machine"
                    aria-label="Shut down machine"
                    className="w-[78px] flex items-center justify-center transition-colors shrink-0 bg-[#111827] text-white hover:bg-[#1E293B]"
                  >
                    <Power className="w-7 h-7" />
                  </button>
                </div>

                {/* Right Drawer Body: Welcome Prompt or Vertical Procedure List */}
                {!menuCategory ? (
                  <div className="relative flex-1 min-h-0 overflow-hidden bg-[#F4F6F8] flex flex-col items-center justify-center px-6">
                    {/* Right-Edge Textured Molar Contour & Target Ring Motif */}
                    <svg
                      viewBox="0 0 220 340"
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute right-[-26px] top-[34px] w-[210px] h-[330px] opacity-85"
                    >
                      <defs>
                        <radialGradient id="toothRippleShade" cx="35%" cy="32%" r="72%">
                          <stop offset="0%" stopColor="#DDE1E6" stopOpacity="0.95" />
                          <stop offset="55%" stopColor="#D3D8DE" stopOpacity="0.7" />
                          <stop offset="100%" stopColor="#F4F6F8" stopOpacity="0" />
                        </radialGradient>
                      </defs>
                      {/* Soft organic molar & root silhouette */}
                      <path
                        d="M115 36 C74 36 42 74 44 114 C46 146 67 167 86 196 C106 226 126 276 148 308 C160 326 176 318 176 292 C176 258 164 222 170 198 C178 166 212 150 214 108 C216 64 172 36 115 36 Z"
                        fill="url(#toothRippleShade)"
                      />
                      {/* Concentric acoustic/laser ripple rings */}
                      {[16, 26, 36, 46, 56, 66, 76, 86, 98, 110, 124, 138, 152, 168].map(
                        (r, idx) => (
                          <circle
                            key={r}
                            cx="96"
                            cy="104"
                            r={r}
                            fill="none"
                            stroke="#C8CED5"
                            strokeOpacity={Math.max(0.14, 0.52 - idx * 0.025)}
                            strokeWidth="2.4"
                          />
                        )
                      )}
                      {/* Crimson concentric bullseye target */}
                      <circle
                        cx="96"
                        cy="104"
                        r="14"
                        fill="none"
                        stroke="#B83B3E"
                        strokeOpacity="0.72"
                        strokeWidth="1.6"
                      />
                      <circle
                        cx="96"
                        cy="104"
                        r="9"
                        fill="none"
                        stroke="#B83B3E"
                        strokeOpacity="0.82"
                        strokeWidth="1.6"
                      />
                      <circle
                        cx="96"
                        cy="104"
                        r="4.2"
                        fill="none"
                        stroke="#B83B3E"
                        strokeOpacity="0.9"
                        strokeWidth="1.6"
                      />
                    </svg>

                    <div className="relative z-10 flex flex-col items-center text-center mt-2">
                      <h2 className="text-[25px] font-light tracking-[-0.01em] text-[#454B52] whitespace-nowrap">
                        Welcome to Fotona
                        <sup className="text-[14px] font-normal ml-0.5 text-[#525860]">
                          ®
                        </sup>
                      </h2>

                      <div className="mt-[64px] text-[18px] font-light leading-[1.32] text-[#646B73]">
                        <div>please select</div>
                        <div>procedure group</div>
                      </div>

                      <div className="mt-3.5 text-[18px] font-light tracking-[0.12em] text-[#646B73]">
                        &lt;&lt;&lt;
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 px-7 py-5 space-y-1.5 overflow-y-auto">
                    {menuProcedures.length === 0 ? (
                      <div className="px-4 py-8 text-center text-[15px] text-slate-400">
                        No procedures in this category. Add one in Admin → Procedures.
                      </div>
                    ) : (
                      menuProcedures.map((proc) => {
                        const isCurrent = activeProtocol.id === proc.id;
                        return (
                          <div
                            key={proc.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onSelectProtocol(proc);
                                setScreenView('treatment');
                                const firstStepSettings =
                                  proc.steps?.[0]?.settings ?? proc.settings;
                                if (firstStepSettings.pulseMode === 'R-SWEEPS') {
                                  setRSweepsDraft(
                                    firstStepSettings.rSweepsConfig ??
                                      DEFAULT_R_SWEEPS_CONFIG
                                  );
                                  setShowRSweepsModal(true);
                                }
                              }}
                              className={`flex-1 text-left px-4 py-2.5 rounded text-[18px] leading-snug transition-colors ${
                                isCurrent
                                  ? 'bg-[#E5ECF3] text-[#2B5B84] font-medium'
                                  : 'text-[#374151] font-normal hover:bg-[#ECEFF2]'
                              }`}
                            >
                              {proc.name}
                            </button>
                            {proc.isCustom && (
                              <button
                                type="button"
                                onClick={() => onDeleteCustomPreset(proc.id)}
                                aria-label={`Delete ${proc.name}`}
                                className="p-1.5 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ================= TREATMENT SCREEN (Photos 1 & 5) ================= */
          <div className="flex flex-col w-full h-full relative">
            {/* Top Bar Strip (134px / 640px = 20.9% matching 16:10 Fotona screen) */}
            <div className="h-[134px] bg-[#E8EEF2] border-b border-[#CFD7DE] relative shrink-0 flex flex-col">
              {/* Upper Continuous Header Row (44px tall, supports top-down pull to open System Settings) */}
              <div
                onPointerDown={(e) => handleTopPullPointerDown(e)}
                onPointerMove={handleTopPullPointerMove}
                onPointerUp={handleTopPullPointerUp}
                onPointerCancel={handleTopPullPointerCancel}
                className="h-[44px] bg-[#EDF2F5] flex items-center justify-between relative shrink-0 touch-none"
              >
                {/* Left Category Label */}
                <div className="w-[356px] pl-[48px] pr-3 flex items-center">
                  <span className="text-[17.5px] font-medium tracking-[0.02em] text-[#3B4E5E] uppercase whitespace-nowrap">
                    {activeProtocol.category}
                  </span>
                </div>

                {/* Center Top Pull-Down Triangle (opens System Settings Shade via click or drag-down) */}
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handleTopPullPointerDown(e, 'open-settings');
                  }}
                  onPointerMove={handleTopPullPointerMove}
                  onPointerUp={handleTopPullPointerUp}
                  onPointerCancel={handleTopPullPointerCancel}
                  title="Open System Settings (click or drag down)"
                  aria-label="Open System Settings"
                  className="absolute left-1/2 top-[11px] -translate-x-1/2 px-3 py-1 text-[#3B5B76] hover:text-[#1E3A52] transition-colors touch-none cursor-ns-resize"
                >
                  <svg viewBox="0 0 60 15" className="w-[54px] h-[13px]" fill="currentColor">
                    <polygon points="0,0 60,0 30,14" />
                  </svg>
                </button>

                {/* Right 3 Parameter Headers aligned directly over the 3 dark tiles */}
                <div className="w-[336px] pr-[6px] grid grid-cols-3 shrink-0">
                  <span className="text-[17px] font-screen-tabular font-medium text-[#78271E] text-center whitespace-nowrap">
                    {isEr ? '2940' : '1064'}
                  </span>
                  <span className="text-[17px] font-screen-tabular font-medium text-[#78271E] text-center whitespace-nowrap">
                    {currentHandpiece.shortCode}
                  </span>
                  <span className="text-[17px] font-screen-tabular font-medium text-[#78271E] text-center whitespace-nowrap">
                    {settings.pulseMode}
                  </span>
                </div>
              </div>

              {/* Lower Control Row (90px tall) */}
              <div className="h-[90px] flex items-stretch relative shrink-0">
                {/* Zone 1: Specialty Tooth Icon (178px) */}
                <button
                  type="button"
                  onClick={() => {
                    setMenuCategory(
                      activeProtocol.category === 'CUSTOM'
                        ? 'CONSERVATIVE'
                        : activeProtocol.category
                    );
                    setScreenView('home');
                  }}
                  title="Open Clinical Categories Menu"
                  className="w-[178px] bg-[#E3E9EE] hover:bg-[#DAE2E8] border-r border-[#D1D9E0] flex items-center justify-center transition-colors shrink-0"
                >
                  {renderCategoryIcon(activeProtocol.category, 68)}
                </button>

                {/* Zone 2: Active Procedure Card (blue top bar at default, red ! badge when modified) */}
                <button
                  type="button"
                  onClick={() => {
                    if (isModifiedFromDefault) {
                      handleResetToPreset();
                      return;
                    }
                    setMenuCategory(
                      activeProtocol.category === 'CUSTOM'
                        ? 'CONSERVATIVE'
                        : activeProtocol.category
                    );
                    setScreenView('home');
                  }}
                  title={
                    isModifiedFromDefault
                      ? 'Parameters modified from default — click to restore default treatment settings'
                      : 'Default settings active — click to open Clinical Categories Menu'
                  }
                  className={`relative w-[178px] border-t-[3px] ${
                    isModifiedFromDefault
                      ? 'border-transparent'
                      : 'border-[#2B5B84]'
                  } bg-[#F5F8FA] hover:bg-white px-2.5 flex flex-col justify-center items-center gap-0.5 transition-colors shrink-0`}
                >
                  {isModifiedFromDefault && (
                    <span
                      aria-label="Modified from default parameters"
                      className="absolute top-[7px] right-[8px] w-[21px] h-[21px] rounded-full flex items-center justify-center bg-gradient-to-b from-[#B82A2E] via-[#8E1B1E] to-[#6E1114] ring-1 ring-[#781417]/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_1px_2px_rgba(15,23,42,0.22)]"
                    >
                      <svg
                        viewBox="0 0 12 16"
                        className="w-[10px] h-[14px]"
                        fill="#FFFFFF"
                        aria-hidden="true"
                      >
                        <path d="M4.8 2.2 H7.2 L6.8 10.2 H5.2 Z" />
                        <circle cx="6" cy="12.9" r="1.35" />
                      </svg>
                    </span>
                  )}
                  <span className="text-[16px] font-medium text-[#2B4358] leading-[1.18] text-center">
                    {activeProtocol.name}
                  </span>
                  {(protocolSteps.length > 1 || settings.subpulseLabel) && (
                    <span className="text-[11px] font-medium text-[#2B5B84] leading-tight text-center truncate max-w-full">
                      {settings.subpulseLabel ||
                        activeStep?.label ||
                        `Step ${activeStepNumber}`}
                    </span>
                  )}
                </button>

                {/* Zone 3: Middle Grey Strip with Heart & Reset Icons (332px) */}
                <div className="flex-1 bg-[#DCE3E8] flex items-center justify-center gap-16 px-4 relative">
                  <button
                    type="button"
                    onClick={() => setShowSaveModal(true)}
                    title="Save current settings to Favorites"
                    aria-label="Save to favorites"
                    className="p-2.5 text-[#1E242B] hover:text-[#B91C1C] transition-colors"
                  >
                    <Heart className="w-[30px] h-[30px]" strokeWidth={1.85} />
                  </button>

                  <button
                    type="button"
                    onClick={handleResetToPreset}
                    title="Reset parameters to protocol default"
                    aria-label="Reset to protocol default"
                    className="p-2.5 text-[#1E242B] hover:text-[#2B5B84] transition-colors"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-[31px] h-[31px]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.85"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5.5 10.5 A 6.8 6.8 0 1 1 8.4 17.6" />
                      <path d="M5.5 6.8 V 10.7 H 9.4" />
                      <path d="M10 10.2 H 15.5" />
                      <path d="M10 12.8 H 15.5" />
                      <path d="M10 15.4 H 14.5" />
                    </svg>
                  </button>
                </div>

                {/* Zone 4: 3 Square Dark Navy Selector Tiles (336px total, 108x96 each) */}
                <div className="w-[336px] pr-[6px] bg-[#EDF2F5] flex items-stretch gap-[3px] shrink-0 relative">
                  {/* Tile 1: Wavelength */}
                  <button
                    type="button"
                    aria-expanded={activePopover === 'wavelength'}
                    aria-label="Select wavelength"
                    onClick={() =>
                      setActivePopover(
                        activePopover === 'wavelength' ? null : 'wavelength'
                      )
                    }
                    className={`flex-1 flex items-center justify-center transition-colors overflow-hidden ${
                      activePopover === 'wavelength'
                        ? 'bg-[#F9FBFC] relative z-30'
                        : 'bg-[#0B131F] hover:bg-[#182436] mb-[2px]'
                    }`}
                  >
                    {guiAssets.wavelengthTileIcon ? (
                      <img
                        src={guiAssets.wavelengthTileIcon}
                        alt="Wavelength"
                        className={`w-[66px] h-[66px] object-contain ${
                          activePopover === 'wavelength'
                            ? 'invert mix-blend-multiply'
                            : 'mix-blend-screen'
                        }`}
                      />
                    ) : (
                      <WaveTileIcon
                        size={64}
                        color={
                          activePopover === 'wavelength' ? '#1C2127' : '#FFFFFF'
                        }
                      />
                    )}
                  </button>

                  {/* Tile 2: Handpiece */}
                  <button
                    type="button"
                    aria-expanded={activePopover === 'handpiece'}
                    aria-label="Select handpiece"
                    onClick={() =>
                      setActivePopover(
                        activePopover === 'handpiece' ? null : 'handpiece'
                      )
                    }
                    className={`flex-1 flex items-center justify-center transition-colors overflow-hidden ${
                      activePopover === 'handpiece'
                        ? 'bg-[#F9FBFC] relative z-30'
                        : 'bg-[#0B131F] hover:bg-[#182436] mb-[2px]'
                    }`}
                  >
                    {guiAssets.handpieceTileIcon ? (
                      <img
                        src={guiAssets.handpieceTileIcon}
                        alt="Handpiece"
                        className={`w-[66px] h-[66px] object-contain ${
                          activePopover === 'handpiece'
                            ? 'invert mix-blend-multiply'
                            : 'mix-blend-screen'
                        }`}
                      />
                    ) : (
                      <HandpieceTileIcon
                        size={64}
                        color={
                          activePopover === 'handpiece' ? '#1C2127' : '#FFFFFF'
                        }
                      />
                    )}
                  </button>

                  {/* Tile 3: Pulse Mode */}
                  <button
                    type="button"
                    aria-expanded={activePopover === 'pulse'}
                    aria-label="Select pulse mode"
                    onClick={() =>
                      setActivePopover(activePopover === 'pulse' ? null : 'pulse')
                    }
                    className={`flex-1 flex items-center justify-center transition-colors overflow-hidden ${
                      activePopover === 'pulse'
                        ? 'bg-[#F9FBFC] relative z-30'
                        : 'bg-[#0B131F] hover:bg-[#182436] mb-[2px]'
                    }`}
                  >
                    {guiAssets.pulseTileIcon ? (
                      <img
                        src={guiAssets.pulseTileIcon}
                        alt="Pulse Mode"
                        className={`w-[66px] h-[66px] object-contain ${
                          activePopover === 'pulse'
                            ? 'invert mix-blend-multiply'
                            : 'mix-blend-screen'
                        }`}
                      />
                    ) : (
                      <PulseTileIcon
                        size={64}
                        color={
                          activePopover === 'pulse' ? '#1C2127' : '#FFFFFF'
                        }
                      />
                    )}
                  </button>

                  {activeRSweepsConfig ? (
                    <button
                      type="button"
                      onClick={openRSweepsModal}
                      title="Configure R-SWEEPS tooth, canal size, fiber, and depth"
                      className="w-full absolute top-full right-0 z-20 bg-[#135CA8] hover:bg-[#1769BF] text-white text-[12px] font-medium px-3 py-1.5 text-center whitespace-nowrap shadow-sm transition-colors border-t border-white/25"
                    >
                      {activeRSweepsConfig.arch} {activeRSweepsConfig.tooth} |{' '}
                      {activeRSweepsConfig.size} | {activeRSweepsConfig.fiber} |{' '}
                      {activeRSweepsConfig.depth}
                    </button>
                  ) : currentHandpiece.availableSpotSizesMm &&
                    currentHandpiece.availableSpotSizesMm.length > 0 ? (
                    <div
                      className="w-[330px] absolute top-full right-[6px] z-20 bg-[#E8EEF2] border-b border-l border-r border-[#CFD7DE] flex items-center justify-between px-2.5 py-1 shadow-sm"
                      role="group"
                      aria-label="Select handpiece spot diameter"
                    >
                      <span className="text-[11px] font-semibold text-[#3B4E5E] uppercase tracking-wide shrink-0">
                        Spot Ø
                      </span>
                      <div className="flex items-center gap-1">
                        {currentHandpiece.availableSpotSizesMm.map((spotMm) => {
                          const isSelected = effectiveSpotMm === spotMm;
                          return (
                            <button
                              key={spotMm}
                              type="button"
                              onClick={() => {
                                if (effectiveSpotMm === spotMm) return;
                                onUpdateSettings(
                                  syncSettingsPowerAndEnergy(
                                    { ...settings, spotDiameterMm: spotMm },
                                    currentHandpiece
                                  )
                                );
                              }}
                              className={`px-2 py-0.5 text-[11px] font-screen-tabular font-medium border transition-colors ${
                                isSelected
                                  ? 'bg-[#2B5B84] border-[#2B5B84] text-white'
                                  : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#374151] hover:bg-white'
                              }`}
                            >
                              {spotMm} mm
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* Fotona Dropdown Panel anchored directly below the 3 tiles */}
                  {activePopover === 'wavelength' && (
                    <div className="absolute top-full left-0 right-[6px] z-30 bg-[#F9FBFC] shadow-[0_6px_18px_rgba(15,23,42,0.10)] border-l border-b border-r border-[#E2E8F0]">
                      {(
                        [
                          {
                            wl: 'Er:YAG' as Wavelength,
                            label: '2940 nm',
                            color: '#76CF1E',
                            outlineColor: '#4B8310',
                          },
                          {
                            wl: 'Nd:YAG' as Wavelength,
                            label: '1064 nm',
                            color: '#6E282B',
                            outlineColor: '#3E1618',
                          },
                        ] as const
                      ).map((opt) => {
                        const isSupported =
                          opt.wl === 'Er:YAG' || supportsNd;
                        const isSelected = settings.wavelength === opt.wl;
                        return (
                          <button
                            key={opt.wl}
                            type="button"
                            disabled={!isSupported}
                            onClick={() => {
                              if (!isSupported) return;
                              onSwitchWavelength(opt.wl);
                              setActivePopover(null);
                            }}
                            title={
                              isSupported
                                ? `Switch to ${opt.label}`
                                : `${opt.label} not supported on ${activeModelProfile.name}`
                            }
                            className={`w-full h-[62px] flex items-center text-left transition-colors ${
                              !isSupported
                                ? 'opacity-45 cursor-not-allowed bg-[#F1F5F8]'
                                : isSelected
                                ? 'bg-[#F3F7FA] hover:bg-[#EBF1F6]'
                                : 'hover:bg-[#EEF3F7]'
                            }`}
                          >
                            <div className="w-[108px] flex items-center justify-center shrink-0">
                              <WaveTileIcon
                                size={54}
                                color={opt.color}
                                outlineColor={opt.outlineColor}
                              />
                            </div>
                            <div className="flex-1 flex flex-col justify-center pr-4">
                              <span
                                className={`text-[18.5px] font-screen-tabular tracking-tight ${
                                  isSelected
                                    ? 'font-medium text-[#1E242B]'
                                    : 'font-normal text-[#374151]'
                                }`}
                              >
                                {opt.label}
                              </span>
                              {!isSupported && (
                                <span className="text-[11px] text-slate-500">
                                  Unavailable on {activeModelProfile.name}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activePopover === 'handpiece' && (
                    <div className="absolute top-full left-0 right-[6px] z-30 bg-[#F9FBFC] shadow-[0_6px_18px_rgba(15,23,42,0.10)] border-l border-b border-r border-[#E2E8F0] max-h-[260px] overflow-y-auto divide-y divide-[#EAEEF2]">
                      {wavelengthHandpieces.map((hp) => {
                        const isSelected = currentHandpiece.id === hp.id;
                        return (
                          <button
                            key={hp.id}
                            type="button"
                            onClick={() => {
                              const preserveMw =
                                settings.centerDialMetric === 'mW' &&
                                !hp.defaultMetric;
                              const nextSettings = applyHandpieceToSettings(
                                settings,
                                hp,
                                preserveMw ? 'mW' : undefined
                              );
                              onUpdateSettings(nextSettings);
                              setActivePopover(null);
                            }}
                            className={`w-full px-5 py-3.5 flex items-center justify-between text-left transition-colors ${
                              isSelected
                                ? 'bg-[#EBF1F6] text-[#1E242B] font-medium'
                                : 'text-[#374151] font-normal hover:bg-[#EEF3F7]'
                            }`}
                          >
                            <span className="text-[16px] leading-snug">{hp.name}</span>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#2B5B84] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activePopover === 'pulse' && (
                    <div className="absolute top-full left-0 right-[6px] z-30 bg-[#F9FBFC] shadow-[0_6px_18px_rgba(15,23,42,0.10)] border-l border-b border-r border-[#E2E8F0] max-h-[380px] overflow-y-auto divide-y divide-[#EAEEF2]">
                      {availableModes.map((mode) => {
                        const isSelected = settings.pulseMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              const nextMode = mode as PulseMode;
                              const nextDualPulse =
                                nextMode === 'SWEEPS' || nextMode === 'R-SWEEPS';
                              if (isPowerWMetric || isMwMetric) {
                                const pulses = nextDualPulse ? 2 : 1;
                                const nextEnergyMj = Number(
                                  (
                                    (settings.powerW * 1000) /
                                    (Math.max(0.5, settings.frequencyHz) * pulses)
                                  ).toFixed(1)
                                );
                                onUpdateSettings({
                                  pulseMode: nextMode,
                                  dualPulse: nextDualPulse || undefined,
                                  energyMj: nextEnergyMj,
                                });
                                setActivePopover(null);
                                return;
                              }
                              if (nextMode === 'R-SWEEPS') {
                                const cfg =
                                  settings.rSweepsConfig ?? DEFAULT_R_SWEEPS_CONFIG;
                                const freq = Math.min(20, settings.frequencyHz);
                                const rsParams = computeRSweepsParams(cfg, freq);
                                onUpdateSettings({
                                  pulseMode: nextMode,
                                  dualPulse: true,
                                  centerDialMetric: 'mW',
                                  maxPowerMw: 900,
                                  midPowerMw: 600,
                                  maxEnergyMj: 30,
                                  maxFrequencyHz: 20,
                                  frequencyHz: freq,
                                  rSweepsConfig: cfg,
                                  powerW: rsParams.powerW,
                                  energyMj: rsParams.energyMj,
                                  tipDiameterUm: rsParams.tipDiameterUm,
                                });
                                setRSweepsDraft(cfg);
                                setShowRSweepsModal(true);
                                setActivePopover(null);
                                return;
                              }
                              const nextPowerW = isFluenceMetric
                                ? computePowerWFromFluence(
                                    currentFluence,
                                    effectiveSpotMm,
                                    settings.frequencyHz,
                                    nextDualPulse
                                  )
                                : isIrradianceMetric
                                ? settings.powerW
                                : computePowerW(
                                    settings.energyMj,
                                    settings.frequencyHz,
                                    nextDualPulse
                                  );
                              onUpdateSettings({
                                pulseMode: nextMode,
                                dualPulse: nextDualPulse || undefined,
                                powerW: nextPowerW,
                              });
                              setActivePopover(null);
                            }}
                            className={`w-full h-[46px] pr-5 flex items-center justify-between text-left transition-colors ${
                              isSelected
                                ? 'bg-[#EBF1F6] text-[#1E242B] font-medium'
                                : 'text-[#374151] font-normal hover:bg-[#EEF3F7]'
                            }`}
                          >
                            <div className="flex items-center min-w-0">
                              <div className="w-[92px] flex items-center justify-center shrink-0">
                                <PulseModeIcon
                                  mode={mode}
                                  color={isSelected ? '#1E242B' : '#3E4650'}
                                />
                              </div>
                              <span className="text-[16.5px] font-screen-tabular tracking-tight">
                                {mode}
                              </span>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#2B5B84] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {showLiveTreatmentInfo && (
              <LiveTreatmentInfoPanel
                wavelength={settings.wavelength}
                handpieceShortCode={currentHandpiece.shortCode}
                pulseMode={settings.pulseMode}
                livePulses={liveSession.livePulses}
                liveEnergyJ={liveSession.liveEnergyJ}
                elapsedSec={liveSession.elapsedSec}
                history={liveSession.history}
                onTopPullPointerDown={(e) => handleTopPullPointerDown(e)}
                onTopPullPointerMove={handleTopPullPointerMove}
                onTopPullPointerUp={handleTopPullPointerUp}
                onTopPullPointerCancel={handleTopPullPointerCancel}
              />
            )}

            {/* ================= MAIN STAGE: 3 CIRCULAR RADIAL DIALS (1024 x 506 area) ================= */}
            <div
              className={`flex-1 min-h-0 relative ${
                showLiveTreatmentInfo ? 'z-20 pointer-events-none' : ''
              }`}
              onClick={() => {
                if (activePopover) setActivePopover(null);
              }}
            >
                {/* Multi-Step Clinical Protocol Selector in Upper-Left Clear Stage Space */}
                {protocolSteps.length > 1 && !showLiveTreatmentInfo && (
                  <div
                    style={{ left: 14, top: 8, width: 314 }}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute z-20 bg-[#F9FBFC] border border-[#CFD7DE] shadow-sm max-h-[186px] overflow-y-auto divide-y divide-[#E4E9EE]"
                  >
                    <div className="bg-[#E5ECF2] px-3 py-1 flex items-center justify-between border-b border-[#CFD7DE]">
                      <span className="text-[11px] font-semibold tracking-wide text-[#2B4358] uppercase">
                        Treatment Steps
                      </span>
                      <span className="text-[11px] font-screen-tabular text-[#4B6478]">
                        {activeStepNumber} / {protocolSteps.length}
                      </span>
                    </div>
                    {protocolSteps.map((step) => {
                      const isStepActive = step.stepNumber === activeStepNumber;
                      const stepWl = step.settings.wavelength === 'Er:YAG' ? '2940' : '1064';
                      return (
                        <button
                          key={step.stepNumber}
                          type="button"
                          onClick={() => onSwitchStep(step.stepNumber)}
                          className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left transition-colors ${
                            isStepActive
                              ? 'bg-[#E5ECF3] border-l-[4px] border-l-[#2B5B84] text-[#1E242B] font-semibold'
                              : 'border-l-[4px] border-l-transparent text-[#374151] hover:bg-[#EEF3F7]'
                          }`}
                        >
                          <span className="text-[12.5px] leading-snug truncate">
                            {step.stepNumber}. {step.label}
                          </span>
                          <span className="text-[10.5px] font-screen-tabular text-[#64748B] shrink-0">
                            {stepWl} · {step.settings.pulseMode}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {/* LEFT DIAL: Frequency (Hz, top 180°) & Timer (s, bottom 180°), centered at (184, 478) on screen -> y = 344 in stage */}
                <div
                  style={{ left: 184 - 158, top: 344 - 158 }}
                  className="absolute flex flex-col items-center pointer-events-auto"
                >
                  <div
                    className="relative w-[316px] h-[316px] select-none"
                    title="Top half: click/drag Hz · Bottom half: click/drag timer, hold to grey out/toggle timer"
                  >
                    <svg
                      ref={freqSvgRef}
                      viewBox="0 0 220 220"
                      aria-label={`Frequency ${settings.frequencyHz.toFixed(1)} Hz (top half), Timer ${displayTimerSec} seconds ${timerEnabled ? 'active' : 'disabled'} (bottom half, hold to toggle)`}
                      className="w-full h-full pointer-events-none touch-none"
                    >
                      {/* Outer recessed circle */}
                      <circle
                        cx="110"
                        cy="110"
                        r="89"
                        fill="#ECEFF2"
                        stroke="#E0E5EA"
                        strokeWidth="1.5"
                      />

                      {/* Top track arc for Frequency: 270 to 450 deg (90 wrapped) */}
                      <path
                        d={describeArc(110, 110, 81, 270, 450)}
                        fill="none"
                        stroke="#DFE4E8"
                        strokeWidth="11"
                        strokeLinecap="butt"
                      />
                      {/* Crimson Frequency progress arc */}
                      {freqRatio > 0 && (
                        <path
                          d={describeArc(110, 110, 81, 270, 270 + freqRatio * 180)}
                          fill="none"
                          stroke="#A81E24"
                          strokeWidth="11"
                          strokeLinecap="butt"
                        />
                      )}

                      {/* Bottom recessed track for Timer: 266 deg counter-clockwise to 104 deg */}
                      <path
                        d={describeArc(110, 110, 81, 104, 266)}
                        fill="none"
                        stroke={timerEnabled ? '#DFE4E8' : '#E6EAEF'}
                        strokeWidth="11"
                        strokeLinecap="butt"
                      />
                      {/* Active dark charcoal outer Timer ring arc */}
                      {timerEnabled && timerRatio > 0 && (
                        <path
                          d={describeArc(
                            110,
                            110,
                            88.5,
                            266 - timerRatio * 162,
                            266
                          )}
                          fill="none"
                          stroke="#2B3036"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Horizontal center divider */}
                      <line
                        x1="44"
                        y1="110"
                        x2="176"
                        y2="110"
                        stroke="#D4DBE2"
                        strokeWidth="1.5"
                      />

                      {/* Left 0 • and Right • maxFreq markers */}
                      <text
                        x="8"
                        y="114"
                        fontSize="11.5"
                        fontWeight="500"
                        fill="#374151"
                        fontFamily="'Open Sans', sans-serif"
                      >
                        0
                      </text>
                      <circle cx="20" cy="110" r="2" fill="#1E242B" />

                      <circle cx="200" cy="110" r="2" fill="#1E242B" />
                      {maxFreq <= 20 && (
                        <line
                          x1="186"
                          y1="112"
                          x2="200"
                          y2="110"
                          stroke="#A81E24"
                          strokeWidth="1.4"
                        />
                      )}
                      <text
                        x="205"
                        y="114"
                        fontSize="11.5"
                        fontWeight="500"
                        fill="#374151"
                        fontFamily="'Open Sans', sans-serif"
                      >
                        {maxFreq}
                      </text>

                      {/* Bottom-right • maxTimer marker when Timer is active */}
                      {timerEnabled && (
                        <>
                          <circle cx="197.3" cy="131.8" r="2" fill="#1E242B" />
                          <text
                            x="203"
                            y="135"
                            fontSize="11.5"
                            fontWeight="500"
                            fill="#374151"
                            fontFamily="'Open Sans', sans-serif"
                          >
                            {maxTimer}
                          </text>
                        </>
                      )}
                      {/* Circular hit target so overlapping transparent SVG corners do not block center dial */}
                      <circle
                        cx="110"
                        cy="110"
                        r="93"
                        fill="transparent"
                        onPointerDown={handleLeftDialPointerDown}
                        onPointerMove={handleLeftDialPointerMove}
                        onPointerUp={handleLeftDialPointerUp}
                        onPointerCancel={handleLeftDialPointerCancel}
                        className="pointer-events-auto cursor-pointer touch-none"
                      />
                    </svg>

                    {/* Dial Center Readout: Top Hz + Bottom Timer */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      {/* Top Half: Pulse Train | Hz */}
                      <div className="h-1/2 flex flex-col items-center justify-end pb-1.5">
                        <div className="flex items-center gap-1.5 text-[14.5px] text-[#374151] font-medium mb-0.5">
                          <svg
                            viewBox="0 0 20 12"
                            className="w-5 h-3 text-[#525860]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.4"
                          >
                            <path d="M1 10 H4 V2 H7 V10 H10 V2 H13 V10 H16 V2 H19 V10" />
                          </svg>
                          <span className="text-slate-300">|</span>
                          <span>Hz</span>
                        </div>
                        <div className="text-[40px] font-screen-tabular font-medium tracking-[-0.02em] text-[#1E242B] leading-tight">
                          {settings.frequencyHz.toFixed(1)}
                        </div>
                      </div>

                      {/* Bottom Half: Pie-Timer Icon + Seconds + Loop Icon + Stopwatch s */}
                      <div className="h-1/2 flex flex-col items-center justify-start pt-2.5">
                        <div className="flex items-center justify-center gap-3.5">
                          {/* Left Pie-Timer Icon */}
                          <svg viewBox="0 0 20 20" className="w-[22px] h-[22px]">
                            <circle
                              cx="10"
                              cy="10"
                              r="8.5"
                              fill={timerEnabled ? '#A81E24' : '#C2C8D0'}
                            />
                            <path
                              d="M 10 10 L 1.5 10 A 8.5 8.5 0 0 1 10 1.5 Z"
                              fill="#ECEFF2"
                            />
                            <circle
                              cx="10"
                              cy="10"
                              r="8.5"
                              fill="none"
                              stroke={timerEnabled ? '#8E181D' : '#B5BCC4'}
                              strokeWidth="1"
                            />
                          </svg>

                          {/* Timer Seconds */}
                          <span
                            className={`text-[37px] leading-none font-screen-tabular font-medium tracking-[-0.02em] transition-colors ${
                              timerEnabled ? 'text-[#1E242B]' : 'text-[#B4BAC2]'
                            }`}
                          >
                            {displayTimerSec}
                          </span>

                          {/* Right Reset/Repeat Circular Arrow Icon */}
                          <svg viewBox="0 0 20 20" className="w-[22px] h-[22px]">
                            <circle
                              cx="10"
                              cy="10"
                              r="8.5"
                              fill={timerEnabled ? '#A81E24' : '#C2C8D0'}
                            />
                            <path
                              d="M 13.4 8.2 A 4 4 0 1 0 13.6 11.6"
                              fill="none"
                              stroke={timerEnabled ? '#FFFFFF' : '#F3F5F7'}
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                            <path
                              d="M 11.5 8.4 L 14.2 8.7 L 13.9 6"
                              fill="none"
                              stroke={timerEnabled ? '#FFFFFF' : '#F3F5F7'}
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>

                        {/* Stopwatch Icon + s */}
                        <div
                          className={`flex items-center justify-center gap-1.5 mt-2 transition-colors ${
                            timerEnabled ? 'text-[#4B5563]' : 'text-[#B4BAC2]'
                          }`}
                        >
                          <svg
                            viewBox="0 0 16 16"
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          >
                            <path d="M6.5 1.5 H9.5" />
                            <path d="M8 1.5 V3.2" />
                            <circle cx="8" cy="9" r="5" />
                            <path d="M8 9 L10.2 6.8" />
                          </svg>
                          <span className="text-[14.5px] leading-none font-medium">s</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CENTER LARGE DIAL: Energy (mJ) + ( W ) + Laser Burst Starburst, centered at (512, 312) -> y = 178 in stage */}
                <div
                  style={{ left: 512 - 194, top: 178 - 194 }}
                  className="absolute flex flex-col items-center z-10 pointer-events-none"
                >
                  <div className="relative w-[388px] h-[388px] select-none">
                    <svg
                      ref={energySvgRef}
                      viewBox="0 0 260 260"
                      className="w-full h-full pointer-events-none touch-none"
                    >
                      <circle
                        cx="130"
                        cy="130"
                        r="108"
                        fill="#F4F6F8"
                        stroke="#DCE1E6"
                        strokeWidth="1.5"
                      />
                      {/* Darker grey treatment-range semi-circle track: 0 (230 deg) up to treatment max */}
                      <path
                        d={describeArc(
                          130,
                          130,
                          99,
                          230,
                          isMwMetric ? mwTrackEndDeg : energyTrackEndDeg
                        )}
                        fill="none"
                        stroke="#DCE1E6"
                        strokeWidth="12"
                        strokeLinecap="butt"
                      />
                      {/* Crimson progress arc */}
                      {(isMwMetric
                        ? currentPowerMw > 0
                        : dialCurrent >= dialMin) && (
                        <path
                          d={describeArc(
                            130,
                            130,
                            99,
                            isMwMetric ? 230 : energyMinDeg,
                            isMwMetric
                              ? currentMwDeg
                              : Math.max(energyMinDeg + 0.6, currentEnergyDeg)
                          )}
                          fill="none"
                          stroke="#A81E24"
                          strokeWidth="12"
                          strokeLinecap="butt"
                        />
                      )}

                      {/* Radial tick lines & Min/TreatmentMax/ScaleMax tick labels matching LightWalker II */}
                      {isMwMetric ? (
                        <>
                          {(() => {
                            const midRatio = Math.min(
                              0.95,
                              Math.max(0.05, midPowerMw / maxPowerMw)
                            );
                            const midDeg = 230 + midRatio * 260;
                            const innerPt = polarToCartesian(130, 130, 90.5, midDeg);
                            const outerPt = polarToCartesian(130, 130, 105.5, midDeg);
                            const labelPt = polarToCartesian(130, 130, 78.5, midDeg);
                            return (
                              <>
                                <line
                                  x1={innerPt.x}
                                  y1={innerPt.y}
                                  x2={outerPt.x}
                                  y2={outerPt.y}
                                  stroke="#6B7280"
                                  strokeWidth="1.3"
                                />
                                <circle
                                  cx={innerPt.x}
                                  cy={innerPt.y}
                                  r="1.6"
                                  fill="#6B7280"
                                />
                                <text
                                  x={labelPt.x}
                                  y={labelPt.y + 3}
                                  textAnchor="middle"
                                  fontSize="10.5"
                                  fontWeight="500"
                                  fill="#4B5563"
                                  fontFamily="'Open Sans', sans-serif"
                                >
                                  {(midPowerMw / 1000).toFixed(2)}
                                </text>
                              </>
                            );
                          })()}
                          <circle cx="46" cy="200.5" r="1.9" fill="#1E242B" />
                          <text
                            x="36"
                            y="210"
                            fontSize="11.5"
                            fontWeight="500"
                            fill="#374151"
                            fontFamily="'Open Sans', sans-serif"
                          >
                            0
                          </text>
                          <circle cx="214" cy="200.5" r="1.9" fill="#1E242B" />
                          <text
                            x="217"
                            y="210"
                            fontSize="11.5"
                            fontWeight="500"
                            fill="#374151"
                            fontFamily="'Open Sans', sans-serif"
                          >
                            {(maxPowerMw / 1000).toFixed(2)}
                          </text>
                        </>
                      ) : (
                        <>
                          {(() => {
                            const minInner = polarToCartesian(
                              130,
                              130,
                              91,
                              energyMinDeg
                            );
                            const minOuter = polarToCartesian(
                              130,
                              130,
                              105.5,
                              energyMinDeg
                            );
                            const minLabel = polarToCartesian(
                              130,
                              130,
                              80,
                              energyMinDeg
                            );
                            const tMaxInner = polarToCartesian(
                              130,
                              130,
                              90.5,
                              energyTrackEndDeg
                            );
                            const tMaxOuter = polarToCartesian(
                              130,
                              130,
                              105.5,
                              energyTrackEndDeg
                            );
                            const tMaxLabel = polarToCartesian(
                              130,
                              130,
                              78.5,
                              energyTrackEndDeg
                            );
                            const zeroDot = polarToCartesian(130, 130, 110.5, 230);
                            const scaleMaxDot = polarToCartesian(
                              130,
                              130,
                              110.5,
                              130
                            );
                            return (
                              <>
                                {/* 0 dot & label */}
                                <circle
                                  cx={zeroDot.x}
                                  cy={zeroDot.y}
                                  r="1.9"
                                  fill="#1E242B"
                                />
                                <text
                                  x={zeroDot.x - 9}
                                  y={zeroDot.y + 10}
                                  fontSize="11.5"
                                  fontWeight="500"
                                  fill="#374151"
                                  fontFamily="'Open Sans', sans-serif"
                                >
                                  0
                                </text>

                                {/* Minimum energy tick (e.g. 5) */}
                                <line
                                  x1={minInner.x}
                                  y1={minInner.y}
                                  x2={minOuter.x}
                                  y2={minOuter.y}
                                  stroke="#6B7280"
                                  strokeWidth="1.2"
                                />
                                <circle
                                  cx={minInner.x}
                                  cy={minInner.y}
                                  r="1.5"
                                  fill="#6B7280"
                                />
                                <text
                                  x={minLabel.x + 2}
                                  y={minLabel.y - 2}
                                  fontSize="10.5"
                                  fontWeight="500"
                                  fill="#4B5563"
                                  fontFamily="'Open Sans', sans-serif"
                                >
                                  {formatDialScaleLabel(dialMin)}
                                </text>

                                {/* Treatment max tick (e.g. 500 on 0–700 dial) */}
                                {dialTreatmentMax < dialScaleMax && (
                                  <>
                                    <line
                                      x1={tMaxInner.x}
                                      y1={tMaxInner.y}
                                      x2={tMaxOuter.x}
                                      y2={tMaxOuter.y}
                                      stroke="#6B7280"
                                      strokeWidth="1.3"
                                    />
                                    <circle
                                      cx={tMaxInner.x}
                                      cy={tMaxInner.y}
                                      r="1.6"
                                      fill="#6B7280"
                                    />
                                    <text
                                      x={tMaxLabel.x}
                                      y={tMaxLabel.y + 3}
                                      textAnchor="middle"
                                      fontSize="10.5"
                                      fontWeight="500"
                                      fill="#4B5563"
                                      fontFamily="'Open Sans', sans-serif"
                                    >
                                      {formatDialScaleLabel(dialTreatmentMax)}
                                    </text>
                                  </>
                                )}

                                {/* Hardware scale max dot & label (e.g. 700) */}
                                <circle
                                  cx={scaleMaxDot.x}
                                  cy={scaleMaxDot.y}
                                  r="1.9"
                                  fill="#1E242B"
                                />
                                <text
                                  x={scaleMaxDot.x + 4}
                                  y={scaleMaxDot.y + 10}
                                  fontSize="11.5"
                                  fontWeight="500"
                                  fill="#374151"
                                  fontFamily="'Open Sans', sans-serif"
                                >
                                  {formatDialScaleLabel(dialScaleMax)}
                                </text>
                              </>
                            );
                          })()}
                        </>
                      )}
                      {/* Circular hit target so transparent SVG corners never block left/right dials */}
                      <circle
                        cx="130"
                        cy="130"
                        r="111"
                        fill="transparent"
                        onPointerDown={(e) => {
                          activeDragDialRef.current = 'energy';
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // ignore
                          }
                          updateEnergyFromPoint(e.clientX, e.clientY);
                        }}
                        onPointerMove={(e) => {
                          if (activeDragDialRef.current === 'energy') {
                            updateEnergyFromPoint(e.clientX, e.clientY);
                          }
                        }}
                        onPointerUp={() => {
                          activeDragDialRef.current = null;
                        }}
                        onPointerCancel={() => {
                          activeDragDialRef.current = null;
                        }}
                        className="pointer-events-auto cursor-pointer touch-none"
                      />
                    </svg>

                    {/* Center mJ / mW / J/cm² / W/cm² & Power Readout + Enlarged Ready State Button */}
                    <div className="absolute inset-0 flex flex-col items-center pointer-events-none">
                      <span className="mt-[92px] text-[19px] font-medium text-[#374151] leading-none">
                        {isMwMetric
                          ? 'mW'
                          : isPowerWMetric
                          ? 'W'
                          : isFluenceMetric
                          ? 'J/cm²'
                          : isIrradianceMetric
                          ? 'W/cm²'
                          : 'mJ'}
                      </span>
                      <div className="mt-[14px] text-[56px] font-screen-tabular font-medium text-[#1E242B] leading-none tracking-[-0.02em]">
                        {isMwMetric
                          ? currentPowerMw
                          : isPowerWMetric
                          ? settings.powerW.toFixed(2)
                          : isFluenceMetric
                          ? currentFluence.toFixed(1)
                          : isIrradianceMetric
                          ? currentIrradiance.toFixed(2)
                          : Math.round(settings.energyMj)}
                      </div>
                      <div className="mt-[10px] text-[15.5px] font-screen-tabular font-medium text-[#8B2E32] leading-none">
                        {isMwMetric || isPowerWMetric
                          ? `( ${settings.energyMj.toFixed(1)} mJ${
                              settings.dualPulse ? ' / pulse' : ''
                            } )`
                          : `( ${formatPowerReadout(settings.powerW)} )`}
                      </div>

                      {/* Interactive Crimson Starburst Button inside bottom of center dial */}
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSystemState();
                        }}
                        aria-label={
                          systemState === 'READY'
                            ? 'Disable laser (switch to STANDBY)'
                            : 'Activate laser (switch to READY)'
                        }
                        title={
                          systemState === 'READY'
                            ? 'Click to disable READY mode (STANDBY)'
                            : 'Click to activate READY mode'
                        }
                        className={`pointer-events-auto mt-[22px] w-[80px] h-[80px] rounded-full border-[2.5px] overflow-hidden flex items-center justify-center transition-all ${
                          isFiring
                            ? 'bg-[#DC2626] border-[#991B1B] scale-95'
                            : systemState === 'READY'
                            ? 'bg-rose-50 border-[#A81E24] shadow-sm hover:bg-rose-100'
                            : 'bg-[#F7F8FA] border-[#B43A3F] hover:border-[#A81E24]'
                        }`}
                      >
                        <StarburstLaserIcon
                          active={systemState === 'READY'}
                          firing={isFiring}
                          size={74}
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {/* RIGHT DIAL: Air (top 180°) & Water (bottom 180°) Spray Gauge, centered at (840, 478) -> y = 344 in stage */}
                <div
                  style={{ left: 840 - 158, top: 344 - 158 }}
                  className="absolute flex flex-col items-center pointer-events-auto"
                >
                  <div
                    className="relative w-[316px] h-[316px] select-none"
                    title="Top half: click/drag Air, hold to grey out/toggle · Bottom half: click/drag Water, hold to grey out/toggle"
                  >
                    <svg
                      ref={spraySvgRef}
                      viewBox="0 0 220 220"
                      role="group"
                      aria-label={`Air spray level ${settings.airLevel} of ${maxSpray} ${airEnabled ? 'active' : 'disabled'} (top half, hold to toggle), Water spray level ${settings.waterLevel} of ${maxSpray} ${waterEnabled ? 'active' : 'disabled'} (bottom half, hold to toggle)`}
                      className="w-full h-full pointer-events-none touch-none"
                    >
                      {/* Outer recessed circle */}
                      <circle
                        cx="110"
                        cy="110"
                        r="89"
                        fill="#ECEFF2"
                        stroke={anySprayEnabled ? '#E0E5EA' : '#E6EAEF'}
                        strokeWidth="1.5"
                      />

                      {/* Top arc track for Air: 272 to 440 deg (80 wrapped) */}
                      <path
                        d={describeArc(110, 110, 81, 272, 440)}
                        fill="none"
                        stroke={airEnabled ? '#DFE4E8' : '#E6EAEF'}
                        strokeWidth="11"
                        strokeLinecap="butt"
                      />
                      {airRatio > 0 && (
                        <path
                          d={describeArc(110, 110, 81, 272, 272 + airRatio * 168)}
                          fill="none"
                          stroke={airEnabled ? '#A81E24' : '#CBD1D8'}
                          strokeWidth="11"
                          strokeLinecap="butt"
                        />
                      )}

                      {/* Bottom arc track for Water */}
                      <path
                        d={describeArc(110, 110, 81, 100, 268)}
                        fill="none"
                        stroke={waterEnabled ? '#DFE4E8' : '#E6EAEF'}
                        strokeWidth="11"
                        strokeLinecap="butt"
                      />
                      {waterRatio > 0 && (
                        <path
                          d={describeArc(
                            110,
                            110,
                            81,
                            268 - waterRatio * 168,
                            268
                          )}
                          fill="none"
                          stroke={waterEnabled ? '#A81E24' : '#CBD1D8'}
                          strokeWidth="11"
                          strokeLinecap="butt"
                        />
                      )}

                      {/* Horizontal center divider */}
                      <line
                        x1="44"
                        y1="110"
                        x2="176"
                        y2="110"
                        stroke={anySprayEnabled ? '#D4DBE2' : '#E0E5EA'}
                        strokeWidth="1.5"
                      />

                      {/* Left 0 • and Right upper/lower • maxSpray markers */}
                      <text
                        x="8"
                        y="114"
                        fontSize="11.5"
                        fontWeight="500"
                        fill={anySprayEnabled ? '#374151' : '#B8BEC7'}
                        fontFamily="'Open Sans', sans-serif"
                      >
                        0
                      </text>
                      <circle
                        cx="20"
                        cy="110"
                        r="2"
                        fill={anySprayEnabled ? '#1E242B' : '#B8BEC7'}
                      />

                      <circle
                        cx="199.6"
                        cy="94.2"
                        r="2"
                        fill={airEnabled ? '#1E242B' : '#B8BEC7'}
                      />
                      <text
                        x="204"
                        y="98"
                        fontSize="11.5"
                        fontWeight="500"
                        fill={airEnabled ? '#374151' : '#B8BEC7'}
                        fontFamily="'Open Sans', sans-serif"
                      >
                        {maxSpray}
                      </text>

                      <circle
                        cx="199.6"
                        cy="125.8"
                        r="2"
                        fill={waterEnabled ? '#1E242B' : '#B8BEC7'}
                      />
                      <text
                        x="204"
                        y="130"
                        fontSize="11.5"
                        fontWeight="500"
                        fill={waterEnabled ? '#374151' : '#B8BEC7'}
                        fontFamily="'Open Sans', sans-serif"
                      >
                        {maxSpray}
                      </text>
                      {/* Circular hit target so overlapping transparent SVG corners do not block center dial */}
                      <circle
                        cx="110"
                        cy="110"
                        r="93"
                        fill="transparent"
                        onPointerDown={handleSprayPointerDown}
                        onPointerMove={handleSprayPointerMove}
                        onPointerUp={handleSprayPointerUp}
                        onPointerCancel={handleSprayPointerCancel}
                        className="pointer-events-auto touch-none cursor-pointer"
                      />
                    </svg>

                    {/* Top Air & Bottom Water Readouts + Authentic Fotona Icons */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      {/* Top Half: Wind icon above Air number */}
                      <div className="h-1/2 flex flex-col items-center justify-end pb-2">
                        <svg
                          viewBox="0 0 34 24"
                          className={`w-9 h-6 mb-1.5 transition-colors ${
                            airEnabled ? 'text-[#7F868F]' : 'text-[#C2C8D0]'
                          }`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        >
                          <path d="M 5 8 C 9 5.5 13 5.5 17 7 C 19.5 7.8 21.4 6.2 20.5 4.2 C 19.6 2.8 17.5 3.4 17.8 5.1" />
                          <path d="M 4 12 C 10 9.5 17 10.4 24 12.2 C 27.6 13.1 30 10.6 29.2 7.9 C 28.4 6.2 26.2 6.8 26.2 8.7" />
                          <path d="M 5 15.8 C 9.5 13.5 14 14.2 17 15.8 C 19 17 18.6 19.6 16.3 20.2 C 14.8 20.5 14.4 19 15.4 18.2" />
                        </svg>
                        <span
                          className={`text-[40px] leading-none font-screen-tabular font-medium tracking-[-0.02em] transition-colors ${
                            airEnabled ? 'text-[#1E242B]' : 'text-[#B8BEC7]'
                          }`}
                        >
                          {settings.airLevel}
                        </span>
                      </div>

                      {/* Bottom Half: Water number above 3 grey droplets */}
                      <div className="h-1/2 flex flex-col items-center justify-start pt-2">
                        <span
                          className={`text-[40px] leading-none font-screen-tabular font-medium tracking-[-0.02em] transition-colors ${
                            waterEnabled ? 'text-[#1E242B]' : 'text-[#B8BEC7]'
                          }`}
                        >
                          {settings.waterLevel}
                        </span>
                        <div
                          className={`flex items-center justify-center gap-2 mt-2.5 transition-colors ${
                            waterEnabled ? 'text-[#8A9098]' : 'text-[#C2C8D0]'
                          }`}
                        >
                          {[0, 1, 2].map((idx) => (
                            <svg
                              key={idx}
                              viewBox="0 0 12 16"
                              className="w-3 h-4"
                              fill="currentColor"
                            >
                              <path d="M6 0.8 C6 0.8 11 6.8 11 10.5 A5 5 0 1 1 1 10.5 C1 6.8 6 0.8 6 0.8 Z" />
                            </svg>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
            </div>

            {/* R-SWEEPS Tooth/Size/Fiber/Depth Configuration Overlay inside Screen */}
            {showRSweepsModal && activeRSweepsConfig && (
              <div
                className="absolute inset-x-0 top-[134px] bottom-0 z-30 flex items-center justify-center bg-[#F3F5F7]/75 px-4 py-1.5"
                role="dialog"
                aria-modal="true"
                aria-label="R-SWEEPS Clinical Parameters"
              >
                <div className="bg-white border border-slate-300 shadow-2xl w-full max-w-[390px] flex flex-col overflow-hidden">
                  {/* Top Dental Arch & Live mW Header */}
                  <div className="pt-2 pb-1.5 px-4 flex flex-col items-center bg-gradient-to-b from-[#FAFBFD] to-white">
                    <svg viewBox="0 0 280 132" className="w-[240px] h-[104px] select-none">
                      {/* Midline divider */}
                      <line
                        x1="140"
                        y1="6"
                        x2="140"
                        y2="124"
                        stroke="#94A3B8"
                        strokeWidth="1"
                      />
                      {(
                        [
                          { n: 1, x: 124, y: 20, rx: 10, ry: 12, rot: -6 },
                          { n: 2, x: 101, y: 26, rx: 9, ry: 11, rot: -18 },
                          { n: 3, x: 81, y: 38, rx: 9, ry: 11, rot: -32 },
                          { n: 4, x: 66, y: 54, rx: 10, ry: 10, rot: -50 },
                          { n: 5, x: 56, y: 73, rx: 10, ry: 10, rot: -66 },
                          { n: 6, x: 51, y: 94, rx: 12, ry: 11, rot: -82 },
                          { n: 7, x: 51, y: 116, rx: 12, ry: 11, rot: -88 },
                        ] as const
                      ).map((t) => {
                        const leftSelected =
                          rSweepsDraft.tooth === t.n &&
                          (rSweepsDraft.side ?? 'L') === 'L';
                        const rightSelected =
                          rSweepsDraft.tooth === t.n && rSweepsDraft.side === 'R';
                        const rxPos = 280 - t.x;
                        return (
                          <g key={t.n}>
                            {/* Left Arch Tooth (anatomical right) */}
                            <g
                              transform={`translate(${t.x}, ${t.y}) rotate(${t.rot})`}
                              onClick={() =>
                                setRSweepsDraft((prev) => ({
                                  ...prev,
                                  tooth: t.n,
                                  side: 'L',
                                  size: 'Medium',
                                  depth: 'Medium',
                                  fiber:
                                    prev.arch === 'Lo' && t.n <= 3
                                      ? 'Flat 300'
                                      : 'Flat 400',
                                }))
                              }
                              className="cursor-pointer"
                            >
                              <ellipse
                                cx="0"
                                cy="0"
                                rx={t.rx}
                                ry={t.ry}
                                fill={leftSelected ? '#E2EBF5' : '#EFECE0'}
                                stroke={leftSelected ? '#135CA8' : '#C9C4B1'}
                                strokeWidth={leftSelected ? '1.6' : '1.1'}
                              />
                              {leftSelected && (
                                <circle cx="0" cy="0" r="4.8" fill="#135CA8" />
                              )}
                            </g>

                            {/* Right Arch Tooth (anatomical left) */}
                            <g
                              transform={`translate(${rxPos}, ${t.y}) rotate(${-t.rot})`}
                              onClick={() =>
                                setRSweepsDraft((prev) => ({
                                  ...prev,
                                  tooth: t.n,
                                  side: 'R',
                                  size: 'Medium',
                                  depth: 'Medium',
                                  fiber:
                                    prev.arch === 'Lo' && t.n <= 3
                                      ? 'Flat 300'
                                      : 'Flat 400',
                                }))
                              }
                              className="cursor-pointer"
                            >
                              <ellipse
                                cx="0"
                                cy="0"
                                rx={t.rx}
                                ry={t.ry}
                                fill={rightSelected ? '#E2EBF5' : '#EFECE0'}
                                stroke={rightSelected ? '#135CA8' : '#C9C4B1'}
                                strokeWidth={rightSelected ? '1.6' : '1.1'}
                              />
                              {rightSelected && (
                                <circle cx="0" cy="0" r="4.8" fill="#135CA8" />
                              )}
                            </g>
                          </g>
                        );
                      })}

                      {/* UPPER | LOWER clickable toggle centered inside arch */}
                      <text
                        x="133"
                        y="64"
                        textAnchor="end"
                        fontSize="10.5"
                        fontWeight={rSweepsDraft.arch === 'Up' ? '700' : '500'}
                        fill={rSweepsDraft.arch === 'Up' ? '#1E242B' : '#94A3B8'}
                        className="cursor-pointer"
                        onClick={() =>
                          setRSweepsDraft((prev) => ({
                            ...prev,
                            arch: 'Up',
                            size: 'Medium',
                            depth: 'Medium',
                            fiber: 'Flat 400',
                          }))
                        }
                      >
                        UPPER
                      </text>
                      <text
                        x="147"
                        y="64"
                        textAnchor="start"
                        fontSize="10.5"
                        fontWeight={rSweepsDraft.arch === 'Lo' ? '700' : '500'}
                        fill={rSweepsDraft.arch === 'Lo' ? '#1E242B' : '#94A3B8'}
                        className="cursor-pointer"
                        onClick={() =>
                          setRSweepsDraft((prev) => ({
                            ...prev,
                            arch: 'Lo',
                            size: 'Medium',
                            depth: 'Medium',
                            fiber: prev.tooth <= 3 ? 'Flat 300' : 'Flat 400',
                          }))
                        }
                      >
                        LOWER
                      </text>

                      {/* R-SWEEPS + Live Power Preview */}
                      <text
                        x="140"
                        y="81"
                        textAnchor="middle"
                        fontSize="13.5"
                        fontWeight="600"
                        fill="#A81E24"
                      >
                        R-SWEEPS
                      </text>
                      <text
                        x="140"
                        y="101"
                        textAnchor="middle"
                        fontSize="10.5"
                        fill="#475569"
                      >
                        mW
                      </text>
                      <text
                        x="140"
                        y="122"
                        textAnchor="middle"
                        fontSize="24"
                        fontWeight="600"
                        fill="#1E242B"
                        fontFamily="'Open Sans', sans-serif"
                      >
                        {Math.round(
                          computeRSweepsParams(rSweepsDraft, settings.frequencyHz)
                            .powerW * 1000
                        )}
                      </text>
                    </svg>
                  </div>

                  {/* 3 Selector Columns: SIZE | FIBER | DEPTH */}
                  <div className="grid grid-cols-3 border-t border-slate-200 text-xs">
                    {/* SIZE */}
                    <div className="border-r border-slate-200">
                      <div className="bg-[#181210] text-white text-[11px] font-semibold tracking-wider text-center py-1">
                        SIZE
                      </div>
                      {(['Small', 'Medium', 'Large'] as RSweepsSize[]).map((sz) => {
                        const active = rSweepsDraft.size === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() =>
                              setRSweepsDraft((prev) => ({ ...prev, size: sz }))
                            }
                            className={`w-full flex items-center justify-between px-2.5 py-2 border-b border-slate-100 text-left transition-colors ${
                              active
                                ? 'border-l-[4px] border-l-[#135CA8] bg-[#F1F5F9] font-semibold text-[#1E242B]'
                                : 'border-l-[4px] border-l-transparent text-[#374151] hover:bg-slate-50'
                            }`}
                          >
                            <span>{sz}</span>
                            <span
                              className="inline-block rounded-full bg-[#B91C1C]"
                              style={{
                                width: sz === 'Small' ? 6 : sz === 'Medium' ? 9 : 13,
                                height: sz === 'Small' ? 12 : sz === 'Medium' ? 14 : 14,
                              }}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {/* FIBER */}
                    <div className="border-r border-slate-200">
                      <div className="bg-[#181210] text-white text-[11px] font-semibold tracking-wider text-center py-1">
                        FIBER
                      </div>
                      {(['Flat 300', 'Flat 400', 'Radial 400'] as RSweepsFiber[]).map(
                        (fb) => {
                          const active = rSweepsDraft.fiber === fb;
                          return (
                            <button
                              key={fb}
                              type="button"
                              onClick={() =>
                                setRSweepsDraft((prev) => ({ ...prev, fiber: fb }))
                              }
                              className={`w-full flex items-center px-2.5 py-2 border-b border-slate-100 text-left transition-colors ${
                                active
                                  ? 'border-l-[4px] border-l-[#135CA8] bg-[#F1F5F9] font-semibold text-[#1E242B]'
                                  : 'border-l-[4px] border-l-transparent text-[#374151] hover:bg-slate-50'
                              }`}
                            >
                              {fb}
                            </button>
                          );
                        }
                      )}
                    </div>

                    {/* DEPTH */}
                    <div>
                      <div className="bg-[#181210] text-white text-[11px] font-semibold tracking-wider text-center py-1">
                        DEPTH
                      </div>
                      {(['Shallow', 'Medium', 'Deep'] as RSweepsDepth[]).map((dp) => {
                        const active = rSweepsDraft.depth === dp;
                        return (
                          <button
                            key={dp}
                            type="button"
                            onClick={() =>
                              setRSweepsDraft((prev) => ({ ...prev, depth: dp }))
                            }
                            className={`w-full flex items-center justify-between px-2.5 py-2 border-b border-slate-100 text-left transition-colors ${
                              active
                                ? 'border-l-[4px] border-l-[#135CA8] bg-[#F1F5F9] font-semibold text-[#1E242B]'
                                : 'border-l-[4px] border-l-transparent text-[#374151] hover:bg-slate-50'
                            }`}
                          >
                            <span>{dp}</span>
                            <span
                              className="inline-block bg-[#B91C1C] rounded-sm"
                              style={{
                                width: 2,
                                height: dp === 'Shallow' ? 6 : dp === 'Medium' ? 11 : 16,
                              }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Overlay Footer Bar: ✓ | × | Dual-Pulse Width Icon */}
                  <div className="grid grid-cols-3 bg-[#F3F5F7] border-t border-slate-200 items-center">
                    <button
                      type="button"
                      onClick={applyRSweepsDraft}
                      aria-label="Confirm R-SWEEPS configuration"
                      className="py-2 flex items-center justify-center text-[#374151] hover:text-[#135CA8] hover:bg-slate-200/70 border-r border-slate-300 transition-colors"
                    >
                      <Check className="w-5 h-5" strokeWidth={2.2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRSweepsModal(false)}
                      aria-label="Cancel R-SWEEPS configuration"
                      className="py-2 flex items-center justify-center text-[#374151] hover:text-[#B91C1C] hover:bg-slate-200/70 border-r border-slate-300 transition-colors"
                    >
                      <X className="w-5 h-5" strokeWidth={2.2} />
                    </button>
                    <div className="py-2 flex items-center justify-center text-[#475569]">
                      <svg
                        viewBox="0 0 32 18"
                        className="w-7 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      >
                        <path d="M2 15 H7 V4 H11 V15 H21 V4 H25 V15 H30" />
                        <path d="M13 10 H19" strokeWidth="1.2" />
                        <path d="M14.5 8.5 L13 10 L14.5 11.5" strokeWidth="1.2" />
                        <path d="M17.5 8.5 L19 10 L17.5 11.5" strokeWidth="1.2" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

          {activeModelProfile.id === 'lightwalker-ii' ? (
            <LightWalkerIISettingsOverlay
              isOpen={showSettingsShade}
              dragProgressPx={settingsDragPx}
              activeModelProfile={activeModelProfile}
              activeGroupLabel={
                screenView === 'home' ? 'LIGHTWALKER II' : activeProtocol.category
              }
              systemSettings={systemSettings}
              onUpdateSystemSettings={onUpdateSystemSettings}
              onClose={() => setShowSettingsShade(false)}
              onBottomBarPointerDown={handleBottomShadePointerDown}
              onBottomBarPointerMove={handleBottomShadePointerMove}
              onBottomBarPointerUp={handleBottomShadePointerUp}
              onBottomBarPointerCancel={handleBottomShadePointerCancel}
              pulseCount={pulseCount}
              cumulativeEnergyJ={cumulativeEnergyJ}
              onResetCounter={onResetCounter}
              handpieceCount={handpieces.length}
              protocolCount={allProtocols.length}
            />
          ) : (
            <SystemSettingsOverlay
              isOpen={showSettingsShade}
              dragProgressPx={settingsDragPx}
              activeModelProfile={activeModelProfile}
              systemSettings={systemSettings}
              onUpdateSystemSettings={onUpdateSystemSettings}
              onClose={() => setShowSettingsShade(false)}
              onBottomBarPointerDown={handleBottomShadePointerDown}
              onBottomBarPointerMove={handleBottomShadePointerMove}
              onBottomBarPointerUp={handleBottomShadePointerUp}
              onBottomBarPointerCancel={handleBottomShadePointerCancel}
              pulseCount={pulseCount}
              cumulativeEnergyJ={cumulativeEnergyJ}
              onResetCounter={onResetCounter}
              handpieceCount={handpieces.length}
              protocolCount={allProtocols.length}
            />
          )}

          {/* Shutdown Confirmation Dialog (Fotona Home Power Button) */}
          {showShutdownDialog && !isPoweredOff && (
            <div
              className="absolute inset-0 z-40 flex items-center justify-center"
              role="dialog"
              aria-modal="true"
              aria-label="Shut down confirmation"
            >
              <div className="w-[676px] h-[300px] bg-[#2D2927]/[0.84] border border-[#1B1817]/70 shadow-[0_12px_34px_rgba(0,0,0,0.42)] flex flex-col items-center justify-between pt-[24px] pb-[18px] px-10 relative select-none">
                {/* Top Yellow Warning Triangle */}
                <svg
                  viewBox="0 0 46 40"
                  className="w-[46px] h-[40px] shrink-0"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M23 3 L43 37 H3 Z"
                    stroke="#FDE047"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M23 14.5 V25.5"
                    stroke="#FDE047"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <circle cx="23" cy="31" r="1.65" fill="#FDE047" />
                </svg>

                {/* Center Confirmation Text */}
                <div className="text-center text-white space-y-2.5 -mt-1">
                  <div className="text-[20.5px] font-medium tracking-[-0.005em] leading-snug">
                    Would you like to shut down the machine now?
                  </div>
                  <div className="text-[19.5px] font-normal tracking-[-0.005em] leading-snug text-white/95">
                    (Turn off the power switch after the screen turns black.)
                  </div>
                </div>

                {/* Bottom Center Confirm (✓) | Cancel (×) Actions */}
                <div className="flex items-center justify-center gap-7">
                  <button
                    type="button"
                    onClick={handleConfirmShutdown}
                    aria-label="Confirm shutdown"
                    title="Shut down machine"
                    className="px-4 py-1.5 text-white hover:text-[#FDE047] hover:scale-105 active:scale-95 transition-all"
                  >
                    <svg
                      viewBox="0 0 32 24"
                      className="w-[32px] h-[24px]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 13 L12 20 L28 4" />
                    </svg>
                  </button>

                  <span className="w-[1.5px] h-[34px] bg-white/75" />

                  <button
                    type="button"
                    onClick={() => setShowShutdownDialog(false)}
                    aria-label="Cancel shutdown"
                    title="Cancel"
                    className="px-4 py-1.5 text-white hover:text-slate-200 hover:scale-105 active:scale-95 transition-all"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-[24px] h-[24px]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.8"
                      strokeLinecap="round"
                    >
                      <path d="M5 5 L19 19 M19 5 L5 19" />
                    </svg>
                  </button>
                </div>

                {/* Bottom-Right Double Gears Service Mode Entry (114632 SM, p. 66–67) */}
                <button
                  type="button"
                  onClick={() => {
                    onFootswitchChange(false);
                    if (systemState === 'READY') {
                      onToggleSystemState();
                    }
                    setShowShutdownDialog(false);
                    setShowSettingsShade(false);
                    setShowServicePassword(true);
                  }}
                  aria-label="Enter Service Mode"
                  title="Service Mode (enter OTPS)"
                  className="absolute right-[16px] bottom-[14px] p-1.5 text-white/75 hover:text-white transition-colors cursor-pointer"
                >
                  <svg
                    viewBox="0 0 38 34"
                    className="w-[36px] h-[32px]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  >
                    {/* Upper-left larger gear */}
                    <path d="M12.5 4.2 L14.5 4.2 L15 6.4 A5.8 5.8 0 0 1 17 7.2 L18.9 6 L20.3 7.4 L19.1 9.3 A5.8 5.8 0 0 1 19.9 11.3 L22.1 11.8 L22.1 13.8 L19.9 14.3 A5.8 5.8 0 0 1 19.1 16.3 L20.3 18.2 L18.9 19.6 L17 18.4 A5.8 5.8 0 0 1 15 19.2 L14.5 21.4 L12.5 21.4 L12 19.2 A5.8 5.8 0 0 1 10 18.4 L8.1 19.6 L6.7 18.2 L7.9 16.3 A5.8 5.8 0 0 1 7.1 14.3 L4.9 13.8 L4.9 11.8 L7.1 11.3 A5.8 5.8 0 0 1 7.9 9.3 L6.7 7.4 L8.1 6 L10 7.2 A5.8 5.8 0 0 1 12 6.4 Z" />
                    <circle cx="13.5" cy="12.8" r="2.7" />
                    {/* Lower-right smaller gear */}
                    <path d="M26 15.5 L27.6 15.5 L28 17.2 A4.3 4.3 0 0 1 29.5 17.8 L30.9 16.9 L32 18 L31.1 19.4 A4.3 4.3 0 0 1 31.7 20.9 L33.4 21.3 L33.4 22.9 L31.7 23.3 A4.3 4.3 0 0 1 31.1 24.8 L32 26.2 L30.9 27.3 L29.5 26.4 A4.3 4.3 0 0 1 28 27 L27.6 28.7 L26 28.7 L25.6 27 A4.3 4.3 0 0 1 24.1 26.4 L22.7 27.3 L21.6 26.2 L22.5 24.8 A4.3 4.3 0 0 1 21.9 23.3 L20.2 22.9 L20.2 21.3 L21.9 20.9 A4.3 4.3 0 0 1 22.5 19.4 L21.6 18 L22.7 16.9 L24.1 17.8 A4.3 4.3 0 0 1 25.6 17.2 Z" />
                    <circle cx="26.8" cy="22.1" r="2" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* User Authorization Pattern Lock Screen (shown after Initializing) */}
          {showUserAuth && !isPoweredOff && powerPhase !== 'shutting-down' && (
            <AndroidUserAuthScreen
              onUnlock={() => setShowUserAuth(false)}
              onOpenCommandKeyboard={() => setShowServicePassword(true)}
            />
          )}

          {/* Service Screen Password Keyboard (OTPS · REFILL on SkyPulse®) */}
          {showServicePassword && !isPoweredOff && !isPowerTransitioning && (
            <ServicePasswordKeyboard
              onUnlockServiceMode={() => {
                setShowServicePassword(false);
                setShowServiceMode(true);
              }}
              onCommandRefill={
                activeModelProfile.id === 'skypulse'
                  ? () => {
                      setShowServicePassword(false);
                      setShowCoolantRefill(true);
                    }
                  : undefined
              }
              onClose={() => setShowServicePassword(false)}
            />
          )}

          {/* SkyPulse® Coolant Refill Procedure Screen */}
          {showCoolantRefill &&
            activeModelProfile.id === 'skypulse' &&
            !isPoweredOff &&
            !isPowerTransitioning && (
              <SkyPulseCoolantRefillScreen
                onClose={() => setShowCoolantRefill(false)}
              />
            )}

          {/* Shared Android Service Mode Overlay */}
          {showServiceMode && !isPoweredOff && !isPowerTransitioning && (
            <AndroidServiceModeOverlay
              activeModelProfile={activeModelProfile}
              systemSettings={systemSettings}
              onUpdateSystemSettings={onUpdateSystemSettings}
              handpieces={handpieces}
              protocols={allProtocols}
              pulseCount={pulseCount}
              onResetCounter={onResetCounter}
              onExitToUser={() => setShowServiceMode(false)}
              onConfirmShutdown={handleConfirmShutdown}
            />
          )}

          {/* Boot / Shutdown Transition Splash (SkyPulse® & LightWalker II) */}
          {(powerPhase === 'initializing' || powerPhase === 'shutting-down') && (
            <AndroidPowerScreen
              modelTitle={activeModelProfile.screenTitle}
              mode={powerPhase}
              fadingOut={powerPhase === 'initializing' && bootFading}
            />
          )}

          {/* Powered-Off Black Screen */}
          {isPoweredOff && (
            <div className="absolute inset-0 z-50 bg-[#050608] flex flex-col items-center justify-center gap-5 select-none">
              <button
                type="button"
                onClick={handlePowerOn}
                className="group flex flex-col items-center gap-3 px-6 py-5 rounded-2xl border border-slate-800/80 bg-slate-950/60 hover:bg-slate-900/80 hover:border-slate-700 transition-all"
              >
                <div className="w-14 h-14 rounded-full bg-slate-900 border border-slate-700 group-hover:border-sky-500/70 flex items-center justify-center text-slate-300 group-hover:text-white transition-colors shadow-inner">
                  <Power className="w-7 h-7" />
                </div>
                <span className="text-[13px] font-medium tracking-wide text-slate-300 group-hover:text-white transition-colors">
                  Power On Laser System
                </span>
                <span className="text-[11px] text-slate-500">
                  Last active: {activeModelProfile.name}
                </span>
              </button>
            </div>
          )}
        </div>
        <TouchscreenCursorOverlay />
      </div>
      </div>

      {/* Console Footswitch & Delivered Energy Bar positioned cleanly below the 16:10 screen glass */}
      <div className="mt-2.5 px-3 py-2 rounded-lg bg-[#1B1E23] border border-[#323740] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-medium text-slate-200 truncate">
            {activeProtocol.indication}
          </span>
        </div>
        <div className="flex items-center gap-3 font-screen-tabular shrink-0">
          <button
            type="button"
            disabled={isPoweredOff || isPowerTransitioning || isServiceLocked}
            onClick={onToggleSystemState}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap ${
              isPoweredOff || isPowerTransitioning || isServiceLocked
                ? 'bg-[#1F2329] border-[#2E333C] text-slate-500 cursor-not-allowed'
                : systemState === 'READY'
                ? 'bg-[#B91C1C] border-[#991B1B] text-white'
                : 'bg-[#2A2F37] border-[#434A56] text-slate-200 hover:bg-[#343A44]'
            }`}
          >
            {isPoweredOff
              ? 'OFF'
              : powerPhase === 'initializing'
              ? 'INITIALIZING'
              : powerPhase === 'shutting-down'
              ? 'SHUTTING DOWN'
              : showCoolantRefill
              ? 'REFILL'
              : showServicePassword || showServiceMode
              ? 'SERVICE'
              : showUserAuth
              ? 'LOCKED'
              : systemState === 'READY'
              ? 'READY'
              : 'STANDBY'}
          </button>
          {systemState === 'READY' && (
            <button
              type="button"
              disabled={timerExpired}
              onPointerDown={(e) => {
                if (timerExpired) return;
                e.preventDefault();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore if synthetic
                }
                onFootswitchChange(true);
              }}
              onPointerUp={() => onFootswitchChange(false)}
              onPointerCancel={() => onFootswitchChange(false)}
              onLostPointerCapture={() => onFootswitchChange(false)}
              onKeyDown={(e) => {
                if (timerExpired) return;
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  onFootswitchChange(true);
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  onFootswitchChange(false);
                }
              }}
              onBlur={() => onFootswitchChange(false)}
              title={
                timerExpired
                  ? 'Timer reached 0 s — tap ↺ on timer dial to reset or hold timer to disable'
                  : 'Press and hold to fire laser pulses continuously'
              }
              className={`px-3 py-1 rounded text-[11px] font-semibold tracking-wide transition-all whitespace-nowrap select-none touch-none ${
                timerExpired
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                  : isFiring
                  ? 'bg-[#DC2626] text-white ring-2 ring-rose-400 scale-[0.98]'
                  : 'bg-white text-slate-900 hover:bg-slate-100'
              }`}
            >
              ACTIVATE FOOTSWITCH
            </button>
          )}
          <span className="text-slate-300">
            Delivered: <strong className="text-white">{cumulativeEnergyJ.toFixed(2)} J</strong> ({pulseCount} pulses)
          </span>
          <button
            type="button"
            onClick={onResetCounter}
            className="text-slate-400 hover:text-white underline"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Collapsible TeGI Tissue Effect Drawer below the LightWalker II Screen */}
      {showTegiTray && (
        <div className="mt-3">
          <TeGIWidget
            settings={settings}
            handpiece={currentHandpiece}
            isFiring={isFiring}
          />
        </div>
      )}

      {/* Save Custom Preset Modal */}
      {showSaveModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Save Custom LightWalker Preset"
        >
          <form
            onSubmit={handleSavePresetSubmit}
            className="bg-white text-slate-900 rounded-xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Save Favorite Teaching Preset
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                {settings.wavelength} · {currentHandpiece.shortCode} · {settings.pulseMode} ·{' '}
                {isPowerWMetric
                  ? `${settings.powerW.toFixed(2)} W (${settings.energyMj.toFixed(1)} mJ)`
                  : isMwMetric
                  ? `${currentPowerMw} mW (${settings.energyMj.toFixed(1)} mJ)`
                  : isFluenceMetric
                  ? `${currentFluence.toFixed(1)} J/cm²`
                  : isIrradianceMetric
                  ? `${currentIrradiance.toFixed(2)} W/cm²`
                  : `${settings.energyMj} mJ`}{' '}
                · {settings.frequencyHz} Hz · Air {settings.airLevel} / Water {settings.waterLevel}
              </p>
            </div>
            <div>
              <label
                htmlFor="preset-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Preset Name
              </label>
              <input
                id="preset-name"
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Zirconia Debonding Demo"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label
                htmlFor="preset-indication"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Indication
              </label>
              <input
                id="preset-indication"
                type="text"
                value={customIndication}
                onChange={(e) => setCustomIndication(e.target.value)}
                placeholder="e.g. Non-destructive monolithic zirconia crown removal"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div>
              <label
                htmlFor="preset-note"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Clinical Note
              </label>
              <textarea
                id="preset-note"
                rows={3}
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Sweep continuously at 2 mm distance..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#2B5B84] hover:bg-[#1E4466] rounded-lg"
              >
                Save to Favorites
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
