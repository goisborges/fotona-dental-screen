import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  LahaModuleId,
  LaserModelId,
  LaserSettings,
  SpeakerPreset,
} from '../types/laser';
import {
  ADMIN_PUBLISHER_EMAIL,
  auth,
  db,
  handleFirestoreError,
  isGlobalPhotoAdmin,
  OperationType,
} from './systemAssetsSync';

export const LAHA_MODULES: Array<{
  id: LahaModuleId;
  shortLabel: string;
  label: string;
}> = [
  { id: 'module-1', shortLabel: 'Module 1', label: 'Module 1 · Physics & Tissue' },
  { id: 'module-2', shortLabel: 'Module 2', label: 'Module 2 · Restorative' },
  { id: 'module-3', shortLabel: 'Module 3', label: 'Module 3 · Periodontics' },
  { id: 'module-4', shortLabel: 'Module 4', label: 'Module 4 · Endo & Surgery' },
  { id: 'module-5', shortLabel: 'Module 5', label: 'Module 5 · Comfort & NightLase' },
  { id: 'module-6', shortLabel: 'Module 6', label: 'Module 6 · Aesthetics' },
  { id: 'special', shortLabel: 'Special', label: 'Special / Master Lecture' },
];

const COLLECTION_PATH = 'speakerPresets';
const CLOUD_CACHE_KEY = 'lightwalker_laha_cloud_presets_v1';
const LOCAL_PRESETS_KEY = 'lightwalker_laha_local_presets_v1';
const MAX_FETCH_LIMIT = 250;

const VALID_MODELS: LaserModelId[] = [
  'skypulse',
  'lightwalker-ii',
  'lightwalker-max',
  'lightwalker-ne',
];

const VALID_MODULES: LahaModuleId[] = [
  'module-1',
  'module-2',
  'module-3',
  'module-4',
  'module-5',
  'module-6',
  'special',
];

const VALID_METRICS = new Set(['mJ', 'mW', 'W', 'J/cm2', 'W/cm2']);
const VALID_SWEEPS_MODES = new Set(['Auto-SWEEPS', 'X-SWEEPS']);

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function trimBounded(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

/**
 * Strips any UI-only range hints and ensures ONLY the 23 schema-validated fields
 * exist so Firestore security rules pass deterministically.
 */
export function sanitizeSettingsForPreset(s: LaserSettings): LaserSettings {
  const clean: LaserSettings = {
    wavelength: s.wavelength === 'Nd:YAG' ? 'Nd:YAG' : 'Er:YAG',
    pulseMode: trimBounded(s.pulseMode, 24, 'SSP') as LaserSettings['pulseMode'],
    energyMj: clampNum(s.energyMj, 0, 5000, 0),
    powerW: clampNum(s.powerW, 0, 100, 0),
    frequencyHz: clampNum(s.frequencyHz, 0, 500, 10),
    timerSec: clampNum(s.timerSec, 0, 3600, 60),
    waterLevel: clampNum(s.waterLevel, 0, 10, 0),
    airLevel: clampNum(s.airLevel, 0, 10, 0),
    aimingBeam: clampNum(s.aimingBeam, 0, 100, 3),
    handpieceId: trimBounded(s.handpieceId, 64, 'H02') || 'H02',
  };

  if (typeof s.waterEnabled === 'boolean') clean.waterEnabled = s.waterEnabled;
  if (typeof s.airEnabled === 'boolean') clean.airEnabled = s.airEnabled;
  if (typeof s.sprayEnabled === 'boolean') clean.sprayEnabled = s.sprayEnabled;
  if (typeof s.spotDiameterMm === 'number' && Number.isFinite(s.spotDiameterMm)) {
    clean.spotDiameterMm = clampNum(s.spotDiameterMm, 0, 100, 0.9);
  }
  if (typeof s.tipDiameterUm === 'number' && Number.isFinite(s.tipDiameterUm)) {
    clean.tipDiameterUm = clampNum(s.tipDiameterUm, 0, 5000, 400);
  }
  if (typeof s.timerEnabled === 'boolean') clean.timerEnabled = s.timerEnabled;
  if (typeof s.centerDialMetric === 'string' && VALID_METRICS.has(s.centerDialMetric)) {
    clean.centerDialMetric = s.centerDialMetric;
  }
  if (typeof s.fluenceJcm2 === 'number' && Number.isFinite(s.fluenceJcm2)) {
    clean.fluenceJcm2 = clampNum(s.fluenceJcm2, 0, 5000, 0);
  }
  if (typeof s.irradianceWcm2 === 'number' && Number.isFinite(s.irradianceWcm2)) {
    clean.irradianceWcm2 = clampNum(s.irradianceWcm2, 0, 10000, 0);
  }
  if (typeof s.dualPulse === 'boolean') clean.dualPulse = s.dualPulse;
  if (typeof s.sweepsMode === 'string' && VALID_SWEEPS_MODES.has(s.sweepsMode)) {
    clean.sweepsMode = s.sweepsMode;
  }
  if (typeof s.smoothPulses === 'number' && Number.isFinite(s.smoothPulses)) {
    clean.smoothPulses = clampNum(s.smoothPulses, 0, 100, 0);
  }
  if (typeof s.classicMaxPulseTag === 'boolean') {
    clean.classicMaxPulseTag = s.classicMaxPulseTag;
  }

  return clean;
}

export function createPresetId(prefix = 'laha'): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function toIsoTimestamp(val: unknown): string | undefined {
  if (!val) return undefined;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate: unknown }).toDate === 'function'
  ) {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function parsePresetRecord(
  raw: Record<string, unknown>,
  sourceScope: 'cloud' | 'local'
): SpeakerPreset | null {
  const id = trimBounded(raw.id, 128);
  const modelId = raw.modelId as LaserModelId;
  const moduleId = raw.moduleId as LahaModuleId;
  const title = trimBounded(raw.title, 140);
  const speakerName = trimBounded(raw.speakerName, 100);
  const settingsRaw = raw.settings as LaserSettings | undefined;

  if (
    !id ||
    !/^[a-zA-Z0-9_-]+$/.test(id) ||
    !VALID_MODELS.includes(modelId) ||
    !VALID_MODULES.includes(moduleId) ||
    !title ||
    !speakerName ||
    !settingsRaw ||
    typeof settingsRaw !== 'object'
  ) {
    return null;
  }

  const moduleMeta =
    LAHA_MODULES.find((m) => m.id === moduleId) ?? LAHA_MODULES[2];

  const secondStepSettingsRaw = raw.secondStepSettings as LaserSettings | undefined;

  return {
    id,
    modelId,
    moduleId,
    moduleLabel: trimBounded(raw.moduleLabel, 80, moduleMeta.label) || moduleMeta.label,
    category: trimBounded(raw.category, 60, 'PERIODONTICS') || 'PERIODONTICS',
    title,
    speakerName,
    speakerCredentials: trimBounded(raw.speakerCredentials, 120) || undefined,
    indication: trimBounded(raw.indication, 300),
    clinicalNotes: trimBounded(raw.clinicalNotes, 2000),
    baseProtocolId: trimBounded(raw.baseProtocolId, 128),
    baseProtocolName: trimBounded(raw.baseProtocolName, 160),
    isPublished: typeof raw.isPublished === 'boolean' ? raw.isPublished : true,
    settings: sanitizeSettingsForPreset(settingsRaw),
    secondStepLabel: trimBounded(raw.secondStepLabel, 80) || undefined,
    secondStepSettings:
      secondStepSettingsRaw && typeof secondStepSettingsRaw === 'object'
        ? sanitizeSettingsForPreset(secondStepSettingsRaw)
        : undefined,
    sourceScope,
    createdAt: toIsoTimestamp(raw.createdAt),
    updatedAt: toIsoTimestamp(raw.updatedAt),
    createdByUid: trimBounded(raw.createdByUid, 128) || undefined,
    updatedByUid: trimBounded(raw.updatedByUid, 128) || undefined,
  };
}

export function loadCachedCloudSpeakerPresets(): SpeakerPreset[] {
  try {
    const raw = localStorage.getItem(CLOUD_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) =>
        item && typeof item === 'object'
          ? parsePresetRecord(item as Record<string, unknown>, 'cloud')
          : null
      )
      .filter((p): p is SpeakerPreset => Boolean(p));
  } catch {
    return [];
  }
}

function saveCachedCloudSpeakerPresets(presets: SpeakerPreset[]): void {
  try {
    localStorage.setItem(CLOUD_CACHE_KEY, JSON.stringify(presets));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalSpeakerPresets(): SpeakerPreset[] {
  try {
    const raw = localStorage.getItem(LOCAL_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) =>
        item && typeof item === 'object'
          ? parsePresetRecord(item as Record<string, unknown>, 'local')
          : null
      )
      .filter((p): p is SpeakerPreset => Boolean(p));
  } catch {
    return [];
  }
}

export function saveLocalSpeakerPresets(presets: SpeakerPreset[]): void {
  try {
    localStorage.setItem(LOCAL_PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertLocalSpeakerPreset(
  preset: Omit<SpeakerPreset, 'sourceScope'>
): SpeakerPreset[] {
  const nowIso = new Date().toISOString();
  const normalized: SpeakerPreset = {
    ...preset,
    id: preset.id && /^[a-zA-Z0-9_-]+$/.test(preset.id) ? preset.id : createPresetId('local'),
    sourceScope: 'local',
    isPublished: false,
    settings: sanitizeSettingsForPreset(preset.settings),
    secondStepSettings: preset.secondStepSettings
      ? sanitizeSettingsForPreset(preset.secondStepSettings)
      : undefined,
    createdAt: preset.createdAt ?? nowIso,
    updatedAt: nowIso,
  };
  const existing = loadLocalSpeakerPresets();
  const idx = existing.findIndex((item) => item.id === normalized.id);
  const next =
    idx >= 0
      ? existing.map((item, i) => (i === idx ? normalized : item))
      : [normalized, ...existing];
  saveLocalSpeakerPresets(next);
  return next;
}

export function deleteLocalSpeakerPreset(id: string): SpeakerPreset[] {
  const next = loadLocalSpeakerPresets().filter((item) => item.id !== id);
  saveLocalSpeakerPresets(next);
  return next;
}

export function parseImportedSpeakerPresetsJson(jsonText: string): SpeakerPreset[] {
  const parsed = JSON.parse(jsonText) as unknown;
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { presets?: unknown[] }).presets)
    ? (parsed as { presets: unknown[] }).presets
    : [];

  const result: SpeakerPreset[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const record = parsePresetRecord(item as Record<string, unknown>, 'local');
    if (record) {
      result.push({
        ...record,
        sourceScope: 'local',
        isPublished: false,
      });
    }
  }
  return result;
}

export async function fetchCloudSpeakerPresets(): Promise<{
  presets: SpeakerPreset[];
  fromCache: boolean;
}> {
  const cached = loadCachedCloudSpeakerPresets();
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { presets: cached, fromCache: true };
  }

  const isAdminUser = isGlobalPhotoAdmin(auth.currentUser);
  const colRef = collection(db, COLLECTION_PATH);
  const q = isAdminUser
    ? query(colRef, limit(MAX_FETCH_LIMIT))
    : query(colRef, where('isPublished', '==', true), limit(MAX_FETCH_LIMIT));

  try {
    const snap = await getDocs(q);
    const loaded: SpeakerPreset[] = [];
    snap.forEach((docSnap) => {
      const parsed = parsePresetRecord(docSnap.data() as Record<string, unknown>, 'cloud');
      if (parsed) {
        loaded.push(parsed);
      }
    });
    loaded.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
    saveCachedCloudSpeakerPresets(loaded);
    return { presets: loaded, fromCache: false };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.LIST, COLLECTION_PATH);
    }
    return { presets: cached, fromCache: true };
  }
}

export interface PublishSpeakerPresetInput {
  id?: string;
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
  isPublished?: boolean;
  settings: LaserSettings;
  secondStepLabel?: string;
  secondStepSettings?: LaserSettings;
}

export async function publishSpeakerPresetToCloud(
  input: PublishSpeakerPresetInput
): Promise<SpeakerPreset> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to publish LA&HA speaker presets to the cloud.');
  }
  if (!isGlobalPhotoAdmin(user)) {
    throw new Error(
      `Signed in as ${user.email || 'guest'}. Only ${ADMIN_PUBLISHER_EMAIL} can publish shared LA&HA presets.`
    );
  }

  const presetId =
    input.id && /^[a-zA-Z0-9_-]+$/.test(input.id)
      ? input.id.slice(0, 128)
      : createPresetId('laha');

  const docPath = `${COLLECTION_PATH}/${presetId}`;
  const docRef = doc(db, COLLECTION_PATH, presetId);
  const cleanSettings = sanitizeSettingsForPreset(input.settings);
  const cleanSecondSettings = input.secondStepSettings
    ? sanitizeSettingsForPreset(input.secondStepSettings)
    : undefined;

  const moduleMeta =
    LAHA_MODULES.find((m) => m.id === input.moduleId) ?? LAHA_MODULES[2];

  const basePayload: Record<string, unknown> = {
    modelId: input.modelId,
    moduleId: input.moduleId,
    moduleLabel: trimBounded(input.moduleLabel, 80, moduleMeta.label) || moduleMeta.label,
    category: trimBounded(input.category, 60, 'PERIODONTICS') || 'PERIODONTICS',
    title: trimBounded(input.title, 140),
    speakerName: trimBounded(input.speakerName, 100),
    indication: trimBounded(input.indication, 300),
    clinicalNotes: trimBounded(input.clinicalNotes, 2000),
    baseProtocolId: trimBounded(input.baseProtocolId, 128),
    baseProtocolName: trimBounded(input.baseProtocolName, 160),
    isPublished: input.isPublished ?? true,
    settings: cleanSettings,
    updatedAt: serverTimestamp(),
    updatedByUid: user.uid,
  };

  const creds = trimBounded(input.speakerCredentials, 120);
  if (creds) basePayload.speakerCredentials = creds;

  const stepLabel = trimBounded(input.secondStepLabel, 80);
  if (stepLabel && cleanSecondSettings) {
    basePayload.secondStepLabel = stepLabel;
    basePayload.secondStepSettings = cleanSecondSettings;
  }

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, basePayload);
    } else {
      await setDoc(docRef, {
        ...basePayload,
        id: presetId,
        createdAt: serverTimestamp(),
        createdByUid: user.uid,
      });
    }

    const nowIso = new Date().toISOString();
    const saved: SpeakerPreset = {
      id: presetId,
      modelId: input.modelId,
      moduleId: input.moduleId,
      moduleLabel: basePayload.moduleLabel as string,
      category: basePayload.category as string,
      title: basePayload.title as string,
      speakerName: basePayload.speakerName as string,
      speakerCredentials: creds || undefined,
      indication: basePayload.indication as string,
      clinicalNotes: basePayload.clinicalNotes as string,
      baseProtocolId: basePayload.baseProtocolId as string,
      baseProtocolName: basePayload.baseProtocolName as string,
      isPublished: basePayload.isPublished as boolean,
      settings: cleanSettings,
      secondStepLabel: stepLabel && cleanSecondSettings ? stepLabel : undefined,
      secondStepSettings: stepLabel && cleanSecondSettings ? cleanSecondSettings : undefined,
      sourceScope: 'cloud',
      createdAt:
        existingSnap.exists()
          ? toIsoTimestamp(existingSnap.data()?.createdAt) ?? nowIso
          : nowIso,
      updatedAt: nowIso,
      createdByUid:
        existingSnap.exists()
          ? trimBounded(existingSnap.data()?.createdByUid, 128, user.uid)
          : user.uid,
      updatedByUid: user.uid,
    };

    const prevCache = loadCachedCloudSpeakerPresets();
    const idx = prevCache.findIndex((p) => p.id === saved.id);
    const nextCache =
      idx >= 0
        ? prevCache.map((p, i) => (i === idx ? saved : p))
        : [saved, ...prevCache];
    saveCachedCloudSpeakerPresets(nextCache);

    return saved;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      docPath
    );
  }
}

export async function deleteCloudSpeakerPreset(presetId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !isGlobalPhotoAdmin(user)) {
    throw new Error(`Only ${ADMIN_PUBLISHER_EMAIL} can remove shared cloud LA&HA presets.`);
  }
  const docPath = `${COLLECTION_PATH}/${presetId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_PATH, presetId));
    const nextCache = loadCachedCloudSpeakerPresets().filter((p) => p.id !== presetId);
    saveCachedCloudSpeakerPresets(nextCache);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
