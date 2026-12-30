import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Cog,
  FileText,
  Info,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GuiAssetOverrides } from '../data/guiAssets';
import { AndroidPowerScreen } from '../components/AndroidPowerScreen';
import { PulseModeIcon, SpecialtyIcon } from '../components/LightWalkerIcons';
import { FotonaWelcomeBackdrop } from '../components/FotonaWelcomeBackdrop';
import { MAX_CUSTOM_ICON_URLS } from '../max/MaxIcons';
import { SelectHandpieceDialog } from '../classic/SelectHandpieceDialog';
import { CLASSIC_ASSET_DEFAULT_PATHS } from '../classic/assets';
import { ProtocolCategory } from '../types/laser';
import { BlackGloveHand, GloveRipple } from './BlackGloveHand';
import { DemoAudioEngine } from './demoAudioEngine';

const TOTAL_MS = 28000;

interface ChapterMeta {
  id: string;
  label: string;
  startMs: number;
  endMs: number;
  badge: string;
  caption: string;
}

const CHAPTERS: ChapterMeta[] = [
  {
    id: 'intro',
    label: 'Intro',
    startMs: 0,
    endMs: 3000,
    badge: 'Fotona Simulator',
    caption: 'Interactive training across all 4 clinical laser platforms',
  },
  {
    id: 'skypulse',
    label: 'SkyPulse®',
    startMs: 3000,
    endMs: 9000,
    badge: 'SkyPulse®',
    caption: 'Boot splash, "S" pattern lock & clinical categories',
  },
  {
    id: 'lw2',
    label: 'LW II',
    startMs: 9000,
    endMs: 15000,
    badge: 'LightWalker II',
    caption: 'Touch dials, preset treatments & OTPS Service Mode',
  },
  {
    id: 'lwmax',
    label: 'LW Max',
    startMs: 15000,
    endMs: 21000,
    badge: 'LightWalker Max',
    caption: 'Aesthetics & Dentistry suite with pulse waveform modes',
  },
  {
    id: 'lwne',
    label: 'LW NE',
    startMs: 21000,
    endMs: 26000,
    badge: 'LightWalker NE',
    caption: 'Windows Classic GUI & quick handpiece selector',
  },
  {
    id: 'outro',
    label: 'Outro',
    startMs: 26000,
    endMs: 28000,
    badge: 'Ready to Train',
    caption: '4 Platforms · 1 Simulator · Instant Hands-On Demos',
  },
];

// Pattern lock coordinates mapped directly to the 1024×600 centered card
const PATTERN_NODES = Array.from({ length: 9 }, (_, i) => {
  const row = Math.floor(i / 3);
  const col = i % 3;
  return {
    cx: 36 + col * 76,
    cy: 36 + row * 76,
    stageX: 512 - 112 + 36 + col * 76,
    stageY: 300 - 112 + 24 + 36 + row * 76,
  };
});

// Classic "S" pattern sequence: top-right → bottom-left
const S_PATTERN = [2, 1, 0, 3, 4, 5, 8, 7, 6];

interface HandPose {
  x: number;
  y: number;
  isPressing: boolean;
  visible: boolean;
}

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function interpolateWaypoints(
  ms: number,
  points: Array<{ t: number; x: number; y: number; press?: boolean }>
): HandPose {
  if (points.length === 0) {
    return { x: 860, y: 520, isPressing: false, visible: false };
  }
  if (ms <= points[0].t) {
    return {
      x: points[0].x,
      y: points[0].y,
      isPressing: Boolean(points[0].press),
      visible: true,
    };
  }
  const last = points[points.length - 1];
  if (ms >= last.t) {
    return {
      x: last.x,
      y: last.y,
      isPressing: Boolean(last.press),
      visible: true,
    };
  }
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (ms >= a.t && ms <= b.t) {
      const u = easeInOut((ms - a.t) / Math.max(1, b.t - a.t));
      return {
        x: lerp(a.x, b.x, u),
        y: lerp(a.y, b.y, u),
        isPressing: Boolean(a.press && u < 0.85) || Boolean(b.press && u > 0.65),
        visible: true,
      };
    }
  }
  return { x: last.x, y: last.y, isPressing: false, visible: true };
}

interface TimedCue {
  id: string;
  atMs: number;
  x: number;
  y: number;
  kind: 'tap' | 'unlock';
  color?: string;
}

const SOUND_CUES: TimedCue[] = [
  { id: 'sp-start', atMs: 5050, x: PATTERN_NODES[2].stageX, y: PATTERN_NODES[2].stageY, kind: 'tap', color: '#EF4444' },
  { id: 'sp-unlock', atMs: 7100, x: PATTERN_NODES[6].stageX, y: PATTERN_NODES[6].stageY, kind: 'unlock', color: '#22C55E' },
  { id: 'lw2-cat', atMs: 10200, x: 118, y: 175, kind: 'tap', color: '#22C55E' },
  { id: 'lw2-dial', atMs: 12100, x: 512, y: 310, kind: 'tap', color: '#22C55E' },
  { id: 'lw2-svc', atMs: 13650, x: 110, y: 195, kind: 'tap', color: '#22C55E' },
  { id: 'max-dom', atMs: 15900, x: 430, y: 92, kind: 'tap', color: '#22C55E' },
  { id: 'max-tile', atMs: 16900, x: 118, y: 205, kind: 'tap', color: '#22C55E' },
  { id: 'max-pulse', atMs: 18750, x: 960, y: 90, kind: 'tap', color: '#22C55E' },
  { id: 'ne-on', atMs: 22350, x: 855, y: 458, kind: 'tap', color: '#22C55E' },
  { id: 'ne-hp', atMs: 24100, x: 745, y: 125, kind: 'tap', color: '#22C55E' },
];

const formatTime = (ms: number) => {
  const sec = Math.min(28, Math.max(0, Math.floor(ms / 1000)));
  return `0:${sec.toString().padStart(2, '0')}`;
};

interface VideoPresentationModalProps {
  isOpen: boolean;
  guiAssets: GuiAssetOverrides;
  onClose: () => void;
}

const LW_CATEGORIES: ProtocolCategory[] = [
  'CONSERVATIVE',
  'DESENSITIZATION',
  'PERIODONTICS',
  'ENDODONTICS',
  'ORAL SURGERY',
  'IMPLANTOLOGY',
];

const MAX_AES_TILES = [
  { id: 'resurfacing', label: 'Resurfacing', key: 'resurfacing' as const },
  { id: 'benign', label: 'Benign Lesions', key: 'benign-lesions' as const },
  { id: 'acne', label: 'Active Acne', key: 'active-acne' as const },
  { id: 'hair', label: 'Hair Removal', key: 'hair-removal' as const },
  { id: 'wrinkles', label: 'Wrinkles', key: 'wrinkles' as const },
  { id: 'pain', label: 'Pain Relief', key: 'pain-relief' as const },
];

const MAX_DENT_TILES = [
  { id: 'hard', label: 'Hard Tissue', key: 'hard-tissue' as const },
  { id: 'soft', label: 'Soft Tissue', key: 'soft-tissue-perio' as const },
  { id: 'oral', label: 'Oral Surgery', key: 'oral-surgery' as const },
  { id: 'expert', label: 'Expert', key: 'expert' as const },
  { id: 'pain', label: 'Pain Relief', key: 'pain-relief' as const },
  { id: 'ndyag', label: 'Nd:YAG Surg.', key: 'ndyag-surgery' as const },
];

export const VideoPresentationModal: React.FC<VideoPresentationModalProps> = ({
  isOpen,
  guiAssets,
  onClose,
}) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [ripples, setRipples] = useState<GloveRipple[]>([]);
  const [stageScale, setStageScale] = useState(1);

  const stageHostRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<DemoAudioEngine | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const firedCuesRef = useRef<Set<string>>(new Set());
  const rippleIdRef = useRef(1);
  const fadeTriggeredRef = useRef(false);

  // Manage audio lifecycle
  useEffect(() => {
    if (!isOpen) return;
    const engine = new DemoAudioEngine();
    audioRef.current = engine;
    firedCuesRef.current = new Set();
    fadeTriggeredRef.current = false;
    setElapsedMs(0);
    setIsPlaying(true);
    setRipples([]);
    engine.setMuted(isMuted);
    engine.start(0);

    return () => {
      engine.dispose();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Keep mute in sync
  useEffect(() => {
    audioRef.current?.setMuted(isMuted);
  }, [isMuted]);

  // Esc to close
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Responsive stage scaling for 1024×600 glass viewport
  useEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const el = stageHostRef.current;
      if (!el) return;
      const sx = el.clientWidth / 1024;
      const sy = el.clientHeight / 600;
      setStageScale(Math.max(0.25, Math.min(sx, sy)));
    };
    update();
    const ro = new ResizeObserver(update);
    if (stageHostRef.current) ro.observe(stageHostRef.current);
    return () => ro.disconnect();
  }, [isOpen]);

  // Main 28-second animation loop
  useEffect(() => {
    if (!isOpen) return;
    if (!isPlaying) {
      audioRef.current?.pause();
      lastFrameRef.current = null;
      return;
    }

    audioRef.current?.start(elapsedMs / 1000);
    lastFrameRef.current = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(80, now - (lastFrameRef.current ?? now));
      lastFrameRef.current = now;
      setElapsedMs((prev) => {
        const next = prev + dt;
        if (!fadeTriggeredRef.current && next >= TOTAL_MS - 1800) {
          fadeTriggeredRef.current = true;
          audioRef.current?.fadeOut(1.6);
        }
        // Fire synchronized tap SFX + ripple waves
        for (const cue of SOUND_CUES) {
          if (
            next >= cue.atMs &&
            prev < cue.atMs + 120 &&
            !firedCuesRef.current.has(cue.id)
          ) {
            firedCuesRef.current.add(cue.id);
            if (cue.kind === 'unlock') {
              audioRef.current?.playUnlockChime();
            } else {
              audioRef.current?.playTapSound(920 + (cue.atMs % 3) * 60);
            }
            const rid = rippleIdRef.current++;
            setRipples((r) => [
              ...r.slice(-5),
              { id: rid, x: cue.x, y: cue.y, color: cue.color },
            ]);
            window.setTimeout(() => {
              setRipples((r) => r.filter((item) => item.id !== rid));
            }, 680);
          }
        }
        if (next >= TOTAL_MS) {
          setIsPlaying(false);
          return TOTAL_MS;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isPlaying]);

  const jumpTo = (targetMs: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_MS, targetMs));
    setElapsedMs(clamped);
    setRipples([]);
    fadeTriggeredRef.current = clamped >= TOTAL_MS - 1800;
    firedCuesRef.current = new Set(
      SOUND_CUES.filter((c) => c.atMs <= clamped).map((c) => c.id)
    );
    audioRef.current?.syncStep(clamped / 1000);
    if (!isPlaying && clamped < TOTAL_MS) {
      setIsPlaying(true);
    }
  };

  const handleRestart = () => {
    firedCuesRef.current = new Set();
    fadeTriggeredRef.current = false;
    setRipples([]);
    setElapsedMs(0);
    setIsPlaying(true);
    audioRef.current?.start(0);
  };

  const activeChapter = useMemo(() => {
    return (
      CHAPTERS.find((c) => elapsedMs >= c.startMs && elapsedMs < c.endMs) ??
      CHAPTERS[CHAPTERS.length - 1]
    );
  }, [elapsedMs]);

  // Compute gloved hand trajectory across all scenes
  const handPose: HandPose = useMemo(() => {
    // Intro & Outro & SkyPulse Initializing: keep hand gracefully hidden
    if (elapsedMs < 4600 || elapsedMs >= 26000) {
      return { x: 860, y: 560, isPressing: false, visible: false };
    }

    // Scene 1: SkyPulse® red "S" pattern drag (4.6s–7.6s)
    if (elapsedMs < 9000) {
      const patternPts = [
        { t: 4600, x: 760, y: 460, press: false },
        { t: 5050, x: PATTERN_NODES[2].stageX, y: PATTERN_NODES[2].stageY, press: true },
        { t: 5300, x: PATTERN_NODES[1].stageX, y: PATTERN_NODES[1].stageY, press: true },
        { t: 5550, x: PATTERN_NODES[0].stageX, y: PATTERN_NODES[0].stageY, press: true },
        { t: 5800, x: PATTERN_NODES[3].stageX, y: PATTERN_NODES[3].stageY, press: true },
        { t: 6050, x: PATTERN_NODES[4].stageX, y: PATTERN_NODES[4].stageY, press: true },
        { t: 6300, x: PATTERN_NODES[5].stageX, y: PATTERN_NODES[5].stageY, press: true },
        { t: 6550, x: PATTERN_NODES[8].stageX, y: PATTERN_NODES[8].stageY, press: true },
        { t: 6800, x: PATTERN_NODES[7].stageX, y: PATTERN_NODES[7].stageY, press: true },
        { t: 7050, x: PATTERN_NODES[6].stageX, y: PATTERN_NODES[6].stageY, press: true },
        { t: 7500, x: 710, y: 470, press: false },
        { t: 9000, x: 710, y: 470, press: false },
      ];
      return interpolateWaypoints(elapsedMs, patternPts);
    }

    // Scene 2: LightWalker II (9s–15s)
    if (elapsedMs < 15000) {
      return interpolateWaypoints(elapsedMs, [
        { t: 9000, x: 340, y: 410, press: false },
        { t: 10050, x: 118, y: 175, press: false },
        { t: 10300, x: 118, y: 175, press: true },
        { t: 11300, x: 512, y: 310, press: false },
        { t: 12000, x: 512, y: 310, press: false },
        { t: 12250, x: 512, y: 310, press: true },
        { t: 13000, x: 110, y: 195, press: false },
        { t: 13650, x: 110, y: 195, press: true },
        { t: 14900, x: 420, y: 390, press: false },
      ]);
    }

    // Scene 3: LightWalker Max (15s–21s)
    if (elapsedMs < 21000) {
      return interpolateWaypoints(elapsedMs, [
        { t: 15000, x: 590, y: 390, press: false },
        { t: 15800, x: 430, y: 92, press: false },
        { t: 16050, x: 430, y: 92, press: true },
        { t: 16800, x: 118, y: 205, press: false },
        { t: 17050, x: 118, y: 205, press: true },
        { t: 18500, x: 960, y: 90, press: false },
        { t: 18900, x: 960, y: 90, press: true },
        { t: 20900, x: 800, y: 380, press: false },
      ]);
    }

    // Scene 4: LightWalker NE (21s–26s)
    return interpolateWaypoints(elapsedMs, [
      { t: 21000, x: 760, y: 490, press: false },
      { t: 22200, x: 855, y: 458, press: false },
      { t: 22500, x: 855, y: 458, press: true },
      { t: 23900, x: 745, y: 125, press: false },
      { t: 24250, x: 745, y: 125, press: true },
      { t: 25900, x: 640, y: 420, press: false },
    ]);
  }, [elapsedMs]);

  // Compute live drawn S pattern nodes during SkyPulse scene
  const drawnPatternCount = useMemo(() => {
    if (elapsedMs < 5050 || elapsedMs >= 7500) return 0;
    const progress = (elapsedMs - 5050) / 2000;
    return Math.min(S_PATTERN.length, Math.max(1, Math.floor(progress * S_PATTERN.length) + 1));
  }, [elapsedMs]);

  const patternUnlocked = elapsedMs >= 7100 && elapsedMs < 7550;

  if (!isOpen) return null;

  const renderCategoryCircle = (cat: ProtocolCategory, size = 112) => {
    const customUrl = guiAssets.categoryIcons[cat];
    if (customUrl) {
      return (
        <img
          src={customUrl}
          alt={cat}
          style={{ width: size, height: size }}
          className="rounded-full object-contain scale-[1.12] shrink-0"
        />
      );
    }
    return <SpecialtyIcon category={cat} size={size} />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="App Video Presentation"
      className="fixed inset-0 z-[100] bg-[#07090D] flex flex-col items-center justify-between px-4 py-4 sm:py-6 select-none overflow-hidden"
    >
      {/* Top minimal chrome */}
      <div className="w-full max-w-[1160px] flex items-center justify-between text-white/90 shrink-0">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] animate-pulse" />
          <span className="text-sm font-semibold tracking-wide">
            Fotona Laser Simulator — Video Presentation
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video presentation"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>Exit Demo</span>
        </button>
      </div>

      {/* Center Cinema Stage (Bezel wrapping scaled 1024×600 glass viewport) */}
      <div className="flex-1 min-h-0 w-full max-w-[1080px] flex items-center justify-center py-3">
        <div className="w-full bg-[#1C1F24] rounded-2xl border border-[#343942] p-3 sm:p-4 shadow-[0_24px_80px_rgba(0,0,0,0.75)] flex flex-col gap-2">
          {/* Embossed Bezel Branding */}
          <div className="flex items-center justify-between px-2 text-[11px] text-slate-400">
            <span className="font-medium tracking-wide uppercase">
              {activeChapter.badge}
            </span>
            <span className="text-sm font-bold tracking-tight text-slate-300">
              Fotona<sup className="text-[#DC2626] ml-0.5">•</sup>
            </span>
            <span className="font-mono-tabular text-[11px] text-slate-500">
              {formatTime(elapsedMs)} / 0:28
            </span>
          </div>

          {/* 16:10 Scaled Glass Viewport */}
          <div
            ref={stageHostRef}
            className="relative w-full aspect-[1024/600] rounded-lg overflow-hidden bg-[#050608] border border-black"
          >
            <div
              style={{
                width: 1024,
                height: 600,
                transform: `scale(${stageScale})`,
                transformOrigin: 'top left',
              }}
              className="absolute top-0 left-0 overflow-hidden bg-[#F4F6F8]"
            >
              {/* ============ INTRO CARD (0–3s) ============ */}
              {elapsedMs < 3000 && (
                <div className="absolute inset-0 bg-[#07090D] flex flex-col items-center justify-center text-center px-12">
                  <div className="w-14 h-1 rounded-full bg-[#DC2626] mb-6" />
                  <h2 className="text-[48px] font-semibold tracking-tight text-white leading-tight">
                    Fotona Laser Simulator
                  </h2>
                  <p className="mt-3 text-[22px] text-slate-300 font-normal tracking-wide">
                    SkyPulse® · LightWalker II · LightWalker Max · LightWalker NE
                  </p>
                  <div className="mt-8 text-[14px] uppercase tracking-[0.25em] text-slate-500">
                    Interactive Clinical Training Platform
                  </div>
                </div>
              )}

              {/* ============ SKYPULSE (3–9s) ============ */}
              {elapsedMs >= 3000 && elapsedMs < 4700 && (
                <AndroidPowerScreen modelTitle="SkyPulse®" mode="initializing" />
              )}

              {elapsedMs >= 4700 && elapsedMs < 7550 && (
                <div className="absolute inset-0 bg-[#262626] flex flex-col items-center justify-center">
                  <div className="w-[264px] bg-[#929292] pt-[18px] pb-[20px] px-[20px] flex flex-col items-center shadow-2xl">
                    <h3 className="text-[20px] font-bold text-white leading-none mb-[18px]">
                      User authorization
                    </h3>
                    <svg viewBox="0 0 224 224" className="w-[224px] h-[224px]">
                      {drawnPatternCount > 1 &&
                        S_PATTERN.slice(0, drawnPatternCount - 1).map((fromIdx, i) => {
                          const from = PATTERN_NODES[fromIdx];
                          const to = PATTERN_NODES[S_PATTERN[i + 1]];
                          return (
                            <line
                              key={`${fromIdx}-${to.cx}`}
                              x1={from.cx}
                              y1={from.cy}
                              x2={to.cx}
                              y2={to.cy}
                              stroke={patternUnlocked ? '#4ADE80' : '#EF4444'}
                              strokeWidth="6"
                              strokeLinecap="round"
                            />
                          );
                        })}
                      {PATTERN_NODES.map((n, idx) => {
                        const active = S_PATTERN.slice(0, drawnPatternCount).includes(idx);
                        const stroke = active
                          ? patternUnlocked
                            ? '#4ADE80'
                            : '#EF4444'
                          : '#FFFFFF';
                        return (
                          <g key={idx}>
                            <circle
                              cx={n.cx}
                              cy={n.cy}
                              r="28"
                              fill="#000000"
                              stroke={stroke}
                              strokeWidth={active ? '3' : '2.2'}
                            />
                            <circle
                              cx={n.cx}
                              cy={n.cy}
                              r={active ? '5.5' : '3.8'}
                              fill={stroke}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              )}

              {elapsedMs >= 7550 && elapsedMs < 9000 && (
                <div className="absolute inset-0 flex flex-col bg-[#F4F6F8]">
                  <div className="h-[42px] px-6 bg-[#ECEFF2] border-b border-[#D9DFE5] flex items-center justify-between">
                    <span className="text-[20px] font-bold text-slate-700">
                      Fotona<sup className="text-[#B91C1C] ml-0.5 text-[14px]">•</sup>
                    </span>
                    <span className="text-[16px] text-slate-500">SkyPulse®</span>
                  </div>
                  <div className="flex-1 grid grid-cols-12">
                    <div className="col-span-7 p-6 grid grid-cols-3 gap-4 content-start border-r border-[#DFE4E8]">
                      {LW_CATEGORIES.map((cat, idx) => (
                        <div key={cat} className="flex flex-col items-center gap-1.5">
                          <div
                            className={`w-[120px] h-[120px] rounded-full overflow-hidden flex items-center justify-center ${
                              idx === 0 ? 'ring-[3.5px] ring-[#2B5B84]' : ''
                            }`}
                          >
                            {renderCategoryCircle(cat, 120)}
                          </div>
                          <span className="text-[12.5px] font-semibold text-[#2C3238] text-center">
                            {cat}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="relative col-span-5 overflow-hidden flex flex-col items-center justify-center bg-white">
                      <FotonaWelcomeBackdrop className="absolute inset-0" />
                      <div className="relative z-10 flex flex-col items-center text-center -mt-4">
                        <div className="text-[27px] font-extralight tracking-[-0.015em] text-[#1F2429] whitespace-nowrap">
                          Welcome to Fotona
                          <sup className="text-[14px] font-light ml-0.5 text-[#2E343B]">
                            ®
                          </sup>
                        </div>
                        <div className="mt-[92px] text-[18px] font-extralight leading-[1.28] text-[#2F353C]">
                          <div>please select</div>
                          <div>procedure group</div>
                        </div>
                        <div className="mt-2.5 text-[17px] font-extralight tracking-[0.06em] text-[#3B424A]">
                          &lt;&lt;&lt;
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ============ LIGHTWALKER II (9–15s) ============ */}
              {elapsedMs >= 9000 && elapsedMs < 10700 && (
                <div className="absolute inset-0 flex flex-col bg-[#F4F6F8]">
                  <div className="h-[42px] px-6 bg-[#ECEFF2] border-b border-[#D9DFE5] flex items-center justify-between">
                    <span className="text-[20px] font-bold text-slate-700">
                      Fotona<sup className="text-[#B91C1C] ml-0.5 text-[14px]">•</sup>
                    </span>
                    <span className="text-[16px] text-slate-500">LightWalker II</span>
                  </div>
                  <div className="flex-1 grid grid-cols-12">
                    <div className="col-span-7 p-6 grid grid-cols-3 gap-4 content-start border-r border-[#DFE4E8]">
                      {LW_CATEGORIES.map((cat, idx) => (
                        <div key={cat} className="flex flex-col items-center gap-1.5">
                          <div
                            className={`w-[120px] h-[120px] rounded-full overflow-hidden flex items-center justify-center ${
                              idx === 0 && elapsedMs >= 10150
                                ? 'ring-[3.5px] ring-[#2B5B84]'
                                : ''
                            }`}
                          >
                            {renderCategoryCircle(cat, 120)}
                          </div>
                          <span className="text-[12.5px] font-semibold text-[#2C3238]">
                            {cat}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="col-span-5 p-4 bg-[#F6F8F9] divide-y divide-[#DDE3E8]">
                      <div className="bg-[#D8DEE4] px-4 py-3 text-[16px] font-semibold text-[#2B5B84]">
                        CONSERVATIVE
                      </div>
                      {['Prep Enamel Filling', 'Prep Dentin Caries', 'Prep Enamel Fast'].map(
                        (p, i) => (
                          <div
                            key={p}
                            className={`px-4 py-4 text-[15px] ${
                              i === 1 ? 'bg-white font-semibold text-[#1E3A5F]' : 'text-slate-600'
                            }`}
                          >
                            {p}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              )}

              {elapsedMs >= 10700 && elapsedMs < 13400 && (
                <div className="absolute inset-0 flex flex-col bg-[#F4F6F8]">
                  <div className="h-[44px] bg-[#EDF2F5] flex items-center justify-between px-8 border-b border-[#CFD7DE]">
                    <span className="text-[17px] font-medium text-[#3B4E5E]">
                      CONSERVATIVE
                    </span>
                    <div className="flex gap-14 text-[17px] font-screen-tabular font-medium text-[#78271E]">
                      <span>2940</span>
                      <span>H14</span>
                      <span>SSP</span>
                    </div>
                  </div>
                  <div className="h-[90px] bg-[#E8EEF2] border-b border-[#CFD7DE] flex items-stretch">
                    <div className="w-[178px] border-r border-[#D1D9E0] flex items-center justify-center">
                      {renderCategoryCircle('CONSERVATIVE', 68)}
                    </div>
                    <div className="flex-1 flex flex-col justify-center px-6 bg-white border-t-[4px] border-[#2B5B84]">
                      <span className="text-[19px] font-medium text-[#1E293B]">
                        Prep Dentin Caries
                      </span>
                      <span className="text-[12.5px] text-slate-500">Er:YAG · Non-contact</span>
                    </div>
                    <div className="w-[336px] grid grid-cols-3 bg-[#101215] text-white items-center justify-items-center">
                      <span className="text-[20px] font-bold">Er</span>
                      <span className="text-[18px] font-medium">H14</span>
                      <PulseModeIcon mode="SSP" className="w-14 h-9 text-white" />
                    </div>
                  </div>
                  <div className="flex-1 flex items-center justify-around px-10">
                    {/* Left Freq Dial */}
                    <div className="w-[210px] h-[210px] rounded-full border-[10px] border-[#2B5B84] bg-white shadow-inner flex flex-col items-center justify-center font-screen-tabular">
                      <span className="text-[16px] text-slate-500">Hz</span>
                      <span className="text-[48px] font-semibold text-[#1E293B] leading-none">
                        15
                      </span>
                    </div>
                    {/* Center Energy Dial */}
                    <div
                      className={`w-[280px] h-[280px] rounded-full border-[12px] bg-white shadow-md flex flex-col items-center justify-center font-screen-tabular transition-all ${
                        elapsedMs >= 12100
                          ? 'border-[#DC2626] scale-[1.03]'
                          : 'border-[#B91C1C]'
                      }`}
                    >
                      <span className="text-[18px] text-slate-500">mJ</span>
                      <span className="text-[76px] font-semibold text-[#1E293B] leading-none">
                        {elapsedMs >= 12100 ? '240' : '200'}
                      </span>
                      <span className="text-[17px] text-slate-500 mt-1">
                        {elapsedMs >= 12100 ? '3.6 W' : '3.0 W'}
                      </span>
                    </div>
                    {/* Right Water/Air Dial */}
                    <div className="w-[210px] h-[210px] rounded-full border-[10px] border-[#CBD5E1] bg-white shadow-inner flex flex-col items-center justify-center font-screen-tabular gap-3">
                      <div className="text-center">
                        <div className="text-[36px] font-semibold text-[#1E293B] leading-none">
                          5
                        </div>
                        <div className="text-[12px] text-slate-400">Water</div>
                      </div>
                      <div className="w-20 h-px bg-slate-200" />
                      <div className="text-center">
                        <div className="text-[36px] font-semibold text-[#1E293B] leading-none">
                          5
                        </div>
                        <div className="text-[12px] text-slate-400">Air</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {elapsedMs >= 13400 && elapsedMs < 15000 && (
                <div className="absolute inset-0 bg-white flex flex-col">
                  <div className="h-[52px] px-5 bg-[#525458] text-white flex items-center justify-between">
                    <span className="text-[22px] font-semibold">Service</span>
                    <span className="text-[20px]">Fotona</span>
                    <span className="text-[13px] opacity-80">OTPS Active</span>
                  </div>
                  <div className="flex-1 flex">
                    <div className="w-[238px] border-r border-[#CBD5E1] py-2">
                      {[
                        { label: 'Info', Icon: Info, active: true },
                        { label: 'Modalities Preset', Icon: SlidersHorizontal },
                        { label: 'Setup', Icon: Cog },
                        { label: 'Pulse Counters', Icon: Activity },
                        { label: 'Logs', Icon: FileText },
                      ].map(({ label, Icon, active }) => (
                        <div
                          key={label}
                          className={`h-[48px] px-4 flex items-center gap-3 border-l-[3px] ${
                            active
                              ? 'bg-[#F1F5F9] border-[#B91C1C] font-semibold'
                              : 'border-transparent text-slate-600'
                          }`}
                        >
                          <span className="w-6 h-6 rounded-full bg-[#B91C1C] text-white flex items-center justify-center">
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[14px]">{label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex-1 text-[13.5px] font-screen-tabular">
                      <div className="bg-[#5BA4E5] text-white font-semibold px-4 py-1.5">
                        Product Info
                      </div>
                      {[
                        ['ID', 'LightWalker II'],
                        ['Pcode', 'P1ADAD5EA'],
                        ['Cfg', 'L0003'],
                      ].map(([k, v]) => (
                        <div
                          key={k}
                          className="grid grid-cols-12 px-4 py-2 border-b border-[#F1F5F9]"
                        >
                          <span className="col-span-5 text-slate-600">{k}</span>
                          <span className="col-span-7 text-slate-900">{v}</span>
                        </div>
                      ))}
                      <div className="bg-[#5BA4E5] text-white font-semibold px-4 py-1.5 mt-1">
                        Software Versions
                      </div>
                      {[
                        ['GUI module', 'K1000* 1.0.0 Aug 21 2024'],
                        ['SYS module', 'B2002*'],
                        ['PFM module', 'F0118*'],
                      ].map(([k, v]) => (
                        <div
                          key={k}
                          className="grid grid-cols-12 px-4 py-2 border-b border-[#F1F5F9]"
                        >
                          <span className="col-span-5 text-slate-600">{k}</span>
                          <span className="col-span-7 text-slate-900">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ============ LIGHTWALKER MAX (15–21s) ============ */}
              {elapsedMs >= 15000 && elapsedMs < 17500 && (
                <div className="absolute inset-0 flex flex-col bg-[#F4F6F8]">
                  <div className="h-[42px] px-6 bg-[#ECEFF2] border-b border-[#D9DFE5] flex items-center justify-between">
                    <span className="text-[20px] font-bold text-slate-700">
                      Fotona<sup className="text-[#B91C1C] ml-0.5 text-[14px]">•</sup>
                    </span>
                    <span className="text-[16px] text-slate-500">LightWalker Max</span>
                  </div>
                  <div className="flex-1 grid grid-cols-12">
                    <div className="col-span-7 flex flex-col border-r border-[#DFE4E8]">
                      <div className="grid grid-cols-2 h-[36px] bg-[#E3E8ED] text-[13px] font-semibold">
                        <div
                          className={`flex items-center justify-center ${
                            elapsedMs < 15900
                              ? 'bg-white text-[#2B5B84] border-b-[3px] border-[#2B5B84]'
                              : 'text-slate-500'
                          }`}
                        >
                          AESTHETICS
                        </div>
                        <div
                          className={`flex items-center justify-center ${
                            elapsedMs >= 15900
                              ? 'bg-white text-[#2B5B84] border-b-[3px] border-[#2B5B84]'
                              : 'text-slate-500'
                          }`}
                        >
                          DENTISTRY
                        </div>
                      </div>
                      <div className="p-5 grid grid-cols-3 gap-4">
                        {(elapsedMs < 15900 ? MAX_AES_TILES : MAX_DENT_TILES).map(
                          (tile, i) => (
                            <div key={tile.id} className="flex flex-col items-center gap-1.5">
                              <div
                                className={`w-[120px] h-[120px] rounded-full overflow-hidden flex items-center justify-center ${
                                  i === 0 && elapsedMs >= 16900
                                    ? 'ring-[3.5px] ring-[#2B5B84]'
                                    : ''
                                }`}
                              >
                                <img
                                  src={MAX_CUSTOM_ICON_URLS[tile.key]}
                                  alt={tile.label}
                                  className="w-full h-full object-contain rounded-full"
                                />
                              </div>
                              <span className="text-[12.5px] font-semibold uppercase text-[#2C3238]">
                                {tile.label}
                              </span>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                    <div className="col-span-5 bg-[#F6F8F9] p-5 flex flex-col justify-center items-center text-slate-400">
                      <div className="text-[20px] font-medium text-slate-600">
                        {elapsedMs < 15900 ? 'Facial Aesthetics Suite' : 'Clinical Dentistry Suite'}
                      </div>
                      <div className="text-[13.5px] mt-1">Dual-wavelength presets</div>
                    </div>
                  </div>
                </div>
              )}

              {elapsedMs >= 17500 && elapsedMs < 21000 && (
                <div className="absolute inset-0 flex flex-col bg-[#F4F6F8]">
                  <div className="h-[44px] bg-[#EDF2F5] flex items-center justify-between px-8 border-b border-[#CFD7DE]">
                    <span className="text-[17px] font-medium text-[#3B4E5E]">
                      HARD TISSUE
                    </span>
                    <div className="flex gap-14 text-[17px] font-screen-tabular font-medium text-[#78271E]">
                      <span>2940</span>
                      <span>H02</span>
                      <span>SSP</span>
                    </div>
                  </div>
                  <div className="h-[90px] bg-[#E8EEF2] border-b border-[#CFD7DE] flex items-stretch relative">
                    <div className="w-[178px] border-r border-[#D1D9E0] flex items-center justify-center">
                      <img
                        src={MAX_CUSTOM_ICON_URLS['hard-tissue']}
                        alt="Hard Tissue"
                        className="w-[68px] h-[68px] object-contain rounded-full"
                      />
                    </div>
                    <div className="flex-1 flex flex-col justify-center px-6 bg-white border-t-[4px] border-[#2B5B84]">
                      <span className="text-[19px] font-medium text-[#1E293B]">
                        Cavity Preparation
                      </span>
                      <span className="text-[12.5px] text-slate-500">
                        2940 nm Er:YAG · Op. SSP
                      </span>
                    </div>
                    <div className="w-[336px] grid grid-cols-3 bg-[#101215] text-white items-center justify-items-center">
                      <span className="text-[20px] font-bold">Er</span>
                      <span className="text-[18px] font-medium">H02</span>
                      <PulseModeIcon mode="SSP" className="w-14 h-9 text-white" />
                    </div>
                  </div>

                  <div className="flex-1 relative flex items-center justify-around px-10">
                    <div className="w-[210px] h-[210px] rounded-full border-[10px] border-[#2B5B84] bg-white flex flex-col items-center justify-center font-screen-tabular">
                      <span className="text-[16px] text-slate-500">Hz</span>
                      <span className="text-[48px] font-semibold text-[#1E293B]">20</span>
                    </div>
                    <div className="w-[280px] h-[280px] rounded-full border-[12px] border-[#B91C1C] bg-white flex flex-col items-center justify-center font-screen-tabular">
                      <span className="text-[18px] text-slate-500">mJ</span>
                      <span className="text-[76px] font-semibold text-[#1E293B]">180</span>
                      <span className="text-[17px] text-slate-500">3.6 W</span>
                    </div>
                    <div className="w-[210px] h-[210px] rounded-full border-[10px] border-[#CBD5E1] bg-white flex flex-col items-center justify-center font-screen-tabular">
                      <span className="text-[38px] font-semibold text-[#1E293B]">6 / 4</span>
                      <span className="text-[12px] text-slate-400">Water / Air</span>
                    </div>

                    {/* Pulse Mode Waveform Dropdown opens on gloved-hand tap */}
                    {elapsedMs >= 18750 && (
                      <div className="absolute right-[6px] top-0 w-[236px] bg-white border border-[#CBD5E1] shadow-2xl divide-y divide-[#EEF2F5] z-10">
                        {(['SSP', 'MSP', 'SP', 'LP', 'QSP', 'SWEEPS'] as const).map(
                          (mode) => (
                            <div
                              key={mode}
                              className={`h-[48px] px-4 flex items-center gap-4 ${
                                mode === 'SSP' ? 'bg-[#E6F0FA] font-semibold' : ''
                              }`}
                            >
                              <PulseModeIcon mode={mode} className="w-16 h-8 text-[#1E293B]" />
                              <span className="text-[16px] text-[#1E293B]">{mode}</span>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ============ LIGHTWALKER NE (21–26s) ============ */}
              {elapsedMs >= 21000 && elapsedMs < 22850 && (
                <div className="absolute inset-0 bg-[#CFD3D8] flex flex-col items-center justify-between p-10">
                  <div className="w-full flex items-center justify-between">
                    <img
                      src={CLASSIC_ASSET_DEFAULT_PATHS.fotona_logo}
                      alt="Fotona"
                      className="h-[52px] object-contain mix-blend-multiply"
                    />
                    <span className="text-[28px] font-bold tracking-tight text-[#334155]">
                      LightWalker NE
                    </span>
                  </div>
                  <div className="text-center">
                    <div className="text-[34px] font-bold text-[#1E293B]">
                      Dual-Wavelength Dental Laser
                    </div>
                    <div className="text-[18px] text-[#475569] mt-2">
                      Windows Classic Interface · Press &amp; hold ON for Command Code
                    </div>
                  </div>
                  <div className="w-full flex justify-end pr-16 pb-6">
                    <div className="w-[116px] h-[116px] rounded-full bg-gradient-to-b from-[#EF4444] to-[#991B1B] border-[4px] border-white shadow-xl flex items-center justify-center text-white text-[32px] font-bold">
                      ON
                    </div>
                  </div>
                </div>
              )}

              {elapsedMs >= 22850 && elapsedMs < 26000 && (
                <div className="absolute inset-0 bg-[#6A8CB5] flex flex-col relative">
                  <div className="h-[74px] bg-gradient-to-b from-[#E5E7EB] to-[#9CA3AF] border-b border-[#4B5563] px-6 flex items-center justify-between">
                    <span className="text-[26px] font-bold text-[#111827]">
                      Hard Tissue — Cavity Prep
                    </span>
                    <div className="px-6 py-2 rounded bg-[#0B0D10] text-[#FACC15] font-mono-tabular text-[26px] font-bold border border-[#475569]">
                      H14
                    </div>
                  </div>
                  <div className="flex-1 flex items-center justify-center gap-12 px-12">
                    <div className="bg-black/85 border-2 border-slate-300 rounded px-10 py-6 text-center font-mono-tabular">
                      <div className="text-[16px] text-sky-300">ENERGY</div>
                      <div className="text-[64px] font-bold text-[#FACC15] leading-none">
                        200
                      </div>
                      <div className="text-[18px] text-slate-300">mJ</div>
                    </div>
                    <div className="bg-black/85 border-2 border-slate-300 rounded px-10 py-6 text-center font-mono-tabular">
                      <div className="text-[16px] text-sky-300">FREQUENCY</div>
                      <div className="text-[64px] font-bold text-white leading-none">
                        20
                      </div>
                      <div className="text-[18px] text-slate-300">Hz</div>
                    </div>
                  </div>

                  {elapsedMs >= 24200 && (
                    <SelectHandpieceDialog
                      currentHandpieceCode="H14"
                      currentWavelength="Er:YAG"
                      onSelect={() => {}}
                      onCancel={() => {}}
                    />
                  )}
                </div>
              )}

              {/* ============ OUTRO CARD (26–28s) ============ */}
              {elapsedMs >= 26000 && (
                <div className="absolute inset-0 bg-[#07090D] flex flex-col items-center justify-center text-center px-12">
                  <div className="w-14 h-1 rounded-full bg-[#DC2626] mb-6" />
                  <h2 className="text-[44px] font-semibold tracking-tight text-white">
                    4 Platforms · 1 Simulator
                  </h2>
                  <p className="mt-3 text-[20px] text-slate-300">
                    Ready for clinical demos, workshops &amp; technician training
                  </p>
                  <div className="mt-8 flex items-center gap-4">
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[16px] font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Replay Demo
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[16px] font-semibold cursor-pointer"
                    >
                      Back to Simulator
                    </button>
                  </div>
                </div>
              )}

              {/* Realistic Illustrated Black Nitrile Glove Hand */}
              <BlackGloveHand
                x={handPose.x}
                y={handPose.y}
                isPressing={handPose.isPressing}
                visible={handPose.visible}
                ripples={ripples}
              />

              {/* Lower-third sleek caption badge (shown on model scenes) */}
              {elapsedMs >= 3000 && elapsedMs < 26000 && (
                <div className="absolute left-5 bottom-5 z-30 flex items-center gap-3 px-4 py-2.5 rounded-lg bg-[#090C11]/82 backdrop-blur-md border border-white/15 shadow-xl">
                  <span className="w-1 h-7 rounded-full bg-[#DC2626]" />
                  <div>
                    <div className="text-[12px] font-semibold uppercase tracking-wider text-red-400 leading-none">
                      {activeChapter.badge}
                    </div>
                    <div className="text-[14.5px] font-medium text-white mt-0.5 leading-snug">
                      {activeChapter.caption}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Floating Playback Transport Bar */}
      <div className="w-full max-w-[1040px] bg-[#13161C]/95 border border-white/10 rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-3 shrink-0 text-white">
        <button
          type="button"
          onClick={() => {
            if (elapsedMs >= TOTAL_MS) {
              handleRestart();
            } else {
              setIsPlaying((p) => !p);
            }
          }}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="w-9 h-9 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-white" />
          ) : (
            <Play className="w-4 h-4 fill-white ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={handleRestart}
          aria-label="Restart presentation"
          className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setIsMuted((m) => !m)}
          aria-label={isMuted ? 'Unmute music' : 'Mute music'}
          className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-slate-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-emerald-400" />
          )}
        </button>

        {/* Interactive timeline scrubber */}
        <div className="flex-1 min-w-[180px] flex items-center gap-2.5">
          <span className="text-[11px] font-mono-tabular text-slate-400 w-9 text-right">
            {formatTime(elapsedMs)}
          </span>
          <input
            type="range"
            min={0}
            max={TOTAL_MS}
            step={50}
            value={elapsedMs}
            onChange={(e) => jumpTo(Number(e.target.value))}
            aria-label="Presentation timeline"
            className="flex-1 accent-[#DC2626] cursor-pointer"
          />
          <span className="text-[11px] font-mono-tabular text-slate-400 w-9">
            0:28
          </span>
        </div>

        {/* Model Chapter Quick Jump Pills */}
        <div className="hidden md:flex items-center gap-1.5">
          {CHAPTERS.slice(1, 5).map((ch) => {
            const isCurr = activeChapter.id === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpTo(ch.startMs)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isCurr
                    ? 'bg-white text-slate-900'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
