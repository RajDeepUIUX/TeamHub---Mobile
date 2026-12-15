import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, BookOpen, ChevronRight, FileText, GraduationCap, Headphones, LayoutGrid, LayoutList, MapPin, PlayCircle, Radio, Search, SearchX, ShieldCheck, SlidersHorizontal, Users, X, Zap } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McDateRangeFields, McSheetHandle } from '../certificates/McFormControls';
import { today } from '../certificates/certModel';
import { McEmptyState } from '../common/McEmptyState';
import { McTabBar } from '../common/McTabBar';
import { CourseInfo, courseInfoOf } from './courseInfo';
import { METHOD } from './courseMethods';
import { CATALOG, CourseCard, CourseRow, FilterSheet, LibraryCourse, QUALS, SheetDef, StatusFooter, SUBJECTS } from './McLibrary';
import {
  COURSE_LEVELS,
  CourseMode,
  DEFAULT_DELIVERY,
  defaultMyFilters,
  defaultSort,
  DELIVERIES,
  Delivery,
  ENROLLMENT_YEARS,
  hasDateRange,
  matchesMine,
  MyCourseFacts,
  MyDef,
  myDefs,
  MyFilters,
  MyKey,
  rangeOf,
  shownValue,
  sortMine,
  STATUS_OF,
  switchDelivery,
} from './myCourseFilters';

/* ---------------------------- My courses (demo data) ---------------------------- */

type MyCourse = Omit<LibraryCourse, 'status'> & MyCourseFacts;

/** Catalogue formats → delivery and learning method */
const placeOf = (c: LibraryCourse): { delivery: Delivery; learning?: string } => {
  if (c.type === 'Upcoming Webinar') return { delivery: 'Group Program', learning: 'Live Webinars' };
  if (c.type === 'E-Books') return { delivery: 'Self Study Program', learning: 'E-Books' };
  if (c.type === 'Podcasts') return { delivery: 'Self Study Program', learning: 'Podcasts' };
  return { delivery: 'Self Study Program', learning: c.creditsNum < 0.5 ? 'Nano Courses' : 'On Demand' };
};

const img = (n: string) => `/mycpe/courses/${n}.jpg`;
/** Formats the catalogue doesn't have yet (demo) */
const EXTRA: (Partial<LibraryCourse> & { id: string; title: string; image: string; creditsNum: number; delivery: Delivery; learning?: string; topic?: string })[] = [
  { id: 'my-conf-tax', title: 'Annual Tax Practitioners Conference 2026', image: img('transform-tax'), creditsNum: 8, delivery: 'Group Program', learning: 'Conferences' },
  { id: 'my-conf-ai', title: 'AI in Accounting Virtual Summit', image: img('impact-of-tech'), creditsNum: 6, delivery: 'Group Program', learning: 'Conferences' },
  { id: 'my-ipe-ethics', title: 'Ethics for CPAs: In-Person Workshop, Boston', image: img('bridging-skill-gaps'), creditsNum: 4, delivery: 'Group Program', learning: 'In-Person Events' },
  { id: 'my-ipe-audit', title: 'Audit Quality Roundtable, Chicago', image: img('qdros'), creditsNum: 3, delivery: 'Group Program', learning: 'In-Person Events' },
  { id: 'my-web-payroll', title: 'Payroll Year-End Readiness: Live Q&A', image: img('payroll-obbb'), creditsNum: 2, delivery: 'Group Program', learning: 'Live Webinars' },
  { id: 'my-cp-cpa-ca', title: 'California CPA Compliance Package', image: img('bbb-tax-update'), creditsNum: 80, delivery: 'Compliance Packages' },
  { id: 'my-cp-ea', title: 'Enrolled Agent Renewal Package', image: img('lacerte-1040'), creditsNum: 72, delivery: 'Compliance Packages' },
  { id: 'my-cp-afsp', title: 'AFSP Annual Filing Season Package', image: img('transform-tax'), creditsNum: 18, delivery: 'Compliance Packages' },
  { id: 'my-cp-cpa-tx', title: 'Texas CPA Ethics & CPE Package', image: img('balancing-skill'), creditsNum: 40, delivery: 'Compliance Packages' },
  { id: 'my-cp-cpa-ny', title: 'New York CPA Complete Package', image: img('business-retirement'), creditsNum: 120, delivery: 'Compliance Packages' },
  { id: 'my-ptp-ai', title: 'AI for Accountants: Practical Training Program', image: img('impact-of-tech'), creditsNum: 24, delivery: 'Practical Training Programs', topic: 'AI' },
  { id: 'my-ptp-audit', title: 'Audit Fundamentals Bootcamp', image: img('qdros'), creditsNum: 36, delivery: 'Practical Training Programs', topic: 'Audit' },
  { id: 'my-ptp-tax', title: 'Individual Tax Preparation Program', image: img('lacerte-1040'), creditsNum: 48, delivery: 'Practical Training Programs', topic: 'Tax' },
  { id: 'my-ptp-lead', title: 'Leadership Essentials for Finance Managers', image: img('tech-driven-growth'), creditsNum: 16, delivery: 'Practical Training Programs', topic: 'Leadership' },
  { id: 'my-ptp-tax-2', title: 'Business Tax Returns: Hands-On Program', image: img('transform-tax'), creditsNum: 90, delivery: 'Practical Training Programs', topic: 'Tax' },
];

/** Today moved by some days (ISO) */
const shiftDays = (n: number) => {
  const d = new Date(`${today()}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA');
};
const dated = (c: { delivery: Delivery; learning?: string }) => hasDateRange(c.delivery, c.learning ? [c.learning] : []);

/** A returning learner's courses and programs, each at some stage */
const MY_COURSES: MyCourse[] = (() => {
  const fromCatalog = CATALOG.map((c) => ({ ...c, ...placeOf(c) }));
  const extra = EXTRA.map((e, i) => ({
    type: e.delivery,
    credits: String(e.creditsNum),
    ratingNum: 4.5,
    subjects: [SUBJECTS[i % SUBJECTS.length]],
    qualifications: [QUALS[i % 4], QUALS[(i + 1) % 4]],
    ...e,
  })) as (LibraryCourse & { delivery: Delivery; learning?: string; topic?: string })[];
  const all = [...fromCatalog, ...extra];
  let done = 0;
  return all.map((c, i) => {
    const statuses = STATUS_OF[c.delivery];
    const status = statuses[(i * 7 + 1) % statuses.length];
    return {
      ...c,
      year: ENROLLMENT_YEARS[i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0],
      assigned: i % 3 === 0,
      level: COURSE_LEVELS[1 + (i % (COURSE_LEVELS.length - 1))],
      status,
      progress: status === 'In Progress' ? (c.progress ?? 10 + ((i * 23) % 80)) : undefined,
      // Webinars and conferences run on a date: some past, some coming up
      date: dated(c) ? shiftDays(((i * 17) % 150) - 90) : undefined,
      registered: all.length - i,
      completed: status === 'Completed' ? ++done : undefined,
    };
  });
})();

/** The Library's catalogue: the same courses and programs, none started (newest added first under Newly Added) */
const LIBRARY_COURSES: MyCourse[] = MY_COURSES.map((c, i) => ({ ...c, status: '', progress: undefined, completed: undefined, year: '', assigned: false, registered: i, date: c.date && shiftDays(2 + ((i * 11) % 90)) }));

/** A bookmarked Library course that isn't on My Course yet */
const asMine = (c: LibraryCourse): MyCourse => ({ ...c, ...placeOf(c), year: '', assigned: false, level: '', status: '', registered: 0 });

/* --------------------------------- Pieces --------------------------------- */

const DELIVERY_ICON: Record<Delivery, React.ComponentType<{ className?: string }>> = {
  'Group Program': Users,
  'Self Study Program': PlayCircle,
  'Compliance Packages': ShieldCheck,
  'Practical Training Programs': GraduationCap,
};

/** For Course Details: a course on My Course is already registered (Not Started = 0%); past watching = 100% */
const infoOf = (c: MyCourse): CourseInfo => ({
  ...courseInfoOf(c),
  progress: c.progress ?? (!c.status ? undefined : c.status === 'Not Started' ? 0 : c.status === 'In Progress' ? 10 : 100),
});

const MethodTag: React.FC<{ learning?: string }> = ({ learning }) => {
  const m = learning ? METHOD[learning] : undefined;
  if (!m) return null;
  const Icon = m.icon;
  return (
    <span className="h-6 pl-1.5 pr-2 rounded-full bg-white/95 shadow-[0_2px_6px_rgba(16,24,40,0.18)] flex items-center gap-1 text-[10.5px] font-semibold text-mc-indigo whitespace-nowrap">
      <Icon className="w-3.5 h-3.5 text-mc-primary" aria-hidden="true" />
      {m.label}
    </span>
  );
};

/** Each option sheet's button, short */
const APPLY: Record<MyKey, string> = {
  delivery: 'Apply Delivery',
  learning: 'Apply Learning Methods',
  dates: 'Apply Date Range',
  topics: 'Apply Topics',
  qualification: 'Apply Qualification',
  year: 'Apply Year',
  assigned: 'Apply',
  status: 'Apply Status',
  level: 'Apply Level',
  credits: 'Apply Credits',
  subject: 'Apply Subject Area',
  sort: 'Apply Sort',
};
const sheetOf = (d: MyDef): SheetDef => ({ ...d, applyLabel: APPLY[d.key], reset: d.all ? [d.all] : d.key === 'sort' ? [d.options[0]] : d.key === 'delivery' ? [DEFAULT_DELIVERY] : [] });

/** Date Range (Live Webinars and Conferences): Start and End Date, either may be left open */
const DateRangeSheet: React.FC<{ isOpen: boolean; value: { from: string; to: string }; onClose: () => void; onApply: (r: { from: string; to: string }) => void }> = ({ isOpen, value, onClose, onApply }) => {
  const [range, setRange] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(false);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setRange(value);
      setError(null);
    }
  }
  const apply = () => {
    if (range.from && range.to && range.to < range.from) return setError("End date can't be before the start date.");
    onApply(range);
  };
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} className="font-mc text-mc-ink">
      <McSheetHandle />
      <div className="relative h-14 px-2 flex items-center justify-between shrink-0">
        <button type="button" onClick={onClose} className="w-11 h-11 flex items-center justify-center text-mc-ink-2 cursor-pointer" aria-label="Back">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="absolute inset-x-20 text-center text-lg font-semibold text-mc-ink pointer-events-none">Date Range</h2>
        <button
          type="button"
          onClick={() => {
            setRange({ from: '', to: '' });
            setError(null);
          }}
          className="h-11 px-3 text-[14px] font-semibold text-mc-primary cursor-pointer"
        >
          Reset
        </button>
      </div>
      <div className="px-4 pt-1">
        <McDateRangeFields
          future
          value={range}
          error={error}
          onChange={(r) => {
            setRange(r);
            setError(null);
          }}
        />
      </div>
      <div className="shrink-0 px-4 pt-3 pb-6">
        <button type="button" onClick={apply} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
          {APPLY.dates}
        </button>
      </div>
    </BottomSheet>
  );
};

/** Qualification codes on the profile → the names the filter lists */
const QUAL_NAME: Record<string, string> = { 'CPA Canada': 'CPA in Canada', 'SHRM-CP': 'SHRM - CP' };

/* --------------------------------- Screen --------------------------------- */

type CoursesProps = {
  /** null: not touched yet, so the defaults (with the learner's qualifications) */
  filters: MyFilters | null;
  onFilters: (f: MyFilters) => void;
  /** Codes of the qualifications on the profile ("CPA (US)", "EA") */
  qualifications: string[];
  newAccount: boolean;
  bookmarks: string[];
  onBookmark: (id: string) => void;
  onBrowse: () => void;
  onOpen: (title: string) => void;
  /** A course card: its details screen */
  onOpenCourse: (c: CourseInfo) => void;
  header?: React.ReactNode;
};

/**
 * My Course and the Library: courses by Method of Delivery (the tabs, each with its count). The Filter sheet's rows
 * follow the delivery (see myCourseFilters) and Qualification starts on the learner's own. Cards show the learning
 * method on the picture; on My Course they also say where the learner is with the course.
 */
const McCourses: React.FC<CoursesProps & { mode: CourseMode }> = ({ mode, filters: stored, onFilters, qualifications: codes, newAccount, bookmarks, onBookmark, onBrowse, onOpen, onOpenCourse, header }) => {
  const mine = mode === 'mine';
  const mapped = useMemo(() => [...new Set(codes.map((c) => QUAL_NAME[c] ?? c))], [codes]);
  const qualOptions = useMemo(() => [...mapped, ...QUALS.filter((q) => !mapped.includes(q))], [mapped]);
  const filters = stored ?? defaultMyFilters(mapped, mode);
  const delivery = filters.delivery?.[0] ?? DEFAULT_DELIVERY;
  const defsFor = (d: string, f: MyFilters) => myDefs(d, { qualifications: qualOptions, subjects: SUBJECTS, existing: !newAccount, mode, learning: f.learning });
  const defs = defsFor(delivery, filters);

  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [savedMode, setSavedMode] = useState(false);
  const [query, setQuery] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<MyFilters>(filters);
  const [editing, setEditing] = useState<MyKey | null>(null);

  const savedCourses = useMemo(
    () => bookmarks.map((id) => MY_COURSES.find((c) => c.id === id) ?? (CATALOG.find((c) => c.id === id) && asMine(CATALOG.find((c) => c.id === id)!))).filter((c): c is MyCourse => Boolean(c)),
    [bookmarks],
  );
  const source = !mine ? LIBRARY_COURSES : savedMode ? savedCourses : newAccount ? [] : MY_COURSES;
  const q = query.trim().toLowerCase();
  const results = useMemo(() => sortMine(source.filter((c) => matchesMine(c, filters, defs, q)), filters.sort?.[0]), [source, filters, defs, q]);
  const list = mine && view === 'list';
  // Every tab says how many it has, with the filters that apply there
  const counts = useMemo(
    () =>
      Object.fromEntries(
        DELIVERIES.map((d) => {
          const dd = defsFor(d, filters);
          return [d, source.filter((c) => matchesMine(c, switchDelivery(filters, d, dd), dd, q)).length];
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, filters, q, qualOptions, newAccount, mode],
  );

  // What's applied shows only as the count on Filter (no chips row under the tabs)
  const count = defs.filter((d) => d.key !== 'delivery' && shownValue(d, filters).length).length;

  const pickDelivery = (d: string, f: MyFilters) => switchDelivery(f, d, defsFor(d, f));
  const clearAll = () => onFilters({ delivery: [delivery], sort: filters.sort ?? [defaultSort(mode)] });

  // The sheet being edited: the draft's rows while the Filter sheet is open, otherwise the applied ones
  const editingDefs = sheetOpen ? defsFor(draft.delivery?.[0] ?? DEFAULT_DELIVERY, draft) : defs;
  const editingDef = editing ? editingDefs.find((d) => d.key === editing) : undefined;

  // One row's sheet applied: into the Filter sheet's draft while it's open, otherwise straight to the list
  const apply = (v: string[]) => {
    if (editing) {
      const base = sheetOpen ? draft : filters;
      // A new delivery brings its own rows; the rest just takes the value
      const next: MyFilters = editing === 'delivery' ? pickDelivery(v[0] ?? DEFAULT_DELIVERY, base) : { ...base, [editing]: v };
      // Date Range goes with Live Webinars and Conferences: neither picked, no dates
      if (!hasDateRange(next.delivery?.[0] ?? DEFAULT_DELIVERY, next.learning) || !next.dates?.length) delete next.dates;
      if (sheetOpen) setDraft(next);
      else onFilters(next);
    }
    setEditing(null);
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      {header}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar" style={{ paddingBottom: 'calc(var(--safe-bottom) + 100px)' }}>
        {/* My Course: title, with view and saved together in one pill (as on Insights) */}
        {mine && (
        // pb-1 + the bar's pt-3: the same gap as before, and the stuck bar keeps Library's 12px above search
        <div className="px-4 pt-4 pb-1 bg-white flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-[20px] leading-7 font-bold text-mc-ink tracking-[-0.01em]">
              {savedMode ? 'Saved' : 'My'} <span className="text-mc-primary">Courses</span>
            </h1>
            <p className="mt-1 text-[12px] leading-[18px] text-mc-muted">{savedMode ? 'Courses you bookmarked to take later' : 'Pick up where you left off and track every course'}</p>
          </div>
          <div className="shrink-0 h-11 p-1 rounded-full bg-white border border-mc-line shadow-[0_1px_3px_rgba(16,24,40,0.06)] flex items-center">
            <button
              type="button"
              onClick={() => setView((v) => (v === 'grid' ? 'list' : 'grid'))}
              aria-label={view === 'grid' ? 'Show as list' : 'Show as grid'}
              className="w-9 h-9 rounded-full flex items-center justify-center text-mc-text cursor-pointer active:bg-mc-page"
            >
              {view === 'grid' ? <LayoutList className="w-[19px] h-[19px] stroke-[1.8]" aria-hidden="true" /> : <LayoutGrid className="w-[19px] h-[19px] stroke-[1.8]" aria-hidden="true" />}
            </button>
            <span className="w-px h-5 bg-mc-line" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setSavedMode((m) => !m)}
              aria-pressed={savedMode}
              aria-label={`Saved courses, ${bookmarks.length} saved`}
              className={`relative w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${savedMode ? 'bg-mc-primary text-white' : 'text-mc-text active:bg-mc-page'}`}
            >
              <Bookmark className={`w-[19px] h-[19px] ${savedMode ? 'fill-white' : 'stroke-[1.8]'}`} aria-hidden="true" />
              {bookmarks.length > 0 && !savedMode && (
                <span
                  key={bookmarks.length}
                  className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-mc-primary text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white animate-in zoom-in-75 duration-200"
                >
                  {bookmarks.length}
                </span>
              )}
            </button>
          </div>
        </div>
        )}

        {/* Search and Filter, then the deliveries as tabs; stuck on top */}
        <div className={`sticky top-0 z-10 bg-white rounded-b-[20px] shadow-[0_8px_16px_-12px_rgba(16,24,40,0.22)] pt-3`}>
          <div className="px-4 flex items-center gap-2">
            <label className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-mc-line-strong bg-white flex items-center gap-2.5 focus-within:border-mc-primary">
              <Search className="w-5 h-5 text-mc-muted" aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                placeholder={mine ? 'Search my courses' : 'Search Courses'}
                aria-label={mine ? 'Search my courses' : 'Search Courses'}
                enterKeyHint="search"
                className="flex-1 min-w-0 bg-transparent text-base text-mc-ink placeholder:text-[#98A2B3] outline-hidden select-text"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} className="w-6 h-6 rounded-full flex items-center justify-center text-mc-muted cursor-pointer" aria-label="Clear search">
                  <X className="w-4 h-4" />
                </button>
              )}
            </label>
            <button
              type="button"
              onClick={() => {
                setDraft(filters);
                setSheetOpen(true);
              }}
              className={`relative w-11 h-11 shrink-0 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                count ? 'bg-mc-primary-tint border-[#C4BBFB] text-mc-primary' : 'bg-white border-mc-line-strong text-mc-text active:bg-mc-page'
              }`}
              aria-label={count ? `Filter, ${count} applied` : 'Filter'}
            >
              <SlidersHorizontal className="w-5 h-5" />
              {count > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-mc-primary text-white text-[10.5px] font-bold flex items-center justify-center ring-2 ring-white">{count}</span>}
            </button>
          </div>
          <McTabBar
            label="Method of Delivery"
            className="mt-1"
            value={delivery}
            onChange={(d) => onFilters(pickDelivery(d, filters))}
            items={DELIVERIES.map((d) => ({
              id: d,
              label: d,
              icon: DELIVERY_ICON[d],
              badge: counts[d] ?? 0,
              badgeLabel: `${counts[d] ?? 0} ${counts[d] === 1 ? 'course' : 'courses'}`,
            }))}
          />
        </div>

        <div className="px-4 pt-3">
          {results.length ? (
            <ul key={view + delivery} className={`${list ? 'space-y-3' : 'grid grid-cols-2 gap-3'} animate-in fade-in duration-200`}>
              {results.map((c) => {
                const footer = mine && c.status ? <StatusFooter c={c} /> : undefined;
                const tag = <MethodTag learning={c.learning} />;
                return (
                  <li key={c.id}>
                    {list ? (
                      <CourseRow c={c} saved={bookmarks.includes(c.id)} onSave={() => onBookmark(c.id)} onOpen={() => onOpenCourse(infoOf(c))} footer={footer} tag={tag} />
                    ) : (
                      <CourseCard c={c} saved={bookmarks.includes(c.id)} onSave={() => onBookmark(c.id)} onOpen={() => onOpenCourse(infoOf(c))} footer={footer} tag={tag} />
                    )}
                  </li>
                );
              })}
            </ul>
          ) : mine && savedMode && !source.length ? (
            <div className="pt-6">
              <McEmptyState
                icon={Bookmark}
                title="Your shortlist starts here"
                text="Spot a course you love? Tap its bookmark and it'll be waiting here whenever you're ready."
                points={['Save courses to take later', 'Build your own shortlist', 'Remove them anytime']}
                action={{ label: 'Browse Library', icon: Search, onClick: onBrowse }}
              />
            </div>
          ) : mine && !source.length ? (
            // A new learner: nothing enrolled yet, so the way in is the Library. Kept short so it fits without scrolling
            <div className="pt-2">
              <McEmptyState
                icon={PlayCircle}
                title="Your learning journey starts here"
                text="Pick your first course and we'll keep track of your progress and credits as you go."
                action={{ label: 'Browse Library', icon: Search, onClick: onBrowse }}
              />
            </div>
          ) : (
            <McEmptyState
              compact
              icon={SearchX}
              title="No courses match"
              text="Try removing a filter or searching with different words."
              action={{
                label: 'Clear All Filters',
                onClick: () => {
                  clearAll();
                  setQuery('');
                },
              }}
            />
          )}
          {mine && results.length > 0 && (
            <button type="button" onClick={onBrowse} className="mt-4 w-full h-11 rounded-xl border border-mc-primary text-sm font-semibold text-mc-primary flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-tint">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              Find more in the Library
            </button>
          )}
        </div>
      </div>

      {/* All filters in one sheet, applied together; its rows follow the delivery picked in it */}
      <BottomSheet isOpen={sheetOpen && !editing} onClose={() => setSheetOpen(false)} maxHeight="max-h-[88%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <div className="relative h-14 px-2 flex items-center justify-between shrink-0">
          <button type="button" onClick={() => setSheetOpen(false)} className="w-11 h-11 flex items-center justify-center text-mc-ink-2 cursor-pointer" aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="absolute inset-x-20 text-center text-lg font-semibold text-mc-ink pointer-events-none">Filter</h2>
          <button type="button" onClick={() => setDraft(defaultMyFilters(mapped, mode, draft.delivery?.[0]))} className="h-11 px-3 text-[14px] font-semibold text-mc-primary cursor-pointer">
            Reset
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-2 space-y-3">
          {defsFor(draft.delivery?.[0] ?? DEFAULT_DELIVERY, draft).map((d) => {
            const shown = d.key === 'delivery' ? (draft.delivery ?? []) : shownValue(d, draft);
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => setEditing(d.key)}
                className={`w-full min-h-[64px] py-3 px-4 rounded-2xl border bg-white flex items-center gap-3 text-left cursor-pointer active:bg-mc-page transition-colors animate-in fade-in duration-200 ${shown.length ? 'border-[#C4BBFB]' : 'border-[#E4E7EC]'}`}
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-[14px] font-semibold text-mc-ink-2">{d.label}</span>
                  {shown.length > 0 && <span className="mt-0.5 block text-sm leading-5 font-medium text-mc-primary">{shown.join(', ')}</span>}
                </span>
                {shown.length > 1 && <span className="h-6 min-w-6 px-1.5 rounded-full bg-mc-primary-tint text-xs font-bold text-mc-primary flex items-center justify-center">{shown.length}</span>}
                <ChevronRight className="w-5 h-5 text-mc-ink-2" aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <div className="shrink-0 px-4 pt-3 pb-6">
          <button
            type="button"
            onClick={() => {
              onFilters(draft);
              setSheetOpen(false);
            }}
            className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
          >
            Apply Filter
          </button>
        </div>
      </BottomSheet>

      <FilterSheet
        def={editingDef && editing !== 'dates' ? sheetOf(editingDef) : null}
        value={editing ? ((sheetOpen ? draft : filters)[editing] ?? []) : []}
        onClose={() => setEditing(null)}
        onApply={(v) => apply(v)}
      />
      <DateRangeSheet isOpen={editing === 'dates'} value={rangeOf(sheetOpen ? draft : filters)} onClose={() => setEditing(null)} onApply={(r) => apply(r.from || r.to ? [r.from, r.to] : [])} />
    </div>
  );
};

/** My Course: the learner's own courses, each card saying where they are with it */
export const McMyCourses: React.FC<CoursesProps> = (p) => <McCourses mode="mine" {...p} />;

/** Library: the whole catalogue, same tabs and filters (minus the ones about the learner's own courses) */
export const McLibraryCourses: React.FC<Omit<CoursesProps, 'newAccount' | 'onBrowse'>> = (p) => <McCourses mode="library" newAccount={false} onBrowse={() => undefined} {...p} />;
