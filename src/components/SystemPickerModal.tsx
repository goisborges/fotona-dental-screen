import React, { useState } from 'react';
import { ArrowRight, Cpu, Layers, Monitor, Power, X } from 'lucide-react';
import {
  GUI_PLATFORMS,
  GUI_PLATFORM_ORDER,
  LASER_MODEL_LIST,
  LASER_MODEL_PROFILES,
  getModelsForGuiPlatform,
} from '../data/laserModels';
import { DEFAULT_SYSTEM_PHOTOS } from '../services/systemAssetsSync';
import { LaserModelId } from '../types/laser';

export interface ModelSummaryInfo {
  protocolCount: number;
  hasCustomImport: boolean;
}

interface SystemPickerModalProps {
  isOpen: boolean;
  canDismiss: boolean;
  activeModelId: LaserModelId;
  lastSavedModelId: LaserModelId | null;
  reason: 'startup' | 'power-on' | 'switch';
  modelSummaries: Record<LaserModelId, ModelSummaryInfo>;
  systemPhotos?: Partial<Record<LaserModelId, string>>;
  onSelectModel: (modelId: LaserModelId) => void;
  onDismiss: () => void;
}

export const SystemPickerModal: React.FC<SystemPickerModalProps> = ({
  isOpen,
  canDismiss,
  activeModelId,
  lastSavedModelId,
  reason,
  modelSummaries,
  systemPhotos = {},
  onSelectModel,
  onDismiss,
}) => {
  const [brokenSrcs, setBrokenSrcs] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  const resumeProfile =
    lastSavedModelId && LASER_MODEL_PROFILES[lastSavedModelId]
      ? LASER_MODEL_PROFILES[lastSavedModelId]
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Select Fotona Laser System"
    >
      <div className="w-full max-w-[1180px] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden my-auto">
        {/* Top Launcher Header */}
        <div className="px-6 py-5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-500">
              {reason === 'power-on'
                ? 'System Boot · Power On'
                : reason === 'switch'
                ? 'Hardware Platform Switcher'
                : 'Clinical Simulator Boot'}
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 mt-0.5 text-balance">
              Select Fotona Laser System
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              SkyPulse, LightWalker II, and LightWalker Max share the <strong>Android GUI</strong> with per-model hardware limits; LightWalker NE runs the <strong>Windows Classic GUI</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {resumeProfile && reason === 'startup' && (
              <button
                type="button"
                onClick={() => onSelectModel(resumeProfile.id)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#2B5B84] bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Resume {resumeProfile.name}</span>
              </button>
            )}
            {canDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Close system selector"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Grouped Platform Sections */}
        <div className="p-6 bg-white space-y-6">
          {GUI_PLATFORM_ORDER.map((platformId) => {
            const platform = GUI_PLATFORMS[platformId];
            const models = getModelsForGuiPlatform(platformId);
            const isAndroid = platformId === 'android';

            return (
              <section key={platformId} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wide uppercase ${
                        isAndroid
                          ? 'bg-sky-50 text-[#2B5B84] border border-sky-200'
                          : 'bg-blue-50 text-[#2a63c8] border border-blue-200'
                      }`}
                    >
                      {isAndroid ? (
                        <Layers className="w-3.5 h-3.5" />
                      ) : (
                        <Monitor className="w-3.5 h-3.5" />
                      )}
                      <span>{platform.name}</span>
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {isAndroid
                        ? `Shared GUI layout & icons across ${models.length} systems`
                        : 'Classic 4:3 Windows-style interface'}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 hidden sm:inline">
                    {models.map((m) => m.name).join(' · ')}
                  </span>
                </div>

                <div
                  className={`grid gap-4 ${
                    isAndroid
                      ? 'grid-cols-1 md:grid-cols-3'
                      : 'grid-cols-1 md:grid-cols-3'
                  }`}
                >
                  {models.map((profile) => {
                    const summary = modelSummaries[profile.id];
                    const isCurrent =
                      profile.id === activeModelId && reason !== 'startup';
                    const supportsNd = profile.wavelengths.includes('Nd:YAG');
                    const isClassic = profile.guiPlatform === 'windows-classic';
                    const imgSrc =
                      systemPhotos[profile.id] || DEFAULT_SYSTEM_PHOTOS[profile.id];
                    const imgBroken = Boolean(brokenSrcs[imgSrc]);

                    return (
                      <div
                        key={profile.id}
                        className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                          isClassic ? 'md:col-span-3 md:flex-row md:items-center md:gap-6' : ''
                        } ${
                          isCurrent
                            ? 'border-[#2B5B84] bg-sky-50/40'
                            : isClassic
                            ? 'border-blue-200 bg-slate-50/80 hover:border-blue-300 hover:bg-white'
                            : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        <div
                          className={`flex flex-col flex-1 min-w-0 ${
                            isClassic ? 'md:flex-row md:items-center md:gap-5' : ''
                          }`}
                        >
                          {/* Small System Product Photo */}
                          <div
                            className={`relative rounded-lg overflow-hidden border border-slate-200/80 bg-[#f3f2ee] shrink-0 ${
                              isClassic
                                ? 'h-[144px] w-full md:w-[240px] mb-3.5 md:mb-0'
                                : 'h-[144px] w-full mb-3.5'
                            }`}
                          >
                            {!imgBroken ? (
                              <img
                                src={imgSrc}
                                alt={`${profile.name} dental laser system`}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenSrcs((prev) => ({
                                    ...prev,
                                    [imgSrc]: true,
                                  }))
                                }
                                className="w-full h-full object-cover object-center"
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-slate-400 bg-gradient-to-b from-slate-50 to-slate-100">
                                <Cpu className="w-7 h-7" />
                                <span className="text-[11px] font-medium text-slate-500">
                                  {profile.name}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col flex-1 min-w-0">
                            {/* Title & Platform Tag */}
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
                                {profile.screenTitle}
                              </h3>
                              <span
                                className={`text-[11px] font-semibold whitespace-nowrap ${
                                  isCurrent
                                    ? 'text-[#2B5B84]'
                                    : isClassic
                                    ? 'text-[#2a63c8]'
                                    : 'text-slate-500'
                                }`}
                              >
                                {isCurrent ? '· Active' : `· ${platform.shortLabel}`}
                              </span>
                            </div>

                            <div className="text-xs font-medium text-slate-700 mt-0.5 leading-snug">
                              {profile.subtitle}
                            </div>

                            <p className="text-xs text-slate-500 mt-2 leading-relaxed line-clamp-3 flex-1">
                              {profile.description}
                            </p>

                            {/* Hardware Specs Table */}
                            <dl
                              className={`mt-3.5 pt-3 border-t border-slate-200 text-xs ${
                                isClassic
                                  ? 'grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2.5'
                                  : 'space-y-2'
                              }`}
                            >
                              <div
                                className={
                                  isClassic
                                    ? 'flex flex-col gap-0.5 min-w-0'
                                    : 'flex items-center justify-between gap-2'
                                }
                              >
                                <dt className="text-[11px] text-slate-500">
                                  Wavelengths
                                </dt>
                                <dd className="font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                                  {supportsNd ? '2940 / 1064 nm' : '2940 nm only'}
                                </dd>
                              </div>
                              <div
                                className={
                                  isClassic
                                    ? 'flex flex-col gap-0.5 min-w-0'
                                    : 'flex items-center justify-between gap-2'
                                }
                              >
                                <dt className="text-[11px] text-slate-500">
                                  Max Power
                                </dt>
                                <dd className="font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                                  {supportsNd
                                    ? `${profile.maxPowerErW} W Er · ${profile.maxPowerNdW} W Nd`
                                    : `${profile.maxPowerErW} W Er:YAG`}
                                </dd>
                              </div>
                              <div
                                className={
                                  isClassic
                                    ? 'flex flex-col gap-0.5 min-w-0'
                                    : 'flex items-center justify-between gap-2'
                                }
                              >
                                <dt className="text-[11px] text-slate-500">
                                  Max Freq
                                </dt>
                                <dd className="font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                                  {supportsNd
                                    ? `${profile.maxFrequencyErHz} / ${profile.maxFrequencyNdHz} Hz`
                                    : `${profile.maxFrequencyErHz} Hz`}
                                </dd>
                              </div>
                              <div
                                className={
                                  isClassic
                                    ? 'flex flex-col gap-0.5 min-w-0'
                                    : 'flex items-center justify-between gap-2'
                                }
                              >
                                <dt className="text-[11px] text-slate-500">
                                  Presets
                                </dt>
                                <dd className="font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                                  {summary.protocolCount}
                                  {summary.hasCustomImport
                                    ? ' · Imported'
                                    : isClassic && summary.protocolCount === 0
                                    ? ' · Import'
                                    : ''}
                                </dd>
                              </div>
                            </dl>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectModel(profile.id)}
                          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                            isClassic ? 'mt-4 md:mt-0 md:w-44' : 'mt-5 w-full'
                          } ${
                            isCurrent
                              ? 'bg-[#2B5B84] hover:bg-[#1E4466] text-white'
                              : 'bg-slate-900 hover:bg-slate-800 text-white'
                          }`}
                        >
                          <span>Boot {profile.name}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Footer note */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            You can switch models anytime from the top bar or import per-system .txt / JSON / CSV settings in Admin → Procedures.
          </span>
          <span className="font-mono-tabular">
            2 GUI Platforms · {LASER_MODEL_LIST.length} Hardware Models
          </span>
        </div>
      </div>
    </div>
  );
};
