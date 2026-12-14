import {
  applyHandpieceToSettings,
  computeFluenceJcm2,
  computeIrradianceWcm2,
  computePowerW,
  computePowerWFromFluence,
  computePowerWFromIrradiance,
  computeRSweepsParams,
  computeSpotAreaCm2,
  formatPowerReadout,
  getEffectiveSpotMm,
  syncSettingsPowerAndEnergy,
} from '../data/protocols';
import { clampSettingsToModel } from '../data/laserModels';
import {
  EnergyDisplayMetric,
  HandpieceSpec,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
  ProtocolCategory,
  ProtocolStep,
  PulseMode,
  RSweepsConfig,
  Wavelength,
} from '../types/laser';

export type ImportFileFormat =
  | 'fotona-json'
  | 'studio-json'
  | 'fotona-csv'
  | 'studio-csv';

export interface ParsedPresetImportResult {
  protocols: LaserProtocol[];
  detectedFormat: ImportFileFormat;
  rawRowCount: number;
  skippedCount: number;
  warnings: string[];
}

const VALID_CATEGORIES = new Set<ProtocolCategory>([
  'CONSERVATIVE',
  'DESENSITIZATION',
  'PERIODONTICS',
  'ENDODONTICS',
  'CERAMIC DEBONDING',
  'ORAL SURGERY',
  'IMPLANTOLOGY',
  'DENTAL AESTHETIC',
  'COMFORTLASE',
  'NIGHTLASE',
  'FACIAL AESTHETICS',
  'NASELASE',
  'EXPERT',
  'CUSTOM',
]);

function normalizeCategory(raw: unknown): ProtocolCategory {
  const upper = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');

  if (VALID_CATEGORIES.has(upper as ProtocolCategory)) {
    return upper as ProtocolCategory;
  }
  if (upper.includes('CONSERV') || upper.includes('RESTOR') || upper.includes('CARIES')) {
    return 'CONSERVATIVE';
  }
  if (upper.includes('DESENSIT')) return 'DESENSITIZATION';
  if (upper.includes('PERIO') || upper.includes('GINGIVECTOMY')) return 'PERIODONTICS';
  if (upper.includes('ENDO')) return 'ENDODONTICS';
  if (upper.includes('DEBOND') || upper.includes('CERAMIC')) return 'CERAMIC DEBONDING';
  if (upper.includes('SURG') || upper.includes('APHTAE') || upper.includes('HERPES')) {
    return 'ORAL SURGERY';
  }
  if (upper.includes('IMPLANT')) return 'IMPLANTOLOGY';
  if (upper.includes('DENTAL AESTH') || upper.includes('WHITEN') || upper.includes('BLEACH')) {
    return 'DENTAL AESTHETIC';
  }
  if (upper.includes('COMFORT') || upper.includes('PBM') || upper.includes('BIOMOD')) {
    return 'COMFORTLASE';
  }
  if (upper.includes('NIGHT')) return 'NIGHTLASE';
  if (upper.includes('NASE')) return 'NASELASE';
  if (upper.includes('FACIAL') || upper.includes('SKIN') || upper.includes('AESTH')) {
    return 'FACIAL AESTHETICS';
  }
  if (upper.includes('EXPERT') || upper === 'DIODE' || upper === 'ERBIUM') return 'EXPERT';
  if (upper.includes('CUSTOM') || upper.includes('FAVORITE')) return 'CUSTOM';
  return 'CONSERVATIVE';
}

function normalizeWavelength(raw: unknown): Wavelength {
  const str = String(raw ?? '').trim().toUpperCase();
  if (str.includes('1064') || str.includes('ND')) return 'Nd:YAG';
  return 'Er:YAG';
}

function normalizePulseMode(raw: unknown, wavelength: Wavelength): PulseMode {
  const s = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');

  if (s.includes('R_SWEEPS') || s.includes('R-SWEEPS')) return 'R-SWEEPS';
  if (s.includes('SWEEPS')) return 'SWEEPS';
  if (s.includes('SMOOTH')) return 'SMOOTH';
  if (s.includes('FRAC3')) return 'FRAC3';
  if (s.includes('PIANO')) return 'PIANO';
  if (s.includes('15MS') || s === '15_MS' || s === '15') return '15ms';
  if (s.includes('25MS') || s === '25_MS' || s === '25') return '25ms';
  if (s.includes('QSP')) return 'QSP';
  if (s.includes('USP')) return 'USP';
  if (s.includes('SSP')) return 'SSP';
  if (s.includes('VLP')) return 'VLP';
  if (s.includes('MSP')) return 'MSP';
  if (s === 'SP' || s.startsWith('SP_') || s.includes('_SP')) return 'SP';
  if (s === 'LP' || s.startsWith('LP_') || s.includes('_LP')) return 'LP';

  return wavelength === 'Nd:YAG' ? 'MSP' : 'SSP';
}

function normalizeHandpieceId(
  raw: unknown,
  wavelength: Wavelength,
  category: ProtocolCategory,
  pulseMode: PulseMode,
  handpieces: HandpieceSpec[]
): string {
  const s = String(raw ?? '')
    .trim()
    .toUpperCase();

  let mapped = '';
  if (!s || s === '(EMPTY)' || s === '(MISSING)') {
    mapped = wavelength === 'Nd:YAG' ? 'R21' : 'H02';
  } else if (s.includes('HC02') || s === 'H02') {
    mapped = 'H02';
  } else if (s.includes('HC14') || s.startsWith('H14')) {
    if (pulseMode === 'SWEEPS' || pulseMode === 'R-SWEEPS') {
      mapped = 'SWEEPS';
    } else if (s.includes('H14-N') || category === 'ENDODONTICS') {
      mapped = 'H14-N';
    } else {
      mapped = 'H14';
    }
  } else if (s.includes('SWEEPS')) {
    mapped = 'SWEEPS';
  } else if (s.includes('R15')) {
    mapped = 'R15-N';
  } else if (s.includes('R16-LA') || s.includes('R16_LA')) {
    mapped = 'R16-LA';
  } else if (s.includes('R16')) {
    mapped = 'R16-N';
  } else if (s.includes('R17')) {
    mapped = 'R17-N';
  } else if (s.includes('PS04')) {
    mapped = 'PS04';
  } else if (s.includes('PS03')) {
    mapped = 'PS03';
  } else if (s.includes('R11')) {
    mapped = 'R11';
  } else if (s.includes('R21')) {
    mapped = 'R21';
  } else if (s.includes('MARCCO') && s.includes('LA')) {
    mapped = 'MarcCo-S-LA';
  } else if (
    s.includes('MARCCO') &&
    (s.includes('-M') || s.includes('_M') || s.endsWith(' M'))
  ) {
    mapped = 'MarcCo-M';
  } else if (
    s.includes('MARCCO') &&
    (s.includes('-L') || s.includes('_L') || s.endsWith(' L'))
  ) {
    mapped = 'MarcCo-L';
  } else if (s.includes('MARCCO')) {
    mapped = 'MarcCo-S';
  } else if (s.includes('R24') || s.includes('GENOA')) {
    mapped = 'R24';
  } else if (s.includes('R30A')) {
    mapped = 'R30A';
  } else if (s.includes('R30')) {
    mapped = 'R30';
  } else if (s.includes('T-RUNNER') || s.includes('T_RUNNER')) {
    mapped = 'PS04';
  } else if (s.includes('L-RUNNER') || s.includes('L_RUNNER')) {
    mapped = 'R30A';
  } else {
    const directMatch = handpieces.find(
      (hp) => hp.id.toUpperCase() === s || hp.shortCode.toUpperCase() === s
    );
    mapped = directMatch?.id ?? (wavelength === 'Nd:YAG' ? 'R21' : 'H02');
  }

  const found = handpieces.find((hp) => hp.id === mapped);
  if (found && found.wavelength === wavelength) return found.id;
  const fallback = handpieces.find((hp) => hp.wavelength === wavelength);
  return fallback?.id ?? handpieces[0]?.id ?? 'H02';
}

function parseBool(val: unknown, fallback: boolean): boolean {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '')
    .trim()
    .toLowerCase();
  if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true;
  if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false;
  return fallback;
}

function parseNum(val: unknown, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const str = String(val ?? '').trim();
  if (!str || str === '(missing)' || str === '(empty)') return fallback;
  const num = Number(str);
  return Number.isFinite(num) ? num : fallback;
}

function isMissingToken(val: unknown): boolean {
  const s = String(val ?? '').trim();
  return !s || s === '(missing)' || s === '(empty)';
}

function parseRfc4180Csv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

interface RawFotonaRecord {
  source_file?: unknown;
  record_type?: unknown;
  category?: unknown;
  treatment_name?: unknown;
  treatmentName?: unknown;
  name?: unknown;
  step_or_preset_name?: unknown;
  step_ordinal_in_treatment?: unknown;
  treatment_procedureUID?: unknown;
  procedureUID?: unknown;
  defaultProcedure?: unknown;
  preset_type?: unknown;
  presetType?: unknown;
  displayedString?: unknown;
  menuString?: unknown;
  menuSortIndex?: unknown;
  baseWavelengthUID?: unknown;
  wavelengthUID?: unknown;
  wavelength?: unknown;
  defaultEnergy?: unknown;
  energy?: unknown;
  defaultPower?: unknown;
  power?: unknown;
  powerW?: unknown;
  defaultRepetition?: unknown;
  frequencyHz?: unknown;
  repetition?: unknown;
  defaultPulseUID?: unknown;
  pulseUID?: unknown;
  pulseMode?: unknown;
  defaultSubpulseUID?: unknown;
  defaultHandpieceUID?: unknown;
  handpieceUID?: unknown;
  handpieceId?: unknown;
  defaultSpotSize?: unknown;
  spotSize?: unknown;
  defaultFiberTypeIndex?: unknown;
  defaultCavityDepthIndex?: unknown;
  defaultCavitySizeIndex?: unknown;
  defaultAirLevel?: unknown;
  airLevel?: unknown;
  defaultWaterLevel?: unknown;
  waterLevel?: unknown;
  airEnabled?: unknown;
  waterEnabled?: unknown;
  timerEnabled?: unknown;
  defaultTimerValue?: unknown;
  timerSec?: unknown;
  applicable?: unknown;
  enabledInMenu?: unknown;
  indication?: unknown;
  clinicalNote?: unknown;
}

function parseRSweepsConfigFromRecord(rec: RawFotonaRecord): RSweepsConfig {
  const sub = String(rec.defaultSubpulseUID ?? '').trim().toUpperCase();
  const match = sub.match(/R_SWEEPS_(UPPER|LOWER)_(\d)/);
  const arch: 'Up' | 'Lo' = match?.[1] === 'LOWER' ? 'Lo' : 'Up';
  const tooth = match ? Math.min(7, Math.max(1, Number(match[2]))) : 1;

  const sizeIdx = parseNum(rec.defaultCavitySizeIndex, 1);
  const size: RSweepsConfig['size'] =
    sizeIdx === 0 ? 'Small' : sizeIdx === 2 ? 'Large' : 'Medium';

  const depthIdx = parseNum(rec.defaultCavityDepthIndex, 1);
  const depth: RSweepsConfig['depth'] =
    depthIdx === 0 ? 'Shallow' : depthIdx === 2 ? 'Deep' : 'Medium';

  const fiberIdx = parseNum(rec.defaultFiberTypeIndex, arch === 'Lo' && tooth <= 3 ? 0 : 1);
  const fiber: RSweepsConfig['fiber'] =
    fiberIdx === 0 ? 'Flat 300' : fiberIdx === 2 ? 'Radial 400' : 'Flat 400';

  return {
    arch,
    tooth,
    side: 'L',
    size,
    fiber,
    depth,
  };
}

function buildSettingsFromFotonaRecord(
  rec: RawFotonaRecord,
  category: ProtocolCategory,
  handpieces: HandpieceSpec[]
): { settings: LaserSettings; rawWavelength: Wavelength } {
  const rawWavelength = normalizeWavelength(
    rec.baseWavelengthUID ?? rec.wavelengthUID ?? rec.wavelength
  );
  const pulseMode = normalizePulseMode(
    rec.defaultPulseUID ?? rec.pulseUID ?? rec.pulseMode,
    rawWavelength
  );
  const handpieceId = normalizeHandpieceId(
    rec.defaultHandpieceUID ?? rec.handpieceUID ?? rec.handpieceId,
    rawWavelength,
    category,
    pulseMode,
    handpieces
  );
  const hp = handpieces.find((h) => h.id === handpieceId) ?? handpieces[0];

  const rawFreq = Math.max(
    1,
    parseNum(rec.defaultRepetition ?? rec.frequencyHz ?? rec.repetition, 15)
  );
  const frequencyHz = Math.min(rawWavelength === 'Er:YAG' ? 50 : 100, rawFreq);

  const hasEnergyToken =
    !isMissingToken(rec.defaultEnergy) || !isMissingToken(rec.energy);
  const energyToken = !isMissingToken(rec.defaultEnergy)
    ? rec.defaultEnergy
    : rec.energy;
  const hasPowerToken =
    !isMissingToken(rec.defaultPower) ||
    !isMissingToken(rec.power) ||
    !isMissingToken(rec.powerW);
  const powerToken = !isMissingToken(rec.defaultPower)
    ? rec.defaultPower
    : !isMissingToken(rec.power)
    ? rec.power
    : rec.powerW;

  const rawEnergyVal = hasEnergyToken ? parseNum(energyToken, 100) : 100;
  const rawPowerVal = hasPowerToken ? parseNum(powerToken, 1000) : undefined;
  const rawSpotMm = parseNum(rec.defaultSpotSize ?? rec.spotSize, 0);
  const spotDiameterMm =
    rawSpotMm > 0 && hp?.availableSpotSizesMm?.length
      ? hp.availableSpotSizesMm.reduce((best, cur) =>
          Math.abs(cur - rawSpotMm) < Math.abs(best - rawSpotMm) ? cur : best
        )
      : undefined;

  const effectiveSpotMm = spotDiameterMm ?? hp?.spotDiameterMm ?? 0.9;
  const areaCm2 = computeSpotAreaCm2(effectiveSpotMm);
  const dualPulse = pulseMode === 'SWEEPS' || pulseMode === 'R-SWEEPS';

  const airLevel = Math.max(0, Math.min(10, Math.round(parseNum(rec.defaultAirLevel ?? rec.airLevel, 0))));
  const waterLevel = Math.max(
    0,
    Math.min(10, Math.round(parseNum(rec.defaultWaterLevel ?? rec.waterLevel, 0)))
  );
  const airEnabled = parseBool(rec.airEnabled, airLevel > 0);
  const waterEnabled = parseBool(rec.waterEnabled, waterLevel > 0);
  const timerEnabled = parseBool(rec.timerEnabled, false);
  const timerSec = Math.max(0, Math.round(parseNum(rec.defaultTimerValue ?? rec.timerSec, 60)));

  const isRSweeps = pulseMode === 'R-SWEEPS';
  const metric: EnergyDisplayMetric = isRSweeps
    ? 'mW'
    : hp?.defaultMetric ?? (rawWavelength === 'Nd:YAG' ? 'W' : 'mJ');

  let energyMj = 100;
  let powerW = 1.5;
  let fluenceJcm2: number | undefined;
  let irradianceWcm2: number | undefined;
  let rSweepsConfig: RSweepsConfig | undefined;

  if (isRSweeps) {
    rSweepsConfig = parseRSweepsConfigFromRecord(rec);
    const rsParams = computeRSweepsParams(rSweepsConfig, Math.min(20, frequencyHz));
    powerW = rsParams.powerW;
    energyMj = rsParams.energyMj;
  } else if (rawWavelength === 'Nd:YAG') {
    // Fotona Nd:YAG / 1064 diode stores mW in defaultPower (when defaultEnergy is blank) or defaultEnergy
    const sourceVal = hasEnergyToken
      ? rawEnergyVal
      : rawPowerVal !== undefined
      ? rawPowerVal
      : 1000;
    powerW = sourceVal >= 25 ? Number((sourceVal / 1000).toFixed(3)) : sourceVal;
    const pulsesPerSec = Math.max(0.5, frequencyHz);
    energyMj = Number(((powerW * 1000) / pulsesPerSec).toFixed(1));
    if (metric === 'W/cm2') {
      irradianceWcm2 = Number(computeIrradianceWcm2(powerW, effectiveSpotMm).toFixed(2));
    } else if (metric === 'J/cm2') {
      fluenceJcm2 =
        sourceVal >= 500
          ? Number((sourceVal / 1000).toFixed(1))
          : sourceVal > 0 && sourceVal <= 200
          ? sourceVal
          : Number(computeFluenceJcm2(energyMj, effectiveSpotMm).toFixed(1));
      powerW = computePowerWFromFluence(fluenceJcm2, effectiveSpotMm, frequencyHz, false);
    }
  } else if (metric === 'J/cm2') {
    // Fotona collimated/patterned Er:YAG (R15/R16/PS03/PS04): >=500 represents milli-J/cm² (e.g. 4000 -> 4.0 J/cm²)
    if (rawEnergyVal >= 500) {
      fluenceJcm2 = Number((rawEnergyVal / 1000).toFixed(1));
    } else if (rawEnergyVal > 50) {
      fluenceJcm2 = Number(Math.max(0.5, computeFluenceJcm2(rawEnergyVal, effectiveSpotMm)).toFixed(1));
    } else {
      fluenceJcm2 = Number(Math.max(0.5, rawEnergyVal).toFixed(1));
    }
    energyMj = Number((fluenceJcm2 * areaCm2 * 1000).toFixed(1));
    powerW = computePowerWFromFluence(fluenceJcm2, effectiveSpotMm, frequencyHz, dualPulse);
  } else if (hasEnergyToken) {
    energyMj = Math.max(5, rawEnergyVal);
    powerW = computePowerW(energyMj, frequencyHz, dualPulse);
  } else if (rawPowerVal !== undefined) {
    powerW = rawPowerVal >= 25 ? Number((rawPowerVal / 1000).toFixed(3)) : rawPowerVal;
    const pulses = Math.max(1, frequencyHz) * (dualPulse ? 2 : 1);
    energyMj = Math.max(5, Math.round((powerW * 1000) / pulses));
  } else {
    energyMj = 100;
    powerW = computePowerW(energyMj, frequencyHz, dualPulse);
  }

  const subpulseStr = !isMissingToken(rec.defaultSubpulseUID)
    ? String(rec.defaultSubpulseUID).trim()
    : undefined;

  const base: LaserSettings = {
    wavelength: rawWavelength,
    pulseMode,
    energyMj,
    powerW,
    fluenceJcm2,
    irradianceWcm2,
    centerDialMetric: metric,
    dualPulse: dualPulse || undefined,
    frequencyHz: isRSweeps ? Math.min(20, frequencyHz) : frequencyHz,
    maxFrequencyHz: isRSweeps ? 20 : rawWavelength === 'Er:YAG' ? 50 : 100,
    maxEnergyMj: isRSweeps ? 30 : undefined,
    maxPowerMw: isRSweeps ? 900 : undefined,
    midPowerMw: isRSweeps ? 600 : undefined,
    timerSec,
    timerEnabled,
    airLevel,
    waterLevel,
    airEnabled,
    waterEnabled,
    sprayEnabled: airEnabled || waterEnabled,
    aimingBeam: 4,
    handpieceId: isRSweeps ? 'H14-N' : hp?.id ?? handpieceId,
    spotDiameterMm,
    tipDiameterUm: isRSweeps
      ? rSweepsConfig?.fiber === 'Flat 300'
        ? 300
        : 400
      : hp?.type === 'Fiber-tip'
      ? Math.round(hp.spotDiameterMm * 1000)
      : undefined,
    rSweepsConfig,
    subpulseLabel: isRSweeps ? undefined : subpulseStr,
  };

  const targetHp = isRSweeps
    ? handpieces.find((h) => h.id === 'H14-N') ?? hp
    : hp;

  return {
    settings: syncSettingsPowerAndEnergy(base, targetHp),
    rawWavelength,
  };
}

function getSourceFilePriority(sourceFile: string): number {
  const upper = sourceFile.trim().toUpperCase();
  if (!upper) return 10;
  if (upper.startsWith('C0101')) return 1;
  if (upper.startsWith('C0102')) return 2;
  if (upper.startsWith('C0301')) return 3;
  if (upper.startsWith('C0302')) return 4;
  if (upper.startsWith('C0201')) return 5;
  if (upper.startsWith('C0202')) return 6;
  return 8;
}

function groupFotonaRecordsToProtocols(
  records: RawFotonaRecord[],
  profile: LaserModelProfile,
  handpieces: HandpieceSpec[],
  modelLabel: string
): { protocols: LaserProtocol[]; skippedCount: number; warnings: string[] } {
  const warnings: string[] = [];
  let skippedCount = 0;
  let adaptedCount = 0;
  let clampedCount = 0;
  const supportsNd = profile.wavelengths.includes('Nd:YAG');

  interface GroupBucket {
    uid: string;
    dedupKey: string;
    sourcePriority: number;
    name: string;
    category: ProtocolCategory;
    records: Array<{ sortIndex: number; rowOrder: number; rec: RawFotonaRecord }>;
  }

  const groups = new Map<string, GroupBucket>();

  for (let idx = 0; idx < records.length; idx++) {
    const rec = records[idx];
    if (rec.applicable !== undefined && !parseBool(rec.applicable, true)) {
      skippedCount++;
      continue;
    }

    const rawName = String(
      rec.treatment_name ?? rec.treatmentName ?? rec.name ?? ''
    ).trim();
    if (!rawName || rawName === '(missing)' || rawName === '(empty)') {
      skippedCount++;
      continue;
    }

    const rawCatUpper = String(rec.category ?? '').trim().toUpperCase();
    const category = normalizeCategory(rec.category);
    const displayName =
      (rawCatUpper === 'DIODE' || rawCatUpper === 'ERBIUM') &&
      rawName.toLowerCase() === 'procedure 1'
        ? `${rawCatUpper === 'DIODE' ? 'Diode' : 'Erbium'} ${rawName}`
        : rawName;
    const sourceFile = String(rec.source_file ?? '').trim();
    const uidRaw = String(
      rec.treatment_procedureUID ?? rec.procedureUID ?? ''
    ).trim();
    const hasUid = Boolean(uidRaw && uidRaw !== '(missing)' && uidRaw !== '(empty)');
    const dedupKey = `${category}::${displayName.toLowerCase()}`;
    const key = sourceFile
      ? `${sourceFile}::${hasUid ? uidRaw : dedupKey}`
      : hasUid
      ? `${category}::${uidRaw}`
      : dedupKey;

    const sortIndex = parseNum(
      rec.step_ordinal_in_treatment ?? rec.menuSortIndex,
      idx
    );
    let bucket = groups.get(key);
    if (!bucket) {
      bucket = {
        uid: key,
        dedupKey,
        sourcePriority: getSourceFilePriority(sourceFile),
        name: displayName,
        category,
        records: [],
      };
      groups.set(key, bucket);
    }
    bucket.records.push({ sortIndex, rowOrder: idx, rec });
  }

  // When a multi-configuration Fotona CSV contains identical procedures across
  // hardware bundles (e.g. C0101 vs C0201 vs C0301), keep only the primary bundle
  // per category + treatment_name so they don't duplicate or merge into extra steps.
  const bestBucketByName = new Map<string, GroupBucket>();
  for (const bucket of groups.values()) {
    const existing = bestBucketByName.get(bucket.dedupKey);
    if (!existing) {
      bestBucketByName.set(bucket.dedupKey, bucket);
      continue;
    }
    if (bucket.sourcePriority < existing.sourcePriority) {
      skippedCount += existing.records.length;
      bestBucketByName.set(bucket.dedupKey, bucket);
    } else if (
      bucket.sourcePriority === existing.sourcePriority &&
      bucket.records.length > existing.records.length
    ) {
      skippedCount += existing.records.length;
      bestBucketByName.set(bucket.dedupKey, bucket);
    } else {
      skippedCount += bucket.records.length;
    }
  }

  const protocols: LaserProtocol[] = [];
  let seq = 0;

  for (const bucket of bestBucketByName.values()) {
    bucket.records.sort((a, b) =>
      a.sortIndex !== b.sortIndex ? a.sortIndex - b.sortIndex : a.rowOrder - b.rowOrder
    );

    // Filter alternative wavelength variants within each sub-step:
    // If a sub-step (or unnamed treatment) has at least one row with defaultProcedure === true,
    // keep the default row(s) rather than turning alternative wavelengths into sequential steps.
    const subStepMap = new Map<
      string,
      Array<{ sortIndex: number; rowOrder: number; rec: RawFotonaRecord }>
    >();
    for (const item of bucket.records) {
      const subName = !isMissingToken(item.rec.step_or_preset_name)
        ? String(item.rec.step_or_preset_name).trim().toLowerCase()
        : !isMissingToken(item.rec.displayedString)
        ? String(item.rec.displayedString).trim().toLowerCase()
        : '__unnamed__';
      const list = subStepMap.get(subName) ?? [];
      list.push(item);
      subStepMap.set(subName, list);
    }

    const filteredItems: Array<{ sortIndex: number; rowOrder: number; rec: RawFotonaRecord }> = [];
    for (const list of subStepMap.values()) {
      const defaults = list.filter((it) =>
        it.rec.defaultProcedure !== undefined && parseBool(it.rec.defaultProcedure, false)
      );
      let chosen = defaults.length > 0 ? defaults : list;

      // Collapse R-SWEEPS tooth-selector rows (R_SWEEPS_LOWER_3..UPPER_1) into a single
      // preset entry, since tooth selection is handled interactively by the R-SWEEPS modal.
      const rSweepsItems = chosen.filter((it) => {
        const subUid = String(it.rec.defaultSubpulseUID ?? '').toUpperCase();
        const pUid = String(it.rec.defaultPulseUID ?? it.rec.pulseMode ?? '').toUpperCase();
        return subUid.startsWith('R_SWEEPS') || pUid.includes('R_SWEEPS') || pUid.includes('R-SWEEPS');
      });
      if (rSweepsItems.length > 1) {
        const upper1 = rSweepsItems.find((it) =>
          String(it.rec.defaultSubpulseUID ?? '').toUpperCase().includes('UPPER_1')
        );
        chosen = [upper1 ?? rSweepsItems[0]];
      }

      filteredItems.push(...chosen);
    }
    filteredItems.sort((a, b) =>
      a.sortIndex !== b.sortIndex ? a.sortIndex - b.sortIndex : a.rowOrder - b.rowOrder
    );

    const parsedSteps: ProtocolStep[] = [];
    let stepIdx = 0;

    for (const item of filteredItems) {
      const { rec } = item;
      const { settings: rawSettings, rawWavelength } = buildSettingsFromFotonaRecord(
        rec,
        bucket.category,
        handpieces
      );

      if (rawWavelength === 'Nd:YAG' && !supportsNd) {
        if (filteredItems.length > 1) {
          adaptedCount++;
          continue;
        }
        adaptedCount++;
      }

      const clamped = clampSettingsToModel(rawSettings, profile, handpieces);
      if (
        clamped.powerW !== rawSettings.powerW ||
        clamped.frequencyHz !== rawSettings.frequencyHz ||
        clamped.energyMj !== rawSettings.energyMj
      ) {
        clampedCount++;
      }

      stepIdx++;
      const stepLabelRaw = !isMissingToken(rec.step_or_preset_name)
        ? String(rec.step_or_preset_name).trim()
        : !isMissingToken(rec.displayedString)
        ? String(rec.displayedString).trim()
        : !isMissingToken(rec.menuString)
        ? String(rec.menuString).trim()
        : `Step ${stepIdx}`;

      parsedSteps.push({
        stepNumber: stepIdx,
        label: stepLabelRaw,
        settings: clamped,
      });
    }

    if (parsedSteps.length === 0) {
      skippedCount++;
      continue;
    }

    seq++;
    const slug = bucket.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 36);
    const id = `imp-${profile.id}-${slug || 'proc'}-${seq}`;

    const first = parsedSteps[0].settings;
    const hp = handpieces.find((h) => h.id === first.handpieceId);
    const allowedIds = Array.from(new Set(parsedSteps.map((st) => st.settings.handpieceId)));
    const firstRec = filteredItems[0].rec;

    protocols.push({
      id,
      name: bucket.name,
      category: bucket.category,
      indication:
        String(firstRec.indication ?? '').trim() ||
        `${bucket.category} — ${bucket.name}`,
      clinicalNote:
        String(firstRec.clinicalNote ?? '').trim() ||
        `${modelLabel} imported preset: ${first.wavelength} ${
          hp?.shortCode ?? first.handpieceId
        }, ${first.pulseMode}, ${
          first.centerDialMetric === 'J/cm2'
            ? `${(first.fluenceJcm2 ?? 0).toFixed(1)} J/cm²`
            : first.centerDialMetric === 'W/cm2'
            ? `${(first.irradianceWcm2 ?? 0).toFixed(2)} W/cm²`
            : first.centerDialMetric === 'W'
            ? `${first.powerW.toFixed(2)} W`
            : first.centerDialMetric === 'mW'
            ? `${Math.round(first.powerW * 1000)} mW`
            : `${Math.round(first.energyMj)} mJ`
        } @ ${first.frequencyHz} Hz (${formatPowerReadout(first.powerW)}).`,
      settings: first,
      allowedHandpieceIds: allowedIds.length > 0 ? allowedIds : undefined,
      steps: parsedSteps.length > 1 ? parsedSteps : undefined,
      isCustom: bucket.category === 'CUSTOM',
    });
  }

  if (adaptedCount > 0 && !supportsNd) {
    warnings.push(
      `${adaptedCount} Nd:YAG (1064 nm) preset/step entry was omitted or converted to Er:YAG for ${profile.name}.`
    );
  }
  if (clampedCount > 0) {
    warnings.push(
      `${clampedCount} step(s) exceeded ${profile.name} hardware limits (${profile.maxPowerErW} W Er:YAG / ${profile.maxPowerNdW} W 1064 nm) and were safely capped.`
    );
  }

  return { protocols, skippedCount, warnings };
}

function flattenNestedFotonaJson(raw: unknown): RawFotonaRecord[] {
  const flat: RawFotonaRecord[] = [];
  if (!raw || typeof raw !== 'object') return flat;

  const rootObj = raw as Record<string, unknown>;
  const categoryList = Array.isArray(raw)
    ? raw
    : Array.isArray(rootObj.categories)
    ? rootObj.categories
    : Array.isArray(rootObj.procedures)
    ? rootObj.procedures
    : Array.isArray(rootObj.items)
    ? rootObj.items
    : null;

  if (!categoryList) return flat;

  for (const node of categoryList) {
    if (!node || typeof node !== 'object') continue;
    const item = node as Record<string, unknown>;

    // Case A: Nested category node containing treatments/procedures array
    const nestedTreatments =
      (Array.isArray(item.treatments) && item.treatments) ||
      (Array.isArray(item.procedures) && item.procedures) ||
      (Array.isArray(item.presets) && item.presets) ||
      null;

    if (nestedTreatments && !item.baseWavelengthUID && !item.defaultPulseUID) {
      const catName = item.category ?? item.name ?? item.displayedString;
      for (const tr of nestedTreatments) {
        if (!tr || typeof tr !== 'object') continue;
        const tObj = tr as Record<string, unknown>;
        const nestedSubs =
          (Array.isArray(tObj.subprocedures) && tObj.subprocedures) ||
          (Array.isArray(tObj.steps) && tObj.steps) ||
          null;
        const trName = tObj.treatment_name ?? tObj.name ?? tObj.displayedString;

        if (nestedSubs && nestedSubs.length > 0) {
          nestedSubs.forEach((sub, idx) => {
            if (!sub || typeof sub !== 'object') return;
            flat.push({
              ...(sub as RawFotonaRecord),
              category: (sub as RawFotonaRecord).category ?? catName,
              treatment_name:
                (sub as RawFotonaRecord).treatment_name ?? trName,
              procedureUID:
                (sub as RawFotonaRecord).procedureUID ??
                (tObj.procedureUID as string | undefined) ??
                `nested-${trName}`,
              menuSortIndex: (sub as RawFotonaRecord).menuSortIndex ?? idx,
            });
          });
        } else {
          flat.push({
            ...(tObj as RawFotonaRecord),
            category: (tObj as RawFotonaRecord).category ?? catName,
            treatment_name: trName,
          });
        }
      }
      continue;
    }

    // Case B: Nested treatment object with subprocedures/steps inside a flat array
    const directSubs =
      (Array.isArray(item.subprocedures) && item.subprocedures) || null;
    if (directSubs && directSubs.length > 0) {
      directSubs.forEach((sub, idx) => {
        if (!sub || typeof sub !== 'object') return;
        flat.push({
          ...(sub as RawFotonaRecord),
          category: (sub as RawFotonaRecord).category ?? item.category,
          treatment_name:
            (sub as RawFotonaRecord).treatment_name ??
            item.treatment_name ??
            item.name,
          procedureUID:
            (sub as RawFotonaRecord).procedureUID ??
            item.procedureUID ??
            `nested-${idx}`,
          menuSortIndex: (sub as RawFotonaRecord).menuSortIndex ?? idx,
        });
      });
      continue;
    }

    // Case C: Already flat Fotona record
    flat.push(item as RawFotonaRecord);
  }

  return flat;
}

function isStudioProtocolLike(obj: unknown): obj is LaserProtocol {
  if (!obj || typeof obj !== 'object') return false;
  const r = obj as Record<string, unknown>;
  return (
    typeof r.name === 'string' &&
    typeof r.category === 'string' &&
    Boolean(r.settings) &&
    typeof (r.settings as Record<string, unknown>).wavelength === 'string' &&
    typeof (r.settings as Record<string, unknown>).pulseMode === 'string'
  );
}

function clampStudioProtocols(
  rawList: LaserProtocol[],
  profile: LaserModelProfile,
  handpieces: HandpieceSpec[]
): { protocols: LaserProtocol[]; skippedCount: number; warnings: string[] } {
  const warnings: string[] = [];
  const supportsNd = profile.wavelengths.includes('Nd:YAG');
  let skippedCount = 0;
  let clampedCount = 0;
  let adaptedCount = 0;
  const result: LaserProtocol[] = [];

  for (const proto of rawList) {
    if (!isStudioProtocolLike(proto)) {
      skippedCount++;
      continue;
    }
    const category = normalizeCategory(proto.category);
    if (proto.steps && proto.steps.length > 0) {
      const nextSteps: ProtocolStep[] = [];
      for (const st of proto.steps) {
        if (st.settings.wavelength === 'Nd:YAG' && !supportsNd) {
          adaptedCount++;
          continue;
        }
        const clamped = clampSettingsToModel(st.settings, profile, handpieces);
        if (
          clamped.powerW !== st.settings.powerW ||
          clamped.frequencyHz !== st.settings.frequencyHz ||
          clamped.energyMj !== st.settings.energyMj
        ) {
          clampedCount++;
        }
        nextSteps.push({
          ...st,
          stepNumber: nextSteps.length + 1,
          settings: clamped,
        });
      }
      if (nextSteps.length === 0) {
        skippedCount++;
        continue;
      }
      result.push({
        ...proto,
        category,
        settings: nextSteps[0].settings,
        steps: nextSteps.length > 1 ? nextSteps : undefined,
      });
      continue;
    }

    if (proto.settings.wavelength === 'Nd:YAG' && !supportsNd) {
      adaptedCount++;
    }
    const clamped = clampSettingsToModel(proto.settings, profile, handpieces);
    if (
      clamped.powerW !== proto.settings.powerW ||
      clamped.frequencyHz !== proto.settings.frequencyHz ||
      clamped.energyMj !== proto.settings.energyMj
    ) {
      clampedCount++;
    }
    result.push({
      ...proto,
      category,
      settings: clamped,
    });
  }

  if (adaptedCount > 0 && !supportsNd) {
    warnings.push(
      `${adaptedCount} Nd:YAG (1064 nm) preset/step was omitted or adapted for ${profile.name}.`
    );
  }
  if (clampedCount > 0) {
    warnings.push(
      `${clampedCount} preset(s) were clamped to ${profile.name} hardware specifications.`
    );
  }

  return { protocols: result, skippedCount, warnings };
}

export function parseImportedPresetsFile(
  fileName: string,
  text: string,
  profile: LaserModelProfile,
  handpieces: HandpieceSpec[]
): ParsedPresetImportResult {
  const lower = fileName.toLowerCase();
  const trimmed = text.trim();

  if (!trimmed) {
    throw new Error('The selected file is empty.');
  }

  const looksLikeJson =
    lower.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[');

  if (looksLikeJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      throw new Error(
        `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse JSON.'}`
      );
    }

    const rootObj =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;

    const studioArrayCandidate = Array.isArray(parsed)
      ? parsed
      : rootObj && Array.isArray(rootObj.protocols)
      ? rootObj.protocols
      : null;

    if (
      studioArrayCandidate &&
      studioArrayCandidate.length > 0 &&
      isStudioProtocolLike(studioArrayCandidate[0])
    ) {
      const res = clampStudioProtocols(
        studioArrayCandidate as LaserProtocol[],
        profile,
        handpieces
      );
      return {
        ...res,
        detectedFormat: 'studio-json',
        rawRowCount: studioArrayCandidate.length,
      };
    }

    const flatFotona = flattenNestedFotonaJson(parsed);
    if (flatFotona.length === 0) {
      throw new Error(
        'No recognizable Fotona procedure records found in JSON file.'
      );
    }
    const res = groupFotonaRecordsToProtocols(
      flatFotona,
      profile,
      handpieces,
      profile.name
    );
    return {
      ...res,
      detectedFormat: 'fotona-json',
      rawRowCount: flatFotona.length,
    };
  }

  // Parse CSV
  const rows = parseRfc4180Csv(trimmed);
  if (rows.length < 2) {
    throw new Error('CSV file must include a header row and at least one preset row.');
  }

  const headers = rows[0].map((h) => h.trim());
  const headerLower = new Set(headers.map((h) => h.toLowerCase()));
  const dataRows = rows.slice(1);

  const isFotonaCsv =
    headerLower.has('treatment_name') ||
    headerLower.has('basewavelengthuid') ||
    headerLower.has('defaultpulseuid') ||
    headerLower.has('procedureuid');

  if (isFotonaCsv) {
    const records: RawFotonaRecord[] = dataRows.map((cols) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] ?? '';
      });
      return obj as unknown as RawFotonaRecord;
    });
    const res = groupFotonaRecordsToProtocols(
      records,
      profile,
      handpieces,
      profile.name
    );
    return {
      ...res,
      detectedFormat: 'fotona-csv',
      rawRowCount: dataRows.length,
    };
  }

  // Studio simplified CSV
  const warnings: string[] = [];
  const supportsNd = profile.wavelengths.includes('Nd:YAG');
  let skippedCount = 0;
  let clampedCount = 0;
  let adaptedCount = 0;

  interface StudioCsvBucket {
    category: ProtocolCategory;
    name: string;
    rows: Array<{ stepNumber: number; label: string; colMap: Record<string, string> }>;
  }

  const buckets = new Map<string, StudioCsvBucket>();

  for (const cols of dataRows) {
    const colMap: Record<string, string> = {};
    headers.forEach((h, i) => {
      colMap[h.toLowerCase()] = (cols[i] ?? '').trim();
    });
    const name = colMap.name || colMap.treatment_name || colMap.procedure || '';
    if (!name) {
      skippedCount++;
      continue;
    }
    const category = normalizeCategory(colMap.category);
    const stepNumber = Math.max(1, Math.round(parseNum(colMap.stepnumber ?? colMap.step, 1)));
    const label = colMap.steplabel || colMap.step_label || `Step ${stepNumber}`;
    const key = `${category}::${name.toLowerCase()}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { category, name, rows: [] };
      buckets.set(key, bucket);
    }
    bucket.rows.push({ stepNumber, label, colMap });
  }

  const protocols: LaserProtocol[] = [];
  let seq = 0;

  for (const bucket of buckets.values()) {
    bucket.rows.sort((a, b) => a.stepNumber - b.stepNumber);
    const steps: ProtocolStep[] = [];

    for (const item of bucket.rows) {
      const m = item.colMap;
      const rawWl = normalizeWavelength(m.wavelength);
      if (rawWl === 'Nd:YAG' && !supportsNd) {
        if (bucket.rows.length > 1) {
          adaptedCount++;
          continue;
        }
        adaptedCount++;
      }

      const pulseMode = normalizePulseMode(m.pulsemode ?? m.pulse_mode, rawWl);
      const hpId = normalizeHandpieceId(
        m.handpiece ?? m.handpieceid,
        rawWl,
        bucket.category,
        pulseMode,
        handpieces
      );
      const hp = handpieces.find((h) => h.id === hpId) ?? handpieces[0];

      const metricRaw = (m.metric ?? m.centerdialmetric ?? '').trim();
      const metric: EnergyDisplayMetric =
        metricRaw === 'W' ||
        metricRaw === 'mW' ||
        metricRaw === 'J/cm2' ||
        metricRaw === 'W/cm2' ||
        metricRaw === 'mJ'
          ? (metricRaw as EnergyDisplayMetric)
          : hp?.defaultMetric ?? (rawWl === 'Nd:YAG' ? 'W' : 'mJ');

      const freq = Math.max(1, parseNum(m.frequencyhz ?? m.frequency, 15));
      const energyMj = Math.max(1, parseNum(m.energymj ?? m.energy, 150));
      const powerW = Math.max(0.1, parseNum(m.powerw ?? m.power, computePowerW(energyMj, freq)));
      const fluenceJcm2 = m.fluencejcm2 ? parseNum(m.fluencejcm2, 2.0) : undefined;
      const irradianceWcm2 = m.irradiancewcm2 ? parseNum(m.irradiancewcm2, 0.3) : undefined;
      const timerSec = Math.max(0, Math.round(parseNum(m.timersec ?? m.timer, 60)));
      const timerEnabled = parseBool(m.timerenabled, false);
      const airLevel = Math.max(0, Math.min(10, Math.round(parseNum(m.airlevel ?? m.air, 2))));
      const waterLevel = Math.max(0, Math.min(10, Math.round(parseNum(m.waterlevel ?? m.water, 2))));
      const spotMm = getEffectiveSpotMm({}, hp);

      let resolved: LaserSettings = {
        wavelength: rawWl,
        pulseMode,
        energyMj,
        powerW:
          metric === 'J/cm2' && fluenceJcm2 !== undefined
            ? computePowerWFromFluence(fluenceJcm2, spotMm, freq, pulseMode === 'SWEEPS' || pulseMode === 'R-SWEEPS')
            : metric === 'W/cm2' && irradianceWcm2 !== undefined
            ? computePowerWFromIrradiance(irradianceWcm2, spotMm)
            : metric === 'W' || metric === 'mW'
            ? powerW
            : computePowerW(energyMj, freq, pulseMode === 'SWEEPS' || pulseMode === 'R-SWEEPS'),
        fluenceJcm2,
        irradianceWcm2,
        centerDialMetric: metric,
        dualPulse: pulseMode === 'SWEEPS' || pulseMode === 'R-SWEEPS' || undefined,
        frequencyHz: freq,
        timerSec,
        timerEnabled,
        airLevel,
        waterLevel,
        airEnabled: airLevel > 0,
        waterEnabled: waterLevel > 0,
        sprayEnabled: airLevel > 0 || waterLevel > 0,
        aimingBeam: 4,
        handpieceId: hp.id,
      };
      resolved = applyHandpieceToSettings(resolved, hp, metric);
      const clamped = clampSettingsToModel(resolved, profile, handpieces);
      if (
        clamped.powerW !== resolved.powerW ||
        clamped.frequencyHz !== resolved.frequencyHz ||
        clamped.energyMj !== resolved.energyMj
      ) {
        clampedCount++;
      }

      steps.push({
        stepNumber: steps.length + 1,
        label: item.label,
        settings: clamped,
      });
    }

    if (steps.length === 0) {
      skippedCount++;
      continue;
    }

    seq++;
    const firstRow = bucket.rows[0].colMap;
    const first = steps[0].settings;
    const hp = handpieces.find((h) => h.id === first.handpieceId);
    const slug = bucket.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 36);

    protocols.push({
      id: `csv-${profile.id}-${slug || 'proc'}-${seq}`,
      name: bucket.name,
      category: bucket.category,
      indication: firstRow.indication || `${bucket.category} — ${bucket.name}`,
      clinicalNote:
        firstRow.clinicalnote ||
        `${profile.name} preset: ${first.wavelength} ${hp?.shortCode ?? first.handpieceId}, ${first.pulseMode}, ${first.frequencyHz} Hz.`,
      settings: first,
      allowedHandpieceIds: Array.from(new Set(steps.map((s) => s.settings.handpieceId))),
      steps: steps.length > 1 ? steps : undefined,
      isCustom: bucket.category === 'CUSTOM',
    });
  }

  if (adaptedCount > 0 && !supportsNd) {
    warnings.push(
      `${adaptedCount} Nd:YAG (1064 nm) row(s) were omitted or adapted for ${profile.name}.`
    );
  }
  if (clampedCount > 0) {
    warnings.push(
      `${clampedCount} row(s) were capped to ${profile.name} hardware limits.`
    );
  }

  return {
    protocols,
    detectedFormat: 'studio-csv',
    rawRowCount: dataRows.length,
    skippedCount,
    warnings,
  };
}

function csvEscape(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

const STUDIO_CSV_HEADERS = [
  'category',
  'name',
  'stepNumber',
  'stepLabel',
  'wavelength',
  'handpiece',
  'pulseMode',
  'metric',
  'energyMj',
  'powerW',
  'fluenceJcm2',
  'irradianceWcm2',
  'frequencyHz',
  'timerSec',
  'timerEnabled',
  'airLevel',
  'waterLevel',
  'indication',
  'clinicalNote',
];

export function exportProtocolsToCsv(
  _profile: LaserModelProfile,
  protocols: LaserProtocol[]
): string {
  const lines: string[] = [STUDIO_CSV_HEADERS.join(',')];

  for (const proto of protocols) {
    const stepList =
      proto.steps && proto.steps.length > 0
        ? proto.steps
        : [{ stepNumber: 1, label: 'Main', settings: proto.settings }];

    for (const st of stepList) {
      const s = st.settings;
      const row = [
        proto.category,
        proto.name,
        st.stepNumber,
        st.label,
        s.wavelength,
        s.handpieceId,
        s.pulseMode,
        s.centerDialMetric ?? 'mJ',
        s.energyMj,
        s.powerW,
        s.fluenceJcm2 ?? '',
        s.irradianceWcm2 ?? '',
        s.frequencyHz,
        s.timerSec,
        s.timerEnabled !== false ? 'true' : 'false',
        s.airLevel,
        s.waterLevel,
        proto.indication,
        proto.clinicalNote,
      ].map(csvEscape);
      lines.push(row.join(','));
    }
  }

  return lines.join('\r\n');
}

export function exportProtocolsToJson(
  profile: LaserModelProfile,
  protocols: LaserProtocol[]
): string {
  return JSON.stringify(
    {
      modelId: profile.id,
      modelName: profile.name,
      exportedAt: new Date().toISOString(),
      protocols,
    },
    null,
    2
  );
}

export function generateBlankTemplateCsv(profile: LaserModelProfile): string {
  const lines: string[] = [STUDIO_CSV_HEADERS.join(',')];
  lines.push(
    [
      'CONSERVATIVE',
      'Sample Enamel Conditioning',
      1,
      'Main',
      'Er:YAG',
      'H02',
      'QSP',
      'mJ',
      profile.id === 'skypulse' ? 180 : 300,
      profile.id === 'skypulse' ? 2.7 : 4.5,
      '',
      '',
      15,
      60,
      'false',
      4,
      4,
      `${profile.name} enamel conditioning`,
      `Sample ${profile.name} spreadsheet row`,
    ]
      .map(csvEscape)
      .join(',')
  );

  if (profile.wavelengths.includes('Nd:YAG')) {
    lines.push(
      [
        'PERIODONTICS',
        'Sample Laser Bacterial Reduction',
        1,
        'Main',
        'Nd:YAG',
        'R21',
        'MSP',
        'W',
        100,
        2.0,
        '',
        '',
        20,
        60,
        'false',
        0,
        0,
        `${profile.name} Nd:YAG sulcular decontamination`,
        'Sample dual-wavelength spreadsheet row',
      ]
        .map(csvEscape)
        .join(',')
    );
  }
  return lines.join('\r\n');
}

export function generateBlankTemplateJson(profile: LaserModelProfile): string {
  const sampleRecords: RawFotonaRecord[] = [
    {
      category: 'CONSERVATIVE',
      treatment_name: 'Sample Enamel Conditioning',
      preset_type: 'Single-step Preset',
      baseWavelengthUID: '2940',
      defaultEnergy: profile.id === 'skypulse' ? 180 : 300,
      defaultRepetition: 15,
      defaultPulseUID: 'QSP_ENDO',
      defaultHandpieceUID: 'HC02-N',
      defaultAirLevel: 4,
      defaultWaterLevel: 4,
      airEnabled: true,
      waterEnabled: true,
      timerEnabled: false,
      defaultTimerValue: 60,
    },
  ];
  if (profile.wavelengths.includes('Nd:YAG')) {
    sampleRecords.push({
      category: 'PERIODONTICS',
      treatment_name: 'Sample Periodontal Disinfection',
      preset_type: 'Single-step Preset',
      baseWavelengthUID: '1064',
      defaultEnergy: 2000,
      defaultRepetition: 20,
      defaultPulseUID: 'MSP_Nd',
      defaultHandpieceUID: 'R21-C3/300_',
      defaultAirLevel: 0,
      defaultWaterLevel: 0,
      airEnabled: false,
      waterEnabled: false,
      timerEnabled: false,
      defaultTimerValue: 60,
    });
  }
  return JSON.stringify(sampleRecords, null, 2);
}
