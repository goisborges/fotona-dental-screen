import {
  EnergyDisplayMetric,
  HandpieceSpec,
  LaserProtocol,
  LaserSettings,
  ProtocolCategory,
  PulseMode,
  RSweepsConfig,
  Wavelength,
} from '../types/laser';

export const HANDPIECES: HandpieceSpec[] = [
  {
    id: 'H02',
    shortCode: 'H02',
    name: 'H02 Tipless (0.9 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 0.9,
    type: 'Non-contact',
    defaultMetric: 'mJ',
    tipLengthOrNote: '90° tipless non-contact Er:YAG handpiece (HC02-N, 0.9 mm focal spot)',
  },
  {
    id: 'H14',
    shortCode: 'H14',
    name: 'H14 Fiber Tip (0.6 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 0.6,
    type: 'Fiber-tip',
    defaultMetric: 'mJ',
    tipLengthOrNote: '90° fiber-tip Er:YAG handpiece (HC14-N) with interchangeable 600 µm / 400 µm tips',
  },
  {
    id: 'H14-N',
    shortCode: 'H14-N',
    name: 'H14-N Endodontic (0.4 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 0.4,
    type: 'Fiber-tip',
    defaultMetric: 'mJ',
    tipLengthOrNote: '90° Er:YAG endodontic handpiece (HC14-N) with Flat 300 / Flat 400 / Radial 400 tip',
  },
  {
    id: 'SWEEPS',
    shortCode: 'H14',
    name: 'H14 / SWEEPS 400 µm',
    wavelength: 'Er:YAG',
    spotDiameterMm: 0.4,
    type: 'Fiber-tip',
    defaultMetric: 'mJ',
    tipLengthOrNote: 'SWEEPS® / PIPS® photoacoustic endodontic irrigation tip',
  },
  {
    id: 'R15-N',
    shortCode: 'R15',
    name: 'R15 Collimated (3 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 3.0,
    type: 'Non-contact',
    defaultMetric: 'J/cm2',
    tipLengthOrNote: '3 mm collimated straight Er:YAG handpiece (fluence in J/cm²) for oral & dermatologic ablation',
  },
  {
    id: 'R16-N',
    shortCode: 'R16',
    name: 'R16 Collimated (7 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 7.0,
    type: 'Non-contact',
    defaultMetric: 'J/cm2',
    tipLengthOrNote: '7 mm collimated straight Er:YAG handpiece (fluence in J/cm²) for full peel & resurfacing',
  },
  {
    id: 'R16-LA',
    shortCode: 'R16-LA',
    name: 'R16-LA Intraoral (7 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 7.0,
    type: 'Non-contact',
    defaultMetric: 'J/cm2',
    tipLengthOrNote: '7 mm angled intraoral collimated Er:YAG handpiece (fluence in J/cm²) for SmoothLiftin™',
  },
  {
    id: 'R17-N',
    shortCode: 'R17',
    name: 'R17 TouchWhite™ (5 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 5.0,
    type: 'Non-contact',
    defaultMetric: 'mJ',
    tipLengthOrNote: '5 mm collimated non-contact Er:YAG handpiece dedicated to TouchWhite™ bleaching gel activation',
  },
  {
    id: 'PS04',
    shortCode: 'PS04',
    name: 'PS04 Pixelated (7 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 7.0,
    type: 'Scanner / Patterned',
    defaultMetric: 'J/cm2',
    tipLengthOrNote: '7 mm non-contact pixelated Er:YAG handpiece (fluence in J/cm²) for NightLase® & SMOOTH protocols',
  },
  {
    id: 'PS03',
    shortCode: 'PS03',
    name: 'PS03 Pixelated (7 mm)',
    wavelength: 'Er:YAG',
    spotDiameterMm: 7.0,
    type: 'Scanner / Patterned',
    defaultMetric: 'J/cm2',
    tipLengthOrNote: '7 mm pixelated Er:YAG handpiece (fluence in J/cm²) for NightLase®, SmoothLase® & resurfacing',
  },
  {
    id: 'R11',
    shortCode: 'R11',
    name: 'R11 Aesthetic Er:YAG',
    wavelength: 'Er:YAG',
    spotDiameterMm: 5.0,
    type: 'Scanner / Patterned',
    defaultMetric: 'mJ',
    tipLengthOrNote: 'Variable spot aesthetic Er:YAG handpiece for facial peels & resurfacing',
  },
  {
    id: 'R21',
    shortCode: 'R21',
    name: 'R21 Fiber (300 µm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 0.3,
    type: 'Fiber-tip',
    defaultMetric: 'W',
    tipLengthOrNote: 'Flexible 300 µm Nd:YAG optical fiber (R21-C3/300) outputting average power (W) for perio & surgery',
  },
  {
    id: 'MarcCo-S',
    shortCode: 'MarcCo S',
    name: 'MarcCo S (10 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 10.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W/cm2',
    tipLengthOrNote: '10 mm collimated flat-top Nd:YAG handpiece (irradiance in W/cm²) for intraoral ComfortLase™ PBM',
  },
  {
    id: 'MarcCo-S-LA',
    shortCode: 'MarcCo S-LA',
    name: 'MarcCo S-LA (10 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 10.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W/cm2',
    tipLengthOrNote: '10 mm angled collimated flat-top Nd:YAG handpiece (irradiance in W/cm²) for posterior ComfortLase™ PBM',
  },
  {
    id: 'MarcCo-M',
    shortCode: 'MarcCo M',
    name: 'MarcCo M (24 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 24.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W/cm2',
    tipLengthOrNote: '24 mm collimated flat-top Nd:YAG handpiece (irradiance in W/cm²) for TMJ & facial ComfortLase™ PBM',
  },
  {
    id: 'MarcCo-L',
    shortCode: 'MarcCo L',
    name: 'MarcCo L (43 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 43.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W/cm2',
    tipLengthOrNote: '43 mm collimated flat-top Nd:YAG handpiece (irradiance in W/cm²) for broad ComfortLase™ PBM therapy',
  },
  {
    id: 'R24',
    shortCode: 'R24',
    name: 'R24 Genova (10 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 10.0,
    type: 'Collimated / PBM',
    defaultMetric: 'W/cm2',
    tipLengthOrNote: '10 mm collimated flat-top handpiece for ComfortLase™ PBM, TMJ & pain therapy',
  },
  {
    id: 'R30A',
    shortCode: 'R30A',
    name: 'R30A Variable Spot (2–8 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 4.0,
    availableSpotSizesMm: [2, 3, 4, 5, 6, 8],
    type: 'Non-contact',
    defaultMetric: 'J/cm2',
    tipLengthOrNote: 'Variable 2–8 mm spot Nd:YAG handpiece (fluence in J/cm²) for vascular lesions, acne & hair removal',
  },
  {
    id: 'R30',
    shortCode: 'R30',
    name: 'R30 Aesthetic Nd:YAG (4 mm)',
    wavelength: 'Nd:YAG',
    spotDiameterMm: 4.0,
    availableSpotSizesMm: [2, 3, 4, 5, 6, 8],
    type: 'Non-contact',
    defaultMetric: 'J/cm2',
    tipLengthOrNote: '4–6 mm spot Nd:YAG handpiece (fluence in J/cm²) for vascular lesions, acne & hair removal',
  },
];

export interface PulseModeMeta {
  mode: PulseMode;
  wavelengths: Wavelength[];
  durationLabel: string;
  durationUs: number;
  ablationRatio: number;
  coagulationRatio: number;
  thermalZoneUm: number;
  photoacousticRatio: number;
  summary: string;
}

export const PULSE_MODES: Record<PulseMode, PulseModeMeta> = {
  QSP: {
    mode: 'QSP',
    wavelengths: ['Er:YAG'],
    durationLabel: '5 × 50 µs (600 µs)',
    durationUs: 600,
    ablationRatio: 96,
    coagulationRatio: 8,
    thermalZoneUm: 5,
    photoacousticRatio: 45,
    summary: 'Quantum Square Pulse divides energy into 5 micropulses to bypass the debris cloud for maximal precision.',
  },
  USP: {
    mode: 'USP',
    wavelengths: ['Er:YAG'],
    durationLabel: '25 µs',
    durationUs: 25,
    ablationRatio: 94,
    coagulationRatio: 6,
    thermalZoneUm: 5,
    photoacousticRatio: 94,
    summary: 'Ultra Short Pulse delivers ultra-fast 25 µs peak power for minimal thermal diffusion and high-efficiency cavitation.',
  },
  SSP: {
    mode: 'SSP',
    wavelengths: ['Er:YAG'],
    durationLabel: '50 µs',
    durationUs: 50,
    ablationRatio: 92,
    coagulationRatio: 10,
    thermalZoneUm: 8,
    photoacousticRatio: 78,
    summary: 'Super Short Pulse delivers high peak power in 50 µs for cold ablation, debonding, and PIPS® streaming.',
  },
  MSP: {
    mode: 'MSP',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    durationLabel: '100 µs',
    durationUs: 100,
    ablationRatio: 82,
    coagulationRatio: 24,
    thermalZoneUm: 15,
    photoacousticRatio: 52,
    summary: 'Medium Short Pulse balances efficient conservative hard-tissue cutting with controlled surface interaction.',
  },
  SP: {
    mode: 'SP',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    durationLabel: '300 µs',
    durationUs: 300,
    ablationRatio: 64,
    coagulationRatio: 48,
    thermalZoneUm: 30,
    photoacousticRatio: 30,
    summary: 'Short Pulse introduces moderate thermal coupling alongside cutting for soft-tissue incisions with hemostasis.',
  },
  LP: {
    mode: 'LP',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    durationLabel: '600 µs',
    durationUs: 600,
    ablationRatio: 42,
    coagulationRatio: 72,
    thermalZoneUm: 65,
    photoacousticRatio: 15,
    summary: 'Long Pulse emphasizes thermal coagulation and hemostatic sealing during vascular soft-tissue surgery.',
  },
  VLP: {
    mode: 'VLP',
    wavelengths: ['Er:YAG', 'Nd:YAG'],
    durationLabel: '1000 µs',
    durationUs: 1000,
    ablationRatio: 26,
    coagulationRatio: 88,
    thermalZoneUm: 110,
    photoacousticRatio: 8,
    summary: 'Very Long Pulse maximizes deep thermal coagulation, vessel sealing, and sub-ablative tissue warming.',
  },
  SMOOTH: {
    mode: 'SMOOTH',
    wavelengths: ['Er:YAG'],
    durationLabel: '250 ms train',
    durationUs: 250000,
    ablationRatio: 0,
    coagulationRatio: 38,
    thermalZoneUm: 250,
    photoacousticRatio: 0,
    summary: 'Non-ablative Er:YAG sub-threshold pulse train producing controlled mucosal/collagen remodeling without ablation.',
  },
  SWEEPS: {
    mode: 'SWEEPS',
    wavelengths: ['Er:YAG'],
    durationLabel: 'Dual 25 µs sync',
    durationUs: 25,
    ablationRatio: 18,
    coagulationRatio: 0,
    thermalZoneUm: 2,
    photoacousticRatio: 100,
    summary: 'AutoSWEEPS automatically varies dual-pulse delay to amplify shockwave cavitation in any canal geometry.',
  },
  'R-SWEEPS': {
    mode: 'R-SWEEPS',
    wavelengths: ['Er:YAG'],
    durationLabel: 'Dual Resonant',
    durationUs: 25,
    ablationRatio: 16,
    coagulationRatio: 0,
    thermalZoneUm: 2,
    photoacousticRatio: 100,
    summary: 'Resonant SWEEPS tailors dual-pulse timing to tooth group, canal size, fiber tip, and placement depth.',
  },
  PIANO: {
    mode: 'PIANO',
    wavelengths: ['Nd:YAG'],
    durationLabel: '0.3–5.0 s',
    durationUs: 500000,
    ablationRatio: 0,
    coagulationRatio: 65,
    thermalZoneUm: 800,
    photoacousticRatio: 0,
    summary: 'Ultra-long homogeneous bulk heating pulse for ComfortLase™ photobiomodulation and deep tissue therapy.',
  },
  FRAC3: {
    mode: 'FRAC3',
    wavelengths: ['Nd:YAG'],
    durationLabel: '0.1–0.6 ms',
    durationUs: 300,
    ablationRatio: 12,
    coagulationRatio: 76,
    thermalZoneUm: 140,
    photoacousticRatio: 18,
    summary: 'Three-dimensional fractional Nd:YAG thermal micro-islands targeting sub-surface chromophores for facial aesthetics.',
  },
  '15ms': {
    mode: '15ms',
    wavelengths: ['Nd:YAG'],
    durationLabel: '15 ms',
    durationUs: 15000,
    ablationRatio: 0,
    coagulationRatio: 82,
    thermalZoneUm: 350,
    photoacousticRatio: 0,
    summary: '15 ms long-pulsed Nd:YAG profile for selective photothermolysis of fine telangiectasia, spider angiomas & hair follicles.',
  },
  '25ms': {
    mode: '25ms',
    wavelengths: ['Nd:YAG'],
    durationLabel: '25 ms',
    durationUs: 25000,
    ablationRatio: 0,
    coagulationRatio: 88,
    thermalZoneUm: 480,
    photoacousticRatio: 0,
    summary: '25 ms extended Nd:YAG vascular & dermal pulse for cherry angiomas, venous lakes, acne & skin rejuvenation.',
  },
  SSMOOTH: {
    mode: 'SSMOOTH',
    wavelengths: ['Er:YAG'],
    durationLabel: 'SuperSMOOTH MSP',
    durationUs: 100,
    ablationRatio: 0,
    coagulationRatio: 45,
    thermalZoneUm: 280,
    photoacousticRatio: 0,
    summary: 'Dual-stage non-ablative SuperSMOOTH™ Er:YAG pulse train delivering controlled dermal heating with secondary energy.',
  },
  ESTART: {
    mode: 'ESTART',
    wavelengths: ['Er:YAG'],
    durationLabel: 'HAIRestart 15',
    durationUs: 250000,
    ablationRatio: 0,
    coagulationRatio: 35,
    thermalZoneUm: 220,
    photoacousticRatio: 0,
    summary: 'Non-ablative HAIRestart® Er:YAG pulse mode engineered for gentle thermal stimulation of scalp hair follicles.',
  },
  VERSA: {
    mode: 'VERSA',
    wavelengths: ['Nd:YAG'],
    durationLabel: '7 / 15 / 25 ms',
    durationUs: 15000,
    ablationRatio: 0,
    coagulationRatio: 84,
    thermalZoneUm: 380,
    photoacousticRatio: 0,
    summary: 'Variable long-pulsed Nd:YAG mode (7, 15, or 25 ms) for selective hair removal, vascular lesions, acne & podiatry.',
  },
  PLLT: {
    mode: 'PLLT',
    wavelengths: ['Nd:YAG'],
    durationLabel: '0.1 ms train',
    durationUs: 100,
    ablationRatio: 0,
    coagulationRatio: 25,
    thermalZoneUm: 120,
    photoacousticRatio: 0,
    summary: 'Pulsed Low-Level Therapy (ComfortLase™) Nd:YAG mode using MarcCo flat-top handpieces for PBM and pain relief.',
  },
  QCW: {
    mode: 'QCW',
    wavelengths: ['Nd:YAG'],
    durationLabel: '0.6 ms QCW',
    durationUs: 600,
    ablationRatio: 35,
    coagulationRatio: 85,
    thermalZoneUm: 180,
    photoacousticRatio: 10,
    summary: 'Quasi-Continuous Wave Nd:YAG surgical mode for R27_C incision, excision, hemostasis & fibroma removal.',
  },
};

export const ER_YAG_MODES: PulseMode[] = [
  'QSP',
  'USP',
  'SSP',
  'MSP',
  'SP',
  'LP',
  'VLP',
  'SMOOTH',
  'SWEEPS',
  'R-SWEEPS',
];
export const ND_YAG_MODES: PulseMode[] = [
  'MSP',
  'SP',
  'LP',
  'VLP',
  'FRAC3',
  'PIANO',
  '15ms',
  '25ms',
];

export const LIGHTWALKER_CATEGORIES: ProtocolCategory[] = [
  'CONSERVATIVE',
  'DESENSITIZATION',
  'PERIODONTICS',
  'ENDODONTICS',
  'CERAMIC DEBONDING',
  'ORAL SURGERY',
  'IMPLANTOLOGY',
  'DENTAL AESTHETIC',
  'COMFORTLASE',
  'NIGHTLASE',
  'FACIAL AESTHETICS',
  'NASELASE',
  'EXPERT',
];

export const BUILT_IN_PROTOCOLS: LaserProtocol[] = [
  {
    "id": "cons-prep-enamel-filling",
    "name": "Prep Enamel Filling",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Prep Enamel Filling",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SSP, 300 mJ @ 30 Hz (9.00 W), Air 6 (ON) / Water 4 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SSP",
      "energyMj": 300,
      "powerW": 9.0,
      "frequencyHz": 30,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 4,
      "airLevel": 6,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-prep-dentin-caries",
    "name": "Prep Dentin Caries",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Prep Dentin Caries",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, MSP, 200 mJ @ 20 Hz (4.00 W), Air 4 (ON) / Water 4 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "MSP",
      "energyMj": 200,
      "powerW": 4.0,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 4,
      "airLevel": 4,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-prep-enamel-fast",
    "name": "Prep Enamel Fast",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Prep Enamel Fast",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, QSP, 600 mJ @ 10 Hz (6.00 W), Air 6 (ON) / Water 3 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 600,
      "powerW": 6.0,
      "frequencyHz": 10,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 3,
      "airLevel": 6,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 700,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-prep-dentin-fast",
    "name": "Prep Dentin Fast",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Prep Dentin Fast",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, QSP, 500 mJ @ 12 Hz (6.00 W), Air 6 (ON) / Water 3 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 500,
      "powerW": 6.0,
      "frequencyHz": 12,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 3,
      "airLevel": 6,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 600,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-prep-single-step",
    "name": "Prep Single Step",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Prep Single Step",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, QSP, 200 mJ @ 15 Hz (3.00 W), Air 4 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 200,
      "powerW": 3.0,
      "frequencyHz": 15,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 4,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-caries-profunda",
    "name": "Caries Profunda",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Caries Profunda",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SP, 150 mJ @ 10 Hz (1.50 W), Air 4 (ON) / Water 4 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SP",
      "energyMj": 150,
      "powerW": 1.5,
      "frequencyHz": 10,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 4,
      "airLevel": 4,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-fissure-sealing",
    "name": "Fissure Sealing",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Fissure Sealing",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, SSP, 100 mJ @ 20 Hz (2.00 W), Air 6 (ON) / Water 6 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SSP",
      "energyMj": 100,
      "powerW": 2.0,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 6,
      "airLevel": 6,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-surface-modification",
    "name": "Surface Modification",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Surface Modification",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, QSP, 120 mJ @ 15 Hz (1.80 W), Air 4 (ON) / Water 4 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 120,
      "powerW": 1.8,
      "frequencyHz": 15,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 4,
      "airLevel": 4,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-pulp-capping",
    "name": "Pulp Capping",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Pulp Capping",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SP, 40 mJ @ 10 Hz (0.40 W), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SP",
      "energyMj": 40,
      "powerW": 0.4,
      "frequencyHz": 10,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "cons-pulpotomy",
    "name": "Pulpotomy",
    "category": "CONSERVATIVE",
    "indication": "Conservative \u2014 Pulpotomy",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, VLP, 180 mJ @ 2 Hz (0.36 W), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "VLP",
      "energyMj": 180,
      "powerW": 0.36,
      "frequencyHz": 2,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "desens-cervical",
    "name": "Desensitization",
    "category": "DESENSITIZATION",
    "indication": "Desensitization \u2014 Desensitization",
    "clinicalNote": "2-step protocol (Nd:YAG (R21) \u2192 Er:YAG (H02)). Default: R21, SP, 1.00 W (100.0 mJ @ 10 Hz).",
    "allowedHandpieceIds": [
      "R21",
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "SP",
      "energyMj": 100.0,
      "powerW": 1.0,
      "frequencyHz": 10,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R21",
      "tipDiameterUm": 300,
      "centerDialMetric": "W",
      "minPowerW": 0.25,
      "maxPowerW": 10.0,
      "scaleMaxPowerW": 10.0,
      "maxEnergyMj": 300
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Nd:YAG (R21)",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "SP",
          "energyMj": 100.0,
          "powerW": 1.0,
          "frequencyHz": 10,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 2,
        "label": "Er:YAG (H02)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SP",
          "energyMj": 5,
          "powerW": 0.075,
          "frequencyHz": 15,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "H02",
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      }
    ]
  },
  {
    "id": "perio-periodontitis",
    "name": "Periodontitis",
    "category": "PERIODONTICS",
    "indication": "Periodontics \u2014 Periodontitis",
    "clinicalNote": "4-step protocol (1. Degranulation \u2192 2. Root Debridement \u2192 3. Fibrin Clot...). Default: R21, MSP, 2.00 W (100.0 mJ @ 20 Hz).",
    "allowedHandpieceIds": [
      "R21",
      "H14",
      "H02",
      "MarcCo-S",
      "R24"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 100.0,
      "powerW": 2.0,
      "frequencyHz": 20,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R21",
      "tipDiameterUm": 300,
      "centerDialMetric": "W",
      "minPowerW": 0.25,
      "maxPowerW": 10.0,
      "scaleMaxPowerW": 10.0,
      "maxEnergyMj": 300
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1. Degranulation",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 100.0,
          "powerW": 2.0,
          "frequencyHz": 20,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 2,
        "label": "2. Root Debridement",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 50,
          "powerW": 2.0,
          "frequencyHz": 40,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 5,
          "airLevel": 2,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 3,
        "label": "3. Fibrin Clot",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "VLP",
          "energyMj": 200.0,
          "powerW": 4.0,
          "frequencyHz": 20,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 4,
        "label": "4. PBM",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 47.1,
          "powerW": 0.471,
          "frequencyHz": 10,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": true,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "MarcCo-S",
          "centerDialMetric": "W/cm2",
          "irradianceWcm2": 0.6,
          "minIrradianceWcm2": 0.05,
          "maxIrradianceWcm2": 1.2,
          "scaleMaxIrradianceWcm2": 1.2,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "perio-gingivectomy",
    "name": "Gingivectomy",
    "category": "PERIODONTICS",
    "indication": "Periodontics \u2014 Gingivectomy",
    "clinicalNote": "2-step protocol (Er:YAG (H14) \u2192 Nd:YAG (R21)). Default: H14, QSP, 120 mJ @ 20 Hz (2.40 W).",
    "allowedHandpieceIds": [
      "H14",
      "H02",
      "R21"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 120,
      "powerW": 2.4,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 1,
      "airLevel": 1,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Er:YAG (H14)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "QSP",
          "energyMj": 120,
          "powerW": 2.4,
          "frequencyHz": 20,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 1,
          "airLevel": 1,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 2,
        "label": "Nd:YAG (R21)",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "SP",
          "energyMj": 80.0,
          "powerW": 4.0,
          "frequencyHz": 50,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "perio-deepithelization",
    "name": "Deepithelization",
    "category": "PERIODONTICS",
    "indication": "Periodontics \u2014 Deepithelization",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, SP, 80 mJ @ 20 Hz (1.60 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SP",
      "energyMj": 80,
      "powerW": 1.6,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "perio-frenulotomy",
    "name": "Frenulotomy",
    "category": "PERIODONTICS",
    "indication": "Periodontics \u2014 Frenulotomy",
    "clinicalNote": "2-step protocol (Er:YAG (H14) \u2192 Nd:YAG (R21)). Default: H14, VLP, 120 mJ @ 20 Hz (2.40 W).",
    "allowedHandpieceIds": [
      "H14",
      "H02",
      "R21"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "VLP",
      "energyMj": 120,
      "powerW": 2.4,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 1,
      "airLevel": 1,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Er:YAG (H14)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "VLP",
          "energyMj": 120,
          "powerW": 2.4,
          "frequencyHz": 20,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 1,
          "airLevel": 1,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 2,
        "label": "Nd:YAG (R21)",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "SP",
          "energyMj": 100.0,
          "powerW": 4.0,
          "frequencyHz": 40,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "perio-gingival-troughing",
    "name": "Gingival Troughing",
    "category": "PERIODONTICS",
    "indication": "Periodontics \u2014 Gingival Troughing",
    "clinicalNote": "2-step protocol (Er:YAG (H14) \u2192 Nd:YAG (R21)). Default: H14, QSP, 60 mJ @ 20 Hz (1.20 W).",
    "allowedHandpieceIds": [
      "H14",
      "H02",
      "R21"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 60,
      "powerW": 1.2,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 1,
      "airLevel": 1,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Er:YAG (H14)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "QSP",
          "energyMj": 60,
          "powerW": 1.2,
          "frequencyHz": 20,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 1,
          "airLevel": 1,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 2,
        "label": "Nd:YAG (R21)",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "SP",
          "energyMj": 100.0,
          "powerW": 3.0,
          "frequencyHz": 30,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "perio-gum-depigmentation",
    "name": "Gum Depigmentation",
    "category": "PERIODONTICS",
    "indication": "Periodontics \u2014 Gum Depigmentation",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SP, 100 mJ @ 20 Hz (2.00 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SP",
      "energyMj": 100,
      "powerW": 2.0,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "endo-ssp-irrigation",
    "name": "SSP Irrigation",
    "category": "ENDODONTICS",
    "indication": "Endodontics \u2014 SSP Irrigation",
    "clinicalNote": "LightWalker II preset: Er:YAG H14-N, SSP, 300 mW (20 mJ @ 15 Hz), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "H14-N",
      "H14",
      "SWEEPS"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SSP",
      "energyMj": 20,
      "powerW": 0.3,
      "frequencyHz": 15,
      "maxFrequencyHz": 20,
      "timerSec": 30,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "H14-N",
      "tipDiameterUm": 400,
      "maxSprayLevel": 10,
      "centerDialMetric": "mW",
      "maxEnergyMj": 40,
      "maxPowerMw": 600,
      "midPowerMw": 300
    }
  },
  {
    "id": "endo-usp-irrigation",
    "name": "USP Irrigation",
    "category": "ENDODONTICS",
    "indication": "Endodontics \u2014 USP Irrigation",
    "clinicalNote": "LightWalker II preset: Er:YAG H14-N, USP, 225 mW (15 mJ @ 15 Hz), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "H14-N",
      "H14",
      "SWEEPS"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "USP",
      "energyMj": 15,
      "powerW": 0.225,
      "frequencyHz": 15,
      "maxFrequencyHz": 20,
      "timerSec": 30,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "H14-N",
      "tipDiameterUm": 400,
      "maxSprayLevel": 10,
      "centerDialMetric": "mW",
      "maxEnergyMj": 40,
      "maxPowerMw": 600,
      "midPowerMw": 300
    }
  },
  {
    "id": "endo-autosweeps-irrigation",
    "name": "AutoSWEEPS Irrigation",
    "category": "ENDODONTICS",
    "indication": "Endodontics \u2014 AutoSWEEPS Irrigation",
    "clinicalNote": "LightWalker II preset: Er:YAG H14-N, SWEEPS, 600 mW (20 mJ @ 15 Hz), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "H14-N",
      "H14",
      "SWEEPS"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SWEEPS",
      "energyMj": 20,
      "powerW": 0.6,
      "frequencyHz": 15,
      "maxFrequencyHz": 20,
      "timerSec": 30,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "H14-N",
      "tipDiameterUm": 400,
      "maxSprayLevel": 10,
      "dualPulse": true,
      "sweepsMode": "Auto-SWEEPS",
      "centerDialMetric": "mW",
      "maxEnergyMj": 30,
      "maxPowerMw": 900,
      "midPowerMw": 600
    }
  },
  {
    "id": "endo-rsweeps-irrigation",
    "name": "R-SWEEPS Irrigation",
    "category": "ENDODONTICS",
    "indication": "Endodontics \u2014 R-SWEEPS Irrigation",
    "clinicalNote": "LightWalker II preset: Er:YAG H14-N, R-SWEEPS, 450 mW (15 mJ @ 15 Hz), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "H14-N",
      "H14",
      "SWEEPS"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "R-SWEEPS",
      "energyMj": 15,
      "powerW": 0.45,
      "frequencyHz": 15,
      "maxFrequencyHz": 20,
      "timerSec": 30,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "H14-N",
      "tipDiameterUm": 400,
      "maxSprayLevel": 10,
      "dualPulse": true,
      "rSweepsConfig": {
        "arch": "Up",
        "tooth": 1,
        "size": "Medium",
        "fiber": "Flat 400",
        "depth": "Medium"
      },
      "centerDialMetric": "mW",
      "maxEnergyMj": 30,
      "maxPowerMw": 900,
      "midPowerMw": 600
    }
  },
  {
    "id": "debond-orthodontic-bracket",
    "name": "Brackets Debonding",
    "category": "CERAMIC DEBONDING",
    "indication": "Ceramic Debonding \u2014 Brackets Debonding",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SSP, 200 mJ @ 2 Hz (0.40 W), Air 1 (ON) / Water 1 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SSP",
      "energyMj": 200,
      "powerW": 0.4,
      "frequencyHz": 2,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 1,
      "airLevel": 1,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "debond-porcelain-veneer",
    "name": "Veneers Removal",
    "category": "CERAMIC DEBONDING",
    "indication": "Ceramic Debonding \u2014 Veneers Removal",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SSP, 140 mJ @ 10 Hz (1.40 W), Air 1 (ON) / Water 1 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SSP",
      "energyMj": 140,
      "powerW": 1.4,
      "frequencyHz": 10,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 1,
      "airLevel": 1,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "debond-lisi-crown",
    "name": "LiSi Crown Removal",
    "category": "CERAMIC DEBONDING",
    "indication": "Ceramic Debonding \u2014 LiSi Crown Removal",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SSP, 160 mJ @ 15 Hz (2.40 W), Air 1 (ON) / Water 1 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SSP",
      "energyMj": 160,
      "powerW": 2.4,
      "frequencyHz": 15,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 1,
      "airLevel": 1,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "debond-zirconium-crown",
    "name": "Zirconium Crown Removal",
    "category": "CERAMIC DEBONDING",
    "indication": "Ceramic Debonding \u2014 Zirconium Crown Removal",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SSP, 200 mJ @ 15 Hz (3.00 W), Air 1 (ON) / Water 1 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SSP",
      "energyMj": 200,
      "powerW": 3.0,
      "frequencyHz": 15,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 1,
      "airLevel": 1,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "oral-s-oral-lesions-ablation",
    "name": "Oral Lesions Ablation",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Oral Lesions Ablation",
    "clinicalNote": "2-step protocol (Oral Lesions Ablation, R15 \u2192 Oral Lesions Ablation, H14). Default: R15-N, SP, 4.0 J/cm\u00b2 @ 5 Hz.",
    "allowedHandpieceIds": [
      "R15-N",
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SP",
      "energyMj": 282.7,
      "powerW": 1.414,
      "frequencyHz": 5,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "R15-N",
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 4.0,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Oral Lesions Ablation, R15",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SP",
          "energyMj": 282.7,
          "powerW": 1.414,
          "frequencyHz": 5,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "R15-N",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 4.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 2,
        "label": "Oral Lesions Ablation, H14",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "LP",
          "energyMj": 150,
          "powerW": 2.25,
          "frequencyHz": 15,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 2,
          "airLevel": 2,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      }
    ]
  },
  {
    "id": "surg-fibroma",
    "name": "Fibromae Removal",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Fibromae Removal",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, LP, 150 mJ @ 15 Hz (2.25 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "LP",
      "energyMj": 150,
      "powerW": 2.25,
      "frequencyHz": 15,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "oral-s-herpes",
    "name": "Herpes",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Herpes",
    "clinicalNote": "LightWalker II preset: Nd:YAG R21, MSP, 1.50 W (75.0 mJ @ 20 Hz), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "R21"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 75.0,
      "powerW": 1.5,
      "frequencyHz": 20,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R21",
      "tipDiameterUm": 300,
      "centerDialMetric": "W",
      "minPowerW": 0.25,
      "maxPowerW": 10.0,
      "scaleMaxPowerW": 10.0,
      "maxEnergyMj": 300
    }
  },
  {
    "id": "oral-s-aphtae",
    "name": "Aphtae",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Aphtae",
    "clinicalNote": "LightWalker II preset: Nd:YAG R21, MSP, 1.50 W (75.0 mJ @ 20 Hz), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "R21"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 75.0,
      "powerW": 1.5,
      "frequencyHz": 20,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R21",
      "tipDiameterUm": 300,
      "centerDialMetric": "W",
      "minPowerW": 0.25,
      "maxPowerW": 10.0,
      "scaleMaxPowerW": 10.0,
      "maxEnergyMj": 300
    }
  },
  {
    "id": "oral-s-hemangioma-removal",
    "name": "Hemangioma Removal",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Hemangioma Removal",
    "clinicalNote": "LightWalker II preset: Nd:YAG R21, SP, 5.00 W (50.0 mJ @ 100 Hz), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "R21"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "SP",
      "energyMj": 50.0,
      "powerW": 5.0,
      "frequencyHz": 100,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R21",
      "tipDiameterUm": 300,
      "centerDialMetric": "W",
      "minPowerW": 0.25,
      "maxPowerW": 10.0,
      "scaleMaxPowerW": 10.0,
      "maxEnergyMj": 300
    }
  },
  {
    "id": "oral-s-incision",
    "name": "Incision",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Incision",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, QSP, 120 mJ @ 20 Hz (2.40 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 120,
      "powerW": 2.4,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "oral-s-apicectomy",
    "name": "Apicectomy",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Apicectomy",
    "clinicalNote": "5-step protocol (1. Incision \u2192 2. Bone Resection \u2192 3. Root Resection...). Default: H14, QSP, 120 mJ @ 20 Hz (2.40 W).",
    "allowedHandpieceIds": [
      "H14",
      "H02",
      "H14-N",
      "MarcCo-S",
      "R24"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 120,
      "powerW": 2.4,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1. Incision",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "QSP",
          "energyMj": 120,
          "powerW": 2.4,
          "frequencyHz": 20,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 2,
          "airLevel": 2,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 2,
        "label": "2. Bone Resection",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 250,
          "powerW": 5.0,
          "frequencyHz": 20,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 6,
          "airLevel": 4,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 3,
        "label": "3. Root Resection",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "QSP",
          "energyMj": 200,
          "powerW": 3.0,
          "frequencyHz": 15,
          "maxFrequencyHz": 50,
          "timerSec": 30,
          "timerEnabled": true,
          "waterLevel": 2,
          "airLevel": 2,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 4,
        "label": "4. AutoSWEEPS Irrigation",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SWEEPS",
          "energyMj": 20,
          "powerW": 0.6,
          "frequencyHz": 15,
          "maxFrequencyHz": 20,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "H14-N",
          "tipDiameterUm": 400,
          "maxSprayLevel": 10,
          "dualPulse": true,
          "sweepsMode": "Auto-SWEEPS",
          "centerDialMetric": "mW",
          "maxEnergyMj": 30,
          "maxPowerMw": 900,
          "midPowerMw": 600
        }
      },
      {
        "stepNumber": 5,
        "label": "5. PBM",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 47.1,
          "powerW": 0.471,
          "frequencyHz": 10,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 1,
          "airEnabled": true,
          "waterEnabled": false,
          "sprayEnabled": true,
          "aimingBeam": 3,
          "handpieceId": "MarcCo-S",
          "centerDialMetric": "W/cm2",
          "irradianceWcm2": 0.6,
          "minIrradianceWcm2": 0.05,
          "maxIrradianceWcm2": 1.2,
          "scaleMaxIrradianceWcm2": 1.2,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "surg-vestibuloplasty",
    "name": "Vestibuloplasty",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Vestibuloplasty",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, LP, 200 mJ @ 20 Hz (4.00 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "LP",
      "energyMj": 200,
      "powerW": 4.0,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "oral-s-operculectomy",
    "name": "Operculectomy",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Operculectomy",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, QSP, 120 mJ @ 20 Hz (2.40 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 120,
      "powerW": 2.4,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "oral-s-extraction-protocol",
    "name": "Extraction Protocol",
    "category": "ORAL SURGERY",
    "indication": "Oral Surgery \u2014 Extraction Protocol",
    "clinicalNote": "6-step protocol (1. Tooth/Bone Resection \u2192 2. Degranulation \u2192 3. AutoSWEEPS Irrigation...). Default: H14, QSP, 500 mJ @ 12 Hz (6.00 W).",
    "allowedHandpieceIds": [
      "H14",
      "H02",
      "H14-N",
      "R21"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 500,
      "powerW": 6.0,
      "frequencyHz": 12,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 4,
      "airLevel": 4,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 600,
      "scaleMaxEnergyMj": 700
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1. Tooth/Bone Resection",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "QSP",
          "energyMj": 500,
          "powerW": 6.0,
          "frequencyHz": 12,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 4,
          "airLevel": 4,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 600,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 2,
        "label": "2. Degranulation",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "LP",
          "energyMj": 150,
          "powerW": 2.25,
          "frequencyHz": 15,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": true,
          "waterLevel": 4,
          "airLevel": 4,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 3,
        "label": "3. AutoSWEEPS Irrigation",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SWEEPS",
          "energyMj": 20,
          "powerW": 0.6,
          "frequencyHz": 15,
          "maxFrequencyHz": 20,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "H14-N",
          "tipDiameterUm": 400,
          "maxSprayLevel": 10,
          "dualPulse": true,
          "sweepsMode": "Auto-SWEEPS",
          "centerDialMetric": "mW",
          "maxEnergyMj": 30,
          "maxPowerMw": 900,
          "midPowerMw": 600
        }
      },
      {
        "stepNumber": 4,
        "label": "4. Bone Disinfection",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 100.0,
          "powerW": 1.5,
          "frequencyHz": 15,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 5,
        "label": "5. Bleeding Stimulation",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "QSP",
          "energyMj": 120,
          "powerW": 1.8,
          "frequencyHz": 15,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 3,
          "airLevel": 3,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 6,
        "label": "6. Fibrin Clot",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "VLP",
          "energyMj": 200.0,
          "powerW": 4.0,
          "frequencyHz": 20,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "imp-uncovering",
    "name": "Implant Uncovering",
    "category": "IMPLANTOLOGY",
    "indication": "Implantology \u2014 Implant Uncovering",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, SP, 100 mJ @ 20 Hz (2.00 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SP",
      "energyMj": 100,
      "powerW": 2.0,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "imp-periimplantitis",
    "name": "Periimplantitis",
    "category": "IMPLANTOLOGY",
    "indication": "Implantology \u2014 Periimplantitis",
    "clinicalNote": "5-step protocol (1. Degranulation \u2192 2. Implant Clean \u2192 3. Bone Degranulation...). Default: H14, LP, 160 mJ @ 10 Hz (1.60 W).",
    "allowedHandpieceIds": [
      "H14",
      "H02",
      "R21",
      "MarcCo-S",
      "R24"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "LP",
      "energyMj": 160,
      "powerW": 1.6,
      "frequencyHz": 10,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 4,
      "airLevel": 3,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1. Degranulation",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "LP",
          "energyMj": 160,
          "powerW": 1.6,
          "frequencyHz": 10,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 4,
          "airLevel": 3,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 2,
        "label": "2. Implant Clean",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "QSP",
          "energyMj": 120,
          "powerW": 1.2,
          "frequencyHz": 10,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 4,
          "airLevel": 3,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 3,
        "label": "3. Bone Degranulation",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 160,
          "powerW": 2.4,
          "frequencyHz": 15,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": true,
          "waterLevel": 4,
          "airLevel": 4,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 4,
        "label": "4. Bone Disinfection",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 100.0,
          "powerW": 1.5,
          "frequencyHz": 15,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R21",
          "tipDiameterUm": 300,
          "centerDialMetric": "W",
          "minPowerW": 0.25,
          "maxPowerW": 10.0,
          "scaleMaxPowerW": 10.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 5,
        "label": "5. PBM",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 47.1,
          "powerW": 0.471,
          "frequencyHz": 10,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "MarcCo-S",
          "centerDialMetric": "W/cm2",
          "irradianceWcm2": 0.6,
          "minIrradianceWcm2": 0.05,
          "maxIrradianceWcm2": 1.2,
          "scaleMaxIrradianceWcm2": 1.2,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "daes-touchwhite",
    "name": "TouchWhite",
    "category": "DENTAL AESTHETIC",
    "indication": "Dental Aesthetic \u2014 TouchWhite",
    "clinicalNote": "LightWalker II preset: Er:YAG R17-N, VLP, 40 mJ @ 10 Hz (0.40 W), Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "R17-N"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "VLP",
      "energyMj": 40,
      "powerW": 0.4,
      "frequencyHz": 10,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "R17-N",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 100,
      "scaleMaxEnergyMj": 200
    }
  },
  {
    "id": "dental-gingivectomy",
    "name": "Gingivectomy",
    "category": "DENTAL AESTHETIC",
    "indication": "Dental Aesthetic \u2014 Gingivectomy",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, QSP, 120 mJ @ 20 Hz (2.40 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 120,
      "powerW": 2.4,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "dental-gingivoplasty",
    "name": "Gingivoplasty",
    "category": "DENTAL AESTHETIC",
    "indication": "Dental Aesthetic \u2014 Gingivoplasty",
    "clinicalNote": "LightWalker II preset: Er:YAG H14, SP, 80 mJ @ 20 Hz (1.60 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SP",
      "energyMj": 80,
      "powerW": 1.6,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "dental-crown-lengthening",
    "name": "Crown Lengthening",
    "category": "DENTAL AESTHETIC",
    "indication": "Dental Aesthetic \u2014 Crown Lengthening",
    "clinicalNote": "2-step protocol (1. Gingivectomy \u2192 2. Bone Contouring). Default: H14, QSP, 120 mJ @ 20 Hz (2.40 W).",
    "allowedHandpieceIds": [
      "H14",
      "H02"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "QSP",
      "energyMj": 120,
      "powerW": 2.4,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1. Gingivectomy",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "QSP",
          "energyMj": 120,
          "powerW": 2.4,
          "frequencyHz": 20,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 2,
          "airLevel": 2,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 2,
        "label": "2. Bone Contouring",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 80,
          "powerW": 1.6,
          "frequencyHz": 20,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 1,
          "airLevel": 2,
          "airEnabled": true,
          "waterEnabled": true,
          "sprayEnabled": true,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      }
    ]
  },
  {
    "id": "dental-gum-depigmentation",
    "name": "Gum Depigmentation",
    "category": "DENTAL AESTHETIC",
    "indication": "Dental Aesthetic \u2014 Gum Depigmentation",
    "clinicalNote": "LightWalker II preset: Er:YAG H02, SP, 100 mJ @ 20 Hz (2.00 W), Air 2 (ON) / Water 2 (ON).",
    "allowedHandpieceIds": [
      "H02",
      "H14"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SP",
      "energyMj": 100,
      "powerW": 2.0,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 2,
      "airLevel": 2,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02",
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    }
  },
  {
    "id": "comfor-pbm-s",
    "name": "PBM S",
    "category": "COMFORTLASE",
    "indication": "Comfortlase \u2014 PBM S",
    "clinicalNote": "2-step protocol (PBM, MarC-S \u2192 PBM, MarC-S-LA). Default: MarcCo-S, MSP, 0.6 W/cm\u00b2 @ 10 Hz.",
    "allowedHandpieceIds": [
      "MarcCo-S",
      "R24",
      "MarcCo-S-LA",
      "MarcCo-M",
      "MarcCo-L"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 47.1,
      "powerW": 0.471,
      "frequencyHz": 10,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "MarcCo-S",
      "centerDialMetric": "W/cm2",
      "irradianceWcm2": 0.6,
      "minIrradianceWcm2": 0.05,
      "maxIrradianceWcm2": 1.2,
      "scaleMaxIrradianceWcm2": 1.2,
      "maxEnergyMj": 300
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "PBM, MarC-S",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 47.1,
          "powerW": 0.471,
          "frequencyHz": 10,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": true,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "MarcCo-S",
          "centerDialMetric": "W/cm2",
          "irradianceWcm2": 0.6,
          "minIrradianceWcm2": 0.05,
          "maxIrradianceWcm2": 1.2,
          "scaleMaxIrradianceWcm2": 1.2,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 2,
        "label": "PBM, MarC-S-LA",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 47.1,
          "powerW": 0.471,
          "frequencyHz": 10,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": true,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "MarcCo-S-LA",
          "centerDialMetric": "W/cm2",
          "irradianceWcm2": 0.6,
          "minIrradianceWcm2": 0.05,
          "maxIrradianceWcm2": 1.2,
          "scaleMaxIrradianceWcm2": 1.2,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "comfor-pbm-m",
    "name": "PBM M",
    "category": "COMFORTLASE",
    "indication": "Comfortlase \u2014 PBM M",
    "clinicalNote": "LightWalker II preset: Nd:YAG MarcCo-M, MSP, 0.2 W/cm\u00b2 @ 10 Hz, Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "MarcCo-M",
      "R24",
      "MarcCo-S",
      "MarcCo-S-LA",
      "MarcCo-L"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 90.5,
      "powerW": 0.905,
      "frequencyHz": 10,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "MarcCo-M",
      "centerDialMetric": "W/cm2",
      "irradianceWcm2": 0.2,
      "minIrradianceWcm2": 0.05,
      "maxIrradianceWcm2": 1.2,
      "scaleMaxIrradianceWcm2": 1.2,
      "maxEnergyMj": 300
    }
  },
  {
    "id": "comfor-pbm-l",
    "name": "PBM L",
    "category": "COMFORTLASE",
    "indication": "Comfortlase \u2014 PBM L",
    "clinicalNote": "LightWalker II preset: Nd:YAG MarcCo-L, MSP, 0.2 W/cm\u00b2 @ 10 Hz, Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "MarcCo-L",
      "R24",
      "MarcCo-S",
      "MarcCo-S-LA",
      "MarcCo-M"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 290.4,
      "powerW": 2.904,
      "frequencyHz": 10,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "MarcCo-L",
      "centerDialMetric": "W/cm2",
      "irradianceWcm2": 0.2,
      "minIrradianceWcm2": 0.05,
      "maxIrradianceWcm2": 1.2,
      "scaleMaxIrradianceWcm2": 1.2,
      "maxEnergyMj": 300
    }
  },
  {
    "id": "comfor-pain-management-s",
    "name": "Pain Management S",
    "category": "COMFORTLASE",
    "indication": "Comfortlase \u2014 Pain Management S",
    "clinicalNote": "2-step protocol (Pain Management, MarC-S \u2192 Pain Management, MarC-S-LA). Default: MarcCo-S, MSP, 1.8 W/cm\u00b2 @ 30 Hz.",
    "allowedHandpieceIds": [
      "MarcCo-S",
      "R24",
      "MarcCo-S-LA",
      "MarcCo-M",
      "MarcCo-L"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 47.1,
      "powerW": 1.414,
      "frequencyHz": 30,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "MarcCo-S",
      "centerDialMetric": "W/cm2",
      "irradianceWcm2": 1.8,
      "minIrradianceWcm2": 0.05,
      "maxIrradianceWcm2": 2.0,
      "scaleMaxIrradianceWcm2": 2.0,
      "maxEnergyMj": 300
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Pain Management, MarC-S",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 47.1,
          "powerW": 1.414,
          "frequencyHz": 30,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": true,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "MarcCo-S",
          "centerDialMetric": "W/cm2",
          "irradianceWcm2": 1.8,
          "minIrradianceWcm2": 0.05,
          "maxIrradianceWcm2": 2.0,
          "scaleMaxIrradianceWcm2": 2.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 2,
        "label": "Pain Management, MarC-S-LA",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "MSP",
          "energyMj": 47.1,
          "powerW": 1.414,
          "frequencyHz": 30,
          "maxFrequencyHz": 100,
          "timerSec": 60,
          "timerEnabled": true,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "MarcCo-S-LA",
          "centerDialMetric": "W/cm2",
          "irradianceWcm2": 1.8,
          "minIrradianceWcm2": 0.05,
          "maxIrradianceWcm2": 2.0,
          "scaleMaxIrradianceWcm2": 2.0,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "comfor-pain-management-m",
    "name": "Pain Management M",
    "category": "COMFORTLASE",
    "indication": "Comfortlase \u2014 Pain Management M",
    "clinicalNote": "LightWalker II preset: Nd:YAG MarcCo-M, MSP, 0.6 W/cm\u00b2 @ 30 Hz, Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "MarcCo-M",
      "R24",
      "MarcCo-S",
      "MarcCo-S-LA",
      "MarcCo-L"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 90.5,
      "powerW": 2.714,
      "frequencyHz": 30,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": true,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "MarcCo-M",
      "centerDialMetric": "W/cm2",
      "irradianceWcm2": 0.6,
      "minIrradianceWcm2": 0.05,
      "maxIrradianceWcm2": 1.2,
      "scaleMaxIrradianceWcm2": 1.2,
      "maxEnergyMj": 300
    }
  },
  {
    "id": "comfor-pain-management-l",
    "name": "Pain Management L",
    "category": "COMFORTLASE",
    "indication": "Comfortlase \u2014 Pain Management L",
    "clinicalNote": "LightWalker II preset: Nd:YAG MarcCo-L, MSP, 0.5 W/cm\u00b2 @ 60 Hz, Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "MarcCo-L",
      "R24",
      "MarcCo-S",
      "MarcCo-S-LA",
      "MarcCo-M"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "MSP",
      "energyMj": 121.0,
      "powerW": 7.261,
      "frequencyHz": 60,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "MarcCo-L",
      "centerDialMetric": "W/cm2",
      "irradianceWcm2": 0.5,
      "minIrradianceWcm2": 0.05,
      "maxIrradianceWcm2": 1.2,
      "scaleMaxIrradianceWcm2": 1.2,
      "maxEnergyMj": 300
    }
  },
  {
    "id": "nightl-er-yag-stacking",
    "name": "Er:YAG Stacking",
    "category": "NIGHTLASE",
    "indication": "Nightlase \u2014 Er:YAG Stacking",
    "clinicalNote": "1-step protocol (Stacking (3)). Default: PS04, SMOOTH, 9.0 J/cm\u00b2 @ 1.5 Hz.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SMOOTH",
      "energyMj": 3463.6,
      "powerW": 5.195,
      "frequencyHz": 1.5,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "PS04",
      "subpulseLabel": "SMOOTH 20",
      "smoothPulses": 4,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 9.0,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 12.0,
      "scaleMaxFluenceJcm2": 12.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Stacking (3)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 3463.6,
          "powerW": 5.195,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 9.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 12.0,
          "scaleMaxFluenceJcm2": 12.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "nightl-er-yag-brushing",
    "name": "Er:YAG Brushing",
    "category": "NIGHTLASE",
    "indication": "Nightlase \u2014 Er:YAG Brushing",
    "clinicalNote": "1-step protocol (Brushing). Default: PS04, LP, 1.8 J/cm\u00b2 @ 10 Hz.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "LP",
      "energyMj": 692.7,
      "powerW": 6.927,
      "frequencyHz": 10,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "PS04",
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 1.8,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Brushing",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "LP",
          "energyMj": 692.7,
          "powerW": 6.927,
          "frequencyHz": 10,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 1.8,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "facial-fotona3d",
    "name": "Fotona3D",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Fotona3D",
    "clinicalNote": "4-step protocol (1a. SmoothLiftin, PS04 \u2192 1b. SmoothLiftin, R16-LA \u2192 2. Nd:YAG Skin Rejuvenation...). Default: PS04, SMOOTH, 9.0 J/cm\u00b2 @ 1.5 Hz.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03",
      "R16-LA",
      "R30A",
      "R30"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SMOOTH",
      "energyMj": 3463.6,
      "powerW": 5.195,
      "frequencyHz": 1.5,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "PS04",
      "subpulseLabel": "SMOOTH 20",
      "smoothPulses": 4,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 9.0,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 12.0,
      "scaleMaxFluenceJcm2": 12.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1a. SmoothLiftin, PS04",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 3463.6,
          "powerW": 5.195,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 9.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 12.0,
          "scaleMaxFluenceJcm2": 12.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 2,
        "label": "1b. SmoothLiftin, R16-LA",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 769.7,
          "powerW": 1.155,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "R16-LA",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 2.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 3,
        "label": "2. Nd:YAG Skin Rejuvenation",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "25ms",
          "energyMj": 5890.5,
          "powerW": 5.89,
          "frequencyHz": 1,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R30A",
          "spotDiameterMm": 5,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 30.0,
          "minFluenceJcm2": 5.0,
          "maxFluenceJcm2": 60.0,
          "scaleMaxFluenceJcm2": 60.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 4,
        "label": "3. Ultra Light Peel",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 384.8,
          "powerW": 0.77,
          "frequencyHz": 2,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 1.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "facial-liplase",
    "name": "LipLase",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 LipLase",
    "clinicalNote": "3-step protocol (1a. Vermillion Zone, Brushing \u2192 1b. Vermillion Zone, Stacking (4) \u2192 2. Mucosal Border, Stacking (4)). Default: PS04, SMOOTH, 5.0 J/cm\u00b2 @ 2 Hz.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SMOOTH",
      "energyMj": 1924.2,
      "powerW": 3.848,
      "frequencyHz": 2,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "PS04",
      "subpulseLabel": "SMOOTH 20",
      "smoothPulses": 4,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 5.0,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1a. Vermillion Zone, Brushing",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 1924.2,
          "powerW": 3.848,
          "frequencyHz": 2,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 5.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 2,
        "label": "1b. Vermillion Zone, Stacking (4)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 1539.4,
          "powerW": 2.309,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 4.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 3,
        "label": "2. Mucosal Border, Stacking (4)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 3078.8,
          "powerW": 4.618,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 8.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "facial-smootheye",
    "name": "SmoothEye",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 SmoothEye",
    "clinicalNote": "2-step protocol (Brushing \u2192 Stacking (4)). Default: PS04, SMOOTH, 5.0 J/cm\u00b2 @ 2 Hz.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SMOOTH",
      "energyMj": 1924.2,
      "powerW": 3.848,
      "frequencyHz": 2,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "PS04",
      "subpulseLabel": "SMOOTH 20",
      "smoothPulses": 4,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 5.0,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Brushing",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 1924.2,
          "powerW": 3.848,
          "frequencyHz": 2,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 5.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 2,
        "label": "Stacking (4)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 1539.4,
          "powerW": 2.309,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 4.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "fa-vectorlift",
    "name": "VectorLift",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 VectorLift",
    "clinicalNote": "5-step protocol (1a. Forehead Brushing \u2192 1b. Forehead Hyperstacking (10) \u2192 2. Scalp Hyperstacking (10)...). Default: PS04, SMOOTH, 5.5 J/cm\u00b2 @ 2 Hz.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SMOOTH",
      "energyMj": 2116.6,
      "powerW": 4.233,
      "frequencyHz": 2,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "PS04",
      "subpulseLabel": "SMOOTH 20",
      "smoothPulses": 4,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 5.5,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1a. Forehead Brushing",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 2116.6,
          "powerW": 4.233,
          "frequencyHz": 2,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 5.5,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 2,
        "label": "1b. Forehead Hyperstacking (10)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 769.7,
          "powerW": 1.155,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 2.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 3,
        "label": "2. Scalp Hyperstacking (10)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 923.6,
          "powerW": 1.385,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 2.4,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 4,
        "label": "3a. Eyelid Brushing",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 1924.2,
          "powerW": 3.848,
          "frequencyHz": 2,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 5.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 5,
        "label": "3b. Eyelid Hyperstacking (10)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 654.2,
          "powerW": 0.981,
          "frequencyHz": 1.5,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 1.7,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "fa-hairestart",
    "name": "HAIRestart",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 HAIRestart",
    "clinicalNote": "1-step protocol (SMOOTH Brushing). Default: PS04, SMOOTH, 7.0 J/cm\u00b2 @ 2 Hz.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SMOOTH",
      "energyMj": 2693.9,
      "powerW": 5.388,
      "frequencyHz": 2,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "PS04",
      "subpulseLabel": "SMOOTH 20",
      "smoothPulses": 4,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 7.0,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "SMOOTH Brushing",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "SMOOTH",
          "energyMj": 2693.9,
          "powerW": 5.388,
          "frequencyHz": 2,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "subpulseLabel": "SMOOTH 20",
          "smoothPulses": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 7.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "fa-patterned-peel",
    "name": "Patterned Peel",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Patterned Peel",
    "clinicalNote": "2-step protocol (Superficial, Cold \u2192 Superficial, Hot). Default: PS04, MSP, 1.7 J/cm\u00b2 @ 2 Hz.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "MSP",
      "energyMj": 654.2,
      "powerW": 1.308,
      "frequencyHz": 2,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "PS04",
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 1.7,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Superficial, Cold",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 654.2,
          "powerW": 1.308,
          "frequencyHz": 2,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 1.7,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 2,
        "label": "Superficial, Hot",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "VLP",
          "energyMj": 923.6,
          "powerW": 1.847,
          "frequencyHz": 2,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "PS04",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 2.4,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "fa-full-peel",
    "name": "Full Peel",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Full Peel",
    "clinicalNote": "2-step protocol (Superficial, Cold \u2192 Superficial, Hot). Default: R16-N, MSP, 1.7 J/cm\u00b2 @ 2 Hz.",
    "allowedHandpieceIds": [
      "R16-N"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "MSP",
      "energyMj": 654.2,
      "powerW": 1.308,
      "frequencyHz": 2,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "R16-N",
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 1.7,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Superficial, Cold",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 654.2,
          "powerW": 1.308,
          "frequencyHz": 2,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "R16-N",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 1.7,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 2,
        "label": "Superficial, Hot",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "VLP",
          "energyMj": 923.6,
          "powerW": 1.847,
          "frequencyHz": 2,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "R16-N",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 2.4,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "fa-wrinkles-ablation",
    "name": "Wrinkles Ablation",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Wrinkles Ablation",
    "clinicalNote": "2-step protocol (1. Along The Wrinkle \u2192 2. Whole Area). Default: R15-N, MSP, 7.0 J/cm\u00b2 @ 2 Hz.",
    "allowedHandpieceIds": [
      "R15-N",
      "R16-N"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "MSP",
      "energyMj": 494.8,
      "powerW": 0.99,
      "frequencyHz": 2,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "R15-N",
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 7.0,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "maxEnergyMj": 450
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "1. Along The Wrinkle",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 494.8,
          "powerW": 0.99,
          "frequencyHz": 2,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "R15-N",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 7.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      },
      {
        "stepNumber": 2,
        "label": "2. Whole Area",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 654.2,
          "powerW": 1.308,
          "frequencyHz": 2,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "R16-N",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 1.7,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "fa-benign-lesions",
    "name": "Benign Lesions Ablation",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Benign Lesions Ablation",
    "clinicalNote": "2-step protocol (Small Lesions (1 mm) \u2192 Medium Lesions (3 mm)). Default: H14, MSP, 100 mJ @ 5 Hz (0.50 W).",
    "allowedHandpieceIds": [
      "H14",
      "H02",
      "R15-N"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "MSP",
      "energyMj": 100,
      "powerW": 0.5,
      "frequencyHz": 5,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 4,
      "handpieceId": "H14",
      "tipDiameterUm": 600,
      "centerDialMetric": "mJ",
      "minEnergyMj": 5,
      "maxEnergyMj": 450,
      "scaleMaxEnergyMj": 700
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Small Lesions (1 mm)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 100,
          "powerW": 0.5,
          "frequencyHz": 5,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "H14",
          "tipDiameterUm": 600,
          "centerDialMetric": "mJ",
          "minEnergyMj": 5,
          "maxEnergyMj": 450,
          "scaleMaxEnergyMj": 700
        }
      },
      {
        "stepNumber": 2,
        "label": "Medium Lesions (3 mm)",
        "settings": {
          "wavelength": "Er:YAG",
          "pulseMode": "MSP",
          "energyMj": 494.8,
          "powerW": 2.474,
          "frequencyHz": 5,
          "maxFrequencyHz": 50,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 4,
          "handpieceId": "R15-N",
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 7.0,
          "minFluenceJcm2": 0.5,
          "maxFluenceJcm2": 10.0,
          "scaleMaxFluenceJcm2": 10.0,
          "maxEnergyMj": 450
        }
      }
    ]
  },
  {
    "id": "fa-telangiectasia",
    "name": "Telangiectasia",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Telangiectasia",
    "clinicalNote": "LightWalker II preset: Nd:YAG R30A, 15ms, 160.0 J/cm\u00b2 @ 1 Hz, Air 0 (OFF) / Water 0 (OFF).",
    "allowedHandpieceIds": [
      "R30A",
      "R30"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "15ms",
      "energyMj": 5026.5,
      "powerW": 5.027,
      "frequencyHz": 1,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R30A",
      "spotDiameterMm": 2,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 160.0,
      "minFluenceJcm2": 5.0,
      "maxFluenceJcm2": 200.0,
      "scaleMaxFluenceJcm2": 200.0,
      "maxEnergyMj": 300
    }
  },
  {
    "id": "fa-vascular-lesions",
    "name": "Vascular Lesions",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Vascular Lesions",
    "clinicalNote": "3-step protocol (Cherry Angioma \u2192 Spider Angioma \u2192 Venous Lake). Default: R30A, 25ms, 140.0 J/cm\u00b2 @ 1 Hz.",
    "allowedHandpieceIds": [
      "R30A",
      "R30"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "25ms",
      "energyMj": 9896.0,
      "powerW": 9.896,
      "frequencyHz": 1,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R30A",
      "spotDiameterMm": 3,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 140.0,
      "minFluenceJcm2": 5.0,
      "maxFluenceJcm2": 200.0,
      "scaleMaxFluenceJcm2": 200.0,
      "maxEnergyMj": 300
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Cherry Angioma",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "25ms",
          "energyMj": 9896.0,
          "powerW": 9.896,
          "frequencyHz": 1,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R30A",
          "spotDiameterMm": 3,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 140.0,
          "minFluenceJcm2": 5.0,
          "maxFluenceJcm2": 200.0,
          "scaleMaxFluenceJcm2": 200.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 2,
        "label": "Spider Angioma",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "15ms",
          "energyMj": 4712.4,
          "powerW": 4.712,
          "frequencyHz": 1,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R30A",
          "spotDiameterMm": 2,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 150.0,
          "minFluenceJcm2": 5.0,
          "maxFluenceJcm2": 200.0,
          "scaleMaxFluenceJcm2": 200.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 3,
        "label": "Venous Lake",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "25ms",
          "energyMj": 8482.3,
          "powerW": 8.482,
          "frequencyHz": 1,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R30A",
          "spotDiameterMm": 3,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 120.0,
          "minFluenceJcm2": 5.0,
          "maxFluenceJcm2": 200.0,
          "scaleMaxFluenceJcm2": 200.0,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "fa-active-acne",
    "name": "Active Acne",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Active Acne",
    "clinicalNote": "2-step protocol (Skin Type I - III \u2192 Skin Type IV - VI). Default: R30A, 25ms, 30.0 J/cm\u00b2 @ 1 Hz.",
    "allowedHandpieceIds": [
      "R30A",
      "R30"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "25ms",
      "energyMj": 3769.9,
      "powerW": 3.77,
      "frequencyHz": 1,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R30A",
      "spotDiameterMm": 4,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 30.0,
      "minFluenceJcm2": 5.0,
      "maxFluenceJcm2": 60.0,
      "scaleMaxFluenceJcm2": 60.0,
      "maxEnergyMj": 300
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Skin Type I - III",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "25ms",
          "energyMj": 3769.9,
          "powerW": 3.77,
          "frequencyHz": 1,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R30A",
          "spotDiameterMm": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 30.0,
          "minFluenceJcm2": 5.0,
          "maxFluenceJcm2": 60.0,
          "scaleMaxFluenceJcm2": 60.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 2,
        "label": "Skin Type IV - VI",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "25ms",
          "energyMj": 2513.3,
          "powerW": 2.513,
          "frequencyHz": 1,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R30A",
          "spotDiameterMm": 4,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 20.0,
          "minFluenceJcm2": 5.0,
          "maxFluenceJcm2": 60.0,
          "scaleMaxFluenceJcm2": 60.0,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "fa-hair-removal",
    "name": "Hair Removal",
    "category": "FACIAL AESTHETICS",
    "indication": "Facial Aesthetics \u2014 Hair Removal",
    "clinicalNote": "2-step protocol (Skin Type I - III \u2192 Skin Type IV - VI). Default: R30A, 15ms, 35.0 J/cm\u00b2 @ 1 Hz.",
    "allowedHandpieceIds": [
      "R30A",
      "R30"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "15ms",
      "energyMj": 9896.0,
      "powerW": 9.896,
      "frequencyHz": 1,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R30A",
      "spotDiameterMm": 6,
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 35.0,
      "minFluenceJcm2": 5.0,
      "maxFluenceJcm2": 60.0,
      "scaleMaxFluenceJcm2": 60.0,
      "maxEnergyMj": 300
    },
    "steps": [
      {
        "stepNumber": 1,
        "label": "Skin Type I - III",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "15ms",
          "energyMj": 9896.0,
          "powerW": 9.896,
          "frequencyHz": 1,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R30A",
          "spotDiameterMm": 6,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 35.0,
          "minFluenceJcm2": 5.0,
          "maxFluenceJcm2": 60.0,
          "scaleMaxFluenceJcm2": 60.0,
          "maxEnergyMj": 300
        }
      },
      {
        "stepNumber": 2,
        "label": "Skin Type IV - VI",
        "settings": {
          "wavelength": "Nd:YAG",
          "pulseMode": "15ms",
          "energyMj": 7068.6,
          "powerW": 7.069,
          "frequencyHz": 1,
          "maxFrequencyHz": 10,
          "timerSec": 60,
          "timerEnabled": false,
          "waterLevel": 0,
          "airLevel": 0,
          "airEnabled": false,
          "waterEnabled": false,
          "sprayEnabled": false,
          "aimingBeam": 3,
          "handpieceId": "R30A",
          "spotDiameterMm": 6,
          "centerDialMetric": "J/cm2",
          "fluenceJcm2": 25.0,
          "minFluenceJcm2": 5.0,
          "maxFluenceJcm2": 60.0,
          "scaleMaxFluenceJcm2": 60.0,
          "maxEnergyMj": 300
        }
      }
    ]
  },
  {
    "id": "naselase-airway",
    "name": "NaseLase\u00ae Nasal Mucosa",
    "category": "NASELASE",
    "indication": "Non-ablative nasal turbinate & airway tightening",
    "clinicalNote": "PS04/PS03 pixelated handpiece SMOOTH mode (1.5 J/cm\u00b2 @ 2.0 Hz = 1.15 W) complements NightLase\u00ae by improving nasal airflow patency.",
    "allowedHandpieceIds": [
      "PS04",
      "PS03"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "SMOOTH",
      "centerDialMetric": "J/cm2",
      "fluenceJcm2": 1.5,
      "minFluenceJcm2": 0.5,
      "maxFluenceJcm2": 10.0,
      "scaleMaxFluenceJcm2": 10.0,
      "energyMj": 577.3,
      "maxEnergyMj": 450,
      "powerW": 1.155,
      "frequencyHz": 2,
      "maxFrequencyHz": 10,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "PS04",
      "smoothPulses": 4
    }
  },
  {
    "id": "expert-eryag",
    "name": "Expert Er:YAG Manual",
    "category": "EXPERT",
    "indication": "Full unlocked manual Er:YAG parameter control",
    "clinicalNote": "Unrestricted access to Energy (5\u2013700 mJ), Frequency (1\u201350 Hz), all pulse modes, and Air/Water 0\u20139.",
    "allowedHandpieceIds": [
      "H02",
      "H14",
      "H14-N",
      "SWEEPS",
      "R15-N",
      "R16-N",
      "R16-LA",
      "R17-N",
      "PS04",
      "PS03",
      "R11"
    ],
    "settings": {
      "wavelength": "Er:YAG",
      "pulseMode": "MSP",
      "centerDialMetric": "mJ",
      "energyMj": 200,
      "minEnergyMj": 5,
      "maxEnergyMj": 700,
      "scaleMaxEnergyMj": 700,
      "powerW": 4.0,
      "frequencyHz": 20,
      "maxFrequencyHz": 50,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 4,
      "airLevel": 4,
      "airEnabled": true,
      "waterEnabled": true,
      "sprayEnabled": true,
      "aimingBeam": 4,
      "handpieceId": "H02"
    }
  },
  {
    "id": "expert-ndyag",
    "name": "Expert Nd:YAG Manual",
    "category": "EXPERT",
    "indication": "Full unlocked manual Nd:YAG parameter control",
    "clinicalNote": "Unrestricted access to Nd:YAG 1064 nm Power/Fluence/Irradiance, frequency (up to 100 Hz), and VSP/FRAC3/PIANO/15ms/25ms modes.",
    "allowedHandpieceIds": [
      "R21",
      "MarcCo-S",
      "MarcCo-S-LA",
      "MarcCo-M",
      "MarcCo-L",
      "R24",
      "R30A",
      "R30"
    ],
    "settings": {
      "wavelength": "Nd:YAG",
      "pulseMode": "SP",
      "centerDialMetric": "W",
      "powerW": 2.4,
      "minPowerW": 0.25,
      "maxPowerW": 10.0,
      "scaleMaxPowerW": 10.0,
      "energyMj": 120,
      "maxEnergyMj": 300,
      "frequencyHz": 20,
      "maxFrequencyHz": 100,
      "timerSec": 60,
      "timerEnabled": false,
      "waterLevel": 0,
      "airLevel": 0,
      "airEnabled": false,
      "waterEnabled": false,
      "sprayEnabled": false,
      "aimingBeam": 3,
      "handpieceId": "R21",
      "tipDiameterUm": 300
    }
  }
];

export function computeSpotAreaCm2(spotDiameterMm: number): number {
  const radiusCm = Math.max(0.05, spotDiameterMm) / 20;
  return Math.PI * radiusCm * radiusCm;
}

export function computePowerW(
  energyMj: number,
  frequencyHz: number,
  dualPulse = false
): number {
  const pulses = dualPulse ? 2 : 1;
  return Number((((energyMj / 1000) * frequencyHz) * pulses).toFixed(3));
}

export function computePowerWFromFluence(
  fluenceJcm2: number,
  spotDiameterMm: number,
  frequencyHz: number,
  dualPulse = false
): number {
  const pulses = dualPulse ? 2 : 1;
  const areaCm2 = computeSpotAreaCm2(spotDiameterMm);
  return Number((fluenceJcm2 * areaCm2 * frequencyHz * pulses).toFixed(3));
}

export function computePowerWFromIrradiance(
  irradianceWcm2: number,
  spotDiameterMm: number
): number {
  const areaCm2 = computeSpotAreaCm2(spotDiameterMm);
  return Number((irradianceWcm2 * areaCm2).toFixed(3));
}

export function computeFluenceJcm2(energyMj: number, spotDiameterMm: number): number {
  const areaCm2 = computeSpotAreaCm2(spotDiameterMm);
  if (areaCm2 <= 0) return 0;
  return Number((energyMj / 1000 / areaCm2).toFixed(2));
}

export function computeIrradianceWcm2(powerW: number, spotDiameterMm: number): number {
  const areaCm2 = computeSpotAreaCm2(spotDiameterMm);
  if (areaCm2 <= 0) return 0;
  return Number((powerW / areaCm2).toFixed(2));
}

export function formatPowerReadout(powerW: number): string {
  if (!Number.isFinite(powerW) || powerW <= 0) return '0 mW';
  if (powerW < 1) {
    return `${Math.round(powerW * 1000)} mW`;
  }
  return `${powerW.toFixed(2)} W`;
}

export function resolveHandpieceMetric(
  handpiece?: Pick<HandpieceSpec, 'id' | 'shortCode' | 'name' | 'defaultMetric'>,
  currentMetric?: EnergyDisplayMetric
): EnergyDisplayMetric {
  if (handpiece?.defaultMetric) {
    return handpiece.defaultMetric;
  }
  const code = `${handpiece?.id ?? ''} ${handpiece?.shortCode ?? ''} ${handpiece?.name ?? ''}`.toUpperCase();
  if (/\bPS0[34]X?\b|\bFS01\b|\bR15\b|\bR16\b|\bR30|\bR33/.test(code)) {
    return 'J/cm2';
  }
  if (code.includes('MARCCO') || /\bR24\b/.test(code)) {
    return 'W/cm2';
  }
  if (/\bR21\b|\bR27/.test(code)) {
    return 'W';
  }
  return currentMetric === 'mW' ? 'mW' : 'mJ';
}

export function getEffectiveSpotMm(
  settings: Pick<LaserSettings, 'spotDiameterMm' | 'tipDiameterUm'>,
  handpiece?: Pick<HandpieceSpec, 'spotDiameterMm'>
): number {
  if (settings.spotDiameterMm && settings.spotDiameterMm > 0) {
    return settings.spotDiameterMm;
  }
  if (settings.tipDiameterUm && settings.tipDiameterUm > 0) {
    return settings.tipDiameterUm / 1000;
  }
  return handpiece?.spotDiameterMm ?? 0.9;
}

export function syncSettingsPowerAndEnergy(
  settings: LaserSettings,
  handpiece?: HandpieceSpec
): LaserSettings {
  const metric = settings.centerDialMetric ?? 'mJ';
  const spotMm = getEffectiveSpotMm(settings, handpiece);
  const areaCm2 = computeSpotAreaCm2(spotMm);
  const isCwLike =
    settings.frequencyHz === 0 &&
    (settings.pulseMode === 'PIANO' || settings.pulseMode === 'SSMOOTH');
  const freq = isCwLike ? 0 : Math.max(0.5, settings.frequencyHz);
  const pulses = settings.dualPulse ? 2 : 1;

  if (metric === 'J/cm2') {
    const hpId = handpiece?.id ?? settings.handpieceId;
    const isR30 =
      hpId.startsWith('R30') ||
      settings.handpieceId.startsWith('R30') ||
      hpId === 'R33' ||
      hpId === 'R33-T' ||
      settings.handpieceId === 'R33' ||
      settings.handpieceId === 'R33-T';
    const isFS01 = hpId === 'FS01' || settings.handpieceId === 'FS01';
    const isPS03X = hpId.startsWith('PS03X') || settings.handpieceId.startsWith('PS03X');
    const fluence =
      settings.fluenceJcm2 ??
      Number(Math.max(0.1, computeFluenceJcm2(settings.energyMj, spotMm)).toFixed(1));
    const energyMj = Number((fluence * areaCm2 * 1000).toFixed(1));
    const powerW = isCwLike
      ? 0
      : Number((fluence * areaCm2 * freq * pulses).toFixed(3));
    const defaultMax = isR30
      ? fluence > 200
        ? 300
        : fluence > 50
        ? 200
        : 60
      : isFS01
      ? 60
      : isPS03X
      ? Math.max(15, Math.ceil(fluence))
      : fluence > 8
      ? 12.0
      : 10.0;
    return {
      ...settings,
      fluenceJcm2: fluence,
      minFluenceJcm2: settings.minFluenceJcm2 ?? (isR30 ? 5.0 : isFS01 ? 5.0 : 0.2),
      maxFluenceJcm2: settings.maxFluenceJcm2 ?? defaultMax,
      scaleMaxFluenceJcm2: settings.scaleMaxFluenceJcm2 ?? defaultMax,
      energyMj,
      powerW,
    };
  }

  if (metric === 'W/cm2') {
    const irradiance =
      settings.irradianceWcm2 ??
      Number(Math.max(0.05, computeIrradianceWcm2(settings.powerW, spotMm)).toFixed(2));
    const powerW = Number((irradiance * areaCm2).toFixed(3));
    const energyMj = Number(((powerW * 1000) / (freq * pulses)).toFixed(1));
    const defaultScaleMax = irradiance > 1.0 ? 2.0 : 1.2;
    return {
      ...settings,
      irradianceWcm2: irradiance,
      minIrradianceWcm2: settings.minIrradianceWcm2 ?? 0.05,
      maxIrradianceWcm2: settings.maxIrradianceWcm2 ?? (irradiance > 1.0 ? 2.0 : 1.2),
      scaleMaxIrradianceWcm2: settings.scaleMaxIrradianceWcm2 ?? defaultScaleMax,
      energyMj,
      powerW,
    };
  }

  if (metric === 'W') {
    const powerW = Number(Math.max(0.25, settings.powerW || 1.0).toFixed(3));
    const energyMj = Number(((powerW * 1000) / (freq * pulses)).toFixed(1));
    const scaleMaxW = settings.scaleMaxPowerW ?? (powerW > 10 ? 15 : 10);
    return {
      ...settings,
      minPowerW: settings.minPowerW ?? 0.25,
      maxPowerW: settings.maxPowerW ?? scaleMaxW,
      scaleMaxPowerW: scaleMaxW,
      powerW,
      energyMj,
    };
  }

  if (metric === 'mW') {
    const powerW = computePowerW(settings.energyMj, freq, settings.dualPulse);
    return {
      ...settings,
      powerW,
    };
  }

  return {
    ...settings,
    powerW: computePowerW(settings.energyMj, freq, settings.dualPulse),
  };
}

export function applyHandpieceToSettings(
  settings: LaserSettings,
  hp: HandpieceSpec,
  explicitMetric?: EnergyDisplayMetric
): LaserSettings {
  const nextMetric =
    explicitMetric ?? resolveHandpieceMetric(hp, settings.centerDialMetric);
  const tipDiameterUm =
    hp.type === 'Fiber-tip' ? Math.round(hp.spotDiameterMm * 1000) : undefined;
  const spotDiameterMm = hp.availableSpotSizesMm?.length
    ? hp.availableSpotSizesMm.includes(settings.spotDiameterMm ?? -1)
      ? settings.spotDiameterMm
      : hp.spotDiameterMm
    : undefined;
  const spotMm = spotDiameterMm ?? (tipDiameterUm ? tipDiameterUm / 1000 : hp.spotDiameterMm);
  const areaCm2 = computeSpotAreaCm2(spotMm);

  if (nextMetric === 'J/cm2') {
    const isR30 = hp.id.startsWith('R30');
    const maxAllowed = isR30 ? 200 : 12;
    const minAllowed = isR30 ? 5 : 0.5;
    const derived = Number(
      Math.min(
        maxAllowed,
        Math.max(minAllowed, settings.fluenceJcm2 ?? (settings.energyMj / 1000 / areaCm2))
      ).toFixed(1)
    );
    const fluence = Number.isFinite(derived) ? derived : isR30 ? 30 : 2.0;
    const scaleMax = isR30 ? (fluence > 50 ? 200 : 60) : fluence > 8 ? 12 : 10;
    return syncSettingsPowerAndEnergy(
      {
        ...settings,
        handpieceId: hp.id,
        spotDiameterMm,
        tipDiameterUm,
        centerDialMetric: 'J/cm2',
        fluenceJcm2: fluence,
        minFluenceJcm2: minAllowed,
        maxFluenceJcm2: scaleMax,
        scaleMaxFluenceJcm2: scaleMax,
      },
      hp
    );
  }

  if (nextMetric === 'W/cm2') {
    const defaultIrr = hp.spotDiameterMm >= 20 ? 0.2 : 0.6;
    const irradiance = Number(
      Math.min(2.0, Math.max(0.05, settings.irradianceWcm2 ?? defaultIrr)).toFixed(2)
    );
    const scaleMax = irradiance > 1.0 ? 2.0 : 1.2;
    return syncSettingsPowerAndEnergy(
      {
        ...settings,
        handpieceId: hp.id,
        spotDiameterMm,
        tipDiameterUm,
        centerDialMetric: 'W/cm2',
        irradianceWcm2: irradiance,
        minIrradianceWcm2: 0.05,
        maxIrradianceWcm2: scaleMax,
        scaleMaxIrradianceWcm2: scaleMax,
      },
      hp
    );
  }

  if (nextMetric === 'W') {
    const nextPowerW = Number(
      Math.min(10, Math.max(0.25, settings.powerW || 2.0)).toFixed(2)
    );
    return syncSettingsPowerAndEnergy(
      {
        ...settings,
        handpieceId: hp.id,
        spotDiameterMm,
        tipDiameterUm,
        centerDialMetric: 'W',
        powerW: nextPowerW,
        minPowerW: 0.25,
        maxPowerW: 10.0,
        scaleMaxPowerW: 10.0,
      },
      hp
    );
  }

  const maxE = settings.maxEnergyMj ?? (hp.wavelength === 'Er:YAG' ? 700 : 300);
  const clampedEnergy = Math.min(
    maxE,
    Math.max(settings.minEnergyMj ?? 5, Math.round(settings.energyMj / 5) * 5 || 100)
  );
  return syncSettingsPowerAndEnergy(
    {
      ...settings,
      handpieceId: hp.id,
      spotDiameterMm,
      tipDiameterUm,
      centerDialMetric: nextMetric,
      energyMj: clampedEnergy,
    },
    hp
  );
}

export function computeRSweepsParams(
  config: RSweepsConfig,
  frequencyHz: number
): {
  powerW: number;
  energyMj: number;
  tipDiameterUm: number;
} {
  let baseMw = 450;
  if (config.size === 'Small') baseMw -= 150;
  if (config.size === 'Large') baseMw += 150;

  if (config.fiber === 'Flat 300') baseMw -= 75;
  if (config.fiber === 'Radial 400') baseMw += 75;

  if (config.depth === 'Shallow') baseMw -= 30;
  if (config.depth === 'Deep') baseMw += 30;

  const clampedMw = Math.min(900, Math.max(150, baseMw));
  const energyMj = Number(
    (clampedMw / (2 * Math.max(1, frequencyHz))).toFixed(1)
  );
  const powerW = computePowerW(energyMj, frequencyHz, true);
  const tipDiameterUm = config.fiber === 'Flat 300' ? 300 : 400;
  return { powerW, energyMj, tipDiameterUm };
}

export function parseSettingsFromFilename(
  filename: string
): Partial<LaserSettings> | null {
  const upper = filename.toUpperCase();
  const detected: Partial<LaserSettings> = {};

  if (upper.includes('NDYAG') || upper.includes('ND:YAG') || upper.includes('1064')) {
    detected.wavelength = 'Nd:YAG';
  } else if (upper.includes('ERYAG') || upper.includes('ER:YAG') || upper.includes('2940')) {
    detected.wavelength = 'Er:YAG';
  }

  const modes: PulseMode[] = [
    'R-SWEEPS',
    'SWEEPS',
    'SMOOTH',
    'FRAC3',
    'PIANO',
    '25ms',
    '15ms',
    'QSP',
    'USP',
    'SSP',
    'MSP',
    'VLP',
    'LP',
    'SP',
  ];
  for (const mode of modes) {
    if (new RegExp(`\\b${mode}\\b`, 'i').test(filename)) {
      detected.pulseMode = mode;
      break;
    }
  }

  const mjMatch = filename.match(/(\d{2,4})\s*mj/i);
  if (mjMatch) detected.energyMj = Number(mjMatch[1]);

  const hzMatch = filename.match(/(\d{1,3})\s*hz/i);
  if (hzMatch) detected.frequencyHz = Number(hzMatch[1]);

  const waterMatch = filename.match(/\bW[:\-_]?([0-9])\b/i);
  if (waterMatch) detected.waterLevel = Number(waterMatch[1]);

  const airMatch = filename.match(/\bA[:\-_]?([0-9])\b/i);
  if (airMatch) detected.airLevel = Number(airMatch[1]);

  for (const hp of HANDPIECES) {
    if (upper.includes(hp.id.toUpperCase())) {
      detected.handpieceId = hp.id;
      break;
    }
  }

  return Object.keys(detected).length > 0 ? detected : null;
}

export function getProtocolStepSettings(
  protocol: LaserProtocol,
  stepNumber = 1
): LaserSettings {
  const step = protocol.steps?.find((s) => s.stepNumber === stepNumber);
  if (step) return step.settings;
  if (stepNumber === 2 && protocol.twinLightSecondStep) {
    return protocol.twinLightSecondStep.settings;
  }
  return protocol.settings;
}

export function areSettingsModified(
  current: LaserSettings,
  defaults: LaserSettings
): boolean {
  if (current.wavelength !== defaults.wavelength) return true;
  if (current.handpieceId !== defaults.handpieceId) return true;
  if (current.pulseMode !== defaults.pulseMode) return true;

  const curMetric = current.centerDialMetric ?? 'mJ';
  const defMetric = defaults.centerDialMetric ?? 'mJ';
  if (curMetric !== defMetric) return true;

  if (Math.abs((current.frequencyHz ?? 0) - (defaults.frequencyHz ?? 0)) > 0.01) {
    return true;
  }

  const curAirOn = current.airEnabled ?? current.sprayEnabled !== false;
  const defAirOn = defaults.airEnabled ?? defaults.sprayEnabled !== false;
  if (curAirOn !== defAirOn) return true;
  if (current.airLevel !== defaults.airLevel) return true;

  const curWaterOn = current.waterEnabled ?? current.sprayEnabled !== false;
  const defWaterOn = defaults.waterEnabled ?? defaults.sprayEnabled !== false;
  if (curWaterOn !== defWaterOn) return true;
  if (current.waterLevel !== defaults.waterLevel) return true;

  if ((current.spotDiameterMm ?? null) !== (defaults.spotDiameterMm ?? null)) {
    return true;
  }

  if (curMetric === 'W' || curMetric === 'mW') {
    if (Math.abs(current.powerW - defaults.powerW) > 0.002) return true;
  } else if (curMetric === 'J/cm2') {
    if (Math.abs((current.fluenceJcm2 ?? 0) - (defaults.fluenceJcm2 ?? 0)) > 0.05) {
      return true;
    }
  } else if (curMetric === 'W/cm2') {
    if (Math.abs((current.irradianceWcm2 ?? 0) - (defaults.irradianceWcm2 ?? 0)) > 0.005) {
      return true;
    }
  } else {
    if (Math.abs(current.energyMj - defaults.energyMj) > 0.4) return true;
  }

  if (current.rSweepsConfig || defaults.rSweepsConfig) {
    const a = current.rSweepsConfig;
    const b = defaults.rSweepsConfig;
    if (!a || !b) return true;
    if (
      a.arch !== b.arch ||
      a.tooth !== b.tooth ||
      (a.side ?? 'L') !== (b.side ?? 'L') ||
      a.size !== b.size ||
      a.fiber !== b.fiber ||
      a.depth !== b.depth
    ) {
      return true;
    }
  }

  return false;
}

