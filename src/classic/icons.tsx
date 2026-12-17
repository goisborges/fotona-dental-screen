import React, { SVGProps } from 'react';

export interface ClassicIconProps
  extends Omit<SVGProps<SVGSVGElement>, 'width' | 'height'> {
  size?: number; // rendered HEIGHT in px; width follows the viewBox ratio
  className?: string;
  title?: string; // accessible label; omit = aria-hidden decorative icon
}

export type ClassicIconName =
  | 'laserEnergy'
  | 'frequency'
  | 'waterFlow'
  | 'airFlow'
  | 'spotSize'
  | 'fluence'
  | 'durationClock'
  | 'thermalEffect'
  | 'ablativeEffect'
  | 'powerButton';

function a11yProps(title?: string) {
  if (title) {
    return { role: 'img' as const, 'aria-label': title };
  }
  return { 'aria-hidden': true as const };
}

export function LaserEnergyIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 48 24"
      height={size}
      width={size * 2}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {/* Central burst core + horizontal beam */}
      <circle cx="10.5" cy="12" r="3.4" fill="currentColor" />
      <line
        x1="10.5"
        y1="12"
        x2="45"
        y2="12"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* 7 outer starburst rays matching laser_energy_c99cb063.png */}
      <line x1="10.5" y1="2.5" x2="10.5" y2="21.5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="2.2" y1="12" x2="12" y2="12" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="4.4" y1="5.8" x2="16.6" y2="18.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="4.4" y1="18.2" x2="16.6" y2="5.8" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function FrequencyIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 48 24"
      height={size}
      width={size * 2}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <line
        x1="3"
        y1="12"
        x2="45"
        y2="12"
        stroke="currentColor"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M 7.5 19.5 C 9.5 19.5, 11.5 4.5, 14.5 4.5 C 17.5 4.5, 19 19.5, 21.8 19.5 C 24.6 19.5, 26 4.5, 29 4.5 C 32 4.5, 33.4 19.5, 36.2 19.5 C 39 19.5, 40.5 4.5, 43 4.5"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WaterFlowIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 48 24"
      height={size}
      width={size * 2}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {[8.5, 24, 39.5].map((cx) => (
        <path
          key={cx}
          d={`M ${cx} 2.2 C ${cx + 2.8} 7.6, ${cx + 6.2} 11.2, ${cx + 6.2} 15.5 A 6.2 6.2 0 1 1 ${cx - 6.2} 15.5 C ${cx - 6.2} 11.2, ${cx - 2.8} 7.6, ${cx} 2.2 Z`}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

export function AirFlowIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 48 24"
      height={size}
      width={size * 2}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {/* 2x2 Nozzle dots + center frame matching air_flow_273e073e.png */}
      <circle cx="6.2" cy="6.2" r="4.4" fill="currentColor" />
      <circle cx="17.8" cy="6.2" r="4.4" fill="currentColor" />
      <circle cx="6.2" cy="17.8" r="4.4" fill="currentColor" />
      <circle cx="17.8" cy="17.8" r="4.4" fill="currentColor" />
      <rect x="8.6" y="8.6" width="6.8" height="6.8" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="10.8" y="10.8" width="2.4" height="2.4" fill="currentColor" />
      {/* 3 staggered air flow lines */}
      <line x1="29.5" y1="7.5" x2="42.5" y2="7.5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="26" y1="12.3" x2="43.5" y2="12.3" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <line x1="31.5" y1="17.1" x2="36.5" y2="17.1" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function SpotSizeIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 48 24"
      height={size}
      width={size * 2}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="8" cy="12" r="2.6" fill="currentColor" />
      <circle cx="19" cy="12" r="4.8" fill="currentColor" />
      <circle cx="35.5" cy="12" r="8.4" fill="currentColor" />
    </svg>
  );
}

export function FluenceIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      height={size}
      width={size}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="2.7" />
      <circle cx="12" cy="12" r="4.2" fill="currentColor" />
    </svg>
  );
}

export function DurationClockIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      height={size}
      width={size}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="2.5" />
      <path
        d="M 11.6 6.4 V 12.4 H 16.5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ThermalEffectIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      height={size}
      width={size}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {/* U-crater with serif shoulders + 2 thermal bars below matching thermal_effect_8ec76d02.png */}
      <path
        d="M 3.4 3.4 H 8.8 M 15.2 3.4 H 20.6"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M 7.2 3.4 V 9.5 A 4.8 4.8 0 0 0 16.8 9.5 V 3.4"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <line x1="4" y1="17.5" x2="20" y2="17.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="4" y1="21" x2="20" y2="21" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function AblativeEffectIcon({
  size = 24,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      height={size}
      width={size}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {/* U-crater with serif shoulders matching ablative_effect_f3129c08.png */}
      <path
        d="M 3 3.8 H 8.6 M 15.4 3.8 H 21"
        stroke="currentColor"
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <path
        d="M 6.8 3.8 V 13.5 A 5.2 5.2 0 0 0 17.2 13.5 V 3.8"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PowerButtonIcon({
  size = 64,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  const uid = React.useId();
  const bezelGrad = `pb-bezel-${uid}`;
  const redGrad = `pb-red-${uid}`;
  const glossGrad = `pb-gloss-${uid}`;
  return (
    <svg
      viewBox="0 0 64 64"
      height={size}
      width={size}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={bezelGrad} x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d1d8e2" />
          <stop offset="50%" stopColor="#aeb8c7" />
          <stop offset="100%" stopColor="#7c8798" />
        </linearGradient>
        <radialGradient id={redGrad} cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#e6392f" />
          <stop offset="70%" stopColor="#c9231b" />
          <stop offset="100%" stopColor="#941711" />
        </radialGradient>
        <linearGradient id={glossGrad} x1="32" y1="8" x2="32" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30.5" fill={`url(#${bezelGrad})`} stroke="#7a8494" strokeWidth="1" />
      <circle cx="32" cy="32" r="25.8" fill={`url(#${redGrad})`} stroke="#7d1c17" strokeWidth="1.2" />
      <ellipse cx="32" cy="20" rx="18" ry="11.5" fill={`url(#${glossGrad})`} />
      {/* Cream-white IEC power symbol matching power_button_e87f5dca.png */}
      <path
        d="M 23.2 21.6 A 13.8 13.8 0 1 0 40.8 21.6"
        stroke="#f5f3e8"
        strokeWidth="4.1"
        strokeLinecap="round"
      />
      <line
        x1="32"
        y1="15.2"
        x2="32"
        y2="29.8"
        stroke="#f5f3e8"
        strokeWidth="4.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const classicIcons: Record<
  ClassicIconName,
  (p: ClassicIconProps) => React.JSX.Element
> = {
  laserEnergy: LaserEnergyIcon,
  fluence: FluenceIcon,
  airFlow: AirFlowIcon,
  waterFlow: WaterFlowIcon,
  durationClock: DurationClockIcon,
  thermalEffect: ThermalEffectIcon,
  ablativeEffect: AblativeEffectIcon,
  frequency: FrequencyIcon,
  spotSize: SpotSizeIcon,
  powerButton: PowerButtonIcon,
};

export interface ClassicIconLegendItem {
  key: ClassicIconName;
  label: string;
  description: string;
  isFullColor?: boolean;
}

export const CLASSIC_ICON_LEGEND: ClassicIconLegendItem[] = [
  {
    key: 'laserEnergy',
    label: 'Laser energy',
    description: 'Single-pulse energy output in millijoules (mJ) — Er:YAG mode',
  },
  {
    key: 'fluence',
    label: 'Fluence',
    description: 'Energy density delivered per spot area (J/cm²) — aesthetic mode',
  },
  {
    key: 'airFlow',
    label: 'Air flow',
    description: 'Cooling atomizing air spray intensity (0–20 scale)',
  },
  {
    key: 'waterFlow',
    label: 'Water flow',
    description: 'Cooling water spray irrigation intensity (0–20 scale)',
  },
  {
    key: 'durationClock',
    label: 'Laser application duration',
    description: 'Preset countdown timer or exposure duration in seconds (sec)',
  },
  {
    key: 'thermalEffect',
    label: 'Thermal effect',
    description: 'Sub-ablative thermal & hemostatic coagulation balance (TeGI)',
  },
  {
    key: 'ablativeEffect',
    label: 'Ablative effect',
    description: 'Cold precision hard-tissue ablation balance (TeGI)',
  },
  {
    key: 'frequency',
    label: 'Frequency / pulse repetition rate',
    description: 'Laser repetition rate in pulses per second (Hz)',
  },
  {
    key: 'spotSize',
    label: 'Spot size',
    description: 'Beam or optical fibre diameter in millimetres (mm)',
  },
  {
    key: 'powerButton',
    label: 'Power ON button',
    description: 'Boots the Classic LightWalker console into Application Groups',
    isFullColor: true,
  },
];

export function ClassicOpenFolderIcon({
  size = 28,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 36 30"
      height={size}
      width={Math.round((size * 36) / 30)}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id="lwFolderBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#d99b26" />
        </linearGradient>
        <linearGradient id="lwFolderFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="55%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="lwFolderArrow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="100%" stopColor="#16a34a" />
        </linearGradient>
      </defs>
      {/* Folder back tab & body */}
      <path
        d="M3.5 8.5 H13.5 L15.8 11.2 H28.5 V25.5 H3.5 Z"
        fill="url(#lwFolderBack)"
        stroke="#785315"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Open tilted front flap */}
      <path
        d="M3.5 25.5 L7.5 14 H32.5 L28.5 25.5 Z"
        fill="url(#lwFolderFront)"
        stroke="#785315"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Inner highlight edge */}
      <line x1="8.2" y1="15.1" x2="30.8" y2="15.1" stroke="#fffbeb" strokeWidth="1" />
      {/* Curved green open arrow */}
      <path
        d="M14.5 9.2 C16.5 3.6, 23.2 3.2, 26.2 7.2 L28.6 5.2 L28.8 12.2 L21.8 11.2 L24.2 9.1 C21.8 6.4, 17.4 6.6, 15.8 9.8 Z"
        fill="url(#lwFolderArrow)"
        stroke="#14532d"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClassicSaveFloppyIcon({
  size = 26,
  className,
  title,
  ...rest
}: ClassicIconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 30 30"
      height={size}
      width={size}
      fill="none"
      className={className}
      {...a11yProps(title)}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id="lwFloppyBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1d4ed8" />
          <stop offset="55%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
      </defs>
      {/* Classic 3.5" floppy shell */}
      <path
        d="M3.5 3.5 H23.5 L26.5 6.5 V26.5 H3.5 Z"
        fill="url(#lwFloppyBody)"
        stroke="#0f172a"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Top metal shutter / white inset */}
      <rect x="7.5" y="4" width="13" height="9" rx="0.8" fill="#f8fafc" stroke="#1e293b" strokeWidth="1" />
      {/* Shutter notch */}
      <rect x="14.5" y="5.2" width="3.5" height="6.4" rx="0.5" fill="#1e3a8a" />
      {/* Bottom white write-on label */}
      <rect x="6.5" y="16.2" width="17" height="9.2" rx="0.8" fill="#ffffff" stroke="#1e293b" strokeWidth="1" />
      <line x1="8.8" y1="19.2" x2="21.2" y2="19.2" stroke="#94a3b8" strokeWidth="1.1" />
      <line x1="8.8" y1="22.1" x2="19.2" y2="22.1" stroke="#cbd5e1" strokeWidth="1.1" />
    </svg>
  );
}

