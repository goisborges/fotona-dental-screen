import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { CLASSIC_ASSET_DEFAULT_PATHS } from '../classic/assets';
import { DEFAULT_GUI_ASSETS } from '../data/guiAssets';
import { DEFAULT_SYSTEM_PHOTOS, fetchGlobalSystemPhotos } from '../services/systemAssetsSync';
import { MAX_CUSTOM_ICON_URLS } from '../max/MaxIcons';
import { LaserModelId } from '../types/laser';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const OFFLINE_CACHE_NAME = 'lightwalker-local-assets';
const LAST_VERIFIED_KEY = 'lightwalker_offline_verified_at_v1';

const CORE_STATIC_ASSET_URLS: string[] = Array.from(
  new Set(
    [
      '/',
      '/icons/pwa-192x192.png',
      '/icons/pwa-512x512.png',
      DEFAULT_GUI_ASSETS.fotonaLogoUrl,
      DEFAULT_GUI_ASSETS.fotonaScreenLogoUrl,
      DEFAULT_GUI_ASSETS.wavelengthTileIcon,
      DEFAULT_GUI_ASSETS.handpieceTileIcon,
      DEFAULT_GUI_ASSETS.pulseTileIcon,
      ...Object.values(DEFAULT_GUI_ASSETS.categoryIcons),
      ...Object.values(MAX_CUSTOM_ICON_URLS),
      ...Object.values(DEFAULT_SYSTEM_PHOTOS),
      ...Object.values(CLASSIC_ASSET_DEFAULT_PATHS).filter((p) =>
        p.startsWith('/assets/')
      ),
      '/assets/aistudio/lwfullR_9c1d74e4.txt',
      '/assets/aistudio/lwmemcfg03_44fd7893.txt',
      '/assets/aistudio/lwmemcfg01_8b1f03ae.txt',
      '/assets/aistudio/lwfull_abcc60b4.txt',
      '/assets/aistudio/lwrswp_f03989b3.txt',
    ].filter((u): u is string => typeof u === 'string' && u.length > 0)
  )
);

export interface OfflinePwaState {
  isOnline: boolean;
  isInstalled: boolean;
  isEmbeddedIframe: boolean;
  canPromptInstall: boolean;
  swRegistered: boolean;
  offlineReady: boolean;
  needRefresh: boolean;
  isPreparingCache: boolean;
  cachedAssetCount: number;
  totalCoreAssetCount: number;
  lastVerifiedAt: string | null;
  swError: string | null;
  promptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  updateApp: () => Promise<void>;
  prepareOfflineCache: () => Promise<Partial<Record<LaserModelId, string>> | null>;
}

function readIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function readIsIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function useOfflinePwa(
  onPhotosSynced?: (photos: Partial<Record<LaserModelId, string>>) => void
): OfflinePwaState {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(readIsStandalone);
  const [isEmbeddedIframe] = useState<boolean>(readIsIframe);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [swRegistered, setSwRegistered] = useState<boolean>(false);
  const [offlineReady, setOfflineReady] = useState<boolean>(false);
  const [needRefresh, setNeedRefresh] = useState<boolean>(false);
  const [isPreparingCache, setIsPreparingCache] = useState<boolean>(false);
  const [cachedAssetCount, setCachedAssetCount] = useState<number>(0);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_VERIFIED_KEY);
    } catch {
      return null;
    }
  });
  const [swError, setSwError] = useState<string | null>(null);

  const updateSwFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const onPhotosSyncedRef = useRef(onPhotosSynced);

  useEffect(() => {
    onPhotosSyncedRef.current = onPhotosSynced;
  }, [onPhotosSynced]);

  const inspectCachedAssets = useCallback(async () => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    try {
      let hits = 0;
      await Promise.all(
        CORE_STATIC_ASSET_URLS.map(async (url) => {
          const match = await caches.match(url, { ignoreSearch: true });
          if (match) hits += 1;
        })
      );
      setCachedAssetCount(hits);
      if (hits >= CORE_STATIC_ASSET_URLS.length - 1) {
        setOfflineReady(true);
      }
    } catch {
      // Cache inspection may fail in restricted contexts
    }
  }, []);

  const prepareOfflineCache = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      await inspectCachedAssets();
      return null;
    }
    setIsPreparingCache(true);
    setSwError(null);
    let syncedPhotos: Partial<Record<LaserModelId, string>> | null = null;
    try {
      if ('caches' in window) {
        const cache = await caches.open(OFFLINE_CACHE_NAME);
        await Promise.all(
          CORE_STATIC_ASSET_URLS.map(async (url) => {
            try {
              const existing = await caches.match(url, { ignoreSearch: true });
              if (!existing) {
                const res = await fetch(url, { cache: 'default' });
                if (res.ok) {
                  await cache.put(url, res.clone());
                }
              }
            } catch {
              // Individual fetch failure will be reflected in cachedAssetCount
            }
          })
        );
      }

      try {
        syncedPhotos = await fetchGlobalSystemPhotos();
        onPhotosSyncedRef.current?.(syncedPhotos);
      } catch {
        // Keep cached photos if remote sync is unavailable
      }

      await inspectCachedAssets();
      const stamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastVerifiedAt(stamp);
      try {
        localStorage.setItem(LAST_VERIFIED_KEY, stamp);
      } catch {
        // Ignore storage quota errors
      }
      setOfflineReady(true);
    } catch (err) {
      setSwError(
        err instanceof Error ? err.message : 'Unable to prepare offline cache.'
      );
    } finally {
      setIsPreparingCache(false);
    }
    return syncedPhotos;
  }, [inspectCachedAssets]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleModeChange = (e: MediaQueryListEvent) => setIsInstalled(e.matches);
    mediaQuery.addEventListener('change', handleModeChange);

    if ('serviceWorker' in navigator) {
      const updateSW = registerSW({
        immediate: true,
        onOfflineReady() {
          setOfflineReady(true);
          void inspectCachedAssets();
        },
        onNeedRefresh() {
          setNeedRefresh(true);
        },
        onRegisteredSW(_swUrl, registration) {
          setSwRegistered(true);
          if (registration?.active) {
            setOfflineReady(true);
          }
          void inspectCachedAssets();
        },
        onRegisterError(error) {
          setSwError(
            error instanceof Error
              ? error.message
              : 'Service worker registration failed.'
          );
        },
      });
      updateSwFnRef.current = updateSW;

      navigator.serviceWorker.ready
        .then(() => {
          setSwRegistered(true);
          void inspectCachedAssets();
        })
        .catch(() => {
          // Ignore readiness check failure in restricted environments
        });
    } else {
      void inspectCachedAssets();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener('change', handleModeChange);
    };
  }, [inspectCachedAssets]);

  const promptInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'unavailable'
  > => {
    if (!deferredPrompt) {
      return 'unavailable';
    }
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
    return outcome;
  }, [deferredPrompt]);

  const updateApp = useCallback(async () => {
    if (updateSwFnRef.current) {
      await updateSwFnRef.current(true);
    } else {
      window.location.reload();
    }
  }, []);

  return {
    isOnline,
    isInstalled,
    isEmbeddedIframe,
    canPromptInstall: Boolean(deferredPrompt),
    swRegistered,
    offlineReady,
    needRefresh,
    isPreparingCache,
    cachedAssetCount,
    totalCoreAssetCount: CORE_STATIC_ASSET_URLS.length,
    lastVerifiedAt,
    swError,
    promptInstall,
    updateApp,
    prepareOfflineCache,
  };
}
