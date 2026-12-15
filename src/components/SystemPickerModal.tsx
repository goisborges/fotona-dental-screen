import React from 'react';
import { ArrowRight, Power, X } from 'lucide-react';
import { LASER_MODEL_LIST, LASER_MODEL_PROFILES } from '../data/laserModels';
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
  onSelectModel,
  onDismiss,
}) => {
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
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden my-auto">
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
            <h2 className="text-xl font-bold tracking-tight text-slate-900 mt-0.5">
              Select Fotona Laser System
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Each system loads its dedicated wavelengths, handpieces, hardware limits, and saved treatment presets.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {resumeProfile && reason === 'startup' && (
              <button
                type="button"
                onClick={() => onSelectModel(resumeProfile.id)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#2B5B84] bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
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
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* 4 Hardware Model Cards */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-white">
          {LASER_MODEL_LIST.map((profile) => {
            const summary = modelSummaries[profile.id];
            const isCurrent = profile.id === activeModelId && reason !== 'startup';
            const supportsNd = profile.wavelengths.includes('Nd:YAG');
            const isClassic = profile.id === 'lightwalker-ne';

            return (
              <div
                key={profile.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  isCurrent
                    ? 'border-[#2B5B84] bg-sky-50/40'
                    : isClassic
                    ? 'border-blue-200 bg-slate-50/80 hover:border-blue-300 hover:bg-white'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold tracking-tight text-slate-900">
                      {profile.screenTitle}
                    </h3>
                    {isCurrent ? (
                      <span className="text-[11px] font-semibold text-[#2B5B84]">
                        Active
                      </span>
                    ) : isClassic ? (
                      <span className="text-[10px] font-semibold text-[#2a63c8]">
                        Classic 4:3
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs font-medium text-slate-600 mt-0.5">
                    {profile.subtitle}
                  </div>
                  <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">
                    {profile.description}
                  </p>

                  {/* Hardware Specs Table */}
                  <dl className="mt-4 pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Wavelengths</dt>
                      <dd className="font-mono-tabular font-semibold text-slate-900">
                        {supportsNd ? '2940 / 1064 nm' : '2940 nm only'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Max Power</dt>
                      <dd className="font-mono-tabular font-semibold text-slate-900">
                        {supportsNd
                          ? `${profile.maxPowerErW} W Er · ${profile.maxPowerNdW} W Nd`
                          : `${profile.maxPowerErW} W Er:YAG`}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Max Frequency</dt>
                      <dd className="font-mono-tabular font-semibold text-slate-900">
                        {supportsNd
                          ? `${profile.maxFrequencyErHz} / ${profile.maxFrequencyNdHz} Hz`
                          : `${profile.maxFrequencyErHz} Hz`}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Loaded Presets</dt>
                      <dd className="font-mono-tabular font-semibold text-slate-900">
                        {summary.protocolCount}
                        {summary.hasCustomImport ? ' (Imported)' : isClassic && summary.protocolCount === 0 ? ' (Import)' : ''}
                      </dd>
                    </div>
                  </dl>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectModel(profile.id)}
                  className={`mt-5 w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-lg transition-colors ${
                    isCurrent
                      ? 'bg-[#2B5B84] hover:bg-[#1E4466] text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <span>Boot {profile.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer note */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            You can switch models anytime from the top bar or import per-system .txt / JSON / CSV settings in Admin → Procedures.
          </span>
          <span className="font-mono-tabular">
            {LASER_MODEL_LIST.length} Compatible Fotona GUI Systems
          </span>
        </div>
      </div>
    </div>
  );
};
