import React, { useRef, useState } from 'react';
import { ChevronRight, Lock, Unlock } from 'lucide-react';
import {
  LaserModelProfile,
  SystemSettings,
  SystemSettingsTab,
} from '../types/laser';

interface SystemSettingsOverlayProps {
  isOpen: boolean;
  dragProgressPx: number | null;
  activeModelProfile: LaserModelProfile;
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

const MENU_ITEMS: { id: SystemSettingsTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'device-maint', label: 'Device Maint.' },
  { id: 'user-settings', label: 'User Settings' },
  { id: 'device-settings', label: 'Device Settings' },
  { id: 'pulse-counters', label: 'Pulse Counters' },
  { id: 'system-logs', label: 'System Logs' },
  { id: 'export-import', label: 'Export & Import' },
  { id: 'device-info', label: 'Device Info' },
];

function renderSidebarIcon(id: SystemSettingsTab) {
  switch (id) {
    case 'general':
      return (
        <svg viewBox="0 0 20 20" className="w-[15px] h-[15px]" fill="none">
          <circle cx="10" cy="10" r="6.2" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="10" cy="10" r="2.3" fill="#FFFFFF" />
        </svg>
      );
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
  onChange: (nextValue: number) => void;
}

const RedSlider: React.FC<RedSliderProps> = ({ label, value, onChange }) => {
  const trackRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onChange(Math.round(ratio * 100));
  };

  return (
    <div className="flex items-center gap-6 shrink-0">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(Math.min(100, value + 5));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(Math.max(0, value - 5));
          }
        }}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic events
          }
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 0) return;
          updateFromClientX(e.clientX);
        }}
        className="relative w-[248px] h-7 flex items-center cursor-pointer select-none touch-none"
      >
        <div className="w-full h-[6px] rounded-full bg-[#C7CCD1] overflow-hidden">
          <div
            className="h-full bg-[#B31D24] rounded-full"
            style={{ width: `${value}%` }}
          />
        </div>
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full bg-[#B31D24] shadow-[0_1px_2px_rgba(0,0,0,0.3)] border border-[#92161B]"
          style={{ left: `${value}%` }}
        />
      </div>
      <span className="w-[48px] text-right text-[17.5px] font-screen-tabular text-[#43688E]">
        {value}%
      </span>
    </div>
  );
};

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

export const SystemSettingsOverlay: React.FC<SystemSettingsOverlayProps> = ({
  isOpen,
  dragProgressPx,
  activeModelProfile,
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
  const [editingField, setEditingField] = useState<
    'date' | 'time' | 'config-code' | 'license-code' | 'timeouts' | null
  >(null);
  const [codeDraft, setCodeDraft] = useState('');

  const isDragging = dragProgressPx !== null;
  const translateYPx = isDragging ? dragProgressPx - 640 : isOpen ? 0 : -640;
  const isVisible = isOpen || isDragging;

  const activeMenuItem = MENU_ITEMS.find((m) => m.id === activeTab) ?? MENU_ITEMS[0];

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
      {/* Main Split Settings Body */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Navigation Rail (~288px) */}
        <nav
          aria-label="System Settings Sections"
          className="w-[288px] bg-[#ECEEF0] border-r border-[#C9D0D6] pt-4 pb-3 flex flex-col shrink-0 overflow-y-auto"
        >
          {MENU_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setEditingField(null);
                }}
                className={`h-[50px] px-7 flex items-center gap-5 text-left transition-colors ${
                  active
                    ? 'bg-[#E1E5E9] text-[#1F252B] font-medium'
                    : 'text-[#3E4348] hover:bg-[#E5E8EC]'
                }`}
              >
                <span className="w-[27px] h-[27px] rounded-full shrink-0 flex items-center justify-center bg-gradient-to-b from-[#9D2024] via-[#85161A] to-[#6B0F13] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_1px_2px_rgba(0,0,0,0.22)]">
                  {renderSidebarIcon(item.id)}
                </span>
                <span className="text-[18.5px] leading-none tracking-[-0.01em] whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Detail Panel */}
        <div className="flex-1 min-w-0 bg-[#F4F6F7] flex flex-col">
          {/* Top Header Row */}
          <div className="h-[56px] border-b border-[#C5CCD3] pl-[60px] pr-6 flex items-center justify-between shrink-0">
            <h2 className="text-[21px] font-normal text-[#374151] tracking-[-0.01em]">
              {activeMenuItem.label}
            </h2>
            <button
              type="button"
              onClick={() =>
                onUpdateSystemSettings({ isLocked: !systemSettings.isLocked })
              }
              title={
                systemSettings.isLocked
                  ? 'Service Lock Active — click to unlock'
                  : 'Unlocked — click to lock service settings'
              }
              aria-label={
                systemSettings.isLocked
                  ? 'Unlock service settings'
                  : 'Lock service settings'
              }
              className={`p-2 rounded transition-colors ${
                systemSettings.isLocked
                  ? 'text-[#374151] hover:bg-slate-200/70'
                  : 'text-[#2B5B84] hover:bg-sky-50'
              }`}
            >
              {systemSettings.isLocked ? (
                <Lock className="w-[22px] h-[22px]" strokeWidth={2} />
              ) : (
                <Unlock className="w-[22px] h-[22px]" strokeWidth={2} />
              )}
            </button>
          </div>

          {/* Section Content */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            {activeTab === 'general' ? (
              <div>
                {/* Row 1: Date */}
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) => (prev === 'date' ? null : 'date'))
                    }
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[18px] font-normal text-[#374151]">
                      Date
                    </span>
                    <div className="flex items-center gap-3.5">
                      <span className="text-[17.5px] font-screen-tabular text-[#43688E]">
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
                    <div className="px-6 py-3 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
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
                        className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            const mm = String(now.getMonth() + 1).padStart(2, '0');
                            const dd = String(now.getDate()).padStart(2, '0');
                            const yyyy = now.getFullYear();
                            onUpdateSystemSettings({
                              dateStr: `${mm}/${dd}/${yyyy}`,
                            });
                          }}
                          className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                        >
                          Set Today
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="px-3 py-1.5 text-xs font-medium bg-[#2B5B84] text-white rounded hover:bg-[#1E4466]"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 2: Time */}
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) => (prev === 'time' ? null : 'time'))
                    }
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[18px] font-normal text-[#374151]">
                      Time
                    </span>
                    <div className="flex items-center gap-3.5">
                      <span className="text-[17.5px] font-screen-tabular text-[#43688E]">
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
                    <div className="px-6 py-3 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <input
                        type="time"
                        value={systemSettings.timeStr}
                        onChange={(e) => {
                          if (e.target.value) {
                            onUpdateSystemSettings({ timeStr: e.target.value });
                          }
                        }}
                        className="px-3 py-1.5 text-sm bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            const hh = String(now.getHours()).padStart(2, '0');
                            const min = String(now.getMinutes()).padStart(2, '0');
                            onUpdateSystemSettings({ timeStr: `${hh}:${min}` });
                          }}
                          className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                        >
                          Set Current Time
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="px-3 py-1.5 text-xs font-medium bg-[#2B5B84] text-white rounded hover:bg-[#1E4466]"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 3: Sound Volume */}
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between gap-4">
                  <span className="text-[18px] font-normal text-[#374151]">
                    Sound Volume
                  </span>
                  <RedSlider
                    label="Sound Volume"
                    value={systemSettings.soundVolume}
                    onChange={(soundVolume) =>
                      onUpdateSystemSettings({ soundVolume })
                    }
                  />
                </div>

                {/* Row 4: Brightness */}
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between gap-4">
                  <span className="text-[18px] font-normal text-[#374151]">
                    Brightness
                  </span>
                  <RedSlider
                    label="Brightness"
                    value={systemSettings.brightness}
                    onChange={(brightness) =>
                      onUpdateSystemSettings({ brightness })
                    }
                  />
                </div>

                {/* Row 5: System Presentation Video */}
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
                  className="w-full h-[54px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[18px] font-normal text-[#374151]">
                    {activeModelProfile.name} Presentation Video
                  </span>
                  <div className="flex items-center gap-3.5">
                    <span className="text-[17.5px] text-[#43688E]">
                      {systemSettings.presentationVideo}
                    </span>
                    <ChevronRight
                      className="w-[18px] h-[18px] text-[#525860]"
                      strokeWidth={2.2}
                    />
                  </div>
                </button>

                {/* Row 6: System Tutorial */}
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
                  className="w-full h-[54px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[18px] font-normal text-[#374151]">
                    {activeModelProfile.name} Tutorial
                  </span>
                  <div className="flex items-center gap-3.5">
                    <span className="text-[17.5px] text-[#43688E]">
                      {systemSettings.tutorial}
                    </span>
                    <ChevronRight
                      className="w-[18px] h-[18px] text-[#525860]"
                      strokeWidth={2.2}
                    />
                  </div>
                </button>

                {/* Row 7: System Welcome Screen */}
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] font-normal text-[#374151]">
                    {activeModelProfile.name} Welcome Screen
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={systemSettings.welcomeScreen}
                    aria-label={`Toggle ${activeModelProfile.name} Welcome Screen`}
                    onClick={() =>
                      onUpdateSystemSettings({
                        welcomeScreen: !systemSettings.welcomeScreen,
                      })
                    }
                    className="relative w-[48px] h-[22px] rounded-full bg-[#C8CCD1] border border-[#B3B8BE] transition-colors focus:outline-none"
                  >
                    <span
                      className={`absolute top-1/2 -translate-y-1/2 w-[20px] h-[20px] rounded-full shadow-sm transition-transform duration-150 ${
                        systemSettings.welcomeScreen
                          ? 'translate-x-[27px] left-0 bg-[#A81E24]'
                          : 'translate-x-[1px] left-0 bg-[#7A8189]'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ) : activeTab === 'device-settings' ? (
              <div>
                {/* Row 1: Input Configuration Code */}
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() => {
                      if (editingField === 'config-code') {
                        setEditingField(null);
                      } else {
                        setCodeDraft(systemSettings.configurationCode);
                        setEditingField('config-code');
                      }
                    }}
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[18px] font-normal text-[#374151]">
                      Input Configuration Code
                    </span>
                    <div className="flex items-center gap-3.5">
                      {systemSettings.configurationCode && (
                        <span className="text-[16px] font-screen-tabular text-[#43688E]">
                          {systemSettings.configurationCode}
                        </span>
                      )}
                      <ChevronRight
                        className={`w-[18px] h-[18px] text-[#525860] transition-transform ${
                          editingField === 'config-code' ? 'rotate-90' : ''
                        }`}
                        strokeWidth={2.2}
                      />
                    </div>
                  </button>
                  {editingField === 'config-code' && (
                    <div className="px-6 py-3 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={codeDraft}
                        onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                        placeholder="Enter configuration code"
                        className="flex-1 max-w-[280px] px-3 py-1.5 text-sm font-mono-tabular bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSystemSettings({ configurationCode: codeDraft.trim() });
                            setEditingField(null);
                          }}
                          className="px-3.5 py-1.5 text-xs font-medium bg-[#2B5B84] text-white rounded hover:bg-[#1E4466]"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 2: Input License Code */}
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() => {
                      if (editingField === 'license-code') {
                        setEditingField(null);
                      } else {
                        setCodeDraft(systemSettings.licenseCode);
                        setEditingField('license-code');
                      }
                    }}
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[18px] font-normal text-[#374151]">
                      Input License Code
                    </span>
                    <div className="flex items-center gap-3.5">
                      {systemSettings.licenseCode && (
                        <span className="text-[16px] font-screen-tabular text-[#43688E]">
                          {systemSettings.licenseCode}
                        </span>
                      )}
                      <ChevronRight
                        className={`w-[18px] h-[18px] text-[#525860] transition-transform ${
                          editingField === 'license-code' ? 'rotate-90' : ''
                        }`}
                        strokeWidth={2.2}
                      />
                    </div>
                  </button>
                  {editingField === 'license-code' && (
                    <div className="px-6 py-3 bg-[#E9EDF1] border-t border-[#D3D9DF] flex items-center justify-between gap-3">
                      <input
                        type="text"
                        value={codeDraft}
                        onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                        placeholder="Enter license key"
                        className="flex-1 max-w-[280px] px-3 py-1.5 text-sm font-mono-tabular bg-white border border-slate-300 rounded text-slate-800"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSystemSettings({ licenseCode: codeDraft.trim() });
                            setEditingField(null);
                          }}
                          className="px-3.5 py-1.5 text-xs font-medium bg-[#2B5B84] text-white rounded hover:bg-[#1E4466]"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingField(null)}
                          className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Row 3: Erbium Pointer Intensity */}
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between gap-4">
                  <span className="text-[18px] font-normal text-[#374151]">
                    Erbium Pointer Intensity
                  </span>
                  <RedSlider
                    label="Erbium Pointer Intensity"
                    value={systemSettings.erbiumPointerIntensity}
                    onChange={(erbiumPointerIntensity) =>
                      onUpdateSystemSettings({ erbiumPointerIntensity })
                    }
                  />
                </div>

                {/* Row 4: Erbium Display Mode */}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSystemSettings({
                      erbiumDisplayMode:
                        systemSettings.erbiumDisplayMode === 'Display Power'
                          ? 'Display Energy'
                          : 'Display Power',
                    })
                  }
                  className="w-full h-[54px] border-b border-[#C5CCD3] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                >
                  <span className="text-[18px] font-normal text-[#374151]">
                    Erbium Display Mode
                  </span>
                  <div className="flex items-center gap-3.5">
                    <span className="text-[17.5px] text-[#43688E]">
                      {systemSettings.erbiumDisplayMode}
                    </span>
                    <ChevronRight
                      className="w-[18px] h-[18px] text-[#525860]"
                      strokeWidth={2.2}
                    />
                  </div>
                </button>

                {/* Row 5: System Timeouts */}
                <div className="border-b border-[#C5CCD3]">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingField((prev) =>
                        prev === 'timeouts' ? null : 'timeouts'
                      )
                    }
                    className="w-full h-[54px] pl-6 pr-5 flex items-center justify-between hover:bg-[#ECEFF2]/70 transition-colors"
                  >
                    <span className="text-[18px] font-normal text-[#374151]">
                      System Timeouts
                    </span>
                    <div className="flex items-center gap-3.5">
                      <span className="text-[17.5px] font-screen-tabular text-[#43688E] tracking-wide">
                        {systemSettings.standbyTimeout}{'   '}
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
                    <div className="px-6 py-3 bg-[#E9EDF1] border-t border-[#D3D9DF] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-4 text-xs text-slate-700">
                        <label className="flex items-center gap-2">
                          <span>Standby:</span>
                          <select
                            value={systemSettings.standbyTimeout}
                            onChange={(e) =>
                              onUpdateSystemSettings({ standbyTimeout: e.target.value })
                            }
                            className="px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-800"
                          >
                            <option value="1:00">1:00</option>
                            <option value="2:00">2:00</option>
                            <option value="5:00">5:00</option>
                            <option value="10:00">10:00</option>
                            <option value="---">---</option>
                          </select>
                        </label>
                        <label className="flex items-center gap-2">
                          <span>Sleep:</span>
                          <select
                            value={systemSettings.sleepTimeout}
                            onChange={(e) =>
                              onUpdateSystemSettings({ sleepTimeout: e.target.value })
                            }
                            className="px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-800"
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
                        className="px-3 py-1.5 text-xs font-medium bg-[#2B5B84] text-white rounded hover:bg-[#1E4466]"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : activeTab === 'pulse-counters' ? (
              <div>
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] text-[#374151]">Session Pulse Count</span>
                  <span className="text-[17.5px] font-screen-tabular text-[#43688E]">
                    {pulseCount.toLocaleString()} pulses
                  </span>
                </div>
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] text-[#374151]">Session Delivered Energy</span>
                  <span className="text-[17.5px] font-screen-tabular text-[#43688E]">
                    {cumulativeEnergyJ.toFixed(2)} J
                  </span>
                </div>
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] text-[#374151]">Reset Session Counter</span>
                  <button
                    type="button"
                    onClick={onResetCounter}
                    className="px-4 py-1.5 text-sm font-medium text-white bg-[#A81E24] hover:bg-[#8E181D] rounded transition-colors"
                  >
                    Reset to 0
                  </button>
                </div>
              </div>
            ) : activeTab === 'device-info' ? (
              <div>
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] text-[#374151]">System Model</span>
                  <span className="text-[17.5px] text-[#43688E]">
                    Fotona {activeModelProfile.name}
                  </span>
                </div>
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] text-[#374151]">Laser Wavelengths</span>
                  <span className="text-[17.5px] font-screen-tabular text-[#43688E]">
                    {activeModelProfile.wavelengths.includes('Nd:YAG')
                      ? 'Er:YAG 2940 nm / Nd:YAG 1064 nm'
                      : 'Er:YAG 2940 nm'}
                  </span>
                </div>
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] text-[#374151]">Max Output Power</span>
                  <span className="text-[17.5px] font-screen-tabular text-[#43688E]">
                    {activeModelProfile.wavelengths.includes('Nd:YAG')
                      ? `${activeModelProfile.maxPowerErW} W Er / ${activeModelProfile.maxPowerNdW} W Nd`
                      : `${activeModelProfile.maxPowerErW} W Er:YAG`}
                  </span>
                </div>
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] text-[#374151]">Configured Handpieces</span>
                  <span className="text-[17.5px] font-screen-tabular text-[#43688E]">
                    {handpieceCount}
                  </span>
                </div>
                <div className="h-[54px] border-b border-[#C5CCD3] pl-6 pr-6 flex items-center justify-between">
                  <span className="text-[18px] text-[#374151]">Clinical Presets Loaded</span>
                  <span className="text-[17.5px] font-screen-tabular text-[#43688E]">
                    {protocolCount}
                  </span>
                </div>
              </div>
            ) : (
              <div className="px-6 py-8">
                <div className="border border-[#CFD6DC] bg-white/75 rounded p-5 text-[#4B5563]">
                  <div className="text-[17px] font-medium text-[#374151]">
                    {activeMenuItem.label}
                  </div>
                  <p className="text-[14.5px] text-[#6B7280] mt-1.5 leading-relaxed">
                    {systemSettings.isLocked
                      ? 'Service controls in this section are protected by the service lock icon in the top-right corner.'
                      : 'Section unlocked and ready for hardware sub-screen details.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Dark Charcoal Pull-Up Handle Bar matching Hardware Screenshot */}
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
        className="h-[40px] bg-gradient-to-b from-[#5E6166] to-[#4A4D52] border-t border-[#404348] flex items-center justify-center cursor-pointer touch-none shrink-0 hover:from-[#686B70] hover:to-[#53565B] transition-colors"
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
