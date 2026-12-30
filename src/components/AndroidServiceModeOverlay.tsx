import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cog,
  FileText,
  Home,
  Info,
  Power,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  HandpieceSpec,
  LaserModelProfile,
  LaserProtocol,
  SystemSettings,
} from '../types/laser';
import { StarburstLaserIcon } from './LightWalkerIcons';

type ServiceTabId =
  | 'info'
  | 'modalities'
  | 'setup'
  | 'pulse-counters'
  | 'logs'
  | 'reset';

type ModalitiesSubView = 'root' | 'groups' | 'procedures' | 'handpieces';
type SetupSubView =
  | 'root'
  | 'energy-cal'
  | 'flash-laser'
  | 'handpieces-check';
type LogsSubView = 'root' | 'info-log';
type ConfirmDialogKind =
  | null
  | 'error-log'
  | 'yearly-maintenance'
  | 'factory-reset'
  | 'exit-shutdown';

type CalibrationLaserTab = 'Er' | 'NdEst' | 'NdDen';

interface ServiceModelMetadata {
  productId: string;
  pCode: string;
  cfg: string;
  sn: string;
  guiModule: string;
  sysModule: string;
  pvcModule: string;
  pfmModule: string;
  hcModule: string;
  enmcModule: string;
  ethIp: string;
  ethMac: string;
  cid: string;
  lic: string;
  acn: string;
}

const SERVICE_MODEL_META: Record<string, ServiceModelMetadata> = {
  'lightwalker-ii': {
    productId: 'LightWalker II',
    pCode: 'P1ADAD5EA',
    cfg: 'L0003',
    sn: '-1',
    guiModule: 'K1000* 1.0.0 Aug 21 2024 07:33:59',
    sysModule: 'B2002*',
    pvcModule: 'C0107*',
    pfmModule: 'F0118*',
    hcModule: 'H0200*',
    enmcModule: 'N0100*',
    ethIp: 'N/A',
    ethMac: 'N/A',
    cid: 'N/A',
    lic: 'L0001',
    acn: 'Locked, SN:-1',
  },
  skypulse: {
    productId: 'SkyPulse®',
    pCode: 'P1SP042EU',
    cfg: 'S0002',
    sn: 'SP-04218',
    guiModule: 'K1000* 1.0.0 Aug 21 2024 07:33:59',
    sysModule: 'B2002*',
    pvcModule: 'C0107*',
    pfmModule: 'F0118*',
    hcModule: 'H0200*',
    enmcModule: 'N0100*',
    ethIp: 'N/A',
    ethMac: 'N/A',
    cid: 'N/A',
    lic: 'L0001',
    acn: 'Locked, SN:-1',
  },
  'lightwalker-max': {
    productId: 'LightWalker Max',
    pCode: 'P1MAX86CE',
    cfg: 'M0005',
    sn: 'MX-11866',
    guiModule: 'K1000* 1.0.0 Aug 21 2024 07:33:59',
    sysModule: 'B2002*',
    pvcModule: 'C0107*',
    pfmModule: 'F0118*',
    hcModule: 'H0200*',
    enmcModule: 'N0100*',
    ethIp: 'N/A',
    ethMac: 'N/A',
    cid: 'N/A',
    lic: 'L0001',
    acn: 'Locked, SN:-1',
  },
};

const SIDEBAR_ITEMS: Array<{
  id: ServiceTabId;
  label: string;
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'info', label: 'Info', Icon: Info },
  { id: 'modalities', label: 'Modalities Preset', Icon: SlidersHorizontal },
  { id: 'setup', label: 'Setup', Icon: Cog },
  { id: 'pulse-counters', label: 'Pulse Counters', Icon: Activity },
  { id: 'logs', label: 'Logs', Icon: FileText },
  { id: 'reset', label: 'Reset', Icon: RotateCcw },
];

const PULSE_COUNTER_MODES = ['LP', 'MSP', 'SMOOTH', 'SP', 'SSP', 'VLP'];

const ENERGY_CAL_MODES = ['SSP', 'MSP', 'SP', 'LP', 'VLP', 'QSP'];

const INITIAL_INFO_LOGS = [
  '09/16/2024 07:33:59  SYS   Service firmware initialized',
  '09/16/2024 07:34:04  PFM   Self-test passed (Er:YAG / Nd:YAG)',
  '09/16/2024 07:34:11  HC    Interlock circuit nominal',
  '09/16/2024 08:12:40  GUI   User session started',
];

const INITIAL_ERROR_LOGS = [
  '09/12/2024 14:22:08  W-104 Water flow sensor brief warning',
  '09/14/2024 09:05:31  W-201 Handpiece recognition retry succeeded',
];

interface AndroidServiceModeOverlayProps {
  activeModelProfile: LaserModelProfile;
  systemSettings: SystemSettings;
  onUpdateSystemSettings: (patch: Partial<SystemSettings>) => void;
  handpieces: HandpieceSpec[];
  protocols: LaserProtocol[];
  pulseCount: number;
  onResetCounter: () => void;
  onExitToUser: () => void;
  onConfirmShutdown: () => void;
}

/**
 * Red-dot toggle switch matching Fotona's Android Service Mode screenshots
 * (114632 SM LightWalker II ENG/1, p. 68).
 */
const ServiceToggleSwitch: React.FC<{
  checked: boolean;
  onToggle: () => void;
  label: string;
}> = ({ checked, onToggle, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className="w-[46px] h-[20px] rounded-full bg-[#E2E6EA] border border-[#CFD5DC] relative transition-colors cursor-pointer shrink-0 flex items-center"
  >
    <span
      className={`w-[16px] h-[16px] rounded-full transition-all shadow-sm ${
        checked
          ? 'translate-x-[27px] bg-[#C81E1E]'
          : 'translate-x-[1px] bg-[#94A3B8]'
      }`}
    />
  </button>
);

/**
 * Shared Android GUI Service Mode overlay matching 114632 SM LightWalker II ENG/1 (pp. 67–72).
 * Supports all three Android models with model-specific metadata and safe simulated toggles/resets.
 */
export const AndroidServiceModeOverlay: React.FC<AndroidServiceModeOverlayProps> = ({
  activeModelProfile,
  systemSettings,
  onUpdateSystemSettings,
  handpieces,
  protocols,
  pulseCount,
  onResetCounter,
  onExitToUser,
  onConfirmShutdown,
}) => {
  const [activeTab, setActiveTab] = useState<ServiceTabId>('info');
  const [modalitiesView, setModalitiesView] = useState<ModalitiesSubView>('root');
  const [setupView, setSetupView] = useState<SetupSubView>('root');
  const [logsView, setLogsView] = useState<LogsSubView>('root');
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogKind>(null);
  const [calLaserTab, setCalLaserTab] = useState<CalibrationLaserTab>('Er');
  const [selectedCalMode, setSelectedCalMode] = useState<string>('SSP');
  const [selectedFlashOption, setSelectedFlashOption] = useState<'flash' | 'laser'>('flash');

  // Local simulated states inside Service Mode only
  const [yearlyMaintenanceDays, setYearlyMaintenanceDays] = useState(20);
  const [errorLogs, setErrorLogs] = useState<string[]>(INITIAL_ERROR_LOGS);
  const [toast, setToast] = useState<string | null>(null);

  const meta =
    SERVICE_MODEL_META[activeModelProfile.id] ?? SERVICE_MODEL_META['lightwalker-ii'];

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  // Distinct procedure groups from the active model's catalog
  const groupNames = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const c of activeModelProfile.categories) {
      if (c === 'CUSTOM') continue;
      if (!seen.has(c)) {
        seen.add(c);
        list.push(c);
      }
    }
    if (list.length === 0) {
      for (const p of protocols) {
        if (!seen.has(p.category)) {
          seen.add(p.category);
          list.push(p.category);
        }
      }
    }
    return list;
  }, [activeModelProfile.categories, protocols]);

  const primaryGroup = groupNames[0] ?? 'CONSERVATIVE';
  const groupProcedures = useMemo(
    () => protocols.filter((p) => p.category === primaryGroup).slice(0, 12),
    [protocols, primaryGroup]
  );

  // Simulated toggle maps (all enabled by default, local to Service Mode)
  const [enabledGroups, setEnabledGroups] = useState<Record<string, boolean>>({});
  const [enabledProcedures, setEnabledProcedures] = useState<Record<string, boolean>>({});
  const [enabledHandpieces, setEnabledHandpieces] = useState<Record<string, boolean>>({});

  const isGroupOn = (name: string) => enabledGroups[name] ?? true;
  const isProcOn = (id: string) => enabledProcedures[id] ?? true;
  const isHpOn = (id: string) => enabledHandpieces[id] ?? true;

  const handleSelectSidebarTab = (tab: ServiceTabId) => {
    setActiveTab(tab);
    setModalitiesView('root');
    setSetupView('root');
    setLogsView('root');
  };

  const renderSectionTitle = () => {
    if (activeTab === 'info') return 'Info';
    if (activeTab === 'modalities') {
      if (modalitiesView === 'groups') return 'Modalities Preset / Procedure Groups';
      if (modalitiesView === 'procedures') return 'Modalities Preset / Procedures';
      if (modalitiesView === 'handpieces') return 'Modalities Preset / Handpieces';
      return 'Modalities Preset';
    }
    if (activeTab === 'setup') {
      if (setupView === 'energy-cal') return 'Setup / Laser Setup / Energy meter Calibration';
      if (setupView === 'flash-laser') return 'Setup / Laser Setup / Flash and Laser Calibration';
      if (setupView === 'handpieces-check') return 'Setup / Handpieces parameters check';
      return 'Setup';
    }
    if (activeTab === 'pulse-counters') return 'Pulse Counters';
    if (activeTab === 'logs') {
      if (logsView === 'info-log') return 'Logs / Info Log';
      return 'Logs';
    }
    return 'Reset';
  };

  const hasSubViewBack =
    (activeTab === 'modalities' && modalitiesView !== 'root') ||
    (activeTab === 'setup' && setupView !== 'root') ||
    (activeTab === 'logs' && logsView !== 'root');

  const handleBack = () => {
    if (activeTab === 'modalities') setModalitiesView('root');
    else if (activeTab === 'setup') setSetupView('root');
    else if (activeTab === 'logs') setLogsView('root');
  };

  const renderCalibrationTable = () => (
    <div className="border-t border-[#CBD5E1] mt-3">
      <div className="grid grid-cols-7 text-[12px] font-medium text-[#475569] py-2 border-b border-[#E2E8F0] text-center">
        <span>Ei (J)</span>
        <span>E1 (mJ)</span>
        <span>E2 (mJ)</span>
        <span>Eavg (mJ)</span>
        <span>E1d (mJ)</span>
        <span>E2d (mJ)</span>
        <span>mode</span>
      </div>
      <div className="py-5 text-center text-[12px] text-[#94A3B8]">
        Reference screen — live energy calibration is performed via external service hardware.
      </div>
    </div>
  );

  const renderConfirmMessage = () => {
    if (confirmDialog === 'error-log') return 'Would you like to reset Error Log?';
    if (confirmDialog === 'yearly-maintenance') return 'Confirm Yearly Maintenance performed?';
    if (confirmDialog === 'factory-reset')
      return 'Would you like to restore Factory Settings?';
    return 'Would you like to shut down the machine now?';
  };

  const handleConfirmModal = () => {
    if (confirmDialog === 'error-log') {
      setErrorLogs([]);
      setConfirmDialog(null);
      showToast('Error Log cleared (simulated)');
      return;
    }
    if (confirmDialog === 'yearly-maintenance') {
      setYearlyMaintenanceDays(0);
      setConfirmDialog(null);
      showToast('Yearly Maintenance reset to 0 days');
      return;
    }
    if (confirmDialog === 'factory-reset') {
      setEnabledGroups({});
      setEnabledProcedures({});
      setEnabledHandpieces({});
      setConfirmDialog(null);
      showToast('Factory Settings restored (simulated)');
      return;
    }
    if (confirmDialog === 'exit-shutdown') {
      setConfirmDialog(null);
      onConfirmShutdown();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${activeModelProfile.screenTitle} Service Mode`}
      className="absolute inset-0 z-[55] bg-[#FFFFFF] flex flex-col select-none overflow-hidden text-[#1E293B]"
    >
      {/* Top Charcoal Service Header Bar (matches PDF pp. 67–72) */}
      <div
        className="h-[52px] shrink-0 flex items-center justify-between px-4 text-white border-b border-[#3F4145]"
        style={{
          background:
            'linear-gradient(180deg, #636569 0%, #525458 55%, #46484C 100%)',
        }}
      >
        <div className="flex items-center gap-10 min-w-0">
          <span className="text-[22px] font-semibold tracking-tight leading-none">
            Service
          </span>
          <div className="flex flex-col leading-[1.15] text-[12px] font-medium font-screen-tabular text-white/90">
            <span>{systemSettings.dateStr}</span>
            <span>{systemSettings.timeStr}</span>
          </div>
        </div>

        <div className="text-[20px] font-medium tracking-tight text-white/95">
          Fotona
        </div>

        <button
          type="button"
          onClick={() => setConfirmDialog('exit-shutdown')}
          aria-label="Exit Service Mode or shut down"
          title="Exit Service Mode / Power"
          className="w-[40px] h-[40px] rounded-full flex items-center justify-center text-white hover:bg-white/15 active:bg-white/25 transition-colors cursor-pointer"
        >
          <Power className="w-6 h-6" strokeWidth={2} />
        </button>
      </div>

      {/* Main Split Body: Left Sidebar (red circular icons) + Right Content */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Sidebar */}
        <aside className="w-[238px] shrink-0 bg-[#FFFFFF] border-r border-[#CBD5E1] py-2 flex flex-col">
          {SIDEBAR_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectSidebarTab(id)}
                className={`h-[48px] px-4 flex items-center gap-3.5 text-left transition-colors cursor-pointer border-l-[3px] ${
                  isActive
                    ? 'bg-[#F1F5F9] border-[#B91C1C] text-[#0F172A] font-semibold'
                    : 'border-transparent hover:bg-[#F8FAFC] text-[#334155] font-medium'
                }`}
              >
                <span className="w-[26px] h-[26px] rounded-full bg-[#B91C1C] text-white flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5" strokeWidth={2.4} />
                </span>
                <span className="text-[14.5px] leading-tight truncate">
                  {label}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Right Detail Panel */}
        <div className="flex-1 min-w-0 flex flex-col bg-[#FFFFFF]">
          {/* Section Title / Breadcrumb Header */}
          <div className="h-[38px] px-4 border-b border-[#CBD5E1] flex items-center gap-2 shrink-0 bg-[#FAFAFB]">
            {hasSubViewBack && (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Back"
                className="flex items-center justify-center w-6 h-6 -ml-1 rounded hover:bg-[#E2E8F0] text-[#475569] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
              </button>
            )}
            <span className="text-[13.5px] font-medium text-[#334155] truncate">
              {renderSectionTitle()}
            </span>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            {/* 1. INFO */}
            {activeTab === 'info' && (
              <div className="text-[13px] font-screen-tabular">
                <div className="bg-[#5BA4E5] text-white font-semibold px-4 py-1">
                  Product Info
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {[
                    ['ID', meta.productId],
                    ['Pcode', meta.pCode],
                    ['Cfg', meta.cfg],
                    ['SN', meta.sn],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-12 px-4 py-1.5">
                      <span className="col-span-5 text-[#334155]">{k}</span>
                      <span className="col-span-7 text-[#0F172A]">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-[#5BA4E5] text-white font-semibold px-4 py-1">
                  Software Versions
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {[
                    ['GUI module', meta.guiModule],
                    ['SYS module', meta.sysModule],
                    ['PVC module', meta.pvcModule],
                    ['PFM module', meta.pfmModule],
                    ['HC module', meta.hcModule],
                    ['ENMC module', meta.enmcModule],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-12 px-4 py-1.5">
                      <span className="col-span-5 text-[#334155]">{k}</span>
                      <span className="col-span-7 text-[#0F172A]">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-[#5BA4E5] text-white font-semibold px-4 py-1">
                  Miscellaneous
                </div>
                <div className="divide-y divide-[#F1F5F9]">
                  {[
                    ['eth:IP', meta.ethIp],
                    ['eth:MAC', meta.ethMac],
                    ['CID', meta.cid],
                    ['LIC', meta.lic],
                    ['ACN', meta.acn],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-12 px-4 py-1.5">
                      <span className="col-span-5 text-[#334155]">{k}</span>
                      <span className="col-span-7 text-[#0F172A]">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. MODALITIES PRESET */}
            {activeTab === 'modalities' && modalitiesView === 'root' && (
              <div className="divide-y divide-[#CBD5E1]">
                {[
                  { id: 'groups' as const, label: 'Procedure Groups' },
                  { id: 'procedures' as const, label: 'Procedures' },
                  { id: 'handpieces' as const, label: 'Handpieces' },
                ].map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setModalitiesView(row.id)}
                    className="w-full h-[58px] px-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[15px] font-medium text-[#1E293B] cursor-pointer"
                  >
                    <span>{row.label}</span>
                    <ChevronRight className="w-5 h-5 text-[#64748B]" />
                  </button>
                ))}
                <div className="px-4 py-3 text-[12px] text-[#64748B]">
                  Simulated service toggles — changes remain inside Service Mode and do not alter the Home menu.
                </div>
              </div>
            )}

            {activeTab === 'modalities' && modalitiesView === 'groups' && (
              <div className="divide-y divide-[#CBD5E1]">
                {groupNames.map((group) => (
                  <div
                    key={group}
                    className="h-[52px] px-4 flex items-center justify-between"
                  >
                    <span className="text-[13.5px] font-medium text-[#1E293B] uppercase">
                      {group}
                    </span>
                    <ServiceToggleSwitch
                      checked={isGroupOn(group)}
                      label={`Toggle ${group}`}
                      onToggle={() =>
                        setEnabledGroups((prev) => ({
                          ...prev,
                          [group]: !isGroupOn(group),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'modalities' && modalitiesView === 'procedures' && (
              <div>
                <div className="bg-[#1D4ED8] text-white text-[13px] font-semibold text-center py-1.5 uppercase tracking-wide">
                  {primaryGroup}
                </div>
                <div className="divide-y divide-[#CBD5E1]">
                  {groupProcedures.map((proc) => (
                    <div
                      key={proc.id}
                      className="h-[52px] px-4 flex items-center justify-between"
                    >
                      <span className="text-[13.5px] font-medium text-[#1E293B] truncate pr-3">
                        {proc.name}
                      </span>
                      <ServiceToggleSwitch
                        checked={isProcOn(proc.id)}
                        label={`Toggle ${proc.name}`}
                        onToggle={() =>
                          setEnabledProcedures((prev) => ({
                            ...prev,
                            [proc.id]: !isProcOn(proc.id),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'modalities' && modalitiesView === 'handpieces' && (
              <div className="divide-y divide-[#CBD5E1]">
                {handpieces.map((hp) => (
                  <div
                    key={hp.id}
                    className="h-[52px] px-4 flex items-center justify-between"
                  >
                    <span className="text-[13.5px] font-medium text-[#1E293B]">
                      {hp.shortCode}
                      <span className="ml-2 text-[12px] text-[#64748B] font-normal">
                        {hp.name}
                      </span>
                    </span>
                    <ServiceToggleSwitch
                      checked={isHpOn(hp.id)}
                      label={`Toggle ${hp.shortCode}`}
                      onToggle={() =>
                        setEnabledHandpieces((prev) => ({
                          ...prev,
                          [hp.id]: !isHpOn(hp.id),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {/* 3. SETUP */}
            {activeTab === 'setup' && setupView === 'root' && (
              <div className="divide-y divide-[#CBD5E1]">
                <button
                  type="button"
                  onClick={() => setSetupView('energy-cal')}
                  className="w-full h-[58px] px-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[15px] font-medium text-[#1E293B] cursor-pointer"
                >
                  <span>Energy meter Calibration</span>
                  <ChevronRight className="w-5 h-5 text-[#64748B]" />
                </button>
                <button
                  type="button"
                  onClick={() => setSetupView('flash-laser')}
                  className="w-full h-[58px] px-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[15px] font-medium text-[#1E293B] cursor-pointer"
                >
                  <span>Flash &amp; Laser Setup</span>
                  <ChevronRight className="w-5 h-5 text-[#64748B]" />
                </button>

                {/* Inline Pointer Intensity slider synced to console setting */}
                <div className="h-[58px] px-4 flex items-center justify-between gap-4">
                  <span className="text-[15px] font-medium text-[#1E293B] shrink-0">
                    Pointer Intensity
                  </span>
                  <div className="flex items-center gap-3 flex-1 max-w-[340px]">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={systemSettings.erbiumPointerIntensity}
                      onChange={(e) =>
                        onUpdateSystemSettings({
                          erbiumPointerIntensity: Number(e.target.value),
                        })
                      }
                      aria-label="Pointer Intensity"
                      className="flex-1 accent-[#B91C1C] cursor-pointer"
                    />
                    <span className="w-[46px] text-right text-[14px] font-semibold font-screen-tabular text-[#1D4ED8]">
                      {systemSettings.erbiumPointerIntensity}%
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSetupView('handpieces-check')}
                  className="w-full h-[58px] px-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[15px] font-medium text-[#1E293B] cursor-pointer"
                >
                  <span>Handpieces parameters check</span>
                  <ChevronRight className="w-5 h-5 text-[#64748B]" />
                </button>
              </div>
            )}

            {/* 3a. Energy meter Calibration (Static Reference Screen matching PDF p. 69) */}
            {activeTab === 'setup' && setupView === 'energy-cal' && (
              <div className="p-3 flex flex-col">
                <div className="flex items-stretch justify-between gap-3">
                  {/* Left: Wavelength tabs + Pulse mode checkboxes */}
                  <div className="w-[228px] shrink-0">
                    <div className="grid grid-cols-3 gap-1.5 mb-2">
                      {(['Er', 'NdEst', 'NdDen'] as CalibrationLaserTab[]).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setCalLaserTab(tab)}
                          className={`h-[34px] rounded-[3px] border text-[13px] font-semibold cursor-pointer transition-colors ${
                            calLaserTab === tab
                              ? 'bg-[#FFFFFF] border-[#B91C1C] text-[#111827] border-b-[3px]'
                              : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#334155]'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    <div className="border border-[#E2E8F0] divide-y divide-[#F1F5F9]">
                      {ENERGY_CAL_MODES.map((mode) => {
                        const checked = selectedCalMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setSelectedCalMode(mode)}
                            className="w-full h-[38px] px-2.5 flex items-center justify-between hover:bg-[#F8FAFC] text-[13px] font-medium text-[#334155] cursor-pointer"
                          >
                            <span>{mode}</span>
                            <span
                              className={`w-[20px] h-[20px] border rounded-[2px] flex items-center justify-center ${
                                checked
                                  ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                                  : 'bg-white border-[#CBD5E1]'
                              }`}
                            >
                              {checked ? '✓' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Starburst button + static 0 V / 0.0 J / 0 Hz readout */}
                  <div className="flex-1 flex flex-col items-center justify-between pt-1">
                    <div className="w-full flex items-center justify-center relative">
                      <button
                        type="button"
                        onClick={() =>
                          showToast('Reference screen only (no live firing)')
                        }
                        className="w-[62px] h-[62px] rounded-full border border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center hover:bg-[#F1F5F9] cursor-pointer"
                        title="Reference calibration button"
                      >
                        <StarburstLaserIcon size={40} active={false} />
                      </button>
                      <span className="absolute right-4 text-[24px] font-medium font-screen-tabular text-[#0F172A]">
                        0 pls
                      </span>
                    </div>
                    <span className="text-[12px] font-medium text-[#475569] mt-1">
                      Press button to start calibration
                    </span>

                    <div className="w-full grid grid-cols-2 gap-4 mt-4 px-2">
                      <div className="flex items-center justify-center gap-2">
                        <span className="w-[34px] h-[34px] rounded bg-[#E2E8F0] text-[#94A3B8] flex items-center justify-center text-[14px]">
                          ▼
                        </span>
                        <div className="text-center font-screen-tabular min-w-[68px]">
                          <div className="text-[20px] font-medium text-[#0F172A] leading-tight">
                            0 V
                          </div>
                          <div className="text-[13px] text-[#475569]">0.0 J</div>
                        </div>
                        <span className="w-[34px] h-[34px] rounded bg-[#E2E8F0] text-[#94A3B8] flex items-center justify-center text-[14px]">
                          ▲
                        </span>
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <span className="w-[34px] h-[34px] rounded bg-[#E2E8F0] text-[#94A3B8] flex items-center justify-center text-[14px]">
                          ▼
                        </span>
                        <div className="text-center font-screen-tabular min-w-[68px] text-[20px] font-medium text-[#0F172A]">
                          0 Hz
                        </div>
                        <span className="w-[34px] h-[34px] rounded bg-[#E2E8F0] text-[#94A3B8] flex items-center justify-center text-[14px]">
                          ▲
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {renderCalibrationTable()}
              </div>
            )}

            {/* 3b. Flash & Laser Setup (Static Reference Screen matching PDF p. 69) */}
            {activeTab === 'setup' && setupView === 'flash-laser' && (
              <div className="p-3 flex flex-col">
                <div className="flex items-stretch justify-between gap-3">
                  <div className="w-[228px] shrink-0">
                    <div className="grid grid-cols-3 gap-1.5 mb-2">
                      {(['Er', 'NdEst', 'NdDen'] as CalibrationLaserTab[]).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setCalLaserTab(tab)}
                          className={`h-[34px] rounded-[3px] border text-[13px] font-semibold cursor-pointer transition-colors ${
                            calLaserTab === tab
                              ? 'bg-[#FFFFFF] border-[#B91C1C] text-[#111827] border-b-[3px]'
                              : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#334155]'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>

                    <div className="border border-[#E2E8F0] divide-y divide-[#F1F5F9]">
                      {[
                        { id: 'flash' as const, label: 'Flash Setup' },
                        { id: 'laser' as const, label: 'Laser Setup' },
                      ].map((opt) => {
                        const checked = selectedFlashOption === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedFlashOption(opt.id)}
                            className="w-full h-[40px] px-2.5 flex items-center justify-between hover:bg-[#F8FAFC] text-[13px] font-medium text-[#334155] cursor-pointer"
                          >
                            <span>{opt.label}</span>
                            <span
                              className={`w-[20px] h-[20px] border rounded-[2px] flex items-center justify-center ${
                                checked
                                  ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                                  : 'bg-white border-[#CBD5E1]'
                              }`}
                            >
                              {checked ? '✓' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col items-center justify-center pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        showToast('Reference screen only (no live firing)')
                      }
                      className="w-[62px] h-[62px] rounded-full border border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center hover:bg-[#F1F5F9] cursor-pointer"
                      title="Reference calibration button"
                    >
                      <StarburstLaserIcon size={40} active={false} />
                    </button>
                    <span className="text-[12px] font-medium text-[#475569] mt-2">
                      Press button to start calibration
                    </span>
                  </div>
                </div>

                {renderCalibrationTable()}
              </div>
            )}

            {/* 3c. Handpieces parameters check */}
            {activeTab === 'setup' && setupView === 'handpieces-check' && (
              <div className="text-[13px] font-screen-tabular">
                <div className="bg-[#5BA4E5] text-white font-semibold px-4 py-1.5 grid grid-cols-12">
                  <span className="col-span-3">Handpiece</span>
                  <span className="col-span-3">Wavelength</span>
                  <span className="col-span-3">Spot Size</span>
                  <span className="col-span-3 text-right">Status</span>
                </div>
                <div className="divide-y divide-[#E2E8F0]">
                  {handpieces.map((hp) => (
                    <div
                      key={hp.id}
                      className="grid grid-cols-12 px-4 py-2 items-center"
                    >
                      <span className="col-span-3 font-semibold text-[#0F172A]">
                        {hp.shortCode}
                      </span>
                      <span className="col-span-3 text-[#334155]">
                        {hp.wavelength}
                      </span>
                      <span className="col-span-3 text-[#334155]">
                        {hp.spotDiameterMm ? `${hp.spotDiameterMm} mm` : '—'}
                      </span>
                      <span className="col-span-3 text-right font-semibold text-[#15803D]">
                        OK
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. PULSE COUNTERS (matches PDF p. 69) */}
            {activeTab === 'pulse-counters' && (
              <div className="h-full flex flex-col justify-between">
                <div>
                  <div className="bg-[#5BA4E5] text-white text-[13.5px] font-semibold px-4 py-1 grid grid-cols-2">
                    <span>Pulse Mode</span>
                    <span>Pulses</span>
                  </div>
                  <div className="divide-y divide-[#F1F5F9] font-screen-tabular text-[13.5px]">
                    {PULSE_COUNTER_MODES.map((mode) => (
                      <div key={mode} className="grid grid-cols-2 px-4 py-1.5">
                        <span className="text-[#334155] font-medium">{mode}</span>
                        <span className="text-[#0F172A]">0</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#E2E8F0] px-4 py-4 flex flex-col gap-3">
                  <div className="grid grid-cols-2 text-[14px] font-bold font-screen-tabular text-[#0F172A]">
                    <span>TOTAL</span>
                    <span>{pulseCount}</span>
                  </div>
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onResetCounter();
                        showToast('Pulse counters reset');
                      }}
                      className="w-[146px] h-[54px] rounded-[3px] border border-[#475569] bg-white hover:bg-[#F8FAFC] active:bg-[#E2E8F0] text-[15px] font-semibold text-[#0F172A] cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 5. LOGS (matches PDF p. 70) */}
            {activeTab === 'logs' && logsView === 'root' && (
              <div className="divide-y divide-[#CBD5E1]">
                <button
                  type="button"
                  onClick={() => setLogsView('info-log')}
                  className="w-full h-[58px] px-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[15px] font-medium text-[#1E293B] cursor-pointer"
                >
                  <span>Info Log</span>
                  <ChevronRight className="w-5 h-5 text-[#64748B]" />
                </button>
                <div
                  aria-disabled="true"
                  className="w-full h-[58px] px-4 flex items-center justify-between text-[15px] font-medium text-[#CBD5E1] cursor-not-allowed"
                >
                  <span>Export Diagnostics Log</span>
                  <span className="text-[11.5px] text-[#94A3B8]">
                    USB required
                  </span>
                </div>
              </div>
            )}

            {activeTab === 'logs' && logsView === 'info-log' && (
              <div className="divide-y divide-[#E2E8F0] font-screen-tabular text-[13px]">
                {INITIAL_INFO_LOGS.map((line) => (
                  <div key={line} className="px-4 py-2.5 text-[#334155]">
                    {line}
                  </div>
                ))}
              </div>
            )}

            {/* 6. RESET (matches PDF p. 70–71) */}
            {activeTab === 'reset' && (
              <div className="divide-y divide-[#CBD5E1]">
                <button
                  type="button"
                  onClick={() => setConfirmDialog('error-log')}
                  className="w-full h-[58px] px-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[15px] font-medium text-[#1E293B] cursor-pointer"
                >
                  <span>
                    Error Log
                    {errorLogs.length === 0 && (
                      <span className="ml-2 text-[12px] text-[#64748B] font-normal">
                        (Cleared)
                      </span>
                    )}
                  </span>
                  <ChevronRight className="w-5 h-5 text-[#64748B]" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDialog('yearly-maintenance')}
                  className="w-full h-[58px] px-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[15px] font-medium text-[#1E293B] cursor-pointer"
                >
                  <span>Yearly Maintenance</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[14px] font-medium text-[#2563EB] font-screen-tabular">
                      Days since last: {yearlyMaintenanceDays}
                    </span>
                    <ChevronRight className="w-5 h-5 text-[#64748B]" />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDialog('factory-reset')}
                  className="w-full h-[58px] px-4 flex items-center justify-between hover:bg-[#F8FAFC] text-[15px] font-medium text-[#1E293B] cursor-pointer"
                >
                  <span>Restore Factory Settings</span>
                  <ChevronRight className="w-5 h-5 text-[#64748B]" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Overlay Dialog (Reset confirmations & Exit Service Mode w/ Home button) */}
      {confirmDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={renderConfirmMessage()}
          className="absolute inset-0 z-20 bg-black/25 flex items-center justify-center"
        >
          <div className="w-[676px] h-[300px] bg-[#2D2927]/[0.86] border border-[#1B1817]/75 shadow-[0_12px_34px_rgba(0,0,0,0.45)] flex flex-col items-center justify-between pt-[26px] pb-[20px] px-10 relative">
            {/* Yellow warning triangle */}
            <svg
              viewBox="0 0 46 40"
              className="w-[46px] h-[40px] shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M23 3 L43 37 H3 Z"
                stroke="#FDE047"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M23 14.5 V25.5"
                stroke="#FDE047"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <circle cx="23" cy="31" r="1.65" fill="#FDE047" />
            </svg>

            <div className="text-center text-white text-[21px] font-medium tracking-[-0.005em] leading-snug -mt-2">
              {renderConfirmMessage()}
            </div>

            {/* Bottom Center Confirm (✓) | Cancel (×) */}
            <div className="flex items-center justify-center gap-7">
              <button
                type="button"
                onClick={handleConfirmModal}
                aria-label="Confirm"
                className="px-4 py-1.5 text-white hover:text-[#FDE047] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <svg viewBox="0 0 32 24" className="w-[26px] h-[20px]" fill="none">
                  <path
                    d="M3 12.5 L11.5 21 L29 3"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <span className="h-[24px] w-[1px] bg-white/40" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                aria-label="Cancel"
                className="px-4 py-1.5 text-white hover:text-slate-200 hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[20px] h-[20px]" fill="none">
                  <path
                    d="M4 4 L20 20 M20 4 L4 20"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {/* Red-outlined Home icon in bottom-right corner on Exit Service Mode dialog (PDF p. 72) */}
            {confirmDialog === 'exit-shutdown' && (
              <button
                type="button"
                onClick={() => {
                  setConfirmDialog(null);
                  onExitToUser();
                }}
                aria-label="Exit Service Mode to Home"
                title="Exit Service Mode to normal operation"
                className="absolute right-[18px] bottom-[14px] w-[46px] h-[46px] rounded-[4px] border-[2px] border-[#EF4444] bg-black/20 hover:bg-[#EF4444]/20 text-white/90 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Home className="w-6 h-6" strokeWidth={1.8} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Subtle transient toast */}
      {toast && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 px-5 py-2 rounded bg-slate-900/90 text-white text-[13px] font-medium shadow-lg pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
};
