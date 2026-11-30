import React, { useEffect, useRef, useState } from 'react';

const SHOW_MS = 3200;
const OUT_MS = 220;

// Confetti pieces burst out from behind the tick: angle (deg), distance (px), colour, shape
const PIECES = Array.from({ length: 18 }, (_, i) => ({
  angle: i * 20 + (i % 2 ? 8 : -6),
  distance: 62 + (i % 3) * 16,
  color: ['#6941C6', '#17B26A', '#F79009', '#2E90FA', '#EE46BC', '#9E77ED'][i % 6],
  round: i % 3 === 0,
  delay: (i % 4) * 30,
}));

/**
 * A short "done" moment: a tick that draws itself with a confetti burst, then closes by itself.
 * Tap anywhere to close it sooner.
 */
export const McSuccessPopup: React.FC<{ title: string; text: string; onClose: () => void }> = ({ title, text, onClose }) => {
  const [leaving, setLeaving] = useState(false);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const t = window.setTimeout(() => setLeaving(true), SHOW_MS);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => close.current(), OUT_MS);
    return () => window.clearTimeout(t);
  }, [leaving]);

  return (
    <div
      className={`absolute inset-0 z-50 flex items-center justify-center px-8 bg-slate-900/45 font-mc ${leaving ? 'mc-pop-fade-out' : 'mc-pop-fade-in'}`}
      onClick={() => setLeaving(true)}
    >
      <style>{`
        @keyframes mc-pop-fade-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes mc-pop-fade-out { from { opacity: 1 } to { opacity: 0 } }
        @keyframes mc-pop-card { 0% { opacity: 0; transform: scale(.86) } 60% { opacity: 1; transform: scale(1.03) } 100% { transform: scale(1) } }
        @keyframes mc-pop-ring { 0% { transform: scale(.4); opacity: 0 } 60% { transform: scale(1.12); opacity: 1 } 100% { transform: scale(1) } }
        @keyframes mc-pop-tick { from { stroke-dashoffset: 30 } to { stroke-dashoffset: 0 } }
        @keyframes mc-pop-halo { 0% { transform: scale(.8); opacity: .5 } 100% { transform: scale(1.9); opacity: 0 } }
        @keyframes mc-pop-piece {
          0% { transform: rotate(var(--a)) translateY(0) scale(.3); opacity: 0 }
          15% { opacity: 1 }
          70% { transform: rotate(var(--a)) translateY(calc(var(--d) * -1)) scale(1); opacity: 1 }
          100% { transform: rotate(var(--a)) translateY(calc(var(--d) * -1 - 10px)) scale(.8); opacity: 0 }
        }
        .mc-pop-fade-in { animation: mc-pop-fade-in .2s ease-out both }
        .mc-pop-fade-out { animation: mc-pop-fade-out ${OUT_MS}ms ease-in both }
        .mc-pop-card { animation: mc-pop-card .45s cubic-bezier(.2,.9,.3,1.2) both }
        .mc-pop-ring { animation: mc-pop-ring .5s .1s cubic-bezier(.2,.9,.3,1.3) both }
        .mc-pop-tick { stroke-dasharray: 30; animation: mc-pop-tick .35s .45s ease-out both }
        .mc-pop-halo { animation: mc-pop-halo .9s .35s ease-out both }
        .mc-pop-piece { animation: mc-pop-piece .9s calc(.35s + var(--delay)) cubic-bezier(.15,.7,.3,1) both }
        @media (prefers-reduced-motion: reduce) {
          .mc-pop-card, .mc-pop-ring, .mc-pop-tick, .mc-pop-fade-in, .mc-pop-fade-out { animation-duration: 1ms; animation-delay: 0s }
          .mc-pop-halo, .mc-pop-piece { display: none }
        }
      `}</style>

      <div role="status" aria-live="polite" className="mc-pop-card w-full max-w-[320px] px-6 pt-8 pb-7 rounded-3xl bg-white shadow-2xl text-center">
        <div className="relative w-20 h-20 mx-auto">
          {/* Confetti */}
          <span className="absolute inset-0" aria-hidden="true">
            {PIECES.map((p, i) => (
              <span
                key={i}
                className={`mc-pop-piece absolute left-1/2 top-1/2 -ml-1 -mt-1 ${p.round ? 'w-2 h-2 rounded-full' : 'w-1.5 h-3 rounded-[2px]'}`}
                style={{ background: p.color, '--a': `${p.angle}deg`, '--d': `${p.distance}px`, '--delay': `${p.delay}ms` } as React.CSSProperties}
              />
            ))}
          </span>
          <span className="mc-pop-halo absolute inset-0 rounded-full bg-[#17B26A]/30" aria-hidden="true" />
          <span className="mc-pop-ring relative w-20 h-20 rounded-full bg-[#17B26A] flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(23,178,106,0.6)]">
            <svg viewBox="0 0 24 24" className="w-10 h-10" fill="none" aria-hidden="true">
              <path className="mc-pop-tick" d="M5 12.5l4.5 4.5L19 7.5" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <h2 className="mt-6 text-xl leading-7 font-semibold text-mc-ink">{title}</h2>
        <p className="mt-1.5 text-sm leading-5 text-mc-text">{text}</p>
      </div>
    </div>
  );
};
