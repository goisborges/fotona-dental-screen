import React from 'react';
import {
  PULSE_MODES,
  computeFluenceJcm2,
  computeIrradianceWcm2,
  getEffectiveSpotMm,
} from '../data/protocols';
import { HandpieceSpec, LaserSettings } from '../types/laser';

interface TeGIWidgetProps {
  settings: LaserSettings;
  handpiece: HandpieceSpec;
  isFiring: boolean;
}

export const TeGIWidget: React.FC<TeGIWidgetProps> = ({
  settings,
  handpiece,
  isFiring,
}) => {
  const pulseMeta = PULSE_MODES[settings.pulseMode];
  const isEr = settings.wavelength === 'Er:YAG';
  const accentStroke = isEr ? '#38BDF8' : '#34D399';
  const accentFill = isEr ? 'rgba(56, 189, 248, 0.22)' : 'rgba(52, 211, 153, 0.22)';
  const thermalColor = '#F59E0B';

  const spotMm = getEffectiveSpotMm(settings, handpiece);
  const isIrradianceMetric = settings.centerDialMetric === 'W/cm2';
  const fluence =
    settings.centerDialMetric === 'J/cm2' && settings.fluenceJcm2 !== undefined
      ? Number(settings.fluenceJcm2.toFixed(1))
      : computeFluenceJcm2(settings.energyMj, spotMm);
  const irradiance =
    settings.irradianceWcm2 ??
    computeIrradianceWcm2(settings.powerW, spotMm);

  // Normalized visual geometry for tissue crater & thermal zone
  const energyFactor = Math.min(1, Math.max(0.12, settings.energyMj / 450));
  const ablationDepth =
    pulseMeta.ablationRatio === 0
      ? 0
      : Math.round((pulseMeta.ablationRatio / 100) * energyFactor * 46);
  const thermalSpread = Math.max(
    4,
    Math.round((pulseMeta.coagulationRatio / 100) * 34 + (isEr ? 4 : 18))
  );

  // Render VSP / QSP / SWEEPS / SMOOTH waveform path
  const renderWaveform = () => {
    const mode = settings.pulseMode;
    if (mode === 'QSP') {
      // 5 narrow quantized micropulses
      const bars = [18, 42, 66, 90, 114];
      return (
        <g>
          <path
            d="M 6 58 L 18 58 L 18 14 L 28 14 L 28 58 L 42 58 L 42 14 L 52 14 L 52 58 L 66 58 L 66 14 L 76 14 L 76 58 L 90 58 L 90 14 L 100 14 L 100 58 L 114 58 L 114 14 L 124 14 L 124 58 L 154 58"
            fill="none"
            stroke={accentStroke}
            strokeWidth="2"
          />
          {bars.map((x) => (
            <rect
              key={x}
              x={x}
              y={14}
              width={10}
              height={44}
              fill={accentFill}
            />
          ))}
        </g>
      );
    }
    if (mode === 'SWEEPS' || mode === 'R-SWEEPS') {
      // Dual synchronized ultra-short acoustic pulses
      return (
        <g>
          <path
            d="M 10 58 L 34 58 L 34 10 L 44 10 L 44 58 L 98 58 L 98 10 L 108 10 L 108 58 L 150 58"
            fill="none"
            stroke={accentStroke}
            strokeWidth="2"
          />
          <rect x={34} y={10} width={10} height={48} fill={accentFill} />
          <rect x={98} y={10} width={10} height={48} fill={accentFill} />
          <text
            x="71"
            y="26"
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="8"
            fontFamily="IBM Plex Mono, monospace"
          >
            {mode === 'R-SWEEPS' ? 'Resonant' : 'Δt sync'}
          </text>
        </g>
      );
    }
    if (mode === 'SMOOTH') {
      // Train of gentle sub-ablative micropulses
      const pulses = Array.from({ length: settings.smoothPulses ?? 6 }, (_, i) => 16 + i * 21);
      return (
        <g>
          <line x1="8" y1="58" x2="152" y2="58" stroke="#334155" strokeWidth="1.5" />
          {pulses.map((x) => (
            <g key={x}>
              <rect x={x} y={32} width={12} height={26} fill="rgba(245, 158, 11, 0.28)" stroke={thermalColor} strokeWidth="1.5" />
            </g>
          ))}
        </g>
      );
    }
    if (mode === 'PIANO') {
      return (
        <g>
          <rect x={14} y={36} width={132} height={22} fill={accentFill} stroke={accentStroke} strokeWidth="2" />
        </g>
      );
    }
    // Standard VSP square pulse width proportional to mode
    const widthMap: Record<string, number> = {
      USP: 10,
      SSP: 16,
      MSP: 28,
      SP: 52,
      LP: 82,
      VLP: 112,
      FRAC3: 36,
      '15ms': 122,
      '25ms': 134,
    };
    const w = widthMap[mode] ?? 40;
    const xStart = Math.round((160 - w) / 2);
    const heightPx =
      mode === 'SSP' || mode === 'USP'
        ? 48
        : mode === 'MSP'
        ? 42
        : mode === 'SP'
        ? 34
        : mode === 'LP'
        ? 26
        : mode === '15ms'
        ? 18
        : mode === '25ms'
        ? 16
        : 20;
    const yTop = 58 - heightPx;

    return (
      <g>
        <path
          d={`M 8 58 L ${xStart} 58 L ${xStart} ${yTop} L ${xStart + w} ${yTop} L ${xStart + w} 58 L 152 58`}
          fill="none"
          stroke={accentStroke}
          strokeWidth="2"
        />
        <rect x={xStart} y={yTop} width={w} height={heightPx} fill={accentFill} />
      </g>
    );
  };

  return (
    <div className="bg-[#0F172A] border border-slate-700/80 rounded-lg p-3.5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-medium text-slate-400 tracking-wide">
            TeGI — Tissue Effect Graphical Interface
          </div>
          <div className="text-xs font-semibold text-slate-100">
            {pulseMeta.mode} ({pulseMeta.durationLabel})
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-slate-400">
            {isIrradianceMetric ? 'Irradiance' : 'Fluence'}
          </div>
          <div className="text-sm font-mono-tabular font-semibold text-slate-100">
            {isIrradianceMetric ? irradiance.toFixed(2) : fluence}{' '}
            <span className="text-[11px] text-slate-400">
              {isIrradianceMetric ? 'W/cm²' : 'J/cm²'}
            </span>
          </div>
        </div>
      </div>

      {/* Dual Visuals: Tissue Cross-Section + VSP Waveform */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* Tissue Interaction SVG */}
        <div className="bg-[#070B14] border border-slate-800 rounded p-2">
          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
            <span>Target Tissue Interaction</span>
            <span className="font-mono-tabular text-slate-300">
              Ø {spotMm.toFixed(2)} mm
            </span>
          </div>
          <svg viewBox="0 0 180 96" className="w-full h-24 overflow-visible">
            {/* Background tissue layers */}
            <rect x="8" y="42" width="164" height="48" rx="3" fill="#1E293B" />
            <rect x="8" y="42" width="164" height="14" fill="#334155" />

            {/* Water mist cone if active */}
            {settings.waterLevel > 0 && (
              <path
                d="M 80 6 L 62 42 L 118 42 L 100 6 Z"
                fill="rgba(56, 189, 248, 0.14)"
              />
            )}

            {/* Laser beam path */}
            <line
              x1="90"
              y1="2"
              x2="90"
              y2={42 + ablationDepth}
              stroke={isFiring ? '#F43F5E' : accentStroke}
              strokeWidth={isFiring ? 3.5 : 2}
              strokeDasharray={isFiring ? undefined : '3 2'}
            />

            {/* Thermal / Coagulation halo */}
            <ellipse
              cx="90"
              cy={44 + Math.min(ablationDepth, 24)}
              rx={16 + thermalSpread}
              ry={8 + thermalSpread * 0.45}
              fill="rgba(245, 158, 11, 0.24)"
              stroke="rgba(245, 158, 11, 0.55)"
              strokeWidth="1"
            />

            {/* Ablation Crater */}
            {ablationDepth > 0 && (
              <path
                d={`M ${90 - 14 - energyFactor * 8} 42 Q 90 ${42 + ablationDepth * 1.45} ${90 + 14 + energyFactor * 8} 42 Z`}
                fill="#070B14"
                stroke={accentStroke}
                strokeWidth="1.2"
              />
            )}

            {/* Photoacoustic shockwaves for SWEEPS / SSP / USP */}
            {(settings.pulseMode === 'SWEEPS' ||
              settings.pulseMode === 'R-SWEEPS' ||
              settings.pulseMode === 'SSP' ||
              settings.pulseMode === 'USP') && (
              <g>
                <circle
                  cx="90"
                  cy="54"
                  r={isFiring ? 24 : 18}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <circle
                  cx="90"
                  cy="54"
                  r={isFiring ? 34 : 26}
                  fill="none"
                  stroke="rgba(56,189,248,0.45)"
                  strokeWidth="1"
                />
              </g>
            )}

            {/* Surface line */}
            <line x1="8" y1="42" x2="172" y2="42" stroke="#475569" strokeWidth="1" />
          </svg>
        </div>

        {/* Pulse Envelope SVG */}
        <div className="bg-[#070B14] border border-slate-800 rounded p-2">
          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
            <span>Temporal Pulse Shape</span>
            <span className="font-mono-tabular text-slate-300">
              RTZ ~{pulseMeta.thermalZoneUm} µm
            </span>
          </div>
          <svg viewBox="0 0 160 72" className="w-full h-24">
            <line x1="6" y1="58" x2="154" y2="58" stroke="#334155" strokeWidth="1" />
            {renderWaveform()}
            <text
              x="80"
              y="69"
              textAnchor="middle"
              fill="#64748B"
              fontSize="8"
              fontFamily="IBM Plex Mono, monospace"
            >
              Time (µs / ms)
            </text>
          </svg>
        </div>
      </div>

      {/* Effect Breakdown Bars */}
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <div className="bg-[#070B14] border border-slate-800 rounded px-2.5 py-1.5">
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Ablation</span>
            <span className="font-mono-tabular text-slate-200">{pulseMeta.ablationRatio}%</span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-150"
              style={{ width: `${pulseMeta.ablationRatio}%` }}
            />
          </div>
        </div>
        <div className="bg-[#070B14] border border-slate-800 rounded px-2.5 py-1.5">
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Thermal</span>
            <span className="font-mono-tabular text-slate-200">{pulseMeta.coagulationRatio}%</span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-all duration-150"
              style={{ width: `${pulseMeta.coagulationRatio}%` }}
            />
          </div>
        </div>
        <div className="bg-[#070B14] border border-slate-800 rounded px-2.5 py-1.5">
          <div className="flex justify-between text-slate-400 mb-1">
            <span>Acoustic</span>
            <span className="font-mono-tabular text-slate-200">{pulseMeta.photoacousticRatio}%</span>
          </div>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-150"
              style={{ width: `${pulseMeta.photoacousticRatio}%` }}
            />
          </div>
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-400">
        {pulseMeta.summary}
      </p>
    </div>
  );
};
