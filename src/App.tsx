import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BUILT_IN_PROTOCOLS,
  ER_YAG_MODES,
  ND_YAG_MODES,
  applyHandpieceToSettings,
  areSettingsModified,
  getProtocolStepSettings,
  syncSettingsPowerAndEnergy,
} from './data/protocols';
import {
  DriveImageFile,
  HandpieceSpec,
  LaserModelId,
  LaserProtocol,
  LaserSettings,
  SpeakerPreset,
  SystemSettings,
  TeachingSlide,
  Wavelength,
} from './types/laser';
import {
  GUI_PLATFORMS,
  GUI_PLATFORM_ORDER,
  LASER_MODEL_LIST,
  LASER_MODEL_PROFILES,
  clampSettingsToModel,
  getDefaultHandpiecesForModel,
  getDefaultProtocolsForModel,
  getModelStorageKeys,
  getModelsForGuiPlatform,
  isValidLaserModelId,
} from './data/laserModels';
import { AndroidGuiConsole } from './components/AndroidGuiConsole';
import { LightWalkerMaxConsole } from './max/LightWalkerMaxConsole';
import {
  ClassicLiveSnapshot,
  WindowsClassicConsole,
} from './classic/WindowsClassicConsole';
import { DriveReferencePanel } from './components/DriveReferencePanel';
import { TeachingStudioPanel } from './components/TeachingStudioPanel';
import { LahaSpeakerPresetsPanel } from './components/LahaSpeakerPresetsPanel';
import { GuiAssetsPanel } from './components/GuiAssetsPanel';
import { ProcedureAdminPanel } from './components/ProcedureAdminPanel';
import { HandpieceAdminPanel } from './components/HandpieceAdminPanel';
import {
  ModelSummaryInfo,
  SystemPickerModal,
} from './components/SystemPickerModal';
import { VideoPresentationModal } from './demo/VideoPresentationModal';
import { User } from 'firebase/auth';
import {
  GuiAssetOverrides,
  loadGuiAssets,
  saveGuiAssets,
} from './data/guiAssets';
import { signInWithGoogleDrive } from './services/driveAuth';
import {
  fetchGlobalSystemPhotos,
  loadCachedSystemPhotos,
  optimizeSystemPhotoFile,
  publishGlobalSystemPhoto,
  resetGlobalSystemPhoto,
  subscribeFirebaseUser,
} from './services/systemAssetsSync';
import {
  deleteCloudSpeakerPreset,
  deleteLocalSpeakerPreset,
  fetchCloudSpeakerPresets,
  loadCachedCloudSpeakerPresets,
  loadLocalSpeakerPresets,
  publishSpeakerPresetToCloud,
  PublishSpeakerPresetInput,
  saveLocalSpeakerPresets,
  upsertLocalSpeakerPreset,
} from './services/speakerPresetsSync';
import { renderTeachingScreenshotPng } from './utils/exportScreenshot';
import { useOfflinePwa } from './hooks/useOfflinePwa';
import { OfflineControls } from './components/OfflineControls';
import { Camera, MousePointer2, PanelRight, PinOff, Play } from 'lucide-react';

type ConsoleCursorMode = 'teaching' | 'system';

const ACTIVE_MODEL_KEY = 'lightwalker_active_model_v1';
const CUSTOM_PRESETS_KEY = 'lightwalker_custom_presets_v1';
const PROTOCOLS_CATALOG_KEY = 'lightwalker_protocols_catalog_v1';
const HANDPIECES_CATALOG_KEY = 'lightwalker_handpieces_catalog_v1';
const CATALOG_MIGRATION_V3_KEY = 'lightwalker_catalog_migration_v3';
const SKYPULSE_DIODE_MIGRATION_V1_KEY = 'lightwalker_skypulse_diode_migration_v1';
const SKYPULSE_BUILTIN_SYNC_V2_KEY = 'lightwalker_skypulse_builtin_sync_v2';
const LIGHTWALKER_NE_DEFAULT_SYNC_V1_KEY = 'lightwalker_ne_lwfullr_default_v1';
const LIGHTWALKER_MAX_CSV_SYNC_V1_KEY = 'lightwalker_max_csv_sync_v1';
const SYSTEM_SETTINGS_KEY = 'lightwalker_system_settings_v1';
const CURSOR_MODE_KEY = 'lightwalker_cursor_mode_v1';

function loadSavedCursorMode(): ConsoleCursorMode {
  try {
    return localStorage.getItem(CURSOR_MODE_KEY) === 'system'
      ? 'system'
      : 'teaching';
  } catch {
    return 'teaching';
  }
}

function createDefaultSystemSettings(): SystemSettings {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return {
    dateStr: `${mm}/${dd}/${yyyy}`,
    timeStr: `${hh}:${min}`,
    soundVolume: 30,
    brightness: 50,
    presentationVideo: "Don't show on startup",
    tutorial: 'Show on startup',
    welcomeScreen: true,
    isLocked: true,
    configurationCode: '',
    licenseCode: '',
    erbiumPointerIntensity: 50,
    erbiumDisplayMode: 'Display Power',
    standbyTimeout: '2:00',
    sleepTimeout: '---',
  };
}

function loadSystemSettings(): SystemSettings {
  const defaults = createDefaultSystemSettings();
  try {
    const raw = localStorage.getItem(SYSTEM_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SystemSettings>;
    return {
      ...defaults,
      ...parsed,
      soundVolume:
        typeof parsed.soundVolume === 'number'
          ? Math.min(100, Math.max(0, parsed.soundVolume))
          : defaults.soundVolume,
      brightness:
        typeof parsed.brightness === 'number'
          ? Math.min(100, Math.max(0, parsed.brightness))
          : defaults.brightness,
      erbiumPointerIntensity:
        typeof parsed.erbiumPointerIntensity === 'number'
          ? Math.min(100, Math.max(0, parsed.erbiumPointerIntensity))
          : defaults.erbiumPointerIntensity,
    };
  } catch {
    return defaults;
  }
}

function loadSavedModelId(): LaserModelId | null {
  try {
    const raw = localStorage.getItem(ACTIVE_MODEL_KEY);
    return isValidLaserModelId(raw) ? raw : null;
  } catch {
    return null;
  }
}

function loadModelHandpieces(modelId: LaserModelId): HandpieceSpec[] {
  const defaults = getDefaultHandpiecesForModel(modelId);
  const defaultMap = new Map(defaults.map((hp) => [hp.id, hp]));
  const keys = getModelStorageKeys(modelId);

  try {
    let savedHp = localStorage.getItem(keys.handpieces);
    if (!savedHp && modelId === 'lightwalker-ii') {
      savedHp = localStorage.getItem(HANDPIECES_CATALOG_KEY);
    }
    if (!savedHp) return defaults;

    const parsed = JSON.parse(savedHp) as HandpieceSpec[];
    if (!Array.isArray(parsed) || parsed.length === 0) return defaults;

    if (modelId === 'lightwalker-ii') {
      const alreadyMigratedV3 = localStorage.getItem(CATALOG_MIGRATION_V3_KEY) === '1';
      if (!alreadyMigratedV3) {
        const customHps = parsed.filter((hp) => !defaultMap.has(hp.id));
        return [...defaults, ...customHps];
      }
    }

    if (modelId === 'skypulse') {
      const migratedDiode =
        localStorage.getItem(SKYPULSE_DIODE_MIGRATION_V1_KEY) === '1';
      if (!migratedDiode) {
        const customHps = parsed.filter((hp) => !defaultMap.has(hp.id));
        return [...defaults, ...customHps];
      }
    }

    if (modelId === 'lightwalker-max') {
      const migratedMaxCsv =
        localStorage.getItem(LIGHTWALKER_MAX_CSV_SYNC_V1_KEY) === '1';
      if (!migratedMaxCsv || !parsed.some((hp) => hp.id === 'R33-T')) {
        const customHps = parsed.filter(
          (hp) => !defaultMap.has(hp.id) && hp.id !== 'R33'
        );
        return [...defaults, ...customHps];
      }
    }

    return parsed.map((hp) => {
      const builtIn = defaultMap.get(hp.id);
      if (!builtIn) return hp;
      return {
        ...builtIn,
        ...hp,
        availableSpotSizesMm: hp.availableSpotSizesMm ?? builtIn.availableSpotSizesMm,
        defaultMetric: hp.defaultMetric ?? builtIn.defaultMetric,
      };
    });
  } catch {
    return defaults;
  }
}

function loadModelProtocols(
  modelId: LaserModelId,
  currentHandpieces: HandpieceSpec[]
): LaserProtocol[] {
  const profile = LASER_MODEL_PROFILES[modelId];
  const defaults = getDefaultProtocolsForModel(modelId, currentHandpieces);
  const defaultMap = new Map(defaults.map((p) => [p.id, p]));
  const hpMap = new Map(currentHandpieces.map((hp) => [hp.id, hp]));
  const keys = getModelStorageKeys(modelId);

  const normalizeProto = (p: LaserProtocol): LaserProtocol => ({
    ...p,
    settings: clampSettingsToModel(
      syncSettingsPowerAndEnergy(p.settings, hpMap.get(p.settings.handpieceId)),
      profile,
      currentHandpieces
    ),
    steps: p.steps?.map((st) => ({
      ...st,
      settings: clampSettingsToModel(
        syncSettingsPowerAndEnergy(
          st.settings,
          hpMap.get(st.settings.handpieceId)
        ),
        profile,
        currentHandpieces
      ),
    })),
  });

  try {
    let savedCatalog = localStorage.getItem(keys.protocols);
    if (!savedCatalog && modelId === 'lightwalker-ii') {
      savedCatalog = localStorage.getItem(PROTOCOLS_CATALOG_KEY);
    }

    if (savedCatalog) {
      const parsed = JSON.parse(savedCatalog) as LaserProtocol[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (modelId === 'lightwalker-ii') {
          const alreadyMigratedV3 =
            localStorage.getItem(CATALOG_MIGRATION_V3_KEY) === '1';
          if (!alreadyMigratedV3) {
            const customOrUserAdded = parsed.filter(
              (p) => p.isCustom || !defaultMap.has(p.id)
            );
            return [
              ...defaults.map(normalizeProto),
              ...customOrUserAdded.map(normalizeProto),
            ];
          }
        }
        if (modelId === 'skypulse') {
          const syncedV2 =
            localStorage.getItem(SKYPULSE_BUILTIN_SYNC_V2_KEY) === '1';
          const hasImportMeta = Boolean(localStorage.getItem(keys.importMeta));
          if (!syncedV2 && !hasImportMeta) {
            const customOrUserAdded = parsed.filter(
              (p) => p.isCustom && !p.id.startsWith('imp-')
            );
            return [
              ...defaults.map(normalizeProto),
              ...customOrUserAdded.map(normalizeProto),
            ];
          }
        }
        if (modelId === 'lightwalker-ne') {
          const syncedNe =
            localStorage.getItem(LIGHTWALKER_NE_DEFAULT_SYNC_V1_KEY) === '1';
          const hasImportMeta = Boolean(localStorage.getItem(keys.importMeta));
          if (!syncedNe && !hasImportMeta) {
            return defaults.map(normalizeProto);
          }
        }
        return parsed.map(normalizeProto);
      }
    }

    if (modelId === 'lightwalker-ii') {
      const legacyCustom = localStorage.getItem(CUSTOM_PRESETS_KEY);
      if (legacyCustom) {
        const customList = JSON.parse(legacyCustom) as LaserProtocol[];
        if (Array.isArray(customList) && customList.length > 0) {
          return [...defaults, ...customList.map(normalizeProto)];
        }
      }
    }

    return defaults;
  } catch {
    return defaults;
  }
}

function getModelSummary(modelId: LaserModelId): ModelSummaryInfo {
  const keys = getModelStorageKeys(modelId);
  try {
    const hasImportMeta = Boolean(localStorage.getItem(keys.importMeta));
    let raw = localStorage.getItem(keys.protocols);
    if (!raw && modelId === 'lightwalker-ii') {
      raw = localStorage.getItem(PROTOCOLS_CATALOG_KEY);
    }
    const skipStaleSkyPulseCache =
      modelId === 'skypulse' &&
      !hasImportMeta &&
      localStorage.getItem(SKYPULSE_BUILTIN_SYNC_V2_KEY) !== '1';
    const skipStaleNeCache =
      modelId === 'lightwalker-ne' &&
      !hasImportMeta &&
      localStorage.getItem(LIGHTWALKER_NE_DEFAULT_SYNC_V1_KEY) !== '1';
    if (raw && !skipStaleSkyPulseCache && !skipStaleNeCache) {
      const parsed = JSON.parse(raw) as LaserProtocol[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          protocolCount: parsed.length,
          hasCustomImport: hasImportMeta,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    protocolCount: getDefaultProtocolsForModel(modelId).length,
    hasCustomImport: false,
  };
}

function pickInitialProtocol(list: LaserProtocol[]): LaserProtocol {
  return (
    list.find((p) => p.id === 'cons-prep-dentin-caries') ||
    list.find((p) => p.id === 'sp-conservative-caries-removal') ||
    list[0] ||
    BUILT_IN_PROTOCOLS[0]
  );
}

export default function App() {
  const [lastSavedModelId, setLastSavedModelId] = useState<LaserModelId | null>(
    loadSavedModelId
  );
  const [activeModelId, setActiveModelId] = useState<LaserModelId>(
    () => loadSavedModelId() ?? 'lightwalker-ii'
  );
  const activeModelProfile = LASER_MODEL_PROFILES[activeModelId];

  const [showSystemPicker, setShowSystemPicker] = useState<boolean>(true);
  const [showDemoVideo, setShowDemoVideo] = useState<boolean>(false);
  const [pickerReason, setPickerReason] = useState<'startup' | 'power-on' | 'switch'>(
    'startup'
  );
  const [consoleSessionKey, setConsoleSessionKey] = useState<number>(1);
  const [importRevision, setImportRevision] = useState<number>(0);

  const [handpieces, setHandpieces] = useState<HandpieceSpec[]>(() =>
    loadModelHandpieces(loadSavedModelId() ?? 'lightwalker-ii')
  );
  const [protocols, setProtocols] = useState<LaserProtocol[]>(() => {
    const initId = loadSavedModelId() ?? 'lightwalker-ii';
    return loadModelProtocols(initId, loadModelHandpieces(initId));
  });

  const allProtocols = protocols;

  const [activeProtocol, setActiveProtocol] = useState<LaserProtocol>(() =>
    pickInitialProtocol(protocols)
  );
  const [activeStepNumber, setActiveStepNumber] = useState<number>(1);
  const [settings, setSettings] = useState<LaserSettings>(
    activeProtocol.steps?.[0]?.settings ?? activeProtocol.settings
  );

  const [systemState, setSystemState] = useState<'STANDBY' | 'READY'>('STANDBY');
  const [cumulativeEnergyJ, setCumulativeEnergyJ] = useState<number>(0);
  const [pulseCount, setPulseCount] = useState<number>(0);
  const [isFiring, setIsFiring] = useState<boolean>(false);

  const [rightTab, setRightTab] = useState<'speakers' | 'studio' | 'drive' | 'admin'>('studio');
  const [adminSubTab, setAdminSubTab] = useState<'procedures' | 'handpieces' | 'assets'>('procedures');
  const [guiAssets, setGuiAssets] = useState<GuiAssetOverrides>(() => loadGuiAssets());
  const [systemPhotos, setSystemPhotos] = useState<Partial<Record<LaserModelId, string>>>(() =>
    loadCachedSystemPhotos()
  );
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudSpeakerPresets, setCloudSpeakerPresets] = useState<SpeakerPreset[]>(() =>
    loadCachedCloudSpeakerPresets()
  );
  const [localSpeakerPresets, setLocalSpeakerPresets] = useState<SpeakerPreset[]>(() =>
    loadLocalSpeakerPresets()
  );
  const [cloudPresetsFromCache, setCloudPresetsFromCache] = useState<boolean>(true);
  const [isRefreshingCloudPresets, setIsRefreshingCloudPresets] = useState<boolean>(false);
  const [speakerPresetsCloudError, setSpeakerPresetsCloudError] = useState<string | null>(null);
  const [activeLoadedSpeakerPreset, setActiveLoadedSpeakerPreset] =
    useState<SpeakerPreset | null>(null);
  const [classicExternalLoadRequest, setClassicExternalLoadRequest] = useState<{
    nonce: number;
    protocol: LaserProtocol;
  } | null>(null);
  const [maxJumpToTreatmentNonce, setMaxJumpToTreatmentNonce] =
    useState<number>(0);
  const [pinnedReference, setPinnedReference] = useState<DriveImageFile | null>(null);
  const [showCompareBanner, setShowCompareBanner] = useState<boolean>(true);
  const [slides, setSlides] = useState<TeachingSlide[]>([]);
  const [classicSnapshot, setClassicSnapshot] =
    useState<ClassicLiveSnapshot | null>(null);
  const [quickCapturing, setQuickCapturing] = useState<boolean>(false);
  const [cursorMode, setCursorMode] =
    useState<ConsoleCursorMode>(loadSavedCursorMode);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(loadSystemSettings);
  const pwa = useOfflinePwa((syncedPhotos) => {
    setSystemPhotos(syncedPhotos);
  });

  useEffect(() => {
    try {
      localStorage.setItem(CURSOR_MODE_KEY, cursorMode);
    } catch {
      // Ignore storage quota errors
    }
  }, [cursorMode]);

  const refreshCloudSpeakerPresets = async () => {
    setIsRefreshingCloudPresets(true);
    setSpeakerPresetsCloudError(null);
    try {
      const res = await fetchCloudSpeakerPresets();
      setCloudSpeakerPresets(res.presets);
      setCloudPresetsFromCache(res.fromCache);
    } catch (err) {
      setCloudPresetsFromCache(true);
      setSpeakerPresetsCloudError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Firebase cloud presets; showing offline cache.'
      );
    } finally {
      setIsRefreshingCloudPresets(false);
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeFirebaseUser((user) => {
      setFirebaseUser(user);
      void refreshCloudSpeakerPresets();
    });
    fetchGlobalSystemPhotos()
      .then((remote) => {
        setSystemPhotos(remote);
      })
      .catch(() => {
        // Keep warm cache or bundled defaults on transient fetch errors
      });
    void refreshCloudSpeakerPresets();
    return unsubscribe;
  }, []);

  const handleSignInAdmin = async () => {
    const res = await signInWithGoogleDrive();
    if (res?.user) {
      setFirebaseUser(res.user);
    }
  };

  const handleUploadSystemPhoto = async (modelId: LaserModelId, file: File) => {
    const optimized = await optimizeSystemPhotoFile(file);
    await publishGlobalSystemPhoto(modelId, optimized);
    setSystemPhotos((prev) => ({ ...prev, [modelId]: optimized }));
  };

  const handleResetSystemPhoto = async (modelId: LaserModelId) => {
    await resetGlobalSystemPhoto(modelId);
    setSystemPhotos((prev) => {
      const next = { ...prev };
      delete next[modelId];
      return next;
    });
  };

  const consoleSectionRef = useRef<HTMLDivElement>(null);
  const companionSectionRef = useRef<HTMLElement>(null);
  const settingsRef = useRef<LaserSettings>(settings);
  const systemStateRef = useRef<'STANDBY' | 'READY'>(systemState);
  const systemSettingsRef = useRef<SystemSettings>(systemSettings);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const footswitchRafRef = useRef<number | null>(null);
  const footswitchActiveRef = useRef<boolean>(false);
  const timerFloatRef = useRef<number>(settings.timerSec ?? 60);
  const pulseAccumulatorRef = useRef<number>(0);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    systemStateRef.current = systemState;
  }, [systemState]);

  useEffect(() => {
    systemSettingsRef.current = systemSettings;
    try {
      localStorage.setItem(SYSTEM_SETTINGS_KEY, JSON.stringify(systemSettings));
    } catch {
      // Ignore storage quota errors
    }
  }, [systemSettings]);

  useEffect(() => {
    const keys = getModelStorageKeys(activeModelId);
    try {
      localStorage.setItem(keys.protocols, JSON.stringify(protocols));
      if (activeModelId === 'lightwalker-ii') {
        localStorage.setItem(PROTOCOLS_CATALOG_KEY, JSON.stringify(protocols));
        localStorage.setItem(CATALOG_MIGRATION_V3_KEY, '1');
      } else if (activeModelId === 'skypulse') {
        localStorage.setItem(SKYPULSE_DIODE_MIGRATION_V1_KEY, '1');
        localStorage.setItem(SKYPULSE_BUILTIN_SYNC_V2_KEY, '1');
      } else if (activeModelId === 'lightwalker-ne') {
        localStorage.setItem(LIGHTWALKER_NE_DEFAULT_SYNC_V1_KEY, '1');
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [protocols, activeModelId]);

  useEffect(() => {
    const keys = getModelStorageKeys(activeModelId);
    try {
      localStorage.setItem(keys.handpieces, JSON.stringify(handpieces));
      if (activeModelId === 'lightwalker-ii') {
        localStorage.setItem(HANDPIECES_CATALOG_KEY, JSON.stringify(handpieces));
        localStorage.setItem(CATALOG_MIGRATION_V3_KEY, '1');
      } else if (activeModelId === 'skypulse') {
        localStorage.setItem(SKYPULSE_DIODE_MIGRATION_V1_KEY, '1');
      } else if (activeModelId === 'lightwalker-max') {
        localStorage.setItem(LIGHTWALKER_MAX_CSV_SYNC_V1_KEY, '1');
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [handpieces, activeModelId]);

  const modelSummaries = useMemo(
    () => ({
      skypulse: getModelSummary('skypulse'),
      'lightwalker-ii': getModelSummary('lightwalker-ii'),
      'lightwalker-max': getModelSummary('lightwalker-max'),
      'lightwalker-ne': getModelSummary('lightwalker-ne'),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [protocols, activeModelId, showSystemPicker, importRevision]
  );

  const handleUpdateSettings = (patch: Partial<LaserSettings>) => {
    if (typeof patch.timerSec === 'number') {
      timerFloatRef.current = patch.timerSec;
    }
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleSwitchWavelength = (wavelength: Wavelength) => {
    if (!activeModelProfile.wavelengths.includes(wavelength)) return;
    if (settings.wavelength === wavelength) return;
    const validModes =
      wavelength === 'Er:YAG'
        ? activeModelProfile.erPulseModes
        : activeModelProfile.ndPulseModes;
    const nextMode = validModes.includes(settings.pulseMode)
      ? settings.pulseMode
      : validModes[0];
    const nextDual = nextMode === 'SWEEPS' || nextMode === 'R-SWEEPS';
    const allowedIds = activeProtocol.allowedHandpieceIds;
    const nextHandpiece =
      (allowedIds && allowedIds.length > 0
        ? handpieces.find(
            (hp) => hp.wavelength === wavelength && allowedIds.includes(hp.id)
          )
        : undefined) ?? handpieces.find((hp) => hp.wavelength === wavelength);
    const modelMaxEnergy =
      wavelength === 'Nd:YAG'
        ? activeModelProfile.maxEnergyNdMj
        : activeModelProfile.maxEnergyErMj;
    const modelMaxFreq =
      wavelength === 'Nd:YAG'
        ? activeModelProfile.maxFrequencyNdHz
        : activeModelProfile.maxFrequencyErHz;
    const nextEnergy = Math.min(modelMaxEnergy, settings.energyMj);
    const nextFreq = Math.min(modelMaxFreq, settings.frequencyHz);

    setSettings((prev) => {
      const baseNext: LaserSettings = {
        ...prev,
        wavelength,
        pulseMode: nextMode,
        dualPulse: nextDual || undefined,
        energyMj: nextEnergy,
        maxEnergyMj: modelMaxEnergy,
        scaleMaxEnergyMj: Math.min(modelMaxEnergy, wavelength === 'Nd:YAG' ? 300 : 700),
        frequencyHz: nextFreq,
        maxFrequencyHz: modelMaxFreq,
        waterLevel: wavelength === 'Nd:YAG' ? 0 : prev.waterLevel,
        airLevel: wavelength === 'Nd:YAG' ? 0 : prev.airLevel,
        airEnabled: wavelength === 'Nd:YAG' ? false : prev.airEnabled,
        waterEnabled: wavelength === 'Nd:YAG' ? false : prev.waterEnabled,
        fluenceJcm2: undefined,
        irradianceWcm2: undefined,
        spotDiameterMm: undefined,
      };
      const applied = nextHandpiece
        ? applyHandpieceToSettings(
            baseNext,
            nextHandpiece,
            nextHandpiece.defaultMetric
              ? undefined
              : prev.centerDialMetric === 'mW'
              ? 'mW'
              : 'mJ'
          )
        : syncSettingsPowerAndEnergy(baseNext);
      return clampSettingsToModel(applied, activeModelProfile, handpieces);
    });
  };

  const handleSelectProtocol = (protocol: LaserProtocol) => {
    setActiveLoadedSpeakerPreset(null);
    setActiveProtocol(protocol);
    setActiveStepNumber(1);
    const initialSettings = protocol.steps?.[0]?.settings ?? protocol.settings;
    timerFloatRef.current = initialSettings.timerSec ?? 60;
    pulseAccumulatorRef.current = 0;
    setSettings({ ...initialSettings });
    setSystemState('STANDBY');
  };

  const handleSwitchStep = (stepNumber: number) => {
    setActiveStepNumber(stepNumber);
    pulseAccumulatorRef.current = 0;
    const targetStep = activeProtocol.steps?.find((s) => s.stepNumber === stepNumber);
    const nextSettings = targetStep
      ? targetStep.settings
      : stepNumber === 2 && activeProtocol.twinLightSecondStep
      ? activeProtocol.twinLightSecondStep.settings
      : activeProtocol.settings;
    timerFloatRef.current = nextSettings.timerSec ?? 60;
    setSettings({ ...nextSettings });
  };

  const stopFootswitch = () => {
    footswitchActiveRef.current = false;
    if (footswitchRafRef.current !== null) {
      window.cancelAnimationFrame(footswitchRafRef.current);
      footswitchRafRef.current = null;
    }
    setIsFiring(false);
  };

  const playLaserBeep = (wavelength: Wavelength, isTimerComplete = false) => {
    try {
      const volPct = systemSettingsRef.current.soundVolume ?? 30;
      if (volPct <= 0) return;
      const gainScale = Math.max(0.01, (volPct / 100) * 0.4);

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const baseHz = wavelength === 'Er:YAG' ? 1850 : 1650;

      if (isTimerComplete) {
        // Two-tone completion chime when countdown reaches 0 s
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(baseHz, now);
        osc1.frequency.setValueAtTime(baseHz * 0.72, now + 0.09);
        gain1.gain.setValueAtTime(0.0001, now);
        gain1.gain.linearRampToValueAtTime(gainScale * 1.15, now + 0.005);
        gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.25);
        return;
      }

      // Crisp 1-second reminder beep while laser is being triggered
      const duration = 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseHz, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainScale, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.005);
    } catch {
      // Ignore Web Audio errors if audio device is unavailable
    }
  };

  useEffect(() => {
    if (systemState !== 'READY') {
      stopFootswitch();
    }
  }, [systemState]);

  useEffect(() => {
    const handleBlur = () => stopFootswitch();
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('blur', handleBlur);
      stopFootswitch();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const handleToggleSystemState = () => {
    setSystemState((prev) => (prev === 'STANDBY' ? 'READY' : 'STANDBY'));
  };

  const handleFootswitchChange = (pressed: boolean) => {
    if (!pressed || systemStateRef.current !== 'READY') {
      stopFootswitch();
      return;
    }

    const initial = settingsRef.current;
    const initialTimerEnabled = initial.timerEnabled !== false;
    if (initialTimerEnabled && initial.timerSec <= 0) {
      stopFootswitch();
      return;
    }
    if (footswitchActiveRef.current) return;

    // Sync float countdown if timerSec was changed externally
    if (Math.ceil(timerFloatRef.current) !== initial.timerSec) {
      timerFloatRef.current = initial.timerSec;
    }

    footswitchActiveRef.current = true;
    setIsFiring(true);

    // 1-second reminder beep immediately upon pressing footswitch
    playLaserBeep(initial.wavelength);

    let lastTick = performance.now();
    let lastBeepAt = lastTick;
    let lastReportedSec = initial.timerSec;

    const step = (now: number) => {
      if (!footswitchActiveRef.current || systemStateRef.current !== 'READY') {
        stopFootswitch();
        return;
      }

      const dtSec = Math.min(0.25, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;

      const cur = settingsRef.current;
      const timerActive = cur.timerEnabled !== false;

      if (timerActive && timerFloatRef.current <= 0) {
        stopFootswitch();
        return;
      }

      const activeDtSec = timerActive
        ? Math.min(dtSec, timerFloatRef.current)
        : dtSec;

      const freq = Math.max(1, cur.frequencyHz);
      const energyMultiplier = cur.dualPulse ? 2 : 1;

      pulseAccumulatorRef.current += activeDtSec * freq;
      const pulsesDue = Math.floor(pulseAccumulatorRef.current + 1e-9);
      if (pulsesDue > 0) {
        pulseAccumulatorRef.current = Math.max(
          0,
          pulseAccumulatorRef.current - pulsesDue
        );
        const deltaJ = (cur.energyMj / 1000) * energyMultiplier * pulsesDue;
        setCumulativeEnergyJ((prev) => Number((prev + deltaJ).toFixed(4)));
        setPulseCount((prev) => prev + pulsesDue);
      }

      if (timerActive) {
        timerFloatRef.current = Math.max(0, timerFloatRef.current - activeDtSec);
        if (timerFloatRef.current <= 1e-6) {
          timerFloatRef.current = 0;
        }
        const nextWholeSec = Math.ceil(timerFloatRef.current);
        if (nextWholeSec !== lastReportedSec) {
          lastReportedSec = nextWholeSec;
          setSettings((prev) => ({ ...prev, timerSec: nextWholeSec }));
        }
        if (timerFloatRef.current <= 0) {
          playLaserBeep(cur.wavelength, true);
          stopFootswitch();
          return;
        }
      }

      // 1-second reminder beep while laser is actively triggering
      if (now - lastBeepAt >= 1000) {
        lastBeepAt = now;
        playLaserBeep(cur.wavelength);
      }

      footswitchRafRef.current = window.requestAnimationFrame(step);
    };

    footswitchRafRef.current = window.requestAnimationFrame(step);
  };

  const handleResetCounter = () => {
    pulseAccumulatorRef.current = 0;
    setCumulativeEnergyJ(0);
    setPulseCount(0);
  };

  const handleSaveCustomPreset = (
    name: string,
    indication: string,
    note: string
  ) => {
    const newPreset: LaserProtocol = {
      id: `custom-${Date.now()}`,
      name,
      category: 'CUSTOM',
      indication,
      clinicalNote: note,
      settings: { ...settings },
      isCustom: true,
    };
    setProtocols((prev) => [newPreset, ...prev]);
    setActiveProtocol(newPreset);
  };

  const handleSaveProtocol = (protocol: LaserProtocol, isNew: boolean) => {
    if (isNew) {
      setProtocols((prev) => [...prev, protocol]);
      handleSelectProtocol(protocol);
      return;
    }
    setProtocols((prev) =>
      prev.map((p) => (p.id === protocol.id ? protocol : p))
    );
    if (activeProtocol.id === protocol.id) {
      handleSelectProtocol(protocol);
    }
  };

  const handleDeleteProtocol = (id: string) => {
    setProtocols((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (activeProtocol.id === id && remaining.length > 0) {
        const nextProto = remaining[0];
        setActiveProtocol(nextProto);
        setActiveStepNumber(1);
        const init = nextProto.steps?.[0]?.settings ?? nextProto.settings;
        timerFloatRef.current = init.timerSec ?? 60;
        pulseAccumulatorRef.current = 0;
        setSettings({ ...init });
        setSystemState('STANDBY');
      }
      return remaining;
    });
  };

  const handleSelectLaserModel = (nextModelId: LaserModelId) => {
    stopFootswitch();
    setSystemState('STANDBY');
    setActiveLoadedSpeakerPreset(null);
    setClassicExternalLoadRequest(null);

    const nextHandpieces = loadModelHandpieces(nextModelId);
    const nextProtocols = loadModelProtocols(nextModelId, nextHandpieces);
    const nextInitial = pickInitialProtocol(nextProtocols);
    const nextSettings = nextInitial.steps?.[0]?.settings ?? nextInitial.settings;

    timerFloatRef.current = nextSettings.timerSec ?? 60;
    pulseAccumulatorRef.current = 0;

    try {
      localStorage.setItem(ACTIVE_MODEL_KEY, nextModelId);
    } catch {
      // Ignore storage quota errors
    }

    setLastSavedModelId(nextModelId);
    setActiveModelId(nextModelId);
    setClassicSnapshot(null);
    setHandpieces(nextHandpieces);
    setProtocols(nextProtocols);
    setActiveProtocol(nextInitial);
    setActiveStepNumber(1);
    setSettings({ ...nextSettings });
    setConsoleSessionKey((prev) => prev + 1);
    setShowSystemPicker(false);
  };

  const handleLoadSpeakerPreset = (preset: SpeakerPreset) => {
    const targetModelId = preset.modelId;
    const targetProfile = LASER_MODEL_PROFILES[targetModelId];
    const targetHandpieces =
      targetModelId === activeModelId
        ? handpieces
        : loadModelHandpieces(targetModelId);
    const targetProtocols =
      targetModelId === activeModelId
        ? protocols
        : loadModelProtocols(targetModelId, targetHandpieces);

    const clampedStep1 = clampSettingsToModel(
      preset.settings,
      targetProfile,
      targetHandpieces
    );
    const clampedStep2 = preset.secondStepSettings
      ? clampSettingsToModel(
          preset.secondStepSettings,
          targetProfile,
          targetHandpieces
        )
      : undefined;

    const mappedCategory = (
      targetProfile.categories.includes(preset.category as LaserProtocol['category'])
        ? preset.category
        : 'CUSTOM'
    ) as LaserProtocol['category'];

    const loadedProtocol: LaserProtocol = {
      id: `speaker-${preset.id}`,
      name: preset.title,
      category: mappedCategory,
      classicTopCategory: preset.category,
      indication:
        preset.indication ||
        `${preset.moduleLabel} · ${preset.speakerName}`,
      clinicalNote:
        preset.clinicalNotes ||
        `LA&HA ${preset.moduleLabel} · ${preset.speakerName}`,
      settings: clampedStep1,
      steps: clampedStep2
        ? [
            { stepNumber: 1, label: 'Step 1 (Speaker)', settings: clampedStep1 },
            {
              stepNumber: 2,
              label: preset.secondStepLabel || 'Step 2 (Speaker)',
              settings: clampedStep2,
            },
          ]
        : undefined,
      isCustom: true,
    };

    if (targetModelId !== activeModelId) {
      stopFootswitch();
      setSystemState('STANDBY');
      try {
        localStorage.setItem(ACTIVE_MODEL_KEY, targetModelId);
      } catch {
        // Ignore storage quota errors
      }
      setLastSavedModelId(targetModelId);
      setActiveModelId(targetModelId);
      setClassicSnapshot(null);
      setHandpieces(targetHandpieces);
      setProtocols(targetProtocols);
      setConsoleSessionKey((prev) => prev + 1);
      setShowSystemPicker(false);
    }

    setActiveLoadedSpeakerPreset(preset);

    if (targetProfile.guiPlatform === 'windows-classic') {
      setClassicExternalLoadRequest({
        nonce: Date.now(),
        protocol: loadedProtocol,
      });
    } else {
      setActiveProtocol(loadedProtocol);
      setActiveStepNumber(1);
      timerFloatRef.current = clampedStep1.timerSec ?? 60;
      pulseAccumulatorRef.current = 0;
      setSettings({ ...clampedStep1 });
      setSystemState('STANDBY');
      if (targetModelId === 'lightwalker-max') {
        setMaxJumpToTreatmentNonce((n) => n + 1);
      }
    }
  };

  const handleResetToSpeakerBaseline = (baseline: LaserProtocol) => {
    setActiveLoadedSpeakerPreset(null);
    if (activeModelProfile.guiPlatform === 'windows-classic') {
      setClassicExternalLoadRequest({
        nonce: Date.now(),
        protocol: baseline,
      });
    } else {
      handleSelectProtocol(baseline);
      if (activeModelProfile.id === 'lightwalker-max') {
        setMaxJumpToTreatmentNonce((n) => n + 1);
      }
    }
  };

  const handleSaveLocalSpeakerPreset = (
    preset: Omit<SpeakerPreset, 'sourceScope'>
  ) => {
    const next = upsertLocalSpeakerPreset(preset);
    setLocalSpeakerPresets(next);
  };

  const handleDeleteLocalSpeakerPreset = (id: string) => {
    const next = deleteLocalSpeakerPreset(id);
    setLocalSpeakerPresets(next);
    if (activeLoadedSpeakerPreset?.id === id) {
      setActiveLoadedSpeakerPreset(null);
    }
  };

  const handleImportLocalSpeakerPresets = (imported: SpeakerPreset[]) => {
    const byId = new Map<string, SpeakerPreset>();
    for (const item of localSpeakerPresets) {
      byId.set(item.id, item);
    }
    for (const item of imported) {
      byId.set(item.id, { ...item, sourceScope: 'local', isPublished: false });
    }
    const merged = Array.from(byId.values());
    saveLocalSpeakerPresets(merged);
    setLocalSpeakerPresets(merged);
  };

  const handlePublishCloudSpeakerPreset = async (
    input: PublishSpeakerPresetInput
  ) => {
    const saved = await publishSpeakerPresetToCloud(input);
    setCloudSpeakerPresets((prev) => {
      const idx = prev.findIndex((p) => p.id === saved.id);
      return idx >= 0
        ? prev.map((p, i) => (i === idx ? saved : p))
        : [saved, ...prev];
    });
    setCloudPresetsFromCache(false);
  };

  const handleDeleteCloudSpeakerPreset = async (id: string) => {
    await deleteCloudSpeakerPreset(id);
    setCloudSpeakerPresets((prev) => prev.filter((p) => p.id !== id));
    if (activeLoadedSpeakerPreset?.id === id) {
      setActiveLoadedSpeakerPreset(null);
    }
  };

  const handleRequestSystemPicker = (reason: 'power-on' | 'switch' = 'power-on') => {
    stopFootswitch();
    setSystemState('STANDBY');
    setPickerReason(reason);
    setShowSystemPicker(true);
  };

  const handleResetCatalog = () => {
    const fresh = getDefaultProtocolsForModel(activeModelId, handpieces);
    try {
      localStorage.removeItem(getModelStorageKeys(activeModelId).importMeta);
    } catch {
      // Ignore storage quota errors
    }
    setImportRevision((prev) => prev + 1);
    setProtocols(fresh);
    const preferred =
      fresh.find((p) => p.id === activeProtocol.id) || pickInitialProtocol(fresh);
    if (preferred) {
      handleSelectProtocol(preferred);
    }
  };

  const handleImportModelProtocols = (
    importedProtocols: LaserProtocol[],
    mode: 'replace' | 'merge',
    sourceLabel?: string
  ) => {
    if (importedProtocols.length === 0) return;

    let nextList: LaserProtocol[];
    if (mode === 'replace') {
      nextList = importedProtocols;
    } else {
      const merged = [...protocols];
      const indexByKey = new Map<string, number>();
      merged.forEach((p, idx) => {
        indexByKey.set(`${p.category}::${p.name.toLowerCase()}`, idx);
      });
      for (const item of importedProtocols) {
        const key = `${item.category}::${item.name.toLowerCase()}`;
        const existingIdx = indexByKey.get(key);
        if (existingIdx !== undefined) {
          merged[existingIdx] = { ...item, id: merged[existingIdx].id };
        } else {
          indexByKey.set(key, merged.length);
          merged.push(item);
        }
      }
      nextList = merged;
    }

    try {
      localStorage.setItem(
        getModelStorageKeys(activeModelId).importMeta,
        JSON.stringify({
          sourceLabel: sourceLabel ?? 'Imported preset file',
          importedAt: new Date().toISOString(),
          count: importedProtocols.length,
          mode,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
    setImportRevision((prev) => prev + 1);
    setProtocols(nextList);
    const nextActive =
      mode === 'replace'
        ? pickInitialProtocol(nextList)
        : nextList.find((p) => p.id === activeProtocol.id) ||
          pickInitialProtocol(nextList);
    if (nextActive) {
      handleSelectProtocol(nextActive);
    }
  };

  const handleDeleteCustomPreset = (id: string) => {
    handleDeleteProtocol(id);
  };

  const handleSaveHandpiece = (handpiece: HandpieceSpec, isNew: boolean) => {
    if (isNew) {
      setHandpieces((prev) => [...prev, handpiece]);
      return;
    }
    const previousHp = handpieces.find((hp) => hp.id === handpiece.id);
    const metricChanged = previousHp?.defaultMetric !== handpiece.defaultMetric;
    setHandpieces((prev) =>
      prev.map((hp) => (hp.id === handpiece.id ? handpiece : hp))
    );
    const syncWithHandpiece = (s: LaserSettings): LaserSettings => {
      const updatedTip =
        handpiece.type === 'Fiber-tip'
          ? Math.round(handpiece.spotDiameterMm * 1000)
          : undefined;
      const base = { ...s, tipDiameterUm: updatedTip };
      return metricChanged && handpiece.defaultMetric
        ? applyHandpieceToSettings(base, handpiece, handpiece.defaultMetric)
        : syncSettingsPowerAndEnergy(base, handpiece);
    };
    setProtocols((prev) =>
      prev.map((p) => {
        const updatedSettings =
          p.settings.handpieceId === handpiece.id
            ? syncWithHandpiece(p.settings)
            : p.settings;
        const updatedSteps = p.steps?.map((st) =>
          st.settings.handpieceId === handpiece.id
            ? { ...st, settings: syncWithHandpiece(st.settings) }
            : st
        );
        return {
          ...p,
          settings: updatedSettings,
          steps: updatedSteps,
        };
      })
    );
    if (settings.handpieceId === handpiece.id) {
      setSettings((prev) => syncWithHandpiece(prev));
    }
  };

  const handleDeleteHandpiece = (id: string) => {
    const deleted = handpieces.find((hp) => hp.id === id);
    const remaining = handpieces.filter((hp) => hp.id !== id);
    if (remaining.length === 0) return;

    const fallbackFor = (wl: Wavelength) =>
      remaining.find((hp) => hp.wavelength === wl) ?? remaining[0];

    setHandpieces(remaining);

    setProtocols((prev) =>
      prev.map((p) => {
        const hasAllowed = Array.isArray(p.allowedHandpieceIds);
        const filteredAllowed = hasAllowed
          ? p.allowedHandpieceIds!.filter((hpId) => hpId !== id)
          : undefined;
        const needsDefaultReplacement = p.settings.handpieceId === id;
        const anyStepNeedsReplacement = p.steps?.some((st) => st.settings.handpieceId === id);
        if (
          !needsDefaultReplacement &&
          !anyStepNeedsReplacement &&
          (!hasAllowed || filteredAllowed!.length === p.allowedHandpieceIds!.length)
        ) {
          return p;
        }
        const fb =
          (filteredAllowed && filteredAllowed.length > 0
            ? remaining.find((hp) => filteredAllowed.includes(hp.id))
            : undefined) ?? fallbackFor(p.settings.wavelength);
        const nextHandpieceId = needsDefaultReplacement ? fb.id : p.settings.handpieceId;
        const nextAllowed = hasAllowed
          ? filteredAllowed!.length > 0
            ? filteredAllowed!.includes(nextHandpieceId)
              ? filteredAllowed!
              : [nextHandpieceId, ...filteredAllowed!]
            : [nextHandpieceId]
          : undefined;
        return {
          ...p,
          allowedHandpieceIds: nextAllowed,
          settings: needsDefaultReplacement
            ? applyHandpieceToSettings(
                {
                  ...p.settings,
                  handpieceId: fb.id,
                },
                fb
              )
            : p.settings,
          steps: p.steps?.map((st) => {
            if (st.settings.handpieceId !== id) return st;
            const stepFb = fallbackFor(st.settings.wavelength);
            return {
              ...st,
              settings: applyHandpieceToSettings(
                { ...st.settings, handpieceId: stepFb.id },
                stepFb
              ),
            };
          }),
        };
      })
    );

    if (settings.handpieceId === id) {
      const fb = fallbackFor(deleted?.wavelength ?? settings.wavelength);
      setSettings((prev) => applyHandpieceToSettings(prev, fb));
    }
  };

  const handleResetHandpieces = () => {
    setHandpieces(getDefaultHandpiecesForModel(activeModelId));
  };

  const handleQuickCapture = async () => {
    setQuickCapturing(true);
    try {
      const useClassic =
        activeModelProfile.guiPlatform === 'windows-classic' &&
        Boolean(classicSnapshot);
      const exportSettings =
        useClassic && classicSnapshot ? classicSnapshot.settings : settings;
      const exportName =
        useClassic && classicSnapshot
          ? classicSnapshot.procedureName
          : activeProtocol.name;
      const exportCategory =
        useClassic && classicSnapshot
          ? classicSnapshot.categoryLabel
          : activeProtocol.category;
      const exportNote =
        useClassic && classicSnapshot
          ? classicSnapshot.clinicalNote
          : activeProtocol.clinicalNote;
      const isModified = useClassic
        ? false
        : areSettingsModified(
            exportSettings,
            getProtocolStepSettings(activeProtocol, activeStepNumber)
          );
      const dataUrl = await renderTeachingScreenshotPng({
        title: exportName,
        presenter: 'Dr. Marcos Borges',
        courseName: `Fotona ${activeModelProfile.name} Clinical Training`,
        clinicalNotes: exportNote,
        layout: 'annotated-slide',
        settings: exportSettings,
        protocolName: exportName,
        protocolCategory: exportCategory,
        isModified,
        pinnedReference,
        guiAssets,
        handpieces,
        modelProfile: activeModelProfile,
      });

      const slide: TeachingSlide = {
        id: `slide-${Date.now()}`,
        title: exportName,
        presenter: 'Dr. Marcos Borges',
        courseName: `Fotona ${activeModelProfile.name} Clinical Training`,
        clinicalNotes: exportNote,
        layout: 'annotated-slide',
        settings: { ...exportSettings },
        protocolName: exportName,
        protocolCategory: exportCategory,
        createdAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        dataUrl,
      };
      setSlides((prev) => [slide, ...prev]);
      setRightTab('studio');

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${exportName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setQuickCapturing(false);
    }
  };

  return (
    <div
      data-cursor-mode={cursorMode}
      className="min-h-screen flex flex-col bg-slate-50 text-slate-900"
    >
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 px-6 py-3.5">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
          <a
            href="#console"
            onClick={(e) => {
              e.preventDefault();
              consoleSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            LightWalker Studio
          </a>

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() =>
                consoleSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Console
            </button>
            <button
              type="button"
              onClick={() => {
                setRightTab('speakers');
                companionSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              LA&amp;HA Speakers
            </button>
            <button
              type="button"
              onClick={() => {
                setRightTab('drive');
                companionSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Drive Library
            </button>
            <button
              type="button"
              onClick={() => {
                setRightTab('studio');
                companionSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Teaching Deck
            </button>
            <button
              type="button"
              onClick={() => setShowCompareBanner((prev) => !prev)}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {pinnedReference ? 'Toggle Reference' : 'Reference View'}
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="laser-model-switcher" className="sr-only">
              Active Fotona Laser System
            </label>
            <select
              id="laser-model-switcher"
              value={activeModelId}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__open_picker__') {
                  handleRequestSystemPicker('switch');
                  return;
                }
                if (isValidLaserModelId(val)) {
                  handleSelectLaserModel(val);
                }
              }}
              aria-label="Switch Fotona laser system"
              className="px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer whitespace-nowrap"
            >
              {GUI_PLATFORM_ORDER.map((platformId) => (
                <optgroup
                  key={platformId}
                  label={GUI_PLATFORMS[platformId].name}
                >
                  {getModelsForGuiPlatform(platformId).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (
                      {m.wavelengths.includes('Nd:YAG') ? 'Er + Nd' : 'Er:YAG'})
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value="__open_picker__">Open System Launcher...</option>
            </select>

            <button
              type="button"
              onClick={() =>
                setCursorMode((prev) =>
                  prev === 'teaching' ? 'system' : 'teaching'
                )
              }
              aria-pressed={cursorMode === 'teaching'}
              title={
                cursorMode === 'teaching'
                  ? 'Using zero-lag green teaching pointer over screen (click for standard OS cursor)'
                  : 'Using standard OS cursor over screen (click for green teaching pointer)'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cursorMode === 'teaching'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {cursorMode === 'teaching' ? (
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200 shrink-0"
                />
              ) : (
                <MousePointer2 className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {cursorMode === 'teaching' ? 'Green Cursor' : 'OS Cursor'}
              </span>
            </button>

            <OfflineControls
              pwa={pwa}
              cachedCustomPhotoCount={Object.keys(systemPhotos).length}
            />

            <button
              type="button"
              disabled={quickCapturing}
              onClick={handleQuickCapture}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{quickCapturing ? 'Capturing...' : 'Capture Slide PNG'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Main Stage: Pinned Reference + LightWalker Console */}
          <div
            id="console"
            ref={consoleSectionRef}
            className="lg:col-span-8 flex flex-col gap-4"
          >
            {/* Optional Pinned Drive Screenshot Side-by-Side Reference */}
            {pinnedReference && showCompareBanner && (
              <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <PanelRight className="w-4 h-4 text-sky-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      Pinned Drive Reference · {pinnedReference.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPinnedReference(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
                  >
                    <PinOff className="w-3.5 h-3.5" />
                    <span>Unpin</span>
                  </button>
                </div>
                {pinnedReference.blobUrl ? (
                  <img
                    src={pinnedReference.blobUrl}
                    alt={pinnedReference.name}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-[260px] object-contain bg-slate-950 rounded-lg border border-slate-200"
                  />
                ) : (
                  <div className="py-10 text-center text-xs text-slate-500 bg-slate-100 rounded-lg">
                    Preview loading or unavailable.
                  </div>
                )}
              </div>
            )}

            {activeModelProfile.guiPlatform === 'windows-classic' ? (
              <WindowsClassicConsole
                key={consoleSessionKey}
                profile={activeModelProfile}
                protocols={protocols}
                handpieces={handpieces}
                pinnedDriveFile={pinnedReference}
                externalLoadRequest={classicExternalLoadRequest}
                onImportProtocols={handleImportModelProtocols}
                onRequestSystemPicker={() => handleRequestSystemPicker('power-on')}
                onSnapshotChange={setClassicSnapshot}
              />
            ) : activeModelProfile.id === 'lightwalker-max' ? (
              <LightWalkerMaxConsole
                activeModelProfile={activeModelProfile}
                consoleSessionKey={consoleSessionKey}
                externalJumpToTreatmentNonce={maxJumpToTreatmentNonce}
                settings={settings}
                activeProtocol={activeProtocol}
                activeStepNumber={activeStepNumber}
                allProtocols={allProtocols}
                handpieces={handpieces}
                systemState={systemState}
                cumulativeEnergyJ={cumulativeEnergyJ}
                pulseCount={pulseCount}
                isFiring={isFiring}
                guiAssets={guiAssets}
                systemSettings={systemSettings}
                onUpdateSystemSettings={(patch) =>
                  setSystemSettings((prev) => ({ ...prev, ...patch }))
                }
                onUpdateSettings={handleUpdateSettings}
                onSwitchWavelength={handleSwitchWavelength}
                onSelectProtocol={handleSelectProtocol}
                onSwitchStep={handleSwitchStep}
                onToggleSystemState={handleToggleSystemState}
                onFootswitchChange={handleFootswitchChange}
                onResetCounter={handleResetCounter}
                onSaveCustomPreset={handleSaveCustomPreset}
                onDeleteCustomPreset={handleDeleteCustomPreset}
                onRequestSystemPicker={() => handleRequestSystemPicker('power-on')}
              />
            ) : (
              <AndroidGuiConsole
                activeModelProfile={activeModelProfile}
                consoleSessionKey={consoleSessionKey}
                settings={settings}
                activeProtocol={activeProtocol}
                activeStepNumber={activeStepNumber}
                allProtocols={allProtocols}
                handpieces={handpieces}
                systemState={systemState}
                cumulativeEnergyJ={cumulativeEnergyJ}
                pulseCount={pulseCount}
                isFiring={isFiring}
                guiAssets={guiAssets}
                systemSettings={systemSettings}
                onUpdateSystemSettings={(patch) =>
                  setSystemSettings((prev) => ({ ...prev, ...patch }))
                }
                onUpdateSettings={handleUpdateSettings}
                onSwitchWavelength={handleSwitchWavelength}
                onSelectProtocol={handleSelectProtocol}
                onSwitchStep={handleSwitchStep}
                onToggleSystemState={handleToggleSystemState}
                onFootswitchChange={handleFootswitchChange}
                onResetCounter={handleResetCounter}
                onSaveCustomPreset={handleSaveCustomPreset}
                onDeleteCustomPreset={handleDeleteCustomPreset}
                onRequestSystemPicker={() => handleRequestSystemPicker('power-on')}
              />
            )}
          </div>

          {/* Right Companion Panel: LA&HA Speakers, Teaching Studio, Drive Library, and Admin */}
          <aside
            ref={companionSectionRef}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-4"
          >
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setRightTab('speakers')}
                className={`px-1.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  rightTab === 'speakers'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Speakers
              </button>
              <button
                type="button"
                onClick={() => setRightTab('studio')}
                className={`px-1.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  rightTab === 'studio'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Teaching
              </button>
              <button
                type="button"
                onClick={() => setRightTab('drive')}
                className={`px-1.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  rightTab === 'drive'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Drive
              </button>
              <button
                type="button"
                onClick={() => setRightTab('admin')}
                className={`px-1.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  rightTab === 'admin'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin
              </button>
            </div>

            {rightTab === 'speakers' ? (
              <LahaSpeakerPresetsPanel
                activeModelProfile={activeModelProfile}
                activeProtocol={activeProtocol}
                activeStepNumber={activeStepNumber}
                allProtocols={allProtocols}
                handpieces={handpieces}
                currentSettings={settings}
                classicSnapshot={classicSnapshot}
                cloudPresets={cloudSpeakerPresets}
                localPresets={localSpeakerPresets}
                cloudFromCache={cloudPresetsFromCache}
                isRefreshingCloud={isRefreshingCloudPresets}
                cloudError={speakerPresetsCloudError}
                firebaseUser={firebaseUser}
                activeLoadedPreset={activeLoadedSpeakerPreset}
                onRefreshCloud={refreshCloudSpeakerPresets}
                onSignInAdmin={handleSignInAdmin}
                onLoadPreset={handleLoadSpeakerPreset}
                onResetToBaseline={handleResetToSpeakerBaseline}
                onSaveLocalPreset={handleSaveLocalSpeakerPreset}
                onDeleteLocalPreset={handleDeleteLocalSpeakerPreset}
                onImportLocalPresets={handleImportLocalSpeakerPresets}
                onPublishCloudPreset={handlePublishCloudSpeakerPreset}
                onDeleteCloudPreset={handleDeleteCloudSpeakerPreset}
              />
            ) : rightTab === 'studio' ? (
              <TeachingStudioPanel
                activeModelProfile={activeModelProfile}
                settings={settings}
                activeProtocol={activeProtocol}
                activeStepNumber={activeStepNumber}
                handpieces={handpieces}
                pinnedReference={pinnedReference}
                guiAssets={guiAssets}
                classicSnapshot={classicSnapshot}
                slides={slides}
                onAddSlide={(slide) => setSlides((prev) => [slide, ...prev])}
                onRemoveSlide={(id) =>
                  setSlides((prev) => prev.filter((s) => s.id !== id))
                }
              />
            ) : rightTab === 'admin' ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800">
                      Product Demo Presentation
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      28-sec guided walkthrough across all 4 models
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDemoVideo(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Watch the 28-second automated product presentation with animated black-gloved hand and music"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play Demo</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
                  <button
                    type="button"
                    onClick={() => setAdminSubTab('procedures')}
                    className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                      adminSubTab === 'procedures'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Procedures
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSubTab('handpieces')}
                    className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                      adminSubTab === 'handpieces'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Handpieces
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSubTab('assets')}
                    className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                      adminSubTab === 'assets'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    GUI Assets
                  </button>
                </div>

                {adminSubTab === 'procedures' ? (
                  <ProcedureAdminPanel
                    activeModelProfile={activeModelProfile}
                    protocols={protocols}
                    handpieces={handpieces}
                    activeProtocol={activeProtocol}
                    currentSettings={settings}
                    onSelectProtocol={handleSelectProtocol}
                    onSaveProtocol={handleSaveProtocol}
                    onDeleteProtocol={handleDeleteProtocol}
                    onResetCatalog={handleResetCatalog}
                    onImportProtocols={handleImportModelProtocols}
                  />
                ) : adminSubTab === 'handpieces' ? (
                  <HandpieceAdminPanel
                    handpieces={handpieces}
                    activeHandpieceId={settings.handpieceId}
                    onSaveHandpiece={handleSaveHandpiece}
                    onDeleteHandpiece={handleDeleteHandpiece}
                    onResetHandpieces={handleResetHandpieces}
                  />
                ) : (
                  <GuiAssetsPanel
                    activeModelProfile={activeModelProfile}
                    assets={guiAssets}
                    onChangeAssets={(next) => {
                      setGuiAssets(next);
                      saveGuiAssets(next);
                    }}
                    systemPhotos={systemPhotos}
                    firebaseUser={firebaseUser}
                    onSignInAdmin={handleSignInAdmin}
                    onUploadSystemPhoto={handleUploadSystemPhoto}
                    onResetSystemPhoto={handleResetSystemPhoto}
                  />
                )}
              </div>
            ) : (
              <DriveReferencePanel
                currentSettings={settings}
                currentProtocolName={activeProtocol.name}
                pinnedFile={pinnedReference}
                onPinFile={(file) => {
                  setPinnedReference(file);
                  if (file) setShowCompareBanner(true);
                }}
                onApplySettings={(patch, label, notes) => {
                  const nextWavelength = patch.wavelength ?? settings.wavelength;
                  const nextEnergy = patch.energyMj ?? settings.energyMj;
                  const nextFreq = patch.frequencyHz ?? settings.frequencyHz;
                  const validModes =
                    nextWavelength === 'Er:YAG' ? ER_YAG_MODES : ND_YAG_MODES;
                  const nextMode =
                    patch.pulseMode && validModes.includes(patch.pulseMode)
                      ? patch.pulseMode
                      : validModes.includes(settings.pulseMode)
                      ? settings.pulseMode
                      : validModes[0];
                  const nextDual =
                    patch.dualPulse ??
                    (nextMode === 'SWEEPS' || nextMode === 'R-SWEEPS');

                  const baseMerged: LaserSettings = {
                    ...settings,
                    ...patch,
                    wavelength: nextWavelength,
                    pulseMode: nextMode,
                    dualPulse: nextDual || undefined,
                    energyMj: nextEnergy,
                    frequencyHz: nextFreq,
                  };
                  const targetHp = handpieces.find(
                    (hp) => hp.id === baseMerged.handpieceId
                  );
                  const synced = targetHp && patch.handpieceId
                    ? applyHandpieceToSettings(baseMerged, targetHp)
                    : syncSettingsPowerAndEnergy(baseMerged, targetHp);
                  const merged = clampSettingsToModel(
                    synced,
                    activeModelProfile,
                    handpieces
                  );
                  setSettings(merged);
                  if (label) {
                    setActiveProtocol({
                      id: `drive-applied-${Date.now()}`,
                      name: label,
                      category: 'CUSTOM',
                      indication: 'Loaded from Google Drive Reference',
                      clinicalNote:
                        notes ||
                        'Parameters applied from linked Drive reference screenshot.',
                      settings: merged,
                    });
                  }
                }}
              />
            )}
          </aside>
        </div>
      </main>

      <SystemPickerModal
        isOpen={showSystemPicker}
        canDismiss={pickerReason === 'switch'}
        activeModelId={activeModelId}
        lastSavedModelId={lastSavedModelId}
        reason={pickerReason}
        modelSummaries={modelSummaries}
        systemPhotos={systemPhotos}
        onSelectModel={handleSelectLaserModel}
        onDismiss={() => setShowSystemPicker(false)}
      />

      <VideoPresentationModal
        isOpen={showDemoVideo}
        guiAssets={guiAssets}
        onClose={() => setShowDemoVideo(false)}
      />

      <footer className="border-t border-slate-200 bg-white px-6 py-3 mt-4">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            LightWalker Studio — {activeModelProfile.name} ({GUI_PLATFORMS[activeModelProfile.guiPlatform].name}) Dental Laser Training &amp; Parameter Simulator
          </span>
          <span>
            Educational simulation only; always verify parameters on the clinical laser system.
          </span>
        </div>
      </footer>
    </div>
  );
}
