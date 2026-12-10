import { ProtocolCategory } from '../types/laser';

export interface GuiAssetOverrides {
  fotonaLogoUrl?: string;
  fotonaScreenLogoUrl?: string;
  wavelengthTileIcon?: string;
  handpieceTileIcon?: string;
  pulseTileIcon?: string;
  categoryIcons: Partial<Record<ProtocolCategory, string>>;
}

export const DEFAULT_GUI_ASSETS: GuiAssetOverrides = {
  fotonaLogoUrl: '/assets/aistudio/fotona_logo_713e480c.png',
  fotonaScreenLogoUrl: '/assets/aistudio/fotona-logo-hq__1__9895fd8f.jpeg',
  wavelengthTileIcon: '/assets/gui/Wavelength.png',
  handpieceTileIcon: '/assets/gui/Handpiece.png',
  pulseTileIcon: '/assets/gui/Pulse_Mode.png',
  categoryIcons: {
    CONSERVATIVE: '/assets/gui/Conservative.png',
    DESENSITIZATION: '/assets/gui/Desensitization.png',
    PERIODONTICS: '/assets/gui/Periodontics.png',
    ENDODONTICS: '/assets/gui/Endodontics.png',
    'CERAMIC DEBONDING': '/assets/gui/Ceramic_Debonding.png',
    'ORAL SURGERY': '/assets/gui/Oral_Surgery.png',
    IMPLANTOLOGY: '/assets/gui/Implantology.png',
    'DENTAL AESTHETIC': '/assets/gui/Dental_Aesthetic.png',
    COMFORTLASE: '/assets/gui/ComfortLase.png',
    NIGHTLASE: '/assets/gui/NightLase.png',
    'FACIAL AESTHETICS': '/assets/gui/Facial_Aesthetics.png',
    NASELASE: '/assets/gui/NaseLase.png',
    EXPERT: '/assets/gui/Expert.png',
  },
};

export const EMPTY_GUI_ASSETS: GuiAssetOverrides = DEFAULT_GUI_ASSETS;

const GUI_ASSETS_KEY = 'lightwalker_gui_assets_v2';

export function loadGuiAssets(): GuiAssetOverrides {
  try {
    const raw = localStorage.getItem(GUI_ASSETS_KEY);
    if (!raw) return DEFAULT_GUI_ASSETS;
    const parsed = JSON.parse(raw) as Partial<GuiAssetOverrides>;
    return {
      fotonaLogoUrl: parsed.fotonaLogoUrl ?? DEFAULT_GUI_ASSETS.fotonaLogoUrl,
      fotonaScreenLogoUrl:
        parsed.fotonaScreenLogoUrl ?? DEFAULT_GUI_ASSETS.fotonaScreenLogoUrl,
      wavelengthTileIcon:
        parsed.wavelengthTileIcon ?? DEFAULT_GUI_ASSETS.wavelengthTileIcon,
      handpieceTileIcon:
        parsed.handpieceTileIcon ?? DEFAULT_GUI_ASSETS.handpieceTileIcon,
      pulseTileIcon: parsed.pulseTileIcon ?? DEFAULT_GUI_ASSETS.pulseTileIcon,
      categoryIcons: {
        ...DEFAULT_GUI_ASSETS.categoryIcons,
        ...(parsed.categoryIcons ?? {}),
      },
    };
  } catch {
    return DEFAULT_GUI_ASSETS;
  }
}

export function saveGuiAssets(assets: GuiAssetOverrides): void {
  try {
    localStorage.setItem(GUI_ASSETS_KEY, JSON.stringify(assets));
  } catch {
    // Ignore storage quota errors
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export type MatchedAssetTarget =
  | { kind: 'top'; key: 'fotonaLogoUrl' | 'wavelengthTileIcon' | 'handpieceTileIcon' | 'pulseTileIcon' }
  | { kind: 'category'; category: ProtocolCategory };

const CATEGORY_FILENAME_KEYWORDS: Array<{
  category: ProtocolCategory;
  keywords: string[];
}> = [
  { category: 'CONSERVATIVE', keywords: ['conservative', 'caries', 'cavity', 'restorative'] },
  { category: 'DESENSITIZATION', keywords: ['desensit', 'sensitivity'] },
  { category: 'PERIODONTICS', keywords: ['perio', 'periodont'] },
  { category: 'ENDODONTICS', keywords: ['endo', 'endodont', 'canal', 'sweeps'] },
  { category: 'CERAMIC DEBONDING', keywords: ['ceramic', 'debond', 'veneer', 'crown'] },
  { category: 'ORAL SURGERY', keywords: ['surgery', 'surgical'] },
  { category: 'IMPLANTOLOGY', keywords: ['implant'] },
  { category: 'DENTAL AESTHETIC', keywords: ['dental aesthetic', 'whitening', 'touchwhite'] },
  { category: 'COMFORTLASE', keywords: ['comfortlase', 'pbm', 'photobio'] },
  { category: 'NIGHTLASE', keywords: ['nightlase', 'snor', 'airway'] },
  { category: 'FACIAL AESTHETICS', keywords: ['facial', 'smoothlase', 'liplase', 'face'] },
  { category: 'NASELASE', keywords: ['naselase', 'nasal'] },
  { category: 'EXPERT', keywords: ['expert', 'manual', 'custom'] },
];

export function matchAssetSlotFromFilename(
  filename: string
): MatchedAssetTarget | null {
  const normalized = filename
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();

  if (normalized.includes('fotona') || normalized === 'logo') {
    return { kind: 'top', key: 'fotonaLogoUrl' };
  }
  if (
    normalized.includes('wavelength') ||
    normalized.includes('2940') ||
    normalized.includes('1064') ||
    normalized.includes('wave')
  ) {
    return { kind: 'top', key: 'wavelengthTileIcon' };
  }
  if (
    normalized.includes('handpiece') ||
    normalized.includes('h02') ||
    normalized.includes('h14') ||
    normalized.includes('tile')
  ) {
    return { kind: 'top', key: 'handpieceTileIcon' };
  }
  if (
    normalized.includes('pulse') ||
    normalized.includes('msp') ||
    normalized.includes('ssp') ||
    normalized.includes('qsp')
  ) {
    return { kind: 'top', key: 'pulseTileIcon' };
  }

  for (const entry of CATEGORY_FILENAME_KEYWORDS) {
    if (entry.keywords.some((kw) => normalized.includes(kw))) {
      return { kind: 'category', category: entry.category };
    }
  }

  return null;
}

