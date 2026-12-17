import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FileSpreadsheet,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  LIGHTWALKER_CATEGORIES,
  computeFluenceJcm2,
  computeIrradianceWcm2,
  computePowerW,
  computePowerWFromFluence,
  computePowerWFromIrradiance,
  computeSpotAreaCm2,
  formatPowerReadout,
  getEffectiveSpotMm,
  resolveHandpieceMetric,
  syncSettingsPowerAndEnergy,
} from '../data/protocols';
import { clampSettingsToModel } from '../data/laserModels';
import {
  ParsedPresetImportResult,
  exportProtocolsToCsv,
  exportProtocolsToJson,
  generateBlankTemplateCsv,
  generateBlankTemplateJson,
  parseImportedPresetsFile,
} from '../utils/presetImportExport';
import {
  EnergyDisplayMetric,
  HandpieceSpec,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
  ProtocolCategory,
  PulseMode,
  Wavelength,
} from '../types/laser';
import { ClassicColumnMappingModal } from '../classic/ClassicColumnMappingModal';
import {
  isFotonaClassicTxt,
  parseFotonaClassicTxt,
} from '../classic/classicImporter';

interface ProcedureAdminPanelProps {
  activeModelProfile: LaserModelProfile;
  protocols: LaserProtocol[];
  handpieces: HandpieceSpec[];
  activeProtocol: LaserProtocol;
  currentSettings: LaserSettings;
  onSelectProtocol: (protocol: LaserProtocol) => void;
  onSaveProtocol: (protocol: LaserProtocol, isNew: boolean) => void;
  onDeleteProtocol: (id: string) => void;
  onResetCatalog: () => void;
  onImportProtocols: (
    protocols: LaserProtocol[],
    mode: 'replace' | 'merge',
    sourceLabel?: string
  ) => void;
}

interface ProcedureFormState {
  id: string;
  name: string;
  category: ProtocolCategory;
  indication: string;
  clinicalNote: string;
  wavelength: Wavelength;
  handpieceId: string;
  allowedHandpieceIds: string[];
  pulseMode: PulseMode;
  centerDialMetric: EnergyDisplayMetric;
  energyMj: number;
  minEnergyMj: number;
  maxEnergyMj: number;
  scaleMaxEnergyMj: number;
  powerW: number;
  minPowerW: number;
  maxPowerW: number;
  scaleMaxPowerW: number;
  fluenceJcm2: number;
  minFluenceJcm2: number;
  maxFluenceJcm2: number;
  scaleMaxFluenceJcm2: number;
  irradianceWcm2: number;
  minIrradianceWcm2: number;
  maxIrradianceWcm2: number;
  scaleMaxIrradianceWcm2: number;
  frequencyHz: number;
  maxFrequencyHz: number;
  timerSec: number;
  timerEnabled: boolean;
  airLevel: number;
  airEnabled: boolean;
  waterLevel: number;
  waterEnabled: boolean;
  maxSprayLevel: number;
  aimingBeam: number;
  dualPulse: boolean;
}

function formStateFromSettings(
  name: string,
  category: ProtocolCategory,
  indication: string,
  clinicalNote: string,
  s: LaserSettings,
  handpieces: HandpieceSpec[],
  id = '',
  allowedHandpieceIds?: string[]
): ProcedureFormState {
  const isEr = s.wavelength === 'Er:YAG';
  const airOn = s.airEnabled ?? s.sprayEnabled !== false;
  const waterOn = s.waterEnabled ?? s.sprayEnabled !== false;
  const validIds = new Set(handpieces.map((hp) => hp.id));
  const cleanedAllowed = (allowedHandpieceIds ?? []).filter((hpId) =>
    validIds.has(hpId)
  );
  const resolvedAllowed =
    cleanedAllowed.length > 0
      ? cleanedAllowed.includes(s.handpieceId)
        ? cleanedAllowed
        : [s.handpieceId, ...cleanedAllowed]
      : Array.from(
          new Set([
            s.handpieceId,
            ...handpieces
              .filter((hp) => hp.wavelength === s.wavelength)
              .map((hp) => hp.id),
          ])
        );

  const hp = handpieces.find((h) => h.id === s.handpieceId);
  const metric = s.centerDialMetric ?? resolveHandpieceMetric(hp);
  const spotMm = getEffectiveSpotMm(s, hp);
  const isDual =
    s.dualPulse ?? (s.pulseMode === 'SWEEPS' || s.pulseMode === 'R-SWEEPS');

  return {
    id,
    name,
    category,
    indication,
    clinicalNote,
    wavelength: s.wavelength,
    handpieceId: s.handpieceId,
    allowedHandpieceIds: resolvedAllowed,
    pulseMode: s.pulseMode,
    centerDialMetric: metric,
    energyMj: s.energyMj,
    minEnergyMj: s.minEnergyMj ?? 5,
    maxEnergyMj: s.maxEnergyMj ?? (isEr ? 700 : 300),
    scaleMaxEnergyMj: s.scaleMaxEnergyMj ?? (isEr ? 700 : 300),
    powerW: Number(Math.max(0.25, s.powerW || 1.0).toFixed(2)),
    minPowerW: s.minPowerW ?? 0.25,
    maxPowerW: s.maxPowerW ?? 10.0,
    scaleMaxPowerW: s.scaleMaxPowerW ?? 10.0,
    fluenceJcm2:
      s.fluenceJcm2 ??
      Number(Math.max(0.2, computeFluenceJcm2(s.energyMj, spotMm)).toFixed(1)),
    minFluenceJcm2: s.minFluenceJcm2 ?? 0.5,
    maxFluenceJcm2: s.maxFluenceJcm2 ?? 10.0,
    scaleMaxFluenceJcm2: s.scaleMaxFluenceJcm2 ?? 10.0,
    irradianceWcm2:
      s.irradianceWcm2 ??
      Number(Math.max(0.05, computeIrradianceWcm2(s.powerW, spotMm)).toFixed(2)),
    minIrradianceWcm2: s.minIrradianceWcm2 ?? 0.05,
    maxIrradianceWcm2:
      s.maxIrradianceWcm2 ?? (hp && hp.spotDiameterMm >= 20 ? 0.8 : 1.0),
    scaleMaxIrradianceWcm2: s.scaleMaxIrradianceWcm2 ?? 1.2,
    frequencyHz: s.frequencyHz,
    maxFrequencyHz: s.maxFrequencyHz ?? (isEr ? 50 : 100),
    timerSec: s.timerSec ?? 60,
    timerEnabled: s.timerEnabled !== false,
    airLevel: s.airLevel,
    airEnabled: airOn,
    waterLevel: s.waterLevel,
    waterEnabled: waterOn,
    maxSprayLevel: s.maxSprayLevel ?? 9,
    aimingBeam: s.aimingBeam ?? 4,
    dualPulse: Boolean(isDual),
  };
}

function createBlankForm(category: ProtocolCategory): ProcedureFormState {
  return {
    id: '',
    name: '',
    category,
    indication: '',
    clinicalNote: '',
    wavelength: 'Er:YAG',
    handpieceId: 'H02',
    allowedHandpieceIds: ['H02'],
    pulseMode: 'MSP',
    centerDialMetric: 'mJ',
    energyMj: 200,
    minEnergyMj: 5,
    maxEnergyMj: 500,
    scaleMaxEnergyMj: 700,
    powerW: 2.0,
    minPowerW: 0.25,
    maxPowerW: 10.0,
    scaleMaxPowerW: 10.0,
    fluenceJcm2: 1.5,
    minFluenceJcm2: 0.5,
    maxFluenceJcm2: 10.0,
    scaleMaxFluenceJcm2: 10.0,
    irradianceWcm2: 0.2,
    minIrradianceWcm2: 0.05,
    maxIrradianceWcm2: 0.8,
    scaleMaxIrradianceWcm2: 1.2,
    frequencyHz: 20,
    maxFrequencyHz: 50,
    timerSec: 60,
    timerEnabled: true,
    airLevel: 4,
    airEnabled: true,
    waterLevel: 4,
    waterEnabled: true,
    maxSprayLevel: 9,
    aimingBeam: 4,
    dualPulse: false,
  };
}

function triggerTextDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const FORMAT_LABELS: Record<ParsedPresetImportResult['detectedFormat'], string> = {
  'fotona-json': 'Fotona System JSON',
  'studio-json': 'Studio JSON',
  'fotona-csv': 'Fotona 40-Column CSV',
  'studio-csv': 'Studio CSV Spreadsheet',
};

export const ProcedureAdminPanel: React.FC<ProcedureAdminPanelProps> = ({
  activeModelProfile,
  protocols,
  handpieces,
  activeProtocol,
  currentSettings,
  onSelectProtocol,
  onSaveProtocol,
  onDeleteProtocol,
  onResetCatalog,
  onImportProtocols,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ProtocolCategory>(
    activeProtocol.category
  );
  const [editingProtocol, setEditingProtocol] = useState<LaserProtocol | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<ProcedureFormState>(() =>
    createBlankForm(activeProtocol.category)
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<{
    fileName: string;
    result: ParsedPresetImportResult;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [showClassicImporter, setShowClassicImporter] = useState(false);

  const supportsNd = activeModelProfile.wavelengths.includes('Nd:YAG');

  useEffect(() => {
    setImportPreview(null);
    setImportError(null);
    setImportSuccess(null);
    setConfirmReset(false);
    setIsCreating(false);
    setEditingProtocol(null);
    setShowClassicImporter(false);
  }, [activeModelProfile.id]);

  const categoryOptions: ProtocolCategory[] = useMemo(() => {
    const base = [...activeModelProfile.categories];
    const set = new Set<ProtocolCategory>(base);
    for (const p of protocols) {
      if (!set.has(p.category)) {
        set.add(p.category);
      }
    }
    return Array.from(set);
  }, [activeModelProfile.categories, protocols]);

  useEffect(() => {
    if (!categoryOptions.includes(selectedCategory)) {
      setSelectedCategory(categoryOptions[0] ?? 'CONSERVATIVE');
    }
  }, [categoryOptions, selectedCategory]);

  const categoryProcedures = useMemo(
    () => protocols.filter((p) => p.category === selectedCategory),
    [protocols, selectedCategory]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of protocols) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [protocols]);

  const availableModes = useMemo(
    () =>
      form.wavelength === 'Er:YAG'
        ? activeModelProfile.erPulseModes
        : activeModelProfile.ndPulseModes,
    [form.wavelength, activeModelProfile.erPulseModes, activeModelProfile.ndPulseModes]
  );

  const openCreateForm = () => {
    setFormError(null);
    setConfirmDeleteId(null);
    setEditingProtocol(null);
    const blank = createBlankForm(selectedCategory);
    const firstEr = handpieces.find((hp) => hp.wavelength === blank.wavelength);
    const defaultHp = firstEr ?? handpieces[0];
    const defaultHpId = defaultHp?.id ?? blank.handpieceId;
    setForm({
      ...blank,
      handpieceId: defaultHpId,
      allowedHandpieceIds: [defaultHpId],
      centerDialMetric: resolveHandpieceMetric(defaultHp),
    });
    setIsCreating(true);
  };

  const openEditForm = (proc: LaserProtocol) => {
    setFormError(null);
    setConfirmDeleteId(null);
    setEditingProtocol(proc);
    setIsCreating(false);
    setForm(
      formStateFromSettings(
        proc.name,
        proc.category,
        proc.indication,
        proc.clinicalNote,
        proc.settings,
        handpieces,
        proc.id,
        proc.allowedHandpieceIds
      )
    );
  };

  const closeForm = () => {
    setIsCreating(false);
    setEditingProtocol(null);
    setFormError(null);
  };

  const handleWavelengthChange = (wl: Wavelength) => {
    if (!activeModelProfile.wavelengths.includes(wl)) return;
    const validHandpieces = handpieces.filter((hp) => hp.wavelength === wl);
    const validModes =
      wl === 'Er:YAG'
        ? activeModelProfile.erPulseModes
        : activeModelProfile.ndPulseModes;
    const checkedValidHp = validHandpieces.find((hp) =>
      form.allowedHandpieceIds.includes(hp.id)
    );
    const nextHp = validHandpieces.some((hp) => hp.id === form.handpieceId)
      ? form.handpieceId
      : checkedValidHp?.id ?? validHandpieces[0]?.id ?? form.handpieceId;
    const nextHpSpec = handpieces.find((hp) => hp.id === nextHp);
    const nextAllowed = form.allowedHandpieceIds.includes(nextHp)
      ? form.allowedHandpieceIds
      : [...form.allowedHandpieceIds, nextHp];
    const nextMode = validModes.includes(form.pulseMode)
      ? form.pulseMode
      : validModes[0];
    const nextDual = nextMode === 'SWEEPS' || nextMode === 'R-SWEEPS';
    const nextMetric = resolveHandpieceMetric(
      nextHpSpec,
      form.centerDialMetric === 'mW' ? 'mW' : undefined
    );
    const modelMaxEnergy =
      wl === 'Er:YAG'
        ? activeModelProfile.maxEnergyErMj
        : activeModelProfile.maxEnergyNdMj;
    const nextScaleMax = Math.min(modelMaxEnergy, wl === 'Er:YAG' ? 700 : 300);
    const nextMaxEnergy = Math.min(nextScaleMax, Math.max(form.minEnergyMj, form.maxEnergyMj));
    const nextMaxFreq =
      wl === 'Er:YAG'
        ? activeModelProfile.maxFrequencyErHz
        : activeModelProfile.maxFrequencyNdHz;

    setForm((prev) => ({
      ...prev,
      wavelength: wl,
      handpieceId: nextHp,
      allowedHandpieceIds: nextAllowed,
      pulseMode: nextMode,
      dualPulse: nextDual,
      centerDialMetric: nextMetric,
      scaleMaxEnergyMj: nextScaleMax,
      maxEnergyMj: nextMaxEnergy,
      energyMj: Math.min(nextMaxEnergy, prev.energyMj),
      maxFrequencyHz: nextMaxFreq,
      frequencyHz: Math.min(nextMaxFreq, prev.frequencyHz),
    }));
  };

  const handleToggleAllowedHandpiece = (hpId: string) => {
    setForm((prev) => {
      const isChecked = prev.allowedHandpieceIds.includes(hpId);
      if (isChecked) {
        if (prev.allowedHandpieceIds.length <= 1) {
          return prev;
        }
        const nextAllowed = prev.allowedHandpieceIds.filter((id) => id !== hpId);
        let nextDefault = prev.handpieceId;
        if (nextDefault === hpId) {
          const sameWlFallback = handpieces.find(
            (hp) => hp.wavelength === prev.wavelength && nextAllowed.includes(hp.id)
          );
          nextDefault = sameWlFallback?.id ?? nextAllowed[0];
        }
        const nextDefaultSpec = handpieces.find((hp) => hp.id === nextDefault);
        const nextMetric =
          nextDefault === prev.handpieceId
            ? prev.centerDialMetric
            : resolveHandpieceMetric(
                nextDefaultSpec,
                prev.centerDialMetric === 'mW' ? 'mW' : undefined
              );
        return {
          ...prev,
          allowedHandpieceIds: nextAllowed,
          handpieceId: nextDefault,
          centerDialMetric: nextMetric,
        };
      }
      return {
        ...prev,
        allowedHandpieceIds: [...prev.allowedHandpieceIds, hpId],
      };
    });
  };

  const handleSelectDefaultHandpiece = (hp: HandpieceSpec) => {
    setForm((prev) => {
      const nextAllowed = prev.allowedHandpieceIds.includes(hp.id)
        ? prev.allowedHandpieceIds
        : [...prev.allowedHandpieceIds, hp.id];
      const nextMetric = resolveHandpieceMetric(
        hp,
        prev.centerDialMetric === 'mW' ? 'mW' : undefined
      );
      const nextIrradiance =
        nextMetric === 'W/cm2' && prev.centerDialMetric !== 'W/cm2'
          ? hp.spotDiameterMm >= 20
            ? 0.2
            : 0.5
          : prev.irradianceWcm2;
      const nextMaxIrradiance =
        nextMetric === 'W/cm2' && prev.centerDialMetric !== 'W/cm2'
          ? hp.spotDiameterMm >= 20
            ? 0.8
            : 1.0
          : prev.maxIrradianceWcm2;

      if (hp.wavelength === prev.wavelength) {
        return {
          ...prev,
          handpieceId: hp.id,
          allowedHandpieceIds: nextAllowed,
          centerDialMetric: nextMetric,
          irradianceWcm2: nextIrradiance,
          maxIrradianceWcm2: nextMaxIrradiance,
        };
      }
      const validModes =
        hp.wavelength === 'Er:YAG'
          ? activeModelProfile.erPulseModes
          : activeModelProfile.ndPulseModes;
      const nextMode = validModes.includes(prev.pulseMode)
        ? prev.pulseMode
        : validModes[0];
      const nextDual = nextMode === 'SWEEPS' || nextMode === 'R-SWEEPS';
      const modelMaxEnergy =
        hp.wavelength === 'Er:YAG'
          ? activeModelProfile.maxEnergyErMj
          : activeModelProfile.maxEnergyNdMj;
      const nextScaleMax = Math.min(
        modelMaxEnergy,
        hp.wavelength === 'Er:YAG' ? 700 : 300
      );
      const nextMaxEnergy = Math.min(
        nextScaleMax,
        Math.max(prev.minEnergyMj, prev.maxEnergyMj)
      );
      const nextMaxFreq =
        hp.wavelength === 'Er:YAG'
          ? activeModelProfile.maxFrequencyErHz
          : activeModelProfile.maxFrequencyNdHz;
      return {
        ...prev,
        wavelength: hp.wavelength,
        handpieceId: hp.id,
        allowedHandpieceIds: nextAllowed,
        pulseMode: nextMode,
        dualPulse: nextDual,
        centerDialMetric: nextMetric,
        irradianceWcm2: nextIrradiance,
        maxIrradianceWcm2: nextMaxIrradiance,
        scaleMaxEnergyMj: nextScaleMax,
        maxEnergyMj: nextMaxEnergy,
        energyMj: Math.min(nextMaxEnergy, prev.energyMj),
        maxFrequencyHz: nextMaxFreq,
        frequencyHz: Math.min(nextMaxFreq, prev.frequencyHz),
      };
    });
  };

  const handleCopyFromConsole = () => {
    setForm((prev) => ({
      ...formStateFromSettings(
        prev.name,
        prev.category,
        prev.indication,
        prev.clinicalNote,
        currentSettings,
        handpieces,
        prev.id,
        prev.allowedHandpieceIds.includes(currentSettings.handpieceId)
          ? prev.allowedHandpieceIds
          : [...prev.allowedHandpieceIds, currentSettings.handpieceId]
      ),
    }));
  };

  const selectedHpSpec = useMemo(
    () => handpieces.find((hp) => hp.id === form.handpieceId),
    [handpieces, form.handpieceId]
  );
  const selectedSpotMm = selectedHpSpec?.spotDiameterMm ?? 0.9;
  const selectedAreaCm2 = computeSpotAreaCm2(selectedSpotMm);

  const calculatedPowerW =
    form.centerDialMetric === 'W'
      ? Math.max(0, form.powerW)
      : form.centerDialMetric === 'J/cm2'
      ? computePowerWFromFluence(
          Math.max(0, form.fluenceJcm2),
          selectedSpotMm,
          Math.max(0, form.frequencyHz),
          form.dualPulse
        )
      : form.centerDialMetric === 'W/cm2'
      ? computePowerWFromIrradiance(
          Math.max(0, form.irradianceWcm2),
          selectedSpotMm
        )
      : computePowerW(
          Math.max(0, form.energyMj),
          Math.max(0, form.frequencyHz),
          form.dualPulse
        );
  const calculatedPulseEnergyMj = Number(
    (
      (calculatedPowerW * 1000) /
      (Math.max(0.5, form.frequencyHz) * (form.dualPulse ? 2 : 1))
    ).toFixed(1)
  );

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setFormError('Procedure name is required.');
      return;
    }

    const safeMaxSpray = Math.max(1, Math.round(form.maxSprayLevel || 9));
    const safeScaleMax = Math.max(10, Math.round(form.scaleMaxEnergyMj || 700));
    const safeMinEnergy = Math.max(
      1,
      Math.min(safeScaleMax, Math.round(form.minEnergyMj || 5))
    );
    const safeMaxEnergy = Math.max(
      safeMinEnergy,
      Math.min(safeScaleMax, Math.round(form.maxEnergyMj || safeScaleMax))
    );
    const safeEnergy = Math.max(
      safeMinEnergy,
      Math.min(safeMaxEnergy, Number(form.energyMj) || safeMinEnergy)
    );

    const safeScaleMaxFluence = Math.max(
      1,
      Number((Number(form.scaleMaxFluenceJcm2) || 10).toFixed(1))
    );
    const safeMinFluence = Math.max(
      0.1,
      Math.min(safeScaleMaxFluence, Number((Number(form.minFluenceJcm2) || 0.5).toFixed(1)))
    );
    const safeMaxFluence = Math.max(
      safeMinFluence,
      Math.min(
        safeScaleMaxFluence,
        Number((Number(form.maxFluenceJcm2) || safeScaleMaxFluence).toFixed(1))
      )
    );
    const safeFluence = Math.max(
      safeMinFluence,
      Math.min(safeMaxFluence, Number((Number(form.fluenceJcm2) || safeMinFluence).toFixed(1)))
    );

    const safeScaleMaxIrradiance = Math.max(
      0.2,
      Number((Number(form.scaleMaxIrradianceWcm2) || 1.2).toFixed(2))
    );
    const safeMinIrradiance = Math.max(
      0.01,
      Math.min(
        safeScaleMaxIrradiance,
        Number((Number(form.minIrradianceWcm2) || 0.05).toFixed(2))
      )
    );
    const safeMaxIrradiance = Math.max(
      safeMinIrradiance,
      Math.min(
        safeScaleMaxIrradiance,
        Number((Number(form.maxIrradianceWcm2) || safeScaleMaxIrradiance).toFixed(2))
      )
    );
    const safeIrradiance = Math.max(
      safeMinIrradiance,
      Math.min(
        safeMaxIrradiance,
        Number((Number(form.irradianceWcm2) || safeMinIrradiance).toFixed(2))
      )
    );

    const safeScaleMaxPowerW = Math.max(
      1,
      Number((Number(form.scaleMaxPowerW) || 10).toFixed(2))
    );
    const safeMinPowerW = Math.max(
      0.1,
      Math.min(safeScaleMaxPowerW, Number((Number(form.minPowerW) || 0.25).toFixed(2)))
    );
    const safeMaxPowerW = Math.max(
      safeMinPowerW,
      Math.min(
        safeScaleMaxPowerW,
        Number((Number(form.maxPowerW) || safeScaleMaxPowerW).toFixed(2))
      )
    );
    const safePowerW = Math.max(
      safeMinPowerW,
      Math.min(safeMaxPowerW, Number((Number(form.powerW) || 1.0).toFixed(2)))
    );

    const safeMaxFreq = Math.max(1, Number(form.maxFrequencyHz || 50));
    const safeFreq = Math.max(
      1,
      Math.min(safeMaxFreq, Number(form.frequencyHz) || 1)
    );
    const safeTimer = Math.max(0, Math.round(Number(form.timerSec) || 0));
    const safeAir = Math.max(0, Math.min(safeMaxSpray, Math.round(form.airLevel || 0)));
    const safeWater = Math.max(
      0,
      Math.min(safeMaxSpray, Math.round(form.waterLevel || 0))
    );

    const selectedHp = handpieces.find((hp) => hp.id === form.handpieceId);
    const prevBase = editingProtocol?.settings;
    const isDual =
      form.dualPulse || form.pulseMode === 'SWEEPS' || form.pulseMode === 'R-SWEEPS';

    const baseSettings: LaserSettings = {
      ...(prevBase ?? {}),
      wavelength: form.wavelength,
      pulseMode: form.pulseMode,
      energyMj: safeEnergy,
      minEnergyMj: safeMinEnergy,
      maxEnergyMj: safeMaxEnergy,
      scaleMaxEnergyMj: safeScaleMax,
      fluenceJcm2: safeFluence,
      minFluenceJcm2: safeMinFluence,
      maxFluenceJcm2: safeMaxFluence,
      scaleMaxFluenceJcm2: safeScaleMaxFluence,
      irradianceWcm2: safeIrradiance,
      minIrradianceWcm2: safeMinIrradiance,
      maxIrradianceWcm2: safeMaxIrradiance,
      scaleMaxIrradianceWcm2: safeScaleMaxIrradiance,
      powerW: form.centerDialMetric === 'W' ? safePowerW : 0,
      minPowerW: safeMinPowerW,
      maxPowerW: safeMaxPowerW,
      scaleMaxPowerW: safeScaleMaxPowerW,
      centerDialMetric: form.centerDialMetric,
      dualPulse: isDual || undefined,
      frequencyHz: safeFreq,
      maxFrequencyHz: safeMaxFreq,
      timerSec: safeTimer,
      timerEnabled: form.timerEnabled,
      airLevel: safeAir,
      airEnabled: form.airEnabled,
      waterLevel: safeWater,
      waterEnabled: form.waterEnabled,
      sprayEnabled: form.airEnabled || form.waterEnabled,
      maxSprayLevel: safeMaxSpray,
      aimingBeam: form.aimingBeam,
      handpieceId: form.handpieceId,
      tipDiameterUm:
        selectedHp?.type === 'Fiber-tip'
          ? Math.round(selectedHp.spotDiameterMm * 1000)
          : undefined,
    };

    const nextSettings = clampSettingsToModel(
      syncSettingsPowerAndEnergy(baseSettings, selectedHp),
      activeModelProfile,
      handpieces
    );

    const validIds = new Set(handpieces.map((hp) => hp.id));
    const filteredAllowed = form.allowedHandpieceIds.filter((id) =>
      validIds.has(id)
    );
    const finalAllowed = filteredAllowed.includes(form.handpieceId)
      ? filteredAllowed
      : [form.handpieceId, ...filteredAllowed];

    const doseText =
      nextSettings.centerDialMetric === 'J/cm2'
        ? `${(nextSettings.fluenceJcm2 ?? safeFluence).toFixed(1)} J/cm² @ ${safeFreq} Hz (${formatPowerReadout(nextSettings.powerW)})`
        : nextSettings.centerDialMetric === 'W/cm2'
        ? `${(nextSettings.irradianceWcm2 ?? safeIrradiance).toFixed(2)} W/cm² (${formatPowerReadout(nextSettings.powerW)})`
        : nextSettings.centerDialMetric === 'W'
        ? `${nextSettings.powerW.toFixed(2)} W (${nextSettings.energyMj.toFixed(1)} mJ @ ${safeFreq} Hz)`
        : nextSettings.centerDialMetric === 'mW'
        ? `${Math.round(nextSettings.powerW * 1000)} mW (${safeEnergy} mJ @ ${safeFreq} Hz)`
        : `${safeEnergy} mJ @ ${safeFreq} Hz (${formatPowerReadout(nextSettings.powerW)})`;

    const isNew = isCreating || !editingProtocol;
    const updatedSteps = editingProtocol?.steps?.map((st) =>
      st.stepNumber === 1 ? { ...st, settings: nextSettings } : st
    );
    const protocol: LaserProtocol = {
      ...(editingProtocol ?? {}),
      id: isNew
        ? `proc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : editingProtocol.id,
      name: trimmedName,
      category: form.category,
      indication:
        form.indication.trim() || `${form.category} clinical laser protocol`,
      clinicalNote:
        form.clinicalNote.trim() ||
        `${form.wavelength === 'Er:YAG' ? '2940 nm' : '1064 nm'} · ${
          selectedHp?.shortCode ?? form.handpieceId
        } · ${form.pulseMode} · ${doseText}.`,
      settings: nextSettings,
      ...(updatedSteps ? { steps: updatedSteps } : {}),
      allowedHandpieceIds: finalAllowed,
      isCustom: isNew ? form.category === 'CUSTOM' : editingProtocol.isCustom,
    };

    onSaveProtocol(protocol, isNew);
    setSelectedCategory(form.category);
    closeForm();
  };

  if (isCreating || editingProtocol) {
    return (
      <form onSubmit={handleSaveSubmit} className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {isCreating ? 'Add New Procedure' : 'Edit Procedure'}
            </h2>
            <p className="text-xs text-slate-500">
              Configure category and default LightWalker parameters
            </p>
          </div>
          <button
            type="button"
            onClick={closeForm}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyFromConsole}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>Copy Current Console Parameters</span>
        </button>

        {formError && (
          <div className="px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
            {formError}
          </div>
        )}

        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {/* Category & Name */}
          <div className="space-y-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Treatment Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    category: e.target.value as ProtocolCategory,
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {LIGHTWALKER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="CUSTOM">FAVORITES / CUSTOM</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Procedure Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., Enamel Selective Conditioning"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Wavelength */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Wavelength
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { wl: 'Er:YAG' as Wavelength, label: '2940 nm (Er:YAG)' },
                  { wl: 'Nd:YAG' as Wavelength, label: '1064 nm (Nd:YAG)' },
                ] as const
              ).map((opt) => {
                const isSupported = opt.wl === 'Er:YAG' || supportsNd;
                return (
                  <button
                    key={opt.wl}
                    type="button"
                    disabled={!isSupported}
                    onClick={() => handleWavelengthChange(opt.wl)}
                    title={
                      isSupported
                        ? opt.label
                        : `${opt.label} unavailable on ${activeModelProfile.name}`
                    }
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                      !isSupported
                        ? 'opacity-45 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400'
                        : form.wavelength === opt.wl
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pulse Mode */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Pulse Mode
            </label>
            <select
              value={form.pulseMode}
              onChange={(e) => {
                const nextMode = e.target.value as PulseMode;
                setForm((prev) => ({
                  ...prev,
                  pulseMode: nextMode,
                  dualPulse: nextMode === 'SWEEPS' || nextMode === 'R-SWEEPS',
                }));
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {availableModes.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>

          {/* Allowed Handpieces + Default Selection */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-[11px] font-semibold text-slate-800">
                  Possible Handpieces & Default ({form.allowedHandpieceIds.length})
                </span>
                <span className="block text-[10px] text-slate-500">
                  Check handpieces usable with this procedure and pick the default
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const matching = handpieces
                    .filter((hp) => hp.wavelength === form.wavelength)
                    .map((hp) => hp.id);
                  if (matching.length === 0) return;
                  const nextDefault = matching.includes(form.handpieceId)
                    ? form.handpieceId
                    : matching[0];
                  const nextHpSpec = handpieces.find((hp) => hp.id === nextDefault);
                  setForm((prev) => ({
                    ...prev,
                    allowedHandpieceIds: matching,
                    handpieceId: nextDefault,
                    centerDialMetric: resolveHandpieceMetric(
                      nextHpSpec,
                      prev.centerDialMetric === 'mW' ? 'mW' : undefined
                    ),
                  }));
                }}
                className="px-2 py-1 text-[10px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded shrink-0"
              >
                All {form.wavelength === 'Er:YAG' ? '2940' : '1064'}
              </button>
            </div>

            <div className="max-h-[168px] overflow-y-auto space-y-1 pr-0.5">
              {handpieces.map((hp) => {
                const isAllowed = form.allowedHandpieceIds.includes(hp.id);
                const isDefault = form.handpieceId === hp.id;
                return (
                  <div
                    key={hp.id}
                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded border text-xs transition-colors ${
                      isDefault
                        ? 'bg-sky-50 border-sky-300'
                        : isAllowed
                        ? 'bg-white border-slate-200'
                        : 'bg-slate-100/70 border-slate-200/80 opacity-75'
                    }`}
                  >
                    <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isAllowed}
                        onChange={() => handleToggleAllowedHandpiece(hp.id)}
                        className="rounded border-slate-300 text-slate-900 shrink-0"
                      />
                      <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-1 py-0.5 rounded shrink-0">
                        {hp.shortCode}
                      </span>
                      <span className="text-[11px] font-medium text-slate-800 truncate">
                        {hp.name}
                      </span>
                      <span
                        className={`text-[9px] font-semibold px-1 py-0.5 rounded shrink-0 ${
                          hp.wavelength === 'Er:YAG'
                            ? 'text-emerald-800 bg-emerald-100'
                            : 'text-rose-800 bg-rose-100'
                        }`}
                      >
                        {hp.wavelength === 'Er:YAG' ? '2940' : '1064'}
                      </span>
                    </label>

                    <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 cursor-pointer shrink-0 pl-1 border-l border-slate-200">
                      <input
                        type="radio"
                        name="defaultHandpiece"
                        checked={isDefault}
                        onChange={() => handleSelectDefaultHandpiece(hp)}
                        className="border-slate-300 text-sky-700"
                      />
                      <span className={isDefault ? 'text-sky-700' : ''}>Default</span>
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Energy & Dial Limits */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold text-slate-800">
                  {form.centerDialMetric === 'W'
                    ? 'Average Power (W) & Pulse Energy'
                    : form.centerDialMetric === 'J/cm2'
                    ? 'Fluence (J/cm²) & Output Power'
                    : form.centerDialMetric === 'W/cm2'
                    ? 'Power Density (W/cm²) & Output Power'
                    : 'Energy & Output Power'}
                </span>
                {(form.centerDialMetric === 'J/cm2' ||
                  form.centerDialMetric === 'W/cm2') && (
                  <span className="block text-[10px] text-slate-500">
                    {selectedHpSpec?.shortCode ?? form.handpieceId} ·{' '}
                    {selectedSpotMm} mm spot ({selectedAreaCm2.toFixed(2)} cm²)
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-rose-700 shrink-0">
                {form.centerDialMetric === 'W'
                  ? `${calculatedPulseEnergyMj} mJ`
                  : formatPowerReadout(calculatedPowerW)}
              </span>
            </div>

            {form.centerDialMetric === 'W' ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Default Avg Power (W)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={form.scaleMaxPowerW}
                    step={0.25}
                    value={form.powerW}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        powerW: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Treatment Max (W)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={20}
                    step={0.5}
                    value={form.maxPowerW}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        maxPowerW: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Min Power (W)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={10}
                    step={0.05}
                    value={form.minPowerW}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        minPowerW: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Dial Scale Max (W)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    step={1}
                    value={form.scaleMaxPowerW}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        scaleMaxPowerW: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>
            ) : form.centerDialMetric === 'J/cm2' ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Default Fluence (J/cm²)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={form.scaleMaxFluenceJcm2}
                    step={0.1}
                    value={form.fluenceJcm2}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        fluenceJcm2: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Treatment Max (J/cm²)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={250}
                    step={0.5}
                    value={form.maxFluenceJcm2}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        maxFluenceJcm2: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Min Fluence (J/cm²)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={50}
                    step={0.1}
                    value={form.minFluenceJcm2}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        minFluenceJcm2: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Dial Scale Max (J/cm²)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={250}
                    step={0.5}
                    value={form.scaleMaxFluenceJcm2}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        scaleMaxFluenceJcm2: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>
            ) : form.centerDialMetric === 'W/cm2' ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Power Density (W/cm²)
                  </label>
                  <input
                    type="number"
                    min={0.01}
                    max={form.scaleMaxIrradianceWcm2}
                    step={0.05}
                    value={form.irradianceWcm2}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        irradianceWcm2: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Treatment Max (W/cm²)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={10}
                    step={0.1}
                    value={form.maxIrradianceWcm2}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        maxIrradianceWcm2: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Min (W/cm²)
                  </label>
                  <input
                    type="number"
                    min={0.01}
                    max={5}
                    step={0.01}
                    value={form.minIrradianceWcm2}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        minIrradianceWcm2: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Dial Scale Max (W/cm²)
                  </label>
                  <input
                    type="number"
                    min={0.2}
                    max={10}
                    step={0.1}
                    value={form.scaleMaxIrradianceWcm2}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        scaleMaxIrradianceWcm2: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Default Energy (mJ)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={form.scaleMaxEnergyMj}
                    step={1}
                    value={form.energyMj}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        energyMj: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Treatment Max (mJ)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={2000}
                    step={5}
                    value={form.maxEnergyMj}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        maxEnergyMj: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Min Energy (mJ)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    step={1}
                    value={form.minEnergyMj}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        minEnergyMj: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Dial Scale Max (mJ)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={2000}
                    step={50}
                    value={form.scaleMaxEnergyMj}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        scaleMaxEnergyMj: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Frequency & Timer */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
            <span className="block text-[11px] font-semibold text-slate-800">
              Frequency & Timer
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                  Frequency (Hz)
                </label>
                <input
                  type="number"
                  min={1}
                  max={form.maxFrequencyHz}
                  step={0.5}
                  value={form.frequencyHz}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      frequencyHz: Number(e.target.value),
                    }))
                  }
                  className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                  Max Hz
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  value={form.maxFrequencyHz}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      maxFrequencyHz: Number(e.target.value),
                    }))
                  }
                  className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                  Timer (s)
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  step={1}
                  value={form.timerSec}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      timerSec: Number(e.target.value),
                    }))
                  }
                  className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.timerEnabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    timerEnabled: e.target.checked,
                  }))
                }
                className="rounded border-slate-300 text-slate-900"
              />
              <span>Timer enabled by default</span>
            </label>
          </div>

          {/* Air & Water Spray */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
            <span className="block text-[11px] font-semibold text-slate-800">
              Air & Water Spray Settings
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Air Level (0–{form.maxSprayLevel})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={form.maxSprayLevel}
                    value={form.airLevel}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        airLevel: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.airEnabled}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        airEnabled: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-slate-900"
                  />
                  <span>Air enabled</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Water Level (0–{form.maxSprayLevel})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={form.maxSprayLevel}
                    value={form.waterLevel}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        waterLevel: Number(e.target.value),
                      }))
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.waterEnabled}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        waterEnabled: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-slate-900"
                  />
                  <span>Water enabled</span>
                </label>
              </div>
            </div>
          </div>

          {/* Indication & Clinical Note */}
          <div className="space-y-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Clinical Indication
              </label>
              <input
                type="text"
                value={form.indication}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, indication: e.target.value }))
                }
                placeholder="Brief clinical indication"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Teaching Note
              </label>
              <textarea
                rows={2}
                value={form.clinicalNote}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, clinicalNote: e.target.value }))
                }
                placeholder="Notes shown on exported teaching slides"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={closeForm}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isCreating ? 'Add Procedure' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    );
  }

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    setImportSuccess(null);
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.txt') || isFotonaClassicTxt(text)) {
        const txtRes = parseFotonaClassicTxt(text, activeModelProfile, handpieces);
        if (txtRes.protocols.length === 0) {
          setImportError(`No compatible ${activeModelProfile.name} procedures found in "${file.name}".`);
          setImportPreview(null);
          return;
        }
        setImportPreview({
          fileName: file.name,
          result: {
            protocols: txtRes.protocols,
            detectedFormat: 'fotona-csv',
            rawRowCount: txtRes.rawRowCount,
            skippedCount: txtRes.skippedCount,
            warnings: [...txtRes.warnings, ...txtRes.reasons.slice(0, 5)],
          },
        });
        return;
      }
      const result = parseImportedPresetsFile(
        file.name,
        text,
        activeModelProfile,
        handpieces
      );
      if (result.protocols.length === 0) {
        setImportError(
          `No compatible ${activeModelProfile.name} procedures were found in "${file.name}".`
        );
        setImportPreview(null);
        return;
      }
      setImportPreview({ fileName: file.name, result });
    } catch (err) {
      setImportPreview(null);
      setImportError(
        err instanceof Error ? err.message : 'Unable to parse selected file.'
      );
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 truncate">
            {activeModelProfile.name} Procedures
          </h2>
          <p className="text-xs text-slate-500">
            {protocols.length} presets ·{' '}
            {supportsNd
              ? '2940 + 1064 nm'
              : `2940 nm · max ${activeModelProfile.maxPowerErW} W`}
          </p>
        </div>
        {confirmReset ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                onResetCatalog();
                setConfirmReset(false);
                setImportSuccess(
                  `Restored default ${activeModelProfile.name} catalog.`
                );
              }}
              className="px-2 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            title={`Restore built-in ${activeModelProfile.name} procedures`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Per-Model JSON & CSV Import / Export Bar */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-800">
            System JSON & Spreadsheet Presets
          </span>
          <span className="text-[10px] font-mono-tabular text-slate-500">
            {activeModelProfile.name}
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.json,.csv,text/plain,application/json,text/csv"
          onChange={handleFileSelected}
          className="hidden"
        />

        {activeModelProfile.guiPlatform === 'windows-classic' && (
          <button
            type="button"
            onClick={() => setShowClassicImporter(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Load LightWalker .txt Config / Classic CSV Mapper</span>
          </button>
        )}

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-white bg-[#2B5B84] hover:bg-[#1E4466] rounded transition-colors whitespace-nowrap"
          >
            <Upload className="w-3 h-3" />
            <span>Import File</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerTextDownload(
                exportProtocolsToJson(activeModelProfile, protocols),
                `${activeModelProfile.id}-presets.json`,
                'application/json'
              )
            }
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded transition-colors whitespace-nowrap"
          >
            <Download className="w-3 h-3" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerTextDownload(
                exportProtocolsToCsv(activeModelProfile, protocols),
                `${activeModelProfile.id}-presets.csv`,
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3 h-3" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 pt-0.5">
          <span>Supports Fotona JSON & CSV exports</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  generateBlankTemplateCsv(activeModelProfile),
                  `${activeModelProfile.id}-template.csv`,
                  'text/csv;charset=utf-8'
                )
              }
              className="text-sky-700 hover:underline font-medium"
            >
              CSV Template
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  generateBlankTemplateJson(activeModelProfile),
                  `${activeModelProfile.id}-template.json`,
                  'application/json'
                )
              }
              className="text-sky-700 hover:underline font-medium"
            >
              JSON Template
            </button>
          </div>
        </div>

        {importError && (
          <div className="px-2.5 py-2 text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded">
            {importError}
          </div>
        )}

        {importSuccess && !importPreview && (
          <div className="px-2.5 py-2 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded">
            {importSuccess}
          </div>
        )}

        {importPreview && (
          <div className="p-2.5 bg-white border border-sky-300 rounded-md space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-900 truncate">
                  {importPreview.fileName}
                </div>
                <div className="text-[10px] text-slate-600 font-mono-tabular">
                  {FORMAT_LABELS[importPreview.result.detectedFormat]} ·{' '}
                  {importPreview.result.protocols.length} procedures ready
                  {importPreview.result.skippedCount > 0
                    ? ` · ${importPreview.result.skippedCount} skipped`
                    : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                aria-label="Cancel import preview"
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {importPreview.result.warnings.length > 0 && (
              <ul className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5 space-y-0.5">
                {importPreview.result.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  const count = importPreview.result.protocols.length;
                  onImportProtocols(
                    importPreview.result.protocols,
                    'replace',
                    importPreview.fileName
                  );
                  setImportSuccess(
                    `Loaded ${count} presets into ${activeModelProfile.name} (replaced catalog).`
                  );
                  setImportPreview(null);
                }}
                className="px-2 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors"
              >
                Replace Catalog
              </button>
              <button
                type="button"
                onClick={() => {
                  const count = importPreview.result.protocols.length;
                  onImportProtocols(
                    importPreview.result.protocols,
                    'merge',
                    importPreview.fileName
                  );
                  setImportSuccess(
                    `Merged ${count} presets into ${activeModelProfile.name}.`
                  );
                  setImportPreview(null);
                }}
                className="px-2 py-1.5 text-[11px] font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors"
              >
                Merge & Update
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Category Filter + Add Button */}
      <div className="flex items-center gap-2">
        <select
          aria-label="Filter procedures by treatment category"
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value as ProtocolCategory);
            setConfirmDeleteId(null);
          }}
          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          {categoryOptions.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'CUSTOM' ? 'FAVORITES' : cat} ({categoryCounts[cat] ?? 0})
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Procedure</span>
        </button>
      </div>

      {/* Procedure List */}
      <div className="space-y-2 max-h-[440px] overflow-y-auto pr-0.5">
        {categoryProcedures.length === 0 ? (
          <div className="py-8 px-4 text-center border border-dashed border-slate-300 rounded-lg bg-slate-50">
            <p className="text-xs text-slate-500 mb-2">
              No procedures in {selectedCategory}.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Procedure</span>
            </button>
          </div>
        ) : (
          categoryProcedures.map((proc) => {
            const isActive = activeProtocol.id === proc.id;
            const s = proc.settings;
            const wlLabel = s.wavelength === 'Er:YAG' ? '2940' : '1064';
            const airOn = s.airEnabled ?? s.sprayEnabled !== false;
            const waterOn = s.waterEnabled ?? s.sprayEnabled !== false;
            const hp = handpieces.find((h) => h.id === s.handpieceId);

            return (
              <div
                key={proc.id}
                className={`rounded-lg border p-2.5 transition-colors ${
                  isActive
                    ? 'border-sky-300 bg-sky-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectProtocol(proc)}
                    className="flex-1 text-left min-w-0 group"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-900 group-hover:text-sky-700 truncate">
                        {proc.name}
                      </span>
                      {proc.steps && proc.steps.length > 1 && (
                        <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                          {proc.steps.length} steps
                        </span>
                      )}
                      {isActive && (
                        <span className="text-[10px] font-semibold text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded shrink-0">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {wlLabel} nm · {hp?.shortCode ?? s.handpieceId}
                      {proc.allowedHandpieceIds &&
                      proc.allowedHandpieceIds.length > 1
                        ? ` (+${proc.allowedHandpieceIds.length - 1})`
                        : ''}{' '}
                      · {s.pulseMode} ·{' '}
                      {s.centerDialMetric === 'J/cm2'
                        ? `${(s.fluenceJcm2 ?? 0).toFixed(1)} J/cm² (${formatPowerReadout(s.powerW)})`
                        : s.centerDialMetric === 'W/cm2'
                        ? `${(s.irradianceWcm2 ?? 0).toFixed(2)} W/cm² (${formatPowerReadout(s.powerW)})`
                        : s.centerDialMetric === 'W'
                        ? `${s.powerW.toFixed(2)} W (${s.energyMj.toFixed(1)} mJ)`
                        : s.centerDialMetric === 'mW'
                        ? `${Math.round(s.powerW * 1000)} mW`
                        : `${s.energyMj} mJ (${formatPowerReadout(s.powerW)})`}{' '}
                      · {s.frequencyHz} Hz ·{' '}
                      {s.timerEnabled === false ? 'Timer Off' : `${s.timerSec}s`}{' '}
                      · A{airOn ? s.airLevel : 'Off'}/W
                      {waterOn ? s.waterLevel : 'Off'}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {confirmDeleteId === proc.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProtocol(proc.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 text-[10px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-1 text-[10px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectProtocol(proc)}
                          title="Load procedure onto simulator"
                          className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(proc)}
                          title="Edit procedure parameters"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(proc.id)}
                          title="Delete procedure"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ClassicColumnMappingModal
        isOpen={showClassicImporter}
        profile={activeModelProfile}
        handpieces={handpieces}
        onClose={() => setShowClassicImporter(false)}
        onApplyImport={(imported, mode, sourceLabel) => {
          onImportProtocols(imported, mode, sourceLabel);
          setImportSuccess(
            `${mode === 'replace' ? 'Loaded' : 'Merged'} ${imported.length} presets from ${sourceLabel}.`
          );
        }}
      />
    </div>
  );
};
