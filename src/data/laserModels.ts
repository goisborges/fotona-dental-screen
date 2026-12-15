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
import { SKYPULSE_BUILT_IN_PROTOCOLS } from './skypulseProtocols';
import {
  HandpieceSpec,
  LaserModelId,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
  ProtocolCategory,
  PulseMode,
} from '../types/laser';

export const LASER_MODEL_PROFILES: Record<LaserModelId, LaserModelProfile> = {
  skypulse: {
    id: 'skypulse',
    name: 'SkyPulse',
    screenTitle: 'SkyPulse®',
    bezelTitle: 'SkyPulse Interface',
    subtitle: 'Portable Er:YAG + 1064 nm Diode Module',
    description:
      'Portable 2940 nm Er:YAG (4.2 W / 40 Hz) with optional 1064 nm module (up to 32 W), SWEEPS® streaming, and full dual-wavelength presets.',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    erPulseModes: [...ER_YAG_MODES],
    ndPulseModes: [...ND_YAG_MODES],
    maxPowerErW: 4.2,
    maxPowerNdW: 32,
    maxEnergyErMj: 400,
    maxEnergyNdMj: 300,
    maxFrequencyErHz: 40,
    maxFrequencyNdHz: 100,
    compatibleHandpieceIds: HANDPIECES.map((h) => h.id),
    categories: [...LIGHTWALKER_CATEGORIES],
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
  'lightwalker-ne': {
    id: 'lightwalker-ne',
    name: 'LightWalker NE',
    screenTitle: 'LightWalker NE',
    bezelTitle: 'LightWalker NE / AT (Classic)',
    subtitle: 'Classic 4:3 Touchscreen (20 W Er / 15 W Nd)',
    description:
      'Classic LightWalker NE/AT 4:3 touchscreen skin driven dynamically by Fotona .txt memory configs, CSV, or JSON.',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    erPulseModes: [...ER_YAG_MODES],
    ndPulseModes: ['MSP', 'SP', 'LP', 'VLP', '15ms', '25ms'],
    maxPowerErW: 20,
    maxPowerNdW: 15,
    maxEnergyErMj: 1500,
    maxEnergyNdMj: 300,
    maxFrequencyErHz: 50,
    maxFrequencyNdHz: 100,
    compatibleHandpieceIds: HANDPIECES.map((h) => h.id),
    categories: [...LIGHTWALKER_CATEGORIES],
  },
};

export const CLASSIC_EXTRA_HANDPIECES: HandpieceSpec[] = [
  {
    id: 'R14',
    shortCode: 'R14',
    name: 'R14 Straight Fiber (0.6 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 0.6,
    type: 'Fiber-tip',
    defaultMetric: 'mJ',
    tipLengthOrNote: 'Straight Er:YAG fiber-tip handpiece for classic LightWalker NE/AT configurations',
  },
  {
    id: 'R02',
    shortCode: 'R02',
    name: 'R02 Straight Tipless (0.9 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 0.9,
    type: 'Non-contact',
    defaultMetric: 'mJ',
    tipLengthOrNote: 'Straight non-contact Er:YAG handpiece for classic LightWalker NE/AT configurations',
  },
  {
    id: 'R09-3',
    shortCode: 'R09-3',
    name: 'R09-3 TouchWhite (5 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 5.0,
    type: 'Non-contact',
    defaultMetric: 'mJ',
    tipLengthOrNote: 'Classic TouchWhite bleaching handpiece',
  },
  {
    id: 'PS04-LA',
    shortCode: 'PS04-LA',
    name: 'PS04-LA Intraoral (10 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 10.0,
    type: 'Scanner / Patterned',
    defaultMetric: 'J/cm2',
    tipLengthOrNote: '10 mm intraoral pixelated Er:YAG handpiece for SmoothLifting',
  },
  {
    id: '200',
    shortCode: '200',
    name: 'Nd:YAG Fiber 200 µm',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 0.2,
    type: 'Fiber-tip',
    defaultMetric: 'W',
    tipLengthOrNote: '200 µm Nd:YAG endodontic optical fiber',
  },
  {
    id: '300',
    shortCode: '300',
    name: 'Nd:YAG Fiber 300 µm',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 0.3,
    type: 'Fiber-tip',
    defaultMetric: 'W',
    tipLengthOrNote: '300 µm Nd:YAG optical fiber for perio & oral surgery',
  },
  {
    id: 'MarC-S',
    shortCode: 'MarC-S',
    name: 'MarcCo S (10 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 10.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W',
    tipLengthOrNote: '10 mm flat-top PBM / pain management handpiece',
  },
  {
    id: 'MarC-S LA',
    shortCode: 'MarC-S LA',
    name: 'MarcCo S-LA (10 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 10.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W',
    tipLengthOrNote: '10 mm angled flat-top PBM handpiece',
  },
  {
    id: 'MarC-M',
    shortCode: 'MarC-M',
    name: 'MarcCo M (24 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 24.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W',
    tipLengthOrNote: '24 mm flat-top PBM / pain management handpiece',
  },
  {
    id: 'MarC-L',
    shortCode: 'MarC-L',
    name: 'MarcCo L (43 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 43.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W',
    tipLengthOrNote: '43 mm flat-top PBM / pain management handpiece',
  },
  {
    id: 'GEN',
    shortCode: 'GEN',
    name: 'Genova (10 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 10.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W',
    tipLengthOrNote: 'Genova PBM / pain management handpiece',
  },
  {
    id: 'GEN-LA',
    shortCode: 'GEN-LA',
    name: 'Genova LA (10 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 10.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W',
    tipLengthOrNote: 'Genova LA angled PBM handpiece',
  },
];

export const LASER_MODEL_LIST: LaserModelProfile[] = [
  LASER_MODEL_PROFILES.skypulse,
  LASER_MODEL_PROFILES['lightwalker-ii'],
  LASER_MODEL_PROFILES['lightwalker-max'],
  LASER_MODEL_PROFILES['lightwalker-ne'],
];

export function isValidLaserModelId(value: unknown): value is LaserModelId {
  return (
    value === 'skypulse' ||
    value === 'lightwalker-ii' ||
    value === 'lightwalker-max' ||
    value === 'lightwalker-ne'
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
  const base = HANDPIECES.filter((hp) => allowed.has(hp.id)).map((hp) => ({ ...hp }));
  if (modelId === 'lightwalker-ne') {
    const existingIds = new Set(base.map((h) => h.id));
    for (const extra of CLASSIC_EXTRA_HANDPIECES) {
      if (!existingIds.has(extra.id)) {
        base.push({ ...extra });
      }
    }
  }
  return base;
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

  if (modelId === 'lightwalker-ne') {
    // Classic LightWalker NE starts with an empty catalog until a .txt / CSV / JSON file is loaded.
    return [];
  }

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

  // SkyPulse: use the verified SkyPulse®-specific default clinical catalog (Er:YAG + 1064 nm module)
  const allowedHpIds = new Set(hpList.map((h) => h.id));
  return SKYPULSE_BUILT_IN_PROTOCOLS.map((proto) => {
    if (proto.steps && proto.steps.length > 0) {
      const clampedSteps = proto.steps.map((st, idx) => {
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
      const filteredProtoAllowed = proto.allowedHandpieceIds?.filter((id) =>
        allowedHpIds.has(id)
      );
      return {
        ...proto,
        settings: clampedSteps[0].settings,
        allowedHandpieceIds:
          filteredProtoAllowed && filteredProtoAllowed.length > 0
            ? filteredProtoAllowed
            : undefined,
        steps: clampedSteps.length > 1 ? clampedSteps : undefined,
      };
    }

    const clampedSettings = clampSettingsToModel(proto.settings, profile, hpList);
    const filteredAllowed = proto.allowedHandpieceIds?.filter((id) =>
      allowedHpIds.has(id)
    );
    return {
      ...proto,
      settings: clampedSettings,
      allowedHandpieceIds:
        filteredAllowed && filteredAllowed.length > 0 ? filteredAllowed : undefined,
    };
  });
}
