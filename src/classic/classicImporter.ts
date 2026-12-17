import {
  computeFluenceJcm2,
  computePowerW,
  computePowerWFromFluence,
  computeSpotAreaCm2,
  syncSettingsPowerAndEnergy,
} from '../data/protocols';
import { clampSettingsToModel } from '../data/modelClamping';
import {
  EnergyDisplayMetric,
  HandpieceSpec,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
  ProtocolCategory,
  PulseMode,
  RSweepsConfig,
  Wavelength,
} from '../types/laser';
import { getClassicTegiBalanceIndex } from './classicRanges';

export interface ClassicImportValidationReport {
  protocols: LaserProtocol[];
  detectedFormat: 'fotona-txt' | 'classic-csv' | 'classic-json';
  rawRowCount: number;
  importedCount: number;
  skippedCount: number;
  warnings: string[];
  reasons: string[];
  topCategoriesFound: string[];
  subCategoriesFound: string[];
}

export interface UploadedTxtPresetSource {
  id: string;
  label: string;
  description: string;
  url: string;
  fileName: string;
}

export const UPLOADED_CLASSIC_TXT_PRESETS: UploadedTxtPresetSource[] = [
  {
    id: 'lwfullR',
    label: 'Expanded Sub-Grouped Full Catalog (lwfullR · Default)',
    description: '242 procedures across 11 specialties with nested sub-groups & R-SWEEPS teeth',
    url: '/assets/aistudio/lwfullR_9c1d74e4.txt',
    fileName: 'lwfullR.txt',
  },
  {
    id: 'lwmemcfg03',
    label: 'Full 9-Tile Classic + R-SWEEPS (lwmemcfg03)',
    description: '205 procedures across all 9 Classic groups including Upper & Lower R-SWEEPS teeth',
    url: '/assets/aistudio/lwmemcfg03_44fd7893.txt',
    fileName: 'lwmemcfg03.txt',
  },
  {
    id: 'lwmemcfg01',
    label: '4-Tile Legacy Layout (lwmemcfg01)',
    description: '44 procedures for classic 2×2 firmware (Hard Tissue, Soft Tissue, Oral Surgery, Aesthetic)',
    url: '/assets/aistudio/lwmemcfg01_8b1f03ae.txt',
    fileName: 'lwmemcfg01.txt',
  },
  {
    id: 'lwfull',
    label: 'Classic Standard Catalog (lwfull)',
    description: '113 procedures with nested clinical sub-groups',
    url: '/assets/aistudio/lwfull_abcc60b4.txt',
    fileName: 'lwfull.txt',
  },
  {
    id: 'lwrswp',
    label: 'R-SWEEPS Tooth Matrix Only (lwrswp)',
    description: '132 Upper & Lower R-SWEEPS canal diameter configurations',
    url: '/assets/aistudio/lwrswp_f03989b3.txt',
    fileName: 'lwrswp.txt',
  },
];

export type ClassicTargetField =
  | 'ignore'
  | 'category'
  | 'subCategory'
  | 'procedureIndex'
  | 'procedureName'
  | 'laser'
  | 'handpiece'
  | 'pulseMode'
  | 'energy_mJ'
  | 'frequency_Hz'
  | 'power_W'
  | 'water'
  | 'air'
  | 'time_s'
  | 'spotSize'
  | 'effect'
  | 'fluence'
  | 'notes';

export const CLASSIC_FIELD_LABELS: Record<ClassicTargetField, string> = {
  ignore: '— Ignore Column —',
  category: 'Category (required or default)',
  subCategory: 'Sub-Category / Tooth Group',
  procedureIndex: 'Procedure Index',
  procedureName: 'Procedure Name *',
  laser: 'Laser (Er:YAG | Nd:YAG)',
  handpiece: 'Handpiece / Fiber',
  pulseMode: 'Pulse Mode (SSP..VLP / QSP / MAX)',
  energy_mJ: 'Energy (mJ)',
  frequency_Hz: 'Frequency (Hz)',
  power_W: 'Power (W)',
  water: 'Water Spray (0–20)',
  air: 'Air Spray (0–20)',
  time_s: 'Duration (sec)',
  spotSize: 'Spot Size (mm)',
  effect: 'TeGI Thermal/Ablative Effect',
  fluence: 'Fluence (J/cm²)',
  notes: 'Clinical Notes',
};

export function isFotonaClassicTxt(text: string): boolean {
  const head = text.slice(0, 1200);
  return (
    /^\s*Name\s+Hndpc\s+Mode\s+E\/P\/V/m.test(head) ||
    (/^\|?\d+\|\s*\|[^|]+\|/m.test(head) && text.includes('#app'))
  );
}

function mapClassicGroupToStudioCategory(label: string): ProtocolCategory {
  const upper = label.trim().toUpperCase();
  if (upper.includes('HARD TISSUE') || upper.includes('RESTOR') || upper.includes('CONSERV')) {
    return 'CONSERVATIVE';
  }
  if (upper.includes('PERIO') || upper.includes('SOFT TISSUE')) {
    return 'PERIODONTICS';
  }
  if (upper.includes('ORAL SURG') || upper.includes('SURG')) {
    return 'ORAL SURGERY';
  }
  if (upper.includes('IMPLANT')) {
    return 'IMPLANTOLOGY';
  }
  if (upper.includes('ENDO') || upper.includes('R-SWEEPS') || upper.includes('SWEEPS')) {
    return 'ENDODONTICS';
  }
  if (upper.includes('NIGHTLASE')) {
    return 'NIGHTLASE';
  }
  if (upper.includes('PBM') || upper.includes('PAIN') || upper.includes('COMFORT')) {
    return 'COMFORTLASE';
  }
  if (upper.includes('AESTH')) {
    return 'FACIAL AESTHETICS';
  }
  if (upper.includes('EXPERT')) {
    return 'EXPERT';
  }
  if (upper.includes('FAVOURITE') || upper.includes('FAVORITE')) {
    return 'CUSTOM';
  }
  return 'CONSERVATIVE';
}

function resolveClassicHandpieceId(
  rawCode: string,
  wavelength: Wavelength,
  handpieces: HandpieceSpec[]
): { handpieceId: string; displayCode: string } {
  const clean = rawCode.trim();
  const upper = clean.toUpperCase();

  const aliasMap: Record<string, string> = {
    R15: 'R15-N',
    R16: 'R16-N',
    'R16-LA': 'R16-LA',
    R17: 'R17-N',
    'R09-3': 'R09-3',
    PS04: 'PS04',
    'PS04-LA': 'PS04-LA',
    R30A: 'R30A',
    R30: 'R30',
    H02: 'H02',
    H14: 'H14',
    'H14-N': 'H14-N',
    R02: 'R02',
    R14: 'R14',
    '300': '300',
    '200': '200',
    'MARC-S': 'MarC-S',
    'MARC-S LA': 'MarC-S LA',
    'MARC-M': 'MarC-M',
    'MARC-L': 'MarC-L',
    MARCCO: 'MarcCo-S',
    GEN: 'GEN',
    'GEN-LA': 'GEN-LA',
  };

  const targetId = aliasMap[upper] ?? clean;
  const exact = handpieces.find(
    (hp) => hp.id.toUpperCase() === targetId.toUpperCase() || hp.shortCode.toUpperCase() === upper
  );
  if (exact) {
    return { handpieceId: exact.id, displayCode: clean || exact.shortCode };
  }

  const fallback =
    handpieces.find((hp) => hp.wavelength === wavelength) ?? handpieces[0];
  return {
    handpieceId: fallback?.id ?? (wavelength === 'Nd:YAG' ? '300' : 'H02'),
    displayCode: clean || fallback?.shortCode || (wavelength === 'Nd:YAG' ? '300' : 'H02'),
  };
}

function normalizeClassicPulseMode(
  rawMode: string,
  wavelength: Wavelength,
  procName: string
): { pulseMode: PulseMode; isMax: boolean } {
  const u = rawMode.trim().toUpperCase();
  const nameU = procName.trim().toUpperCase();
  const isMax = u.includes('MAX');

  if (u === '15MS' || u === '15') return { pulseMode: '15ms', isMax };
  if (u === '25MS' || u === '25') return { pulseMode: '25ms', isMax };
  if (u.includes('R-SWEEPS') || u.includes('R_SWEEPS')) {
    return { pulseMode: 'R-SWEEPS', isMax };
  }
  if (u.includes('SWEEPS')) {
    const isRSweeps = nameU.includes('FLAT') || nameU.includes('RADIAL');
    return { pulseMode: isRSweeps ? 'R-SWEEPS' : 'SWEEPS', isMax };
  }
  if (u.includes('SMOOTH')) return { pulseMode: 'SMOOTH', isMax };
  if (u.includes('QSP')) return { pulseMode: 'QSP', isMax };
  if (u.includes('USP')) return { pulseMode: 'USP', isMax };
  if (u.includes('SSP')) return { pulseMode: 'SSP', isMax };
  if (u.includes('MSP')) return { pulseMode: 'MSP', isMax };
  if (u === 'SP' || u.includes('SP_')) return { pulseMode: 'SP', isMax };
  if (u === 'LP' || u.includes('LP_')) return { pulseMode: 'LP', isMax };
  if (u.includes('VLP')) return { pulseMode: 'VLP', isMax };
  if (u.includes('FRAC3')) return { pulseMode: 'FRAC3', isMax };
  if (u.includes('PIANO')) return { pulseMode: 'PIANO', isMax };
  if (isMax) return { pulseMode: 'MSP', isMax: true };

  return { pulseMode: wavelength === 'Nd:YAG' ? 'MSP' : 'SSP', isMax };
}

function inferRSweepsFromSubCategory(
  topLabel: string,
  subLabel: string,
  procName: string
): RSweepsConfig | undefined {
  const topU = topLabel.toUpperCase();
  if (!topU.includes('R-SWEEPS')) return undefined;
  const arch: 'Up' | 'Lo' = topU.includes('LOWER') ? 'Lo' : 'Up';
  const subU = subLabel.toUpperCase();
  let tooth = 1;
  if (subU.includes('FIRST INCISOR')) tooth = 1;
  else if (subU.includes('SECOND INCISOR') || subU.includes('INCISOR')) tooth = arch === 'Up' ? 2 : 1;
  else if (subU.includes('CANINE')) tooth = 3;
  else if (subU.includes('FIRST PREMOLAR')) tooth = 4;
  else if (subU.includes('SECOND PREMOLAR')) tooth = 5;
  else if (subU.includes('MOLAR')) tooth = 6;

  const size: RSweepsConfig['size'] =
    subU.includes('1,3') || subU.includes('1,4') || subU.includes('1,5')
      ? 'Small'
      : subU.includes('2,3') ||
        subU.includes('2,5') ||
        subU.includes('2,8') ||
        subU.includes('3,') ||
        subU.includes('4,') ||
        subU.includes('5,') ||
        subU.includes('6,')
      ? 'Large'
      : 'Medium';

  const nameU = procName.toUpperCase();
  const fiber: RSweepsConfig['fiber'] = nameU.includes('RADIAL')
    ? 'Radial 400'
    : nameU.includes('300')
    ? 'Flat 300'
    : 'Flat 400';
  const depth: RSweepsConfig['depth'] = nameU.includes('6 MM')
    ? 'Deep'
    : nameU.includes('4 MM')
    ? 'Medium'
    : 'Shallow';

  return { arch, tooth, side: 'L', size, fiber, depth };
}

export function parseFotonaClassicTxt(
  text: string,
  profile: LaserModelProfile,
  handpieces: HandpieceSpec[]
): ClassicImportValidationReport {
  const lines = text.split(/\r?\n/);
  const warnings: string[] = [];
  const reasons: string[] = [];

  const appLabels = new Map<number, { label: string; iconId: number }>();
  const rawProcRows: Array<{ index: number; fields: string[] }> = [];

  let section: 'procs' | 'app' | 'grp' = 'procs';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line === '#app') {
      section = 'app';
      continue;
    }
    if (line === '#grp') {
      section = 'grp';
      continue;
    }
    if (line.startsWith('_nFo_=') || line.startsWith('_cRc_=')) {
      continue;
    }
    if (section === 'procs' && /^Name\s+Hndpc/i.test(line)) {
      continue;
    }

    if (section === 'app' && line.startsWith('|')) {
      const tokens = line
        .split('|')
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
      if (tokens.length >= 3) {
        const appId = Number(tokens[0]);
        const iconId = Number(tokens[1]) || 0;
        const label = tokens.slice(2).join(' ').trim();
        if (Number.isFinite(appId) && label) {
          appLabels.set(appId, { label, iconId });
        }
      }
      continue;
    }

    if (section === 'procs' && line.startsWith('|')) {
      const tokens = line
        .split('|')
        .map((t) => t.trim())
        .filter((t, idx, arr) => !(t === '' && (idx === 0 || idx === arr.length - 1)));
      // Expect tokens:
      // 0: idx, 1: Name, 2: hpNum, 3: hpCode, 4: modeNum, 5: Mode, 6: E/P/V, 7: W/spot, 8: Freq, 9: ATFl, 10: Pilot, 11: Comfort, 12: shape, 13: dimA, 14: dimB
      const cleaned = tokens.filter((t) => t.length > 0);
      if (cleaned.length >= 10) {
        const idxVal = Number(cleaned[0]);
        if (Number.isFinite(idxVal)) {
          rawProcRows.push({ index: idxVal, fields: cleaned });
        } else {
          reasons.push(`Skipped malformed row: "${line.slice(0, 60)}"`);
        }
      } else {
        reasons.push(`Skipped incomplete row (${cleaned.length} tokens): "${line.slice(0, 50)}"`);
      }
    }
  }

  const protocols: LaserProtocol[] = [];
  const topCatSet = new Set<string>();
  const subCatSet = new Set<string>();
  let skippedCount = 0;

  rawProcRows.forEach((row, orderIdx) => {
    const f = row.fields;
    const idx = row.index;
    const name = f[1]?.trim() ?? '';
    const hpCodeRaw = f[3]?.trim() ?? 'H02';
    const modeNum = Number(f[4]) || 0;
    const modeRaw = f[5]?.trim() ?? 'SSP';
    const epv = Number(f[6]);
    const wSpot = Number(f[7]);
    const freq = Number(f[8]) || 10;
    const atfl = Number(f[9]) || 0;
    const pilot = Number(f[10]) || 7;
    const comfort = Number(f[11]) || 0;
    const dimA = f[12] !== undefined ? Number(f[12]) : 0;

    if (!name) {
      skippedCount++;
      reasons.push(`Row #${idx}: empty procedure name.`);
      return;
    }

    const topAppId = Math.floor(idx / 450);
    const subAppId = Math.floor(idx / 25) + 18;
    const topMeta = appLabels.get(topAppId);
    const subMeta = appLabels.get(subAppId);
    const topLabel = topMeta?.label ?? `Group ${topAppId + 1}`;
    const subLabel = subMeta?.label;

    topCatSet.add(topLabel);
    if (subLabel) subCatSet.add(subLabel);

    const nameUpper = name.toUpperCase();
    const hpUpper = hpCodeRaw.toUpperCase();
    const modeUpper = modeRaw.toUpperCase();

    const isNd =
      nameUpper.startsWith('ND:YAG') ||
      hpUpper === '300' ||
      hpUpper === '200' ||
      hpUpper.startsWith('MARC') ||
      hpUpper.startsWith('GEN') ||
      hpUpper.startsWith('R30') ||
      hpUpper === 'R21' ||
      hpUpper === 'R24' ||
      modeUpper === '15MS' ||
      modeUpper === '25MS';

    const wavelength: Wavelength = isNd ? 'Nd:YAG' : 'Er:YAG';
    const { pulseMode, isMax } = normalizeClassicPulseMode(modeRaw, wavelength, name);
    const { handpieceId } = resolveClassicHandpieceId(hpCodeRaw, wavelength, handpieces);
    const hpSpec = handpieces.find((h) => h.id === handpieceId);
    const studioCategory = mapClassicGroupToStudioCategory(topLabel);

    const dualPulse = pulseMode === 'SWEEPS' || pulseMode === 'R-SWEEPS';
    let energyMj = 100;
    let powerW = 1.5;
    let frequencyHz = Math.max(1, freq);
    let waterLevel = 0;
    let airLevel = 0;
    let timerSec = 60;
    let timerEnabled = false;
    let fluenceJcm2: number | undefined;
    let spotDiameterMm: number | undefined;
    let metric: EnergyDisplayMetric = wavelength === 'Nd:YAG' ? 'W' : 'mJ';

    if (epv === -1) {
      // Aesthetic / Collimated fluence mode (R15, R16, R16-LA, PS04, PS04-LA, R30A)
      spotDiameterMm = Number.isFinite(wSpot) && wSpot > 0 ? wSpot : hpSpec?.spotDiameterMm ?? 7;
      fluenceJcm2 = Number.isFinite(atfl) && atfl > 0 ? Number(atfl.toFixed(1)) : 2.0;
      const area = computeSpotAreaCm2(spotDiameterMm);
      energyMj = Number((fluenceJcm2 * area * 1000).toFixed(1));
      powerW = computePowerWFromFluence(fluenceJcm2, spotDiameterMm, frequencyHz, dualPulse);
      metric = 'J/cm2';
      waterLevel = 0;
      airLevel = 0;
    } else if (wSpot === -1) {
      if (wavelength === 'Er:YAG' && (hpUpper === 'R17' || hpUpper === 'R09-3' || nameUpper.includes('TOUCHWHITE'))) {
        // TouchWhite uses mJ energy (e.g. 40 mJ) and negative signed timer (-20 = 20s disabled by default)
        energyMj = Number.isFinite(epv) && epv > 0 ? epv : 40;
        powerW = computePowerW(energyMj, frequencyHz, dualPulse);
        timerSec = Math.max(0, Math.round(Math.abs(atfl)));
        timerEnabled = atfl > 0;
        metric = 'mJ';
      } else {
        // Nd:YAG dental fiber (300/200) or PBM (MarC/GEN) -> E/P/V is Watts, ATFl is signed duration seconds
        powerW = Number.isFinite(epv) && epv > 0 ? Number(epv.toFixed(2)) : 1.0;
        energyMj = Number(((powerW * 1000) / Math.max(0.5, frequencyHz)).toFixed(1));
        timerSec = Math.max(0, Math.round(Math.abs(atfl) || 60));
        timerEnabled = atfl > 0;
        metric = 'W';
      }
      waterLevel = 0;
      airLevel = 0;
    } else {
      // Standard Dental Er:YAG (H02, H14, R02, R14)
      energyMj = Number.isFinite(epv) && epv > 0 ? epv : 100;
      waterLevel = Math.max(0, Math.min(20, Math.round(Number.isFinite(wSpot) && wSpot >= 0 ? wSpot : 0)));
      airLevel = Math.max(0, Math.min(20, Math.round(Number.isFinite(atfl) && atfl >= 0 ? atfl : 0)));
      powerW = computePowerW(energyMj, frequencyHz, dualPulse);
      metric = 'mJ';
    }

    const rSweepsConfig = inferRSweepsFromSubCategory(topLabel, subLabel ?? '', name);

    const rawSettings: LaserSettings = {
      wavelength,
      pulseMode,
      energyMj,
      powerW,
      fluenceJcm2,
      centerDialMetric: metric,
      dualPulse: dualPulse || undefined,
      frequencyHz,
      maxFrequencyHz: wavelength === 'Er:YAG' ? profile.maxFrequencyErHz : profile.maxFrequencyNdHz,
      timerSec,
      timerEnabled,
      waterLevel,
      airLevel,
      maxSprayLevel: 20,
      waterEnabled: waterLevel > 0,
      airEnabled: airLevel > 0,
      sprayEnabled: waterLevel > 0 || airLevel > 0,
      aimingBeam: Math.max(0, Math.min(5, Math.round((pilot / 7) * 5))),
      handpieceId,
      spotDiameterMm,
      rSweepsConfig,
      classicTopCategory: topLabel,
      classicSubCategory: subLabel,
      classicCategoryIconId: topMeta?.iconId,
      classicEffectIndex: getClassicTegiBalanceIndex(pulseMode),
      classicMaxPulseTag: isMax,
      classicDelayRaw: dimA > 0 ? dimA : undefined,
      subpulseLabel:
        modeNum === 11 && dimA === 256
          ? 'USP'
          : modeNum === 11 && dimA === 512
          ? 'Auto-SWEEPS'
          : subLabel,
    };

    const synced = clampSettingsToModel(
      syncSettingsPowerAndEnergy(rawSettings, hpSpec),
      profile,
      handpieces
    );

    const cleanSub = subLabel ? ` (${subLabel.replace(/\s+/g, ' ').trim()})` : '';
    const metricDisplay =
      metric === 'J/cm2'
        ? `${(synced.fluenceJcm2 ?? fluenceJcm2 ?? 0).toFixed(1)} J/cm²`
        : metric === 'W'
        ? `${synced.powerW.toFixed(2)} W`
        : `${Math.round(synced.energyMj)} mJ`;

    protocols.push({
      id: `txt-${profile.id}-${idx}-${orderIdx + 1}`,
      name,
      category: studioCategory,
      indication: `${topLabel}${cleanSub}`,
      clinicalNote: `Classic .txt #${idx} · ${hpCodeRaw} · ${pulseMode} · ${metricDisplay} @ ${synced.frequencyHz} Hz · W${waterLevel}/A${airLevel} · Comfort ${comfort}`,
      settings: synced,
      allowedHandpieceIds: [handpieceId],
      isCustom: topLabel.toUpperCase().includes('FAVOUR'),
      classicTopCategory: topLabel,
      classicTopIconId: topMeta?.iconId,
      classicSubCategory: subLabel,
      classicSubIconId: subMeta?.iconId,
      classicSourceOrder: orderIdx,
      classicProcedureIndex: idx,
    });
  });

  if (topCatSet.size === 0 && protocols.length > 0) {
    warnings.push('No #app category table found in file; used default index groups.');
  }

  return {
    protocols,
    detectedFormat: 'fotona-txt',
    rawRowCount: rawProcRows.length,
    importedCount: protocols.length,
    skippedCount,
    warnings,
    reasons,
    topCategoriesFound: Array.from(topCatSet),
    subCategoriesFound: Array.from(subCatSet),
  };
}

export function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, '');

  // Detect delimiter from first non-empty line (, or ; or tab)
  const firstLine = clean.split(/\r?\n/)[0] ?? '';
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  const tabCount = (firstLine.match(/\t/g) ?? []).length;
  const delim = semiCount > commaCount && semiCount >= tabCount ? ';' : tabCount > commaCount ? '\t' : ',';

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
    } else if (ch === delim) {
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

export function suggestClassicColumnMapping(headers: string[]): Record<number, ClassicTargetField> {
  const mapping: Record<number, ClassicTargetField> = {};
  headers.forEach((rawH, idx) => {
    const h = rawH.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (h === 'category' || h === 'group' || h === 'application' || h === 'applicationgroup') {
      mapping[idx] = 'category';
    } else if (h === 'subcategory' || h === 'toothgroup' || h === 'tooth' || h === 'subgroup') {
      mapping[idx] = 'subCategory';
    } else if (h === 'procedureindex' || h === 'index' || h === 'idx' || h === 'id') {
      mapping[idx] = 'procedureIndex';
    } else if (h === 'procedurename' || h === 'treatmentname' || h === 'name' || h === 'procedure') {
      mapping[idx] = 'procedureName';
    } else if (h === 'laser' || h === 'wavelength' || h === 'basewavelengthuid') {
      mapping[idx] = 'laser';
    } else if (h === 'handpiece' || h === 'hndpc' || h === 'fiber' || h === 'handpieceid') {
      mapping[idx] = 'handpiece';
    } else if (h === 'pulsemode' || h === 'mode' || h === 'pulse') {
      mapping[idx] = 'pulseMode';
    } else if (h === 'energymj' || h === 'energy' || h === 'epv') {
      mapping[idx] = 'energy_mJ';
    } else if (h === 'frequencyhz' || h === 'frequency' || h === 'freq' || h === 'hz') {
      mapping[idx] = 'frequency_Hz';
    } else if (h === 'powerw' || h === 'power' || h === 'watts') {
      mapping[idx] = 'power_W';
    } else if (h === 'water' || h === 'waterlevel' || h === 'wspot') {
      mapping[idx] = 'water';
    } else if (h === 'air' || h === 'airlevel' || h === 'atfl') {
      mapping[idx] = 'air';
    } else if (h === 'times' || h === 'time' || h === 'timer' || h === 'timersec' || h === 'duration') {
      mapping[idx] = 'time_s';
    } else if (h === 'spotsize' || h === 'spot') {
      mapping[idx] = 'spotSize';
    } else if (h === 'effect' || h === 'tegi' || h === 'balance') {
      mapping[idx] = 'effect';
    } else if (h === 'fluence' || h === 'fluencejcm2') {
      mapping[idx] = 'fluence';
    } else if (h === 'notes' || h === 'clinicalnote' || h === 'indication') {
      mapping[idx] = 'notes';
    } else {
      mapping[idx] = 'ignore';
    }
  });
  return mapping;
}

export function hasRequiredClassicColumns(mapping: Record<number, ClassicTargetField>): boolean {
  const vals = new Set(Object.values(mapping));
  return vals.has('procedureName');
}

export function parseMappedClassicCsv(
  rows: string[][],
  mapping: Record<number, ClassicTargetField>,
  profile: LaserModelProfile,
  handpieces: HandpieceSpec[]
): ClassicImportValidationReport {
  const warnings: string[] = [];
  const reasons: string[] = [];
  const protocols: LaserProtocol[] = [];
  const topCats = new Set<string>();
  const subCats = new Set<string>();
  let skippedCount = 0;

  const dataRows = rows.slice(1);
  dataRows.forEach((cols, rowIdx) => {
    const rec: Partial<Record<ClassicTargetField, string>> = {};
    cols.forEach((cell, colIdx) => {
      const target = mapping[colIdx];
      if (target && target !== 'ignore') {
        rec[target] = cell.trim();
      }
    });

    const name = rec.procedureName?.trim() ?? '';
    if (!name) {
      skippedCount++;
      reasons.push(`Row ${rowIdx + 2}: missing procedureName.`);
      return;
    }

    const categoryRaw = rec.category?.trim() || 'HARD TISSUE';
    const subCategoryRaw = rec.subCategory?.trim() || undefined;
    topCats.add(categoryRaw);
    if (subCategoryRaw) subCats.add(subCategoryRaw);

    const laserRaw = (rec.laser ?? '').toUpperCase();
    const hpRaw = (rec.handpiece ?? '').trim();
    const wavelength: Wavelength =
      laserRaw.includes('ND') ||
      laserRaw.includes('1064') ||
      hpRaw === '300' ||
      hpRaw === '200' ||
      name.toUpperCase().startsWith('ND:YAG')
        ? 'Nd:YAG'
        : 'Er:YAG';

    const { pulseMode, isMax } = normalizeClassicPulseMode(rec.pulseMode ?? 'SSP', wavelength, name);
    const { handpieceId } = resolveClassicHandpieceId(hpRaw || (wavelength === 'Nd:YAG' ? '300' : 'H02'), wavelength, handpieces);
    const hpSpec = handpieces.find((h) => h.id === handpieceId);

    const parsedFreq = Math.max(1, Number((rec.frequency_Hz ?? '15').replace(',', '.')) || 15);
    const parsedEnergy = Number((rec.energy_mJ ?? '').replace(',', '.'));
    const parsedPower = Number((rec.power_W ?? '').replace(',', '.'));
    const parsedFluence = Number((rec.fluence ?? '').replace(',', '.'));
    const parsedSpot = Number((rec.spotSize ?? '').replace(',', '.'));
    const waterLevel = Math.max(0, Math.min(20, Math.round(Number((rec.water ?? '0').replace(',', '.')) || 0)));
    const airLevel = Math.max(0, Math.min(20, Math.round(Number((rec.air ?? '0').replace(',', '.')) || 0)));
    const timerSec = Math.max(0, Math.round(Number((rec.time_s ?? '60').replace(',', '.')) || 60));
    const dualPulse = pulseMode === 'SWEEPS' || pulseMode === 'R-SWEEPS';

    let energyMj = Number.isFinite(parsedEnergy) && parsedEnergy > 0 ? parsedEnergy : 100;
    let powerW = Number.isFinite(parsedPower) && parsedPower > 0 ? parsedPower : computePowerW(energyMj, parsedFreq, dualPulse);
    let metric: EnergyDisplayMetric = wavelength === 'Nd:YAG' ? 'W' : 'mJ';
    let fluenceJcm2: number | undefined;
    const spotDiameterMm = Number.isFinite(parsedSpot) && parsedSpot > 0 ? parsedSpot : undefined;

    if (Number.isFinite(parsedFluence) && parsedFluence > 0) {
      fluenceJcm2 = parsedFluence;
      metric = 'J/cm2';
      const spot = spotDiameterMm ?? hpSpec?.spotDiameterMm ?? 7;
      energyMj = Number((fluenceJcm2 * computeSpotAreaCm2(spot) * 1000).toFixed(1));
      powerW = computePowerWFromFluence(fluenceJcm2, spot, parsedFreq, dualPulse);
    } else if (wavelength === 'Nd:YAG' && Number.isFinite(parsedPower) && parsedPower > 0) {
      powerW = parsedPower;
      energyMj = Number(((powerW * 1000) / parsedFreq).toFixed(1));
      metric = 'W';
    } else if (Number.isFinite(parsedEnergy) && parsedEnergy > 0) {
      energyMj = parsedEnergy;
      powerW = computePowerW(energyMj, parsedFreq, dualPulse);
    }

    const effectNum = Number(rec.effect);
    const effectIdx = Number.isFinite(effectNum)
      ? Math.max(0, Math.min(4, Math.round(effectNum)))
      : getClassicTegiBalanceIndex(pulseMode);

    const procIdx = Number(rec.procedureIndex);
    const baseSettings: LaserSettings = {
      wavelength,
      pulseMode,
      energyMj,
      powerW,
      fluenceJcm2,
      centerDialMetric: metric,
      dualPulse: dualPulse || undefined,
      frequencyHz: parsedFreq,
      timerSec,
      timerEnabled: timerSec > 0 && wavelength === 'Nd:YAG',
      waterLevel,
      airLevel,
      maxSprayLevel: 20,
      waterEnabled: waterLevel > 0,
      airEnabled: airLevel > 0,
      sprayEnabled: waterLevel > 0 || airLevel > 0,
      aimingBeam: 4,
      handpieceId,
      spotDiameterMm,
      classicTopCategory: categoryRaw,
      classicSubCategory: subCategoryRaw,
      classicEffectIndex: effectIdx,
      classicMaxPulseTag: isMax,
    };

    const synced = clampSettingsToModel(
      syncSettingsPowerAndEnergy(baseSettings, hpSpec),
      profile,
      handpieces
    );

    protocols.push({
      id: `classic-csv-${profile.id}-${rowIdx + 1}`,
      name,
      category: mapClassicGroupToStudioCategory(categoryRaw),
      indication: subCategoryRaw ? `${categoryRaw} (${subCategoryRaw})` : categoryRaw,
      clinicalNote:
        rec.notes?.trim() ||
        `Imported Classic row · ${hpRaw || handpieceId} · ${pulseMode} · ${synced.frequencyHz} Hz.`,
      settings: synced,
      allowedHandpieceIds: [handpieceId],
      classicTopCategory: categoryRaw,
      classicSubCategory: subCategoryRaw,
      classicSourceOrder: rowIdx,
      classicProcedureIndex: Number.isFinite(procIdx) ? procIdx : rowIdx + 1,
    });
  });

  return {
    protocols,
    detectedFormat: 'classic-csv',
    rawRowCount: dataRows.length,
    importedCount: protocols.length,
    skippedCount,
    warnings,
    reasons,
    topCategoriesFound: Array.from(topCats),
    subCategoriesFound: Array.from(subCats),
  };
}

export function parseClassicJsonRecords(
  text: string,
  profile: LaserModelProfile,
  handpieces: HandpieceSpec[]
): ClassicImportValidationReport {
  const parsed = JSON.parse(text) as unknown;
  const rowsRaw: Array<Record<string, unknown>> = Array.isArray(parsed)
    ? (parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object')))
    : parsed && typeof parsed === 'object'
    ? (
        ((parsed as Record<string, unknown>).procedures as Array<Record<string, unknown>>) ??
        ((parsed as Record<string, unknown>).protocols as Array<Record<string, unknown>>) ??
        ((parsed as Record<string, unknown>).items as Array<Record<string, unknown>>) ??
        []
      )
    : [];

  if (!Array.isArray(rowsRaw) || rowsRaw.length === 0) {
    throw new Error('No Classic JSON procedure rows found.');
  }

  const keys = Array.from(new Set(rowsRaw.flatMap((r) => Object.keys(r))));
  const matrix: string[][] = [
    keys,
    ...rowsRaw.map((r) => keys.map((k) => String(r[k] ?? ''))),
  ];
  const mapping = suggestClassicColumnMapping(keys);
  const res = parseMappedClassicCsv(matrix, mapping, profile, handpieces);
  return {
    ...res,
    detectedFormat: 'classic-json',
  };
}
