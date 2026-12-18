import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Download,
  Frame,
  Grid2x2,
  Grid3x3,
  Layers,
  Upload,
} from 'lucide-react';
import {
  DriveImageFile,
  HandpieceSpec,
  LaserModelProfile,
  LaserProtocol,
  LaserSettings,
} from '../types/laser';
import { CategoryGridScreen } from './CategoryGridScreen';
import {
  ClassicImportValidationReport,
  UPLOADED_CLASSIC_TXT_PRESETS,
  parseFotonaClassicTxt,
} from './classicImporter';
import { ClassicColumnMappingModal } from './ClassicColumnMappingModal';
import { ClassicRasterImage } from './ClassicRasterImage';
import { HelpLegendScreen } from './HelpLegendScreen';
import { MoreMenuScreen } from './MoreMenuScreen';
import { ProcedureListScreen } from './ProcedureListScreen';
import { SplashScreen } from './SplashScreen';
import { TreatmentScreen } from './TreatmentScreen';
import { TouchscreenCursorOverlay } from '../components/TouchscreenCursorOverlay';
import { ClassicScreenId, useClassicConsole } from './useClassicConsole';

export interface ClassicLiveSnapshot {
  screen: ClassicScreenId;
  procedureName: string;
  categoryLabel: string;
  clinicalNote: string;
  settings: LaserSettings;
}

interface ClassicConsoleProps {
  profile: LaserModelProfile;
  protocols: LaserProtocol[];
  handpieces: HandpieceSpec[];
  pinnedDriveFile?: DriveImageFile | null;
  externalLoadRequest?: { nonce: number; protocol: LaserProtocol } | null;
  onImportProtocols: (
    protocols: LaserProtocol[],
    mode: 'replace' | 'merge',
    sourceLabel?: string
  ) => void;
  onRequestSystemPicker: () => void;
  onSnapshotChange?: (snapshot: ClassicLiveSnapshot) => void;
}

export const ClassicConsole: React.FC<ClassicConsoleProps> = ({
  profile,
  protocols,
  handpieces,
  pinnedDriveFile,
  externalLoadRequest,
  onImportProtocols,
  onRequestSystemPicker,
  onSnapshotChange,
}) => {
  const ctrl = useClassicConsole(profile, protocols, handpieces);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [quickLoadingTxt, setQuickLoadingTxt] = useState(false);
  const lastHandledLoadNonceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!externalLoadRequest) return;
    if (lastHandledLoadNonceRef.current === externalLoadRequest.nonce) return;
    lastHandledLoadNonceRef.current = externalLoadRequest.nonce;
    ctrl.loadProcedure(externalLoadRequest.protocol);
    ctrl.showToast(`Loaded "${externalLoadRequest.protocol.name}"`);
  }, [externalLoadRequest, ctrl]);

  // Responsive 800x600 scaling via ResizeObserver
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(Math.min(1.06, w / 800));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!onSnapshotChange) return;
    const t = ctrl.treatment;
    const matchedHp = handpieces.find(
      (h) =>
        h.shortCode.toUpperCase() === t.handpieceCode.toUpperCase() ||
        h.id.toUpperCase() === t.handpieceCode.toUpperCase()
    );
    const matchedProto = protocols.find(
      (p) => p.name.toUpperCase() === t.procedureName.toUpperCase()
    );
    const screenTitlePrefix =
      ctrl.screen === 'treatment'
        ? t.procedureName
        : ctrl.screen === 'splash'
        ? 'LightWalker NE Boot Screen'
        : ctrl.screen === 'categories'
        ? 'Clinical Categories Menu'
        : ctrl.screen === 'subcategories'
        ? `${ctrl.selectedCategory} Subcategories`
        : ctrl.screen === 'procedures'
        ? `${ctrl.selectedCategory}${ctrl.selectedSubCategory ? ` · ${ctrl.selectedSubCategory}` : ''} Procedures`
        : ctrl.screen === 'more'
        ? 'System Setup & More Menu'
        : 'Icon Legend & Help';
    onSnapshotChange({
      screen: ctrl.screen,
      procedureName: screenTitlePrefix,
      categoryLabel: t.categoryLabel || ctrl.selectedCategory || 'EXPERT',
      clinicalNote:
        matchedProto?.clinicalNote ||
        `LightWalker NE (Windows Classic GUI) · ${t.wavelength} · ${t.handpieceCode} · ${t.pulseMode} · ${t.energyMj} mJ · ${t.frequencyHz} Hz`,
      settings: {
        wavelength: t.wavelength,
        pulseMode: t.pulseMode,
        energyMj: t.energyMj,
        powerW: t.powerW,
        fluenceJcm2: t.fluenceJcm2,
        centerDialMetric: t.metric,
        frequencyHz: t.frequencyHz,
        timerSec: t.timerSec,
        timerEnabled: t.timerEnabled,
        waterLevel: t.waterLevel,
        airLevel: t.airLevel,
        waterEnabled: t.waterEnabled,
        airEnabled: t.airEnabled,
        sprayEnabled: t.waterEnabled || t.airEnabled,
        aimingBeam: ctrl.consoleSettings.pilotBrightness,
        handpieceId: matchedHp?.id ?? t.handpieceCode,
        dualPulse: t.pulseMode === 'SWEEPS' || t.pulseMode === 'R-SWEEPS',
        classicMaxPulseTag: t.isMaxTag,
        classicEffectIndex: t.tegiIndex,
      },
    });
  }, [
    ctrl.screen,
    ctrl.treatment,
    ctrl.selectedCategory,
    ctrl.selectedSubCategory,
    ctrl.consoleSettings.pilotBrightness,
    handpieces,
    protocols,
    onSnapshotChange,
  ]);

  const handleQuickLoadDefaultTxt = async () => {
    const first = UPLOADED_CLASSIC_TXT_PRESETS[0];
    if (!first) return;
    setQuickLoadingTxt(true);
    try {
      const resp = await fetch(first.url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      const parsed = parseFotonaClassicTxt(text, profile, handpieces);
      onImportProtocols(parsed.protocols, 'replace', first.fileName);
      ctrl.showToast(
        `Loaded ${parsed.importedCount} procedures from ${first.fileName}`
      );
      if (ctrl.screen === 'splash') {
        ctrl.setScreen('categories');
      }
    } catch {
      setImportModalOpen(true);
    } finally {
      setQuickLoadingTxt(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(protocols, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lightwalker-ne-procedures.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleApplyImport = (
    imported: LaserProtocol[],
    mode: 'replace' | 'merge',
    sourceLabel: string,
    report: ClassicImportValidationReport
  ) => {
    onImportProtocols(imported, mode, sourceLabel);
    ctrl.showToast(
      `${mode === 'replace' ? 'Loaded' : 'Merged'} ${report.importedCount} procedures (${sourceLabel})`
    );
  };

  const renderScreen = () => {
    switch (ctrl.screen) {
      case 'splash':
        return <SplashScreen ctrl={ctrl} />;
      case 'categories':
        return <CategoryGridScreen ctrl={ctrl} mode="top" />;
      case 'subcategories':
        return <CategoryGridScreen ctrl={ctrl} mode="sub" />;
      case 'procedures':
        return (
          <ProcedureListScreen
            ctrl={ctrl}
            onOpenImportModal={() => setImportModalOpen(true)}
          />
        );
      case 'treatment':
        return <TreatmentScreen ctrl={ctrl} />;
      case 'more':
        return (
          <MoreMenuScreen
            ctrl={ctrl}
            onOpenImportModal={() => setImportModalOpen(true)}
            pinnedDriveFile={pinnedDriveFile}
          />
        );
      case 'help':
        return <HelpLegendScreen ctrl={ctrl} />;
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* External Classic Utility Chrome (Lucide icons allowed outside emulated LCD) */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-900">
            LightWalker NE Classic 4:3
          </span>
          <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
            {protocols.length} procedures
          </span>
          {protocols.length === 0 && (
            <button
              type="button"
              disabled={quickLoadingTxt}
              onClick={handleQuickLoadDefaultTxt}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#2a63c8] text-white hover:bg-[#1f4fa8] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {quickLoadingTxt ? 'Loading lwfullR.txt...' : 'Quick Load lwfullR.txt'}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import .txt / CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={protocols.length === 0}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => {
              ctrl.setCategoryPage(0);
              ctrl.setConsoleSettings((p) => ({
                ...p,
                categoryLayout: p.categoryLayout === 'full9' ? 'classic4' : 'full9',
              }));
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer"
          >
            {ctrl.consoleSettings.categoryLayout === 'full9' ? (
              <Grid3x3 className="w-3.5 h-3.5" />
            ) : (
              <Grid2x2 className="w-3.5 h-3.5" />
            )}
            <span>
              {ctrl.consoleSettings.categoryLayout === 'full9' ? '3×3 Grid' : '2×2 Grid'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              ctrl.setConsoleSettings((p) => ({
                ...p,
                showBezel: !p.showBezel,
              }))
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer"
          >
            <Frame className="w-3.5 h-3.5" />
            <span>Bezel</span>
          </button>

          <button
            type="button"
            onClick={onRequestSystemPicker}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Switch System</span>
          </button>
        </div>
      </div>

      {/* Optional Photographic Bezel + Responsive 800x600 4:3 Touchscreen */}
      <div
        data-console-capture-target="true"
        className={
          ctrl.consoleSettings.showBezel
            ? 'rounded-[22px] p-4 sm:p-6 bg-gradient-to-b from-[#2b303a] via-[#1c2028] to-[#12151b] border-2 border-slate-700 shadow-[0_22px_45px_rgba(15,23,42,0.45)]'
            : 'rounded-xl p-1 bg-slate-900 shadow-lg'
        }
      >
        {ctrl.consoleSettings.showBezel && (
          <div className="flex items-center justify-between px-3 pb-3">
            <ClassicRasterImage
              assetKey="fotona_bezel_logo"
              overrides={ctrl.assetOverrides}
              alt="Fotona"
              className="h-6 w-auto object-contain opacity-90"
              fallback={
                <span className="text-sm font-serif font-bold text-white tracking-wide">
                  Fotona
                </span>
              }
            />
            <div className="flex items-center gap-3 text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
              <span>{ctrl.consoleSettings.modelBarText}</span>
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  ctrl.isFiring
                    ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                    : ctrl.isReady
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : 'bg-amber-400/80'
                }`}
              />
            </div>
          </div>
        )}

        {/* Responsive 4:3 LCD Viewport */}
        <div
          ref={stageRef}
          className="teaching-cursor-surface box-content relative w-full flex justify-center overflow-hidden rounded-[8px] border-2 border-slate-950 bg-slate-900"
          style={{ height: `${Math.round(600 * scale)}px` }}
        >
          <div
            style={{
              width: '800px',
              height: '600px',
              transform: `scale(${scale})`,
              transformOrigin: 'top center',
            }}
            className="relative shrink-0 overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={ctrl.screen}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="w-full h-full"
              >
                {renderScreen()}
              </motion.div>
            </AnimatePresence>

            {/* In-screen toast feedback */}
            {ctrl.toastMessage && (
              <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-lg bg-slate-950/90 text-white text-xs font-bold shadow-lg border border-slate-600 pointer-events-none">
                {ctrl.toastMessage}
              </div>
            )}
          </div>
          <TouchscreenCursorOverlay />
        </div>
      </div>

      {/* Interactive Classic Importer / Column Mapping Modal */}
      <ClassicColumnMappingModal
        isOpen={importModalOpen}
        profile={profile}
        handpieces={handpieces}
        onClose={() => setImportModalOpen(false)}
        onApplyImport={handleApplyImport}
        onUpdateRangeRules={ctrl.updateRangeRules}
      />
    </div>
  );
};
