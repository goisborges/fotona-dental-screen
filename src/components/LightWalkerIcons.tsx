import React from 'react';
import { ProtocolCategory } from '../types/laser';

export const SpecialtyIcon: React.FC<{
  category: ProtocolCategory;
  size?: number;
}> = ({ category, size = 58 }) => {
  const id = `grad-${category.replace(/\s+/g, '-')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className="shrink-0 select-none"
    >
      <defs>
        <radialGradient id={id} cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#ECEFF2" />
          <stop offset="100%" stopColor="#DFE4E8" />
        </radialGradient>
        <linearGradient id={`${id}-tooth`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E4E7EB" />
          <stop offset="100%" stopColor="#CBD2D9" />
        </linearGradient>
      </defs>

      <circle cx="40" cy="40" r="39.2" fill={`url(#${id})`} stroke="#D8DEE4" strokeWidth="1" />

      {category === 'CONSERVATIVE' && (
        <g>
          <path
            d="M27 28 C25 22, 32 19, 40 22 C48 19, 55 22, 53 28 C52 38, 51 54, 47 59 C44 61, 42 50, 40 48 C38 50, 36 61, 33 59 C29 54, 28 38, 27 28 Z"
            fill={`url(#${id}-tooth)`}
            stroke="#AEB7C0"
            strokeWidth="1"
          />
          <path d="M40 22 C44 20, 49 23, 47 28 C44 30, 40 28, 40 22 Z" fill="#2B1E1A" />
          <line x1="56" y1="12" x2="45" y2="24" stroke="#B91C1C" strokeWidth="2.4" strokeDasharray="2.5 2.5" />
        </g>
      )}

      {category === 'DESENSITIZATION' && (
        <g>
          <path
            d="M28 28 C26 22, 33 19, 40 22 C47 19, 54 22, 52 28 C51 38, 50 54, 46 59 C44 61, 42 50, 40 48 C38 50, 36 61, 34 59 C30 54, 29 38, 28 28 Z"
            fill={`url(#${id}-tooth)`}
            stroke="#AEB7C0"
            strokeWidth="1"
          />
          <path
            d="M52 24 C57 29, 57 38, 52 44"
            fill="none"
            stroke="#B91C1C"
            strokeWidth="2.2"
            strokeDasharray="2.5 2.5"
          />
        </g>
      )}

      {category === 'PERIODONTICS' && (
        <g>
          <path
            d="M28 26 C26 20, 33 18, 40 20 C47 18, 54 20, 52 26 C51 36, 50 52, 46 57 C44 59, 42 48, 40 46 C38 48, 36 59, 34 57 C30 52, 29 36, 28 26 Z"
            fill={`url(#${id}-tooth)`}
            stroke="#AEB7C0"
            strokeWidth="1"
          />
          <path
            d="M20 44 Q30 39 40 44 Q50 38 60 44 L60 54 Q40 58 20 54 Z"
            fill="rgba(220, 38, 38, 0.25)"
          />
          <line x1="58" y1="15" x2="49" y2="41" stroke="#B91C1C" strokeWidth="2.3" strokeDasharray="2.5 2.5" />
        </g>
      )}

      {category === 'ENDODONTICS' && (
        <g>
          <path
            d="M27 28 C25 22, 32 19, 40 22 C48 19, 55 22, 53 28 C52 38, 51 54, 47 59 C44 61, 42 50, 40 48 C38 50, 36 61, 33 59 C29 54, 28 38, 27 28 Z"
            fill={`url(#${id}-tooth)`}
            stroke="#AEB7C0"
            strokeWidth="1"
          />
          <path
            d="M34 30 L46 30 L45 55 L42 55 L40 42 L38 55 L35 55 Z"
            fill="#1D4ED8"
            opacity="0.85"
          />
          <line x1="51" y1="12" x2="41" y2="30" stroke="#B91C1C" strokeWidth="2.3" strokeDasharray="2.5 2.5" />
        </g>
      )}

      {category === 'CERAMIC DEBONDING' && (
        <g>
          <path
            d="M28 29 C26 23, 33 20, 40 23 C47 20, 54 23, 52 29 C51 39, 50 54, 46 59 C44 61, 42 50, 40 48 C38 50, 36 61, 34 59 C30 54, 29 39, 28 29 Z"
            fill={`url(#${id}-tooth)`}
            stroke="#AEB7C0"
            strokeWidth="1"
          />
          <path
            d="M40 16 C51 16, 58 22, 56 32"
            fill="none"
            stroke="#B91C1C"
            strokeWidth="2.3"
            strokeDasharray="2.5 2.5"
          />
        </g>
      )}

      {category === 'ORAL SURGERY' && (
        <g>
          <path
            d="M28 28 C26 22, 33 19, 40 22 C47 19, 54 22, 52 28 C51 38, 50 54, 46 59 C44 61, 42 50, 40 48 C38 50, 36 61, 34 59 C30 54, 29 38, 28 28 Z"
            fill={`url(#${id}-tooth)`}
            stroke="#AEB7C0"
            strokeWidth="1"
          />
          <path d="M18 42 Q40 36 62 42 L62 55 L18 55 Z" fill="rgba(220, 38, 38, 0.22)" />
          <path d="M46 37 Q54 34 62 41" fill="none" stroke="#B91C1C" strokeWidth="2.4" strokeDasharray="2.5 2.5" />
        </g>
      )}

      {category === 'IMPLANTOLOGY' && (
        <g>
          <path
            d="M31 24 C30 19, 40 19, 40 19 C40 19, 50 19, 49 24 L47 38 L33 38 Z"
            fill={`url(#${id}-tooth)`}
            stroke="#AEB7C0"
            strokeWidth="1"
          />
          <rect x="35" y="40" width="10" height="22" rx="1.5" fill="#475569" />
          <line x1="34" y1="45" x2="46" y2="45" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="34" y1="50" x2="46" y2="50" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="34" y1="55" x2="46" y2="55" stroke="#CBD5E1" strokeWidth="1.2" />
          <path d="M22 44 Q33 40 35 45 L45 45 Q47 40 58 44 L58 56 L22 56 Z" fill="rgba(203, 142, 130, 0.35)" />
          <line x1="56" y1="20" x2="47" y2="41" stroke="#B91C1C" strokeWidth="2.3" strokeDasharray="2.5 2.5" />
        </g>
      )}

      {category === 'DENTAL AESTHETIC' && (
        <g>
          <path
            d="M27 28 C25 22, 32 19, 40 22 C48 19, 55 22, 53 28 C52 38, 51 54, 47 59 C44 61, 42 50, 40 48 C38 50, 36 61, 33 59 C29 54, 28 38, 27 28 Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          <path d="M36 27 L40 34 L36 30 Z" fill="#E2E8F0" />
        </g>
      )}

      {category === 'COMFORTLASE' && (
        <g>
          <path
            d="M23 66 C23 50, 29 44, 35 42 L35 36 C33 34, 33 24, 40 24 C47 24, 47 34, 45 36 L45 42 C51 44, 57 50, 57 66 Z"
            fill="#9CA3AF"
          />
          <circle cx="52" cy="48" r="10" fill="rgba(220,38,38,0.2)" />
          <circle cx="52" cy="48" r="6" fill="rgba(220,38,38,0.45)" />
          <circle cx="52" cy="48" r="3" fill="#DC2626" />
        </g>
      )}

      {category === 'NIGHTLASE' && (
        <g>
          <ellipse cx="40" cy="40" rx="16" ry="20" fill="#B91C1C" opacity="0.88" />
          <ellipse cx="40" cy="40" rx="11" ry="15" fill="#7F1D1D" />
          <path d="M29 29 Q40 34 51 29 Q48 22 40 22 Q32 22 29 29 Z" fill="#F8FAFC" />
          <path d="M30 50 Q40 54 50 50 Q48 56 40 56 Q32 56 30 50 Z" fill="#F8FAFC" />
          <path d="M38 30 Q40 40 42 30" fill="#FCA5A5" />
        </g>
      )}

      {(category === 'FACIAL AESTHETICS' || category === 'NASELASE') && (
        <g>
          <path
            d="M22 66 L22 36 C22 22, 34 18, 43 22 C49 25, 49 32, 53 38 L50 42 C52 44, 51 47, 49 49 L49 54 C48 57, 43 58, 39 58 L39 66 Z"
            fill="#A1A8B0"
          />
          {category === 'FACIAL AESTHETICS' ? (
            <path
              d="M52 24 C58 31, 59 42, 54 50"
              fill="none"
              stroke="#B91C1C"
              strokeWidth="2.3"
              strokeDasharray="2.5 2.5"
            />
          ) : (
            <path
              d="M52 29 C57 32, 58 37, 56 41"
              fill="none"
              stroke="#B91C1C"
              strokeWidth="2.3"
              strokeDasharray="2.5 2.5"
            />
          )}
        </g>
      )}

      {(category === 'EXPERT' || category === 'CUSTOM') && (
        <g>
          <path
            d="M36 58 L36 52 C30 50, 27 44, 27 37 C27 27, 34 22, 42 22 C50 22, 54 28, 54 36 C54 41, 56 43, 57 45 L53 47 C53 51, 49 53, 46 53 L46 58 Z"
            fill="#4F79A8"
          />
          <line x1="33" y1="33" x2="48" y2="33" stroke="#FFFFFF" strokeWidth="1.6" />
          <rect x="37" y="30.5" width="3" height="5" fill="#FFFFFF" />
          <line x1="33" y1="39" x2="48" y2="39" stroke="#FFFFFF" strokeWidth="1.6" />
          <rect x="43" y="36.5" width="3" height="5" fill="#FFFFFF" />
          <line x1="33" y1="45" x2="48" y2="45" stroke="#FFFFFF" strokeWidth="1.6" />
          <rect x="35" y="42.5" width="3" height="5" fill="#FFFFFF" />
        </g>
      )}
    </svg>
  );
};

export const WaveTileIcon: React.FC<{
  size?: number;
  color?: string;
  outlineColor?: string;
}> = ({ size = 64, color = '#FFFFFF', outlineColor }) => {
  const wavePath =
    'M12 49 L19 15 L27 49 L35 15 L43 49 L50 15';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {outlineColor && (
        <path
          d={wavePath}
          stroke={outlineColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path
        d={wavePath}
        stroke={color}
        strokeWidth={outlineColor ? '2.8' : '3.3'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const HandpieceTileIcon: React.FC<{
  size?: number;
  color?: string;
}> = ({ size = 64, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <path
      d="M14 18 C13 16.5, 16 13.5, 18.5 15 L39 32 L34 38 L14 21 Z"
      fill={color}
    />
    <path d="M38 33 L46 39 L43 43 L35 37 Z" fill={color} />
    <path d="M45 40 L52 46 L50 48 L43 42 Z" fill={color} />
    <circle cx="52.5" cy="48.5" r="2" fill={color} />
  </svg>
);

export const PulseTileIcon: React.FC<{
  size?: number;
  color?: string;
}> = ({ size = 64, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <path
      d="M11 48 H23 V15 H41 V48 H53"
      stroke={color}
      strokeWidth="3.2"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
  </svg>
);

export const PulseModeIcon: React.FC<{
  mode: string;
  color?: string;
  width?: number;
  height?: number;
  className?: string;
}> = ({ mode, color = '#2C3238', width = 62, height = 28, className = '' }) => {
  const m = mode.toUpperCase();

  const doubleArrow = (x1: number, x2: number, y: number) => (
    <g stroke={color} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <path d={`M${x1 + 3} ${y - 2.3} L${x1} ${y} L${x1 + 3} ${y + 2.3}`} fill="none" />
      <path d={`M${x2 - 3} ${y - 2.3} L${x2} ${y} L${x2 - 3} ${y + 2.3}`} fill="none" />
    </g>
  );

  const renderWaveform = () => {
    switch (m) {
      case 'USP':
        return (
          <path
            d="M8 24 H32 V5 M32 24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinecap="square"
          />
        );
      case 'SSP':
        return (
          <path
            d="M8 24 H29 V5 H35 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case 'MSP':
        return (
          <path
            d="M8 24 H26 V5 H38 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case 'SP':
        return (
          <path
            d="M8 24 H23 V5 H41 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case 'LP':
        return (
          <path
            d="M8 24 H19 V5 H45 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case 'VLP':
      case 'MAX':
        return (
          <path
            d="M8 24 H13 V5 H51 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case 'QSP':
        return (
          <path
            d="M8 24 H16 V5 H48 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case 'SWEEPS':
        return (
          <>
            <path
              d="M8 24 H12 V9 H15.5 V24 H48.5 V9 H52 V24 H56"
              stroke={color}
              strokeWidth="1.25"
              strokeLinejoin="miter"
            />
            {doubleArrow(21, 45, 5)}
          </>
        );
      case 'R-SWEEPS':
        return (
          <>
            <path
              d="M8 24 H12 V9 H15.5 V24 H48.5 V9 H52 V24 H56"
              stroke={color}
              strokeWidth="1.25"
              strokeLinejoin="miter"
            />
            {doubleArrow(39, 55, 5)}
          </>
        );
      case 'X-SWEEPS':
        return (
          <>
            <path
              d="M8 24 H12 V9 H15.5 V24 H48.5 V9 H52 V24 H56"
              stroke={color}
              strokeWidth="1.25"
              strokeLinejoin="miter"
            />
            {doubleArrow(45.5, 55, 5)}
          </>
        );
      case 'SMOOTH':
        return (
          <path
            d="M8 24 H12 V6 H15.5 V24 H19 V6 H22.5 V24 H26 V6 H29.5 V24 H33 V6 H36.5 V24 H40 V6 H43.5 V24 H47 V6 H50.5 V24 H56"
            stroke={color}
            strokeWidth="1.15"
            strokeLinejoin="miter"
          />
        );
      case 'SSMOOTH':
        return (
          <path
            d="M8 24 H12 V6 H18 V24 H23 V6 H29 V24 H34 V6 H40 V24 H45 V6 H51 V24 H56"
            stroke={color}
            strokeWidth="1.2"
            strokeLinejoin="miter"
          />
        );
      case 'FRAC3':
        return (
          <path
            d="M8 24 H20 V7 H22.5 V24 H30.5 V7 H33 V24 H41 V7 H43.5 V24 H56"
            stroke={color}
            strokeWidth="1.25"
            strokeLinejoin="miter"
          />
        );
      case 'VERSA':
        return (
          <path
            d="M8 24 H12 V8 H52 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case 'PIANO':
        return (
          <path
            d="M6 24 H10 V12 H54 V24 H58"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case 'PLLT':
        return (
          <path
            d="M8 24 H13 V11 H24 V24 H27 V11 H38 V24 H41 V11 H52 V24 H56"
            stroke={color}
            strokeWidth="1.2"
            strokeLinejoin="miter"
          />
        );
      case 'QCW':
        return (
          <path
            d="M6 24 H9 V9 H55 V24 H58"
            stroke={color}
            strokeWidth="1.3"
            strokeDasharray="3 1.5"
            strokeLinejoin="miter"
          />
        );
      case 'ESTART':
        return (
          <path
            d="M8 24 H17 V14 H28 V9 H46 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case '15MS':
        return (
          <path
            d="M8 24 H18 V7 H46 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      case '25MS':
        return (
          <path
            d="M8 24 H13 V7 H51 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
      default:
        return (
          <path
            d="M8 24 H22 V6 H42 V24 H56"
            stroke={color}
            strokeWidth="1.3"
            strokeLinejoin="miter"
          />
        );
    }
  };

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 64 28"
      fill="none"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {renderWaveform()}
    </svg>
  );
};

export const StarburstLaserIcon: React.FC<{
  active?: boolean;
  firing?: boolean;
  size?: number;
}> = ({ active, firing, size = 78 }) => {
  const rayColor = firing ? '#FFFFFF' : active ? '#A81E24' : '#CFD4DA';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className="block w-full h-full select-none"
    >
      {Array.from({ length: 12 }, (_, i) => {
        const angle = ((i * 30 - 90) * Math.PI) / 180;
        const isTopRay = i === 0;
        const isLongRay = i % 2 === 0;
        const r2 = isTopRay ? 40 : isLongRay ? 29.5 : 21.5;
        const x2 = 40 + Math.cos(angle) * r2;
        const y2 = 40 + Math.sin(angle) * r2;
        return (
          <line
            key={i}
            x1={40}
            y1={40}
            x2={x2}
            y2={y2}
            stroke={rayColor}
            strokeWidth={isTopRay ? '4.4' : isLongRay ? '4.2' : '3.8'}
            strokeLinecap={isTopRay ? 'butt' : 'round'}
          />
        );
      })}
      <circle cx="40" cy="40" r="3.8" fill={rayColor} />
    </svg>
  );
};
