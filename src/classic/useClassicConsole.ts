import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HandpieceSpec,
  LaserModelProfile,
  LaserProtocol,
  PulseMode,
  Wavelength,
} from '../types/laser';
import {
  ClassicAssetOverrides,
  loadClassicAssetOverrides,
  saveClassicAssetOverrides,
} from './assets';
import {
  ClassicParameterRangeRule,
  clampClassicTreatmentValues,
  getClassicTegiBalanceIndex,
  loadClassicRangeRules,
  resolveClassicRangeRule,
  saveClassicRangeRules,
} from './classicRanges';

export type ClassicScreenId =
  | 'splash'
  | 'categories'
  | 'subcategories'
  | 'procedures'
  | 'treatment'
  | 'more'
  | 'help';

export type ClassicLanguage = 'EN' | 'PT' | 'FR' | 'ES';
export type ClassicCategoryLayout = 'full9' | 'classic4';
export type ClassicInitialWindow = 'splash' | 'categories' | 'expert';

export interface ClassicConsoleSettings {
  modelBarText: string;
  categoryLayout: ClassicCategoryLayout;
  useFullTileImages: boolean;
  showBezel: boolean;
  pilotBrightness: number; // 1..7
  language: ClassicLanguage;
  melodyVolume: number; // 0..100
  melodyTone: 'chime' | 'beep' | 'soft';
  initialWindow: ClassicInitialWindow;
  comfortDisplay: boolean;
  serialNumber: string;
  firmwareVersion: string;
}

export interface ClassicHistoryEntry {
  id: string;
  timestamp: string;
  procedureName: string;
  wavelength: Wavelength;
  handpieceCode: string;
  pulseMode: PulseMode;
  energyMj: number;
  frequencyHz: number;
  powerW: number;
  deliveredJ: number;
  pulses: number;
}

export interface ClassicLifetimeCounters {
  totalPulses: number;
  totalEnergyJ: number;
}

export interface ClassicTreatmentState {
  wavelength: Wavelength;
  pulseMode: PulseMode;
  isMaxTag: boolean;
  handpieceCode: string;
  energyMj: number;
  frequencyHz: number;
  powerW: number;
  waterLevel: number;
  airLevel: number;
  waterEnabled: boolean;
  airEnabled: boolean;
  timerSec: number;
  timerEnabled: boolean;
  fluenceJcm2?: number;
  metric: 'mJ' | 'W' | 'J/cm2' | 'mW' | 'W/cm2';
  procedureName: string;
  categoryLabel: string;
  subCategoryLabel?: string;
  tegiIndex: number;
}

export interface ClassicCategoryTile {
  id: string;
  label: string;
  colorTheme: 'blue' | 'purple' | 'amber' | 'teal' | 'cyan' | 'indigo' | 'rose' | 'slate';
  isExpert?: boolean;
  isFavourites?: boolean;
  subCategories: string[];
  procedureCount: number;
}

const SETTINGS_KEY = 'classicConsole.settings';
const FAVOURITES_KEY = 'classicConsole.favourites';
const HISTORY_KEY = 'classicConsole.history';
const COUNTERS_KEY = 'classicConsole.counters';

export const DEFAULT_CLASSIC_SETTINGS: ClassicConsoleSettings = {
  modelBarText: 'LightWalker NE',
  categoryLayout: 'full9',
  useFullTileImages: false,
  showBezel: true,
  pilotBrightness: 5,
  language: 'EN',
  melodyVolume: 40,
  melodyTone: 'chime',
  initialWindow: 'splash',
  comfortDisplay: false,
  serialNumber: 'LW-NE-140822',
  firmwareVersion: 'v3.28-NE',
};

const CANONICAL_CLASSIC_TILES: Array<{
  label: string;
  colorTheme: ClassicCategoryTile['colorTheme'];
}> = [
  { label: 'HARD TISSUE', colorTheme: 'blue' },
  { label: 'SOFT TISSUE-PERIO', colorTheme: 'purple' },
  { label: 'ORAL SURGERY', colorTheme: 'amber' },
  { label: 'AESTHETIC', colorTheme: 'teal' },
  { label: 'PBM, PAIN MANAGEMENT', colorTheme: 'cyan' },
  { label: 'EXPERT', colorTheme: 'indigo' },
  { label: 'FAVOURITES', colorTheme: 'slate' },
  { label: 'R-SWEEPS UPPER TEETH', colorTheme: 'blue' },
  { label: 'R-SWEEPS LOWER TEETH', colorTheme: 'purple' },
];

function inferTileColor(label: string): ClassicCategoryTile['colorTheme'] {
  const u = label.toUpperCase();
  if (u.includes('HARD') || u.includes('RESTOR') || u.includes('UPPER')) return 'blue';
  if (u.includes('PERIO') || u.includes('SOFT') || u.includes('LOWER')) return 'purple';
  if (u.includes('SURG') || u.includes('IMPLANT')) return 'amber';
  if (u.includes('AESTH') || u.includes('NIGHT')) return 'teal';
  if (u.includes('PBM') || u.includes('PAIN')) return 'cyan';
  if (u.includes('ENDO')) return 'rose';
  if (u.includes('EXPERT')) return 'indigo';
  return 'slate';
}

const GRID_3X3_DEFAULT_SYNC_KEY = 'classicConsole.grid_3x3_default_v1';

function loadSettings(): ClassicConsoleSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<ClassicConsoleSettings>) : {};
    const merged: ClassicConsoleSettings = {
      ...DEFAULT_CLASSIC_SETTINGS,
      ...parsed,
    };
    if (localStorage.getItem(GRID_3X3_DEFAULT_SYNC_KEY) !== '1') {
      merged.categoryLayout = 'full9';
      try {
        localStorage.setItem(GRID_3X3_DEFAULT_SYNC_KEY, '1');
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
      } catch {
        // ignore storage errors
      }
    }
    return merged;
  } catch {
    return DEFAULT_CLASSIC_SETTINGS;
  }
}

function loadFavourites(): LaserProtocol[] {
  try {
    const raw = localStorage.getItem(FAVOURITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LaserProtocol[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadHistory(): ClassicHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ClassicHistoryEntry[];
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

function loadCounters(): ClassicLifetimeCounters {
  try {
    const raw = localStorage.getItem(COUNTERS_KEY);
    if (!raw) return { totalPulses: 0, totalEnergyJ: 0 };
    const parsed = JSON.parse(raw) as Partial<ClassicLifetimeCounters>;
    return {
      totalPulses: Number(parsed.totalPulses) || 0,
      totalEnergyJ: Number(parsed.totalEnergyJ) || 0,
    };
  } catch {
    return { totalPulses: 0, totalEnergyJ: 0 };
  }
}

function createInitialTreatment(
  rules: ClassicParameterRangeRule[],
  handpieces: HandpieceSpec[]
): ClassicTreatmentState {
  const rule = resolveClassicRangeRule('Er:YAG', 'H02', 'MSP', rules);
  const clamped = clampClassicTreatmentValues({
    wavelength: 'Er:YAG',
    pulseMode: 'MSP',
    energyMj: 200,
    frequencyHz: 20,
    waterLevel: 4,
    airLevel: 4,
    timerSec: 60,
    metric: 'mJ',
    handpiece: handpieces.find((h) => h.id === 'H02'),
    rule,
  });
  return {
    wavelength: 'Er:YAG',
    pulseMode: 'MSP',
    isMaxTag: false,
    handpieceCode: 'H02',
    energyMj: clamped.energyMj,
    frequencyHz: clamped.frequencyHz,
    powerW: clamped.powerW,
    waterLevel: clamped.waterLevel,
    airLevel: clamped.airLevel,
    waterEnabled: true,
    airEnabled: true,
    timerSec: 60,
    timerEnabled: false,
    metric: 'mJ',
    procedureName: 'EXPERT MODE',
    categoryLabel: 'EXPERT',
    tegiIndex: getClassicTegiBalanceIndex('MSP'),
  };
}

export function useClassicConsole(
  profile: LaserModelProfile,
  protocols: LaserProtocol[],
  handpieces: HandpieceSpec[]
) {
  const [consoleSettings, setConsoleSettings] = useState<ClassicConsoleSettings>(loadSettings);
  const [assetOverrides, setAssetOverrides] = useState<ClassicAssetOverrides>(loadClassicAssetOverrides);
  const [rangeRules, setRangeRules] = useState<ClassicParameterRangeRule[]>(loadClassicRangeRules);
  const [favourites, setFavourites] = useState<LaserProtocol[]>(loadFavourites);
  const [history, setHistory] = useState<ClassicHistoryEntry[]>(loadHistory);
  const [counters, setCounters] = useState<ClassicLifetimeCounters>(loadCounters);

  const [screen, setScreen] = useState<ClassicScreenId>(() => {
    const init = loadSettings().initialWindow;
    if (init === 'categories') return 'categories';
    if (init === 'expert') return 'treatment';
    return 'splash';
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('HARD TISSUE');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | undefined>(undefined);
  const [categoryPage, setCategoryPage] = useState<number>(0);
  const [procedurePage, setProcedurePage] = useState<number>(0);
  const [treatment, setTreatment] = useState<ClassicTreatmentState>(() =>
    createInitialTreatment(loadClassicRangeRules(), handpieces)
  );

  const [isReady, setIsReady] = useState<boolean>(false);
  const [isFiring, setIsFiring] = useState<boolean>(false);
  const [sessionEnergyJ, setSessionEnergyJ] = useState<number>(0);
  const [sessionPulses, setSessionPulses] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const firingRafRef = useRef<number | null>(null);
  const isFiringRef = useRef<boolean>(false);
  const treatmentRef = useRef(treatment);
  const sessionStatsRef = useRef({ j: 0, pulses: 0 });
  const settingsRef = useRef(consoleSettings);

  useEffect(() => {
    treatmentRef.current = treatment;
  }, [treatment]);

  useEffect(() => {
    settingsRef.current = consoleSettings;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(consoleSettings));
    } catch {
      // ignore
    }
  }, [consoleSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVOURITES_KEY, JSON.stringify(favourites));
    } catch {
      // ignore
    }
  }, [favourites]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 20)));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(COUNTERS_KEY, JSON.stringify(counters));
    } catch {
      // ignore
    }
  }, [counters]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const playTone = useCallback((freqHz: number, durationSec: number, gainPeak = 0.08) => {
    try {
      const vol = (settingsRef.current.melodyVolume ?? 40) / 100;
      if (vol <= 0) return;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = settingsRef.current.melodyTone === 'soft' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqHz, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak * vol, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.01);
    } catch {
      // ignore audio errors
    }
  }, []);

  const playBootChime = useCallback(() => {
    playTone(660, 0.11, 0.1);
    window.setTimeout(() => playTone(880, 0.14, 0.11), 95);
    window.setTimeout(() => playTone(1100, 0.22, 0.1), 195);
  }, [playTone]);

  // Build top-level categories dynamically from protocols + canonical tiles
  const categoryTiles: ClassicCategoryTile[] = useMemo(() => {
    const groupsMap = new Map<
      string,
      { label: string; count: number; subs: Set<string> }
    >();

    for (const p of protocols) {
      const catLabel = (p.classicTopCategory || p.category).trim();
      const existing = groupsMap.get(catLabel) ?? {
        label: catLabel,
        count: 0,
        subs: new Set<string>(),
      };
      existing.count += 1;
      if (p.classicSubCategory) {
        existing.subs.add(p.classicSubCategory);
      }
      groupsMap.set(catLabel, existing);
    }

    if (protocols.length === 0) {
      return CANONICAL_CLASSIC_TILES.map((t, idx) => ({
        id: `cat-${idx}-${t.label}`,
        label: t.label,
        colorTheme: t.colorTheme,
        isExpert: t.label === 'EXPERT',
        isFavourites: t.label === 'FAVOURITES',
        subCategories: [],
        procedureCount: t.label === 'FAVOURITES' ? favourites.length : 0,
      }));
    }

    const result: ClassicCategoryTile[] = [];
    const seen = new Set<string>();

    for (const [label, info] of groupsMap.entries()) {
      const upper = label.toUpperCase();
      seen.add(upper);
      const isFav = upper.includes('FAVOUR') || upper === 'CUSTOM';
      result.push({
        id: `cat-${label}`,
        label,
        colorTheme: inferTileColor(label),
        isExpert: upper.includes('EXPERT'),
        isFavourites: isFav,
        subCategories: Array.from(info.subs),
        procedureCount: isFav ? info.count + favourites.length : info.count,
      });
    }

    // Ensure EXPERT and FAVOURITES always exist if omitted from data file.
    // In classic lwmemcfg03 (#app 0..8), EXPERT (5) and FAVOURITES (6) sit
    // immediately before R-SWEEPS UPPER TEETH (7) and R-SWEEPS LOWER TEETH (8).
    const rSweepsInsertIdx = result.findIndex((t) =>
      t.label.toUpperCase().startsWith('R-SWEEPS UPPER')
    );
    const hasHardTissue = seen.has('HARD TISSUE');
    const extras: ClassicCategoryTile[] = [];

    if (!seen.has('EXPERT')) {
      extras.push({
        id: 'cat-EXPERT',
        label: 'EXPERT',
        colorTheme: 'indigo',
        isExpert: true,
        subCategories: [],
        procedureCount: 0,
      });
    }
    if (!seen.has('FAVOURITES') && !seen.has('FAVORITES') && !seen.has('CUSTOM')) {
      extras.push({
        id: 'cat-FAVOURITES',
        label: 'FAVOURITES',
        colorTheme: 'slate',
        isFavourites: true,
        subCategories: [],
        procedureCount: favourites.length,
      });
    }

    if (extras.length > 0) {
      if (hasHardTissue && rSweepsInsertIdx >= 0) {
        result.splice(rSweepsInsertIdx, 0, ...extras);
      } else {
        result.push(...extras);
      }
    }

    return result;
  }, [protocols, favourites.length]);

  const activeCategoryTile = useMemo(
    () => categoryTiles.find((t) => t.label === selectedCategory) ?? null,
    [categoryTiles, selectedCategory]
  );

  const visibleProcedures: LaserProtocol[] = useMemo(() => {
    const upper = selectedCategory.toUpperCase();
    let list: LaserProtocol[];
    if (upper.includes('FAVOUR')) {
      const importedFavs = protocols.filter(
        (p) => (p.classicTopCategory || p.category).toUpperCase().includes('FAVOUR') || p.category === 'CUSTOM'
      );
      list = [...favourites, ...importedFavs];
    } else {
      list = protocols.filter(
        (p) => (p.classicTopCategory || p.category).trim().toUpperCase() === upper
      );
    }

    if (selectedSubCategory) {
      list = list.filter(
        (p) => (p.classicSubCategory || '').trim() === selectedSubCategory.trim()
      );
    }

    return [...list].sort(
      (a, b) => (a.classicSourceOrder ?? 0) - (b.classicSourceOrder ?? 0)
    );
  }, [protocols, favourites, selectedCategory, selectedSubCategory]);

  const activeRule = useMemo(
    () =>
      resolveClassicRangeRule(
        treatment.wavelength,
        treatment.handpieceCode,
        treatment.pulseMode,
        rangeRules
      ),
    [treatment.wavelength, treatment.handpieceCode, treatment.pulseMode, rangeRules]
  );

  const stopFiring = useCallback(() => {
    if (!isFiringRef.current) return;
    isFiringRef.current = false;
    setIsFiring(false);
    if (firingRafRef.current !== null) {
      window.cancelAnimationFrame(firingRafRef.current);
      firingRafRef.current = null;
    }

    const { j, pulses } = sessionStatsRef.current;
    if (pulses > 0) {
      const t = treatmentRef.current;
      const entry: ClassicHistoryEntry = {
        id: `hist-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        procedureName: t.procedureName,
        wavelength: t.wavelength,
        handpieceCode: t.handpieceCode,
        pulseMode: t.pulseMode,
        energyMj: t.energyMj,
        frequencyHz: t.frequencyHz,
        powerW: t.powerW,
        deliveredJ: Number(j.toFixed(1)),
        pulses,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 20));
    }
  }, []);

  useEffect(() => {
    if (!isReady) {
      stopFiring();
    }
  }, [isReady, stopFiring]);

  useEffect(() => {
    const onBlur = () => stopFiring();
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      stopFiring();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopFiring]);

  const setFootPedalPressed = useCallback(
    (pressed: boolean) => {
      if (!pressed || !isReady) {
        stopFiring();
        return;
      }
      if (isFiringRef.current) return;
      isFiringRef.current = true;
      setIsFiring(true);

      let lastTs = performance.now();
      let pulseAcc = 0;
      let timerAcc = treatmentRef.current.timerSec;

      const tick = (now: number) => {
        if (!isFiringRef.current) return;
        const dt = Math.min(0.2, Math.max(0, (now - lastTs) / 1000));
        lastTs = now;

        const cur = treatmentRef.current;
        const freq = Math.max(1, cur.frequencyHz);
        const dual = cur.pulseMode === 'SWEEPS' || cur.pulseMode === 'R-SWEEPS' ? 2 : 1;

        pulseAcc += dt * freq;
        const due = Math.floor(pulseAcc);
        if (due > 0) {
          pulseAcc -= due;
          const dJ = (cur.energyMj / 1000) * dual * due;
          sessionStatsRef.current.j += dJ;
          sessionStatsRef.current.pulses += due;
          setSessionEnergyJ((prev) => Number((prev + dJ).toFixed(2)));
          setSessionPulses((prev) => prev + due);
          setCounters((prev) => ({
            totalPulses: prev.totalPulses + due,
            totalEnergyJ: Number((prev.totalEnergyJ + dJ).toFixed(2)),
          }));
          // Acoustic pulse click at selected Hz (capped cleanly for audio)
          playTone(cur.wavelength === 'Er:YAG' ? 1400 : 1120, 0.025, 0.06);
        }

        if (cur.wavelength === 'Nd:YAG' && cur.timerEnabled && timerAcc > 0) {
          timerAcc = Math.max(0, timerAcc - dt);
          const nextWhole = Math.ceil(timerAcc);
          if (nextWhole !== cur.timerSec) {
            setTreatment((prev) => ({ ...prev, timerSec: nextWhole }));
          }
          if (timerAcc <= 0) {
            playTone(1760, 0.18, 0.1);
            stopFiring();
            return;
          }
        }

        firingRafRef.current = window.requestAnimationFrame(tick);
      };

      firingRafRef.current = window.requestAnimationFrame(tick);
    },
    [isReady, playTone, stopFiring]
  );

  const toggleReady = useCallback(
    (targetReady: boolean) => {
      if (targetReady === isReady) return;
      if (!targetReady) {
        stopFiring();
        setIsReady(false);
        playTone(520, 0.08, 0.05);
      } else {
        sessionStatsRef.current = { j: 0, pulses: 0 };
        setSessionEnergyJ(0);
        setSessionPulses(0);
        setIsReady(true);
        playTone(880, 0.09, 0.07);
      }
    },
    [isReady, playTone, stopFiring]
  );

  const shutdownUnit = useCallback(() => {
    stopFiring();
    setIsReady(false);
    playTone(740, 0.11, 0.08);
    window.setTimeout(() => playTone(520, 0.14, 0.08), 100);
    window.setTimeout(() => playTone(360, 0.22, 0.07), 210);
    setScreen('splash');
    showToast('LightWalker NE powered off');
  }, [playTone, showToast, stopFiring]);

  const updateTreatmentWithClamp = useCallback(
    (updater: (prev: ClassicTreatmentState) => ClassicTreatmentState) => {
      setTreatment((prev) => {
        const draft = updater(prev);
        const rule = resolveClassicRangeRule(
          draft.wavelength,
          draft.handpieceCode,
          draft.pulseMode,
          rangeRules
        );
        const hp = handpieces.find(
          (h) =>
            h.shortCode.toUpperCase() === draft.handpieceCode.toUpperCase() ||
            h.id.toUpperCase() === draft.handpieceCode.toUpperCase()
        );
        const clamped = clampClassicTreatmentValues({
          wavelength: draft.wavelength,
          pulseMode: draft.pulseMode,
          energyMj: draft.energyMj,
          frequencyHz: draft.frequencyHz,
          waterLevel: draft.waterLevel,
          airLevel: draft.airLevel,
          timerSec: draft.timerSec,
          fluenceJcm2: draft.fluenceJcm2,
          metric: draft.metric,
          powerW: draft.wavelength === 'Nd:YAG' ? draft.powerW : undefined,
          handpiece: hp,
          rule,
        });
        return {
          ...draft,
          energyMj: clamped.energyMj,
          frequencyHz: clamped.frequencyHz,
          powerW: clamped.powerW,
          waterLevel: clamped.waterLevel,
          airLevel: clamped.airLevel,
          fluenceJcm2: clamped.fluenceJcm2,
          timerSec: clamped.timerSec,
          tegiIndex: getClassicTegiBalanceIndex(draft.pulseMode),
        };
      });
    },
    [handpieces, rangeRules]
  );

  const switchWavelength = useCallback(
    (nextWl: Wavelength) => {
      if (treatment.wavelength === nextWl) return;
      stopFiring();
      setIsReady(false);
      updateTreatmentWithClamp((prev) => {
        const nextHp = nextWl === 'Nd:YAG' ? '300' : 'H02';
        const nextMode: PulseMode = nextWl === 'Nd:YAG' ? 'MSP' : 'SSP';
        return {
          ...prev,
          wavelength: nextWl,
          handpieceCode: nextHp,
          pulseMode: nextMode,
          isMaxTag: false,
          metric: nextWl === 'Nd:YAG' ? 'W' : 'mJ',
          powerW: nextWl === 'Nd:YAG' ? 2.0 : prev.powerW,
          energyMj: nextWl === 'Er:YAG' ? 200 : prev.energyMj,
          frequencyHz: nextWl === 'Nd:YAG' ? 20 : Math.min(50, prev.frequencyHz),
          waterLevel: nextWl === 'Nd:YAG' ? 0 : 4,
          airLevel: nextWl === 'Nd:YAG' ? 0 : 4,
          waterEnabled: nextWl === 'Er:YAG',
          airEnabled: nextWl === 'Er:YAG',
          timerEnabled: nextWl === 'Nd:YAG',
          timerSec: 60,
        };
      });
    },
    [stopFiring, treatment.wavelength, updateTreatmentWithClamp]
  );

  const loadProcedure = useCallback(
    (proto: LaserProtocol) => {
      stopFiring();
      setIsReady(false);
      setSessionEnergyJ(0);
      setSessionPulses(0);
      sessionStatsRef.current = { j: 0, pulses: 0 };

      const s = proto.settings;
      const hp = handpieces.find((h) => h.id === s.handpieceId);
      const hpCode = hp?.shortCode ?? s.handpieceId;
      const metric = s.centerDialMetric ?? (s.wavelength === 'Nd:YAG' ? 'W' : 'mJ');

      updateTreatmentWithClamp(() => ({
        wavelength: s.wavelength,
        pulseMode: s.pulseMode,
        isMaxTag: Boolean(s.classicMaxPulseTag),
        handpieceCode: hpCode,
        energyMj: s.energyMj,
        frequencyHz: s.frequencyHz,
        powerW: s.powerW,
        waterLevel: s.waterLevel,
        airLevel: s.airLevel,
        waterEnabled:
          s.waterEnabled ?? (s.sprayEnabled !== false && s.waterLevel > 0),
        airEnabled:
          s.airEnabled ?? (s.sprayEnabled !== false && s.airLevel > 0),
        timerSec: s.timerSec || 60,
        timerEnabled: s.timerEnabled ?? s.wavelength === 'Nd:YAG',
        fluenceJcm2: s.fluenceJcm2,
        metric,
        procedureName: proto.name,
        categoryLabel: proto.classicTopCategory || proto.category,
        subCategoryLabel: proto.classicSubCategory,
        tegiIndex: s.classicEffectIndex ?? getClassicTegiBalanceIndex(s.pulseMode),
      }));
      setScreen('treatment');
    },
    [handpieces, stopFiring, updateTreatmentWithClamp]
  );

  const openExpertMode = useCallback(() => {
    stopFiring();
    setIsReady(false);
    setSelectedCategory('EXPERT');
    setSelectedSubCategory(undefined);
    setTreatment(createInitialTreatment(rangeRules, handpieces));
    setScreen('treatment');
  }, [handpieces, rangeRules, stopFiring]);

  const selectCategoryTile = useCallback(
    (tile: ClassicCategoryTile) => {
      if (tile.isExpert) {
        openExpertMode();
        return;
      }
      setSelectedCategory(tile.label);
      setSelectedSubCategory(undefined);
      setCategoryPage(0);
      setProcedurePage(0);
      if (tile.subCategories.length > 1) {
        setScreen('subcategories');
      } else {
        setScreen('procedures');
      }
    },
    [openExpertMode]
  );

  const selectSubCategory = useCallback((subLabel: string) => {
    setSelectedSubCategory(subLabel);
    setProcedurePage(0);
    setScreen('procedures');
  }, []);

  const saveCurrentToFavourites = useCallback(() => {
    const t = treatmentRef.current;
    const baseName =
      t.procedureName && t.procedureName !== 'EXPERT MODE'
        ? t.procedureName
        : `${t.wavelength} ${t.handpieceCode} ${t.pulseMode}`;
    const hp = handpieces.find(
      (h) => h.shortCode.toUpperCase() === t.handpieceCode.toUpperCase() || h.id === t.handpieceCode
    );
    const savedProto: LaserProtocol = {
      id: `classic-fav-${Date.now()}`,
      name: `${baseName} ★`,
      category: 'CUSTOM',
      indication: 'Saved to Classic Favourites memory',
      clinicalNote: `Saved in LightWalker NE · ${t.handpieceCode} · ${t.pulseMode} · ${t.frequencyHz} Hz`,
      settings: {
        wavelength: t.wavelength,
        pulseMode: t.pulseMode,
        energyMj: t.energyMj,
        powerW: t.powerW,
        fluenceJcm2: t.fluenceJcm2,
        centerDialMetric: t.metric,
        frequencyHz: t.frequencyHz,
        timerSec: t.timerSec,
        timerEnabled: t.timerEnabled,
        waterLevel: t.waterLevel,
        airLevel: t.airLevel,
        waterEnabled: t.waterEnabled,
        airEnabled: t.airEnabled,
        sprayEnabled: t.waterEnabled || t.airEnabled,
        aimingBeam: consoleSettings.pilotBrightness,
        handpieceId: hp?.id ?? t.handpieceCode,
        classicMaxPulseTag: t.isMaxTag,
        classicEffectIndex: t.tegiIndex,
      },
      isCustom: true,
      classicTopCategory: 'FAVOURITES',
    };
    setFavourites((prev) => [savedProto, ...prev]);
    playTone(1046, 0.12, 0.08);
    showToast(`Saved "${savedProto.name}" to Favourites`);
  }, [consoleSettings.pilotBrightness, handpieces, playTone, showToast]);

  const updateAssetOverrides = useCallback((next: ClassicAssetOverrides) => {
    setAssetOverrides(next);
    saveClassicAssetOverrides(next);
  }, []);

  const updateRangeRules = useCallback((next: ClassicParameterRangeRule[]) => {
    setRangeRules(next);
    saveClassicRangeRules(next);
  }, []);

  const resetDefaults = useCallback(() => {
    setConsoleSettings(DEFAULT_CLASSIC_SETTINGS);
    showToast('Console settings reset to defaults');
  }, [showToast]);

  return {
    profile,
    handpieces,
    screen,
    setScreen,
    consoleSettings,
    setConsoleSettings,
    assetOverrides,
    updateAssetOverrides,
    rangeRules,
    updateRangeRules,
    categoryTiles,
    activeCategoryTile,
    selectedCategory,
    selectedSubCategory,
    categoryPage,
    setCategoryPage,
    procedurePage,
    setProcedurePage,
    visibleProcedures,
    treatment,
    activeRule,
    isReady,
    isFiring,
    sessionEnergyJ,
    sessionPulses,
    favourites,
    history,
    counters,
    setCounters,
    toastMessage,
    playBootChime,
    playTone,
    toggleReady,
    shutdownUnit,
    setFootPedalPressed,
    updateTreatmentWithClamp,
    switchWavelength,
    loadProcedure,
    selectCategoryTile,
    selectSubCategory,
    saveCurrentToFavourites,
    resetDefaults,
    showToast,
  };
}

export type ClassicConsoleController = ReturnType<typeof useClassicConsole>;
