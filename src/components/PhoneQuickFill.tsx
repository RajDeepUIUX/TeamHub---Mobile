import React, { useRef, useState } from 'react';
import { Wand2 } from 'lucide-react';
import { runQuickFill } from '../hooks/useQuickFill';

/**
 * Demo helper on a real phone, where the studio toolbar is hidden: a small floating Quick Fill button.
 * Drag it anywhere so it doesn't cover a button; tap it to fill the form on screen.
 */
export const PhoneQuickFill: React.FC = () => {
  const [pos, setPos] = useState({ x: window.innerWidth - 56, y: Math.round(window.innerHeight * 0.45) });
  const [note, setNote] = useState(false);
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);

  const clamp = (x: number, y: number) => ({
    x: Math.min(Math.max(x, 4), window.innerWidth - 48),
    y: Math.min(Math.max(y, 4), window.innerHeight - 48),
  });

  return (
    <>
      <button
        type="button"
        aria-label="Quick Fill"
        style={{ left: pos.x, top: pos.y, touchAction: 'none' }}
        className="fixed z-[60] w-11 h-11 rounded-full bg-slate-900/75 text-white shadow-lg flex items-center justify-center active:bg-slate-900 cursor-pointer"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const next = clamp(e.clientX - d.dx, e.clientY - d.dy);
          if (Math.abs(next.x - pos.x) + Math.abs(next.y - pos.y) > 3) d.moved = true;
          if (d.moved) setPos(next);
        }}
        onPointerUp={() => {
          const moved = drag.current?.moved;
          drag.current = null;
          if (moved) return;
          if (runQuickFill()) return;
          setNote(true);
          setTimeout(() => setNote(false), 1800);
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <Wand2 className="w-5 h-5" />
      </button>
      {note && (
        <div className="fixed z-[60] inset-x-0 top-12 flex justify-center pointer-events-none">
          <span className="px-3 py-1.5 rounded-lg bg-slate-900/85 text-white text-xs font-medium">No form here</span>
        </div>
      )}
    </>
  );
};
