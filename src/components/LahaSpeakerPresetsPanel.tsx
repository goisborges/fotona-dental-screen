import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Edit3,
  HardDrive,
  LogIn,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  HandpieceSpec,
  LahaModuleId,
  LaserModelId,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
  SpeakerPreset,
} from '../types/laser';
import {
  getDefaultHandpiecesForModel,
  getDefaultProtocolsForModel,
  LASER_MODEL_PROFILES,
} from '../data/laserModels';
import {
  ADMIN_PUBLISHER_EMAIL,
  isGlobalPhotoAdmin,
} from '../services/systemAssetsSync';
import {
  createPresetId,
  LAHA_MODULES,
  parseImportedSpeakerPresetsJson,
  PublishSpeakerPresetInput,
  sanitizeSettingsForPreset,
} from '../services/speakerPresetsSync';
import {
  compareSpeakerPresetToBaseline,
  findBestBaselineProtocol,
} from '../utils/speakerPresetDiff';
import { ClassicLiveSnapshot } from '../classic/WindowsClassicConsole';

interface LahaSpeakerPresetsPanelProps {
  activeModelProfile: LaserModelProfile;
  activeProtocol: LaserProtocol;
  activeStepNumber: number;
  allProtocols: LaserProtocol[];
  handpieces: HandpieceSpec[];
  currentSettings: LaserSettings;
  classicSnapshot: ClassicLiveSnapshot | null;
  cloudPresets: SpeakerPreset[];
  localPresets: SpeakerPreset[];
  cloudFromCache: boolean;
  isRefreshingCloud: boolean;
  cloudError: string | null;
  firebaseUser: User | null;
  activeLoadedPreset: SpeakerPreset | null;
  onRefreshCloud: () => Promise<void>;
  onSignInAdmin: () => Promise<void>;
  onLoadPreset: (preset: SpeakerPreset) => void;
  onResetToBaseline: (baseline: LaserProtocol) => void;
  onSaveLocalPreset: (preset: Omit<SpeakerPreset, 'sourceScope'>) => void;
  onDeleteLocalPreset: (id: string) => void;
  onImportLocalPresets: (presets: SpeakerPreset[]) => void;
  onPublishCloudPreset: (input: PublishSpeakerPresetInput) => Promise<void>;
  onDeleteCloudPreset: (id: string) => Promise<void>;
}

type ScopeFilter = 'all' | 'cloud' | 'local';
type ModuleFilter = 'all' | LahaModuleId;

export const LahaSpeakerPresetsPanel: React.FC<LahaSpeakerPresetsPanelProps> = ({
  activeModelProfile,
  activeProtocol,
  activeStepNumber,
  allProtocols,
  handpieces,
  currentSettings,
  classicSnapshot,
  cloudPresets,
  localPresets,
  cloudFromCache,
  isRefreshingCloud,
  cloudError,
  firebaseUser,
  activeLoadedPreset,
  onRefreshCloud,
  onSignInAdmin,
  onLoadPreset,
  onResetToBaseline,
  onSaveLocalPreset,
  onDeleteLocalPreset,
  onImportLocalPresets,
  onPublishCloudPreset,
  onDeleteCloudPreset,
}) => {
  const isAdmin = isGlobalPhotoAdmin(firebaseUser);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [moduleFilter, setModuleFilter] = useState<ModuleFilter>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [showOtherModels, setShowOtherModels] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedPresetId, setExpandedPresetId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  // Capture / Edit form state
  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [editingPresetId, setEditingPresetId] = useState<string | undefined>(undefined);
  const [editingSourceScope, setEditingSourceScope] = useState<'cloud' | 'local'>('local');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formModuleId, setFormModuleId] = useState<LahaModuleId>('module-3');
  const [formCategory, setFormCategory] = useState<string>('PERIODONTICS');
  const [formSpeakerName, setFormSpeakerName] = useState<string>('');
  const [formSpeakerCreds, setFormSpeakerCreds] = useState<string>('');
  const [formIndication, setFormIndication] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formBaseProtocolId, setFormBaseProtocolId] = useState<string>('');
  const [formCaptureSettings, setFormCaptureSettings] = useState<LaserSettings | null>(null);
  const [formSecondStepLabel, setFormSecondStepLabel] = useState<string | undefined>(undefined);
  const [formSecondStepSettings, setFormSecondStepSettings] = useState<LaserSettings | undefined>(
    undefined
  );
  const [savingAction, setSavingAction] = useState<'local' | 'cloud' | null>(null);

  const isClassic =
    activeModelProfile.guiPlatform === 'windows-classic' && Boolean(classicSnapshot);

  const liveConsoleSettings = useMemo(() => {
    return isClassic && classicSnapshot ? classicSnapshot.settings : currentSettings;
  }, [isClassic, classicSnapshot, currentSettings]);

  const liveProcedureTitle = isClassic && classicSnapshot
    ? classicSnapshot.procedureName
    : activeProtocol.name;

  const liveCategoryLabel = isClassic && classicSnapshot
    ? classicSnapshot.categoryLabel
    : activeProtocol.category;

  const factoryCatalogForActiveModel = useMemo(
    () => getDefaultProtocolsForModel(activeModelProfile.id, handpieces),
    [activeModelProfile.id, handpieces]
  );

  // Cache baseline catalogs & handpieces per model so cross-model peeking compares accurately
  const modelDataByModelId = useMemo(() => {
    const map = new Map<
      LaserModelId,
      { protocols: LaserProtocol[]; handpieces: HandpieceSpec[] }
    >();
    map.set(activeModelProfile.id, {
      protocols: allProtocols.length > 0 ? allProtocols : factoryCatalogForActiveModel,
      handpieces,
    });
    return map;
  }, [activeModelProfile.id, allProtocols, factoryCatalogForActiveModel, handpieces]);

  const getModelComparisonAssets = (modelId: LaserModelId) => {
    const existing = modelDataByModelId.get(modelId);
    if (existing) return existing;
    const hps = getDefaultHandpiecesForModel(modelId);
    const protos = getDefaultProtocolsForModel(modelId, hps);
    return { protocols: protos, handpieces: hps };
  };

  const mergedPresets = useMemo(() => {
    const combined = [...cloudPresets, ...localPresets];
    return combined.sort((a, b) => {
      if (a.modelId === activeModelProfile.id && b.modelId !== activeModelProfile.id) {
        return -1;
      }
      if (a.modelId !== activeModelProfile.id && b.modelId === activeModelProfile.id) {
        return 1;
      }
      return (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');
    });
  }, [cloudPresets, localPresets, activeModelProfile.id]);

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedPresets.filter((p) => {
      if (!showOtherModels && p.modelId !== activeModelProfile.id) return false;
      if (moduleFilter !== 'all' && p.moduleId !== moduleFilter) return false;
      if (scopeFilter !== 'all' && p.sourceScope !== scopeFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.speakerName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.indication.toLowerCase().includes(q) ||
        p.clinicalNotes.toLowerCase().includes(q) ||
        p.moduleLabel.toLowerCase().includes(q)
      );
    });
  }, [
    mergedPresets,
    showOtherModels,
    activeModelProfile.id,
    moduleFilter,
    scopeFilter,
    searchQuery,
  ]);

  const activeLoadedComparison = useMemo(() => {
    if (!activeLoadedPreset) return null;
    const assets = getModelComparisonAssets(activeLoadedPreset.modelId);
    return compareSpeakerPresetToBaseline(
      activeLoadedPreset,
      assets.protocols,
      assets.handpieces
    );
  }, [activeLoadedPreset, modelDataByModelId]);

  const openCaptureForm = (existing?: SpeakerPreset, cloneToLocal = false) => {
    setStatusMessage(null);
    if (existing) {
      setEditingPresetId(cloneToLocal ? undefined : existing.id);
      setEditingSourceScope(cloneToLocal ? 'local' : existing.sourceScope);
      setFormTitle(cloneToLocal ? `${existing.title} (My Note)` : existing.title);
      setFormModuleId(existing.moduleId);
      setFormCategory(existing.category);
      setFormSpeakerName(existing.speakerName);
      setFormSpeakerCreds(existing.speakerCredentials ?? '');
      setFormIndication(existing.indication);
      setFormNotes(existing.clinicalNotes);
      setFormBaseProtocolId(existing.baseProtocolId);
      setFormCaptureSettings(existing.settings);
      setFormSecondStepLabel(existing.secondStepLabel);
      setFormSecondStepSettings(existing.secondStepSettings);
      setFormOpen(true);
      return;
    }

    const matched = findBestBaselineProtocol(
      factoryCatalogForActiveModel,
      activeProtocol,
      isClassic ? classicSnapshot?.procedureName : undefined
    );
    const otherStep =
      !isClassic && activeProtocol.steps && activeProtocol.steps.length >= 2
        ? activeProtocol.steps.find((s) => s.stepNumber !== activeStepNumber)
        : !isClassic && activeProtocol.twinLightSecondStep
        ? {
            label: activeProtocol.twinLightSecondStep.label,
            settings: activeProtocol.twinLightSecondStep.settings,
          }
        : undefined;

    setEditingPresetId(undefined);
    setEditingSourceScope('local');
    setFormTitle(
      liveProcedureTitle && liveProcedureTitle !== 'EXPERT MODE'
        ? `${liveProcedureTitle} (Speaker)`
        : `${liveConsoleSettings.wavelength} ${liveConsoleSettings.pulseMode} Protocol`
    );
    const catUpper = liveCategoryLabel.toUpperCase();
    const defaultModule: LahaModuleId = catUpper.includes('PERIO') || catUpper.includes('IMPLANT')
      ? 'module-3'
      : catUpper.includes('ENDO') || catUpper.includes('SURG')
      ? 'module-4'
      : catUpper.includes('CONSERV') || catUpper.includes('RESTOR') || catUpper.includes('HARD')
      ? 'module-2'
      : catUpper.includes('NIGHT') || catUpper.includes('COMFORT') || catUpper.includes('PBM')
      ? 'module-5'
      : catUpper.includes('AESTH') || catUpper.includes('FACIAL')
      ? 'module-6'
      : 'module-3';

    setFormModuleId(defaultModule);
    setFormCategory(liveCategoryLabel || 'PERIODONTICS');
    setFormSpeakerName('');
    setFormSpeakerCreds('');
    setFormIndication(
      matched?.indication || activeProtocol.indication || ''
    );
    setFormNotes('');
    setFormBaseProtocolId(matched?.id ?? '');
    setFormCaptureSettings(sanitizeSettingsForPreset(liveConsoleSettings));
    setFormSecondStepLabel(otherStep?.label);
    setFormSecondStepSettings(
      otherStep ? sanitizeSettingsForPreset(otherStep.settings) : undefined
    );
    setFormOpen(true);
  };

  const formLiveComparison = useMemo(() => {
    if (!formOpen || !formCaptureSettings) return null;
    const baseProto =
      factoryCatalogForActiveModel.find((p) => p.id === formBaseProtocolId) ?? null;
    const draftPreset: SpeakerPreset = {
      id: editingPresetId || 'draft',
      modelId: activeModelProfile.id,
      moduleId: formModuleId,
      moduleLabel:
        LAHA_MODULES.find((m) => m.id === formModuleId)?.label ?? 'Module 3',
      category: formCategory || 'PERIODONTICS',
      title: formTitle || 'Draft',
      speakerName: formSpeakerName || 'Lecturer',
      indication: formIndication,
      clinicalNotes: formNotes,
      baseProtocolId: baseProto?.id ?? '',
      baseProtocolName: baseProto?.name ?? '',
      isPublished: false,
      settings: formCaptureSettings,
      secondStepLabel: formSecondStepLabel,
      secondStepSettings: formSecondStepSettings,
      sourceScope: 'local',
    };
    return compareSpeakerPresetToBaseline(
      draftPreset,
      factoryCatalogForActiveModel,
      handpieces
    );
  }, [
    formOpen,
    formCaptureSettings,
    factoryCatalogForActiveModel,
    formBaseProtocolId,
    editingPresetId,
    activeModelProfile.id,
    formModuleId,
    formCategory,
    formTitle,
    formSpeakerName,
    formIndication,
    formNotes,
    formSecondStepLabel,
    formSecondStepSettings,
    handpieces,
  ]);

  const validateForm = (): {
    title: string;
    speakerName: string;
    moduleLabel: string;
    baseProto: LaserProtocol | null;
    settings: LaserSettings;
  } | null => {
    const title = formTitle.trim();
    const speakerName = formSpeakerName.trim();
    if (!title) {
      setStatusMessage({ type: 'error', text: 'Enter a preset title before saving.' });
      return null;
    }
    if (!speakerName) {
      setStatusMessage({
        type: 'error',
        text: 'Enter the LA&HA lecturer or speaker name.',
      });
      return null;
    }
    const moduleMeta =
      LAHA_MODULES.find((m) => m.id === formModuleId) ?? LAHA_MODULES[2];
    const baseProto =
      factoryCatalogForActiveModel.find((p) => p.id === formBaseProtocolId) ?? null;
    const settingsToSave = formCaptureSettings ?? sanitizeSettingsForPreset(liveConsoleSettings);
    return {
      title,
      speakerName,
      moduleLabel: moduleMeta.label,
      baseProto,
      settings: settingsToSave,
    };
  };

  const handleSaveLocallySubmit = () => {
    const validated = validateForm();
    if (!validated) return;
    setSavingAction('local');
    try {
      const id =
        editingPresetId && editingSourceScope === 'local'
          ? editingPresetId
          : createPresetId('local');
      onSaveLocalPreset({
        id,
        modelId: activeModelProfile.id,
        moduleId: formModuleId,
        moduleLabel: validated.moduleLabel,
        category: formCategory.trim() || 'PERIODONTICS',
        title: validated.title,
        speakerName: validated.speakerName,
        speakerCredentials: formSpeakerCreds.trim() || undefined,
        indication: formIndication.trim(),
        clinicalNotes: formNotes.trim(),
        baseProtocolId: validated.baseProto?.id ?? '',
        baseProtocolName: validated.baseProto?.name ?? '',
        isPublished: false,
        settings: validated.settings,
        secondStepLabel: formSecondStepLabel,
        secondStepSettings: formSecondStepSettings,
      });
      setFormOpen(false);
      setExpandedPresetId(id);
      setStatusMessage({
        type: 'ok',
        text: `Saved "${validated.title}" to your offline personal library.`,
      });
    } finally {
      setSavingAction(null);
    }
  };

  const handlePublishToCloudSubmit = async () => {
    const validated = validateForm();
    if (!validated) return;
    setSavingAction('cloud');
    setStatusMessage(null);
    try {
      await onPublishCloudPreset({
        id:
          editingPresetId && editingSourceScope === 'cloud'
            ? editingPresetId
            : createPresetId('laha'),
        modelId: activeModelProfile.id,
        moduleId: formModuleId,
        moduleLabel: validated.moduleLabel,
        category: formCategory.trim() || 'PERIODONTICS',
        title: validated.title,
        speakerName: validated.speakerName,
        speakerCredentials: formSpeakerCreds.trim() || undefined,
        indication: formIndication.trim(),
        clinicalNotes: formNotes.trim(),
        baseProtocolId: validated.baseProto?.id ?? '',
        baseProtocolName: validated.baseProto?.name ?? '',
        isPublished: true,
        settings: validated.settings,
        secondStepLabel: formSecondStepLabel,
        secondStepSettings: formSecondStepSettings,
      });
      setFormOpen(false);
      setStatusMessage({
        type: 'ok',
        text: `Published "${validated.title}" to the shared LA&HA student catalog.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Could not publish preset to Firebase cloud.',
      });
    } finally {
      setSavingAction(null);
    }
  };

  const handlePromoteLocalToCloud = async (preset: SpeakerPreset) => {
    setStatusMessage(null);
    try {
      await onPublishCloudPreset({
        id: createPresetId('laha'),
        modelId: preset.modelId,
        moduleId: preset.moduleId,
        moduleLabel: preset.moduleLabel,
        category: preset.category,
        title: preset.title,
        speakerName: preset.speakerName,
        speakerCredentials: preset.speakerCredentials,
        indication: preset.indication,
        clinicalNotes: preset.clinicalNotes,
        baseProtocolId: preset.baseProtocolId,
        baseProtocolName: preset.baseProtocolName,
        isPublished: true,
        settings: preset.settings,
        secondStepLabel: preset.secondStepLabel,
        secondStepSettings: preset.secondStepSettings,
      });
      setStatusMessage({
        type: 'ok',
        text: `Published "${preset.title}" to the shared LA&HA cloud catalog.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Cloud publish failed.',
      });
    }
  };

  const handleExportLocalJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        presets: localPresets,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laha-speaker-presets-${activeModelProfile.id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedSpeakerPresetsJson(text);
      if (imported.length === 0) {
        setStatusMessage({
          type: 'error',
          text: 'No valid LA&HA speaker presets found in that JSON file.',
        });
        return;
      }
      onImportLocalPresets(imported);
      setStatusMessage({
        type: 'ok',
        text: `Imported ${imported.length} speaker preset${imported.length === 1 ? '' : 's'} to My Local Saves.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Could not read JSON file. Please export from LightWalker Studio and try again.',
      });
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header: Model Lock + Sync Status + Capture CTA */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">
            LA&amp;HA Master&apos;s Speaker Presets
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-700">
              {activeModelProfile.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              {cloudFromCache ? (
                <>
                  <CloudOff className="w-3 h-3 text-amber-600" />
                  <span>Offline cache</span>
                </>
              ) : (
                <>
                  <Cloud className="w-3 h-3 text-emerald-600" />
                  <span>Cloud synced</span>
                </>
              )}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void onRefreshCloud()}
            disabled={isRefreshingCloud}
            title="Sync latest faculty speaker presets from Firebase"
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-200 transition-colors cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshingCloud ? 'animate-spin' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={() => openCaptureForm()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Capture Console</span>
          </button>
        </div>
      </div>

      {/* Status Banner */}
      {(statusMessage || cloudError) && (
        <div
          className={`px-3 py-2 rounded-lg border text-xs flex items-start justify-between gap-2 ${
            statusMessage?.type === 'error' || cloudError
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <span>{statusMessage?.text ?? cloudError}</span>
          {statusMessage && (
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-[11px] font-semibold opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Currently Loaded Speaker Preset Reference Strip */}
      {activeLoadedPreset && activeLoadedComparison && (
        <div className="bg-sky-50/70 border border-sky-200 rounded-lg p-2.5 flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-sky-900 uppercase tracking-wide flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Loaded on Console</span>
              </div>
              <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                {activeLoadedPreset.title}
              </div>
              <div className="text-[11px] text-slate-600 truncate">
                {activeLoadedPreset.speakerName} · {activeLoadedPreset.moduleLabel}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setExpandedPresetId(activeLoadedPreset.id)}
                className="px-2 py-1 text-[11px] font-semibold text-sky-800 bg-white hover:bg-sky-100 border border-sky-200 rounded cursor-pointer"
              >
                Check Diff
              </button>
              {activeLoadedComparison.matchedBaseline && (
                <button
                  type="button"
                  onClick={() =>
                    onResetToBaseline(activeLoadedComparison.matchedBaseline!)
                  }
                  title={`Reset console to factory ${activeLoadedComparison.matchedBaseline.name}`}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Factory</span>
                </button>
              )}
            </div>
          </div>
          {activeLoadedPreset.clinicalNotes && (
            <p className="text-[11px] text-slate-700 leading-snug line-clamp-2 border-t border-sky-200/70 pt-1.5">
              {activeLoadedPreset.clinicalNotes}
            </p>
          )}
        </div>
      )}

      {/* Capture / Edit Form */}
      {formOpen && (
        <div className="bg-slate-50 border border-slate-300 rounded-xl p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                {editingPresetId ? 'Edit Speaker Preset' : 'Save Current Console as Speaker Preset'}
              </h3>
              <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                {activeModelProfile.name} ·{' '}
                {(formCaptureSettings ?? liveConsoleSettings).wavelength} ·{' '}
                {(formCaptureSettings ?? liveConsoleSettings).pulseMode} ·{' '}
                {Math.round((formCaptureSettings ?? liveConsoleSettings).energyMj)} mJ ·{' '}
                {(formCaptureSettings ?? liveConsoleSettings).frequencyHz} Hz
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                Preset Title *
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                maxLength={140}
                placeholder="e.g., Deep Pocket Curettage — Dr. Novak Mod"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                  LA&amp;HA Module *
                </label>
                <select
                  value={formModuleId}
                  onChange={(e) => setFormModuleId(e.target.value as LahaModuleId)}
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {LAHA_MODULES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                  Specialty / Category
                </label>
                <input
                  type="text"
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  maxLength={60}
                  placeholder="PERIODONTICS"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                  Speaker / Lecturer *
                </label>
                <input
                  type="text"
                  value={formSpeakerName}
                  onChange={(e) => setFormSpeakerName(e.target.value)}
                  maxLength={100}
                  placeholder="Dr. Janez Novak"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                  Credentials (Optional)
                </label>
                <input
                  type="text"
                  value={formSpeakerCreds}
                  onChange={(e) => setFormSpeakerCreds(e.target.value)}
                  maxLength={120}
                  placeholder="DDS, MSc · Periodontist"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                Compare Against Factory Baseline ({activeModelProfile.name})
              </label>
              <select
                value={formBaseProtocolId}
                onChange={(e) => setFormBaseProtocolId(e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">No baseline (standalone custom preset)</option>
                {factoryCatalogForActiveModel.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.category} · {p.name}
                  </option>
                ))}
              </select>
              {formLiveComparison?.matchedBaseline && (
                <p className="text-[11px] mt-1 font-medium text-amber-700 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>
                    {formLiveComparison.changedCount === 0
                      ? `Matches factory "${formLiveComparison.matchedBaseline.name}" defaults.`
                      : `${formLiveComparison.changedCount} parameter change${
                          formLiveComparison.changedCount === 1 ? '' : 's'
                        } highlighted vs. factory "${formLiveComparison.matchedBaseline.name}".`}
                  </span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                Clinical Indication
              </label>
              <input
                type="text"
                value={formIndication}
                onChange={(e) => setFormIndication(e.target.value)}
                maxLength={300}
                placeholder="e.g., Granulation tissue removal & root surface decontamination"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                Speaker Notes &amp; Why Parameters Were Modified
              </label>
              <textarea
                rows={3}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                maxLength={2000}
                placeholder="Document tip angle, water reduction rationale, pass speed, or clinical cautions taught in lecture..."
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              disabled={savingAction !== null}
              onClick={handleSaveLocallySubmit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5 text-slate-600" />
              <span>{savingAction === 'local' ? 'Saving...' : 'Save Locally'}</span>
            </button>

            {isAdmin ? (
              <button
                type="button"
                disabled={savingAction !== null}
                onClick={() => void handlePublishToCloudSubmit()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>
                  {savingAction === 'cloud'
                    ? 'Publishing...'
                    : editingSourceScope === 'cloud' && editingPresetId
                    ? 'Update Cloud Preset'
                    : 'Publish to Cloud'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onSignInAdmin()}
                title={`Faculty admin sign-in (${ADMIN_PUBLISHER_EMAIL}) required to publish shared presets`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Faculty Sign-In to Publish</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search + Scope + Module Filters */}
      <div className="flex flex-col gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search speaker, procedure, indication..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
          />
        </div>

        {/* Interactive Module Filter Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setModuleFilter('all')}
            className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              moduleFilter === 'all'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Modules
          </button>
          {LAHA_MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModuleFilter(m.id)}
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                moduleFilter === m.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {m.shortLabel}
            </button>
          ))}
        </div>

        {/* Scope + Cross-Model Toggle + Backup Actions */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-md">
            {(
              [
                ['all', 'All'],
                ['cloud', 'Faculty Cloud'],
                ['local', 'My Local'],
              ] as Array<[ScopeFilter, string]>
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setScopeFilter(val)}
                className={`px-2 py-0.5 font-semibold rounded transition-colors cursor-pointer ${
                  scopeFilter === val
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showOtherModels}
              onChange={(e) => setShowOtherModels(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>Other models</span>
          </label>
        </div>
      </div>

      {/* Preset List */}
      {filteredPresets.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-xl p-5 text-center flex flex-col items-center gap-2 bg-slate-50/60">
          <p className="text-xs font-semibold text-slate-800">
            No speaker presets match the current filter for {activeModelProfile.name}.
          </p>
          <p className="text-[11px] text-slate-500 max-w-[260px]">
            Adjust any settings on the simulator console and click Capture Console to save a LA&amp;HA lecturer protocol or personal study preset.
          </p>
          <div className="flex items-center gap-2 mt-1">
            {(moduleFilter !== 'all' || scopeFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setModuleFilter('all');
                  setScopeFilter('all');
                  setSearchQuery('');
                }}
                className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => openCaptureForm()}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md cursor-pointer"
            >
              Capture Current Console
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filteredPresets.map((preset) => {
            const isExpanded = expandedPresetId === preset.id;
            const isLoaded = activeLoadedPreset?.id === preset.id;
            const isOtherModel = preset.modelId !== activeModelProfile.id;
            const targetModelName = LASER_MODEL_PROFILES[preset.modelId].name;
            const assets = getModelComparisonAssets(preset.modelId);
            const comparison = compareSpeakerPresetToBaseline(
              preset,
              assets.protocols,
              assets.handpieces
            );

            return (
              <div
                key={preset.id}
                className={`rounded-xl border transition-colors ${
                  isLoaded
                    ? 'border-sky-400 bg-sky-50/30'
                    : isExpanded
                    ? 'border-slate-300 bg-white shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {/* Card Header (Click to Expand / Inspect Diff) */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedPresetId((prev) =>
                      prev === preset.id ? null : preset.id
                    )
                  }
                  className="w-full text-left p-3 flex items-start justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-slate-900 leading-snug">
                        {preset.title}
                      </span>
                      {isLoaded && (
                        <span className="text-[11px] font-bold text-emerald-700">
                          · Active
                        </span>
                      )}
                    </div>

                    {/* Zero-pill quiet inline metadata */}
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                      {preset.moduleLabel} · {preset.category} · {preset.speakerName}
                      {isOtherModel ? ` · ${targetModelName}` : ''} ·{' '}
                      <span className="font-medium text-slate-700">
                        {preset.sourceScope === 'cloud'
                          ? 'Faculty Cloud'
                          : 'My Local Save'}
                      </span>
                    </p>

                    {/* Compact Parameter Line + Change Count */}
                    <div className="mt-1.5 flex items-center justify-between gap-2 flex-wrap text-[11px] tabular-nums">
                      <span className="font-mono text-slate-700">
                        {preset.settings.wavelength} · {preset.settings.pulseMode}
                        {preset.settings.classicMaxPulseTag ? ' MAX' : ''} ·{' '}
                        {preset.settings.wavelength === 'Nd:YAG'
                          ? `${preset.settings.powerW.toFixed(1)} W`
                          : `${Math.round(preset.settings.energyMj)} mJ`}{' '}
                        · {preset.settings.frequencyHz} Hz
                      </span>

                      {comparison.matchedBaseline ? (
                        comparison.changedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>
                              {comparison.changedCount} modified vs. factory
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            Matches factory default
                          </span>
                        )
                      ) : (
                        <span className="text-slate-500">Standalone preset</span>
                      )}
                    </div>
                  </div>

                  <span className="text-slate-400 mt-0.5 shrink-0">
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {/* Expanded Inspector: Comparison Table vs Factory + Speaker Notes */}
                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 border-t border-slate-100 flex flex-col gap-2.5">
                    {preset.indication && (
                      <div className="text-[11px] text-slate-700">
                        <span className="font-semibold text-slate-900">
                          Indication:{' '}
                        </span>
                        {preset.indication}
                      </div>
                    )}

                    {/* Factory Default vs Speaker Parameter Table */}
                    <div className="rounded-lg border border-slate-200 overflow-hidden">
                      <div className="bg-slate-50 px-2.5 py-1.5 border-b border-slate-200 flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-800">
                          Parameter Comparison
                        </span>
                        <span className="text-slate-500 truncate">
                          {comparison.matchedBaseline
                            ? `vs. Factory: ${comparison.matchedBaseline.name}`
                            : 'No factory baseline linked'}
                        </span>
                      </div>

                      <div className="divide-y divide-slate-100 text-[11px] tabular-nums">
                        <div className="grid grid-cols-12 px-2.5 py-1 bg-slate-50/50 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          <span className="col-span-4">Setting</span>
                          <span className="col-span-4">Factory</span>
                          <span className="col-span-4">Speaker</span>
                        </div>

                        {comparison.rows.map((row) => (
                          <div
                            key={row.key}
                            className={`grid grid-cols-12 px-2.5 py-1.5 items-center gap-1 ${
                              row.isChanged
                                ? 'bg-amber-50/80 text-slate-900'
                                : 'bg-white text-slate-600'
                            }`}
                          >
                            <span className="col-span-4 font-medium flex items-center gap-1 min-w-0">
                              {row.isChanged && (
                                <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                              )}
                              <span className="truncate">{row.label}</span>
                            </span>
                            <span className="col-span-4 font-mono text-slate-500 truncate">
                              {row.factoryValue}
                            </span>
                            <span
                              className={`col-span-4 font-mono truncate flex items-center gap-1 ${
                                row.isChanged
                                  ? 'font-bold text-amber-900'
                                  : 'text-slate-700'
                              }`}
                            >
                              {row.isChanged && (
                                <ArrowRight className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                              )}
                              <span className="truncate">{row.speakerValue}</span>
                            </span>
                          </div>
                        ))}
                      </div>

                      {comparison.secondStepRows.length > 0 && (
                        <div className="border-t border-slate-200">
                          <div className="bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                            {preset.secondStepLabel || 'Step 2 (Follow-Up)'}
                          </div>
                          <div className="divide-y divide-slate-100 text-[11px] tabular-nums">
                            {comparison.secondStepRows.map((row) => (
                              <div
                                key={`step2-${row.key}`}
                                className={`grid grid-cols-12 px-2.5 py-1.5 items-center gap-1 ${
                                  row.isChanged
                                    ? 'bg-amber-50/80 text-slate-900'
                                    : 'bg-white text-slate-600'
                                }`}
                              >
                                <span className="col-span-4 font-medium truncate">
                                  {row.label}
                                </span>
                                <span className="col-span-4 font-mono text-slate-500 truncate">
                                  {row.factoryValue}
                                </span>
                                <span
                                  className={`col-span-4 font-mono truncate ${
                                    row.isChanged
                                      ? 'font-bold text-amber-900'
                                      : 'text-slate-700'
                                  }`}
                                >
                                  {row.speakerValue}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Speaker Notes */}
                    {preset.clinicalNotes && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] text-slate-700 leading-relaxed whitespace-pre-line">
                        <div className="font-semibold text-slate-900 mb-0.5">
                          Speaker Notes · {preset.speakerName}
                          {preset.speakerCredentials
                            ? ` (${preset.speakerCredentials})`
                            : ''}
                        </div>
                        {preset.clinicalNotes}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onLoadPreset(preset)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>
                          {isOtherModel
                            ? `Switch to ${targetModelName} & Load`
                            : 'Load to Console'}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {preset.sourceScope === 'cloud' && (
                          <button
                            type="button"
                            onClick={() => openCaptureForm(preset, true)}
                            title="Duplicate to My Local Saves for personal editing"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Save Local Copy</span>
                          </button>
                        )}

                        {preset.sourceScope === 'local' && isAdmin && (
                          <button
                            type="button"
                            onClick={() => void handlePromoteLocalToCloud(preset)}
                            title="Publish this local preset to the shared LA&HA Cloud catalog"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded cursor-pointer"
                          >
                            <Cloud className="w-3 h-3" />
                            <span>Publish</span>
                          </button>
                        )}

                        {(preset.sourceScope === 'local' || isAdmin) && (
                          <button
                            type="button"
                            onClick={() => openCaptureForm(preset, false)}
                            title="Edit preset metadata or notes"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        )}

                        {(preset.sourceScope === 'local' || isAdmin) &&
                          (confirmDeleteId === preset.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (preset.sourceScope === 'local') {
                                    onDeleteLocalPreset(preset.id);
                                  } else {
                                    void onDeleteCloudPreset(preset.id);
                                  }
                                  setConfirmDeleteId(null);
                                  setExpandedPresetId(null);
                                }}
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(preset.id)}
                              title="Delete preset"
                              className="p-1 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer: Faculty Cloud Auth + Offline JSON Backup Tools */}
      <div className="pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          {isAdmin ? (
            <span className="text-emerald-700 font-semibold">
              Faculty Admin · {firebaseUser?.email}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void onSignInAdmin()}
              className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-sky-700 cursor-pointer"
            >
              <LogIn className="w-3 h-3" />
              <span>Faculty Cloud Login</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportJsonFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            <span>Import</span>
          </button>
          <button
            type="button"
            disabled={localPresets.length === 0}
            onClick={handleExportLocalJson}
            className="inline-flex items-center gap-1 px-2 py-1 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Export ({localPresets.length})</span>
          </button>
        </div>
      </div>
    </div>
  );
};
