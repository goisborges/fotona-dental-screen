import React, { useEffect, useState } from 'react';

export type AndroidPowerPhase = 'initializing' | 'running' | 'shutting-down' | 'off';

interface AndroidPowerScreenProps {
  /** Active laser model display title (e.g., 'SkyPulse®', 'LightWalker II', 'LightWalker Max'). */
  modelTitle: string;
  /** Transition mode shown on the full-screen dark splash. */
  mode: 'initializing' | 'shutting-down';
  /** When true, smoothly fades the splash out to reveal the Home screen underneath. */
  fadingOut?: boolean;
}

/**
 * Full-screen dark transition splash matching Fotona's Android GUI hardware
 * boot ("Initializing ...") and shutdown ("Shutting down ...") screens.
 */
export const AndroidPowerScreen: React.FC<AndroidPowerScreenProps> = ({
  modelTitle,
  mode,
  fadingOut = false,
}) => {
  const [dotStep, setDotStep] = useState(3);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setDotStep((prev) => (prev % 3) + 1);
    }, 430);
    return () => window.clearInterval(interval);
  }, []);

  const label = mode === 'initializing' ? 'Initializing' : 'Shutting down';
  const visibleDots = '.'.repeat(dotStep);
  const hiddenDots = '.'.repeat(3 - dotStep);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`${modelTitle} ${label}`}
      className={`absolute inset-0 z-[60] bg-[#040507] flex flex-col items-center justify-center select-none pointer-events-auto transition-opacity duration-300 ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 48%, #0E1014 0%, #050608 58%, #020304 100%)',
      }}
    >
      {/* Center Block: Model Wordmark + Glowing Starburst Emblem */}
      <div className="flex flex-col items-center justify-center -mt-4">
        <h1
          className="text-[46px] font-medium tracking-[-0.015em] text-white leading-none drop-shadow-[0_1px_10px_rgba(255,255,255,0.12)]"
          style={{
            fontFamily:
              '"SF Pro Rounded", "Nunito", "Varela Round", "Segoe UI", system-ui, sans-serif',
          }}
        >
          {modelTitle}
        </h1>

        {/* Glowing circular red-orange & white laser starburst emblem */}
        <div className="relative mt-[68px] w-[52px] h-[52px] flex items-center justify-center">
          {/* Outer pulsing ambient halo */}
          <div
            aria-hidden="true"
            className="absolute -inset-5 rounded-full animate-pulse"
            style={{
              background:
                'radial-gradient(circle, rgba(249,115,22,0.52) 0%, rgba(220,38,38,0.28) 42%, rgba(220,38,38,0) 72%)',
              animationDuration: '1.8s',
            }}
          />
          {/* Inner crisp warm ring */}
          <div
            aria-hidden="true"
            className="absolute -inset-[5px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255,140,66,0.92) 0%, rgba(234,88,12,0.88) 62%, rgba(185,28,28,0) 100%)',
              boxShadow:
                '0 0 18px rgba(249, 115, 22, 0.72), 0 0 36px rgba(220, 38, 38, 0.45)',
            }}
          />
          {/* Spinning white circle with Fotona-style starburst laser rays */}
          <svg
            viewBox="0 0 48 48"
            className="relative w-[42px] h-[42px] animate-spin drop-shadow-[0_0_6px_rgba(255,237,213,0.9)]"
            style={{ animationDuration: '9s' }}
            aria-hidden="true"
          >
            <circle cx="24" cy="24" r="22" fill="#FFFFFF" />
            <g stroke="#EA580C" strokeLinecap="round">
              {/* 4 major axes */}
              <line x1="24" y1="6.5" x2="24" y2="17.5" strokeWidth="2.4" />
              <line x1="24" y1="30.5" x2="24" y2="41.5" strokeWidth="2.4" />
              <line x1="6.5" y1="24" x2="17.5" y2="24" strokeWidth="2.4" />
              <line x1="30.5" y1="24" x2="41.5" y2="24" strokeWidth="2.4" />
              {/* 4 diagonal rays */}
              <line x1="11.6" y1="11.6" x2="19.3" y2="19.3" strokeWidth="2.1" />
              <line x1="28.7" y1="28.7" x2="36.4" y2="36.4" strokeWidth="2.1" />
              <line x1="36.4" y1="11.6" x2="28.7" y2="19.3" strokeWidth="2.1" />
              <line x1="19.3" y1="28.7" x2="11.6" y2="36.4" strokeWidth="2.1" />
            </g>
            {/* Central laser core spark */}
            <circle cx="24" cy="24" r="3.1" fill="#F97316" />
            <circle cx="24" cy="24" r="1.4" fill="#FFF7ED" />
          </svg>
        </div>
      </div>

      {/* Bottom Centered Status Line with fixed-width animated trailing dots */}
      <div className="absolute bottom-[34px] left-1/2 -translate-x-1/2 flex items-center justify-center">
        <span className="text-[20px] font-medium tracking-[0.015em] text-[#F8FAFC] whitespace-pre drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
          {label}
          <span className="inline-block w-[1.5em] text-left ml-[0.18em]">
            <span>{visibleDots}</span>
            <span className="opacity-0" aria-hidden="true">
              {hiddenDots}
            </span>
          </span>
        </span>
      </div>
    </div>
  );
};
