import React, { useRef, useState } from 'react';

interface AndroidUserAuthScreenProps {
  /** Called once the user draws the valid default "S" pattern. */
  onUnlock: () => void;
  /** Called when the user taps the bottom double-gears icon to open the command keyboard. */
  onOpenCommandKeyboard: () => void;
}

interface NodePos {
  index: number;
  cx: number;
  cy: number;
}

// 3×3 grid coordinates inside the 224×224 SVG canvas
const GRID_SPACING = 76;
const GRID_OFFSET = 36;
const NODE_RADIUS = 28;
const HIT_RADIUS = 36;

// Default Fotona Android unlock pattern: "S" shape (top-right → bottom-left)
// Grid indices:
// 0 1 2
// 3 4 5
// 6 7 8
const DEFAULT_PATTERN = [2, 1, 0, 3, 4, 5, 8, 7, 6];

const NODES: NodePos[] = Array.from({ length: 9 }, (_, index) => {
  const row = Math.floor(index / 3);
  const col = index % 3;
  return {
    index,
    cx: GRID_OFFSET + col * GRID_SPACING,
    cy: GRID_OFFSET + row * GRID_SPACING,
  };
});

/**
 * Android GUI "User authorization" 3×3 pattern lock screen shown after boot
 * initialization, matching Fotona's hardware prompt with the bottom double-gears
 * shortcut to the on-screen command/service keyboard.
 */
export const AndroidUserAuthScreen: React.FC<AndroidUserAuthScreenProps> = ({
  onUnlock,
  onOpenCommandKeyboard,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(
    null
  );
  const [hint, setHint] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const getLocalCoords = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const scaleX = 224 / Math.max(1, rect.width);
    const scaleY = 224 / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const findHitNode = (x: number, y: number): number | null => {
    for (const node of NODES) {
      const dx = x - node.cx;
      const dy = y - node.cy;
      if (dx * dx + dy * dy <= HIT_RADIUS * HIT_RADIUS) {
        return node.index;
      }
    }
    return null;
  };

  // Also add any skipped middle node when dragging straight across a row/col/diagonal
  const getIntermediateNode = (from: number, to: number): number | null => {
    const r1 = Math.floor(from / 3);
    const c1 = from % 3;
    const r2 = Math.floor(to / 3);
    const c2 = to % 3;
    const dr = r2 - r1;
    const dc = c2 - c1;
    if (
      (Math.abs(dr) === 2 && dc === 0) ||
      (dr === 0 && Math.abs(dc) === 2) ||
      (Math.abs(dr) === 2 && Math.abs(dc) === 2)
    ) {
      return ((r1 + r2) / 2) * 3 + (c1 + c2) / 2;
    }
    return null;
  };

  const appendNode = (prev: number[], nextIndex: number): number[] => {
    if (prev.includes(nextIndex)) return prev;
    if (prev.length === 0) return [nextIndex];
    const last = prev[prev.length - 1];
    const mid = getIntermediateNode(last, nextIndex);
    if (mid !== null && !prev.includes(mid)) {
      return [...prev, mid, nextIndex];
    }
    return [...prev, nextIndex];
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (unlocking) return;
    const coords = getLocalCoords(e);
    if (!coords) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
    setHint(null);
    setIsDrawing(true);
    setPointerPos(coords);
    const hit = findHitNode(coords.x, coords.y);
    setSelected(hit !== null ? [hit] : []);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawing || unlocking) return;
    const coords = getLocalCoords(e);
    if (!coords) return;
    setPointerPos(coords);
    const hit = findHitNode(coords.x, coords.y);
    if (hit !== null) {
      setSelected((prev) => appendNode(prev, hit));
    }
  };

  const finishDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    setPointerPos(null);

    const isExactMatch =
      selected.length === DEFAULT_PATTERN.length &&
      selected.every((node, i) => node === DEFAULT_PATTERN[i]);

    if (isExactMatch) {
      setUnlocking(true);
      setHint(null);
      window.setTimeout(() => {
        onUnlock();
      }, 180);
    } else if (selected.length > 0) {
      setHint('Incorrect pattern. Draw the default "S" pattern.');
      window.setTimeout(() => {
        setSelected([]);
      }, 280);
    } else {
      setSelected([]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="User authorization"
      className="absolute inset-0 z-[50] bg-[#262626] flex flex-col items-center justify-center select-none overflow-hidden"
    >
      {/* Centered Grey Pattern Lock Panel (matches attached screenshot) */}
      <div className="w-[264px] bg-[#929292] pt-[18px] pb-[20px] px-[20px] flex flex-col items-center shadow-[0_6px_28px_rgba(0,0,0,0.45)]">
        <h2 className="text-[20px] font-bold tracking-[0.005em] text-white leading-none mb-[18px]">
          User authorization
        </h2>

        <svg
          ref={svgRef}
          viewBox="0 0 224 224"
          className="w-[224px] h-[224px] touch-none cursor-pointer"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrawing}
          onPointerCancel={finishDrawing}
          aria-label="Pattern lock grid"
        >
          {/* Connecting lines between drawn nodes */}
          {selected.length > 1 &&
            selected.slice(0, -1).map((fromIdx, i) => {
              const from = NODES[fromIdx];
              const to = NODES[selected[i + 1]];
              return (
                <line
                  key={`${fromIdx}-${to.index}`}
                  x1={from.cx}
                  y1={from.cy}
                  x2={to.cx}
                  y2={to.cy}
                  stroke={unlocking ? '#4ADE80' : '#EF4444'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  opacity="0.92"
                />
              );
            })}

          {/* Trailing line to active pointer */}
          {isDrawing && selected.length > 0 && pointerPos && (
            <line
              x1={NODES[selected[selected.length - 1]].cx}
              y1={NODES[selected[selected.length - 1]].cy}
              x2={pointerPos.x}
              y2={pointerPos.y}
              stroke="#EF4444"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.7"
            />
          )}

          {/* 3×3 Black Circles with White Borders & Center Dot */}
          {NODES.map((node) => {
            const active = selected.includes(node.index);
            return (
              <g key={node.index}>
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={NODE_RADIUS}
                  fill="#000000"
                  stroke={
                    active
                      ? unlocking
                        ? '#4ADE80'
                        : '#EF4444'
                      : '#FFFFFF'
                  }
                  strokeWidth={active ? '3' : '2.2'}
                />
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={active ? '5.5' : '3.8'}
                  fill={
                    active
                      ? unlocking
                        ? '#4ADE80'
                        : '#EF4444'
                      : '#FFFFFF'
                  }
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Transient hint if fewer than 3 dots drawn */}
      <div className="h-[28px] mt-3 flex items-center justify-center">
        {hint && (
          <span className="text-[13px] font-medium text-[#FCA5A5]">{hint}</span>
        )}
      </div>

      {/* Bottom Double-Gears Command / Service Keyboard Button (matches screenshot) */}
      <button
        type="button"
        onClick={onOpenCommandKeyboard}
        aria-label="Open command keyboard"
        title="Open command keyboard (OTPS / commands)"
        className="mt-2 p-2 text-[#A3A3A3] hover:text-white active:scale-95 transition-all cursor-pointer"
      >
        <svg
          viewBox="0 0 60 54"
          className="w-[54px] h-[48px]"
          fill="currentColor"
          aria-hidden="true"
        >
          {/* Upper-left larger gear */}
          <path
            fillRule="evenodd"
            d="M19.5 3.5h5l1 4.2a12.5 12.5 0 0 1 3.7 1.5l3.7-2.2 3.5 3.5-2.2 3.7a12.5 12.5 0 0 1 1.5 3.7l4.2 1v5l-4.2 1a12.5 12.5 0 0 1-1.5 3.7l2.2 3.7-3.5 3.5-3.7-2.2a12.5 12.5 0 0 1-3.7 1.5l-1 4.2h-5l-1-4.2a12.5 12.5 0 0 1-3.7-1.5l-3.7 2.2-3.5-3.5 2.2-3.7a12.5 12.5 0 0 1-1.5-3.7l-4.2-1v-5l4.2-1a12.5 12.5 0 0 1 1.5-3.7l-2.2-3.7 3.5-3.5 3.7 2.2a12.5 12.5 0 0 1 3.7-1.5l1-4.2ZM22 14.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z"
          />
          {/* Lower-right smaller gear */}
          <path
            fillRule="evenodd"
            d="M44.5 27.5h3.5l.6 2.9a8.5 8.5 0 0 1 2.4 1l2.5-1.5 2.5 2.5-1.5 2.5a8.5 8.5 0 0 1 1 2.4l2.9.6v3.5l-2.9.6a8.5 8.5 0 0 1-1 2.4l1.5 2.5-2.5 2.5-2.5-1.5a8.5 8.5 0 0 1-2.4 1l-.6 2.9h-3.5l-.6-2.9a8.5 8.5 0 0 1-2.4-1l-2.5 1.5-2.5-2.5 1.5-2.5a8.5 8.5 0 0 1-1-2.4l-2.9-.6v-3.5l2.9-.6a8.5 8.5 0 0 1 1-2.4l-1.5-2.5 2.5-2.5 2.5 1.5a8.5 8.5 0 0 1 2.4-1l.6-2.9ZM46.25 35a4.65 4.65 0 1 0 0 9.3 4.65 4.65 0 0 0 0-9.3Z"
          />
        </svg>
      </button>
    </div>
  );
};
