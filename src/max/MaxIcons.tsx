import React from 'react';

export type MaxTileIconKey =
  | 'resurfacing'
  | 'benign-lesions'
  | 'telangiectasia'
  | 'vascular-lesions'
  | 'rosacea'
  | 'active-acne'
  | 'hair-removal'
  | 'wrinkles'
  | 'podiatry'
  | 'ndyag-surgery'
  | 'pain-relief'
  | 'expert'
  | 'hard-tissue'
  | 'soft-tissue-perio'
  | 'oral-surgery'
  | 'dental-aesthetics'
  | 'sleep-disordered-breathing';

export const MAX_CUSTOM_ICON_URLS: Partial<Record<MaxTileIconKey, string>> = {
  resurfacing: '/assets/aistudio/aes_resurfacing_2_Small_cd347e97.png',
  'benign-lesions': '/assets/aistudio/aes_benign_lesions_2_Small_e6d55231.png',
  telangiectasia: '/assets/aistudio/aes_telangiectasia_2_Small_3423a040.png',
  'vascular-lesions': '/assets/aistudio/aes_vascular_lesions_2_Small_95d11397.png',
  rosacea: '/assets/aistudio/aes_rosacea_2_Small_18b7bd9b.png',
  'active-acne': '/assets/aistudio/aes_active_acne_2_Small_4cc090c1.png',
  'hair-removal': '/assets/aistudio/aes_hair_removal_2_Small_983f6d7a.png',
  wrinkles: '/assets/aistudio/aes_wrinkles_2_Small_81965f0f.png',
  podiatry: '/assets/aistudio/aes_podiatry_2_Small_8b552b55.png',
  'ndyag-surgery': '/assets/aistudio/aes_ndyag_surgery_2_Small_93fb170c.png',
  'pain-relief': '/assets/aistudio/aes_pain_relief_2_Small_fbcf77dc.png',
  expert: '/assets/aistudio/aes_expert_2_Small_83c3d697.png',
  'hard-tissue': '/assets/aistudio/dent_hard_tissue_2_Small_3002fe01.png',
  'soft-tissue-perio': '/assets/aistudio/dent_soft_tissue_perio_2_Small_f7a4b88f.png',
  'oral-surgery': '/assets/aistudio/dent_oral_surgery_2_Small_52abbcf0.png',
};

export const MaxTileIcon: React.FC<{
  icon: MaxTileIconKey;
  size?: number;
  className?: string;
}> = ({ icon, size = 96, className = '' }) => {
  const customUrl = MAX_CUSTOM_ICON_URLS[icon];
  if (customUrl) {
    return (
      <img
        src={customUrl}
        alt={icon}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`rounded-full object-contain shrink-0 select-none ${
          icon === 'hair-removal' ? 'object-bottom' : 'object-center'
        } ${className}`}
      />
    );
  }

  const uid = `max-ic-${icon}`;

  if (icon === 'expert') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className={`shrink-0 select-none ${className}`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`${uid}-bg`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#3B82D6" />
            <stop offset="65%" stopColor="#1D5BBF" />
            <stop offset="100%" stopColor="#164396" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill={`url(#${uid}-bg)`} />
        <g stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round">
          <line x1="25" y1="33" x2="75" y2="33" />
          <line x1="25" y1="50" x2="75" y2="50" />
          <line x1="25" y1="67" x2="75" y2="67" />
        </g>
        <circle cx="40" cy="33" r="6.2" fill="#FFFFFF" />
        <circle cx="62" cy="50" r="6.2" fill="#FFFFFF" />
        <circle cx="45" cy="67" r="6.2" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`${uid}-clip`}>
          <circle cx="50" cy="50" r="49.2" />
        </clipPath>
        <radialGradient id={`${uid}-light`} cx="42%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#ECEFF2" />
          <stop offset="100%" stopColor="#DCE1E7" />
        </radialGradient>
        <radialGradient id={`${uid}-skin-bg`} cx="50%" cy="38%" r="68%">
          <stop offset="0%" stopColor="#F8E7DA" />
          <stop offset="68%" stopColor="#E6C3AB" />
          <stop offset="100%" stopColor="#D3A486" />
        </radialGradient>
        <radialGradient id={`${uid}-skin-warm`} cx="42%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#F6DFCE" />
          <stop offset="70%" stopColor="#DDA887" />
          <stop offset="100%" stopColor="#C28463" />
        </radialGradient>
        <linearGradient id={`${uid}-tooth`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#E5E9EE" />
          <stop offset="100%" stopColor="#C6CFD8" />
        </linearGradient>
        <radialGradient id={`${uid}-pain-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#EF4444" stopOpacity="0.92" />
          <stop offset="52%" stopColor="#DC2626" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g clipPath={`url(#${uid}-clip)`}>
        {/* AESTHETICS TILES */}
        {icon === 'resurfacing' && (
          <>
            <rect width="100" height="100" fill={`url(#${uid}-skin-bg)`} />
            {/* Face silhouette */}
            <path
              d="M22 100 C20 72, 19 42, 27 25 C34 12, 66 12, 73 25 C81 42, 80 72, 78 100 Z"
              fill="#F1CDB5"
            />
            {/* Hairline / headband accent matching video */}
            <path
              d="M15 36 Q50 18 85 36 L85 18 Q50 2 15 18 Z"
              fill="#D48491"
              opacity="0.72"
            />
            {/* Subtle brows & eyes */}
            <path d="M30 49 Q38 45 45 48" stroke="#7A523B" strokeWidth="1.9" fill="none" strokeLinecap="round" />
            <path d="M55 48 Q62 45 70 49" stroke="#7A523B" strokeWidth="1.9" fill="none" strokeLinecap="round" />
            <ellipse cx="38" cy="54" rx="4.5" ry="2.2" fill="#5A3D2E" opacity="0.75" />
            <ellipse cx="62" cy="54" rx="4.5" ry="2.2" fill="#5A3D2E" opacity="0.75" />
            {/* Delicate resurfacing micro-grid on forehead */}
            <g fill="#B91C1C" opacity="0.32">
              {[36, 43, 50, 57, 64].map((x) =>
                [31, 36, 41].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.05" />)
              )}
            </g>
            {/* Lips */}
            <path d="M41 79 Q50 84 59 79" stroke="#B86B6B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        )}

        {icon === 'benign-lesions' && (
          <>
            <rect width="100" height="100" fill="#DFC0A8" />
            <ellipse cx="48" cy="52" rx="46" ry="52" fill={`url(#${uid}-skin-bg)`} />
            <path d="M24 38 Q35 33 46 37" stroke="#6E4936" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M28 46 Q36 42 44 46" stroke="#3E2A1E" strokeWidth="2.1" fill="none" strokeLinecap="round" />
            <path d="M62 28 C66 44, 67 66, 61 84" stroke="#C59173" strokeWidth="1.5" fill="none" opacity="0.6" />
            {/* Benign nevus / lesion */}
            <circle cx="56" cy="58" r="3.6" fill="#4A2C21" />
            <circle cx="56" cy="58" r="7.5" fill="none" stroke="#991B1B" strokeWidth="1.1" strokeDasharray="2 2" opacity="0.65" />
            <circle cx="42" cy="72" r="2.1" fill="#5A3628" opacity="0.7" />
          </>
        )}

        {icon === 'telangiectasia' && (
          <>
            <rect width="100" height="100" fill="#E8CFC0" />
            <path d="M10 100 L34 32 L68 38 L88 100 Z" fill={`url(#${uid}-skin-warm)`} opacity="0.75" />
            <path d="M24 72 Q46 58 64 76" stroke="#C18C72" strokeWidth="1.8" fill="none" />
            {/* Fine branched red capillaries */}
            <g fill="none" stroke="#B91C1C" strokeLinecap="round" opacity="0.88">
              <path d="M36 48 Q45 52 54 44 T68 50" strokeWidth="1.35" />
              <path d="M44 50 Q48 58 43 66" strokeWidth="1.1" />
              <path d="M54 45 Q59 54 63 62" strokeWidth="1.0" />
              <path d="M32 58 Q40 60 47 56" strokeWidth="0.95" />
              <path d="M52 60 Q60 57 69 65" strokeWidth="0.95" />
            </g>
          </>
        )}

        {icon === 'vascular-lesions' && (
          <>
            <rect width="100" height="100" fill={`url(#${uid}-skin-bg)`} />
            {/* Partial face framing eye + cheek */}
            <path d="M20 42 Q32 34 45 40" stroke="#5E4030" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <ellipse cx="34" cy="48" rx="7" ry="4" fill="#FFFFFF" />
            <circle cx="34" cy="48" r="2.7" fill="#3B2B23" />
            <path d="M68 30 C76 52, 74 74, 62 94" stroke="#B88164" strokeWidth="1.6" fill="none" opacity="0.55" />
            {/* Cherry angioma / spider vascular spot */}
            <circle cx="52" cy="64" r="11" fill="#DC2626" opacity="0.16" />
            <circle cx="52" cy="64" r="4.2" fill="#B91C1C" />
            <g stroke="#B91C1C" strokeWidth="0.9" strokeLinecap="round" opacity="0.72">
              <line x1="52" y1="64" x2="43" y2="59" />
              <line x1="52" y1="64" x2="62" y2="60" />
              <line x1="52" y1="64" x2="45" y2="72" />
              <line x1="52" y1="64" x2="60" y2="73" />
            </g>
          </>
        )}

        {icon === 'rosacea' && (
          <>
            <rect width="100" height="100" fill="#EAD4C7" />
            <path
              d="M14 100 C16 65, 22 30, 38 14 L86 14 L86 100 Z"
              fill={`url(#${uid}-skin-bg)`}
            />
            <ellipse cx="52" cy="58" rx="22" ry="16" fill="#E14D5C" opacity="0.46" />
            <ellipse cx="50" cy="57" rx="13" ry="9" fill="#C81E3A" opacity="0.34" />
            <path d="M40 34 Q54 30 68 35" stroke="#6B4433" strokeWidth="2.1" fill="none" strokeLinecap="round" />
            <ellipse cx="54" cy="42" rx="5.5" ry="2.5" fill="#462F24" opacity="0.7" />
            <g fill="#B91C1C" opacity="0.5">
              <circle cx="46" cy="56" r="1.2" />
              <circle cx="55" cy="54" r="1.4" />
              <circle cx="58" cy="62" r="1.2" />
              <circle cx="43" cy="62" r="1.1" />
            </g>
          </>
        )}

        {icon === 'active-acne' && (
          <>
            <rect width="100" height="100" fill={`url(#${uid}-skin-warm)`} />
            <path d="M22 24 C16 48, 16 74, 24 94" stroke="#8C5E44" strokeWidth="1.5" fill="none" opacity="0.35" />
            <g>
              {[
                [36, 40, 3.2],
                [52, 34, 2.5],
                [63, 47, 3.8],
                [44, 57, 3.5],
                [58, 66, 2.8],
                [34, 68, 2.6],
                [71, 61, 2.2],
                [49, 46, 2.1],
              ].map(([cx, cy, r], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r={r * 1.9} fill="#DC2626" opacity="0.22" />
                  <circle cx={cx} cy={cy} r={r} fill="#B91C1C" opacity="0.76" />
                  <circle cx={cx - 0.5} cy={cy - 0.5} r={r * 0.35} fill="#FEE2E2" opacity="0.85" />
                </g>
              ))}
            </g>
          </>
        )}

        {icon === 'hair-removal' && (
          <>
            <rect width="100" height="100" fill="#F6F3EF" />
            {/* Stylized smooth legs silhouette echoing video */}
            <path
              d="M27 8 C31 32, 35 56, 38 78 L46 78 C46 54, 48 30, 50 8 Z"
              fill={`url(#${uid}-skin-bg)`}
            />
            <path
              d="M52 8 C54 30, 56 54, 56 78 L64 78 C67 56, 71 32, 75 8 Z"
              fill="#E5BBA0"
            />
            <path
              d="M38 78 L46 78 L44 96 L36 96 Z"
              fill="#D9A88B"
            />
            <path
              d="M56 78 L64 78 L66 96 L58 96 Z"
              fill="#D9A88B"
            />
            <path d="M36 22 C39 42, 41 62, 42 75" stroke="#FFFFFF" strokeWidth="1.6" fill="none" opacity="0.45" />
            <path d="M62 22 C60 42, 59 62, 59 75" stroke="#FFFFFF" strokeWidth="1.4" fill="none" opacity="0.35" />
          </>
        )}

        {icon === 'wrinkles' && (
          <>
            <rect width="100" height="100" fill="#E9E4DF" />
            {/* Shoulders */}
            <path d="M12 100 Q26 84 50 84 Q74 84 88 100 Z" fill="#DDA989" />
            {/* Oval face */}
            <ellipse cx="50" cy="48" rx="26" ry="33" fill={`url(#${uid}-skin-bg)`} />
            {/* Hair frame */}
            <path
              d="M24 44 C20 22, 32 10, 50 10 C68 10, 80 22, 76 44 C73 30, 62 24, 50 24 C38 24, 27 30, 24 44 Z"
              fill="#4A3429"
            />
            {/* Forehead wrinkle contour lines */}
            <path d="M36 31 Q50 28 64 31" stroke="#A66E51" strokeWidth="1.1" fill="none" opacity="0.65" />
            <path d="M39 36 Q50 33 61 36" stroke="#A66E51" strokeWidth="1.0" fill="none" opacity="0.55" />
            {/* Eyes */}
            <path d="M34 45 Q40 42 46 45" stroke="#4D3326" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <path d="M54 45 Q60 42 66 45" stroke="#4D3326" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <circle cx="40" cy="48" r="2.1" fill="#3B2A22" />
            <circle cx="60" cy="48" r="2.1" fill="#3B2A22" />
            {/* Nose + smile lines */}
            <path d="M50 48 L48 60 L53 60" stroke="#B67C5E" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            <path d="M40 69 Q50 75 60 69" stroke="#B86B6B" strokeWidth="2.1" fill="none" strokeLinecap="round" />
          </>
        )}

        {icon === 'podiatry' && (
          <>
            <rect width="100" height="100" fill="#F2F1EF" />
            {/* Clean bare foot / heel profile */}
            <path
              d="M52 10 L70 10 L69 48 C69 62, 62 72, 48 78 L24 85 C19 86, 17 82, 21 78 L42 60 C48 53, 52 44, 52 32 Z"
              fill={`url(#${uid}-skin-bg)`}
              stroke="#C99679"
              strokeWidth="1.2"
            />
            <ellipse cx="22" cy="80" rx="5" ry="3.2" fill="#E3B398" />
            <circle cx="24" cy="79" r="6" fill="none" stroke="#1D5BBF" strokeWidth="1.3" strokeDasharray="2 2" opacity="0.5" />
          </>
        )}

        {icon === 'ndyag-surgery' && (
          <>
            <rect width="100" height="100" fill="#EFE4DB" />
            <path d="M10 100 Q48 52 100 48 L100 100 Z" fill={`url(#${uid}-skin-warm)`} />
            {/* Angled laser handpiece tip */}
            <g transform="translate(18, 12) rotate(36)">
              <rect x="0" y="0" width="38" height="11" rx="3" fill="#475569" />
              <rect x="34" y="2.5" width="12" height="6" rx="1" fill="#94A3B8" />
            </g>
            {/* Precision laser beam */}
            <line x1="50" y1="44" x2="66" y2="62" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="3 2" />
            <circle cx="66" cy="62" r="5" fill={`url(#${uid}-pain-glow)`} />
          </>
        )}

        {icon === 'pain-relief' && (
          <>
            <rect width="100" height="100" fill="#E6E9ED" />
            {/* Head, neck, shoulder profile */}
            <path
              d="M36 10 C54 10, 62 24, 60 39 L58 50 L82 66 L82 100 L24 100 L24 62 Q32 54 34 42 C24 34, 24 10, 36 10 Z"
              fill="#D4B8A7"
            />
            <path d="M22 72 Q52 60 84 74 L84 100 L22 100 Z" fill="#C4CED6" />
            {/* Glowing crimson pain target over neck/trapezius */}
            <circle cx="56" cy="57" r="22" fill={`url(#${uid}-pain-glow)`} />
            <circle cx="56" cy="57" r="9" fill="none" stroke="#DC2626" strokeWidth="1.4" opacity="0.65" />
          </>
        )}

        {/* DENTISTRY TILES */}
        {icon === 'hard-tissue' && (
          <>
            <rect width="100" height="100" fill={`url(#${uid}-light)`} />
            <path
              d="M32 34 C29 24, 39 20, 50 25 C61 20, 71 24, 68 34 C66 49, 65 70, 59 77 C55 80, 53 64, 50 61 C47 64, 45 80, 41 77 C35 70, 34 49, 32 34 Z"
              fill={`url(#${uid}-tooth)`}
              stroke="#9EA8B3"
              strokeWidth="1.2"
            />
            {/* Dark caries lesion */}
            <path d="M48 25 C54 21, 63 25, 61 34 C56 37, 49 34, 48 25 Z" fill="#2A1D19" />
            <line x1="74" y1="12" x2="55" y2="29" stroke="#B91C1C" strokeWidth="2.8" strokeDasharray="3 2.5" />
            <circle cx="55" cy="29" r="3.5" fill="#EF4444" opacity="0.6" />
          </>
        )}

        {icon === 'soft-tissue-perio' && (
          <>
            <rect width="100" height="100" fill={`url(#${uid}-light)`} />
            <path
              d="M33 32 C30 22, 40 18, 50 23 C60 18, 70 22, 67 32 C65 47, 64 68, 58 75 C54 78, 52 62, 50 59 C48 62, 46 78, 42 75 C36 68, 35 47, 33 32 Z"
              fill={`url(#${uid}-tooth)`}
              stroke="#9EA8B3"
              strokeWidth="1.2"
            />
            <path d="M18 54 Q34 47 50 55 Q66 47 82 54 L82 69 Q50 75 18 69 Z" fill="#DC2626" opacity="0.28" />
            <line x1="76" y1="16" x2="62" y2="52" stroke="#B91C1C" strokeWidth="2.6" strokeDasharray="3 2.5" />
          </>
        )}

        {icon === 'oral-surgery' && (
          <>
            <rect width="100" height="100" fill={`url(#${uid}-light)`} />
            <path
              d="M34 33 C31 24, 41 20, 50 24 C59 20, 69 24, 66 33 C64 48, 63 68, 58 75 C54 78, 52 62, 50 60 C48 62, 46 78, 42 75 C37 68, 36 48, 34 33 Z"
              fill={`url(#${uid}-tooth)`}
              stroke="#9EA8B3"
              strokeWidth="1.2"
            />
            <path d="M22 50 Q50 56 78 50 L78 72 Q50 78 22 72 Z" fill="#EF4444" opacity="0.22" />
            <path d="M40 53 L58 61" stroke="#B91C1C" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="76" y1="18" x2="54" y2="58" stroke="#B91C1C" strokeWidth="2.4" strokeDasharray="3 2.5" />
          </>
        )}

        {icon === 'dental-aesthetics' && (
          <>
            <rect width="100" height="100" fill={`url(#${uid}-light)`} />
            <path
              d="M31 35 C28 24, 39 19, 50 24 C61 19, 72 24, 69 35 C67 51, 66 72, 60 79 C56 82, 53 65, 50 62 C47 65, 44 82, 40 79 C34 72, 33 51, 31 35 Z"
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth="1.4"
            />
            {/* Clean aesthetic sparkle */}
            <path d="M71 22 L73 29 L80 31 L73 33 L71 40 L69 33 L62 31 L69 29 Z" fill="#1D5BBF" opacity="0.72" />
          </>
        )}

        {icon === 'sleep-disordered-breathing' && (
          <>
            <rect width="100" height="100" fill="#EAD4CC" />
            {/* Open mouth / soft palate / uvula illustration echoing video tile */}
            <ellipse cx="50" cy="52" rx="31" ry="36" fill="#C97B7B" stroke="#9F5353" strokeWidth="2" />
            <ellipse cx="50" cy="53" rx="22" ry="27" fill="#5C1D24" />
            {/* Upper teeth arch */}
            <path d="M31 38 Q50 28 69 38 Q50 36 31 38 Z" fill="#FFFFFF" />
            {/* Soft palate & uvula */}
            <path d="M33 44 Q43 39 47 50 Q50 58 53 50 Q57 39 67 44" fill="#A94A54" />
            {/* Tongue */}
            <ellipse cx="50" cy="70" rx="16" ry="9" fill="#D46F76" />
          </>
        )}
      </g>

      <circle cx="50" cy="50" r="49.2" fill="none" stroke="#CBD5E1" strokeWidth="1.2" />
    </svg>
  );
};

export const MaxPulseWaveIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 28 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 18 L6 6 L10 18 L14 4 L18 18 L22 9 L26 18" />
  </svg>
);

export const MaxHandpieceUtilityIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 28 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 17 L16 6 L20 10 L9 21 Z" />
    <path d="M18 8 L22 4" />
    <path d="M4 20 L6 18" />
  </svg>
);

export const MaxSquarePulseIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 28 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
    <path d="M2 18 H8 V6 H20 V18 H26" />
  </svg>
);

export const MaxFreqWaveGraphic: React.FC<{ className?: string }> = ({ className = 'w-14 h-6' }) => (
  <svg viewBox="0 0 80 28" className={className} fill="none" stroke="#475569" strokeWidth="2" aria-hidden="true">
    <path d="M2 22 H12 V6 H19 V22 H26 V6 H33 V22 H40 V6 H47 V22 H54 V6 H61 V22 H68 V6 H74 V22 H78" />
  </svg>
);

export const MaxSpotSizeGraphic: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 40 40" className={className} fill="none" stroke="#475569" strokeWidth="1.8" aria-hidden="true">
    <circle cx="20" cy="20" r="14" />
    <path d="M12 20 H28" strokeLinecap="round" />
    <path d="M15 17 L12 20 L15 23" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M25 17 L28 20 L25 23" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const MaxStarburstIcon: React.FC<{ active: boolean; size?: number }> = ({
  active,
  size = 44,
}) => {
  const color = active ? '#FFFFFF' : '#94A3B8';
  const rays = Array.from({ length: 16 }, (_, idx) => {
    const angle = (idx * 360) / 16;
    const inner = idx % 2 === 0 ? 7 : 9;
    const outer = idx % 2 === 0 ? 20 : 15;
    const rad = (angle * Math.PI) / 180;
    return {
      x1: 24 + Math.cos(rad) * inner,
      y1: 24 + Math.sin(rad) * inner,
      x2: 24 + Math.cos(rad) * outer,
      y2: 24 + Math.sin(rad) * outer,
    };
  });

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle
        cx="24"
        cy="24"
        r="22"
        fill={active ? '#8B1E24' : '#F8FAFC'}
        stroke={active ? '#70161B' : '#CBD5E1'}
        strokeWidth="1.5"
      />
      {rays.map((r, i) => (
        <line
          key={i}
          x1={r.x1}
          y1={r.y1}
          x2={r.x2}
          y2={r.y2}
          stroke={color}
          strokeWidth={active ? 1.9 : 1.5}
          strokeLinecap="round"
        />
      ))}
      <circle cx="24" cy="24" r="5" fill={color} />
    </svg>
  );
};
