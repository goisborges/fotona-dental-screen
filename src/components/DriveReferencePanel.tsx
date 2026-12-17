import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  ExternalLink,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  LogOut,
  Pin,
  PinOff,
  Play,
  RefreshCw,
  Search,
  Trash2,
  WifiOff,
  X,
  ZoomIn,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  DEFAULT_DRIVE_FOLDERS,
  extractDriveFolderId,
  fetchDriveImageBlobUrl,
  getDriveAccessToken,
  initDriveAuth,
  listMultipleDriveFolders,
  signInWithGoogleDrive,
  signOutDrive,
} from '../services/driveAuth';
import { parseSettingsFromFilename } from '../data/protocols';
import {
  DriveFolderCollection,
  DriveImageFile,
  LaserSettings,
  SavedScreenshotPreset,
} from '../types/laser';

const CUSTOM_FOLDERS_KEY = 'lightwalker_drive_folders_v1';
const SAVED_MAPPINGS_KEY = 'lightwalker_screenshot_mappings_v1';

interface DriveReferencePanelProps {
  currentSettings: LaserSettings;
  currentProtocolName: string;
  pinnedFile: DriveImageFile | null;
  onPinFile: (file: DriveImageFile | null) => void;
  onApplySettings: (
    patch: Partial<LaserSettings>,
    label?: string,
    notes?: string
  ) => void;
}

export const DriveReferencePanel: React.FC<DriveReferencePanelProps> = ({
  currentSettings,
  currentProtocolName,
  pinnedFile,
  onPinFile,
  onApplySettings,
}) => {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [customFolders, setCustomFolders] = useState<DriveFolderCollection[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_FOLDERS_KEY);
      return saved ? (JSON.parse(saved) as DriveFolderCollection[]) : [];
    } catch {
      return [];
    }
  });

  const allFolders = useMemo(
    () => [...DEFAULT_DRIVE_FOLDERS, ...customFolders],
    [customFolders]
  );

  const [savedMappings, setSavedMappings] = useState<
    Record<string, SavedScreenshotPreset>
  >(() => {
    try {
      const saved = localStorage.getItem(SAVED_MAPPINGS_KEY);
      return saved ? (JSON.parse(saved) as Record<string, SavedScreenshotPreset>) : {};
    } catch {
      return {};
    }
  });

  const [activeFolderFilter, setActiveFolderFilter] = useState<string>('all');
  const [showAddFolder, setShowAddFolder] = useState(false);
  const [newFolderInput, setNewFolderInput] = useState('');
  const [newFolderLabel, setNewFolderLabel] = useState('');

  const [files, setFiles] = useState<DriveImageFile[]>([]);
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxFile, setLightboxFile] = useState<DriveImageFile | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_FOLDERS_KEY, JSON.stringify(customFolders));
    } catch {
      // ignore storage errors
    }
  }, [customFolders]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_MAPPINGS_KEY, JSON.stringify(savedMappings));
    } catch {
      // ignore storage errors
    }
  }, [savedMappings]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = initDriveAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setNeedsAuth(false);
        if (typeof navigator === 'undefined' || navigator.onLine) {
          loadAllFolders(allFolders, token);
        }
      },
      () => {
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadAllFolders = async (
    foldersToLoad: DriveFolderCollection[] = allFolders,
    tokenOverride?: string
  ) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setError('Google Drive requires an active internet connection.');
      return;
    }
    const token = tokenOverride || getDriveAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const list = await listMultipleDriveFolders(foldersToLoad, token);
      setFiles(list);

      const newEntries: Record<string, string> = {};
      await Promise.all(
        list.slice(0, 60).map(async (f) => {
          if (blobUrls[f.id]) {
            newEntries[f.id] = blobUrls[f.id];
            return;
          }
          try {
            const url = await fetchDriveImageBlobUrl(f.id, token);
            newEntries[f.id] = url;
          } catch {
            // Fallback container renders cleanly if a file cannot load
          }
        })
      );
      setBlobUrls((prev) => ({ ...prev, ...newEntries }));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to read Google Drive folders.';
      setError(message);
      if (message.toLowerCase().includes('expired')) {
        setNeedsAuth(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!isOnline) {
      setError('Connect to Wi-Fi or the internet to sign in with Google.');
      return;
    }
    setIsLoggingIn(true);
    setError(null);
    try {
      const result = await signInWithGoogleDrive();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
        await loadAllFolders(allFolders, result.accessToken);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or failed.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutDrive();
    setUser(null);
    setNeedsAuth(true);
    setFiles([]);
    onPinFile(null);
  };

  const handleAddFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractDriveFolderId(newFolderInput);
    if (!extracted) return;

    const alreadyExists = allFolders.some((f) => f.folderId === extracted);
    if (alreadyExists) {
      setActiveFolderFilter(extracted);
      setShowAddFolder(false);
      setNewFolderInput('');
      setNewFolderLabel('');
      return;
    }

    const added: DriveFolderCollection = {
      id: `custom-folder-${Date.now()}`,
      label: newFolderLabel.trim() || `Folder ${allFolders.length + 1}`,
      folderId: extracted,
    };
    const nextFolders = [...allFolders, added];
    setCustomFolders((prev) => [...prev, added]);
    setNewFolderInput('');
    setNewFolderLabel('');
    setShowAddFolder(false);
    setActiveFolderFilter(extracted);
    await loadAllFolders(nextFolders);
  };

  const handleRemoveCustomFolder = async (folderId: string) => {
    const nextCustom = customFolders.filter((f) => f.folderId !== folderId);
    setCustomFolders(nextCustom);
    if (activeFolderFilter === folderId) {
      setActiveFolderFilter('all');
    }
    await loadAllFolders([...DEFAULT_DRIVE_FOLDERS, ...nextCustom]);
  };

  const handleLinkCurrentSettings = (file: DriveImageFile) => {
    setSavedMappings((prev) => ({
      ...prev,
      [file.id]: {
        fileId: file.id,
        fileName: file.name,
        label: currentProtocolName,
        notes: `Saved from LightWalker Console (${file.name})`,
        settings: { ...currentSettings },
      },
    }));
  };

  const handleApplyFromScreenshot = (file: DriveImageFile) => {
    const saved = savedMappings[file.id];
    if (saved) {
      onApplySettings(saved.settings, saved.label, saved.notes);
      return;
    }
    const detected = parseSettingsFromFilename(file.name);
    if (detected) {
      onApplySettings(
        detected,
        file.name.replace(/\.[^/.]+$/, ''),
        `Loaded parameters detected from Drive screenshot "${file.name}".`
      );
    }
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      if (activeFolderFilter !== 'all' && f.folderId !== activeFolderFilter) {
        return false;
      }
      if (q && !f.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [files, activeFolderFilter, searchQuery]);

  const handlePinToggle = (file: DriveImageFile) => {
    if (pinnedFile?.id === file.id) {
      onPinFile(null);
    } else {
      onPinFile({
        ...file,
        blobUrl: blobUrls[file.id] || file.thumbnailLink,
      });
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Header & Connection Status */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Google Drive Reference Library
          </h2>
          <p className="text-xs text-slate-500 truncate">
            {user
              ? `${user.email || user.displayName} · ${allFolders.length} linked folders`
              : `${allFolders.length} Fotona LightWalker folders ready`}
          </p>
        </div>
        {user && !needsAuth && (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        )}
      </div>

      {!isOnline && (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 flex items-start gap-2.5 text-left"
        >
          <WifiOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-amber-950">
              Offline Mode — Google Drive Unavailable
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Live Google Drive folders and Google Sign-In require an internet
              connection. All 4 laser consoles, preset catalogs, TeGI tissue
              effects, and Teaching slide PNG exports remain fully available
              offline.
            </p>
          </div>
        </div>
      )}

      {needsAuth ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-center space-y-4">
          <div className="mx-auto w-10 h-10 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Load Both Screenshot Folders
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sign in with Google to load LightWalker screenshots from both of
              your shared Drive folders, compare them side-by-side, and link
              exact settings to any screen.
            </p>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleLogin}
              disabled={isLoggingIn || !isOnline}
              className="gsi-material-button disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="gsi-material-button-state" />
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                </span>
              </div>
            </button>
          </div>

          {error && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              {error}
            </p>
          )}
        </div>
      ) : (
        <>
          {/* Folder Filter Pills + Refresh / Add */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveFolderFilter('all')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                activeFolderFilter === 'all'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({files.length})
            </button>
            {allFolders.map((folder) => {
              const count = files.filter((f) => f.folderId === folder.folderId).length;
              const isActive = activeFolderFilter === folder.folderId;
              return (
                <div key={folder.id} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => setActiveFolderFilter(folder.folderId)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {folder.label.replace(/\s*\(.*\)/, '')} ({count})
                  </button>
                  {!folder.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomFolder(folder.folderId)}
                      title="Remove custom folder"
                      className="ml-0.5 p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Search + Refresh + Add Folder Controls */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter screenshots..."
                aria-label="Filter screenshots by filename"
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddFolder((prev) => !prev)}
              title="Add another Google Drive folder"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
            <button
              type="button"
              disabled={loading || !isOnline}
              onClick={() => loadAllFolders()}
              title="Reload Drive folders"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-md transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {showAddFolder && (
            <form
              onSubmit={handleAddFolder}
              className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2"
            >
              <input
                type="text"
                value={newFolderLabel}
                onChange={(e) => setNewFolderLabel(e.target.value)}
                placeholder="Folder label (e.g. NightLase Screens)"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  required
                  value={newFolderInput}
                  onChange={(e) => setNewFolderInput(e.target.value)}
                  placeholder="Paste Google Drive folder URL or ID"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md whitespace-nowrap"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              {error}
            </div>
          )}

          {/* Pinned Reference Banner */}
          {pinnedFile && (
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-sky-900 truncate">
                  Pinned: {pinnedFile.name}
                </span>
                <button
                  type="button"
                  onClick={() => onPinFile(null)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-sky-800 hover:bg-sky-100 rounded"
                >
                  <PinOff className="w-3 h-3" />
                  <span>Unpin</span>
                </button>
              </div>
              {pinnedFile.blobUrl && (
                <img
                  src={pinnedFile.blobUrl}
                  alt={pinnedFile.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-36 object-contain bg-slate-950 rounded border border-sky-200"
                />
              )}
            </div>
          )}

          {/* Gallery Grid */}
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Loading screenshots from Google Drive folders...
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
              {files.length === 0
                ? 'No image screenshots found in the connected Drive folders.'
                : 'No screenshots match your filter.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-0.5">
              {filteredFiles.map((file) => {
                const imgSrc = blobUrls[file.id];
                const isPinned = pinnedFile?.id === file.id;
                const savedPreset = savedMappings[file.id];
                const detectedPreset = parseSettingsFromFilename(file.name);
                const canApply = Boolean(savedPreset || detectedPreset);

                return (
                  <div
                    key={file.id}
                    className={`rounded-lg border overflow-hidden bg-white transition-colors ${
                      isPinned ? 'border-sky-500' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxFile({
                          ...file,
                          blobUrl: imgSrc || file.thumbnailLink,
                        })
                      }
                      className="w-full aspect-video bg-slate-900 relative group block overflow-hidden"
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={file.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1 p-2">
                          <ImageIcon className="w-5 h-5" />
                          <span className="text-[10px] truncate max-w-full">
                            {file.name}
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <ZoomIn className="w-5 h-5 text-white" />
                      </div>
                    </button>

                    <div className="p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="text-[11px] font-medium text-slate-700 truncate"
                          title={file.name}
                        >
                          {file.name}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {canApply && (
                            <button
                              type="button"
                              onClick={() => handleApplyFromScreenshot(file)}
                              title={
                                savedPreset
                                  ? `Apply saved settings (${savedPreset.label})`
                                  : 'Apply detected filename parameters'
                              }
                              aria-label="Apply settings to simulator"
                              className="p-1 text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleLinkCurrentSettings(file)}
                            title="Link current LightWalker console settings to this screenshot"
                            aria-label="Link current settings to screenshot"
                            className={`p-1 rounded transition-colors ${
                              savedPreset
                                ? 'text-sky-700 bg-sky-50'
                                : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            <BookmarkCheck className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePinToggle(file)}
                            aria-label={isPinned ? 'Unpin reference' : 'Pin as reference'}
                            className={`p-1 rounded transition-colors ${
                              isPinned
                                ? 'bg-sky-600 text-white'
                                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                            title={isPinned ? 'Unpin reference' : 'Pin as reference'}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      {file.folderLabel && (
                        <div className="text-[10px] text-slate-400 truncate">
                          {file.folderLabel}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>{filteredFiles.length} image(s)</span>
            <a
              href={`https://drive.google.com/drive/folders/${
                activeFolderFilter === 'all'
                  ? DEFAULT_DRIVE_FOLDERS[0].folderId
                  : activeFolderFilter
              }`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-700 hover:underline"
            >
              <span>Open in Drive</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </>
      )}

      {/* Lightbox Preview Modal */}
      {lightboxFile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxFile.name}
        >
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-5xl w-full overflow-hidden shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800">
              <div className="min-w-0">
                <div className="text-sm font-medium text-white truncate">
                  {lightboxFile.name}
                </div>
                {lightboxFile.folderLabel && (
                  <div className="text-xs text-slate-400">
                    {lightboxFile.folderLabel}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleLinkCurrentSettings(lightboxFile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-md border border-slate-700"
                >
                  <BookmarkCheck className="w-3.5 h-3.5 text-sky-400" />
                  <span>Link Current Console Settings</span>
                </button>
                {(savedMappings[lightboxFile.id] ||
                  parseSettingsFromFilename(lightboxFile.name)) && (
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyFromScreenshot(lightboxFile);
                      setLightboxFile(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-md"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Load Settings to Console</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handlePinToggle(lightboxFile);
                    setLightboxFile(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white rounded-md"
                >
                  <Pin className="w-3.5 h-3.5" />
                  <span>
                    {pinnedFile?.id === lightboxFile.id
                      ? 'Unpin Reference'
                      : 'Pin Side-by-Side'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxFile(null)}
                  aria-label="Close preview"
                  className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-black flex items-center justify-center max-h-[80vh]">
              {lightboxFile.blobUrl ? (
                <img
                  src={lightboxFile.blobUrl}
                  alt={lightboxFile.name}
                  referrerPolicy="no-referrer"
                  className="max-h-[74vh] w-auto object-contain"
                />
              ) : (
                <div className="py-20 text-slate-400 text-sm">
                  Image preview unavailable.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
