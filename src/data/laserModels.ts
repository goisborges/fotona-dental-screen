import {
  BUILT_IN_PROTOCOLS,
  ER_YAG_MODES,
  HANDPIECES,
  LIGHTWALKER_CATEGORIES,
  ND_YAG_MODES,
  computePowerW,
  computePowerWFromFluence,
  getEffectiveSpotMm,
  syncSettingsPowerAndEnergy,
} from './protocols';
import {
  HandpieceSpec,
  LaserModelId,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
  ProtocolCategory,
  PulseMode,
} from '../types/laser';

const SKYPULSE_CATEGORIES: ProtocolCategory[] = [
  'CONSERVATIVE',
  'DESENSITIZATION',
  'PERIODONTICS',
  'ENDODONTICS',
  'CERAMIC DEBONDING',
  'ORAL SURGERY',
  'IMPLANTOLOGY',
  'DENTAL AESTHETIC',
  'EXPERT',
];

const SKYPULSE_HANDPIECE_IDS = [
  'H02',
  'H14',
  'H14-N',
  'SWEEPS',
  'R17-N',
  'R15-N',
];

export const LASER_MODEL_PROFILES: Record<LaserModelId, LaserModelProfile> = {
  skypulse: {
    id: 'skypulse',
    name: 'SkyPulse',
    screenTitle: 'SkyPulse®',
    bezelTitle: 'SkyPulse Interface',
    subtitle: 'Compact Portable Er:YAG Dental Laser',
    description:
      'Portable 2940 nm Er:YAG system with SSP, USP, QSP, and SWEEPS® photoacoustic streaming.',
    wavelengths: ['Er:YAG'],
    erPulseModes: ['QSP', 'USP', 'SSP', 'MSP', 'SP', 'LP', 'VLP', 'SWEEPS', 'R-SWEEPS'],
    ndPulseModes: [],
    maxPowerErW: 4.2,
    maxPowerNdW: 0,
    maxEnergyErMj: 400,
    maxEnergyNdMj: 0,
    maxFrequencyErHz: 40,
    maxFrequencyNdHz: 0,
    compatibleHandpieceIds: SKYPULSE_HANDPIECE_IDS,
    categories: SKYPULSE_CATEGORIES,
  },
  'lightwalker-ii': {
    id: 'lightwalker-ii',
    name: 'LightWalker II',
    screenTitle: 'LightWalker II',
    bezelTitle: 'LightWalker II Interface',
    subtitle: 'Clinical Dual-Wavelength Er:YAG + Nd:YAG',
    description:
      'Full dual-wavelength clinical system (2940 nm + 1064 nm) with OPTOflex® arm and complete LightWalker II presets.',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    erPulseModes: [...ER_YAG_MODES],
    ndPulseModes: [...ND_YAG_MODES],
    maxPowerErW: 20,
    maxPowerNdW: 15,
    maxEnergyErMj: 1500,
    maxEnergyNdMj: 300,
    maxFrequencyErHz: 50,
    maxFrequencyNdHz: 100,
    compatibleHandpieceIds: HANDPIECES.map((h) => h.id),
    categories: [...LIGHTWALKER_CATEGORIES],
  },
  'lightwalker-max': {
    id: 'lightwalker-max',
    name: 'LightWalker Max',
    screenTitle: 'LightWalker Max',
    bezelTitle: 'LightWalker Max Interface',
    subtitle: 'Multi-Specialty Dental & Facial Aesthetic Suite',
    description:
      'Expanded dual-wavelength dental and facial aesthetic platform supporting full skin resurfacing, Fotona4D®, and NightLase®.',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    erPulseModes: [...ER_YAG_MODES],
    ndPulseModes: [...ND_YAG_MODES],
    maxPowerErW: 20,
    maxPowerNdW: 30,
    maxEnergyErMj: 1500,
    maxEnergyNdMj: 300,
    maxFrequencyErHz: 50,
    maxFrequencyNdHz: 100,
    compatibleHandpieceIds: HANDPIECES.map((h) => h.id),
    categories: [...LIGHTWALKER_CATEGORIES],
  },
};

export const LASER_MODEL_LIST: LaserModelProfile[] = [
  LASER_MODEL_PROFILES.skypulse,
  LASER_MODEL_PROFILES['lightwalker-ii'],
  LASER_MODEL_PROFILES['lightwalker-max'],
];

export function isValidLaserModelId(value: unknown): value is LaserModelId {
  return (
    value === 'skypulse' ||
    value === 'lightwalker-ii' ||
    value === 'lightwalker-max'
  );
}

export function getModelStorageKeys(modelId: LaserModelId) {
  return {
    protocols: `lightwalker_protocols_catalog_${modelId}_v1`,
    handpieces: `lightwalker_handpieces_catalog_${modelId}_v1`,
    importMeta: `lightwalker_import_meta_${modelId}_v1`,
  };
}

export function getDefaultHandpiecesForModel(modelId: LaserModelId): HandpieceSpec[] {
  const profile = LASER_MODEL_PROFILES[modelId];
  const allowed = new Set(profile.compatibleHandpieceIds);
  return HANDPIECES.filter((hp) => allowed.has(hp.id)).map((hp) => ({ ...hp }));
}

export function clampSettingsToModel(
  settings: LaserSettings,
  profile: LaserModelProfile,
  handpieces: HandpieceSpec[]
): LaserSettings {
  const supportsNd = profile.wavelengths.includes('Nd:YAG');
  const nextWavelength =
    settings.wavelength === 'Nd:YAG' && !supportsNd ? 'Er:YAG' : settings.wavelength;

  const isEr = nextWavelength === 'Er:YAG';
  const validModes: PulseMode[] = isEr
    ? profile.erPulseModes
    : profile.ndPulseModes.length > 0
    ? profile.ndPulseModes
    : ['MSP'];
  const nextPulseMode = validModes.includes(settings.pulseMode)
    ? settings.pulseMode
    : validModes[0] || 'SSP';

  const matchingHandpieces = handpieces.filter((hp) => hp.wavelength === nextWavelength);
  const currentHp =
    matchingHandpieces.find((hp) => hp.id === settings.handpieceId) ||
    matchingHandpieces[0] ||
    handpieces[0];

  const modelMaxFreq = isEr ? profile.maxFrequencyErHz : profile.maxFrequencyNdHz;
  const maxFrequencyHz = Math.min(
    modelMaxFreq,
    settings.maxFrequencyHz ?? modelMaxFreq
  );
  const frequencyHz = Math.min(
    maxFrequencyHz,
    Math.max(1, settings.frequencyHz)
  );

  const modelMaxPower = isEr ? profile.maxPowerErW : profile.maxPowerNdW;
  const modelMaxEnergy = isEr ? profile.maxEnergyErMj : profile.maxEnergyNdMj;

  let nextEnergy = settings.energyMj;
  let nextPower = settings.powerW;
  let nextFluence = settings.fluenceJcm2;
  const scaleMaxEnergyMj =
    settings.scaleMaxEnergyMj !== undefined
      ? Math.min(modelMaxEnergy, settings.scaleMaxEnergyMj)
      : isEr && profile.id === 'skypulse'
      ? Math.min(400, modelMaxEnergy)
      : undefined;
  const maxEnergyMj =
    settings.maxEnergyMj !== undefined
      ? Math.min(modelMaxEnergy, settings.maxEnergyMj)
      : scaleMaxEnergyMj;

  if (nextEnergy > modelMaxEnergy) {
    nextEnergy = modelMaxEnergy;
  }

  const dualPulse = nextPulseMode === 'SWEEPS' || nextPulseMode === 'R-SWEEPS';
  const spotMm = getEffectiveSpotMm(settings, currentHp);

  if (settings.centerDialMetric === 'J/cm2' && nextFluence !== undefined) {
    nextPower = computePowerWFromFluence(nextFluence, spotMm, frequencyHz, dualPulse);
  } else if (settings.centerDialMetric !== 'W' && settings.centerDialMetric !== 'mW') {
    nextPower = computePowerW(nextEnergy, frequencyHz, dualPulse);
  }

  // Enforce model average-power hardware cap (e.g. 4.2 W on SkyPulse)
  let adjustedFreq = frequencyHz;
  if (nextPower > modelMaxPower && modelMaxPower > 0) {
    nextPower = modelMaxPower;
    const pulsesPerSec = Math.max(0.5, adjustedFreq) * (dualPulse ? 2 : 1);
    const cappedEnergy = Math.max(5, Math.floor(((modelMaxPower * 1000) / pulsesPerSec) / 5) * 5);
    if (cappedEnergy < nextEnergy) {
      nextEnergy = cappedEnergy;
      nextPower = computePowerW(nextEnergy, adjustedFreq, dualPulse);
    } else {
      adjustedFreq = Math.max(
        1,
        Math.floor((modelMaxPower * 1000) / (Math.max(5, nextEnergy) * (dualPulse ? 2 : 1)))
      );
      nextPower = computePowerW(nextEnergy, adjustedFreq, dualPulse);
    }
    if (settings.centerDialMetric === 'J/cm2' && nextFluence !== undefined) {
      const ratio = modelMaxPower / Math.max(0.01, computePowerWFromFluence(nextFluence, spotMm, adjustedFreq, dualPulse));
      if (ratio < 1) {
        nextFluence = Number((nextFluence * ratio).toFixed(1));
      }
    }
  }

  const candidate: LaserSettings = {
    ...settings,
    wavelength: nextWavelength,
    pulseMode: nextPulseMode,
    dualPulse: dualPulse || undefined,
    handpieceId: currentHp?.id ?? settings.handpieceId,
    energyMj: nextEnergy,
    maxEnergyMj,
    scaleMaxEnergyMj,
    powerW: Number(nextPower.toFixed(3)),
    maxPowerW:
      settings.maxPowerW !== undefined
        ? Math.min(modelMaxPower, settings.maxPowerW)
        : undefined,
    scaleMaxPowerW:
      settings.scaleMaxPowerW !== undefined
        ? Math.min(modelMaxPower, settings.scaleMaxPowerW)
        : undefined,
    fluenceJcm2: nextFluence,
    frequencyHz: adjustedFreq,
    maxFrequencyHz,
  };

  return syncSettingsPowerAndEnergy(candidate, currentHp);
}

export function getDefaultProtocolsForModel(
  modelId: LaserModelId,
  handpieces?: HandpieceSpec[]
): LaserProtocol[] {
  const profile = LASER_MODEL_PROFILES[modelId];
  const hpList = handpieces ?? getDefaultHandpiecesForModel(modelId);
  const hpMap = new Map(hpList.map((hp) => [hp.id, hp]));

  if (modelId === 'lightwalker-ii' || modelId === 'lightwalker-max') {
    return BUILT_IN_PROTOCOLS.map((p) => ({
      ...p,
      settings: syncSettingsPowerAndEnergy(p.settings, hpMap.get(p.settings.handpieceId)),
      steps: p.steps?.map((st) => ({
        ...st,
        settings: syncSettingsPowerAndEnergy(st.settings, hpMap.get(st.settings.handpieceId)),
      })),
    }));
  }

  // SkyPulse: Er:YAG-only categories & steps clamped to 4.2 W / 40 Hz / 400 mJ
  const allowedCats = new Set(profile.categories);
  const allowedHpIds = new Set(hpList.map((h) => h.id));
  const result: LaserProtocol[] = [];

  for (const proto of BUILT_IN_PROTOCOLS) {
    if (!allowedCats.has(proto.category)) continue;

    if (proto.steps && proto.steps.length > 0) {
      const erSteps = proto.steps
        .filter((st) => st.settings.wavelength === 'Er:YAG')
        .map((st, idx) => {
          const clamped = clampSettingsToModel(st.settings, profile, hpList);
          const filteredAllowed = st.allowedHandpieceIds?.filter((id) =>
            allowedHpIds.has(id)
          );
          return {
            ...st,
            stepNumber: idx + 1,
            settings: clamped,
            allowedHandpieceIds:
              filteredAllowed && filteredAllowed.length > 0
                ? filteredAllowed
                : undefined,
          };
        });
      if (erSteps.length === 0) continue;
      const filteredProtoAllowed = proto.allowedHandpieceIds?.filter((id) =>
        allowedHpIds.has(id)
      );
      result.push({
        ...proto,
        settings: erSteps[0].settings,
        allowedHandpieceIds:
          filteredProtoAllowed && filteredProtoAllowed.length > 0
            ? filteredProtoAllowed
            : undefined,
        steps: erSteps.length > 1 ? erSteps : undefined,
        clinicalNote:
          proto.category === 'EXPERT'
            ? 'SkyPulse® Er:YAG Expert mode — unrestricted access up to 4.2 W and 40 Hz.'
            : proto.clinicalNote,
      });
      continue;
    }

    if (proto.settings.wavelength !== 'Er:YAG') continue;
    const clampedSettings = clampSettingsToModel(proto.settings, profile, hpList);
    const filteredAllowed = proto.allowedHandpieceIds?.filter((id) =>
      allowedHpIds.has(id)
    );
    result.push({
      ...proto,
      settings: clampedSettings,
      allowedHandpieceIds:
        filteredAllowed && filteredAllowed.length > 0 ? filteredAllowed : undefined,
      clinicalNote:
        proto.category === 'EXPERT'
          ? 'SkyPulse® Er:YAG Expert mode — unrestricted access up to 4.2 W and 40 Hz.'
          : proto.clinicalNote,
    });
  }

  return result;
}
