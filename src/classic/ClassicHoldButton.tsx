import React, { useEffect, useRef } from 'react';

interface ClassicHoldButtonProps {
  onStep: () => void;
  disabled?: boolean;
  ariaLabel: string;
  children: React.ReactNode;
  className?: string;
}

export const ClassicHoldButton: React.FC<ClassicHoldButtonProps> = ({
  onStep,
  disabled = false,
  ariaLabel,
  children,
  className = '',
}) => {
  const stepRef = useRef(onStep);
  stepRef.current = onStep;

  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  const stopTimers = () => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => stopTimers, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    e.preventDefault();
    stepRef.current();
    stopTimers();
    holdTimeoutRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        stepRef.current();
      }, 95);
    }, 340);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerUp={stopTimers}
      onPointerCancel={stopTimers}
      onPointerLeave={stopTimers}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault();
          stepRef.current();
        }
      }}
      className={className}
    >
      {children}
    </button>
  );
};
