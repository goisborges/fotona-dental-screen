import React, { useState } from 'react';
import { Download, FolderUp, RotateCcw, Trash2, Upload } from 'lucide-react';
import { LIGHTWALKER_CATEGORIES } from '../data/protocols';
import {
  DEFAULT_GUI_ASSETS,
  GuiAssetOverrides,
  matchAssetSlotFromFilename,
  readFileAsDataUrl,
} from '../data/guiAssets';
import {
  HandpieceTileIcon,
  PulseTileIcon,
  WaveTileIcon,
} from './LightWalkerIcons';
import { ProtocolCategory } from '../types/laser';

interface GuiAssetsPanelProps {
  assets: GuiAssetOverrides;
  onChangeAssets: (next: GuiAssetOverrides) => void;
}

type TileSlotKey = 'wavelengthTileIcon' | 'handpieceTileIcon' | 'pulseTileIcon';

export const GuiAssetsPanel: React.FC<GuiAssetsPanelProps> = ({
  assets,
  onChangeAssets,
}) => {
  const [batchMessage, setBatchMessage] = useState<string | null>(null);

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
