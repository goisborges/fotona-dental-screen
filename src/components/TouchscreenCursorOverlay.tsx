import React, { useEffect, useRef, useState } from 'react';

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

export const TouchscreenCursorOverlay: React.FC = () => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(1);
  const cleanupTimersRef = useRef<number[]>([]);
  const [ripples, setRipples] = useState<RippleWave[]>([]);

  useEffect(() => {
    const parent = overlayRef.current?.parentElement;
    if (!parent) return;

    const handlePointerDown = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      const id = nextIdRef.current++;
      setRipples((prev) => [...prev.slice(-6), { id, x, y }]);
      const timerId = window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 540);
      cleanupTimersRef.current.push(timerId);
    };

    parent.addEventListener('pointerdown', handlePointerDown, {
      capture: true,
      passive: true,
    });

    return () => {
      parent.removeEventListener('pointerdown', handlePointerDown, {
        capture: true,
      });
      cleanupTimersRef.current.forEach((id) => window.clearTimeout(id));
      cleanupTimersRef.current = [];
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      data-capture-ignore="true"
      className="pointer-events-none absolute inset-0 z-50 overflow-hidden select-none"
    >
      {ripples.map((r) => (
        <React.Fragment key={r.id}>
          <span
            style={{
              left: `${r.x}px`,
              top: `${r.y}px`,
              width: '66px',
              height: '66px',
              border: '2.5px solid #22c55e',
              boxShadow: '0 0 10px rgba(34, 197, 94, 0.5)',
              animation:
                'teaching-ripple-outer 440ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
            className="absolute rounded-full pointer-events-none"
          />
          <span
            style={{
              left: `${r.x}px`,
              top: `${r.y}px`,
              width: '56px',
              height: '56px',
              border: '2px solid #4ade80',
              backgroundColor: 'rgba(34, 197, 94, 0.16)',
              animation:
                'teaching-ripple-inner 420ms cubic-bezier(0.16, 1, 0.3, 1) 80ms both',
            }}
            className="absolute rounded-full pointer-events-none"
          />
        </React.Fragment>
      ))}
    </div>
  );
};
