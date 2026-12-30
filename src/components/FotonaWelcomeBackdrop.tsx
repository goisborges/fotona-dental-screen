import React, { useId } from 'react';

interface FotonaWelcomeBackdropProps {
  /** Additional classes applied to the root SVG element */
  className?: string;
}

/**
 * High-fidelity sculpted molar + concentric acoustic wave background motif
 * matching the Fotona Android GUI procedure groups welcome screen.
 */
export const FotonaWelcomeBackdrop: React.FC<FotonaWelcomeBackdropProps> = ({
  className = '',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');

  const toothClipId = `fw-tooth-clip-${uid}`;
  const featherMaskId = `fw-feather-mask-${uid}`;
  const softEdgeBlurId = `fw-soft-blur-${uid}`;
  const overallBlurId = `fw-overall-blur-${uid}`;
  const ringBlurId = `fw-ring-blur-${uid}`;
  const baseGradId = `fw-base-grad-${uid}`;
  const sideShadowId = `fw-side-shadow-${uid}`;
  const furcationShadowId = `fw-furcation-shadow-${uid}`;
  const topFadeId = `fw-top-fade-${uid}`;
  const rootTipFadeId = `fw-tip-fade-${uid}`;
  const coralCenterGradId = `fw-coral-center-${uid}`;

  // Tilted molar silhouette with rounded left cusp, occlusal valley,
  // furcation arch, and long tapered root curving toward bottom-right.
  const toothPath =
    'M 450,8 ' +
    'C 418,34 382,62 346,74 ' +
    'C 312,85 278,80 250,100 ' +
    'C 224,118 214,154 228,192 ' +
    'C 242,226 270,256 294,296 ' +
    'C 324,346 356,406 382,438 ' +
    'C 396,456 418,452 426,426 ' +
    'C 430,398 416,326 402,268 ' +
    'C 396,244 402,226 416,232 ' +
    'C 426,236 436,256 450,280 Z';

  // Concentric acoustic ripple center positioned on the rounded left cusp
  const cx = 282;
  const cy = 152;

  // Evenly spaced concentric white ripple rings inside the tooth
  const waveRadii: number[] = [];
  for (let r = 10; r <= 390; r += 10.5) {
    waveRadii.push(r);
  }

  return (
    <svg
      viewBox="0 0 428 528"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-full ${className}`}
    >
      <defs>
        {/* Soft outer blur for the airbrushed tooth silhouette & feather mask */}
        <filter id={softEdgeBlurId} x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="8" />
        </filter>

        {/* Light overall blur so the tooth wave motif recedes gently behind crisp text */}
        <filter id={overallBlurId} x="-12%" y="-12%" width="124%" height="124%">
          <feGaussianBlur stdDeviation="1.9" />
        </filter>

        {/* Subtle softness on the coral target rings */}
        <filter id={ringBlurId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>

        {/* Feathered luminance mask so the wave rings melt smoothly into the white background */}
        <mask id={featherMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="460" height="528">
          <rect x="0" y="0" width="460" height="528" fill="#000000" />
          <path
            d={toothPath}
            fill="#FFFFFF"
            filter={`url(#${softEdgeBlurId})`}
          />
        </mask>

        <clipPath id={toothClipId}>
          <path d={toothPath} />
        </clipPath>

        {/* Subtle light-gray groove base beneath the white concentric rings */}
        <linearGradient id={baseGradId} x1="0%" y1="0%" x2="100%" y2="85%">
          <stop offset="0%" stopColor="#F5F6F7" />
          <stop offset="28%" stopColor="#E4E7EA" />
          <stop offset="56%" stopColor="#DADEE2" />
          <stop offset="82%" stopColor="#E5E8EB" />
          <stop offset="100%" stopColor="#F0F2F4" />
        </linearGradient>

        {/* Soft directional shadow along the left crown underside & tapered root flank */}
        <linearGradient id={sideShadowId} x1="12%" y1="35%" x2="88%" y2="55%">
          <stop offset="0%" stopColor="#C8CDD3" stopOpacity="0.28" />
          <stop offset="24%" stopColor="#D4D8DD" stopOpacity="0.14" />
          <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.0" />
          <stop offset="78%" stopColor="#CCD1D6" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#C2C7CD" stopOpacity="0.22" />
        </linearGradient>

        {/* Gentle darker shading tucked inside the root furcation and lower crown curve */}
        <radialGradient id={furcationShadowId} cx="78%" cy="48%" r="42%">
          <stop offset="0%" stopColor="#BFC5CB" stopOpacity="0.25" />
          <stop offset="55%" stopColor="#D2D6DB" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        {/* Soft white veil at the upper-right occlusal tip for airy depth */}
        <linearGradient id={topFadeId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Soft white veil toward the rounded apex of the root */}
        <radialGradient id={rootTipFadeId} cx="94%" cy="84%" r="16%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        {/* Warm airy glow right behind the coral target rings on the cusp */}
        <radialGradient id={coralCenterGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="52%" stopColor="#FAF7F6" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Softened overall layer so the tooth motif feels airy and subtle */}
      <g filter={`url(#${overallBlurId})`} opacity="0.82">
        {/* Soft ambient outer contour halo matching the reference's feathered silhouette */}
        <path
          d={toothPath}
          fill="#E4E7EA"
          opacity="0.32"
          filter={`url(#${softEdgeBlurId})`}
        />

        {/* Main feathered sculpted molar with concentric white acoustic wave ridges */}
        <g mask={`url(#${featherMaskId})`}>
          {/* Base grey tooth shading */}
          <path d={toothPath} fill={`url(#${baseGradId})`} />

          {/* Concentric white wave crests */}
          <g clipPath={`url(#${toothClipId})`}>
            {waveRadii.map((r, idx) => (
              <circle
                key={r}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="4.9"
                strokeOpacity={idx < 4 ? 0.94 : 0.86}
              />
            ))}

            {/* Directional 3D shading draped softly over both crests and grooves */}
            <path d={toothPath} fill={`url(#${sideShadowId})`} />
            <rect x="190" y="0" width="270" height="528" fill={`url(#${furcationShadowId})`} />
            <rect x="190" y="0" width="270" height="220" fill={`url(#${topFadeId})`} />
            <rect x="260" y="340" width="200" height="160" fill={`url(#${rootTipFadeId})`} />

            {/* Bright white soft highlight under the coral target area on the cusp */}
            <circle cx={cx} cy={cy} r="58" fill={`url(#${coralCenterGradId})`} />
          </g>
        </g>
      </g>

      {/* Three translucent coral/salmon concentric laser-wave target rings on the cusp */}
      <g filter={`url(#${ringBlurId})`}>
        <circle
          cx={cx}
          cy={cy}
          r="38"
          fill="none"
          stroke="#EAB1A2"
          strokeOpacity="0.32"
          strokeWidth="3.8"
        />
        <circle
          cx={cx}
          cy={cy}
          r="25"
          fill="none"
          stroke="#E39A88"
          strokeOpacity="0.50"
          strokeWidth="3.2"
        />
        <circle
          cx={cx}
          cy={cy}
          r="12.5"
          fill="none"
          stroke="#DC8672"
          strokeOpacity="0.66"
          strokeWidth="2.8"
        />
      </g>
    </svg>
  );
};
