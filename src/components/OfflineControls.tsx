import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  Download,
  HardDriveDownload,
  Laptop,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { OfflinePwaState } from '../hooks/useOfflinePwa';

interface OfflineControlsProps {
  pwa: OfflinePwaState;
  cachedCustomPhotoCount: number;
}

export const OfflineControls: React.FC<OfflineControlsProps> = ({
  pwa,
  cachedCustomPhotoCount,
}) => {
  const [openPanel, setOpenPanel] = useState<'status' | 'install-help' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openPanel) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpenPanel(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPanel(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openPanel]);

  const handleInstallClick = async () => {
    if (pwa.canPromptInstall) {
      await pwa.promptInstall();
      setOpenPanel(null);
      return;
    }
    setOpenPanel((prev) => (prev === 'install-help' ? null : 'install-help'));
  };

  const badgeConfig = !pwa.isOnline
    ? {
        label: 'Offline',
        dotClass: 'bg-amber-500',
        btnClass:
          'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100',
        Icon: WifiOff,
      }
    : pwa.needRefresh
    ? {
        label: 'Update Ready',
        dotClass: 'bg-sky-500',
        btnClass: 'bg-sky-50 text-sky-900 border-sky-300 hover:bg-sky-100',
        Icon: RefreshCw,
      }
    : pwa.offlineReady
    ? {
        label: 'Offline Ready',
        dotClass: 'bg-emerald-500',
        btnClass:
          'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100',
        Icon: CheckCircle2,
      }
    : {
        label: 'Prep Offline',
        dotClass: 'bg-slate-400',
        btnClass:
          'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100',
        Icon: Wifi,
      };

  const StatusIcon = badgeConfig.Icon;

  return (
    <div ref={containerRef} className="relative flex items-center gap-2 shrink-0">
      {/* Offline Status Badge Button */}
      <button
        type="button"
        onClick={() =>
          setOpenPanel((prev) => (prev === 'status' ? null : 'status'))
        }
        aria-expanded={openPanel === 'status'}
        title="Check offline training readiness"
        className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${badgeConfig.btnClass}`}
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${badgeConfig.dotClass}`} />
        <StatusIcon
          className={`w-3.5 h-3.5 shrink-0 ${
            pwa.isPreparingCache ? 'animate-spin' : ''
          }`}
        />
        <span className="hidden sm:inline">{badgeConfig.label}</span>
      </button>

      {/* Install App Button (hidden once running inside installed desktop window) */}
      {!pwa.isInstalled && (
        <button
          type="button"
          onClick={handleInstallClick}
          aria-expanded={openPanel === 'install-help'}
          title={
            pwa.canPromptInstall
              ? 'Install LightWalker Studio to this laptop for offline training'
              : 'How to install LightWalker Studio on Chrome or Edge'
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-sky-700 shrink-0" />
          <span>Install App</span>
        </button>
      )}

      {/* Offline Readiness Popover */}
      {openPanel === 'status' && (
        <div
          role="dialog"
          aria-label="Offline training readiness"
          className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl p-4 z-50 text-left space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Offline Training Readiness
              </h3>
              <p className="text-xs text-slate-500">
                Pre-flight check for remote Chrome & Edge laptops
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpenPanel(null)}
              aria-label="Close offline status"
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-600 font-medium">Network Connection</span>
              <span
                className={`font-semibold ${
                  pwa.isOnline ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {pwa.isOnline ? 'Online' : 'Offline Mode Active'}
              </span>
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-600 font-medium">Offline App Shell</span>
              <span
                className={`font-semibold ${
                  pwa.swRegistered ? 'text-emerald-700' : 'text-slate-600'
                }`}
              >
                {pwa.swRegistered ? 'Service Worker Active' : 'Initializing...'}
              </span>
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-600 font-medium">
                Consoles, Icons & Presets
              </span>
              <span
                className={`font-semibold font-mono-tabular ${
                  pwa.cachedAssetCount >= pwa.totalCoreAssetCount - 1
                    ? 'text-emerald-700'
                    : 'text-slate-700'
                }`}
              >
                {pwa.cachedAssetCount} / {pwa.totalCoreAssetCount} cached
              </span>
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-600 font-medium">Global Laser Photos</span>
              <span className="font-semibold text-slate-800">
                {cachedCustomPhotoCount > 0
                  ? `${cachedCustomPhotoCount} custom + defaults cached`
                  : '4 default system photos cached'}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-600 flex items-start gap-2">
            <CloudOff className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
            <span>
              All 4 laser consoles, parameter presets, TeGI visuals, and Teaching
              slide PNG exports work without internet. Only Google Drive folders
              and Admin Google Sign-In require Wi-Fi.
            </span>
          </div>

          {pwa.swError && (
            <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
              {pwa.swError}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-400">
              {pwa.lastVerifiedAt
                ? `Last verified at ${pwa.lastVerifiedAt}`
                : 'Verify once before traveling'}
            </span>
            <div className="flex items-center gap-2">
              {pwa.needRefresh && (
                <button
                  type="button"
                  onClick={() => void pwa.updateApp()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reload Update</span>
                </button>
              )}
              <button
                type="button"
                disabled={!pwa.isOnline || pwa.isPreparingCache}
                onClick={() => void pwa.prepareOfflineCache()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
              >
                <HardDriveDownload
                  className={`w-3.5 h-3.5 ${
                    pwa.isPreparingCache ? 'animate-pulse' : ''
                  }`}
                />
                <span>
                  {pwa.isPreparingCache ? 'Caching...' : 'Verify & Pre-Cache'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Install Instructions Popover when browser native prompt is unavailable */}
      {openPanel === 'install-help' && (
        <div
          role="dialog"
          aria-label="Install LightWalker Studio"
          className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl p-4 z-50 text-left space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-700 shrink-0">
                <Laptop className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Install on Chrome or Edge
                </h3>
                <p className="text-[11px] text-slate-500">
                  Run as a standalone offline desktop app
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenPanel(null)}
              aria-label="Close install instructions"
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {pwa.isEmbeddedIframe ? (
            <p className="text-xs text-slate-600 leading-relaxed bg-amber-50 border border-amber-200 rounded-lg p-2.5">
              You are viewing LightWalker Studio inside an embedded preview frame.
              Open the Shared App URL directly in a standalone Chrome or Edge tab,
              then click <strong>Install App</strong> (or the install icon in the
              address bar).
            </p>
          ) : (
            <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                In <strong>Chrome</strong> or <strong>Edge</strong>, look for the{' '}
                <strong>Install</strong> icon on the right side of the address
                bar.
              </li>
              <li>
                Or open the browser menu (<strong>⋮</strong> / <strong>⋯</strong>)
                and choose <strong>Cast, save, and share → Install page as app</strong>{' '}
                (Edge: <strong>Apps → Install this site as an app</strong>).
              </li>
              <li>
                Click <strong>Offline Ready → Verify & Pre-Cache</strong> before
                disconnecting Wi-Fi.
              </li>
            </ol>
          )}
        </div>
      )}
    </div>
  );
};
