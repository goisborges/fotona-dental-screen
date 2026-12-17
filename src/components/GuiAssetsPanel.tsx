import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Download,
  FolderUp,
  Globe,
  Layers,
  Loader2,
  LogIn,
  Monitor,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { GUI_PLATFORMS, LASER_MODEL_LIST } from '../data/laserModels';
import { LIGHTWALKER_CATEGORIES } from '../data/protocols';
import {
  DEFAULT_GUI_ASSETS,
  GuiAssetOverrides,
  matchAssetSlotFromFilename,
  readFileAsDataUrl,
} from '../data/guiAssets';
import {
  ADMIN_PUBLISHER_EMAIL,
  DEFAULT_SYSTEM_PHOTOS,
  isGlobalPhotoAdmin,
} from '../services/systemAssetsSync';
import {
  HandpieceTileIcon,
  PulseTileIcon,
  WaveTileIcon,
} from './LightWalkerIcons';
import {
  LaserModelId,
  LaserModelProfile,
  ProtocolCategory,
} from '../types/laser';

interface GuiAssetsPanelProps {
  activeModelProfile?: LaserModelProfile;
  assets: GuiAssetOverrides;
  onChangeAssets: (next: GuiAssetOverrides) => void;
  systemPhotos?: Partial<Record<LaserModelId, string>>;
  firebaseUser?: User | null;
  onSignInAdmin?: () => Promise<void>;
  onUploadSystemPhoto?: (modelId: LaserModelId, file: File) => Promise<void>;
  onResetSystemPhoto?: (modelId: LaserModelId) => Promise<void>;
}

type TileSlotKey = 'wavelengthTileIcon' | 'handpieceTileIcon' | 'pulseTileIcon';

export const GuiAssetsPanel: React.FC<GuiAssetsPanelProps> = ({
  activeModelProfile,
  assets,
  onChangeAssets,
  systemPhotos = {},
  firebaseUser = null,
  onSignInAdmin,
  onUploadSystemPhoto,
  onResetSystemPhoto,
}) => {
  const [batchMessage, setBatchMessage] = useState<string | null>(null);
  const [busyModelId, setBusyModelId] = useState<LaserModelId | null>(null);
  const [signingInAdmin, setSigningInAdmin] = useState(false);
  const [systemPhotoStatus, setSystemPhotoStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const canPublishGlobal = isGlobalPhotoAdmin(firebaseUser);

  const handleSystemPhotoSelected = async (
    modelId: LaserModelId,
    modelName: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadSystemPhoto) return;
    setSystemPhotoStatus(null);
    setBusyModelId(modelId);
    try {
      await onUploadSystemPhoto(modelId, file);
      setSystemPhotoStatus({
        type: 'success',
        text: `Published global ${modelName} photo for all users.`,
      });
    } catch (err) {
      setSystemPhotoStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : `Failed to publish ${modelName} photo.`,
      });
    } finally {
      setBusyModelId(null);
    }
  };

  const handleSystemPhotoReset = async (
    modelId: LaserModelId,
    modelName: string
  ) => {
    if (!onResetSystemPhoto) return;
    setSystemPhotoStatus(null);
    setBusyModelId(modelId);
    try {
      await onResetSystemPhoto(modelId);
      setSystemPhotoStatus({
        type: 'success',
        text: `Restored default ${modelName} photo for all users.`,
      });
    } catch (err) {
      setSystemPhotoStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : `Failed to reset ${modelName} photo.`,
      });
    } finally {
      setBusyModelId(null);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    onChangeAssets({ ...assets, fotonaLogoUrl: dataUrl });
  };

  const handleTileUpload = async (
    key: TileSlotKey,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    onChangeAssets({ ...assets, [key]: dataUrl });
  };

  const handleCategoryUpload = async (
    category: ProtocolCategory,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    onChangeAssets({
      ...assets,
      categoryIcons: { ...assets.categoryIcons, [category]: dataUrl },
    });
  };

  const handleBatchUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const next: GuiAssetOverrides = {
      ...assets,
      categoryIcons: { ...assets.categoryIcons },
    };

    let matchedCount = 0;
    const unmatched: string[] = [];

    for (const file of files) {
      const target = matchAssetSlotFromFilename(file.name);
      if (!target) {
        unmatched.push(file.name);
        continue;
      }
      const dataUrl = await readFileAsDataUrl(file);
      if (target.kind === 'top') {
        next[target.key] = dataUrl;
      } else {
        next.categoryIcons[target.category] = dataUrl;
      }
      matchedCount++;
    }

    onChangeAssets(next);
    if (unmatched.length > 0) {
      setBatchMessage(
        `Matched ${matchedCount} file(s). Unmatched: ${unmatched.slice(0, 3).join(', ')}${
          unmatched.length > 3 ? ` (+${unmatched.length - 3} more)` : ''
        }`
      );
    } else {
      setBatchMessage(`Matched all ${matchedCount} file(s) automatically.`);
    }
    e.target.value = '';
  };

  const handleExportPack = () => {
    const blob = new Blob([JSON.stringify(assets, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lightwalker-gui-assets.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportPack = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<GuiAssetOverrides>;
      onChangeAssets({
        fotonaLogoUrl: parsed.fotonaLogoUrl ?? assets.fotonaLogoUrl,
        fotonaScreenLogoUrl:
          parsed.fotonaScreenLogoUrl ?? assets.fotonaScreenLogoUrl,
        wavelengthTileIcon: parsed.wavelengthTileIcon ?? assets.wavelengthTileIcon,
        handpieceTileIcon: parsed.handpieceTileIcon ?? assets.handpieceTileIcon,
        pulseTileIcon: parsed.pulseTileIcon ?? assets.pulseTileIcon,
        categoryIcons: {
          ...assets.categoryIcons,
          ...(parsed.categoryIcons ?? {}),
        },
      });
      setBatchMessage('Imported GUI asset pack.');
    } catch {
      setBatchMessage('Invalid asset pack JSON file.');
    }
    e.target.value = '';
  };

  const tileSlots: Array<{
    key: TileSlotKey;
    label: string;
    subtitle: string;
    fallback: React.ReactNode;
  }> = [
    {
      key: 'wavelengthTileIcon',
      label: 'Wavelength Tile Icon',
      subtitle: 'Shown under 2940 / 1064',
      fallback: <WaveTileIcon />,
    },
    {
      key: 'handpieceTileIcon',
      label: 'Handpiece Tile Icon',
      subtitle: 'Shown under H02 / H14 / R21',
      fallback: <HandpieceTileIcon />,
    },
    {
      key: 'pulseTileIcon',
      label: 'Pulse Mode Tile Icon',
      subtitle: 'Shown under MSP / SSP / QSP',
      fallback: <PulseTileIcon />,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            GUI Logos & Icons
          </h2>
          <p className="text-xs text-slate-500">
            Replace the Fotona logo, 3 top-right tile icons & category images
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onChangeAssets(DEFAULT_GUI_ASSETS);
            setBatchMessage(null);
          }}
          title="Reset all icons to app defaults"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Laser System Card Photos (Global via Firestore) */}
      {onUploadSystemPhoto && onResetSystemPhoto && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#2B5B84]" />
                <span>Laser System Card Photos (4)</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Shared globally across all users in the System Picker
              </p>
            </div>
          </div>

          {!firebaseUser ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-2">
              <span className="text-[11px] text-slate-600">
                Sign in to publish changes globally
              </span>
              {onSignInAdmin && (
                <button
                  type="button"
                  disabled={signingInAdmin}
                  onClick={async () => {
                    setSigningInAdmin(true);
                    setSystemPhotoStatus(null);
                    try {
                      await onSignInAdmin();
                    } catch (err) {
                      setSystemPhotoStatus({
                        type: 'error',
                        text:
                          err instanceof Error
                            ? err.message
                            : 'Google sign-in failed.',
                      });
                    } finally {
                      setSigningInAdmin(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap shrink-0"
                >
                  {signingInAdmin ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <LogIn className="w-3 h-3" />
                  )}
                  <span>Sign in</span>
                </button>
              )}
            </div>
          ) : !canPublishGlobal ? (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800">
              Signed in as {firebaseUser.email}. Only verified admin ({ADMIN_PUBLISHER_EMAIL}) can publish global photos.
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium px-0.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Publishing enabled · {firebaseUser.email}
              </span>
            </div>
          )}

          {systemPhotoStatus && (
            <div
              className={`rounded-md border px-2.5 py-1.5 text-[11px] ${
                systemPhotoStatus.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {systemPhotoStatus.text}
            </div>
          )}

          <div className="space-y-2">
            {LASER_MODEL_LIST.map((model) => {
              const globalOverride = systemPhotos[model.id];
              const previewSrc = globalOverride || DEFAULT_SYSTEM_PHOTOS[model.id];
              const isBusy = busyModelId === model.id;

              return (
                <div
                  key={model.id}
                  className="flex items-center justify-between gap-2.5 p-2 rounded-md border border-slate-200 bg-white"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-16 h-12 rounded border border-slate-200 bg-[#f3f2ee] overflow-hidden shrink-0">
                      <img
                        src={previewSrc}
                        alt={model.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {model.name}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap ${
                            model.guiPlatform === 'android'
                              ? 'bg-sky-50 text-[#2B5B84] border border-sky-200'
                              : 'bg-blue-50 text-[#2a63c8] border border-blue-200'
                          }`}
                        >
                          {GUI_PLATFORMS[model.guiPlatform].shortLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {globalOverride ? 'Global custom photo' : 'Bundled studio photo'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {globalOverride && (
                      <button
                        type="button"
                        disabled={!canPublishGlobal || isBusy}
                        onClick={() => handleSystemPhotoReset(model.id, model.name)}
                        title={`Reset ${model.name} to default photo`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <label
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded whitespace-nowrap ${
                        canPublishGlobal && !isBusy
                          ? 'text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer'
                          : 'text-slate-400 bg-slate-100 cursor-not-allowed opacity-60'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Upload className="w-3 h-3" />
                      )}
                      <span>{isBusy ? 'Saving...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={!canPublishGlobal || isBusy}
                        onChange={(e) =>
                          handleSystemPhotoSelected(model.id, model.name, e)
                        }
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Android GUI Shared Assets Banner */}
      <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E4466]">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Android GUI Assets (Shared)</span>
          </div>
          {activeModelProfile && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-sky-200 text-slate-700 whitespace-nowrap">
              Active: {GUI_PLATFORMS[activeModelProfile.guiPlatform].shortLabel}
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-700 leading-relaxed">
          The logos, 3 top-right tile icons, and category images below apply
          together across <strong>SkyPulse</strong>,{' '}
          <strong>LightWalker II</strong>, and <strong>LightWalker Max</strong>.
        </p>
        {activeModelProfile?.guiPlatform === 'windows-classic' && (
          <div className="flex items-start gap-1.5 pt-1 border-t border-sky-200/80 text-[11px] text-[#2a63c8]">
            <Monitor className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              <strong>Windows Classic GUI (LightWalker NE)</strong> is active —
              edit its category &amp; Ready/Standby icons on the console via{' '}
              <strong>More → Icons</strong>.
            </span>
          </div>
        )}
      </div>

      {/* Batch Upload & Pack Transfer */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
        <div className="grid grid-cols-3 gap-1.5">
          <label className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer transition-colors">
            <FolderUp className="w-3.5 h-3.5 shrink-0" />
            <span>Batch Upload</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleBatchUpload}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={handleExportPack}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Export JSON</span>
          </button>
          <label className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Import JSON</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportPack}
              className="hidden"
            />
          </label>
        </div>
        {batchMessage && (
          <p className="text-[11px] text-slate-600 leading-snug">{batchMessage}</p>
        )}
      </div>

      {/* Fotona Logo Slot */}
      <div className="rounded-lg border border-slate-200 p-3 bg-slate-50 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800">
            Fotona Brand Logo
          </span>
          {assets.fotonaLogoUrl && (
            <button
              type="button"
              onClick={() =>
                onChangeAssets({ ...assets, fotonaLogoUrl: undefined })
              }
              className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="h-11 px-3 rounded bg-[#23262B] border border-slate-700 flex items-center justify-center min-w-[120px]">
            {assets.fotonaLogoUrl ? (
              <img
                src={assets.fotonaLogoUrl}
                alt="Fotona Logo"
                className="max-h-8 w-auto object-contain"
              />
            ) : (
              <span className="text-xs font-semibold text-slate-400">
                Built-in text
              </span>
            )}
          </div>
          <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-slate-600" />
            <span>Upload Bezel Logo</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="pt-2 border-t border-slate-200 flex items-center gap-3">
          <div className="h-11 px-3 rounded bg-[#ECEFF2] border border-slate-300 flex items-center justify-center min-w-[120px]">
            {assets.fotonaScreenLogoUrl ? (
              <img
                src={assets.fotonaScreenLogoUrl}
                alt="In-Screen Fotona Logo"
                className="max-h-8 w-auto object-contain mix-blend-multiply"
              />
            ) : (
              <span className="text-xs font-semibold text-slate-500">
                Built-in text
              </span>
            )}
          </div>
          <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-slate-600" />
            <span>Upload Screen Logo</span>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const dataUrl = await readFileAsDataUrl(file);
                onChangeAssets({ ...assets, fotonaScreenLogoUrl: dataUrl });
              }}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* The 3 Top-Right Parameter Tile Icons */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-800">
          Top-Right Console Tile Icons (3)
        </h3>
        <div className="space-y-2">
          {tileSlots.map((slot) => {
            const customUrl = assets[slot.key];
            return (
              <div
                key={slot.key}
                className="flex items-center justify-between gap-2.5 p-2 rounded-md border border-slate-200 bg-white"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-10 rounded bg-[#141926] flex items-center justify-center shrink-0 overflow-hidden">
                    {customUrl ? (
                      <img
                        src={customUrl}
                        alt={slot.label}
                        className="w-9 h-9 object-contain mix-blend-screen"
                      />
                    ) : (
                      slot.fallback
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-800 truncate">
                      {slot.label}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {slot.subtitle}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {customUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeAssets({ ...assets, [slot.key]: undefined })
                      }
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Clear custom icon"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleTileUpload(slot.key, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Treatment Category Icons */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-800">
          Treatment Category Images ({LIGHTWALKER_CATEGORIES.length})
        </h3>
        <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5">
          {LIGHTWALKER_CATEGORIES.map((cat) => {
            const customUrl = assets.categoryIcons[cat];
            return (
              <div
                key={cat}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                    {customUrl ? (
                      <img
                        src={customUrl}
                        alt={cat}
                        className="w-full h-full object-contain scale-110"
                      />
                    ) : (
                      <span className="text-[9px] font-semibold text-slate-400">
                        SVG
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-800 truncate">
                    {cat}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {customUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextCats = { ...assets.categoryIcons };
                        delete nextCats[cat];
                        onChangeAssets({ ...assets, categoryIcons: nextCats });
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Remove custom image"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleCategoryUpload(cat, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
