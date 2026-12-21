import {
  BUILT_IN_PROTOCOLS,
  ER_YAG_MODES,
  HANDPIECES,
  LIGHTWALKER_CATEGORIES,
  ND_YAG_MODES,
  syncSettingsPowerAndEnergy,
} from './protocols';
import { SKYPULSE_BUILT_IN_PROTOCOLS } from './skypulseProtocols';
import { clampSettingsToModel } from './modelClamping';
import { parseFotonaClassicTxt } from '../classic/classicImporter';
import { MAX_EXTRA_HANDPIECES } from '../max/maxMenuData';
import lwfullRRaw from '../classic/data/lwfullR.txt?raw';
import {
  GuiPlatformId,
  GuiPlatformSpec,
  HandpieceSpec,
  LaserModelId,
  LaserModelProfile,
  LaserProtocol,
} from '../types/laser';

export { clampSettingsToModel };

export const GUI_PLATFORMS: Record<GuiPlatformId, GuiPlatformSpec> = {
  android: {
    id: 'android',
    name: 'Android GUI',
    shortLabel: 'Android GUI',
    description:
      'Unified modern touch interface shared across SkyPulse, LightWalker II, and LightWalker Max while keeping each system’s power, frequency, and preset limits.',
  },
  'windows-classic': {
    id: 'windows-classic',
    name: 'Windows Classic GUI',
    shortLabel: 'Windows Classic GUI',
    description:
      'Classic 4:3 Windows-style LightWalker NE/AT interface preloaded with the expanded lwfullR catalog.',
  },
};

export const GUI_PLATFORM_ORDER: GuiPlatformId[] = ['android', 'windows-classic'];

export const LASER_MODEL_PROFILES: Record<LaserModelId, LaserModelProfile> = {
  skypulse: {
    id: 'skypulse',
    guiPlatform: 'android',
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
    guiPlatform: 'android',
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
    guiPlatform: 'android',
    name: 'LightWalker Max',
    screenTitle: 'LightWalker Max',
    bezelTitle: 'LightWalker Max Interface',
    subtitle: 'Multi-Specialty Dental & Facial Aesthetic Suite',
    description:
      'Expanded dual-wavelength dental and facial aesthetic platform supporting full skin resurfacing, Fotona4D®, and NightLase®.',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    erPulseModes: [...ER_YAG_MODES, 'SSMOOTH', 'ESTART'],
    ndPulseModes: ['MSP', 'SP', 'LP', 'VLP', 'FRAC3', 'VERSA', 'PIANO', 'PLLT', 'QCW'],
    maxPowerErW: 20,
    maxPowerNdW: 30,
    maxEnergyErMj: 1500,
    maxEnergyNdMj: 300,
    maxFrequencyErHz: 50,
    maxFrequencyNdHz: 100,
    compatibleHandpieceIds: [
      ...HANDPIECES.map((h) => h.id),
      'R33-T',
      'PS03X',
      'PS03X_LA',
      'FS01',
      'R27_C',
      'PEN10',
      'xRestartLong',
    ],
    categories: [...LIGHTWALKER_CATEGORIES],
  },
  'lightwalker-ne': {
    id: 'lightwalker-ne',
    guiPlatform: 'windows-classic',
    name: 'LightWalker NE',
    screenTitle: 'LightWalker NE',
    bezelTitle: 'LightWalker NE / AT (Classic)',
    subtitle: 'Classic 4:3 Touchscreen (20 W Er / 15 W Nd)',
    description:
      'Classic LightWalker NE/AT 4:3 touchscreen preloaded with the expanded sub-grouped lwfullR catalog (242 presets across 11 specialties & R-SWEEPS teeth).',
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

export function getGuiPlatform(modelId: LaserModelId): GuiPlatformSpec {
  return GUI_PLATFORMS[LASER_MODEL_PROFILES[modelId].guiPlatform];
}

export function getModelsForGuiPlatform(
  platform: GuiPlatformId
): LaserModelProfile[] {
  return LASER_MODEL_LIST.filter((m) => m.guiPlatform === platform);
}

export function isAndroidGuiModel(modelId: LaserModelId): boolean {
  return LASER_MODEL_PROFILES[modelId].guiPlatform === 'android';
}

export function isWindowsClassicGuiModel(modelId: LaserModelId): boolean {
  return LASER_MODEL_PROFILES[modelId].guiPlatform === 'windows-classic';
}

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
  if (modelId === 'lightwalker-max') {
    const byId = new Map(base.map((h) => [h.id, h]));
    for (const extra of MAX_EXTRA_HANDPIECES) {
      byId.set(extra.id, { ...extra });
    }
    return [...byId.values()];
  }
  return base;
}

export function getDefaultProtocolsForModel(
  modelId: LaserModelId,
  handpieces?: HandpieceSpec[]
): LaserProtocol[] {
  const profile = LASER_MODEL_PROFILES[modelId];
  const hpList = handpieces ?? getDefaultHandpiecesForModel(modelId);
  const hpMap = new Map(hpList.map((hp) => [hp.id, hp]));

  if (modelId === 'lightwalker-ne') {
    return parseFotonaClassicTxt(lwfullRRaw, profile, hpList).protocols;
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
