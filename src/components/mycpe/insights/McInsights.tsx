import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Clapperboard,
  ImageIcon,
  Landmark,
  Newspaper,
  BookmarkX,
  CloudOff,
  FilterX,
  Inbox,
  LayoutGrid,
  LayoutList,
  RefreshCw,
  RotateCw,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import { McToast, McToastData } from "../profile/CertificateSheets";
import { McEmptyState } from "../common/McEmptyState";
import { InsightCard, InsightView, ShareSheet, SkeletonKind, SkeletonList } from "./InsightCards";
import {
  byId,
  CATEGORIES,
  fetchInsights,
  Insight,
  InsightCategory,
  InsightsError,
  isArticle,
  isOffline,
  matches,
  onInsightsDemo,
  saveBookmark,
  SUBCATEGORIES,
} from "./insightsData";

interface Feed {
  items: Insight[];
  page: number;
  done: boolean;
  status: "loading" | "ready" | "failed" | "offline";
  more: "idle" | "loading" | "failed";
}

/** Tab icons, one per category */
const TAB_ICON: Partial<Record<InsightCategory, React.ComponentType<{ className?: string }>>> = {
  daily: Newspaper,
  regulatory: Landmark,
  industry: Building2,
  video: Clapperboard,
  infographic: ImageIcon,
};

const keyOf = (cat: InsightCategory, sub: string) => `${cat}|${sub}`;
const skeletonKind = (view: InsightView, sub: string): SkeletonKind => (view === "list" ? "list" : sub === "Shorts" ? "short" : "wide");
const PULL_TO_REFRESH = 64;

/** Guest: set while there's no account, so bookmarking asks to create one instead */
export const InsightAccountGate = createContext<(() => void) | null>(null);

/** Saved items, and saving / removing them with undo; shared by the feed and the content pages */
export const useInsightBookmarks = (
  saved: string[],
  setSaved: React.Dispatch<React.SetStateAction<string[]>>,
  notify: (t: McToastData) => void,
  /** Feed only: "View" on the saved message opens Bookmarks */
  onView?: () => void,
) => {
  const view = useRef(onView);
  view.current = onView;
  const ask = useContext(InsightAccountGate);
  const gate = useRef(ask);
  gate.current = ask;
  const seq = useRef(0);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  return useCallback(
    async function toggle(item: Insight, restoreAt?: number) {
      if (gate.current) return gate.current();
      const was = savedRef.current;
      const removing = was.includes(item.id);
      const at = was.indexOf(item.id);
      // Shown straight away; put back if the request fails
      setSaved((prev) => {
        if (removing) return prev.filter((x) => x !== item.id);
        const next = prev.filter((x) => x !== item.id);
        next.splice(restoreAt ?? 0, 0, item.id);
        return next;
      });
      try {
        await saveBookmark();
        notify(
          removing
            ? {
                id: ++seq.current,
                text: "Removed from bookmarks.",
                tone: "success",
                icon: "bookmark-off",
                action: { label: "Undo", onClick: () => void toggle(item, at) },
              }
            : {
                id: ++seq.current,
                text: "Added to bookmarks.",
                tone: "success",
                icon: "bookmark",
                action: view.current
                  ? { label: "View", onClick: () => view.current?.() }
                  : undefined,
              },
        );
      } catch {
        setSaved(was);
        notify({
          id: ++seq.current,
          text: removing
            ? "Unable to remove bookmark. Please try again."
            : "Unable to save bookmark. Please try again.",
          tone: "error",
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
};

const EmptyState: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
  action: string;
  onAction: () => void;
  tone?: "error";
}> = ({ icon, title, text, action, onAction, tone }) => (
  <McEmptyState compact icon={icon} title={title} text={text} tone={tone ?? "brand"} action={{ label: action, onClick: onAction }} />
);

/**
 * Insights: one screen for every category, its filters and Bookmarks. The feed changes in place; only an item's
 * own page (article, video, infographic) opens over it. Stays mounted while other tabs show, so it comes back as left.
 */
export const McInsights: React.FC<{
  /** The app's own header (logo, compliance, notifications, profile) */
  header: React.ReactNode;
  /** Showing: the scroll position comes back */
  active: boolean;
  saved: string[];
  setSaved: React.Dispatch<React.SetStateAction<string[]>>;
  /** `list`: what the feed shows now, in order (the reader swipes through its articles) */
  onOpenItem: (item: Insight, list: Insight[]) => void;
}> = ({ header, active, saved, setSaved, onOpenItem }) => {
  // Opens on the first category; "All" is a filter chip, not a tab
  const [cat, setCat] = useState<InsightCategory>("daily");
  const [sub, setSub] = useState("All");
  // Thumbnail view by default; the list view fits more on screen
  const [view, setView] = useState<InsightView>("thumb");
  const [savedMode, setSavedMode] = useState(false);
  // Bookmarks: the same two levels as the feed, a category tab and its filter chip
  const [savedCat, setSavedCat] = useState<InsightCategory>("daily");
  const [savedSub, setSavedSub] = useState("All");
  const [savedLoading, setSavedLoading] = useState(false);
  const [sharing, setSharing] = useState<Insight | null>(null);
  const [toast, setToast] = useState<McToastData | null>(null);
  const [, rerender] = useState(0);
  const feeds = useRef(new Map<string, Feed>());
  // Newest request per feed: an older answer (after a quick switch) is ignored
  const latest = useRef(new Map<string, number>());
  const reqSeq = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const scrollPos = useRef(0);
  const toastSeq = useRef(0);
  const notify = useCallback((t: McToastData) => setToast(t), []);
  const toggleSave = useInsightBookmarks(saved, setSaved, notify, () =>
    openSavedRef.current(true),
  );
  const openSavedRef = useRef<(on: boolean) => void>(() => undefined);

  const key = keyOf(cat, sub);
  const feed = feeds.current.get(key);
  const setFeed = (k: string, patch: Partial<Feed>) => {
    const prev = feeds.current.get(k) ?? {
      items: [],
      page: -1,
      done: false,
      status: "loading",
      more: "idle",
    };
    feeds.current.set(k, { ...prev, ...patch });
    rerender((n) => n + 1);
  };

  const load = useCallback(
    async (
      c: InsightCategory,
      s: string,
      mode: "first" | "more" | "refresh",
    ) => {
      const k = keyOf(c, s);
      const prev = feeds.current.get(k);
      const page = mode === "more" ? (prev?.page ?? -1) + 1 : 0;
      const id = ++reqSeq.current;
      latest.current.set(k, id);
      if (mode === "first")
        setFeed(k, {
          items: [],
          page: -1,
          done: false,
          status: "loading",
          more: "idle",
        });
      if (mode === "more") setFeed(k, { more: "loading" });
      try {
        const res = await fetchInsights(c, s, page);
        if (latest.current.get(k) !== id) return;
        const base = mode === "more" ? (feeds.current.get(k)?.items ?? []) : [];
        // Never the same item twice
        const seen = new Set(base.map((x) => x.id));
        setFeed(k, {
          items: [...base, ...res.items.filter((x) => !seen.has(x.id))],
          page,
          done: res.done,
          status: "ready",
          more: "idle",
        });
      } catch (e) {
        if (latest.current.get(k) !== id) return;
        const kind = e instanceof InsightsError ? e.kind : "failed";
        if (mode === "more") return setFeed(k, { more: "failed" });
        if (mode === "refresh" && prev?.items.length) {
          setFeed(k, { status: "ready" });
          setToast({
            id: ++toastSeq.current,
            text:
              kind === "offline"
                ? "You're offline. Showing what was loaded earlier."
                : "Couldn't refresh. Please try again.",
            tone: "error",
          });
          return;
        }
        setFeed(k, {
          status: kind === "offline" ? "offline" : "failed",
          items: [],
        });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [],
  );

  // A feed opens straight from cache when it has one; otherwise it loads
  useEffect(() => {
    if (!feeds.current.has(key)) void load(cat, sub, "first");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Studio demo state changed: start the feeds again
  useEffect(
    () =>
      onInsightsDemo(() => {
        feeds.current.clear();
        void load(cat, sub, "first");
      }),
    [cat, sub, load],
  );

  // Back on the tab: where it was left
  useLayoutEffect(() => {
    if (active && scroller.current)
      scroller.current.scrollTop = scrollPos.current;
  }, [active]);

  // The indicator under the chosen tab (it slides between tabs)
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const tab = tabsRef.current?.querySelector<HTMLElement>(`[data-cat="${savedMode ? savedCat : cat}"]`);
    if (tab) setIndicator({ left: tab.offsetLeft + 12, width: tab.offsetWidth - 24 });
  }, [cat, savedCat, savedMode]);

  // Chosen tab scrolled into view
  useLayoutEffect(() => {
    const row = tabsRef.current;
    const tab = row?.querySelector<HTMLElement>(
      `[data-cat="${savedMode ? savedCat : cat}"]`,
    );
    if (!row || !tab) return;
    const target = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    row.scrollTo({
      left: Math.max(0, target),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [cat, savedCat, savedMode]);

  /** A new choice starts at the top of its feed (the heading stays scrolled away if it was) */
  const toFeedTop = () => {
    const el = scroller.current;
    const head = titleRef.current?.offsetHeight ?? 0;
    if (el && el.scrollTop > head) el.scrollTop = head;
  };

  /* Bookmarks: "All" is a filter only when a tab's bookmarks sit under two or more of its filters */
  const savedItems = saved.map(byId).filter((x): x is Insight => Boolean(x));
  const savedAll = (c: InsightCategory) => {
    const subs = SUBCATEGORIES[c];
    if (!subs || subs[0] !== "All") return false;
    return subs.slice(1).filter((s) => savedItems.some((x) => matches(x, c, s))).length >= 2;
  };
  /** Where a Bookmarks tab opens: All when it's shown, otherwise the filter holding the bookmark */
  const savedFirst = (c: InsightCategory) => {
    const subs = SUBCATEGORIES[c];
    if (!subs) return "All";
    if (subs[0] !== "All" || savedAll(c)) return subs[0];
    return subs.slice(1).find((s) => savedItems.some((x) => matches(x, c, s))) ?? subs[1] ?? "All";
  };
  // A bookmark removed so All no longer applies: onto the filter that's left
  useEffect(() => {
    if (savedMode && savedSub === "All" && SUBCATEGORIES[savedCat] && !savedAll(savedCat)) setSavedSub(savedFirst(savedCat));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, savedMode, savedCat, savedSub]);

  const pickCategory = (c: InsightCategory) => {
    if (savedMode) {
      setSavedCat(c);
      setSavedSub(savedFirst(c));
      toFeedTop();
      return;
    }
    if (c === cat && sub === (SUBCATEGORIES[c]?.[0] ?? "All")) return;
    setCat(c);
    setSub(SUBCATEGORIES[c]?.[0] ?? "All");
    toFeedTop();
  };
  const pickSub = (s: string) => {
    if (savedMode) {
      setSavedSub(s);
      toFeedTop();
      return;
    }
    if (s === sub) return;
    setSub(s);
    toFeedTop();
  };

  const openSaved = (on: boolean) => {
    setSavedMode(on);
    toFeedTop();
    if (on) {
      // Opens on the tab being read
      setSavedCat(cat);
      setSavedSub(savedFirst(cat));
      setSavedLoading(true);
      window.setTimeout(() => setSavedLoading(false), 450);
    }
  };

  openSavedRef.current = openSaved;

  // Load more as the end comes near
  useEffect(() => {
    const el = sentinel.current;
    if (!el || savedMode) return;
    const io = new IntersectionObserver(
      (entries) => {
        const f = feeds.current.get(key);
        if (
          entries[0].isIntersecting &&
          f &&
          f.status === "ready" &&
          !f.done &&
          f.more === "idle"
        )
          void load(cat, sub, "more");
      },
      { root: scroller.current, rootMargin: "0px 0px 320px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  });

  /* ---------------------------- Pull to refresh ---------------------------- */
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const drag = useRef<{ y: number; id: number; on: boolean } | null>(null);
  const pulled = useRef(false);
  const refresh = async () => {
    setRefreshing(true);
    setPull(PULL_TO_REFRESH);
    if (savedMode) await new Promise((d) => setTimeout(d, 700));
    else
      await load(
        cat,
        sub,
        feeds.current.get(key)?.items.length ? "refresh" : "first",
      );
    setRefreshing(false);
    setPull(0);
  };
  const onPointerDown = (e: React.PointerEvent) => {
    pulled.current = false;
    if (refreshing || (scroller.current?.scrollTop ?? 1) > 0) return;
    drag.current = { y: e.clientY, id: e.pointerId, on: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y;
    if (!d.on && dy > 8 && (scroller.current?.scrollTop ?? 1) <= 0) {
      d.on = true;
      try {
        scroller.current?.setPointerCapture(e.pointerId);
      } catch {
        /* pointer already gone */
      }
    }
    if (d.on) setPull(Math.max(0, Math.min(110, dy * 0.5)));
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.on) return;
    pulled.current = true;
    if (pull >= PULL_TO_REFRESH) void refresh();
    else setPull(0);
  };

  /* -------------------------------- Feed body -------------------------------- */
  // Second row: the category's filters, in the feed and in Bookmarks alike
  const curSub = savedMode ? savedSub : sub;
  const subs = SUBCATEGORIES[savedMode ? savedCat : cat];
  const chips = subs?.filter((x) => !(savedMode && x === "All" && !savedAll(savedCat))).map((x) => ({
    key: x,
    label: x,
    on: x === curSub,
    pick: () => pickSub(x),
  }));
  const showTypeAll = !savedMode && cat === "all";
  const offline = isOffline();
  const shown = useRef<Insight[]>([]);
  const onOpen = useCallback(
    (x: Insight) => onOpenItem(x, shown.current),
    [onOpenItem],
  );
  const onSave = useCallback((x: Insight) => void toggleSave(x), [toggleSave]);
  const onShare = useCallback((x: Insight) => setSharing(x), []);

  const list = (items: Insight[]) => {
    shown.current = items;
    return (
      <ul className="space-y-3">
        {items.map((x) => (
          <li key={x.id} className="animate-in fade-in duration-300">
            <InsightCard
              item={x}
              saved={saved.includes(x.id)}
              showType={showTypeAll}
              label={curSub === "All"}
              view={view}
              onOpen={onOpen}
              onSave={onSave}
              onShare={onShare}
            />
          </li>
        ))}
      </ul>
    );
  };

  const body = () => {
    if (savedMode) {
      if (savedLoading) return <SkeletonList kind={skeletonKind(view, "All")} />;
      const items = saved
        .map(byId)
        .filter(
          (x): x is Insight =>
            Boolean(x) && matches(x!, savedCat, savedSub),
        );
      if (!saved.length)
        return (
          <EmptyState
            icon={Bookmark}
            title="No bookmarks yet"
            text="Save your favorite articles and updates to access them later."
            action="Explore Insights"
            onAction={() => openSaved(false)}
          />
        );
      if (!items.length)
        return (
          <EmptyState
            icon={BookmarkX}
            title="No bookmarks in this category"
            text="Your saved content from this category will appear here."
            action="View Bookmarks"
            onAction={() => {
              // This tab's other filters first, otherwise the first tab that has some
              const here = savedFirst(savedCat);
              if (savedSub !== here && savedItems.some((x) => matches(x, savedCat, here))) {
                setSavedSub(here);
                return;
              }
              const next = CATEGORIES.find((c) => c.id !== "all" && savedItems.some((x) => matches(x, c.id, "All")));
              if (next) pickCategory(next.id);
            }}
          />
        );
      return list(items);
    }
    if (!feed || feed.status === "loading")
      return <SkeletonList kind={skeletonKind(view, sub)} />;
    if (feed.status === "offline")
      return (
        <EmptyState
          icon={WifiOff}
          title="You're offline"
          text="Check your internet connection and try again."
          action="Retry"
          onAction={() => void load(cat, sub, "first")}
        />
      );
    if (feed.status === "failed")
      return (
        <EmptyState
          icon={TriangleAlert}
          tone="error"
          title="Unable to load Insights"
          text="Something went wrong while loading your content. Please try again."
          action="Try Again"
          onAction={() => void load(cat, sub, "first")}
        />
      );
    if (!feed.items.length)
      return sub !== "All" ? (
        <EmptyState
          icon={FilterX}
          title="No matching content"
          text="There are no updates available for the selected category."
          action="Clear Filter"
          onAction={() => pickSub("All")}
        />
      ) : (
        <EmptyState
          icon={Inbox}
          title="No content available"
          text="There are currently no updates available in this category."
          action="Refresh"
          onAction={() => void load(cat, sub, "first")}
        />
      );
    return (
      <>
        {offline && (
          <p
            className="mb-3 px-3 py-2 rounded-xl bg-[#FFFAEB] border border-[#FEF0C7] flex items-center gap-2 text-xs font-medium text-[#B54708]"
            role="status"
          >
            <CloudOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            You're offline. Showing content loaded earlier.
          </p>
        )}
        {list(feed.items)}
        <div ref={sentinel} />
        {feed.more === "loading" && (
          <div className="mt-3">
            <SkeletonList kind={skeletonKind(view, sub)} count={1} />
          </div>
        )}
        {feed.more === "failed" && (
          <div
            className="mt-3 p-3 rounded-xl bg-white border border-mc-line flex items-center gap-3"
            role="alert"
          >
            <p className="flex-1 text-[12px] leading-[18px] text-mc-text">
              Unable to load more content. Please try again.
            </p>
            <button
              type="button"
              onClick={() => void load(cat, sub, "more")}
              className="h-9 px-3 rounded-lg bg-mc-primary-tint text-sm font-semibold text-mc-primary flex items-center gap-1.5 cursor-pointer active:bg-mc-primary-soft"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}
        {feed.done && (
          <p className="pt-5 pb-1 text-center text-[12px] text-mc-muted">
            You're all caught up.
          </p>
        )}
      </>
    );
  };

  const savedCount = saved.length;
  const activeCat = savedMode ? savedCat : cat;

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-white">
      {header}
      <div
        ref={scroller}
        onScroll={(e) => (scrollPos.current = e.currentTarget.scrollTop)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          // The end of a pull isn't a tap on the card under it
          if (!pulled.current) return;
          pulled.current = false;
          e.stopPropagation();
        }}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar bg-[#F7F7FB]"
      >
        {/* Pull to refresh */}
        <div
          className={`flex items-end justify-center overflow-hidden ${drag.current?.on ? "" : "transition-[height] duration-200"}`}
          style={{ height: pull }}
          aria-hidden={!refreshing}
          role={refreshing ? "status" : undefined}
        >
          <span className="mb-3 w-9 h-9 rounded-full bg-white shadow-sm border border-mc-line flex items-center justify-center text-mc-primary">
            <RefreshCw
              className={`w-[18px] h-[18px] ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`}
              style={
                refreshing
                  ? undefined
                  : {
                      transform: `rotate(${pull * 3}deg)`,
                      opacity: Math.min(1, pull / PULL_TO_REFRESH),
                    }
              }
            />
            {refreshing && <span className="sr-only">Refreshing</span>}
          </span>
        </div>

        {/* Heading: scrolls away */}
        <div ref={titleRef} className="px-4 pt-4 pb-1 bg-white">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <h1 className="text-[20px] leading-7 font-bold text-mc-ink tracking-[-0.01em]">
                MYCPE ONE <span className="text-mc-primary">News</span>
              </h1>
              <p className="mt-1 text-[12px] leading-[18px] text-mc-muted">
                Stay Ahead with the Latest News, Shorts &amp; Infographics
              </p>
            </div>
            {/* View and Bookmarks, together in one pill */}
            <div className="shrink-0 h-11 p-1 rounded-full bg-white border border-mc-line shadow-[0_1px_3px_rgba(16,24,40,0.06)] flex items-center">
              <button
                type="button"
                onClick={() => setView((v) => (v === "thumb" ? "list" : "thumb"))}
                aria-label={view === "thumb" ? "Show as list" : "Show as thumbnails"}
                className="w-9 h-9 rounded-full flex items-center justify-center text-mc-text cursor-pointer active:bg-mc-page"
              >
                {view === "thumb" ? (
                  <LayoutList className="w-[19px] h-[19px] stroke-[1.8]" aria-hidden="true" />
                ) : (
                  <LayoutGrid className="w-[19px] h-[19px] stroke-[1.8]" aria-hidden="true" />
                )}
              </button>
              <span className="w-px h-5 bg-mc-line" aria-hidden="true" />
              <button
                type="button"
                onClick={() => openSaved(!savedMode)}
                aria-pressed={savedMode}
                aria-label={`Bookmarks, ${savedCount} saved`}
                className={`relative w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${savedMode ? "bg-mc-primary text-white" : "text-mc-text active:bg-mc-page"}`}
              >
                <Bookmark className={`w-[19px] h-[19px] ${savedMode ? "fill-white" : "stroke-[1.8]"}`} aria-hidden="true" />
                {savedCount > 0 && !savedMode && (
                  <span
                    key={savedCount}
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-mc-primary text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white animate-in zoom-in-75 duration-200"
                  >
                    {savedCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Categories and filters: stay on top while the feed scrolls */}
        <div className="sticky top-0 z-10 bg-white rounded-b-[20px] shadow-[0_8px_16px_-12px_rgba(16,24,40,0.22)]">
          {(
            <div
              ref={tabsRef}
              role="tablist"
              aria-label="Insights categories"
              className="relative px-2 flex overflow-x-auto overscroll-x-contain no-scrollbar"
            >
              {CATEGORIES.filter((c) => c.id !== "all").map((c) => {
                const on = c.id === activeCat;
                const Icon = TAB_ICON[c.id];
                return (
                  <button
                    key={c.id}
                    data-cat={c.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => pickCategory(c.id)}
                    className={`relative shrink-0 h-12 px-3 flex items-center gap-1.5 text-sm whitespace-nowrap cursor-pointer transition-colors ${on ? "font-semibold text-mc-primary" : "font-medium text-mc-muted active:text-mc-ink-2"}`}
                  >
                    {Icon && <Icon className={`w-4 h-4 transition-transform ${on ? "scale-110" : ""}`} aria-hidden="true" />}
                    {c.label}
                  </button>
                );
              })}
              {/* Slides to the chosen tab */}
              <span
                className="absolute bottom-0 h-[3px] rounded-t-full bg-linear-to-r from-[#8B7CF6] to-mc-primary transition-[left,width] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
                style={{ left: indicator.left, width: indicator.width }}
                aria-hidden="true"
              />
            </div>
          )}
          {chips && (
            <div
              role="radiogroup"
              aria-label="Filter"
              className={`px-4 pt-3.5 pb-3 flex gap-2 overflow-x-auto overscroll-x-contain no-scrollbar bg-white rounded-b-[20px]`}
            >
              {chips.map(({ key, label, on, pick }) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={pick}
                  className={`shrink-0 h-8 px-3.5 rounded-full text-[12px] whitespace-nowrap cursor-pointer transition-all duration-200 ${
                    on
                      ? "bg-mc-primary text-white font-semibold shadow-[0_4px_10px_-4px_rgba(113,98,234,0.6)]"
                      : "bg-[#F4F3FA] text-mc-text font-medium active:bg-mc-primary-tint"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          className="px-4 pt-3"
          // Room for the floating Ask AI button
          style={{ paddingBottom: "calc(var(--safe-bottom) + 100px)" }}
        >
          {savedMode && (
            <div className="mb-3 flex items-center gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
              <button
                type="button"
                onClick={() => openSaved(false)}
                className="-ml-2 w-9 h-9 rounded-full flex items-center justify-center text-mc-ink-2 cursor-pointer active:bg-mc-line"
                aria-label="Back to Insights"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="flex-1 text-base font-semibold text-mc-ink">
                Bookmarks ({savedCount})
              </h2>
            </div>
          )}
          {body()}
        </div>
      </div>

      <ShareSheet
        item={sharing}
        onClose={() => setSharing(null)}
        onCopied={() =>
          setToast({
            id: ++toastSeq.current,
            text: "Link copied.",
            tone: "success",
          })
        }
      />
      <McToast toast={toast} onDone={() => setToast(null)} aboveNav />
    </div>
  );
};
