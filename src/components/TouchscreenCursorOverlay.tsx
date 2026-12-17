import React, { useEffect, useRef, useState } from 'react';

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

const INTERACTIVE_SELECTOR =
  'button, [role="button"], a, input, select, textarea, label, [tabindex]';

function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest(INTERACTIVE_SELECTOR)) return true;
  let el: Element | null = target;
  while (el) {
    const cls = el.getAttribute('class');
    if (cls && cls.includes('cursor-pointer')) return true;
    el = el.parentElement;
  }
  return false;
}

export const TouchscreenCursorOverlay: React.FC = () => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(1);
  const cleanupTimersRef = useRef<number[]>([]);

  const [cursor, setCursor] = useState<{
    visible: boolean;
    x: number;
    y: number;
    interactive: boolean;
    pressed: boolean;
  }>({
    visible: false,
    x: 0,
    y: 0,
    interactive: false,
    pressed: false,
  });

  const [ripples, setRipples] = useState<RippleWave[]>([]);

  useEffect(() => {
    const parent = overlayRef.current?.parentElement;
    if (!parent) return;

    const getLocalCoords = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        inside:
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom,
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const { x, y, inside } = getLocalCoords(e);
      if (!inside) {
        setCursor((prev) => (prev.visible ? { ...prev, visible: false, pressed: false } : prev));
        return;
      }
      const interactive = isInteractiveElement(e.target);
      setCursor((prev) => ({
        visible: true,
        x,
        y,
        interactive,
        pressed: prev.pressed,
      }));
    };

    const handlePointerDown = (e: PointerEvent) => {
      const { x, y, inside } = getLocalCoords(e);
      if (!inside) return;

      const id = nextIdRef.current++;
      setRipples((prev) => [...prev.slice(-6), { id, x, y }]);
      const timerId = window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 540);
      cleanupTimersRef.current.push(timerId);

      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        const interactive = isInteractiveElement(e.target);
        setCursor({
          visible: true,
          x,
          y,
          interactive,
          pressed: true,
        });
      }
    };

    const handlePointerUp = () => {
      setCursor((prev) => (prev.pressed ? { ...prev, pressed: false } : prev));
    };

    const handlePointerLeave = () => {
      setCursor((prev) =>
        prev.visible || prev.pressed ? { ...prev, visible: false, pressed: false } : prev
      );
    };

    parent.addEventListener('pointermove', handlePointerMove, { capture: true });
    parent.addEventListener('pointerdown', handlePointerDown, { capture: true });
    window.addEventListener('pointerup', handlePointerUp, { capture: true });
    window.addEventListener('pointercancel', handlePointerUp, { capture: true });
    parent.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      parent.removeEventListener('pointermove', handlePointerMove, { capture: true });
      parent.removeEventListener('pointerdown', handlePointerDown, { capture: true });
      window.removeEventListener('pointerup', handlePointerUp, { capture: true });
      window.removeEventListener('pointercancel', handlePointerUp, { capture: true });
      parent.removeEventListener('pointerleave', handlePointerLeave);
      cleanupTimersRef.current.forEach((id) => window.clearTimeout(id));
      cleanupTimersRef.current = [];
    };
  }, []);

  const ringSize = cursor.pressed ? 22 : cursor.interactive ? 32 : 26;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      data-capture-ignore="true"
      className="pointer-events-none absolute inset-0 z-50 overflow-hidden select-none"
    >
      {/* Click Ripple Waves */}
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
              animation: 'teaching-ripple-outer 440ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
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

      {/* Custom High-Contrast Green Teaching Pointer */}
      {cursor.visible && (
        <div
          style={{
            transform: `translate3d(${cursor.x}px, ${cursor.y}px, 0)`,
          }}
          className="absolute top-0 left-0 pointer-events-none will-change-transform"
        >
          {/* Outer Green Halo Ring */}
          <div
            style={{
              width: `${ringSize}px`,
              height: `${ringSize}px`,
              transform: 'translate(-50%, -50%)',
              border: cursor.interactive
                ? '2.5px solid #22c55e'
                : '2px solid rgba(34, 197, 94, 0.92)',
              backgroundColor: cursor.interactive
                ? 'rgba(34, 197, 94, 0.22)'
                : 'rgba(34, 197, 94, 0.12)',
              boxShadow:
                '0 0 0 1px rgba(15, 23, 42, 0.28), 0 0 12px rgba(34, 197, 94, 0.45)',
              transition:
                'width 120ms ease, height 120ms ease, background-color 120ms ease, border-width 120ms ease',
            }}
            className="rounded-full"
          />

          {/* Crisp Center Green Pointer Dot */}
          <div
            style={{
              width: cursor.pressed ? '9px' : cursor.interactive ? '11px' : '10px',
              height: cursor.pressed ? '9px' : cursor.interactive ? '11px' : '10px',
              transform: 'translate(-50%, -50%)',
              backgroundColor: '#22c55e',
              border: '2px solid #ffffff',
              boxShadow: '0 1px 4px rgba(0, 0, 0, 0.45)',
              transition: 'width 90ms ease, height 90ms ease',
            }}
            className="absolute top-0 left-0 rounded-full"
          />
        </div>
      )}
    </div>
  );
};
