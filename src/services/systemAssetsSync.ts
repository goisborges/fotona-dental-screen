import { getApps, initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { LaserModelId } from '../types/laser';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const SYSTEM_MODEL_IDS: LaserModelId[] = [
  'skypulse',
  'lightwalker-ii',
  'lightwalker-max',
  'lightwalker-ne',
];

export const DEFAULT_SYSTEM_PHOTOS: Record<LaserModelId, string> = {
  skypulse: '/src/assets/images/laser_skypulse_1797345598098.jpg',
  'lightwalker-ii': '/src/assets/images/laser_lightwalker_ii_1797345598121.jpg',
  'lightwalker-max': '/src/assets/images/laser_lightwalker_max_1797345599635.jpg',
  'lightwalker-ne': '/src/assets/images/laser_lightwalker_ne_1797345599387.jpg',
};

export const ADMIN_PUBLISHER_EMAIL = 'marcos.borges@nationaldental.com';
const CACHE_KEY = 'lightwalker_global_system_photos_v1';
const COLLECTION_PATH = 'systemAssets';
const MAX_DATA_URL_LENGTH = 280000;
const DATA_URL_PATTERN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function isGlobalPhotoAdmin(user: User | null): boolean {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    user.email?.toLowerCase() === ADMIN_PUBLISHER_EMAIL.toLowerCase()
  );
}

export function subscribeFirebaseUser(
  onChange: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, onChange);
}

export function loadCachedSystemPhotos(): Partial<Record<LaserModelId, string>> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const valid: Partial<Record<LaserModelId, string>> = {};
    for (const id of SYSTEM_MODEL_IDS) {
      const val = parsed[id];
      if (typeof val === 'string' && DATA_URL_PATTERN.test(val) && val.length <= MAX_DATA_URL_LENGTH) {
        valid[id] = val;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

function saveCachedSystemPhotos(photos: Partial<Record<LaserModelId, string>>): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(photos));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchGlobalSystemPhotos(): Promise<
  Partial<Record<LaserModelId, string>>
> {
  const existingCache = loadCachedSystemPhotos();
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return existingCache;
  }

  const result: Partial<Record<LaserModelId, string>> = { ...existingCache };
  let anySucceeded = false;

  await Promise.all(
    SYSTEM_MODEL_IDS.map(async (modelId) => {
      const docPath = `${COLLECTION_PATH}/${modelId}`;
      try {
        const snap = await getDoc(doc(db, COLLECTION_PATH, modelId));
        anySucceeded = true;
        if (snap.exists()) {
          const data = snap.data() as { imageDataUrl?: unknown };
          if (
            typeof data.imageDataUrl === 'string' &&
            DATA_URL_PATTERN.test(data.imageDataUrl) &&
            data.imageDataUrl.length <= MAX_DATA_URL_LENGTH
          ) {
            result[modelId] = data.imageDataUrl;
          }
        } else {
          delete result[modelId];
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.toLowerCase().includes('permission')) {
          handleFirestoreError(error, OperationType.GET, docPath);
        }
        // Preserve existing cached photo on offline/network errors
      }
    })
  );

  if (anySucceeded) {
    saveCachedSystemPhotos(result);
  }
  return result;
}

export async function optimizeSystemPhotoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a PNG, JPG, or WebP image file.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode selected image file.'));
      el.src = objectUrl;
    });

    const targetW = 480;
    const targetH = 360;
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas image processor is unavailable in this browser.');
    }

    // Soft studio background for transparent PNG logos/photos
    ctx.fillStyle = '#f3f2ee';
    ctx.fillRect(0, 0, targetW, targetH);

    // Preserve aspect ratio with clean contain/fit or cover-fit; contain avoids cutting off laser arms!
    const scale = Math.min(targetW / img.width, targetH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (targetW - drawW) / 2;
    const dy = (targetH - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    if (dataUrl.length > 240000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    }
    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.56);
    }

    if (!DATA_URL_PATTERN.test(dataUrl) || dataUrl.length > MAX_DATA_URL_LENGTH) {
      throw new Error('Optimized image still exceeds the maximum upload size.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function publishGlobalSystemPhoto(
  modelId: LaserModelId,
  imageDataUrl: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to publish global system photos.');
  }
  if (!isGlobalPhotoAdmin(user)) {
    throw new Error(
      `Signed in as ${user.email || 'guest'}. Only ${ADMIN_PUBLISHER_EMAIL} can publish global photos.`
    );
  }
  if (!DATA_URL_PATTERN.test(imageDataUrl) || imageDataUrl.length > MAX_DATA_URL_LENGTH) {
    throw new Error('Invalid or oversized image payload.');
  }

  const docPath = `${COLLECTION_PATH}/${modelId}`;
  try {
    await setDoc(doc(db, COLLECTION_PATH, modelId), {
      modelId,
      imageDataUrl,
      updatedAt: serverTimestamp(),
      updatedByUid: user.uid,
    });
    const nextCache = { ...loadCachedSystemPhotos(), [modelId]: imageDataUrl };
    saveCachedSystemPhotos(nextCache);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function resetGlobalSystemPhoto(modelId: LaserModelId): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to reset global system photos.');
  }
  if (!isGlobalPhotoAdmin(user)) {
    throw new Error(
      `Signed in as ${user.email || 'guest'}. Only ${ADMIN_PUBLISHER_EMAIL} can reset global photos.`
    );
  }

  const docPath = `${COLLECTION_PATH}/${modelId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_PATH, modelId));
    const nextCache = { ...loadCachedSystemPhotos() };
    delete nextCache[modelId];
    saveCachedSystemPhotos(nextCache);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
