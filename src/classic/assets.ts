export type ClassicAssetKey =
  | 'fotona_logo'
  | 'fotona_bezel_logo'
  | 'open_application_folder'
  | 'save_memory'
  | 'ready_key'
  | 'ready_symbol'
  | 'standby_key'
  | 'cat_hard_tissue'
  | 'cat_soft_tissue_perio'
  | 'cat_oral_surgery'
  | 'cat_aesthetic'
  | 'cat_pbm_pain_management'
  | 'cat_expert'
  | 'cat_favourites'
  | 'cat_rsweeps_upper'
  | 'cat_rsweeps_lower'
  | 'tile_hard_tissue'
  | 'tile_soft_tissue_perio'
  | 'tile_oral_surgery'
  | 'tile_aesthetic'
  | 'tile_pbm_pain_management'
  | 'tile_expert'
  | 'tile_favourites'
  | 'tile_rsweeps_upper'
  | 'tile_rsweeps_lower';

export const CLASSIC_ASSET_DEFAULT_PATHS: Record<ClassicAssetKey, string> = {
  fotona_logo: '/assets/aistudio/fotona-logo-hq__1__9895fd8f.jpeg',
  fotona_bezel_logo: '/assets/aistudio/fotona_logo_713e480c.png',
  open_application_folder: '/classic-icons/open_application_folder.png',
  save_memory: '/classic-icons/save_memory.png',
  ready_key: '/assets/aistudio/icon_laser_on_127d8eae.png',
  ready_symbol: '/assets/aistudio/icon_laser_on_symbol_3d5a284a.png',
  standby_key: '/assets/aistudio/icon_laser_off_ec85c0e9.png',
  cat_hard_tissue: '/assets/aistudio/icon_hard_tissue_07179b33.png',
  cat_soft_tissue_perio: '/assets/aistudio/icon_soft_tissue_perio_3f2e97d6.png',
  cat_oral_surgery: '/assets/aistudio/icon_oral_surgery_6e607463.png',
  cat_aesthetic: '/assets/aistudio/icon_aesthetic_00eee344.png',
  cat_pbm_pain_management: '/assets/aistudio/icon_pbm_pain_management_cbb54c5e.png',
  cat_expert: '/assets/aistudio/icon_expert_baf32f20.png',
  cat_favourites: '/assets/aistudio/icon_favourites_ca5f4ab1.png',
  cat_rsweeps_upper: '/assets/aistudio/icon_r_sweeps_upper_50874a34.png',
  cat_rsweeps_lower: '/assets/aistudio/icon_r_sweeps_lower_a5bf4b61.png',
  tile_hard_tissue: '/classic-icons/categories/tile_hard_tissue.png',
  tile_soft_tissue_perio: '/classic-icons/categories/tile_soft_tissue_perio.png',
  tile_oral_surgery: '/classic-icons/categories/tile_oral_surgery.png',
  tile_aesthetic: '/classic-icons/categories/tile_aesthetic.png',
  tile_pbm_pain_management: '/classic-icons/categories/tile_pbm_pain_management.png',
  tile_expert: '/classic-icons/categories/tile_expert.png',
  tile_favourites: '/classic-icons/categories/tile_favourites.png',
  tile_rsweeps_upper: '/classic-icons/categories/tile_rsweeps_upper.png',
  tile_rsweeps_lower: '/classic-icons/categories/tile_rsweeps_lower.png',
};

export const CLASSIC_CATEGORY_ART_ITEMS: Array<{
  key: ClassicAssetKey;
  label: string;
}> = [
  { key: 'cat_hard_tissue', label: 'HARD TISSUE' },
  { key: 'cat_soft_tissue_perio', label: 'SOFT TISSUE-PERIO' },
  { key: 'cat_oral_surgery', label: 'ORAL SURGERY' },
  { key: 'cat_aesthetic', label: 'AESTHETIC' },
  { key: 'cat_pbm_pain_management', label: 'PBM, PAIN MANAGEMENT' },
  { key: 'cat_expert', label: 'EXPERT' },
  { key: 'cat_favourites', label: 'FAVOURITES' },
  { key: 'cat_rsweeps_upper', label: 'R-SWEEPS UPPER' },
  { key: 'cat_rsweeps_lower', label: 'R-SWEEPS LOWER' },
];

export const CLASSIC_ASSET_OVERRIDES_KEY = 'classicConsole.assetOverrides';

export type ClassicAssetOverrides = Partial<Record<ClassicAssetKey, string>>;

export function loadClassicAssetOverrides(): ClassicAssetOverrides {
  try {
    const raw = localStorage.getItem(CLASSIC_ASSET_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? (parsed as ClassicAssetOverrides) : {};
  } catch {
    return {};
  }
}

export function saveClassicAssetOverrides(overrides: ClassicAssetOverrides): void {
  try {
    localStorage.setItem(CLASSIC_ASSET_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // ignore storage errors
  }
}

export function resolveClassicAssetUrl(
  key: ClassicAssetKey,
  overrides: ClassicAssetOverrides
): string {
  const custom = overrides[key];
  if (custom && custom.trim()) return custom;
  return CLASSIC_ASSET_DEFAULT_PATHS[key];
}

function matchCategoryArtKey(raw: string): {
  artKey: ClassicAssetKey;
  tileKey: ClassicAssetKey;
} | null {
  const u = raw.trim().toUpperCase();
  if (!u) return null;
  if (u.includes('HARD TISSUE') || u.includes('RESTOR') || u.includes('PRESERV')) {
    return { artKey: 'cat_hard_tissue', tileKey: 'tile_hard_tissue' };
  }
  if (u.includes('SOFT TISSUE') || u.includes('PERIO')) {
    return { artKey: 'cat_soft_tissue_perio', tileKey: 'tile_soft_tissue_perio' };
  }
  if (u.includes('ORAL SURG') || u.includes('IMPLANT') || u.includes('APICECT')) {
    return { artKey: 'cat_oral_surgery', tileKey: 'tile_oral_surgery' };
  }
  if (
    u.includes('AESTH') ||
    u.includes('NIGHTLASE') ||
    u.includes('SKIN') ||
    u.includes('FACIAL') ||
    u.includes('TEETH AND GUM')
  ) {
    return { artKey: 'cat_aesthetic', tileKey: 'tile_aesthetic' };
  }
  if (u.includes('PBM') || u.includes('PAIN') || u.includes('COMFORT')) {
    return { artKey: 'cat_pbm_pain_management', tileKey: 'tile_pbm_pain_management' };
  }
  if (u.includes('EXPERT')) {
    return { artKey: 'cat_expert', tileKey: 'tile_expert' };
  }
  if (u.includes('FAVOUR') || u.includes('FAVOR') || u === 'CUSTOM') {
    return { artKey: 'cat_favourites', tileKey: 'tile_favourites' };
  }
  if (u.includes('UPPER')) {
    return { artKey: 'cat_rsweeps_upper', tileKey: 'tile_rsweeps_upper' };
  }
  if (u.includes('LOWER')) {
    return { artKey: 'cat_rsweeps_lower', tileKey: 'tile_rsweeps_lower' };
  }
  if (u.includes('ENDO')) {
    return { artKey: 'cat_rsweeps_upper', tileKey: 'tile_rsweeps_upper' };
  }
  return null;
}

export function resolveCategoryArtKey(
  label: string,
  parentLabel?: string
): {
  artKey: ClassicAssetKey;
  tileKey: ClassicAssetKey;
} {
  return (
    matchCategoryArtKey(label) ??
    (parentLabel ? matchCategoryArtKey(parentLabel) : null) ?? {
      artKey: 'cat_hard_tissue',
      tileKey: 'tile_hard_tissue',
    }
  );
}
