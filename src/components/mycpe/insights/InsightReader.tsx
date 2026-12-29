import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  ChevronsUp,
  CircleCheck,
  CirclePause,
  CirclePlay,
  Pause,
  Play,
  Share2,
  ThumbsUp,
  X,
} from "lucide-react";
import { McToast, McToastData } from "../profile/CertificateSheets";
import { ShareSheet, Thumb, TypeLabel } from "./InsightCards";
import {
  articleBlocks,
  authorOf,
  byId,
  formatInsightDate,
  Insight,
  plainArticle,
  relatedTo,
  summaryOf,
  viewsOf,
} from "./insightsData";
import { useInsightBookmarks } from "./McInsights";

interface Shared {
  saved: string[];
  setSaved: React.Dispatch<React.SetStateAction<string[]>>;
  onBack: () => void;
}

/** **bold** inside a line of text */
export const Rich: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") ? (
        <strong key={i} className="font-semibold text-mc-ink">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      ),
    )}
  </>
);

const HeaderButton: React.FC<{
  label: string;
  onClick: () => void;
  pressed?: boolean;
  children: React.ReactNode;
}> = ({ label, onClick, pressed, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-pressed={pressed}
    className="w-11 h-11 rounded-full flex items-center justify-center text-mc-ink-2 cursor-pointer active:bg-mc-page"
  >
    {children}
  </button>
);

/** Bookmark, share and their toasts, for whichever article is showing */
const useArticleActions = (p: Shared) => {
  const [toast, setToast] = useState<McToastData | null>(null);
  const [sharing, setSharing] = useState<Insight | null>(null);
  const toggle = useInsightBookmarks(p.saved, p.setSaved, setToast);
  const extras = (
    <>
      <ShareSheet
        item={sharing}
        onClose={() => setSharing(null)}
        onCopied={() =>
          setToast({ id: Date.now(), text: "Link copied.", tone: "success" })
        }
      />
      <McToast toast={toast} onDone={() => setToast(null)} />
    </>
  );
  return { toggle, share: setSharing, notify: setToast, extras };
};

/* ------------------------------ Summary reader ------------------------------ */

// Liked in this session; the peek hint plays once
const liked = new Set<string>();
let hintShown = false;
const SWIPE = 72;
const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SummaryCard: React.FC<{
  item: Insight;
  last: boolean;
  /** Show the swipe hint (until the reader has moved to another article once) */
  hint: boolean;
  onReadFull: () => void;
  onNext: () => void;
  scrollRef?: React.Ref<HTMLDivElement>;
}> = ({ item, last, hint, onReadFull, onNext, scrollRef }) => {
  const [like, setLike] = useState(liked.has(item.id));
  return (
    <div
      ref={scrollRef}
      className="absolute inset-0 overflow-y-auto no-scrollbar bg-white"
    >
      <div className="min-h-full flex flex-col">
        <Thumb
          src={item.image}
          type={item.type}
          className="w-full shrink-0 aspect-[16/9]"
        />
        <div className="flex-1 px-4 pt-3.5 pb-2">
          {/* Type on the left, date on the right: one line */}
          <div className="flex items-center gap-3">
            <span className="flex-1 min-w-0">
              <TypeLabel item={item} showType />
            </span>
            <span className="shrink-0 text-xs text-mc-muted">
              {formatInsightDate(item.date)}
            </span>
          </div>
          <h1 className="mt-1.5 text-lg leading-[26px] font-bold text-mc-ink">
            {item.title}
          </h1>
          {/* The gist; the rest is one tap away in the full article */}
          <p className="mt-2.5 text-[14px] leading-6 text-mc-ink-2">
            {summaryOf(item)}
          </p>
        </div>

        {/* Always in view: read on, like, and the way to the next article */}
        <div className="sticky bottom-0 px-4 pt-5 pb-3 bg-linear-to-t from-white from-75% to-transparent">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onReadFull}
              className="h-10 -ml-0.5 text-[14px] font-semibold text-mc-primary underline underline-offset-4 cursor-pointer active:opacity-70"
            >
              Read Full Article
            </button>
            <button
              type="button"
              aria-pressed={like}
              onClick={() => {
                setLike((v) => {
                  if (v) liked.delete(item.id);
                  else liked.add(item.id);
                  return !v;
                });
              }}
              className={`h-10 pl-3.5 pr-4 rounded-full flex items-center gap-2 text-sm font-medium cursor-pointer transition-colors ${like ? "bg-mc-primary-tint text-mc-primary" : "bg-mc-page text-mc-text active:bg-mc-line"}`}
            >
              <ThumbsUp
                className={`w-5 h-5 transition-transform duration-200 ${like ? "fill-mc-primary scale-110" : ""}`}
                aria-hidden="true"
              />
              {like ? "Liked" : "I like it!"}
            </button>
          </div>
          {(last || hint) && (
          <div className="mt-2.5 flex justify-center">
          {last ? (
            <p className="h-9 px-4 rounded-full border border-dashed border-mc-line-strong bg-mc-page flex items-center gap-2 text-[12px] text-mc-text">
              <CircleCheck
                className="w-4 h-4 text-[#17B26A]"
                aria-hidden="true"
              />
              You're all caught up
            </p>
          ) : (
            <button
              type="button"
              onClick={onNext}
              className="h-9 px-4 rounded-full border border-dashed border-[#C4BBFB] bg-mc-primary-tint flex items-center gap-2 text-[12px] font-medium text-mc-primary cursor-pointer active:bg-mc-primary-soft"
            >
              <ChevronsUp
                className="w-4 h-4 text-mc-primary motion-safe:animate-bounce"
                aria-hidden="true"
              />
              Swipe Up For next Article
            </button>
          )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * An article's summary first; swipe up for the next one in the list it was opened from, down for the previous.
 * "Read Full Article" opens the whole article.
 */
export const InsightReader: React.FC<
  Shared & { ids: string[]; startId: string; onReadFull: (id: string) => void }
> = (p) => {
  const items = p.ids.map(byId).filter((x): x is Insight => Boolean(x));
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      items.findIndex((x) => x.id === p.startId),
    ),
  );
  const [drag, setDragState] = useState(0);
  // Also kept in a ref: the release can come before the next render
  const dragNow = useRef(0);
  const setDrag = (v: number) => {
    dragNow.current = v;
    setDragState(v);
  };
  const [dragging, setDragging] = useState(false);
  // "Swipe Up For next Article": on the article opened, gone once the reader moves to another
  const [hint, setHint] = useState(true);
  const gesture = useRef<{ y: number; id: number; on: boolean } | null>(null);
  const current = useRef<HTMLDivElement>(null);
  const wheelLock = useRef(0);
  const { toggle, share, extras } = useArticleActions(p);
  const item = items[index];
  const on = item ? p.saved.includes(item.id) : false;

  const go = (d: 1 | -1) => {
    const next = index + d;
    if (next < 0 || next >= items.length) {
      // Nothing there: a small give, then back
      setDrag(d === 1 ? -28 : 28);
      window.setTimeout(() => setDrag(0), 160);
      return;
    }
    setDrag(0);
    setIndex(next);
    setHint(false);
  };

  // First time: the page lifts a little to show there's more below
  useEffect(() => {
    if (hintShown || items.length < 2 || reduced()) return;
    hintShown = true;
    const a = window.setTimeout(() => setDrag(-56), 1400);
    const b = window.setTimeout(() => setDrag(0), 1900);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") go(1);
      if (e.key === "ArrowUp" || e.key === "PageUp") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const atBottom = () => {
    const el = current.current;
    return !el || el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
  };
  const atTop = () => (current.current?.scrollTop ?? 0) <= 0;

  if (!item) return null;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <header
        className="shrink-0 bg-white shadow-[0_1px_0_#EAECF0]"
        style={{ paddingTop: "var(--safe-top)" }}
      >
        <div className="h-[54px] px-2 flex items-center">
          <HeaderButton label="Back" onClick={p.onBack}>
            <ArrowLeft className="w-5 h-5" />
          </HeaderButton>
          <span className="flex-1" />
          <HeaderButton
            label={on ? "Remove bookmark" : "Bookmark"}
            pressed={on}
            onClick={() => void toggle(item)}
          >
            <Bookmark
              className={`w-5 h-5 ${on ? "fill-mc-primary text-mc-primary" : ""}`}
            />
          </HeaderButton>
          <HeaderButton label="Share" onClick={() => share(item)}>
            <Share2 className="w-5 h-5" />
          </HeaderButton>
        </div>
      </header>

      <div
        className="relative flex-1 min-h-0 overflow-hidden touch-pan-y"
        onPointerDown={(e) => {
          gesture.current = { y: e.clientY, id: e.pointerId, on: false };
        }}
        onPointerMove={(e) => {
          const g = gesture.current;
          if (!g || g.id !== e.pointerId) return;
          const dy = e.clientY - g.y;
          if (
            !g.on &&
            Math.abs(dy) > 10 &&
            ((dy < 0 && atBottom()) || (dy > 0 && atTop()))
          ) {
            g.on = true;
            g.y = e.clientY;
            setDragging(true);
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* pointer gone */
            }
            return;
          }
          if (g.on) {
            const edge =
              (dy < 0 && index === items.length - 1) || (dy > 0 && index === 0);
            setDrag(edge ? dy * 0.25 : dy);
          }
        }}
        onPointerUp={() => {
          const g = gesture.current;
          gesture.current = null;
          if (!g?.on) return;
          setDragging(false);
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
          const now = Date.now();
          if (now < wheelLock.current || Math.abs(e.deltaY) < 30) return;
          if (e.deltaY > 0 && atBottom()) {
            wheelLock.current = now + 700;
            go(1);
          } else if (e.deltaY < 0 && atTop()) {
            wheelLock.current = now + 700;
            go(-1);
          }
        }}
      >
        {[index - 1, index, index + 1]
          .filter((i) => i >= 0 && i < items.length)
          .map((i) => (
            <div
              key={items[i].id}
              className={`absolute inset-0 ${dragging || reduced() ? "" : "transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"}`}
              style={{
                transform: `translateY(calc(${(i - index) * 100}% + ${drag}px))`,
              }}
              aria-hidden={i !== index}
            >
              <SummaryCard
                item={items[i]}
                last={i === items.length - 1}
                hint={hint}
                scrollRef={i === index ? current : undefined}
                onReadFull={() => p.onReadFull(items[i].id)}
                onNext={() => go(1)}
              />
            </div>
          ))}
      </div>
      {extras}
    </div>
  );
};

/* ------------------------------- Full article ------------------------------- */

const RelatedCard: React.FC<{
  item: Insight;
  saved: boolean;
  onOpen: () => void;
  onSave: () => void;
  onShare: () => void;
}> = ({ item, saved, onOpen, onSave, onShare }) => (
  <article className="p-3 rounded-2xl bg-white border border-mc-line">
    <button
      type="button"
      onClick={onOpen}
      className="block w-full text-left cursor-pointer"
    >
      <Thumb
        src={item.image}
        type={item.type}
        className="w-full aspect-[16/9] rounded-xl"
      />
      <h3 className="mt-3 text-[14px] leading-[22px] font-semibold text-mc-ink">
        {item.title}
      </h3>
    </button>
    <div className="mt-1 flex items-center">
      <p className="flex-1 text-[12px] text-mc-muted">
        {formatInsightDate(item.date)}
      </p>
      <div className="-mr-2 flex">
        <button
          type="button"
          onClick={onSave}
          aria-pressed={saved}
          aria-label={
            saved ? `Remove bookmark: ${item.title}` : `Bookmark: ${item.title}`
          }
          className="w-10 h-10 flex items-center justify-center rounded-full cursor-pointer active:bg-mc-primary-tint"
        >
          <Bookmark
            className={`w-[19px] h-[19px] ${saved ? "fill-mc-primary text-mc-primary" : "text-mc-muted"}`}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={onShare}
          aria-label={`Share: ${item.title}`}
          className="w-10 h-10 flex items-center justify-center rounded-full text-mc-muted cursor-pointer active:bg-mc-page"
        >
          <Share2 className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
      </div>
    </div>
  </article>
);

/* ------------------------------ Listen to article ------------------------------ */

/** Normal speaking pace, for the length shown (the device voice doesn't report one) */
const WORDS_PER_MINUTE = 155;
const clock = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

type ListenState = "idle" | "playing" | "paused" | "ended";

/**
 * Reads the article aloud with the device voice, a sentence at a time (so it can pause, resume and jump anywhere,
 * and long articles don't stall). Position is in characters; time is estimated from the word count.
 */
const useListen = (text: string, onUnavailable: () => void) => {
  const chunks = useMemo(() => {
    let at = 0;
    return (text.match(/[^.!?]+[.!?]*\s*/g) ?? [text]).map((t) => {
      const c = { t, at };
      at += t.length;
      return c;
    });
  }, [text]);
  const total = Math.max(1, text.length);
  const duration = Math.max(10, Math.round((text.split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE) * 60));
  const [state, setState] = useState<ListenState>("idle");
  const [pos, setPos] = useState(0);
  const index = useRef(0);
  // Each start gets a token; callbacks from an older one are ignored
  const token = useRef(0);

  const stopVoice = () => {
    token.current++;
    window.speechSynthesis?.cancel();
  };
  useEffect(() => () => stopVoice(), []);

  const speakFrom = (start: number) => {
    const synth = window.speechSynthesis;
    if (!synth) return onUnavailable();
    stopVoice();
    const mine = token.current;
    const next = (k: number) => {
      if (mine !== token.current) return;
      if (k >= chunks.length) {
        setState("ended");
        setPos(total);
        return;
      }
      index.current = k;
      setPos(chunks[k].at);
      const u = new SpeechSynthesisUtterance(chunks[k].t);
      u.lang = "en-US";
      u.onboundary = (e) => {
        if (mine === token.current) setPos(chunks[k].at + e.charIndex);
      };
      u.onend = () => next(k + 1);
      u.onerror = (e) => {
        if (mine === token.current && e.error !== "interrupted" && e.error !== "canceled") setState("paused");
      };
      synth.speak(u);
    };
    setState("playing");
    next(start);
  };

  // Moves smoothly between the voice's word updates (never past the sentence being read)
  useEffect(() => {
    if (state !== "playing") return;
    const step = (total / duration) * 0.25;
    const t = window.setInterval(() => {
      const end = chunks[index.current + 1]?.at ?? total;
      setPos((p) => Math.min(end, p + step));
    }, 250);
    return () => window.clearInterval(t);
  }, [state, chunks, total, duration]);

  const chunkAt = (char: number) => {
    let k = 0;
    while (k + 1 < chunks.length && chunks[k + 1].at <= char) k++;
    return k;
  };

  return {
    state,
    duration,
    progress: Math.min(1, pos / total),
    play: () => speakFrom(state === "paused" ? index.current : 0),
    pause: () => {
      stopVoice();
      setPos(chunks[index.current].at);
      setState("paused");
    },
    /** 0–1 along the article: carries on from the sentence there */
    seek: (frac: number) => {
      const k = chunkAt(frac * total);
      if (state === "playing") speakFrom(k);
      else {
        index.current = k;
        setPos(chunks[k].at);
        setState("paused");
      }
    },
    close: () => {
      stopVoice();
      setPos(0);
      setState("idle");
    },
  };
};

/** Bottom player while an article is read aloud: picture, title, play/pause, close, and time played / total */
const ListenBar: React.FC<{ item: Insight; listen: ReturnType<typeof useListen> }> = ({ item, listen }) => {
  const [drag, setDrag] = useState<number | null>(null);
  const frac = drag ?? listen.progress;
  const playing = listen.state === "playing";
  const commit = () => {
    if (drag === null) return;
    listen.seek(drag);
    setDrag(null);
  };
  return (
    <div
      className="shrink-0 px-4 pt-3 bg-mc-primary-tint border-t border-[#C4BBFB] animate-in slide-in-from-bottom-4 fade-in duration-200"
      style={{ paddingBottom: "calc(var(--safe-bottom) + 12px)" }}
      role="region"
      aria-label="Listening to article"
    >
      <div className="flex items-center gap-3">
        <Thumb src={item.image} type={item.type} className="w-16 h-11 shrink-0 rounded-lg overflow-hidden" />
        <p className="flex-1 min-w-0 text-[13px] leading-[18px] font-semibold text-mc-ink line-clamp-2">{item.title}</p>
        <button
          type="button"
          onClick={playing ? listen.pause : listen.play}
          aria-label={playing ? "Pause" : listen.state === "ended" ? "Play again" : "Play"}
          className="w-10 h-10 shrink-0 rounded-full border-2 border-mc-primary text-mc-primary flex items-center justify-center cursor-pointer active:bg-mc-primary-soft"
        >
          {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
        </button>
        <button
          type="button"
          onClick={listen.close}
          aria-label="Stop listening"
          className="-mr-2 w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-mc-text cursor-pointer active:bg-mc-primary-soft"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="mt-2.5 flex items-center gap-3 text-xs font-medium text-mc-text tabular-nums">
        <span className="w-10">{clock(frac * listen.duration)}</span>
        {/* The bar, with an invisible slider on top to drag or tap */}
        <div className="relative flex-1 h-6 flex items-center">
          <div className="w-full h-1.5 rounded-full bg-[#DCD7FB] overflow-hidden">
            <div className="h-full rounded-full bg-mc-primary" style={{ width: `${frac * 100}%` }} />
          </div>
          <span
            className="absolute w-3.5 h-3.5 -ml-[7px] rounded-full bg-mc-primary ring-2 ring-white shadow pointer-events-none"
            style={{ left: `${frac * 100}%` }}
            aria-hidden="true"
          />
          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(frac * 1000)}
            onChange={(e) => setDrag(Number(e.target.value) / 1000)}
            onPointerUp={commit}
            onKeyUp={commit}
            onBlur={commit}
            aria-label="Position"
            aria-valuetext={`${clock(frac * listen.duration)} of ${clock(listen.duration)}`}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>
        <span className="w-10 text-right">{clock(listen.duration)}</span>
      </div>
    </div>
  );
};

/** The whole article: listen, bookmark and share in the header; related articles at the end */
export const FullArticle: React.FC<
  Shared & { id: string; onOpenRelated: (id: string) => void }
> = (p) => {
  const item = byId(p.id);
  const { toggle, share, notify, extras } = useArticleActions(p);
  const scroller = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  // Reading aloud (stops when the page is left)
  const listen = useListen(item ? plainArticle(item) : "", () =>
    notify({ id: Date.now(), text: "Listening isn't available on this device.", tone: "error" }),
  );
  const speaking = listen.state === "playing";

  if (!item) return null;
  const on = p.saved.includes(item.id);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <header
        className={`shrink-0 bg-white transition-shadow ${scrolled ? "shadow-[0_4px_12px_-6px_rgba(16,24,40,0.18)]" : ""}`}
        style={{ paddingTop: "var(--safe-top)" }}
      >
        <div className="h-[54px] px-2 flex items-center">
          <HeaderButton label="Back" onClick={p.onBack}>
            <ArrowLeft className="w-5 h-5" />
          </HeaderButton>
          <span className="flex-1" />
          <HeaderButton
            label={speaking ? "Stop listening" : "Listen to article"}
            pressed={speaking}
            onClick={speaking ? listen.pause : listen.play}
          >
            {speaking ? (
              <CirclePause className="w-[22px] h-[22px] text-mc-primary" />
            ) : (
              <CirclePlay className="w-[22px] h-[22px] text-mc-primary" />
            )}
          </HeaderButton>
          <HeaderButton
            label={on ? "Remove bookmark" : "Bookmark"}
            pressed={on}
            onClick={() => void toggle(item)}
          >
            <Bookmark
              className={`w-5 h-5 ${on ? "fill-mc-primary text-mc-primary" : ""}`}
            />
          </HeaderButton>
          <HeaderButton label="Share" onClick={() => share(item)}>
            <Share2 className="w-5 h-5" />
          </HeaderButton>
        </div>
      </header>

      <div
        ref={scroller}
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}
        className="flex-1 min-h-0 overflow-y-auto no-scrollbar"
      >
        <div className="px-4 pt-4 pb-4">
          <h1 className="text-[20px] leading-[30px] font-bold text-mc-ink">
            {item.title}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-mc-muted">
            <span>{formatInsightDate(item.date)}</span>
            <span aria-hidden="true">•</span>
            <span>{viewsOf(item)} Views</span>
            <span aria-hidden="true">•</span>
            <span>By - {authorOf(item)}</span>
          </p>
        </div>
        {/* Infographics open straight into the article, no picture on top */}
        {item.type !== "infographic" && (
          <Thumb
            src={item.image}
            type={item.type}
            className="w-full aspect-[16/9]"
          />
        )}
        <article className="px-4 pt-5 pb-6 space-y-4 text-[14px] leading-[26px] text-mc-ink-2">
          {articleBlocks(item).map((b, i) =>
            b.kind === "h" ? (
              <h2
                key={i}
                className="pt-2 text-xl leading-7 font-bold text-mc-ink"
              >
                {b.text}
              </h2>
            ) : b.kind === "ul" ? (
              <ul
                key={i}
                className="pl-5 list-disc space-y-1.5 marker:text-mc-ink"
              >
                {b.items.map((t, j) => (
                  <li key={j}>
                    <Rich text={t} />
                  </li>
                ))}
              </ul>
            ) : (
              <p key={i}>
                <Rich text={b.text} />
              </p>
            ),
          )}
          <p className="pt-1 text-[12px] text-mc-muted">
            {formatInsightDate(item.date)}
          </p>
        </article>

        <section
          className="px-4 pt-5 pb-8 bg-[#F7F7FB] border-t border-mc-line"
          style={{ paddingBottom: "calc(var(--safe-bottom) + 32px)" }}
        >
          <h2 className="mb-3 text-base font-semibold text-mc-ink">
            Related Article
          </h2>
          <div className="space-y-3">
            {relatedTo(item).map((r) => (
              <RelatedCard
                key={r.id}
                item={r}
                saved={p.saved.includes(r.id)}
                onOpen={() => p.onOpenRelated(r.id)}
                onSave={() => void toggle(r)}
                onShare={() => share(r)}
              />
            ))}
          </div>
        </section>
      </div>
      {listen.state !== "idle" && <ListenBar item={item} listen={listen} />}
      {extras}
    </div>
  );
};
