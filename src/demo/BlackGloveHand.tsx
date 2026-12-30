import React from 'react';

export interface GloveRipple {
  id: number;
  x: number;
  y: number;
  color?: string;
}

interface BlackGloveHandProps {
  /** Fingertip target X in the 1024×600 console coordinate space. */
  x: number;
  /** Fingertip target Y in the 1024×600 console coordinate space. */
  y: number;
  /** True while actively pressing or dragging across the touchscreen glass. */
  isPressing: boolean;
  /** Controls visibility smoothly during intro/outro cards. */
  visible?: boolean;
  /** Active expanding ripple waves rendered beneath the gloved fingertip. */
  ripples?: GloveRipple[];
}

/**
 * Realistic illustrated black nitrile-gloved dentist hand pointing with its
 * index finger. Anchored so SVG point (24, 16) aligns exactly to (x, y).
 */
export const BlackGloveHand: React.FC<BlackGloveHandProps> = ({
  x,
  y,
  isPressing,
  visible = true,
  ripples = [],
}) => {
  const pressOffset = isPressing ? 3 : 0;
  const pressScale = isPressing ? 0.945 : 1;
  const rotateDeg = isPressing ? -11 : -6;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden select-none"
    >
      {/* Expanding touch ripples directly beneath fingertip */}
      {ripples.map((r) => {
        const ringColor = r.color ?? '#22C55E';
        return (
          <React.Fragment key={r.id}>
            <span
              style={{
                left: `${r.x}px`,
                top: `${r.y}px`,
                width: '56px',
                height: '56px',
                border: `2.5px solid ${ringColor}`,
                boxShadow: `0 0 14px ${ringColor}88`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute rounded-full animate-ping opacity-75"
            />
            <span
              style={{
                left: `${r.x}px`,
                top: `${r.y}px`,
                width: '28px',
                height: '28px',
                backgroundColor: `${ringColor}40`,
                border: `2px solid ${ringColor}`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute rounded-full"
            />
          </React.Fragment>
        );
      })}

      {/* Soft glass contact shadow right under fingertip when pressing */}
      {visible && (
        <div
          style={{
            left: `${x}px`,
            top: `${y}px`,
            transform: `translate(-50%, -50%) scale(${isPressing ? 1.05 : 0.72})`,
            opacity: isPressing ? 0.48 : 0.16,
          }}
          className="absolute w-10 h-6 rounded-full bg-black/70 blur-[6px] transition-all duration-100"
        />
      )}

      {/* Layered realistic black nitrile examination glove hand */}
      <div
        style={{
          left: `${x}px`,
          top: `${y + pressOffset}px`,
          transform: `translate(-24px, -16px) scale(${pressScale}) rotate(${rotateDeg}deg)`,
          transformOrigin: '24px 16px',
          opacity: visible ? 1 : 0,
        }}
        className="absolute transition-opacity duration-300 will-change-transform"
      >
        <svg
          width="240"
          height="320"
          viewBox="0 0 240 320"
          fill="none"
          style={{
            filter: isPressing
              ? 'drop-shadow(0 8px 12px rgba(0,0,0,0.48))'
              : 'drop-shadow(0 20px 26px rgba(0,0,0,0.52))',
          }}
        >
          <defs>
            {/* Primary matte black nitrile base gradient */}
            <linearGradient
              id="glove-main"
              x1="15%"
              y1="5%"
              x2="92%"
              y2="90%"
            >
              <stop offset="0%" stopColor="#2A2F38" />
              <stop offset="28%" stopColor="#1B1F26" />
              <stop offset="68%" stopColor="#12151A" />
              <stop offset="100%" stopColor="#0A0C0F" />
            </linearGradient>

            {/* Extended index finger specular highlight (cool clinic overhead reflection) */}
            <linearGradient
              id="glove-index-sheen"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="12%"
            >
              <stop offset="0%" stopColor="#586375" stopOpacity="0.88" />
              <stop offset="42%" stopColor="#353C48" stopOpacity="0.62" />
              <stop offset="85%" stopColor="#14181E" stopOpacity="0" />
            </linearGradient>

            {/* Back-of-hand subtle nitrile dome sheen */}
            <radialGradient id="glove-palm-sheen" cx="38%" cy="30%" r="58%">
              <stop offset="0%" stopColor="#4B5668" stopOpacity="0.58" />
              <stop offset="52%" stopColor="#262C36" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#0D1014" stopOpacity="0" />
            </radialGradient>

            {/* Curled fingers depth shading */}
            <linearGradient
              id="glove-curl"
              x1="10%"
              y1="0%"
              x2="90%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#313742" />
              <stop offset="55%" stopColor="#171B21" />
              <stop offset="100%" stopColor="#0B0D11" />
            </linearGradient>

            {/* Rolled cuff rim highlight */}
            <linearGradient
              id="glove-cuff"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#12151A" />
              <stop offset="35%" stopColor="#3E4756" />
              <stop offset="72%" stopColor="#232933" />
              <stop offset="100%" stopColor="#0C0E12" />
            </linearGradient>
          </defs>

          {/* Main Hand & Extended Index Finger Silhouette */}
          <path
            d="M 11 19
               C 9 9, 17 3, 27 4
               C 36 5, 42 12, 46 25
               L 68 98
               C 74 91, 86 90, 96 97
               L 101 102
               C 109 96, 122 97, 131 106
               L 135 113
               C 145 109, 158 113, 164 125
               L 176 154
               C 188 182, 198 220, 212 268
               L 228 318
               L 118 320
               L 102 272
               C 84 246, 56 226, 36 205
               C 23 191, 18 175, 23 161
               C 28 148, 41 144, 54 150
               L 60 154
               L 19 42
               C 14 31, 12 24, 11 19 Z"
            fill="url(#glove-main)"
            stroke="#080A0C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Broad back-of-hand soft matte nitrile sheen */}
          <ellipse
            cx="104"
            cy="176"
            rx="56"
            ry="66"
            transform="rotate(-14 104 176)"
            fill="url(#glove-palm-sheen)"
          />

          {/* Extended index finger glossy ridge highlight */}
          <path
            d="M 18 18
               C 22 10, 31 10, 36 19
               L 65 105
               C 62 111, 53 114, 48 111
               Z"
            fill="url(#glove-index-sheen)"
          />

          {/* Realistic fingertip nailbed contour & glossy tip highlight */}
          <ellipse
            cx="26"
            cy="18"
            rx="8.5"
            ry="11"
            transform="rotate(-18 26 18)"
            fill="#475366"
            opacity="0.52"
          />
          <ellipse
            cx="24"
            cy="15"
            rx="4.2"
            ry="6"
            transform="rotate(-20 24 15)"
            fill="#7D8CA3"
            opacity="0.45"
          />

          {/* Index finger knuckle creases */}
          <path
            d="M 27 56 Q 38 51 47 54"
            stroke="#0A0C10"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M 29 59 Q 39 55 47 57"
            stroke="#465164"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.45"
          />
          <path
            d="M 38 92 Q 51 86 62 89"
            stroke="#0A0C10"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />

          {/* Curled Middle Finger */}
          <path
            d="M 67 100 C 74 90, 91 91, 99 102 L 116 146 C 110 157, 94 160, 84 152 Z"
            fill="url(#glove-curl)"
            stroke="#0B0D11"
            strokeWidth="1.4"
          />
          <path
            d="M 76 105 C 83 102, 92 106, 98 119 L 106 138"
            stroke="#4E5B6E"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.34"
          />

          {/* Curled Ring Finger */}
          <path
            d="M 100 105 C 109 96, 125 99, 133 111 L 146 150 C 141 162, 125 164, 115 155 Z"
            fill="url(#glove-curl)"
            stroke="#0B0D11"
            strokeWidth="1.4"
          />
          <path
            d="M 109 110 C 116 108, 124 112, 129 124 L 136 142"
            stroke="#4E5B6E"
            strokeWidth="3.8"
            strokeLinecap="round"
            opacity="0.3"
          />

          {/* Curled Pinky Finger */}
          <path
            d="M 134 116 C 143 109, 158 114, 164 127 L 172 158 C 166 168, 152 169, 144 160 Z"
            fill="url(#glove-curl)"
            stroke="#0B0D11"
            strokeWidth="1.4"
          />
          <path
            d="M 143 122 C 149 120, 156 125, 160 135"
            stroke="#4E5B6E"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.28"
          />

          {/* Thumb tucked slightly below palm edge */}
          <path
            d="M 28 160 C 42 145, 68 156, 86 184 C 95 198, 92 216, 78 220 C 62 224, 39 208, 28 188 C 21 176, 22 166, 28 160 Z"
            fill="url(#glove-curl)"
            stroke="#090B0E"
            strokeWidth="1.5"
          />
          <path
            d="M 38 164 C 50 158, 66 168, 76 186"
            stroke="#58657A"
            strokeWidth="4.2"
            strokeLinecap="round"
            opacity="0.32"
          />

          {/* Subtle stretched-nitrile wrist crease folds */}
          <path
            d="M 105 248 Q 148 232 194 244"
            stroke="#080A0E"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M 112 260 Q 152 246 200 258"
            stroke="#3C4655"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.38"
          />

          {/* Rolled matte nitrile cuff seam */}
          <path
            d="M 108 278 Q 158 262 214 274 L 228 318 L 118 320 Z"
            fill="url(#glove-cuff)"
          />
          <path
            d="M 107 278 Q 158 261 215 273"
            stroke="#5E6B80"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.52"
          />
        </svg>
      </div>
    </div>
  );
};
