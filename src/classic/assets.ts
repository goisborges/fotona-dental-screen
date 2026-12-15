export type ClassicAssetKey =
  | 'fotona_logo'
  | 'fotona_bezel_logo'
  | 'open_application_folder'
  | 'save_memory'
  | 'ready_key'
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
  ready_key: '/classic-icons/ready_key.png',
  standby_key: '/classic-icons/standby_key.png',
  cat_hard_tissue: '/classic-icons/category_art/hard_tissue.png',
  cat_soft_tissue_perio: '/classic-icons/category_art/soft_tissue_perio.png',
  cat_oral_surgery: '/classic-icons/category_art/oral_surgery.png',
  cat_aesthetic: '/classic-icons/category_art/aesthetic.png',
  cat_pbm_pain_management: '/classic-icons/category_art/pbm_pain_management.png',
  cat_expert: '/classic-icons/category_art/expert.png',
  cat_favourites: '/classic-icons/category_art/favourites.png',
  cat_rsweeps_upper: '/classic-icons/category_art/rsweeps_upper.png',
  cat_rsweeps_lower: '/classic-icons/category_art/rsweeps_lower.png',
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

export function resolveCategoryArtKey(label: string): {
  artKey: ClassicAssetKey;
  tileKey: ClassicAssetKey;
} {
  const u = label.trim().toUpperCase();
  if (u.includes('HARD TISSUE') || u.includes('RESTOR')) {
    return { artKey: 'cat_hard_tissue', tileKey: 'tile_hard_tissue' };
  }
  if (u.includes('SOFT TISSUE') || u.includes('PERIO')) {
    return { artKey: 'cat_soft_tissue_perio', tileKey: 'tile_soft_tissue_perio' };
  }
  if (u.includes('ORAL SURG') || u.includes('IMPLANT')) {
    return { artKey: 'cat_oral_surgery', tileKey: 'tile_oral_surgery' };
  }
  if (u.includes('AESTH') || u.includes('NIGHTLASE')) {
    return { artKey: 'cat_aesthetic', tileKey: 'tile_aesthetic' };
  }
  if (u.includes('PBM') || u.includes('PAIN') || u.includes('COMFORT')) {
    return { artKey: 'cat_pbm_pain_management', tileKey: 'tile_pbm_pain_management' };
  }
  if (u.includes('EXPERT')) {
    return { artKey: 'cat_expert', tileKey: 'tile_expert' };
  }
  if (u.includes('FAVOUR') || u.includes('FAVOR')) {
    return { artKey: 'cat_favourites', tileKey: 'tile_favourites' };
  }
  if (u.includes('UPPER')) {
    return { artKey: 'cat_rsweeps_upper', tileKey: 'tile_rsweeps_upper' };
  }
  if (u.includes('LOWER')) {
    return { artKey: 'cat_rsweeps_lower', tileKey: 'tile_rsweeps_lower' };
  }
  return { artKey: 'cat_hard_tissue', tileKey: 'tile_hard_tissue' };
}
