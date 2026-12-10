import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { DriveFolderCollection, DriveImageFile } from '../types/laser';

export const DEFAULT_DRIVE_FOLDER_ID = '1gAQbXeLCLI_zwFmNJB_SRmvNYopHx_K-';
export const SECOND_DRIVE_FOLDER_ID = '1h7Pfp77Lx5uyjmM9mwBQa3gHsnkqC52A';

export const DEFAULT_DRIVE_FOLDERS: DriveFolderCollection[] = [
  {
    id: 'default-folder-1',
    label: 'Folder 1 (Primary Settings)',
    folderId: DEFAULT_DRIVE_FOLDER_ID,
    isDefault: true,
  },
  {
    id: 'default-folder-2',
    label: 'Folder 2 (Additional Screens)',
    folderId: SECOND_DRIVE_FOLDER_ID,
    isDefault: true,
  },
];

const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
// In-memory access token cache ONLY (never localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) {
        cachedAccessToken = null;
      }
      onAuthFailure?.();
    }
  });
};

export const signInWithGoogleDrive = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('No Google Drive access token returned from sign-in.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => cachedAccessToken;

export const signOutDrive = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export function extractDriveFolderId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return DEFAULT_DRIVE_FOLDER_ID;
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) return idParamMatch[1];
  return trimmed;
}

export async function listDriveFolderImages(
  folderId: string,
  accessToken: string,
  folderLabel?: string
): Promise<DriveImageFile[]> {
  const q = encodeURIComponent(
    `'${folderId}' in parents and trashed = false and (mimeType contains 'image/' or mimeType = 'application/vnd.google-apps.shortcut')`
  );
  const fields = encodeURIComponent(
    'files(id,name,mimeType,modifiedTime,size,thumbnailLink,webViewLink,shortcutDetails)'
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&pageSize=100&orderBy=name&supportsAllDrives=true&includeItemsFromAllDrives=true`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 401) {
      cachedAccessToken = null;
      throw new Error('Your Google session expired. Please sign in again.');
    }
    throw new Error(`Google Drive error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const rawFiles = (data.files ?? []) as Array<
    DriveImageFile & { shortcutDetails?: { targetId?: string; targetMimeType?: string } }
  >;

  return rawFiles
    .map((f) => {
      if (f.mimeType === 'application/vnd.google-apps.shortcut' && f.shortcutDetails?.targetId) {
        return {
          ...f,
          id: f.shortcutDetails.targetId,
          mimeType: f.shortcutDetails.targetMimeType || 'image/png',
          folderId,
          folderLabel,
        };
      }
      return {
        ...f,
        folderId,
        folderLabel,
      };
    })
    .filter((f) => f.mimeType.startsWith('image/'));
}

export async function listMultipleDriveFolders(
  folders: DriveFolderCollection[],
  accessToken: string
): Promise<DriveImageFile[]> {
  const results = await Promise.all(
    folders.map(async (folder) => {
      try {
        return await listDriveFolderImages(folder.folderId, accessToken, folder.label);
      } catch (err) {
        if (err instanceof Error && err.message.toLowerCase().includes('expired')) {
          throw err;
        }
        return [] as DriveImageFile[];
      }
    })
  );
  const seen = new Set<string>();
  const merged: DriveImageFile[] = [];
  for (const list of results) {
    for (const file of list) {
      if (!seen.has(file.id)) {
        seen.add(file.id);
        merged.push(file);
      }
    }
  }
  return merged;
}

export async function fetchDriveImageBlobUrl(
  fileId: string,
  accessToken: string
): Promise<string> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId
  )}?alt=media&supportsAllDrives=true`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    throw new Error(`Unable to load image (${res.status})`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
