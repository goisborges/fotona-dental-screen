import {
  HandpieceSpec,
  LaserProtocol,
  ProtocolCategory,
} from '../types/laser';
import { MaxTileIconKey } from './MaxIcons';
import {
  MAX_CSV_DEFAULT_AESTHETICS_GROUPS,
  MAX_CSV_DEFAULT_DENTISTRY_GROUPS,
  MAX_CSV_MY_AESTHETICS_GROUPS,
  MAX_CSV_MY_DENTISTRY_GROUPS,
  MAX_CSV_RESEARCH_GROUPS,
  MaxCsvGroup,
} from './maxCsvCatalog';

export type MaxDomainId = 'aesthetics' | 'dentistry';
export type MaxMemoryTab = 'my-aesthetics' | 'my-dentistry' | 'default';

export interface MaxTileDefinition {
  id: string;
  label: string;
  domain: MaxDomainId;
  icon: MaxTileIconKey;
  isExpert?: boolean;
  isSavedFavorites?: boolean;
  csvGroup?: MaxCsvGroup;
}

export const MAX_EXTRA_HANDPIECES: HandpieceSpec[] = [
  {
    id: 'R33-T',
    shortCode: 'R33-T',
    name: 'R33-T Variable Spot (2 / 4 / 9 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 4.0,
    availableSpotSizesMm: [2, 4, 9],
    type: 'Non-contact',
    defaultMetric: 'J/cm2',
    tipLengthOrNote:
      'LightWalker Max Nd:YAG variable spot handpiece (2, 4, 9 mm; fluence in J/cm²) for FRAC3, VERSA & PIANO',
  },
  {
    id: 'PS03X',
    shortCode: 'PS03X',
    name: 'PS03X Pixelated (5 / 7 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 7.0,
    availableSpotSizesMm: [5, 7],
    type: 'Scanner / Patterned',
    defaultMetric: 'J/cm2',
    tipLengthOrNote:
      'LightWalker Max Er:YAG pixelated handpiece (5 & 7 mm; fluence in J/cm²) for SMOOTH, SuperSMOOTH, LP & HAIRestart',
  },
  {
    id: 'PS03X_LA',
    shortCode: 'PS03X-LA',
    name: 'PS03X-LA Intraoral (7 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 7.0,
    availableSpotSizesMm: [7],
    type: 'Scanner / Patterned',
    defaultMetric: 'J/cm2',
    tipLengthOrNote:
      'LightWalker Max angled intraoral Er:YAG pixelated handpiece (7 mm) for SmoothLiftin™ & LipLase™',
  },
  {
    id: 'FS01',
    shortCode: 'FS01',
    name: 'FS01 Fractional Er:YAG',
    wavelength: 'Er:YAG',
    spotDiameterMm: 7.0,
    type: 'Scanner / Patterned',
    defaultMetric: 'J/cm2',
    tipLengthOrNote:
      'LightWalker Max fractional ablative Er:YAG handpiece (fluence in J/cm²) for resurfacing, scars & LineLase™',
  },
  {
    id: 'R11',
    shortCode: 'R11',
    name: 'R11 Variable Spot (2–7 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 5.0,
    availableSpotSizesMm: [2, 3, 4, 5, 6, 7],
    type: 'Scanner / Patterned',
    defaultMetric: 'J/cm2',
    tipLengthOrNote:
      'LightWalker Max variable 2–7 mm Er:YAG handpiece (fluence in J/cm²) for benign lesions, resurfacing & oral lesions',
  },
  {
    id: 'xRestartLong',
    shortCode: 'X-Restart',
    name: 'X-Restart Long (7 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 7.0,
    availableSpotSizesMm: [7],
    type: 'Non-contact',
    defaultMetric: 'J/cm2',
    tipLengthOrNote:
      'LightWalker Max Er:YAG HAIRestart® handpiece (7 mm; ESTART 15 pulse mode)',
  },
  {
    id: 'PEN10',
    shortCode: 'PEN10',
    name: 'PEN10 Precision (1 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 1.0,
    type: 'Non-contact',
    defaultMetric: 'mJ',
    tipLengthOrNote:
      'LightWalker Max 1 mm precision Er:YAG handpiece (energy in mJ) for benign lesions',
  },
  {
    id: 'R27_C',
    shortCode: 'R27_C',
    name: 'R27_C Nd:YAG Surgery',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 0.3,
    type: 'Fiber-tip',
    defaultMetric: 'W',
    tipLengthOrNote:
      'LightWalker Max surgical Nd:YAG handpiece (output in W; QCW 0.6 ms mode) for incision, hemostasis & fibromas',
  },
];

function groupToTile(group: MaxCsvGroup): MaxTileDefinition {
  return {
    id: group.id,
    label: group.label,
    domain: group.domain,
    icon: group.icon,
    csvGroup: group,
  };
}

export const MAX_AESTHETICS_TILES: MaxTileDefinition[] = [
  ...MAX_CSV_DEFAULT_AESTHETICS_GROUPS.map(groupToTile),
  {
    id: 'aes-expert',
    label: 'EXPERT',
    domain: 'aesthetics',
    icon: 'expert',
    isExpert: true,
  },
];

export const MAX_DENTISTRY_TILES: MaxTileDefinition[] = [
  ...MAX_CSV_DEFAULT_DENTISTRY_GROUPS.map(groupToTile),
  {
    id: 'dent-expert',
    label: 'EXPERT',
    domain: 'dentistry',
    icon: 'expert',
    isExpert: true,
  },
];

export const MAX_MY_AESTHETICS_TILES: MaxTileDefinition[] =
  MAX_CSV_MY_AESTHETICS_GROUPS.map(groupToTile);

export const MAX_MY_DENTISTRY_TILES: MaxTileDefinition[] =
  MAX_CSV_MY_DENTISTRY_GROUPS.map(groupToTile);

export const MAX_ALL_CSV_PROTOCOLS: LaserProtocol[] = [
  ...MAX_CSV_MY_AESTHETICS_GROUPS,
  ...MAX_CSV_MY_DENTISTRY_GROUPS,
  ...MAX_CSV_DEFAULT_AESTHETICS_GROUPS,
  ...MAX_CSV_DEFAULT_DENTISTRY_GROUPS,
  ...MAX_CSV_RESEARCH_GROUPS,
].flatMap((g) => g.protocols);

export const MAX_ALL_TILES: MaxTileDefinition[] = [
  ...MAX_AESTHETICS_TILES,
  ...MAX_DENTISTRY_TILES,
  ...MAX_MY_AESTHETICS_TILES,
  ...MAX_MY_DENTISTRY_TILES,
];

export function getMaxTilesForTab(
  memoryTab: MaxMemoryTab,
  domainTab: MaxDomainId
): MaxTileDefinition[] {
  if (memoryTab === 'my-aesthetics') {
    return [
      ...MAX_MY_AESTHETICS_TILES,
      {
        id: 'my-aes-saved',
        label: 'Saved Favorites',
        domain: 'aesthetics',
        icon: 'expert',
        isSavedFavorites: true,
      },
    ];
  }
  if (memoryTab === 'my-dentistry') {
    return [
      ...MAX_MY_DENTISTRY_TILES,
      {
        id: 'my-dent-saved',
        label: 'Saved Favorites',
        domain: 'dentistry',
        icon: 'expert',
        isSavedFavorites: true,
      },
    ];
  }
  return domainTab === 'aesthetics' ? MAX_AESTHETICS_TILES : MAX_DENTISTRY_TILES;
}

export function resolveProtocolsForMaxTile(
  tile: MaxTileDefinition,
  allProtocols: LaserProtocol[]
): LaserProtocol[] {
  if (tile.isSavedFavorites) {
    return allProtocols.filter((p) => {
      if (!p.isCustom) return false;
      const taggedAes = p.indication.toLowerCase().includes('aesthetics');
      const taggedDent = p.indication.toLowerCase().includes('dentistry');
      if (tile.domain === 'aesthetics') {
        return taggedAes || (!taggedDent && resolveMaxDomainForProtocol(p) === 'aesthetics');
      }
      return taggedDent || (!taggedAes && resolveMaxDomainForProtocol(p) === 'dentistry');
    });
  }

  if (tile.csvGroup) {
    return tile.csvGroup.protocols;
  }

  if (tile.isExpert) {
    const researchProtocols = MAX_CSV_RESEARCH_GROUPS.filter((g) =>
      tile.domain === 'aesthetics'
        ? g.label.toLowerCase().includes('hair')
        : g.label.toLowerCase().includes('endo')
    ).flatMap((g) => g.protocols);
    const expertList = allProtocols.filter((p) => p.category === 'EXPERT');
    return [...researchProtocols, ...expertList];
  }

  return [];
}

export function resolveMaxDomainForProtocol(protocol: LaserProtocol): MaxDomainId {
  if (
    protocol.id.startsWith('lwmax-my-aes-') ||
    protocol.id.startsWith('lwmax-def-aes-') ||
    protocol.id.startsWith('lwmax-res-hairestart') ||
    protocol.category === 'FACIAL AESTHETICS'
  ) {
    return 'aesthetics';
  }
  return 'dentistry';
}

export function resolveMaxTileForProtocol(
  protocol: LaserProtocol,
  preferredDomain?: MaxDomainId
): MaxTileDefinition {
  const exactOwner = MAX_ALL_TILES.find((t) =>
    t.csvGroup?.protocols.some((p) => p.id === protocol.id)
  );
  if (exactOwner) {
    return exactOwner;
  }

  const domain = preferredDomain ?? resolveMaxDomainForProtocol(protocol);
  const tiles = domain === 'aesthetics' ? MAX_AESTHETICS_TILES : MAX_DENTISTRY_TILES;
  const hay = `${protocol.name} ${protocol.indication} ${protocol.category}`.toLowerCase();

  if (protocol.category === 'EXPERT') {
    return tiles[tiles.length - 1];
  }

  const match = tiles.find(
    (t) =>
      !t.isExpert &&
      (hay.includes(t.label.toLowerCase()) ||
        t.csvGroup?.protocols.some(
          (p) =>
            p.category === protocol.category &&
            p.name.toLowerCase() === protocol.name.toLowerCase()
        ))
  );
  if (match) return match;

  const catMatch = tiles.find(
    (t) =>
      !t.isExpert &&
      t.csvGroup?.protocols.some((p) => p.category === protocol.category)
  );
  return catMatch ?? tiles[0];
}

export function resolveAndroidCategoryIconForMaxTile(
  tile: MaxTileDefinition
): ProtocolCategory | null {
  if (tile.domain !== 'dentistry') {
    return null;
  }
  if (tile.isExpert) {
    return 'EXPERT';
  }
  if (tile.isSavedFavorites) {
    return 'CUSTOM';
  }
  const label = tile.label.toLowerCase();
  if (label.includes('hard tissue') || label.includes('conservative')) {
    return 'CONSERVATIVE';
  }
  if (label.includes('soft tissue') || label.includes('perio')) {
    return 'PERIODONTICS';
  }
  if (label.includes('oral surgery')) {
    return 'ORAL SURGERY';
  }
  if (label.includes('dental aesthetic') || label.includes('whitening')) {
    return 'DENTAL AESTHETIC';
  }
  if (label.includes('sleep') || label.includes('nightlase')) {
    return 'NIGHTLASE';
  }
  if (label.includes('pain') || label.includes('comfortlase')) {
    return 'COMFORTLASE';
  }
  if (label.includes('endo')) {
    return 'ENDODONTICS';
  }
  if (label.includes('desensit')) {
    return 'DESENSITIZATION';
  }
  if (label.includes('debond') || label.includes('ceramic')) {
    return 'CERAMIC DEBONDING';
  }
  if (label.includes('implant')) {
    return 'IMPLANTOLOGY';
  }
  return null;
}
