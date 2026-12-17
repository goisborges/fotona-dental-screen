import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Download,
  Trash2,
} from 'lucide-react';
import {
  DriveImageFile,
  ExportLayout,
  HandpieceSpec,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
  TeachingSlide,
} from '../types/laser';
import { renderTeachingScreenshotPng } from '../utils/exportScreenshot';

import { GuiAssetOverrides } from '../data/guiAssets';
import { areSettingsModified, getProtocolStepSettings } from '../data/protocols';
import { ClassicLiveSnapshot } from '../classic/WindowsClassicConsole';

interface TeachingStudioPanelProps {
  activeModelProfile: LaserModelProfile;
  settings: LaserSettings;
  activeProtocol: LaserProtocol;
  activeStepNumber?: number;
  handpieces: HandpieceSpec[];
  pinnedReference: DriveImageFile | null;
  guiAssets: GuiAssetOverrides;
  classicSnapshot?: ClassicLiveSnapshot | null;
  slides: TeachingSlide[];
  onAddSlide: (slide: TeachingSlide) => void;
  onRemoveSlide: (id: string) => void;
}

export const TeachingStudioPanel: React.FC<TeachingStudioPanelProps> = ({
  activeModelProfile,
  settings,
  activeProtocol,
  activeStepNumber = 1,
  handpieces,
  pinnedReference,
  guiAssets,
  classicSnapshot,
  slides,
  onAddSlide,
  onRemoveSlide,
}) => {
  const defaultCourseForModel = (name: string) =>
    `Fotona ${name} Clinical Training`;

  const [slideTitle, setSlideTitle] = useState('');
  const [presenter, setPresenter] = useState('Dr. Marcos Borges');
  const [courseName, setCourseName] = useState(() =>
    defaultCourseForModel(activeModelProfile.name)
  );
  const lastDefaultCourseRef = useRef(
    defaultCourseForModel(activeModelProfile.name)
  );
  const [clinicalNotes, setClinicalNotes] = useState('');

  useEffect(() => {
    const nextDefault = defaultCourseForModel(activeModelProfile.name);
    setCourseName((prev) =>
      prev === lastDefaultCourseRef.current ? nextDefault : prev
    );
    lastDefaultCourseRef.current = nextDefault;
  }, [activeModelProfile.name]);
  const [layout, setLayout] = useState<ExportLayout>('annotated-slide');
  const [isExporting, setIsExporting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const isClassic =
    activeModelProfile.guiPlatform === 'windows-classic' && Boolean(classicSnapshot);
  const liveSettings =
    isClassic && classicSnapshot ? classicSnapshot.settings : settings;
  const liveProtocolName =
    isClassic && classicSnapshot ? classicSnapshot.procedureName : activeProtocol.name;
  const liveProtocolCategory =
    isClassic && classicSnapshot
      ? classicSnapshot.categoryLabel
      : activeProtocol.category;
  const liveProtocolNote =
    isClassic && classicSnapshot
      ? classicSnapshot.clinicalNote
      : activeProtocol.clinicalNote;

  const effectiveTitle = slideTitle.trim() || liveProtocolName;
  const effectiveNotes = clinicalNotes.trim() || liveProtocolNote;

  const handleCapture = async (autoDownload: boolean) => {
    setIsExporting(true);
    setStatusError(null);
    try {
      const chosenLayout: ExportLayout =
        layout === 'split-comparison' && !pinnedReference
          ? 'annotated-slide'
          : layout;

      const isModified = isClassic
        ? false
        : areSettingsModified(
            liveSettings,
            getProtocolStepSettings(activeProtocol, activeStepNumber)
          );

      const dataUrl = await renderTeachingScreenshotPng({
        title: effectiveTitle,
        presenter: presenter.trim(),
        courseName: courseName.trim(),
        clinicalNotes: effectiveNotes,
        layout: chosenLayout,
        settings: liveSettings,
        protocolName: liveProtocolName,
        protocolCategory: liveProtocolCategory,
        isModified,
        pinnedReference,
        guiAssets,
        handpieces,
        modelProfile: activeModelProfile,
      });

      const newSlide: TeachingSlide = {
        id: `slide-${Date.now()}`,
        title: effectiveTitle,
        presenter: presenter.trim(),
        courseName: courseName.trim(),
        clinicalNotes: effectiveNotes,
        layout: chosenLayout,
        settings: { ...liveSettings },
        protocolName: liveProtocolName,
        protocolCategory: liveProtocolCategory,
        createdAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        dataUrl,
      };

      onAddSlide(newSlide);

      if (autoDownload) {
        triggerDownload(dataUrl, `${slugify(effectiveTitle)}.png`);
      }
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Failed to render screenshot.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyPng = async (slide: TeachingSlide) => {
    try {
      const res = await fetch(slide.dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      setCopiedId(slide.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setStatusError('Clipboard image copy is unavailable in this browser. Use Download PNG instead.');
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="pb-2.5 border-b border-slate-200">
        <h2 className="text-sm font-semibold text-slate-900">
          Teaching Screenshot Studio
        </h2>
        <p className="text-xs text-slate-500">
          Export PNG slides for {activeModelProfile.name} (
          {activeModelProfile.guiPlatform === 'windows-classic' ? '4:3' : '16:10'} Fotona screen)
        </p>
      </div>

      {/* Layout Mode Selector */}
      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1.5">
          Export Layout
        </label>
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setLayout('annotated-slide')}
            className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              layout === 'annotated-slide'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Teaching Slide
          </button>
          <button
            type="button"
            onClick={() => setLayout('console-only')}
            className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              layout === 'console-only'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Console Only
          </button>
          <button
            type="button"
            disabled={!pinnedReference}
            onClick={() => setLayout('split-comparison')}
            title={
              pinnedReference
                ? 'Compare pinned Drive screenshot side-by-side'
                : 'Pin a screenshot from Google Drive first'
            }
            className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              layout === 'split-comparison'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 disabled:opacity-45'
            }`}
          >
            Drive Split
          </button>
        </div>
      </div>

      {/* Slide Metadata Fields */}
      <div className="space-y-2.5">
        <div>
          <label
            htmlFor="slide-title-input"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Slide Title
          </label>
          <input
            id="slide-title-input"
            type="text"
            value={slideTitle}
            onChange={(e) => setSlideTitle(e.target.value)}
            placeholder={liveProtocolName}
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="presenter-input"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Presenter
            </label>
            <input
              id="presenter-input"
              type="text"
              value={presenter}
              onChange={(e) => setPresenter(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label
              htmlFor="course-input"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Course / Event
            </label>
            <input
              id="course-input"
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="slide-notes-input"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Clinical Teaching Notes
          </label>
          <textarea
            id="slide-notes-input"
            rows={3}
            value={clinicalNotes}
            onChange={(e) => setClinicalNotes(e.target.value)}
            placeholder={liveProtocolNote}
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-sky-600"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isExporting}
          onClick={() => handleCapture(true)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>{isExporting ? 'Rendering...' : 'Capture & Download PNG'}</span>
        </button>
        <button
          type="button"
          disabled={isExporting}
          onClick={() => handleCapture(false)}
          className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
        >
          Add to Deck
        </button>
      </div>

      {statusError && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {statusError}
        </p>
      )}

      {/* Captured Teaching Deck */}
      <div className="pt-2 border-t border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-900">
            Captured Teaching Deck ({slides.length})
          </span>
        </div>

        {slides.length === 0 ? (
          <div className="py-6 text-center border border-dashed border-slate-200 rounded-lg text-xs text-slate-500">
            Captured screenshots will appear here for download or clipboard copy.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-0.5">
            {slides.map((slide) => (
              <div
                key={slide.id}
                className="rounded-lg border border-slate-200 bg-white overflow-hidden"
              >
                <img
                  src={slide.dataUrl}
                  alt={slide.title}
                  className="w-full aspect-[16/10] object-contain bg-slate-900 border-b border-slate-200"
                />
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {slide.title}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-slate-500">
                      {slide.settings.wavelength} · {slide.settings.pulseMode} ·{' '}
                      {slide.settings.centerDialMetric === 'J/cm2'
                        ? `${(slide.settings.fluenceJcm2 ?? 0).toFixed(1)} J/cm²`
                        : slide.settings.centerDialMetric === 'W/cm2'
                        ? `${(slide.settings.irradianceWcm2 ?? 0).toFixed(2)} W/cm²`
                        : slide.settings.centerDialMetric === 'W'
                        ? `${slide.settings.powerW.toFixed(2)} W`
                        : slide.settings.centerDialMetric === 'mW'
                        ? `${Math.round(slide.settings.powerW * 1000)} mW`
                        : `${Math.round(slide.settings.energyMj)} mJ`}{' '}
                      · {slide.settings.frequencyHz} Hz
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyPng(slide)}
                      title="Copy PNG to clipboard"
                      aria-label="Copy PNG to clipboard"
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                    >
                      {copiedId === slide.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownload(slide.dataUrl, `${slugify(slide.title)}.png`)
                      }
                      title="Download PNG"
                      aria-label="Download PNG"
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSlide(slide.id)}
                      title="Remove from deck"
                      aria-label="Remove from deck"
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'lightwalker-slide'
  );
}

function triggerDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
