import {
  HandpieceSpec,
  LaserModelId,
  LaserProtocol,
  LaserSettings,
  SpeakerPreset,
} from '../types/laser';
import { getDefaultProtocolsForModel } from '../data/laserModels';

export interface PresetDiffRow {
  key: string;
  label: string;
  factoryValue: string;
  speakerValue: string;
  isChanged: boolean;
}

export interface PresetComparisonSummary {
  matchedBaseline: LaserProtocol | null;
  changedCount: number;
  rows: PresetDiffRow[];
  secondStepRows: PresetDiffRow[];
}

function formatHandpieceLabel(
  handpieceId: string,
  handpieces: HandpieceSpec[]
): string {
  const hp = handpieces.find(
    (h) =>
      h.id === handpieceId ||
      h.shortCode.toUpperCase() === handpieceId.toUpperCase()
  );
  if (!hp) return handpieceId;
  return `${hp.shortCode} (${hp.spotDiameterMm} mm)`;
}

function formatPulseMode(s: LaserSettings): string {
  const maxTag = s.classicMaxPulseTag ? ' + MAX' : '';
  const sweepsTag =
    s.pulseMode === 'SWEEPS' && s.sweepsMode ? ` (${s.sweepsMode})` : '';
  return `${s.pulseMode}${sweepsTag}${maxTag}`;
}

function formatEnergyOrPower(s: LaserSettings): string {
  if (s.centerDialMetric === 'J/cm2' && typeof s.fluenceJcm2 === 'number') {
    return `${s.fluenceJcm2.toFixed(2)} J/cm²`;
  }
  if (s.centerDialMetric === 'W/cm2' && typeof s.irradianceWcm2 === 'number') {
    return `${s.irradianceWcm2.toFixed(2)} W/cm²`;
  }
  if (s.centerDialMetric === 'mW') {
    return `${Math.round(s.powerW * 1000)} mW`;
  }
  if (s.wavelength === 'Nd:YAG' || s.centerDialMetric === 'W') {
    return `${s.powerW.toFixed(2)} W`;
  }
  return `${Math.round(s.energyMj)} mJ (${s.powerW.toFixed(2)} W)`;
}

function formatSpray(level: number, enabled?: boolean): string {
  if (enabled === false) {
    return level > 0 ? `${level} (Disabled)` : 'Off';
  }
  if (level <= 0) return '0 (Off)';
  return String(level);
}

function buildSettingsDiffRows(
  baseline: LaserSettings | null,
  speaker: LaserSettings,
  handpieces: HandpieceSpec[],
  modelId: LaserModelId
): PresetDiffRow[] {
  const rows: PresetDiffRow[] = [];

  const wlBase = baseline ? baseline.wavelength : '—';
  const wlSpk = speaker.wavelength;
  rows.push({
    key: 'wavelength',
    label: 'Wavelength',
    factoryValue: wlBase,
    speakerValue: wlSpk,
    isChanged: Boolean(baseline && baseline.wavelength !== speaker.wavelength),
  });

  const pmBase = baseline ? formatPulseMode(baseline) : '—';
  const pmSpk = formatPulseMode(speaker);
  rows.push({
    key: 'pulseMode',
    label: 'Pulse Mode',
    factoryValue: pmBase,
    speakerValue: pmSpk,
    isChanged: Boolean(
      baseline &&
        (baseline.pulseMode !== speaker.pulseMode ||
          Boolean(baseline.classicMaxPulseTag) !== Boolean(speaker.classicMaxPulseTag) ||
          (baseline.sweepsMode ?? '') !== (speaker.sweepsMode ?? ''))
    ),
  });

  const doseBase = baseline ? formatEnergyOrPower(baseline) : '—';
  const doseSpk = formatEnergyOrPower(speaker);
  rows.push({
    key: 'dose',
    label:
      speaker.wavelength === 'Nd:YAG' || speaker.centerDialMetric === 'W'
        ? 'Power'
        : speaker.centerDialMetric === 'J/cm2'
        ? 'Fluence'
        : 'Energy',
    factoryValue: doseBase,
    speakerValue: doseSpk,
    isChanged: Boolean(
      baseline &&
        (Math.abs((baseline.energyMj ?? 0) - (speaker.energyMj ?? 0)) > 0.5 ||
          Math.abs((baseline.powerW ?? 0) - (speaker.powerW ?? 0)) > 0.02 ||
          Math.abs((baseline.fluenceJcm2 ?? 0) - (speaker.fluenceJcm2 ?? 0)) > 0.05)
    ),
  });

  const freqBase = baseline ? `${baseline.frequencyHz} Hz` : '—';
  const freqSpk = `${speaker.frequencyHz} Hz`;
  rows.push({
    key: 'frequency',
    label: 'Frequency',
    factoryValue: freqBase,
    speakerValue: freqSpk,
    isChanged: Boolean(
      baseline && Math.abs(baseline.frequencyHz - speaker.frequencyHz) > 0.05
    ),
  });

  const hpBase = baseline ? formatHandpieceLabel(baseline.handpieceId, handpieces) : '—';
  const hpSpk = formatHandpieceLabel(speaker.handpieceId, handpieces);
  rows.push({
    key: 'handpiece',
    label: 'Handpiece / Tip',
    factoryValue: hpBase,
    speakerValue: hpSpk,
    isChanged: Boolean(
      baseline &&
        baseline.handpieceId.toUpperCase() !== speaker.handpieceId.toUpperCase()
    ),
  });

  const baseWaterEnabled =
    baseline?.waterEnabled ??
    (baseline ? baseline.sprayEnabled !== false && baseline.waterLevel > 0 : undefined);
  const spkWaterEnabled =
    speaker.waterEnabled ?? (speaker.sprayEnabled !== false && speaker.waterLevel > 0);
  const wBase = baseline ? formatSpray(baseline.waterLevel, baseWaterEnabled) : '—';
  const wSpk = formatSpray(speaker.waterLevel, spkWaterEnabled);
  rows.push({
    key: 'water',
    label: 'Water',
    factoryValue: wBase,
    speakerValue: wSpk,
    isChanged: Boolean(
      baseline &&
        (baseline.waterLevel !== speaker.waterLevel ||
          Boolean(baseWaterEnabled) !== Boolean(spkWaterEnabled))
    ),
  });

  const baseAirEnabled =
    baseline?.airEnabled ??
    (baseline ? baseline.sprayEnabled !== false && baseline.airLevel > 0 : undefined);
  const spkAirEnabled =
    speaker.airEnabled ?? (speaker.sprayEnabled !== false && speaker.airLevel > 0);
  const aBase = baseline ? formatSpray(baseline.airLevel, baseAirEnabled) : '—';
  const aSpk = formatSpray(speaker.airLevel, spkAirEnabled);
  rows.push({
    key: 'air',
    label: 'Air',
    factoryValue: aBase,
    speakerValue: aSpk,
    isChanged: Boolean(
      baseline &&
        (baseline.airLevel !== speaker.airLevel ||
          Boolean(baseAirEnabled) !== Boolean(spkAirEnabled))
    ),
  });

  if (modelId !== 'lightwalker-ne') {
    const beamBase = baseline ? `${baseline.aimingBeam}` : '—';
    const beamSpk = `${speaker.aimingBeam}`;
    rows.push({
      key: 'aimingBeam',
      label: 'Pilot Beam',
      factoryValue: beamBase,
      speakerValue: beamSpk,
      isChanged: Boolean(baseline && baseline.aimingBeam !== speaker.aimingBeam),
    });
  }

  return rows;
}

export function resolveBaselineProtocolForPreset(
  preset: Pick<SpeakerPreset, 'modelId' | 'baseProtocolId' | 'baseProtocolName' | 'title'>,
  modelProtocols: LaserProtocol[],
  handpieces: HandpieceSpec[]
): LaserProtocol | null {
  const catalog =
    modelProtocols.length > 0
      ? modelProtocols
      : getDefaultProtocolsForModel(preset.modelId, handpieces);

  if (preset.baseProtocolId) {
    const byId = catalog.find((p) => p.id === preset.baseProtocolId);
    if (byId) return byId;
  }

  if (preset.baseProtocolName) {
    const target = preset.baseProtocolName.trim().toLowerCase();
    const byName = catalog.find((p) => p.name.trim().toLowerCase() === target);
    if (byName) return byName;
  }

  const titleLower = preset.title.trim().toLowerCase();
  return (
    catalog.find(
      (p) =>
        titleLower.includes(p.name.trim().toLowerCase()) ||
        p.name.trim().toLowerCase().includes(titleLower)
    ) ?? null
  );
}

export function compareSpeakerPresetToBaseline(
  preset: SpeakerPreset,
  modelProtocols: LaserProtocol[],
  handpieces: HandpieceSpec[]
): PresetComparisonSummary {
  const matchedBaseline = resolveBaselineProtocolForPreset(
    preset,
    modelProtocols,
    handpieces
  );
  const baselineStep1 =
    matchedBaseline?.steps?.[0]?.settings ?? matchedBaseline?.settings ?? null;

  const rows = buildSettingsDiffRows(
    baselineStep1,
    preset.settings,
    handpieces,
    preset.modelId
  );

  let secondStepRows: PresetDiffRow[] = [];
  if (preset.secondStepSettings) {
    const baselineStep2 =
      matchedBaseline?.steps?.[1]?.settings ??
      matchedBaseline?.twinLightSecondStep?.settings ??
      null;
    secondStepRows = buildSettingsDiffRows(
      baselineStep2,
      preset.secondStepSettings,
      handpieces,
      preset.modelId
    );
  }

  const changedCount =
    rows.filter((r) => r.isChanged).length +
    secondStepRows.filter((r) => r.isChanged).length;

  return {
    matchedBaseline,
    changedCount,
    rows,
    secondStepRows,
  };
}

export function findBestBaselineProtocol(
  protocols: LaserProtocol[],
  activeProtocol: LaserProtocol,
  currentProcedureName?: string
): LaserProtocol | null {
  if (currentProcedureName) {
    const normalized = currentProcedureName.trim().toLowerCase();
    const exact = protocols.find((p) => p.name.trim().toLowerCase() === normalized);
    if (exact) return exact;
  }
  if (!activeProtocol.isCustom) return activeProtocol;
  return protocols.find((p) => !p.isCustom) ?? activeProtocol ?? null;
}
