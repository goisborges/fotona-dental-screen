import React from 'react';

interface CategoryArtworkProps {
  label: string;
  parentLabel?: string;
  className?: string;
}

function RedLaserDots({
  points,
  r = 2.1,
}: {
  points: Array<[number, number]>;
  r?: number;
}) {
  return (
    <g>
      {points.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={r}
          fill="#d9381e"
          stroke="#7f1d1d"
          strokeWidth="0.4"
        />
      ))}
    </g>
  );
}

function ToothShape({ uid, rootFill }: { uid: string; rootFill?: 'none' | 'canals' }) {
  return (
    <g>
      <defs>
        <linearGradient id={`tooth-${uid}`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#d1d5db" />
          <stop offset="32%" stopColor="#ffffff" />
          <stop offset="72%" stopColor="#f3f4f6" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={`canal-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="45%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
      </defs>
      {/* Molar silhouette */}
      <path
        d="M 32 22 C 32 13, 44 12, 50 16 C 56 12, 68 13, 68 22 C 71 31, 69 40, 64 46 L 63 66 C 63 68, 56 68, 54 62 L 50 49 L 46 62 C 44 68, 37 68, 37 66 L 36 46 C 31 40, 29 31, 32 22 Z"
        fill={`url(#tooth-${uid})`}
        stroke="#9ca3af"
        strokeWidth="0.9"
      />
      {rootFill === 'canals' && (
        <g>
          {/* Coronal chamber + twin root canals */}
          <path
            d="M 42 20 L 58 20 L 59 38 L 61 63 L 56 63 L 52 44 L 48 44 L 44 63 L 39 63 L 41 38 Z"
            fill={`url(#canal-${uid})`}
          />
          {/* Cavitation bubbles */}
          <circle cx="50" cy="27" r="4.2" fill="#e0f2fe" opacity="0.85" />
          <circle cx="48.8" cy="25.8" r="1.4" fill="#ffffff" />
          <circle cx="50" cy="36" r="3.6" fill="#bae6fd" opacity="0.9" />
          <circle cx="49" cy="34.8" r="1.1" fill="#ffffff" />
          <circle cx="43" cy="52" r="1.8" fill="#e0f2fe" opacity="0.75" />
          <circle cx="57" cy="54" r="1.6" fill="#e0f2fe" opacity="0.75" />
        </g>
      )}
    </g>
  );
}

export const CategoryArtwork: React.FC<CategoryArtworkProps> = ({
  label,
  parentLabel,
  className = 'w-full h-full',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const u = label.trim().toUpperCase();
  const pU = (parentLabel || '').trim().toUpperCase();

  // 1. R-SWEEPS UPPER / LOWER TEETH or ENDODONTICS or R-SWEEPS tooth sub-groups
  if (
    u.includes('R-SWEEPS') ||
    u.includes('SWEEPS') ||
    u.includes('ENDO') ||
    pU.includes('R-SWEEPS') ||
    u.includes('INCISOR') ||
    u.includes('CANINE') ||
    u.includes('PREMOLAR') ||
    u.includes('MOLAR')
  ) {
    return (
      <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
        {/* Subtle soft red gingival base */}
        <path
          d="M 16 66 Q 50 54 84 66 Z"
          fill="#d8b4b4"
          opacity="0.45"
        />
        <ToothShape uid={`rs-${uid}`} rootFill="canals" />
        <RedLaserDots
          points={[
            [58, 4],
            [56, 9],
            [54, 14],
            [52, 19],
          ]}
          r={1.9}
        />
      </svg>
    );
  }

  // 2. HARD TISSUE / RESTORATIVE
  if (u.includes('HARD TISSUE') || u.includes('RESTOR')) {
    return (
      <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
        <ToothShape uid={`ht-${uid}`} />
        {/* Dark occlusal cavity prep */}
        <path
          d="M 38 22 C 42 18, 48 21, 52 20 C 57 18, 62 21, 61 25 C 58 29, 51 28, 46 29 C 40 29, 37 25, 38 22 Z"
          fill="#374151"
          stroke="#1f2937"
          strokeWidth="0.7"
        />
        <RedLaserDots
          points={[
            [58, 5],
            [55.5, 10],
            [53, 15],
            [50.5, 20],
          ]}
          r={1.9}
        />
      </svg>
    );
  }

  // 3. SOFT TISSUE-PERIO / PERIODONTICS
  if (u.includes('SOFT TISSUE') || u.includes('PERIO')) {
    return (
      <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
        {/* Pink gingival collar + inflammation on right */}
        <path
          d="M 12 66 Q 28 50 38 48 L 62 48 Q 74 52 88 66 Z"
          fill="#d9a09f"
          opacity="0.82"
        />
        <radialGradient id={`perio-glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
        <ToothShape uid={`st-${uid}`} />
        <ellipse cx="66" cy="52" rx="11" ry="8" fill={`url(#perio-glow-${uid})`} />
        <RedLaserDots
          points={[
            [80, 14],
            [77.5, 21],
            [75, 28],
            [72.5, 35],
            [70, 42],
          ]}
          r={2.0}
        />
      </svg>
    );
  }

  // 4. ORAL SURGERY / IMPLANTOLOGY
  if (u.includes('ORAL SURG') || u.includes('SURG') || u.includes('IMPLANT')) {
    return (
      <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
        <defs>
          <radialGradient id={`surg-glow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.92" />
            <stop offset="55%" stopColor="#f87171" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Alveolar bone + gingiva */}
        <path
          d="M 12 52 Q 30 44 50 47 Q 70 44 88 52 L 88 68 L 12 68 Z"
          fill="#d8c3a5"
          opacity="0.85"
        />
        <path
          d="M 12 52 Q 30 43 42 46 L 58 46 Q 70 43 88 52 L 88 57 Q 70 50 50 52 Q 30 50 12 57 Z"
          fill="#cf9291"
          opacity="0.9"
        />
        <ToothShape uid={`os-${uid}`} />
        {/* Thermal/surgical glow sites */}
        <circle cx="59" cy="31" r="8" fill={`url(#surg-glow-${uid})`} />
        <circle cx="71" cy="49" r="7.5" fill={`url(#surg-glow-${uid})`} />
        <circle cx="67" cy="61" r="7" fill={`url(#surg-glow-${uid})`} />
      </svg>
    );
  }

  // 5. PBM, PAIN MANAGEMENT
  if (u.includes('PBM') || u.includes('PAIN') || u.includes('COMFORT')) {
    return (
      <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`pbm-bw-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d1d5db" />
            <stop offset="100%" stopColor="#9ca3af" />
          </linearGradient>
          <linearGradient id={`pbm-warm-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fbd0be" />
            <stop offset="100%" stopColor="#e89d86" />
          </linearGradient>
          <clipPath id={`clip-left-${uid}`}>
            <rect x="0" y="0" width="50" height="68" />
          </clipPath>
          <clipPath id={`clip-right-${uid}`}>
            <rect x="50" y="0" width="50" height="68" />
          </clipPath>
        </defs>
        {/* Neck */}
        <path d="M 38 52 L 36 68 L 64 68 L 62 52 Z" fill="#d1b5a8" />
        {/* Left half greyscale face */}
        <g clipPath={`url(#clip-left-${uid})`}>
          <ellipse cx="50" cy="31" rx="20" ry="26" fill={`url(#pbm-bw-${uid})`} />
          <ellipse cx="42" cy="24" rx="4.2" ry="2.2" fill="#ffffff" stroke="#4b5563" strokeWidth="0.9" />
          <circle cx="42" cy="24" r="1.4" fill="#374151" />
          <path d="M 37 19 Q 42 16 47 19" fill="none" stroke="#4b5563" strokeWidth="1.2" />
          <path d="M 43 43 Q 46.5 41.5 50 43 Q 46.5 46 43 43 Z" fill="#9ca3af" />
        </g>
        {/* Right half warm color face */}
        <g clipPath={`url(#clip-right-${uid})`}>
          <ellipse cx="50" cy="31" rx="20" ry="26" fill={`url(#pbm-warm-${uid})`} />
          <ellipse cx="58" cy="24" rx="4.2" ry="2.2" fill="#ffffff" stroke="#4b5563" strokeWidth="0.9" />
          <circle cx="58" cy="24" r="1.4" fill="#1e293b" />
          <path d="M 53 19 Q 58 16 63 19" fill="none" stroke="#6b4f3b" strokeWidth="1.2" />
          <path d="M 50 43 Q 53.5 41.5 57 43 Q 53.5 46 50 43 Z" fill="#dc6b66" />
        </g>
        {/* Center seam & nose bridge */}
        <path d="M 50 18 L 50 36 L 47.5 37.5 Q 50 39 52.5 37.5" fill="none" stroke="#6b7280" strokeWidth="0.9" />
        {/* 6-dot red therapy matrix */}
        <RedLaserDots
          points={[
            [75, 45],
            [82, 43],
            [74, 51],
            [81, 49],
            [73, 57],
            [80, 55],
          ]}
          r={1.9}
        />
      </svg>
    );
  }

  // 6. AESTHETIC / NIGHTLASE
  if (u.includes('AESTH') || u.includes('NIGHT')) {
    return (
      <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#fde0cf" />
            <stop offset="65%" stopColor="#f4bba3" />
            <stop offset="100%" stopColor="#e29980" />
          </linearGradient>
        </defs>
        {/* Neck */}
        <path d="M 38 52 L 35 68 L 65 68 L 62 52 Z" fill="#e8ab94" />
        {/* Soft hairline halo */}
        <path d="M 27 32 C 26 10, 74 10, 73 32 Z" fill="#9ca3af" opacity="0.35" />
        {/* Face contour */}
        <ellipse cx="50" cy="31" rx="20" ry="26" fill={`url(#skin-${uid})`} />
        {/* Eyes & brows */}
        <path d="M 36 18.5 Q 41.5 15.5 46.5 18.5" fill="none" stroke="#5b4636" strokeWidth="1.2" />
        <path d="M 53.5 18.5 Q 58.5 15.5 64 18.5" fill="none" stroke="#5b4636" strokeWidth="1.2" />
        <ellipse cx="41.5" cy="23.5" rx="4.2" ry="2.2" fill="#ffffff" stroke="#5b4636" strokeWidth="0.8" />
        <ellipse cx="58.5" cy="23.5" rx="4.2" ry="2.2" fill="#ffffff" stroke="#5b4636" strokeWidth="0.8" />
        <circle cx="41.5" cy="23.5" r="1.5" fill="#2b4c7e" />
        <circle cx="58.5" cy="23.5" r="1.5" fill="#2b4c7e" />
        {/* Nose */}
        <path d="M 50 24 L 49 34.5 Q 50 36 51.5 34.5" fill="none" stroke="#c68572" strokeWidth="1" />
        {/* Lips */}
        <path d="M 43 43 Q 46.5 40.8 50 42 Q 53.5 40.8 57 43 Q 50 47.5 43 43 Z" fill="#e06666" />
        {/* Hand gently resting on cheek */}
        <path
          d="M 67 68 L 65 48 C 65 44, 68 41, 70 44 L 70 36 C 70 33, 73 33, 73 36 L 74 44 C 74 41, 77 41, 77 45 L 77 68 Z"
          fill="#fbd6c3"
          stroke="#d19a84"
          strokeWidth="0.8"
        />
      </svg>
    );
  }

  // 7. EXPERT
  if (u.includes('EXPERT')) {
    return (
      <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`exp-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="55%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>
        {/* Human head profile facing right */}
        <path
          d="M 38 64 L 38 54 C 31 48, 28 39, 28 30 C 28 14, 40 4, 54 4 C 65 4, 71 13, 71 22 L 76 31 C 77 33, 75 35, 72 36 L 72 41 C 72 43, 70 44, 69 45 L 69 50 C 69 54, 64 56, 58 56 L 58 64 Z"
          fill={`url(#exp-${uid})`}
          opacity="0.92"
        />
        {/* 3 horizontal white sliders inside head */}
        <line x1="36" y1="22" x2="62" y2="22" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="43" cy="22" r="3.4" fill="#e0f2fe" stroke="#ffffff" strokeWidth="1.2" />

        <line x1="36" y1="32" x2="62" y2="32" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="53" cy="32" r="3.4" fill="#e0f2fe" stroke="#ffffff" strokeWidth="1.2" />

        <line x1="36" y1="42" x2="62" y2="42" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="46" cy="42" r="3.4" fill="#e0f2fe" stroke="#ffffff" strokeWidth="1.2" />
      </svg>
    );
  }

  // 8. FAVOURITES / CUSTOM
  if (u.includes('FAVOUR') || u.includes('FAVOR') || u.includes('CUSTOM')) {
    return (
      <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={`fav-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f3c5b8" />
            <stop offset="100%" stopColor="#c97d6c" />
          </linearGradient>
        </defs>
        {/* Back folder flap */}
        <path
          d="M 34 15 L 47 10 L 52 14 L 68 8 C 70 7, 72 9, 72 11 L 72 52 L 34 62 Z"
          fill="#d49383"
          stroke="#ffffff"
          strokeWidth="1"
          opacity="0.88"
        />
        {/* Front tilted folder */}
        <path
          d="M 31 19 L 44 14 L 49 18 L 68 11 C 70 10, 72 12, 72 15 L 72 53 C 72 56, 70 57, 68 58 L 33 65 C 31 65, 30 63, 30 61 L 30 22 C 30 20, 30.5 19.3, 31 19 Z"
          fill={`url(#fav-${uid})`}
          stroke="#ffffff"
          strokeWidth="1.3"
        />
        {/* White user silhouette inside folder */}
        <circle cx="51" cy="33" r="6.8" fill="#ffffff" />
        <path
          d="M 38 54 C 38 45, 44 41, 51 40 C 58 39, 64 43, 64 51 Z"
          fill="#ffffff"
        />
      </svg>
    );
  }

  // Default fallback tooth illustration
  return (
    <svg viewBox="0 0 100 68" className={className} aria-hidden="true">
      <ToothShape uid={`def-${uid}`} />
    </svg>
  );
};
