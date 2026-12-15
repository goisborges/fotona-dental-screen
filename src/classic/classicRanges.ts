import { HandpieceSpec, PulseMode, Wavelength } from '../types/laser';

export interface ClassicParameterRangeRule {
  id: string;
  label: string;
  wavelength: Wavelength;
  handpieceCode?: string; // '*' or uppercase code like 'H02', 'H14', '300', 'R16'
  pulseMode?: PulseMode | '*';
  minEnergyMj: number;
  maxEnergyMj: number;
  stepEnergyMj: number;
  minFreqHz: number;
  maxFreqHz: number;
  stepFreqHz: number;
  maxPowerW: number;
  minPowerW: number;
  stepPowerW: number;
  minWater: number;
  maxWater: number;
  minAir: number;
  maxAir: number;
  minFluenceJcm2?: number;
  maxFluenceJcm2?: number;
  stepFluenceJcm2?: number;
  minTimeSec?: number;
  maxTimeSec?: number;
  stepTimeSec?: number;
}

export const CLASSIC_RANGES_STORAGE_KEY = 'classicConsole.rangeRules';

export const DEFAULT_CLASSIC_RANGE_RULES: ClassicParameterRangeRule[] = [
  {
    id: 'er-default-ssp-qsp',
    label: 'Er:YAG Tipless / Fiber (SSP / QSP)',
    wavelength: 'Er:YAG',
    handpieceCode: '*',
    pulseMode: 'QSP',
    minEnergyMj: 10,
    maxEnergyMj: 600,
    stepEnergyMj: 10,
    minFreqHz: 2,
    maxFreqHz: 50,
    stepFreqHz: 1,
    minPowerW: 0.2,
    maxPowerW: 20,
    stepPowerW: 0.1,
    minWater: 0,
    maxWater: 20,
    minAir: 0,
    maxAir: 20,
  },
  {
    id: 'er-sweeps',
    label: 'Er:YAG SWEEPS / R-SWEEPS',
    wavelength: 'Er:YAG',
    handpieceCode: '*',
    pulseMode: 'SWEEPS',
    minEnergyMj: 5,
    maxEnergyMj: 100,
    stepEnergyMj: 5,
    minFreqHz: 5,
    maxFreqHz: 20,
    stepFreqHz: 1,
    minPowerW: 0.1,
    maxPowerW: 3,
    stepPowerW: 0.05,
    minWater: 0,
    maxWater: 20,
    minAir: 0,
    maxAir: 20,
  },
  {
    id: 'er-aesthetic',
    label: 'Er:YAG Collimated / Patterned (R15 / R16 / PS04)',
    wavelength: 'Er:YAG',
    handpieceCode: 'R16',
    pulseMode: '*',
    minEnergyMj: 40,
    maxEnergyMj: 1500,
    stepEnergyMj: 10,
    minFreqHz: 1,
    maxFreqHz: 30,
    stepFreqHz: 0.5,
    minPowerW: 0.5,
    maxPowerW: 20,
    stepPowerW: 0.1,
    minWater: 0,
    maxWater: 20,
    minAir: 0,
    maxAir: 20,
    minFluenceJcm2: 0.5,
    maxFluenceJcm2: 25,
    stepFluenceJcm2: 0.1,
  },
  {
    id: 'er-general',
    label: 'Er:YAG General (20 W Max / 50 Hz Max)',
    wavelength: 'Er:YAG',
    handpieceCode: '*',
    pulseMode: '*',
    minEnergyMj: 10,
    maxEnergyMj: 1500,
    stepEnergyMj: 10,
    minFreqHz: 2,
    maxFreqHz: 50,
    stepFreqHz: 1,
    minPowerW: 0.2,
    maxPowerW: 20,
    stepPowerW: 0.1,
    minWater: 0,
    maxWater: 20,
    minAir: 0,
    maxAir: 20,
  },
  {
    id: 'nd-pbm',
    label: 'Nd:YAG PBM / Genova (0.1–15 W)',
    wavelength: 'Nd:YAG',
    handpieceCode: 'MARC-S',
    pulseMode: '*',
    minEnergyMj: 5,
    maxEnergyMj: 300,
    stepEnergyMj: 5,
    minFreqHz: 5,
    maxFreqHz: 100,
    stepFreqHz: 5,
    minPowerW: 0.1,
    maxPowerW: 15,
    stepPowerW: 0.1,
    minWater: 0,
    maxWater: 0,
    minAir: 0,
    maxAir: 0,
    minTimeSec: 5,
    maxTimeSec: 300,
    stepTimeSec: 5,
  },
  {
    id: 'nd-general',
    label: 'Nd:YAG General (15 W Max / 100 Hz Max)',
    wavelength: 'Nd:YAG',
    handpieceCode: '*',
    pulseMode: '*',
    minEnergyMj: 5,
    maxEnergyMj: 300,
    stepEnergyMj: 5,
    minFreqHz: 5,
    maxFreqHz: 100,
    stepFreqHz: 5,
    minPowerW: 0.25,
    maxPowerW: 15,
    stepPowerW: 0.25,
    minWater: 0,
    maxWater: 0,
    minAir: 0,
    maxAir: 0,
    minTimeSec: 5,
    maxTimeSec: 180,
    stepTimeSec: 5,
  },
];

export function loadClassicRangeRules(): ClassicParameterRangeRule[] {
  try {
    const raw = localStorage.getItem(CLASSIC_RANGES_STORAGE_KEY);
    if (!raw) return DEFAULT_CLASSIC_RANGE_RULES;
    const parsed = JSON.parse(raw) as ClassicParameterRangeRule[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CLASSIC_RANGE_RULES;
}

export function saveClassicRangeRules(rules: ClassicParameterRangeRule[]): void {
  try {
    localStorage.setItem(CLASSIC_RANGES_STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // ignore storage errors
  }
}

export function resolveClassicRangeRule(
  wavelength: Wavelength,
  handpieceCode: string,
  pulseMode: PulseMode,
  rules: ClassicParameterRangeRule[]
): ClassicParameterRangeRule {
  const hpUpper = handpieceCode.trim().toUpperCase();
  const exact = rules.find(
    (r) =>
      r.wavelength === wavelength &&
      r.handpieceCode &&
      r.handpieceCode !== '*' &&
      hpUpper.includes(r.handpieceCode.toUpperCase()) &&
      (r.pulseMode === pulseMode || r.pulseMode === '*' || !r.pulseMode)
  );
  if (exact) return exact;

  const modeMatch = rules.find(
    (r) =>
      r.wavelength === wavelength &&
      (r.handpieceCode === '*' || !r.handpieceCode) &&
      r.pulseMode === pulseMode
  );
  if (modeMatch) return modeMatch;

  const wlMatch = rules.find(
    (r) =>
      r.wavelength === wavelength &&
      (r.handpieceCode === '*' || !r.handpieceCode) &&
      (r.pulseMode === '*' || !r.pulseMode)
  );
  if (wlMatch) return wlMatch;

  return wavelength === 'Er:YAG'
    ? DEFAULT_CLASSIC_RANGE_RULES[3]
    : DEFAULT_CLASSIC_RANGE_RULES[5];
}

/**
 * Computes TeGI 5-dot thermal <-> ablative balance index (0..4):
 * 0 = Ablative-dominant (SSP, USP, QSP, SWEEPS)
 * 1 = MSP
 * 2 = SP
 * 3 = LP
 * 4 = Thermal-dominant (VLP, SMOOTH, 15ms, 25ms)
 */
export function getClassicTegiBalanceIndex(pulseMode: PulseMode): number {
  switch (pulseMode) {
    case 'QSP':
    case 'USP':
    case 'SSP':
    case 'SWEEPS':
    case 'R-SWEEPS':
      return 0;
    case 'MSP':
      return 1;
    case 'SP':
      return 2;
    case 'LP':
      return 3;
    case 'VLP':
    case 'SMOOTH':
    case '15ms':
    case '25ms':
    case 'PIANO':
    case 'FRAC3':
      return 4;
    default:
      return 1;
  }
}

export interface ClassicClampedValues {
  energyMj: number;
  frequencyHz: number;
  powerW: number;
  waterLevel: number;
  airLevel: number;
  fluenceJcm2?: number;
  timerSec: number;
}

/**
 * Recomputes power = E(J) * Hz (doubled for SWEEPS dual pulse) and enforces
 * hardware / rule maxPowerW by stepping frequency down FIRST, then energy.
 */
export function clampClassicTreatmentValues(params: {
  wavelength: Wavelength;
  pulseMode: PulseMode;
  energyMj: number;
  frequencyHz: number;
  waterLevel: number;
  airLevel: number;
  timerSec: number;
  fluenceJcm2?: number;
  metric?: 'mJ' | 'W' | 'J/cm2' | 'mW' | 'W/cm2';
  powerW?: number;
  handpiece?: HandpieceSpec;
  rule: ClassicParameterRangeRule;
}): ClassicClampedValues {
  const {
    wavelength,
    pulseMode,
    rule,
    handpiece,
    metric,
  } = params;
  const dualMult = pulseMode === 'SWEEPS' || pulseMode === 'R-SWEEPS' ? 2 : 1;

  let energyMj = Math.min(rule.maxEnergyMj, Math.max(rule.minEnergyMj, params.energyMj));
  let frequencyHz = Math.min(rule.maxFreqHz, Math.max(rule.minFreqHz, params.frequencyHz));
  const waterLevel = Math.min(rule.maxWater, Math.max(rule.minWater, Math.round(params.waterLevel)));
  const airLevel = Math.min(rule.maxAir, Math.max(rule.minAir, Math.round(params.airLevel)));
  const minT = rule.minTimeSec ?? 0;
  const maxT = rule.maxTimeSec ?? 300;
  const timerSec = Math.min(maxT, Math.max(minT, Math.round(params.timerSec)));

  let fluenceJcm2 = params.fluenceJcm2;
  const spotMm = handpiece?.spotDiameterMm ?? 7;
  const areaCm2 = Math.PI * Math.pow(spotMm / 20, 2);

  if (wavelength === 'Nd:YAG' && (metric === 'W' || metric === undefined) && params.powerW !== undefined) {
    const clampedPower = Math.min(rule.maxPowerW, Math.max(rule.minPowerW, Number(params.powerW.toFixed(2))));
    const computedEnergy = Number(((clampedPower * 1000) / Math.max(0.5, frequencyHz)).toFixed(1));
    return {
      energyMj: computedEnergy,
      frequencyHz,
      powerW: clampedPower,
      waterLevel: 0,
      airLevel: 0,
      fluenceJcm2,
      timerSec,
    };
  }

  if (metric === 'J/cm2' && fluenceJcm2 !== undefined) {
    const minFl = rule.minFluenceJcm2 ?? 0.5;
    const maxFl = rule.maxFluenceJcm2 ?? 200;
    fluenceJcm2 = Number(Math.min(maxFl, Math.max(minFl, fluenceJcm2)).toFixed(1));
    energyMj = Number((fluenceJcm2 * areaCm2 * 1000).toFixed(1));
  }

  let powerW = Number(((energyMj / 1000) * frequencyHz * dualMult).toFixed(2));

  if (powerW > rule.maxPowerW && rule.maxPowerW > 0) {
    // Step 1: Clamp frequency first
    const maxAllowedFreqRaw = (rule.maxPowerW * 1000) / Math.max(1, energyMj * dualMult);
    const steppedFreq = Math.max(
      rule.minFreqHz,
      Math.floor(maxAllowedFreqRaw / rule.stepFreqHz) * rule.stepFreqHz
    );
    frequencyHz = Math.min(frequencyHz, steppedFreq);
    powerW = Number(((energyMj / 1000) * frequencyHz * dualMult).toFixed(2));

    // Step 2: If still above maxPowerW even at minFreqHz, clamp energy down
    if (powerW > rule.maxPowerW) {
      const maxAllowedEnergyRaw = (rule.maxPowerW * 1000) / Math.max(0.5, frequencyHz * dualMult);
      const steppedEnergy = Math.max(
        rule.minEnergyMj,
        Math.floor(maxAllowedEnergyRaw / rule.stepEnergyMj) * rule.stepEnergyMj
      );
      energyMj = Math.min(energyMj, steppedEnergy);
      powerW = Number(((energyMj / 1000) * frequencyHz * dualMult).toFixed(2));
      if (metric === 'J/cm2' && areaCm2 > 0) {
        fluenceJcm2 = Number((energyMj / (areaCm2 * 1000)).toFixed(1));
      }
    }
  }

  return {
    energyMj: Number(energyMj.toFixed(1)),
    frequencyHz: Number(frequencyHz.toFixed(1)),
    powerW,
    waterLevel,
    airLevel,
    fluenceJcm2,
    timerSec,
  };
}

export function formatDecimalComma(value: number, decimals = 2): string {
  return value.toFixed(decimals).replace('.', ',');
}

export function parseClassicRangeFile(
  fileName: string,
  text: string
): ClassicParameterRangeRule[] {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Parameter range file is empty.');

  if (fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const arr = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { rules?: unknown[] }).rules)
      ? (parsed as { rules: unknown[] }).rules
      : [];
    const mapped = arr
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx): ClassicParameterRangeRule => ({
        id: String(r.id ?? `rule-${idx + 1}`),
        label: String(r.label ?? `${r.wavelength ?? 'Er:YAG'} ${r.handpieceCode ?? '*'}`),
        wavelength: String(r.wavelength ?? '').toUpperCase().includes('ND') ? 'Nd:YAG' : 'Er:YAG',
        handpieceCode: String(r.handpieceCode ?? r.handpiece ?? '*'),
        pulseMode: (r.pulseMode as PulseMode | '*') ?? '*',
        minEnergyMj: Number(r.minEnergyMj ?? 10) || 10,
        maxEnergyMj: Number(r.maxEnergyMj ?? 1500) || 1500,
        stepEnergyMj: Number(r.stepEnergyMj ?? 10) || 10,
        minFreqHz: Number(r.minFreqHz ?? 2) || 2,
        maxFreqHz: Number(r.maxFreqHz ?? 50) || 50,
        stepFreqHz: Number(r.stepFreqHz ?? 1) || 1,
        minPowerW: Number(r.minPowerW ?? 0.2) || 0.2,
        maxPowerW: Number(r.maxPowerW ?? 20) || 20,
        stepPowerW: Number(r.stepPowerW ?? 0.1) || 0.1,
        minWater: Number(r.minWater ?? 0) || 0,
        maxWater: Number(r.maxWater ?? 20) || 20,
        minAir: Number(r.minAir ?? 0) || 0,
        maxAir: Number(r.maxAir ?? 20) || 20,
        minFluenceJcm2: r.minFluenceJcm2 !== undefined ? Number(r.minFluenceJcm2) : undefined,
        maxFluenceJcm2: r.maxFluenceJcm2 !== undefined ? Number(r.maxFluenceJcm2) : undefined,
        stepFluenceJcm2: r.stepFluenceJcm2 !== undefined ? Number(r.stepFluenceJcm2) : undefined,
      }));
    if (mapped.length === 0) {
      throw new Error('No parameter range rules found in JSON file.');
    }
    return mapped;
  }

  // CSV format
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) throw new Error('Range CSV must have header and at least one row.');
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const out: ClassicParameterRangeRule[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const map: Record<string, string> = {};
    headers.forEach((h, idx) => {
      map[h] = cols[idx] ?? '';
    });
    const wl: Wavelength = (map.wavelength || map.laser || '').toUpperCase().includes('ND')
      ? 'Nd:YAG'
      : 'Er:YAG';
    out.push({
      id: map.id || `csv-rule-${i}`,
      label: map.label || `${wl} ${map.handpiece || '*'}`,
      wavelength: wl,
      handpieceCode: map.handpiece || map.handpiececode || '*',
      pulseMode: ((map.pulsemode || map.mode || '*').toUpperCase() as PulseMode | '*') || '*',
      minEnergyMj: Number(map.minenergymj || map.minenergy || 10) || 10,
      maxEnergyMj: Number(map.maxenergymj || map.maxenergy || 1500) || 1500,
      stepEnergyMj: Number(map.stepenergymj || map.stepenergy || 10) || 10,
      minFreqHz: Number(map.minfreqhz || map.minfreq || 2) || 2,
      maxFreqHz: Number(map.maxfreqhz || map.maxfreq || (wl === 'Er:YAG' ? 50 : 100)) || 50,
      stepFreqHz: Number(map.stepfreqhz || map.stepfreq || 1) || 1,
      minPowerW: Number(map.minpowerw || map.minpower || 0.2) || 0.2,
      maxPowerW: Number(map.maxpowerw || map.maxpower || (wl === 'Er:YAG' ? 20 : 15)) || 20,
      stepPowerW: Number(map.steppowerw || map.steppower || 0.1) || 0.1,
      minWater: Number(map.minwater || 0) || 0,
      maxWater: Number(map.maxwater || (wl === 'Er:YAG' ? 20 : 0)) || (wl === 'Er:YAG' ? 20 : 0),
      minAir: Number(map.minair || 0) || 0,
      maxAir: Number(map.maxair || (wl === 'Er:YAG' ? 20 : 0)) || (wl === 'Er:YAG' ? 20 : 0),
    });
  }
  return out;
}
