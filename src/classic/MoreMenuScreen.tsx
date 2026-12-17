import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DriveImageFile } from '../types/laser';
import {
  CLASSIC_ASSET_DEFAULT_PATHS,
  CLASSIC_CATEGORY_ART_ITEMS,
  ClassicAssetKey,
  resolveClassicAssetUrl,
} from './assets';
import { DEFAULT_CLASSIC_RANGE_RULES, parseClassicRangeFile } from './classicRanges';
import {
  ClassicConsoleController,
  ClassicInitialWindow,
  ClassicLanguage,
} from './useClassicConsole';

interface MoreMenuScreenProps {
  ctrl: ClassicConsoleController;
  onOpenImportModal: () => void;
  pinnedDriveFile?: DriveImageFile | null;
}

type ActiveMoreModal =
  | null
  | 'pilot'
  | 'language'
  | 'melody'
  | 'spray'
  | 'handpiece'
  | 'counter'
  | 'calibration'
  | 'default'
  | 'history'
  | 'welcome'
  | 'initialWindow'
  | 'sprayRefill'
  | 'info'
  | 'rangesAndAssets';

export const MoreMenuScreen: React.FC<MoreMenuScreenProps> = ({
  ctrl,
  onOpenImportModal,
  pinnedDriveFile,
}) => {
  const {
    consoleSettings,
    setConsoleSettings,
    assetOverrides,
    updateAssetOverrides,
    rangeRules,
    updateRangeRules,
    treatment,
    counters,
    setCounters,
    history,
    handpieces,
    updateTreatmentWithClamp,
    resetDefaults,
    setScreen,
    playTone,
    showToast,
  } = ctrl;

  const [modal, setModal] = useState<ActiveMoreModal>(null);
  const [sprayTestActive, setSprayTestActive] = useState(false);
  const [calStep, setCalStep] = useState(1);
  const [refillPct, setRefillPct] = useState(0);
  const [assetKeyTarget, setAssetKeyTarget] = useState<ClassicAssetKey>('cat_hard_tissue');
  const [assetUrlInput, setAssetUrlInput] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);

  useEffect(() => {
    if (modal !== 'sprayRefill') {
      setRefillPct(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRefillPct((prev) => (prev >= 100 ? 100 : prev + 5));
    }, 120);
    return () => window.clearInterval(timer);
  }, [modal]);

  const menuButtonStyle: React.CSSProperties = {
    background: 'linear-gradient(180deg, #f3f5f8 0%, #ccd4e0 100%)',
    border: '1.5px solid #475569',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 4px rgba(15,23,42,0.18)',
  };

  const compatibleHandpieces = handpieces.filter(
    (h) => h.wavelength === treatment.wavelength
  );

  const handleRangeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRangeError(null);
    try {
      const text = await file.text();
      const parsed = parseClassicRangeFile(file.name, text);
      updateRangeRules(parsed);
      showToast(`Loaded ${parsed.length} parameter range rules`);
    } catch (err) {
      setRangeError(err instanceof Error ? err.message : 'Invalid range file');
    }
  };

  const handleUploadAssetFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateAssetOverrides({
          ...assetOverrides,
          [assetKeyTarget]: reader.result,
        });
        showToast(`Updated asset override for ${assetKeyTarget}`);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="relative w-full h-full flex flex-col select-none overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #c9d3e3 0%, #b2bfd4 52%, #9aa7bd 100%)',
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* Blue Glossy Header */}
      <div
        className="h-[54px] px-5 flex items-center justify-between border-b border-slate-800/40 shrink-0"
        style={{
          background: 'linear-gradient(180deg, #3a6fd0 0%, #2753b4 52%, #1f46a0 100%)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
        }}
      >
        <h1 className="text-[22px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
          More Menu
        </h1>
        <span className="text-xs font-bold text-white/85">
          {consoleSettings.modelBarText} · {consoleSettings.language}
        </span>
      </div>

      {/* 3-Column Button Grid matching classic LightWalker NE */}
      <div className="flex-1 p-5 grid grid-cols-3 gap-4 overflow-hidden">
        {/* Column 1 */}
        <div className="flex flex-col gap-2.5">
          {[
            { id: 'pilot' as const, label: 'Pilot' },
            { id: 'language' as const, label: 'Language' },
            { id: 'melody' as const, label: 'Melody' },
            { id: 'spray' as const, label: 'Spray' },
            { id: 'handpiece' as const, label: 'HP/Fiber Tip' },
            { id: 'counter' as const, label: 'Counter' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setModal(btn.id)}
              style={menuButtonStyle}
              className="flex-1 rounded-[6px] text-[16px] font-bold text-slate-900 active:scale-[0.98] transition-transform cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Column 2 */}
        <div className="flex flex-col gap-2.5">
          {[
            { id: 'calibration' as const, label: 'Calibration' },
            { id: 'default' as const, label: 'Default' },
            { id: 'history' as const, label: 'History' },
            { id: 'welcome' as const, label: 'Welcome' },
            { id: 'initialWindow' as const, label: 'Initial Window' },
            { id: 'sprayRefill' as const, label: 'Spray Refill' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setModal(btn.id)}
              style={menuButtonStyle}
              className="flex-1 rounded-[6px] text-[16px] font-bold text-slate-900 active:scale-[0.98] transition-transform cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Column 3 */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setModal('info')}
            style={menuButtonStyle}
            className="h-[66px] rounded-[6px] text-[16px] font-bold text-slate-900 active:scale-[0.98] transition-transform cursor-pointer"
          >
            Info
          </button>

          <button
            type="button"
            onClick={onOpenImportModal}
            style={menuButtonStyle}
            className="h-[66px] rounded-[6px] text-[15px] font-bold text-[#2a63c8] active:scale-[0.98] transition-transform cursor-pointer"
          >
            Import .txt / CSV
          </button>

          <button
            type="button"
            onClick={() => setModal('rangesAndAssets')}
            style={menuButtonStyle}
            className="h-[66px] rounded-[6px] text-[15px] font-bold text-[#2a63c8] active:scale-[0.98] transition-transform cursor-pointer"
          >
            Ranges &amp; Icons
          </button>
        </div>
      </div>

      {/* 3-Zone Footer */}
      <div
        className="h-[58px] grid grid-cols-3 border-t border-slate-500/80 shrink-0"
        style={{
          background: 'linear-gradient(180deg, #dde4ef 0%, #b9c4d6 100%)',
        }}
      >
        <div className="border-r-2 border-dotted border-slate-500/75" />
        <div className="border-r-2 border-dotted border-slate-500/75 flex items-center justify-center px-3">
          <button
            type="button"
            onClick={() => setScreen('treatment')}
            className="w-full h-[42px] rounded-[5px] border border-slate-600/80 text-[16px] font-bold text-slate-900 active:translate-y-px cursor-pointer"
            style={{
              background: 'linear-gradient(180deg, #f8fafc 0%, #cbd5e1 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
          >
            Back
          </button>
        </div>
        <div />
      </div>

      {/* In-Console Modal Overlay */}
      {modal && (
        <div className="absolute inset-0 z-20 bg-slate-950/60 flex items-center justify-center p-6">
          <div className="w-full max-w-[520px] max-h-[480px] rounded-[10px] border-2 border-slate-700 bg-[#e8eef7] shadow-2xl flex flex-col overflow-hidden">
            <div
              className="px-4 py-2.5 flex items-center justify-between text-white font-bold text-[16px]"
              style={{
                background:
                  'linear-gradient(180deg, #3a6fd0 0%, #2753b4 52%, #1f46a0 100%)',
              }}
            >
              <span className="capitalize">
                {modal === 'initialWindow'
                  ? 'Initial Window'
                  : modal === 'sprayRefill'
                  ? 'Spray Refill'
                  : modal === 'rangesAndAssets'
                  ? 'Parameter Ranges & Asset Overrides'
                  : modal}
              </span>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close settings modal"
                className="p-1 rounded hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-slate-900 text-sm">
              {modal === 'pilot' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between font-bold">
                    <span>Aiming Pilot Beam Brightness</span>
                    <span className="text-[#2a63c8]">
                      Level {consoleSettings.pilotBrightness} / 7
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={7}
                    value={consoleSettings.pilotBrightness}
                    onChange={(e) =>
                      setConsoleSettings((p) => ({
                        ...p,
                        pilotBrightness: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-red-600"
                  />
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span
                      className="w-4 h-4 rounded-full bg-red-600 inline-block"
                      style={{
                        opacity: 0.3 + consoleSettings.pilotBrightness * 0.1,
                      }}
                    />
                    <span>Red pilot aiming dot preview</span>
                  </div>
                </div>
              )}

              {modal === 'language' && (
                <div className="grid grid-cols-2 gap-2">
                  {(['EN', 'PT', 'FR', 'ES'] as ClassicLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setConsoleSettings((p) => ({ ...p, language: lang }));
                        showToast(`Language set to ${lang}`);
                      }}
                      className={`py-2.5 rounded border font-bold cursor-pointer ${
                        consoleSettings.language === lang
                          ? 'bg-[#111111] text-[#f2c200] border-slate-900'
                          : 'bg-white text-slate-900 border-slate-400'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              )}

              {modal === 'melody' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between font-bold">
                    <span>Acoustic Volume</span>
                    <span>{consoleSettings.melodyVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={consoleSettings.melodyVolume}
                    onChange={(e) =>
                      setConsoleSettings((p) => ({
                        ...p,
                        melodyVolume: Number(e.target.value),
                      }))
                    }
                    className="w-full"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    {(['chime', 'beep', 'soft'] as const).map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => {
                          setConsoleSettings((p) => ({ ...p, melodyTone: tone }));
                          playTone(880, 0.12, 0.08);
                        }}
                        className={`py-2 rounded border font-bold capitalize cursor-pointer ${
                          consoleSettings.melodyTone === tone
                            ? 'bg-[#111111] text-[#f2c200] border-slate-900'
                            : 'bg-white text-slate-900 border-slate-400'
                        }`}
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {modal === 'spray' && (
                <div className="space-y-3 text-center">
                  <p className="text-xs text-slate-700">
                    Current Cooling Levels — Water: <b>{treatment.waterLevel}</b> · Air:{' '}
                    <b>{treatment.airLevel}</b>
                  </p>
                  <button
                    type="button"
                    onClick={() => setSprayTestActive((v) => !v)}
                    className="px-5 py-2 rounded border border-slate-600 bg-[#2a63c8] text-white font-bold cursor-pointer"
                  >
                    {sprayTestActive ? 'Stop Spray Test' : 'Run Water / Air Spray Test'}
                  </button>
                  {sprayTestActive && (
                    <div className="py-3 flex items-center justify-center gap-3 text-[#2a63c8] font-bold animate-pulse">
                      <span>💧</span>
                      <span>Atomizing Mist Test Active...</span>
                      <span>💨</span>
                    </div>
                  )}
                </div>
              )}

              {modal === 'handpiece' && (
                <div className="grid grid-cols-2 gap-2 max-h-[290px] overflow-y-auto pr-1">
                  {compatibleHandpieces.map((hp) => {
                    const selected =
                      hp.shortCode.toUpperCase() ===
                        treatment.handpieceCode.toUpperCase() ||
                      hp.id.toUpperCase() === treatment.handpieceCode.toUpperCase();
                    return (
                      <button
                        key={hp.id}
                        type="button"
                        onClick={() => {
                          updateTreatmentWithClamp((prev) => ({
                            ...prev,
                            handpieceCode: hp.shortCode,
                          }));
                          setModal(null);
                        }}
                        className={`p-2 rounded border text-left cursor-pointer ${
                          selected
                            ? 'bg-[#111111] text-[#f2c200] border-slate-900'
                            : 'bg-white text-slate-900 border-slate-400 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-bold text-sm">{hp.shortCode}</div>
                        <div className="text-[11px] opacity-80 truncate">{hp.name}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              {modal === 'counter' && (
                <div className="space-y-3">
                  <div className="p-3 rounded bg-white border border-slate-300 grid grid-cols-2 gap-3 text-center">
                    <div>
                      <div className="text-xs text-slate-500">Lifetime Pulses</div>
                      <div className="text-2xl font-bold font-mono-tabular">
                        {counters.totalPulses}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Total Energy (J)</div>
                      <div className="text-2xl font-bold font-mono-tabular">
                        {counters.totalEnergyJ.toFixed(1)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCounters({ totalPulses: 0, totalEnergyJ: 0 });
                      showToast('Counters reset to 0');
                    }}
                    className="w-full py-2 rounded border border-red-700 bg-red-600 text-white font-bold cursor-pointer"
                  >
                    Reset Lifetime Counters
                  </button>
                </div>
              )}

              {modal === 'calibration' && (
                <div className="space-y-3">
                  <div className="px-3 py-1.5 rounded bg-amber-100 border border-amber-400 text-amber-900 text-xs font-bold">
                    SIMULATION ONLY — Decorative Calibration Wizard
                  </div>
                  <p className="text-xs text-slate-700">
                    Step {calStep} of 3:{' '}
                    {calStep === 1
                      ? 'Internal Er:YAG resonator energy verification (20 W nominal).'
                      : calStep === 2
                      ? 'Nd:YAG 1064 nm photodiode feedback check (15 W nominal).'
                      : 'Calibration check complete — tolerances within simulation spec.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCalStep((s) => (s >= 3 ? 1 : s + 1))}
                    className="px-4 py-2 rounded border border-slate-600 bg-white font-bold cursor-pointer"
                  >
                    {calStep >= 3 ? 'Restart Simulation Check' : 'Next Step'}
                  </button>
                </div>
              )}

              {modal === 'default' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-700">
                    Restore LightWalker NE Classic display, layout, pilot beam, and melody settings back to defaults.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetDefaults();
                      setModal(null);
                    }}
                    className="w-full py-2 rounded border border-slate-700 bg-[#2a63c8] text-white font-bold cursor-pointer"
                  >
                    Confirm Reset Defaults
                  </button>
                </div>
              )}

              {modal === 'history' && (
                <div className="space-y-1.5 max-h-[290px] overflow-y-auto">
                  {history.length === 0 ? (
                    <p className="text-xs text-slate-600 py-4 text-center">
                      No firing history recorded yet. Arm READY and hold the foot pedal to log sessions.
                    </p>
                  ) : (
                    history.map((h) => (
                      <div
                        key={h.id}
                        className="p-2 rounded bg-white border border-slate-300 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">{h.procedureName}</div>
                          <div className="text-slate-500">
                            {h.timestamp} · {h.wavelength} · {h.handpieceCode} · {h.pulseMode}
                          </div>
                        </div>
                        <div className="text-right font-mono-tabular shrink-0 font-bold text-[#2a63c8]">
                          {h.deliveredJ} J ({h.pulses}p)
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {modal === 'welcome' && (
                <div className="space-y-3">
                  <label className="block text-xs font-bold">
                    Splash Model Bar Text
                    <input
                      type="text"
                      value={consoleSettings.modelBarText}
                      onChange={(e) =>
                        setConsoleSettings((p) => ({
                          ...p,
                          modelBarText: e.target.value,
                        }))
                      }
                      className="mt-1 w-full px-3 py-2 rounded border border-slate-400 bg-white text-sm"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setConsoleSettings((p) => ({
                          ...p,
                          categoryLayout:
                            p.categoryLayout === 'full9' ? 'classic4' : 'full9',
                        }))
                      }
                      className="py-2 px-3 rounded border border-slate-400 bg-white font-bold text-xs cursor-pointer"
                    >
                      Grid: {consoleSettings.categoryLayout === 'full9' ? '9-Tile' : 'Classic 4-Tile'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConsoleSettings((p) => ({
                          ...p,
                          showBezel: !p.showBezel,
                        }))
                      }
                      className="py-2 px-3 rounded border border-slate-400 bg-white font-bold text-xs cursor-pointer"
                    >
                      Bezel: {consoleSettings.showBezel ? 'Visible' : 'Hidden'}
                    </button>
                  </div>
                </div>
              )}

              {modal === 'initialWindow' && (
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'splash', label: 'Splash' },
                      { id: 'categories', label: 'Categories' },
                      { id: 'expert', label: 'Expert' },
                    ] as Array<{ id: ClassicInitialWindow; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setConsoleSettings((p) => ({
                          ...p,
                          initialWindow: opt.id,
                        }));
                        showToast(`Initial window: ${opt.label}`);
                      }}
                      className={`py-2.5 rounded border font-bold cursor-pointer ${
                        consoleSettings.initialWindow === opt.id
                          ? 'bg-[#111111] text-[#f2c200] border-slate-900'
                          : 'bg-white text-slate-900 border-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {modal === 'sprayRefill' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-700">
                    Simulated distilled water reservoir purge &amp; priming cycle:
                  </p>
                  <div className="w-full h-5 rounded bg-slate-300 overflow-hidden border border-slate-500">
                    <div
                      className="h-full bg-[#2a63c8] transition-all"
                      style={{ width: `${refillPct}%` }}
                    />
                  </div>
                  <div className="text-center font-bold text-xs">
                    {refillPct >= 100
                      ? 'Refill Complete (100%)'
                      : `Priming Spray Lines... ${refillPct}%`}
                  </div>
                </div>
              )}

              {modal === 'info' && (
                <div className="space-y-2 text-xs bg-white p-3 rounded border border-slate-300">
                  <div className="flex justify-between">
                    <span className="font-bold">Model:</span>
                    <span>{consoleSettings.modelBarText} (20 W Er / 15 W Nd)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold">Firmware Version:</span>
                    <span className="font-mono-tabular">{consoleSettings.firmwareVersion}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold">Serial Number:</span>
                    <span className="font-mono-tabular">{consoleSettings.serialNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-bold">Active Range Rules:</span>
                    <span>{rangeRules.length} loaded</span>
                  </div>
                </div>
              )}

              {modal === 'rangesAndAssets' && (
                <div className="space-y-3 text-xs">
                  <div className="p-2.5 rounded bg-white border border-slate-300 space-y-2">
                    <div className="font-bold text-slate-900">
                      Parameter Ranges ({rangeRules.length} rules active)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label className="px-3 py-1.5 rounded bg-[#2a63c8] text-white font-bold cursor-pointer">
                        Import Range CSV / JSON
                        <input
                          type="file"
                          accept=".csv,.json"
                          onChange={handleRangeFile}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          updateRangeRules(DEFAULT_CLASSIC_RANGE_RULES);
                          showToast('Reset parameter range rules to defaults');
                        }}
                        className="px-3 py-1.5 rounded border border-slate-400 bg-slate-100 font-bold cursor-pointer"
                      >
                        Reset Default Ranges
                      </button>
                    </div>
                    {rangeError && (
                      <div className="text-red-700 font-semibold">{rangeError}</div>
                    )}
                  </div>

                  <div className="p-2.5 rounded bg-white border border-slate-300 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-slate-900">
                        Application Group &amp; Classic Icons
                      </div>
                      {assetOverrides[assetKeyTarget] && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                          Custom Override
                        </span>
                      )}
                    </div>

                    {/* Visual 3x3 Quick-Pick Grid for the 9 Application Group Icons */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {CLASSIC_CATEGORY_ART_ITEMS.map((item) => {
                        const isSelected = assetKeyTarget === item.key;
                        const isOverridden = Boolean(assetOverrides[item.key]);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => setAssetKeyTarget(item.key)}
                            className={`p-1.5 rounded border text-center flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                              isSelected
                                ? 'border-[#2a63c8] bg-sky-50 ring-1 ring-[#2a63c8]'
                                : 'border-slate-300 bg-[#dcdcdc] hover:bg-[#e7e7e7]'
                            }`}
                          >
                            <img
                              src={resolveClassicAssetUrl(item.key, assetOverrides)}
                              alt={item.label}
                              className="h-8 w-auto object-contain"
                            />
                            <span className="text-[9px] font-bold text-slate-900 leading-tight line-clamp-1">
                              {item.label}
                              {isOverridden ? ' *' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2.5 p-2 rounded bg-[#dcdcdc] border border-slate-300">
                      <img
                        src={resolveClassicAssetUrl(assetKeyTarget, assetOverrides)}
                        alt={assetKeyTarget}
                        className="h-11 w-11 object-contain shrink-0"
                      />
                      <select
                        value={assetKeyTarget}
                        onChange={(e) =>
                          setAssetKeyTarget(e.target.value as ClassicAssetKey)
                        }
                        className="flex-1 px-2 py-1.5 rounded border border-slate-400 bg-white text-xs font-semibold"
                      >
                        {Object.keys(CLASSIC_ASSET_DEFAULT_PATHS).map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Paste image URL or DataURL..."
                        value={assetUrlInput}
                        onChange={(e) => setAssetUrlInput(e.target.value)}
                        className="flex-1 px-2 py-1 rounded border border-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!assetUrlInput.trim()) return;
                          updateAssetOverrides({
                            ...assetOverrides,
                            [assetKeyTarget]: assetUrlInput.trim(),
                          });
                          setAssetUrlInput('');
                          showToast(`Override saved for ${assetKeyTarget}`);
                        }}
                        className="px-3 py-1 rounded bg-slate-900 text-white font-bold cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label className="px-2.5 py-1 rounded border border-slate-400 bg-slate-100 font-bold cursor-pointer">
                        Upload Local PNG
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadAssetFile}
                          className="hidden"
                        />
                      </label>
                      {pinnedDriveFile?.blobUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            updateAssetOverrides({
                              ...assetOverrides,
                              [assetKeyTarget]: pinnedDriveFile.blobUrl,
                            });
                            showToast(`Applied pinned Drive file to ${assetKeyTarget}`);
                          }}
                          className="px-2.5 py-1 rounded border border-sky-600 bg-sky-50 text-sky-900 font-bold cursor-pointer"
                        >
                          Use Pinned Drive Image
                        </button>
                      )}
                      {assetOverrides[assetKeyTarget] && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = { ...assetOverrides };
                            delete next[assetKeyTarget];
                            updateAssetOverrides(next);
                            showToast(`Restored default icon for ${assetKeyTarget}`);
                          }}
                          className="px-2.5 py-1 rounded border border-amber-500 bg-amber-50 text-amber-900 font-bold cursor-pointer"
                        >
                          Reset Selected
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          updateAssetOverrides({});
                          showToast('Cleared all Classic asset overrides');
                        }}
                        className="px-2.5 py-1 rounded border border-slate-400 bg-white font-bold cursor-pointer"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
