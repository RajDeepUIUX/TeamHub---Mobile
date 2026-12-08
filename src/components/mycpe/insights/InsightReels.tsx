import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bookmark, ChevronsLeft, ChevronsRight, ChevronsUp, Loader2, Maximize, Minimize, Pause, Play, RotateCw, Share2, Volume2, VolumeX } from 'lucide-react';
import { McToast, McToastData } from '../profile/CertificateSheets';
import { ShareSheet, Thumb } from './InsightCards';
import { byId, formatInsightDate, getInsightsDemo, Insight } from './insightsData';
import { useInsightBookmarks } from './McInsights';

const SWIPE = 72;
/** Chrome (header, play / pause) hides itself this long after the last touch while playing */
const HIDE_MS = 2800;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const seconds = (d?: string) => {
  const [m, s] = (d ?? '0:45').split(':').map(Number);
  return m * 60 + s;
};
/** Two taps this close together are a double tap (skip), not two play / pause taps */
const DOUBLE_MS = 260;
const SKIP = 10;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

type Playback = 'loading' | 'playing' | 'paused' | 'failed' | 'ended';

/** One Short or Video filling the screen: upright Shorts fill it, wide Videos sit in the middle over a soft blur */
const Stage: React.FC<{ item: Insight }> = ({ item }) =>
  item.format === 'short' ? (
    <Thumb src={item.image} type={item.type} className="absolute inset-0 !bg-black" />
  ) : (
    <>
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <Thumb src={item.image} type={item.type} className="absolute inset-0 scale-125 blur-2xl opacity-40 !bg-black" />
      </div>
      {/* As wide as fits: across a portrait screen, edge to edge in landscape */}
      <div className="absolute inset-0 flex items-center justify-center" style={{ containerType: 'size' }}>
        <div style={{ width: 'min(100cqw, calc(100cqh * 16 / 9))' }}>
          <Thumb src={item.image} type={item.type} className="w-full aspect-video !bg-black" />
        </div>
      </div>
    </>
  );

const RailButton: React.FC<{ label: string; caption: string; pressed?: boolean; onClick: () => void; children: React.ReactNode }> = ({ label, caption, pressed, onClick, children }) => (
  <button
    type="button"
    aria-label={label}
    aria-pressed={pressed}
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    onPointerDown={(e) => e.stopPropagation()}
    className="flex flex-col items-center gap-1 cursor-pointer group"
  >
    <span className="w-12 h-12 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center text-white transition-transform group-active:scale-90">{children}</span>
    <span className="text-[10.5px] font-semibold text-white drop-shadow">{caption}</span>
  </button>
);

/**
 * Shorts and Videos: full screen, playing straight away. Swipe up / down for the next / previous one in the list it was
 * opened from; save and share stay on the side while scrolling. A tap shows the header (back, title) and play / pause.
 */
export const InsightReels: React.FC<{
  ids: string[];
  startId: string;
  saved: string[];
  setSaved: React.Dispatch<React.SetStateAction<string[]>>;
  onBack: () => void;
}> = ({ ids, startId, saved, setSaved, onBack }) => {
  const items = ids.map(byId).filter((x): x is Insight => Boolean(x));
  const [index, setIndex] = useState(() => Math.max(0, items.findIndex((x) => x.id === startId)));
  const [drag, setDragState] = useState(0);
  const dragNow = useRef(0);
  const setDrag = (v: number) => {
    dragNow.current = v;
    setDragState(v);
  };
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{ y: number; id: number; moved: boolean } | null>(null);
  const [state, setState] = useState<Playback>('loading');
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [chrome, setChrome] = useState(true);
  const [hint, setHint] = useState(true);
  const attempt = useRef(0);
  const hideTimer = useRef<number | undefined>(undefined);
  const [toast, setToast] = useState<McToastData | null>(null);
  const [sharing, setSharing] = useState<Insight | null>(null);
  const toggleSave = useInsightBookmarks(saved, setSaved, setToast);
  const item = items[index];
  const total = seconds(item?.duration);
  const video = item?.format !== 'short';

  // Landscape: the phone turned (auto-rotate) makes the player wide by itself; the Full screen button turns it on purpose
  const rootRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const [turned, setTurned] = useState(false);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width > e.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const landscape = wide || turned;
  // Asked for, but the screen didn't turn (no orientation lock: iPhone, desktop): the player turns itself
  const rotated = turned && !wide;
  const orientation = () => screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void };
  const enterLandscape = async () => {
    setTurned(true);
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      await orientation().lock?.('landscape');
    } catch {
      /* not supported: the player turns itself */
    }
  };
  const exitLandscape = () => {
    setTurned(false);
    try {
      orientation().unlock?.();
    } catch {
      /* nothing locked */
    }
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => undefined);
  };
  // Leaving the player gives the screen back
  useEffect(() => () => exitLandscape(), []);

  // Double tap: skip 10 s, on the side tapped; each further quick tap adds 10 s more
  const tap = useRef<{ timer?: number; at: number; side?: 'back' | 'ahead' }>({ at: 0 });
  const [skipFx, setSkipFx] = useState<{ side: 'back' | 'ahead'; total: number; id: number } | null>(null);
  const fxTimer = useRef<number | undefined>(undefined);
  const scrubbing = useRef(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);

  // Each one loads, then plays by itself
  const start = () => {
    setState('loading');
    setTime(0);
    const n = ++attempt.current;
    window.setTimeout(() => {
      if (n !== attempt.current) return;
      setState(getInsightsDemo() === 'video-fails' && n === 1 ? 'failed' : 'playing');
    }, 700);
  };
  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  // Leaving stops it
  useEffect(() => () => void attempt.current++, []);

  useEffect(() => {
    if (state !== 'playing') return;
    const t = window.setInterval(
      () =>
        setTime((x) => {
          if (scrubbing.current) return x;
          if (x + 0.25 >= total) {
            // A Short loops until the next one is swiped in; a Video stops at the end
            if (!video) return 0;
            setState('ended');
            return total;
          }
          return x + 0.25;
        }),
      250
    );
    return () => window.clearInterval(t);
  }, [state, total, video]);

  // Header and controls fade away while playing; they stay while paused
  const showChrome = () => {
    setChrome(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setChrome(false), HIDE_MS);
  };
  useEffect(() => {
    if (state === 'playing') showChrome();
    else {
      window.clearTimeout(hideTimer.current);
      if (state !== 'loading') setChrome(true);
    }
    return () => window.clearTimeout(hideTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state === 'playing']);

  const go = (d: 1 | -1) => {
    const next = index + d;
    if (next < 0 || next >= items.length) {
      setDrag(d === 1 ? -28 : 28);
      window.setTimeout(() => setDrag(0), 160);
      return;
    }
    setHint(false);
    setDrag(0);
    setIndex(next);
  };
  const playPause = () => {
    if (state === 'playing') setState('paused');
    else if (state === 'paused') setState('playing');
    else if (state === 'ended') {
      setTime(0);
      setState('playing');
    }
  };

  const seekTo = (t: number) => {
    const next = Math.min(total, Math.max(0, t));
    // Past the end of a Short: round again from the start
    if (!video && next >= total) {
      setTime(0);
      if (state === 'ended') setState('playing');
      return;
    }
    setTime(next);
    if (next >= total) setState('ended');
    else if (state === 'ended') setState('playing');
  };
  const skip = (side: 'back' | 'ahead') => {
    if (state === 'loading' || state === 'failed') return;
    seekTo(time + (side === 'ahead' ? SKIP : -SKIP));
    setSkipFx((fx) => ({ side, total: fx && fx.side === side ? fx.total + SKIP : SKIP, id: Date.now() }));
    window.clearTimeout(fxTimer.current);
    fxTimer.current = window.setTimeout(() => setSkipFx(null), 650);
  };
  /** Where on the video a point is, 0 (left) to 1 (right), also when the player is turned */
  const along = (el: Element, x: number, y: number) => {
    const r = el.getBoundingClientRect();
    return rotated ? (y - r.top) / r.height : (x - r.left) / r.width;
  };
  const onTap = (pos: number) => {
    const t = tap.current;
    const now = Date.now();
    const side = pos < 0.5 ? 'back' : 'ahead';
    // Second tap of a double tap, or more taps while skipping
    if (t.timer !== undefined || (t.side === side && now - t.at < 700)) {
      window.clearTimeout(t.timer);
      t.timer = undefined;
      t.at = now;
      t.side = side;
      skip(side);
      return;
    }
    t.side = undefined;
    t.timer = window.setTimeout(() => {
      t.timer = undefined;
      playPause();
      showChrome();
    }, DOUBLE_MS);
  };
  const scrub = (el: Element, x: number, y: number) => setScrubTime(Math.min(1, Math.max(0, along(el, x, y))) * total);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') skip('ahead');
      if (e.key === 'ArrowLeft') skip('back');
      if (landscape) {
        if (e.key === 'Escape') exitLandscape();
        if (e.key === ' ') playPause();
        return;
      }
      if (e.key === 'ArrowDown') go(1);
      if (e.key === 'ArrowUp') go(-1);
      if (e.key === ' ') playPause();
      if (e.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!item) return null;
  const on = saved.includes(item.id);

  return (
    <div ref={rootRef} className="relative flex-1 min-h-0 bg-black text-white overflow-hidden select-none" style={{ containerType: 'size' }}>
      {/* Turned by the Full screen button when the screen itself can't turn */}
      <div
        className="absolute"
        style={rotated ? { top: '50%', left: '50%', width: '100cqh', height: '100cqw', transform: 'translate(-50%, -50%) rotate(90deg)' } : { inset: 0 }}
      >
      {/* Pages: drag up / down (not in landscape); a tap plays / pauses, a double tap skips 10 s */}
      <div
        className="absolute inset-0 touch-none"
        onPointerDown={(e) => {
          gesture.current = { y: e.clientY, id: e.pointerId, moved: false };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* pointer gone */
          }
        }}
        onPointerMove={(e) => {
          const g = gesture.current;
          if (!g || g.id !== e.pointerId) return;
          const dy = e.clientY - g.y;
          if (!g.moved && Math.abs(dy) > 8) {
            g.moved = true;
            if (!landscape) setDragging(true);
          }
          if (g.moved && !landscape) {
            const edge = (dy < 0 && index === items.length - 1) || (dy > 0 && index === 0);
            setDrag(edge ? dy * 0.25 : dy);
          }
        }}
        onPointerUp={(e) => {
          const g = gesture.current;
          gesture.current = null;
          setDragging(false);
          if (!g) return;
          if (!g.moved) {
            onTap(along(e.currentTarget, e.clientX, e.clientY));
            return;
          }
          if (landscape) return;
          if (dragNow.current <= -SWIPE) go(1);
          else if (dragNow.current >= SWIPE) go(-1);
          else setDrag(0);
        }}
        onPointerCancel={() => {
          gesture.current = null;
          setDragging(false);
          setDrag(0);
        }}
        onWheel={(e) => {
          if (Math.abs(e.deltaY) < 30 || dragging || landscape) return;
          go(e.deltaY > 0 ? 1 : -1);
        }}
      >
        {[index - 1, index, index + 1]
          .filter((i) => i >= 0 && i < items.length)
          .map((i) => (
            <div
              key={items[i].id}
              className={`absolute inset-0 ${dragging || reduced() ? '' : 'transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]'}`}
              style={{ transform: `translateY(calc(${(i - index) * 100}% + ${drag}px))` }}
              aria-hidden={i !== index}
            >
              <Stage item={items[i]} />
              {/* Shade so the text and buttons on top stay readable */}
              <div className="absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-black/75 to-transparent pointer-events-none" aria-hidden="true" />
            </div>
          ))}
      </div>

      {/* Loading / failed */}
      {state === 'loading' && (
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none" role="status">
          <Loader2 className="w-10 h-10 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          <span className="sr-only">Loading</span>
        </span>
      )}
      {state === 'failed' && (
        <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 flex flex-col items-center gap-3 text-center" role="alert">
          <p className="text-base font-semibold">This video couldn't be played.</p>
          <p className="text-sm text-white/70">Check your connection and try again.</p>
          <button type="button" onClick={start} className="h-11 px-5 rounded-xl bg-white text-mc-ink text-sm font-semibold flex items-center gap-2 cursor-pointer active:bg-white/90">
            <RotateCw className="w-4 h-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Double tap: which way and how far */}
      {skipFx && (
        <div
          key={skipFx.id}
          className={`absolute inset-y-0 w-2/5 flex items-center justify-center pointer-events-none bg-white/10 ${skipFx.side === 'ahead' ? 'right-0 rounded-l-[50%]' : 'left-0 rounded-r-[50%]'}`}
          aria-live="polite"
        >
          <span className="flex flex-col items-center gap-1 text-sm font-semibold drop-shadow">
            {skipFx.side === 'ahead' ? <ChevronsRight className="w-7 h-7" aria-hidden="true" /> : <ChevronsLeft className="w-7 h-7" aria-hidden="true" />}
            {skipFx.side === 'ahead' ? '+' : '−'}
            {skipFx.total}s
          </span>
        </div>
      )}

      {/* Header and play / pause: on a tap */}
      <div className={`absolute inset-0 pointer-events-none transition-opacity duration-200 ${chrome && state !== 'failed' ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!chrome}>
        <div className="absolute inset-x-0 top-0 pb-10 bg-linear-to-b from-black/70 to-transparent" style={{ paddingTop: 'var(--safe-top)' }}>
          <div className="min-h-[54px] pl-1 pr-4 flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                exitLandscape();
                onBack();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center cursor-pointer active:bg-white/15 ${chrome ? 'pointer-events-auto' : ''}`}
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[14px] leading-5 font-semibold line-clamp-2">{item.title}</p>
              <p className="text-xs text-white/70">
                {item.format === 'short' ? 'Short' : 'Video'} · {formatInsightDate(item.date)}
              </p>
            </div>
          </div>
        </div>
        {(state === 'playing' || state === 'paused' || state === 'ended') && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              playPause();
              showChrome();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center cursor-pointer active:scale-95 transition-transform ${chrome ? 'pointer-events-auto' : ''}`}
            aria-label={state === 'playing' ? 'Pause' : state === 'ended' ? 'Replay' : 'Play'}
          >
            {state === 'playing' ? <Pause className="w-7 h-7 fill-white" /> : state === 'ended' ? <RotateCw className="w-7 h-7" /> : <Play className="w-7 h-7 ml-1 fill-white" />}
          </button>
        )}
      </div>

      {/* Sound, save, share: always there, also while scrolling */}
      <div className="absolute right-3 flex flex-col items-center gap-4" style={{ bottom: 'calc(var(--safe-bottom) + 64px)' }}>
        <RailButton label={muted ? 'Unmute' : 'Mute'} caption={muted ? 'Muted' : 'Sound'} onClick={() => setMuted((m) => !m)}>
          {muted ? <VolumeX className="w-[21px] h-[21px]" /> : <Volume2 className="w-[21px] h-[21px]" />}
        </RailButton>
        <RailButton label={on ? 'Remove from saved' : 'Save'} caption={on ? 'Saved' : 'Save'} pressed={on} onClick={() => void toggleSave(item)}>
          <Bookmark className={`w-[22px] h-[22px] transition-transform ${on ? 'fill-white scale-110' : ''}`} />
        </RailButton>
        <RailButton label="Share" caption="Share" onClick={() => setSharing(item)}>
          <Share2 className="w-[21px] h-[21px]" />
        </RailButton>
      </div>

      {/* Bottom: swipe hint, then progress (Videos: a timeline to drag, and Full screen) */}
      <div className="absolute inset-x-0 bottom-0 px-4 pointer-events-none" style={{ paddingBottom: `calc(${landscape ? '0px' : 'var(--safe-bottom)'} + 14px)` }}>
        {hint && !landscape && index < items.length - 1 && (
          <p className="mb-3 mx-auto w-fit h-8 px-3 rounded-full bg-black/40 backdrop-blur-sm flex items-center gap-1.5 text-xs font-medium">
            <ChevronsUp className="w-4 h-4 motion-safe:animate-bounce" aria-hidden="true" />
            Swipe up for next
          </p>
        )}
        <div className={`flex items-center gap-2 text-[10.5px] tabular-nums transition-opacity ${chrome || scrubTime !== null ? 'opacity-100' : 'opacity-0'}`}>
          <span>{clock(scrubTime ?? time)}</span>
          <span className="flex-1" />
          <span className="text-white/70">{item.duration}</span>
          {video && !(wide && !turned) && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (turned) exitLandscape();
                else void enterLandscape();
                showChrome();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className={`-my-2 -mr-2 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer active:bg-white/15 ${chrome ? 'pointer-events-auto' : ''}`}
              aria-label={turned ? 'Exit full screen' : 'Full screen'}
            >
              {turned ? <Minimize className="w-[18px] h-[18px]" /> : <Maximize className="w-[18px] h-[18px]" />}
            </button>
          )}
        </div>
        {video ? (
          // Drag anywhere along it to jump to that point; it plays on from there
          <div
            role="slider"
            tabIndex={0}
            aria-label="Timeline"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={Math.round(scrubTime ?? time)}
            aria-valuetext={`${clock(scrubTime ?? time)} of ${item.duration}`}
            className="mt-0.5 h-6 flex items-center pointer-events-auto touch-none cursor-pointer"
            onPointerDown={(e) => {
              e.stopPropagation();
              if (state === 'loading' || state === 'failed') return;
              scrubbing.current = true;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                /* pointer gone */
              }
              scrub(e.currentTarget, e.clientX, e.clientY);
              showChrome();
            }}
            onPointerMove={(e) => scrubbing.current && scrub(e.currentTarget, e.clientX, e.clientY)}
            onPointerUp={() => {
              if (!scrubbing.current) return;
              scrubbing.current = false;
              if (scrubTime !== null) seekTo(scrubTime);
              setScrubTime(null);
              showChrome();
            }}
            onPointerCancel={() => {
              scrubbing.current = false;
              setScrubTime(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') e.stopPropagation();
              if (e.key === 'ArrowRight') skip('ahead');
              if (e.key === 'ArrowLeft') skip('back');
            }}
          >
            <div className={`relative w-full rounded-full bg-white/25 transition-[height] ${scrubTime !== null ? 'h-[5px]' : 'h-[3px]'}`}>
              <div className="absolute inset-y-0 left-0 rounded-full bg-[#A99CF8]" style={{ width: `${((scrubTime ?? time) / total) * 100}%` }} />
              <span
                className={`absolute top-1/2 w-3.5 h-3.5 -ml-[7px] -translate-y-1/2 rounded-full bg-white shadow transition-[opacity,transform] ${chrome || scrubTime !== null ? 'opacity-100' : 'opacity-0'} ${scrubTime !== null ? 'scale-125' : ''}`}
                style={{ left: `${((scrubTime ?? time) / total) * 100}%` }}
                aria-hidden="true"
              />
            </div>
          </div>
        ) : (
          <div className="mt-1.5 h-[3px] rounded-full bg-white/25 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={time} aria-label="Progress">
            <div className="h-full bg-[#A99CF8] transition-[width] duration-200 ease-linear" style={{ width: `${(time / total) * 100}%` }} />
          </div>
        )}
      </div>
      </div>

      <ShareSheet item={sharing} onClose={() => setSharing(null)} onCopied={() => setToast({ id: Date.now(), text: 'Link copied.', tone: 'success' })} />
      <McToast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
};
