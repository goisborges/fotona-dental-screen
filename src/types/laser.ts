export type Wavelength = 'Er:YAG' | 'Nd:YAG';

export type ErYagPulseMode =
  | 'QSP'
  | 'USP'
  | 'SSP'
  | 'MSP'
  | 'SP'
  | 'LP'
  | 'VLP'
  | 'SMOOTH'
  | 'SSMOOTH'
  | 'ESTART'
  | 'SWEEPS'
  | 'R-SWEEPS';

export type NdYagPulseMode =
  | 'MSP'
  | 'SP'
  | 'LP'
  | 'VLP'
  | 'FRAC3'
  | 'VERSA'
  | 'PIANO'
  | 'PLLT'
  | 'QCW'
  | '15ms'
  | '25ms';

export type PulseMode = ErYagPulseMode | NdYagPulseMode;

export type RSweepsSize = 'Small' | 'Medium' | 'Large';
export type RSweepsFiber = 'Flat 300' | 'Flat 400' | 'Radial 400';
export type RSweepsDepth = 'Shallow' | 'Medium' | 'Deep';

export interface RSweepsConfig {
  arch: 'Up' | 'Lo';
  tooth: number; // 1–7
  side?: 'L' | 'R';
  size: RSweepsSize;
  fiber: RSweepsFiber;
  depth: RSweepsDepth;
}

export type ProtocolCategory =
  | 'CONSERVATIVE'
  | 'DESENSITIZATION'
  | 'PERIODONTICS'
  | 'ENDODONTICS'
  | 'CERAMIC DEBONDING'
  | 'ORAL SURGERY'
  | 'IMPLANTOLOGY'
  | 'DENTAL AESTHETIC'
  | 'COMFORTLASE'
  | 'NIGHTLASE'
  | 'FACIAL AESTHETICS'
  | 'NASELASE'
  | 'EXPERT'
  | 'CUSTOM';

export type EnergyDisplayMetric = 'mJ' | 'mW' | 'W' | 'J/cm2' | 'W/cm2';

export interface HandpieceSpec {
  id: string;
  shortCode: string;
  name: string;
  wavelength: Wavelength;
  spotDiameterMm: number;
  availableSpotSizesMm?: number[];
  type: 'Non-contact' | 'Fiber-tip' | 'Scanner / Patterned' | 'Collimated / PBM';
  tipLengthOrNote: string;
  defaultMetric?: EnergyDisplayMetric;
}

export interface LaserSettings {
  wavelength: Wavelength;
  pulseMode: PulseMode;
  energyMj: number;
  minEnergyMj?: number;
  maxEnergyMj?: number;
  scaleMaxEnergyMj?: number;
  powerW: number;
  minPowerW?: number;
  maxPowerW?: number;
  scaleMaxPowerW?: number;
  centerDialMetric?: EnergyDisplayMetric;
  fluenceJcm2?: number;
  minFluenceJcm2?: number;
  maxFluenceJcm2?: number;
  scaleMaxFluenceJcm2?: number;
  irradianceWcm2?: number;
  minIrradianceWcm2?: number;
  maxIrradianceWcm2?: number;
  scaleMaxIrradianceWcm2?: number;
  maxPowerMw?: number;
  midPowerMw?: number;
  dualPulse?: boolean;
  frequencyHz: number;
  maxFrequencyHz?: number;
  timerSec: number;
  timerEnabled?: boolean;
  waterLevel: number;     // 0–9 (or 0–10 in Endo)
  airLevel: number;       // 0–9 (or 0–10 in Endo)
  maxSprayLevel?: number;
  sprayEnabled?: boolean;
  airEnabled?: boolean;
  waterEnabled?: boolean;
  aimingBeam: number;     // 0–5
  handpieceId: string;
  spotDiameterMm?: number;
  tipDiameterUm?: number;
  sweepsMode?: 'Auto-SWEEPS' | 'X-SWEEPS';
  rSweepsConfig?: RSweepsConfig;
  smoothPulses?: number;
  subpulseLabel?: string;
  classicTopCategory?: string;
  classicSubCategory?: string;
  classicCategoryIconId?: number;
  classicEffectIndex?: number;
  classicMaxPulseTag?: boolean;
  classicDelayRaw?: number;
}

export interface TwinLightStep {
  stepNumber: 1 | 2;
  label: string;
  settings: LaserSettings;
}

export interface ProtocolStep {
  stepNumber: number;
  label: string;
  settings: LaserSettings;
  allowedHandpieceIds?: string[];
}

export interface LaserProtocol {
  id: string;
  name: string;
  category: ProtocolCategory;
  indication: string;
  clinicalNote: string;
  settings: LaserSettings;
  allowedHandpieceIds?: string[];
  steps?: ProtocolStep[];
  twinLightSecondStep?: TwinLightStep;
  isCustom?: boolean;
  classicTopCategory?: string;
  classicTopIconId?: number;
  classicSubCategory?: string;
  classicSubIconId?: number;
  classicSourceOrder?: number;
  classicProcedureIndex?: number;
}

export interface DriveFolderCollection {
  id: string;
  label: string;
  folderId: string;
  isDefault?: boolean;
}

export interface DriveImageFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  blobUrl?: string;
  folderId?: string;
  folderLabel?: string;
}

export interface SavedScreenshotPreset {
  fileId: string;
  fileName: string;
  label: string;
  notes: string;
  settings: LaserSettings;
}

export type ExportLayout = 'annotated-slide' | 'console-only' | 'split-comparison';

export interface TeachingSlide {
  id: string;
  title: string;
  presenter: string;
  courseName: string;
  clinicalNotes: string;
  layout: ExportLayout;
  settings: LaserSettings;
  protocolName: string;
  protocolCategory: string;
  createdAt: string;
  dataUrl: string;
}

export type SystemSettingsTab =
  | 'general'
  | 'device-maint'
  | 'user-settings'
  | 'device-settings'
  | 'pulse-counters'
  | 'system-logs'
  | 'export-import'
  | 'device-info';

export type StartupMediaOption = "Don't show on startup" | 'Show on startup';

export type ErbiumDisplayMode = 'Display Power' | 'Display Energy';

export interface SystemSettings {
  dateStr: string; // MM/DD/YYYY
  timeStr: string; // HH:MM (24h)
  soundVolume: number; // 0-100
  brightness: number; // 0-100
  presentationVideo: StartupMediaOption;
  tutorial: StartupMediaOption;
  welcomeScreen: boolean;
  isLocked: boolean;
  configurationCode: string;
  licenseCode: string;
  erbiumPointerIntensity: number; // 0-100
  erbiumDisplayMode: ErbiumDisplayMode;
  standbyTimeout: string; // e.g. '2:00' or '---'
  sleepTimeout: string; // e.g. '---' or '15:00'
  // LightWalker Max manual settings (118660 OM LW Max CE ENG 1)
  sessionTitle?: string;
  userName?: string;
  editMode?: boolean;
  autoSelect?: boolean;
  liveTreatmentInfo?: boolean;
  emissionSound?: string; // e.g. 'Sound 1'
  sprayWaterTempC?: number; // °C
  sprayFlowOffsetPct?: number; // %
  lowPowerMode?: boolean;
}

export type GuiPlatformId = 'android' | 'windows-classic';

export interface GuiPlatformSpec {
  id: GuiPlatformId;
  name: string;
  shortLabel: string;
  description: string;
}

export type LaserModelId =
  | 'skypulse'
  | 'lightwalker-ii'
  | 'lightwalker-max'
  | 'lightwalker-ne';

export interface LaserModelProfile {
  id: LaserModelId;
  guiPlatform: GuiPlatformId;
  name: string;
  screenTitle: string;
  bezelTitle: string;
  subtitle: string;
  description: string;
  wavelengths: Wavelength[];
  erPulseModes: PulseMode[];
  ndPulseModes: PulseMode[];
  maxPowerErW: number;
  maxPowerNdW: number;
  maxEnergyErMj: number;
  maxEnergyNdMj: number;
  maxFrequencyErHz: number;
  maxFrequencyNdHz: number;
  compatibleHandpieceIds: string[];
  categories: ProtocolCategory[];
}

export type LahaModuleId =
  | 'module-1'
  | 'module-2'
  | 'module-3'
  | 'module-4'
  | 'module-5'
  | 'module-6'
  | 'special';

export type SpeakerPresetScope = 'cloud' | 'local';

export interface SpeakerPreset {
  id: string;
  modelId: LaserModelId;
  moduleId: LahaModuleId;
  moduleLabel: string;
  category: string;
  title: string;
  speakerName: string;
  speakerCredentials?: string;
  indication: string;
  clinicalNotes: string;
  baseProtocolId: string;
  baseProtocolName: string;
  isPublished: boolean;
  settings: LaserSettings;
  secondStepLabel?: string;
  secondStepSettings?: LaserSettings;
  sourceScope: SpeakerPresetScope;
  createdAt?: string;
  updatedAt?: string;
  createdByUid?: string;
  updatedByUid?: string;
}
