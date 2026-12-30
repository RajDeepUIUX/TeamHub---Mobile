import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';

/** App tour: a spotlight that glides from one part of Home to the next, with a card pointing at it */

interface TourStep {
  /** data-tour="…" on the element to light up */
  target: string;
  title: string;
  text: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    target: 'compliance',
    title: 'Your Compliance at a Glance',
    text: 'This shows your overall CPE compliance progress. Tap it anytime to view a detailed state-by-state breakdown with deadlines and credit requirements.',
  },
  { target: 'categories', title: 'Find Courses Your Way', text: 'Jump straight into Live Webinars, On-Demand courses, E-Books or Podcasts - whatever fits your day.' },
  { target: 'continue', title: 'Pick Up Where You Left Off', text: 'Courses you’ve started live here, so you can continue in one tap and keep your credits moving.' },
  {
    target: 'notifications',
    title: 'Stay in the Loop',
    text: "We'll notify you here about new courses, upcoming deadlines, and compliance reminders - so nothing catches you off guard.",
  },
  { target: 'profile', title: 'Your Profile & Certificates', text: 'Tap your photo to manage qualifications, download certificates and update your account settings.' },
  {
    target: 'nav',
    title: 'Explore More',
    text: 'Browse the Library, track your My Course progress, or catch up on Insights - everything is just a tap away.',
  },
  { target: 'ask-ai', title: 'Ask AI Anything', text: 'Get course suggestions, check your compliance status or find answers instantly - just ask.' },
];

type Rect = { top: number; left: number; width: number; height: number };
const PAD = 6;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const McAppTour: React.FC<{ root: React.RefObject<HTMLElement | null>; onDone: (finished: boolean) => void }> = ({ root, onDone }) => {
  // Only the steps whose element is on screen (e.g. a new account has nothing to continue)
  const [steps] = useState(() => TOUR_STEPS.filter((s) => root.current?.querySelector(`[data-tour="${s.target}"]`)));
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  // A 100px square: how many screen pixels one of the app's pixels takes (the studio zooms the phone)
  const probe = useRef<HTMLDivElement>(null);
  const step = steps[i];

  const measure = useCallback(() => {
    const host = root.current;
    const el = host?.querySelector<HTMLElement>(`[data-tour="${step?.target}"]`);
    if (!host || !el) return;
    const h = host.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // The studio shows the phone zoomed: screen pixels back to the app's own
    const p = probe.current?.getBoundingClientRect();
    const sx = p?.width ? p.width / 100 : 1;
    const sy = p?.height ? p.height / 100 : 1;
    const w = h.width / sx;
    const hh = h.height / sy;
    const top = (r.top - h.top) / sy;
    const left = (r.left - h.left) / sx;
    const width = r.width / sx;
    const height = r.height / sy;
    setBox({ w, h: hh });
    setRect({ top: top - PAD, left: Math.max(4, left - PAD), width: Math.min(w - 8, width + PAD * 2), height: height + PAD * 2 });
  }, [root, step?.target]);

  // Bring the step into view, then light it up
  useLayoutEffect(() => {
    const el = root.current?.querySelector<HTMLElement>(`[data-tour="${step?.target}"]`);
    el?.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
    measure();
    const t = window.setTimeout(measure, 380);
    return () => window.clearTimeout(t);
  }, [i, measure, root, step?.target]);
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone(false);
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft' && i > 0) setI(i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!step) return null;
  const last = i === steps.length - 1;
  const next = () => (last ? onDone(true) : setI(i + 1));

  // Card goes below the spotlight when there's room, otherwise above
  const below = rect ? box.h - (rect.top + rect.height) > 250 : true;
  const cardTop = rect ? (below ? rect.top + rect.height + 14 : undefined) : box.h / 2;
  const cardBottom = rect && !below ? box.h - rect.top + 14 : undefined;
  const arrowLeft = rect ? Math.min(Math.max(rect.left + rect.width / 2 - 16 - 16, 20), box.w - 32 - 16 - 20) : 0;
  const ease = reduced() ? 'none' : 'top 380ms cubic-bezier(0.2,0.8,0.2,1), left 380ms cubic-bezier(0.2,0.8,0.2,1), width 380ms cubic-bezier(0.2,0.8,0.2,1), height 380ms cubic-bezier(0.2,0.8,0.2,1), bottom 380ms cubic-bezier(0.2,0.8,0.2,1)';

  return (
    <div className="absolute inset-0 z-[60] animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div ref={probe} className="absolute left-0 top-0 w-[100px] h-[100px] invisible pointer-events-none" aria-hidden="true" />
      {/* Taps on the dimmed area don't reach the app */}
      <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />
      {rect && (
        <>
          {/* Spotlight: a hole in the dim layer */}
          <div
            className="absolute rounded-2xl pointer-events-none"
            style={{ ...rect, transition: ease, boxShadow: '0 0 0 9999px rgba(15,12,41,0.62)' }}
            aria-hidden="true"
          />
          {/* Glow ring that breathes around the spotlight */}
          <div className="absolute rounded-2xl pointer-events-none border-2 border-[#A99CF8] motion-safe:animate-pulse" style={{ ...rect, transition: ease, boxShadow: '0 0 0 4px rgba(169,156,248,0.25), 0 0 24px rgba(169,156,248,0.55)' }} aria-hidden="true" />
        </>
      )}

      {/* Card */}
      <div className="absolute inset-x-4" style={{ top: cardTop, bottom: cardBottom, transition: ease }}>
        <div key={i} className={`relative rounded-[22px] bg-white shadow-[0_24px_48px_-12px_rgba(15,12,41,0.45)] animate-in fade-in zoom-in-95 duration-250 ${below ? 'slide-in-from-top-2' : 'slide-in-from-bottom-2'}`}>
          {/* Arrow towards the spotlight */}
          <span
            className={`absolute w-4 h-4 bg-white rotate-45 rounded-[3px] ${below ? '-top-1.5' : '-bottom-1.5'}`}
            style={{ left: arrowLeft + 16, transition: reduced() ? 'none' : 'left 380ms cubic-bezier(0.2,0.8,0.2,1)' }}
            aria-hidden="true"
          />
          <div className="relative p-5">
            <div className="flex items-start gap-3">
              <span className="h-6 px-2 rounded-full bg-mc-primary-tint text-[10.5px] font-bold text-mc-primary flex items-center tabular-nums">
                {i + 1} of {steps.length}
              </span>
              <span className="flex-1" />
              <button type="button" onClick={() => onDone(false)} className="-mt-1 -mr-1.5 w-8 h-8 rounded-full flex items-center justify-center text-mc-muted cursor-pointer active:bg-mc-page" aria-label="Close tour">
                <X className="w-[18px] h-[18px]" />
              </button>
            </div>
            <h2 id="tour-title" className="mt-2 text-xl leading-7 font-bold text-mc-ink">
              {step.title}
            </h2>
            <p className="mt-1.5 text-[14px] leading-[23px] text-mc-text">{step.text}</p>

            {/* Progress */}
            <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
              {steps.map((_, d) => (
                <span key={d} className={`h-1.5 rounded-full transition-all duration-300 ${d === i ? 'w-6 bg-mc-primary' : d < i ? 'w-1.5 bg-[#A99CF8]' : 'w-1.5 bg-[#D0D5DD]'}`} />
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2">
              {i > 0 ? (
                <button type="button" onClick={() => setI(i - 1)} className="h-11 w-11 rounded-full border border-mc-line-strong flex items-center justify-center text-mc-ink-2 cursor-pointer active:bg-mc-page" aria-label="Previous">
                  <ArrowLeft className="w-5 h-5" />
                </button>
              ) : (
                <button type="button" onClick={() => onDone(false)} className="h-11 px-1 text-[14px] font-semibold text-mc-text cursor-pointer active:opacity-70">
                  Skip Tour
                </button>
              )}
              <span className="flex-1" />
              <button
                type="button"
                onClick={next}
                className="h-11 pl-5 pr-4 rounded-full bg-linear-to-r from-[#8B7CF6] via-mc-primary to-[#5B3FD0] text-white text-[14px] font-semibold flex items-center gap-2 shadow-[0_8px_18px_-8px_rgba(113,98,234,0.8)] cursor-pointer active:scale-[0.97] transition-transform"
              >
                {last ? 'Get Started' : 'Next'}
                {last ? <Check className="w-[18px] h-[18px]" aria-hidden="true" /> : <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
