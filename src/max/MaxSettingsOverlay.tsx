import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Moon } from 'lucide-react';
import {
  LaserModelProfile,
  SystemSettings,
  SystemSettingsTab,
} from '../types/laser';

interface MaxSettingsOverlayProps {
  isOpen: boolean;
  dragProgressPx: number | null;
  activeModelProfile: LaserModelProfile;
  activeGroupLabel: string;
  systemSettings: SystemSettings;
  onUpdateSystemSettings: (patch: Partial<SystemSettings>) => void;
  onClose: () => void;
  onBottomBarPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onBottomBarPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onBottomBarPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  onBottomBarPointerCancel: () => void;
  pulseCount: number;
  cumulativeEnergyJ: number;
  onResetCounter: () => void;
  handpieceCount: number;
  protocolCount: number;
}

const MAX_MENU_ITEMS: { id: SystemSettingsTab; label: string }[] = [
  { id: 'device-maint', label: 'Device Maint.' },
  { id: 'general', label: 'General' },
  { id: 'user-settings', label: 'User Settings' },
  { id: 'device-settings', label: 'Device Settings' },
  { id: 'pulse-counters', label: 'Pulse Counters' },
  { id: 'system-logs', label: 'System Logs' },
  { id: 'export-import', label: 'Export & Import' },
  { id: 'device-info', label: 'Software Info' },
];

const PULSE_COUNTER_MODES = [
  'QSP',
  'USP',
  'SSP',
  'MSP',
  'SP',
  'LP',
  'VLP',
  'SMOOTH',
  'SSMOOTH',
  'FRAC3',
  'VERSA',
  'PIANO',
  'PLLT',
  'QCW',
  'ESTART',
] as const;

function renderSidebarIcon(id: SystemSettingsTab) {
  switch (id) {
    case 'device-maint':
      return (
        <svg
          viewBox="0 0 20 20"
          className="w-[15px] h-[15px]"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12.7 4.3a3.6 3.6 0 0 0-4.4 4.8L4.2 13.2a1.3 1.3 0 1 0 1.8 1.8l4.1-4.1a3.6 3.6 0 0 0 4.8-4.4l-2 2-1.8-.4-.4-1.8 2-2Z" />
        </svg>
      );
    case 'general':
      return (
        <svg viewBox="0 0 20 20" className="w-[15px] h-[15px]" fill="none">
          <circle cx="10" cy="10" r="6.2" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="10" cy="10" r="2.3" fill="#FFFFFF" />
        </svg>
      );
    case 'user-settings':
      return (
        <svg viewBox="0 0 20 20" className="w-[14px] h-[14px]" fill="#FFFFFF">
          <rect x="4" y="4" width="5" height="5" rx="0.8" />
          <rect x="11" y="4" width="5" height="5" rx="0.8" />
          <rect x="4" y="11" width="5" height="5" rx="0.8" />
          <rect x="11" y="11" width="5" height="5" rx="0.8" />
        </svg>
      );
    case 'device-settings':
      return (
        <svg
          viewBox="0 0 20 20"
          className="w-[15px] h-[15px]"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="10" cy="10" r="2.4" />
          <path d="M10 3.2v1.6M10 15.2v1.6M3.2 10h1.6M15.2 10h1.6M5.2 5.2l1.1 1.1M13.7 13.7l1.1 1.1M14.8 5.2l-1.1 1.1M6.3 13.7l-1.1 1.1" />
          <circle cx="10" cy="10" r="5" />
        </svg>
      );
    case 'pulse-counters':
      return (
        <svg
          viewBox="0 0 20 20"
          className="w-[15px] h-[15px]"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.5 13.5 H6.5 V6.5 H9.5 V13.5 H12.5 V6.5 H15.5 V13.5 H17.5" />
        </svg>
      );
    case 'system-logs':
      return (
        <svg
          viewBox="0 0 20 20"
          className="w-[14px] h-[14px]"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5" y="4" width="10" height="12.5" rx="1.2" />
          <path d="M7.5 3.2v1.6M10 3.2v1.6M12.5 3.2v1.6M7.5 8.2h5M7.5 11h5M7.5 13.8h3.5" />
        </svg>
      );
    case 'export-import':
      return (
        <svg
          viewBox="0 0 20 20"
          className="w-[15px] h-[15px]"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8.5 7.5 5 10.5l3.5 3" />
          <path d="M5.5 10.5H12a3.2 3.2 0 0 1 0 6.4H10" transform="translate(0 -2.4)" />
        </svg>
      );
    case 'device-info':
      return (
        <svg viewBox="0 0 20 20" className="w-[15px] h-[15px]" fill="#FFFFFF">
          <circle cx="10" cy="5.6" r="1.3" />
          <rect x="8.9" y="8.4" width="2.2" height="6.8" rx="1" />
        </svg>
      );
  }
}

interface RedSliderProps {
  label: string;
  value: number;
  min?: number;
  onChange: (nextValue: number) => void;
  widthPx?: number;
  showPercent?: boolean;
  darkTrack?: boolean;
}

const RedSlider: React.FC<RedSliderProps> = ({
  label,
  value,
  min = 0,
  onChange,
  widthPx = 220,
  showPercent = true,
  darkTrack = false,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onChange(Math.max(min, Math.round(ratio * 100)));
  };

  return (
    <div className="flex items-center gap-5 shrink-0">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={100}
        aria-valuenow={value}
        style={{ width: widthPx }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(Math.min(100, value + 5));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(Math.max(min, value - 5));
          }
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic
          }
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 0) return;
          updateFromClientX(e.clientX);
        }}
        className="relative h-7 flex items-center cursor-pointer select-none touch-none"
      >
        <div
          className={`w-full h-[6px] rounded-full overflow-hidden ${
            darkTrack ? 'bg-[#7A7D82]' : 'bg-[#C7CCD1]'
          }`}
        >
          <div
            className={`h-full rounded-full ${
              darkTrack ? 'bg-white' : 'bg-[#B31D24]'
            }`}
            style={{ width: `${value}%` }}
          />
        </div>
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[17px] h-[17px] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.3)] border ${
            darkTrack
              ? 'bg-white border-slate-300'
              : 'bg-[#B31D24] border-[#92161B]'
          }`}
          style={{ left: `${value}%` }}
        />
      </div>
      {showPercent && (
        <span className="w-[48px] text-right text-[16.5px] font-screen-tabular text-[#43688E]">
          {value}%
        </span>
      )}
    </div>
  );
};

interface ToggleSwitchProps {
  checked: boolean;
  label: string;
  onChange: () => void;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  label,
  onChange,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className="relative w-[48px] h-[22px] rounded-full bg-[#C8CCD1] border border-[#B3B8BE] transition-colors focus:outline-none shrink-0"
  >
    <span
      className={`absolute top-1/2 -translate-y-1/2 w-[20px] h-[20px] rounded-full shadow-sm transition-transform duration-150 ${
        checked
          ? 'translate-x-[27px] left-0 bg-[#A81E24]'
          : 'translate-x-[1px] left-0 bg-[#7A8189]'
      }`}
    />
  </button>
);

function toHtmlDateValue(mmddyyyy: string): string {
  const parts = mmddyyyy.split('/');
  if (parts.length !== 3) return '';
  const [mm, dd, yyyy] = parts;
  if (!yyyy || !mm || !dd) return '';
  return `${yyyy.padStart(4, '20')}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
}

function fromHtmlDateValue(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const [yyyy, mm, dd] = parts;
  return `${mm}/${dd}/${yyyy}`;
}

export const MaxSettingsOverlay: React.FC<MaxSettingsOverlayProps> = ({
  isOpen,
  dragProgressPx,
  activeModelProfile,
  activeGroupLabel,
  systemSettings,
  onUpdateSystemSettings,
  onClose,
  onBottomBarPointerDown,
  onBottomBarPointerMove,
  onBottomBarPointerUp,
  onBottomBarPointerCancel,
  pulseCount,
  cumulativeEnergyJ,
  onResetCounter,
  handpieceCount,
  protocolCount,
}) => {
  const [activeTab, setActiveTab] = useState<SystemSettingsTab>('general');
  const [inSpraySubmenu, setInSpraySubmenu] = useState(false);
  const [editingField, setEditingField] = useState<
    | 'date'
    | 'time'
    | 'user'
    | 'config-code'
    | 'license-code'
    | 'timeouts'
    | 'emission-sound'
    | 'error-log'
    | 'self-test-log'
    | 'delete-history'
    | 'session'
    | null
  >(null);
  const [draftText, setDraftText] = useState('');
  const [maintFlow, setMaintFlow] = useState<
    | null
    | { kind: 'spray-refill'; step: 'wait' | 'done' }
    | { kind: 'handpiece-replace'; step: 'wait' | 'confirm' }
  >(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const maintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (maintTimerRef.current !== null) {
        window.clearTimeout(maintTimerRef.current);
      }
    };
  }, []);

  const flashNotice = (msg: string) => {
    setNoticeMessage(msg);
    window.setTimeout(() => {
      setNoticeMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const userName = systemSettings.userName ?? 'Fotona';
  const editMode = systemSettings.editMode ?? false;
  const autoSelect = systemSettings.autoSelect ?? true;
  const liveTreatmentInfo = systemSettings.liveTreatmentInfo ?? true;
  const emissionSound = systemSettings.emissionSound ?? 'Sound 1';
  const sprayWaterTempC = systemSettings.sprayWaterTempC ?? 0;
  const sprayFlowOffsetPct = systemSettings.sprayFlowOffsetPct ?? 0;
  const lowPowerMode = systemSettings.lowPowerMode ?? false;
  const sessionTitle = systemSettings.sessionTitle ?? '';

  const isDragging = dragProgressPx !== null;
  const translateYPx = isDragging ? dragProgressPx - 640 : isOpen ? 0 : -640;
  const isVisible = isOpen || isDragging;

  const activeMenuItem =
    MAX_MENU_ITEMS.find((m) => m.id === activeTab) ?? MAX_MENU_ITEMS[1];

  const startSprayRefill = () => {
    if (maintTimerRef.current !== null) window.clearTimeout(maintTimerRef.current);
    setMaintFlow({ kind: 'spray-refill', step: 'wait' });
    maintTimerRef.current = window.setTimeout(() => {
      setMaintFlow({ kind: 'spray-refill', step: 'done' });
    }, 1200);
  };

  const startHandpieceReplacement = () => {
    if (maintTimerRef.current !== null) window.clearTimeout(maintTimerRef.current);
    setMaintFlow({ kind: 'handpiece-replace', step: 'wait' });
    maintTimerRef.current = window.setTimeout(() => {
      setMaintFlow({ kind: 'handpiece-replace', step: 'confirm' });
    }, 1200);
  };

  const headerTitle =
    activeTab === 'device-settings' && inSpraySubmenu
      ? 'Device Settings / Spray Settings'
      : activeMenuItem.label;

  return (
    <div
      aria-hidden={!isVisible}
      style={{ transform: `translateY(${translateYPx}px)` }}
      className={`absolute inset-0 z-40 flex flex-col bg-[#F3F5F6] text-[#2C3238] select-none ${
        isDragging
          ? 'transition-none'
          : 'transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]'
      } ${isVisible ? 'pointer-events-auto shadow-2xl' : 'pointer-events-none'}`}
    >
      {/* Top Dark Status Strip (matches LightWalker Max Manual Figure 4.24) */}
      <div className="h-[108px] bg-[#4B4E53] text-white shrink-0 flex flex-col justify-between relative">
        {/* Top sub-row: group label + Low Power Moon toggle */}
        <div className="h-[34px] px-4 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-6 min-w-0">
            <span className="text-[13px] font-semibold tracking-wider uppercase text-white/95 truncate max-w-[220px]">
              {activeGroupLabel}
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSystemSettings({ lowPowerMode: !lowPowerMode })
              }
              title={
                lowPowerMode
                  ? 'Low Power Mode active — click to exit'
                  : 'Enter Low Power Mode'
              }
              aria-label="Toggle low power mode"
              className={`p-1 rounded transition-colors ${
                lowPowerMode
                  ? 'text-[#FDE047] bg-white/15'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <Moon className="w-4 h-4" fill="currentColor" />
            </button>
          </div>
          {sessionTitle && (
            <span className="text-[11px] font-medium text-emerald-300 truncate max-w-[260px]">
              Session: {sessionTitle}
            </span>
          )}
        </div>

        {/* Main top controls row: Date/Time | pointer intensity | emission count | session */}
        <div className="flex-1 px-4 flex items-center justify-between gap-4">
          {/* Date & Time */}
          <div className="flex flex-col leading-tight font-screen-tabular text-[13px] text-white/90 min-w-[92px]">
            <span>{systemSettings.dateStr}</span>
            <span className="text-[15px] font-medium">{systemSettings.timeStr}</span>
          </div>

          {/* Pointer Intensity Slider (Section 4.5.8.1) */}
          <div className="flex flex-col gap-1 flex-1 max-w-[300px]">
            <div className="flex items-center justify-between text-[12px] text-white/80">
              <span>pointer intensity</span>
              <span className="font-screen-tabular">
                {systemSettings.erbiumPointerIntensity}%
              </span>
            </div>
            <RedSlider
              label="Pointer intensity"
              value={systemSettings.erbiumPointerIntensity}
              onChange={(erbiumPointerIntensity) =>
                onUpdateSystemSettings({ erbiumPointerIntensity })
              }
              widthPx={260}
              showPercent={false}
              darkTrack
            />
          </div>

          {/* Emission Count (Section 4.5.8.2) */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('pulse-counters');
              setInSpraySubmenu(false);
              setEditingField(null);
            }}
            title="View Pulse Counters"
            className="flex flex-col items-center px-5 py-1 rounded hover:bg-white/10 transition-colors"
          >
            <span className="text-[12px] text-white/80 leading-none mb-1">
              emission count
            </span>
            <span className="text-[28px] font-screen-tabular font-light leading-none tracking-tight text-white">
              {pulseCount}
            </span>
          </button>

          {/* Session Button (Section 4.5.8.3) */}
          <button
            type="button"
            onClick={() => {
              setDraftText(sessionTitle);
              setEditingField((prev) => (prev === 'session' ? null : 'session'));
            }}
            title="Set session title / ID for History log"
            className="flex flex-col items-center gap-1.5 px-3 py-1 rounded hover:bg-white/10 transition-colors"
          >
            <span className="text-[12px] text-white/80 leading-none">session</span>
            <span className="w-[34px] h-[34px] rounded-full bg-white flex items-center justify-center shadow-sm">
              <span
                className={`w-[12px] h-[12px] rounded-full ${
                  sessionTitle ? 'bg-[#10B981]' : 'bg-[#22C55E]'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Inline Session Editor Popover (Section 4.5.8.3) */}
        {editingField === 'session' && (
          <div className="absolute right-4 top-[104px] z-30 w-[340px] bg-white text-[#1E242B] border border-[#CFD7DE] rounded shadow-xl p-4 space-y-3">
            <div className="text-[14px] font-semibold">Session ID / Title</div>
            <input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder="Enter non-sensitive session ID"
              className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#2B5B84]"
            />
            <p className="text-[10.5px] leading-snug text-slate-500">
              Note: Do not enter personal data or sensitive patient information into the device history.
            </p>
            <div className="flex items-center justify-end gap-2">
              {sessionTitle && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSystemSettings({ sessionTitle: '' });
                    setEditingField(null);
                  }}
                  className="px-2.5 py-1 text-xs text-rose-700 hover:bg-rose-50 rounded"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingField(null)}
                className="px-2.5 py-1 text-xs border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSystemSettings({ sessionTitle: draftText.trim() });
                  setEditingField(null);
                }}
                className="px-3 py-1 text-xs font-medium bg-[#2B5B84] text-white rounded hover:bg-[#1E4466]"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Split Settings Body */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Navigation Rail (exact manual order from Figures 4.24–4.31) */}
        <nav
          aria-label="LightWalker Max Settings Sections"
          className="w-[276px] bg-[#ECEEF0] border-r border-[#C9D0D6] pt-2 pb-2 flex flex-col shrink-0 overflow-y-auto"
        >
          {MAX_MENU_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setInSpraySubmenu(false);
                  setEditingField(null);
                  setMaintFlow(null);
                }}
                className={`h-[48px] px-6 flex items-center gap-4 text-left transition-colors shrink-0 ${
                  active
                    ? 'bg-[#E1E5E9] text-[#1F252B] font-medium'
                    : 'text-[#3E4348] hover:bg-[#E5E8EC]'
                }`}
              >
                <span className="w-[26px] h-[26px] rounded-full shrink-0 flex items-center justify-center bg-gradient-to-b from-[#9D2024] via-[#85161A] to-[#6B0F13] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.22)]">
                  {renderSidebarIcon(item.id)}
                </span>
                <span className="text-[17px] leading-none tracking-[-0.01em] whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Detail Panel */}
        <div className="flex-1 min-w-0 bg-[#F4F6F7] flex flex-col relative">
          {/* Sub-header Bar */}
          <div className="h-[48px] border-b border-[#C5CCD3] px-6 flex items-center justify-center relative shrink-0 bg-[#ECEFF1]">
            {activeTab === 'device-settings' && inSpraySubmenu && (
              <button
                type="button"
                onClick={() => setInSpraySubmenu(false)}
                aria-label="Back to Device Settings"
                className="absolute left-3 p-1.5 text-[#525860] hover:text-[#1E242B] rounded hover:bg-slate-200/70"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={2.4} />
              </button>
            )}
            <h2 className="text-[17.5px] font-medium text-[#374151] tracking-[-0.01em]">
              {headerTitle}
            </h2>
          </div>

          {/* Section Content */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            {/* 1. DEVICE MAINTENANCE (Fig 4.25 & Section 4.5.8.4.1) */}
            {activeTab === 'device-maint' && (
              <div>
                <button
                  type="button"
                  onClick={startSprayRefill}
                  className="w-full h-[54px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[17.5px] text-[#374151]">Spray Refill</span>
                  <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  onClick={startHandpieceReplacement}
                  className="w-full h-[54px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[17.5px] text-[#374151]">
                    Handpiece/Fibertip Replacement
                  </span>
                  <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                </button>

                {maintFlow && (
                  <div className="m-6 p-5 bg-white border border-[#CFD7DE] rounded shadow-sm space-y-4">
                    <div className="text-[16px] font-semibold text-[#1E242B]">
                      {maintFlow.kind === 'spray-refill'
                        ? 'Spray Refill'
                        : 'Handpiece/Fibertip Replacement'}
                    </div>
                    {maintFlow.step === 'wait' ? (
                      <p className="text-[15px] text-[#4B5563]">Please wait...</p>
                    ) : maintFlow.kind === 'spray-refill' ? (
                      <p className="text-[15px] text-[#4B5563]">
                        Spray reservoir refill procedure initialized. Confirm when reservoir is filled.
                      </p>
                    ) : (
                      <p className="text-[15px] text-[#4B5563]">
                        Replace the handpiece and confirm.
                      </p>
                    )}
                    {maintFlow.step !== 'wait' && (
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setMaintFlow(null)}
                          className="px-4 py-1.5 text-sm font-medium text-white bg-[#2B5B84] hover:bg-[#1E4466] rounded"
                        >
                          Confirm
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 2. GENERAL (Fig 4.26) */}
            {activeTab === 'general' && (
              <div>
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) => (prev === 'date' ? null : 'date'))
                    }
                    className="w-full h-[52px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">Date</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[16.5px] font-screen-tabular text-[#43688E]">
                        {systemSettings.dateStr}
                      </span>
                      <ChevronRight
                        className={`w-[18px] h-[18px] text-[#525860] transition-transform ${
                          editingField === 'date' ? 'rotate-90' : ''
                        }`}
                        strokeWidth={2.2}
                      />
                    </div>
                  </button>
                  {editingField === 'date' && (
                    <div className="px-6 py-2.5 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <input
                        type="date"
                        value={toHtmlDateValue(systemSettings.dateStr)}
                        onChange={(e) => {
                          if (e.target.value) {
                            onUpdateSystemSettings({
                              dateStr: fromHtmlDateValue(e.target.value),
                            });
                          }
                        }}
                        className="px-3 py-1 text-sm bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingField(null)}
                        className="px-3 py-1 text-xs font-medium bg-[#2B5B84] text-white rounded"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) => (prev === 'time' ? null : 'time'))
                    }
                    className="w-full h-[52px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">Time</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[16.5px] font-screen-tabular text-[#43688E]">
                        {systemSettings.timeStr}
                      </span>
                      <ChevronRight
                        className={`w-[18px] h-[18px] text-[#525860] transition-transform ${
                          editingField === 'time' ? 'rotate-90' : ''
                        }`}
                        strokeWidth={2.2}
                      />
                    </div>
                  </button>
                  {editingField === 'time' && (
                    <div className="px-6 py-2.5 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <input
                        type="time"
                        value={systemSettings.timeStr}
                        onChange={(e) => {
                          if (e.target.value) {
                            onUpdateSystemSettings({ timeStr: e.target.value });
                          }
                        }}
                        className="px-3 py-1 text-sm bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingField(null)}
                        className="px-3 py-1 text-xs font-medium bg-[#2B5B84] text-white rounded"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between gap-4">
                  <span className="text-[17.5px] text-[#374151]">Sound Volume</span>
                  <RedSlider
                    label="Sound Volume"
                    min={10}
                    value={Math.max(10, systemSettings.soundVolume)}
                    onChange={(soundVolume) =>
                      onUpdateSystemSettings({ soundVolume })
                    }
                  />
                </div>

                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between gap-4">
                  <span className="text-[17.5px] text-[#374151]">Brightness</span>
                  <RedSlider
                    label="Brightness"
                    value={systemSettings.brightness}
                    onChange={(brightness) =>
                      onUpdateSystemSettings({ brightness })
                    }
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSystemSettings({
                      presentationVideo:
                        systemSettings.presentationVideo === "Don't show on startup"
                          ? 'Show on startup'
                          : "Don't show on startup",
                    })
                  }
                  className="w-full h-[52px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[17.5px] text-[#374151]">
                    Promotional Video
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[16px] text-[#43688E]">
                      {systemSettings.presentationVideo === "Don't show on startup"
                        ? 'Disabled on startup'
                        : 'Enabled on startup'}
                    </span>
                    <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSystemSettings({
                      tutorial:
                        systemSettings.tutorial === 'Show on startup'
                          ? "Don't show on startup"
                          : 'Show on startup',
                    })
                  }
                  className="w-full h-[52px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[17.5px] text-[#374151]">GUI Tutorial</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[16px] text-[#43688E]">
                      {systemSettings.tutorial === "Don't show on startup"
                        ? 'Disabled on startup'
                        : 'Enabled on startup'}
                    </span>
                    <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                  </div>
                </button>

                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">Welcome Screen</span>
                  <ToggleSwitch
                    checked={systemSettings.welcomeScreen}
                    label="Toggle Welcome Screen"
                    onChange={() =>
                      onUpdateSystemSettings({
                        welcomeScreen: !systemSettings.welcomeScreen,
                      })
                    }
                  />
                </div>
              </div>
            )}

            {/* 3. USER SETTINGS (Fig 4.27) */}
            {activeTab === 'user-settings' && (
              <div>
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftText(userName);
                      setEditingField((prev) => (prev === 'user' ? null : 'user'));
                    }}
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">User</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[16.5px] text-[#43688E]">{userName}</span>
                      <ChevronRight
                        className={`w-[18px] h-[18px] text-[#525860] transition-transform ${
                          editingField === 'user' ? 'rotate-90' : ''
                        }`}
                        strokeWidth={2.2}
                      />
                    </div>
                  </button>
                  {editingField === 'user' && (
                    <div className="px-6 py-2.5 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value)}
                        placeholder="Enter user name"
                        className="flex-1 max-w-[260px] px-3 py-1 text-sm bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSystemSettings({
                              userName: draftText.trim() || 'Fotona',
                            });
                            setEditingField(null);
                          }}
                          className="px-3 py-1 text-xs font-medium bg-[#2B5B84] text-white rounded"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="px-3 py-1 text-xs bg-white border border-slate-300 rounded text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">Edit Mode</span>
                  <ToggleSwitch
                    checked={editMode}
                    label="Toggle Edit Mode"
                    onChange={() =>
                      onUpdateSystemSettings({ editMode: !editMode })
                    }
                  />
                </div>

                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) =>
                        prev === 'delete-history' ? null : 'delete-history'
                      )
                    }
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">
                      Delete History Records
                    </span>
                    <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                  </button>
                  {editingField === 'delete-history' && (
                    <div className="px-6 py-3 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-700">
                        Clear stored procedure history and session title?
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSystemSettings({ sessionTitle: '' });
                            setEditingField(null);
                            flashNotice('History records cleared');
                          }}
                          className="px-3 py-1 text-xs font-medium bg-[#A81E24] text-white rounded"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="px-3 py-1 text-xs bg-white border border-slate-300 rounded text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">Auto Select</span>
                  <ToggleSwitch
                    checked={autoSelect}
                    label="Toggle Auto Select"
                    onChange={() =>
                      onUpdateSystemSettings({ autoSelect: !autoSelect })
                    }
                  />
                </div>
              </div>
            )}

            {/* 4. DEVICE SETTINGS (Fig 4.28 & Spray Settings submenu Fig 4.29) */}
            {activeTab === 'device-settings' && !inSpraySubmenu && (
              <div>
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftText(systemSettings.configurationCode);
                      setEditingField((prev) =>
                        prev === 'config-code' ? null : 'config-code'
                      );
                    }}
                    className="w-full h-[52px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">
                      Input Configuration Code
                    </span>
                    <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                  </button>
                  {editingField === 'config-code' && (
                    <div className="px-6 py-2.5 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value.toUpperCase())}
                        placeholder="Enter configuration code"
                        className="flex-1 max-w-[260px] px-3 py-1 text-sm font-mono-tabular bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSystemSettings({
                              configurationCode: draftText.trim(),
                            });
                            setEditingField(null);
                          }}
                          className="px-3 py-1 text-xs font-medium bg-[#2B5B84] text-white rounded"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="px-3 py-1 text-xs bg-white border border-slate-300 rounded text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftText(systemSettings.licenseCode);
                      setEditingField((prev) =>
                        prev === 'license-code' ? null : 'license-code'
                      );
                    }}
                    className="w-full h-[52px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">
                      Input License Code
                    </span>
                    <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                  </button>
                  {editingField === 'license-code' && (
                    <div className="px-6 py-2.5 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={draftText}
                        onChange={(e) => setDraftText(e.target.value.toUpperCase())}
                        placeholder="Enter license key"
                        className="flex-1 max-w-[260px] px-3 py-1 text-sm font-mono-tabular bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSystemSettings({
                              licenseCode: draftText.trim(),
                            });
                            setEditingField(null);
                          }}
                          className="px-3 py-1 text-xs font-medium bg-[#2B5B84] text-white rounded"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="px-3 py-1 text-xs bg-white border border-slate-300 rounded text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) =>
                        prev === 'timeouts' ? null : 'timeouts'
                      )
                    }
                    className="w-full h-[52px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">
                      System Timeouts
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-[16.5px] font-screen-tabular text-[#43688E]">
                        {systemSettings.standbyTimeout}
                        <span className="ml-2.5">{systemSettings.sleepTimeout}</span>
                      </span>
                      <ChevronRight
                        className={`w-[18px] h-[18px] text-[#525860] transition-transform ${
                          editingField === 'timeouts' ? 'rotate-90' : ''
                        }`}
                        strokeWidth={2.2}
                      />
                    </div>
                  </button>
                  {editingField === 'timeouts' && (
                    <div className="px-6 py-2.5 bg-[#E9EDF1] border-t border-[#D3D9DF] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-4 text-xs text-slate-700">
                        <label className="flex items-center gap-1.5">
                          <span>Ready to Standby:</span>
                          <select
                            value={systemSettings.standbyTimeout}
                            onChange={(e) =>
                              onUpdateSystemSettings({
                                standbyTimeout: e.target.value,
                              })
                            }
                            className="px-2 py-1 bg-white border border-slate-300 rounded"
                          >
                            <option value="1:00">1:00</option>
                            <option value="2:00">2:00</option>
                            <option value="5:00">5:00</option>
                            <option value="10:00">10:00</option>
                            <option value="---">---</option>
                          </select>
                        </label>
                        <label className="flex items-center gap-1.5">
                          <span>Standby to Low Power:</span>
                          <select
                            value={systemSettings.sleepTimeout}
                            onChange={(e) =>
                              onUpdateSystemSettings({
                                sleepTimeout: e.target.value,
                              })
                            }
                            className="px-2 py-1 bg-white border border-slate-300 rounded"
                          >
                            <option value="---">---</option>
                            <option value="5:00">5:00</option>
                            <option value="15:00">15:00</option>
                            <option value="30:00">30:00</option>
                          </select>
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingField(null)}
                        className="px-3 py-1 text-xs font-medium bg-[#2B5B84] text-white rounded"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSystemSettings({
                      liveTreatmentInfo: !liveTreatmentInfo,
                    })
                  }
                  className="w-full h-[52px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[17.5px] text-[#374151]">
                    Live Treatment Info
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[16.5px] text-[#43688E]">
                      {liveTreatmentInfo ? 'Enabled' : 'Disabled'}
                    </span>
                    <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const order = ['Sound 1', 'Sound 2', 'Sound 3', 'Sound 4'];
                    const next =
                      order[(order.indexOf(emissionSound) + 1) % order.length];
                    onUpdateSystemSettings({ emissionSound: next });
                  }}
                  className="w-full h-[52px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[17.5px] text-[#374151]">
                    Emission Sound
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[16.5px] text-[#43688E]">
                      {emissionSound}
                    </span>
                    <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setInSpraySubmenu(true)}
                  className="w-full h-[52px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[17.5px] text-[#374151]">
                    Spray Settings
                  </span>
                  <ChevronRight className="w-[18px] h-[18px] text-[#525860]" strokeWidth={2.2} />
                </button>
              </div>
            )}

            {/* 4b. DEVICE SETTINGS / SPRAY SETTINGS SUBMENU (Fig 4.29) */}
            {activeTab === 'device-settings' && inSpraySubmenu && (
              <div className="px-10 py-8 space-y-10">
                <div className="space-y-4">
                  <div className="text-[16.5px] font-medium text-[#374151]">
                    Spray Water Temperature:
                  </div>
                  <div className="flex items-center justify-center gap-8">
                    <button
                      type="button"
                      aria-label="Decrease spray water temperature"
                      onClick={() =>
                        onUpdateSystemSettings({
                          sprayWaterTempC: Math.max(0, sprayWaterTempC - 1),
                        })
                      }
                      className="w-[46px] h-[40px] rounded bg-[#DCDFE2] hover:bg-[#CFD3D7] border border-[#C3C7CC] flex items-center justify-center text-[#787F87] text-lg"
                    >
                      ▼
                    </button>
                    <span className="w-[110px] text-center text-[24px] font-screen-tabular text-[#1E242B]">
                      {sprayWaterTempC} °C
                    </span>
                    <button
                      type="button"
                      aria-label="Increase spray water temperature"
                      onClick={() =>
                        onUpdateSystemSettings({
                          sprayWaterTempC: Math.min(40, sprayWaterTempC + 1),
                        })
                      }
                      className="w-[46px] h-[40px] rounded bg-[#DCDFE2] hover:bg-[#CFD3D7] border border-[#C3C7CC] flex items-center justify-center text-[#787F87] text-lg"
                    >
                      ▲
                    </button>
                  </div>
                </div>

                <div className="border-t border-[#D3D9DF] pt-8 space-y-4">
                  <div className="text-[16.5px] font-medium text-[#374151]">
                    Spray Flow Offset:
                  </div>
                  <div className="flex items-center justify-center gap-8">
                    <button
                      type="button"
                      aria-label="Decrease spray flow offset"
                      onClick={() =>
                        onUpdateSystemSettings({
                          sprayFlowOffsetPct: Math.max(-50, sprayFlowOffsetPct - 5),
                        })
                      }
                      className="w-[46px] h-[40px] rounded bg-[#DCDFE2] hover:bg-[#CFD3D7] border border-[#C3C7CC] flex items-center justify-center text-[#787F87] text-lg"
                    >
                      ▼
                    </button>
                    <span className="w-[110px] text-center text-[24px] font-screen-tabular text-[#1E242B]">
                      {sprayFlowOffsetPct} %
                    </span>
                    <button
                      type="button"
                      aria-label="Increase spray flow offset"
                      onClick={() =>
                        onUpdateSystemSettings({
                          sprayFlowOffsetPct: Math.min(50, sprayFlowOffsetPct + 5),
                        })
                      }
                      className="w-[46px] h-[40px] rounded bg-[#DCDFE2] hover:bg-[#CFD3D7] border border-[#C3C7CC] flex items-center justify-center text-[#787F87] text-lg"
                    >
                      ▲
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 5. PULSE COUNTERS (Section 4.5.8.8) */}
            {activeTab === 'pulse-counters' && (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="px-4 py-3 bg-white border border-[#D3D9DF] rounded flex items-center justify-between">
                    <span className="text-[14px] text-[#4B5563]">
                      Session Pulse Count
                    </span>
                    <span className="text-[16px] font-screen-tabular font-medium text-[#43688E]">
                      {pulseCount.toLocaleString()}
                    </span>
                  </div>
                  <div className="px-4 py-3 bg-white border border-[#D3D9DF] rounded flex items-center justify-between">
                    <span className="text-[14px] text-[#4B5563]">
                      Session Energy
                    </span>
                    <span className="text-[16px] font-screen-tabular font-medium text-[#43688E]">
                      {cumulativeEnergyJ.toFixed(2)} J
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {PULSE_COUNTER_MODES.map((mode) => (
                    <div
                      key={mode}
                      className="px-3.5 py-2 bg-white border border-[#D3D9DF] rounded flex items-center justify-between text-[13px]"
                    >
                      <span className="text-[#374151] font-medium">{mode}</span>
                      <span className="font-screen-tabular text-[#43688E]">0</span>
                    </div>
                  ))}
                </div>

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onResetCounter();
                      flashNotice('Pulse counters reset');
                    }}
                    className="px-6 py-2 text-sm font-medium text-white bg-[#A81E24] hover:bg-[#8E181D] rounded transition-colors"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}

            {/* 6. SYSTEM LOGS (Fig 4.30) */}
            {activeTab === 'system-logs' && (
              <div>
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) =>
                        prev === 'error-log' ? null : 'error-log'
                      )
                    }
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">Error Log</span>
                    <ChevronRight
                      className={`w-[18px] h-[18px] text-[#525860] transition-transform ${
                        editingField === 'error-log' ? 'rotate-90' : ''
                      }`}
                      strokeWidth={2.2}
                    />
                  </button>
                  {editingField === 'error-log' && (
                    <div className="px-6 py-3 bg-[#E9EDF1] border-t border-[#D3D9DF] text-xs text-slate-600">
                      No errors recorded in the device log.
                    </div>
                  )}
                </div>

                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) =>
                        prev === 'self-test-log' ? null : 'self-test-log'
                      )
                    }
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[17.5px] text-[#374151]">
                      Self-Test Log
                    </span>
                    <ChevronRight
                      className={`w-[18px] h-[18px] text-[#525860] transition-transform ${
                        editingField === 'self-test-log' ? 'rotate-90' : ''
                      }`}
                      strokeWidth={2.2}
                    />
                  </button>
                  {editingField === 'self-test-log' && (
                    <div className="px-6 py-3 bg-[#E9EDF1] border-t border-[#D3D9DF] text-xs text-slate-700 space-y-1">
                      <div>Optical cavity check: OK</div>
                      <div>Air & water cooling check: OK</div>
                      <div>Interlock & footswitch check: OK</div>
                    </div>
                  )}
                </div>

                <div className="w-full h-[54px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between text-[#B3B9C0] cursor-not-allowed">
                  <span className="text-[17.5px]">Export Diagnostics Log</span>
                </div>
                <p className="px-6 pt-3 text-[11.5px] text-[#6B7280]">
                  Access to USB is restricted to Fotona authorized service personnel after removing the mechanical protection.
                </p>
              </div>
            )}

            {/* 7. EXPORT & IMPORT (Fig 4.31) */}
            {activeTab === 'export-import' && (
              <div>
                {[
                  { label: 'Export Favorites', enabled: false },
                  { label: 'Import Favorites', enabled: false },
                  { label: 'Export Procedures', enabled: true },
                  { label: 'Import Procedures', enabled: true },
                  { label: 'Export History', enabled: false },
                  { label: 'Import History', enabled: false },
                ].map((row) => (
                  <button
                    key={row.label}
                    type="button"
                    disabled={!row.enabled}
                    onClick={() => flashNotice(`${row.label} requires service USB media`)}
                    className={`w-full h-[50px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between text-left transition-colors ${
                      row.enabled
                        ? 'text-[#374151] hover:bg-[#ECEFF2]/70'
                        : 'text-[#B3B9C0] cursor-not-allowed'
                    }`}
                  >
                    <span className="text-[17px]">{row.label}</span>
                  </button>
                ))}
                <p className="px-6 pt-3 text-[11.5px] text-[#6B7280]">
                  Note: Access to USB is restricted to Fotona authorized service personnel after removing the mechanical protection.
                </p>
              </div>
            )}

            {/* 8. SOFTWARE INFO (Section 4.5.8.11) */}
            {activeTab === 'device-info' && (
              <div>
                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">System Model</span>
                  <span className="text-[16.5px] text-[#43688E]">
                    Fotona {activeModelProfile.name}
                  </span>
                </div>
                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">
                    Laser Wavelengths
                  </span>
                  <span className="text-[16.5px] font-screen-tabular text-[#43688E]">
                    Er:YAG 2940 nm / Nd:YAG 1064 nm
                  </span>
                </div>
                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">
                    Max Output Power
                  </span>
                  <span className="text-[16.5px] font-screen-tabular text-[#43688E]">
                    {activeModelProfile.maxPowerErW} W Er /{' '}
                    {activeModelProfile.maxPowerNdW} W Nd
                  </span>
                </div>
                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">
                    Configured Handpieces
                  </span>
                  <span className="text-[16.5px] font-screen-tabular text-[#43688E]">
                    {handpieceCount}
                  </span>
                </div>
                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">
                    Clinical Presets Loaded
                  </span>
                  <span className="text-[16.5px] font-screen-tabular text-[#43688E]">
                    {protocolCount}
                  </span>
                </div>
                <div className="h-[52px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[17.5px] text-[#374151]">
                    Manual Reference
                  </span>
                  <span className="text-[15.5px] font-screen-tabular text-[#43688E]">
                    118660 OM LW Max CE ENG 1
                  </span>
                </div>
              </div>
            )}
          </div>

          {noticeMessage && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-slate-900/90 text-white text-xs rounded shadow">
              {noticeMessage}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Dark Charcoal Pull-Up Handle Bar */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Close System Settings"
        title="Click or drag upward to close System Settings"
        onPointerDown={onBottomBarPointerDown}
        onPointerMove={onBottomBarPointerMove}
        onPointerUp={onBottomBarPointerUp}
        onPointerCancel={onBottomBarPointerCancel}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
            e.preventDefault();
            onClose();
          }
        }}
        className="h-[38px] bg-gradient-to-b from-[#5E6166] to-[#4A4D52] border-t border-[#404348] flex items-center justify-center cursor-pointer touch-none shrink-0 hover:from-[#686B70] hover:to-[#53565B] transition-colors"
      >
        <svg viewBox="0 0 110 14" className="w-[104px] h-[13px]" fill="none">
          <line
            x1="4"
            y1="10"
            x2="46"
            y2="10"
            stroke="#E5E7EB"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <polygon points="55,2 65,11 45,11" fill="#E5E7EB" />
          <line
            x1="64"
            y1="10"
            x2="106"
            y2="10"
            stroke="#E5E7EB"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};
