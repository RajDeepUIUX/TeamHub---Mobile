import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronRight,
  GraduationCap,
  LayoutGrid,
  LayoutList,
  Headphones,
  PlayCircle,
  Radio,
  Search,
  SearchX,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McSheetHandle } from '../certificates/McFormControls';
import { McEmptyState } from '../common/McEmptyState';
import { McTabBar } from '../common/McTabBar';
import { CONTINUE_LEARNING, FREE_COURSES, McCourse, NEWLY_ADDED, PERSONALIZED_COURSES, TRENDING_NOW, UPCOMING_WEBINARS } from '../data/mycpeHomeData';

/* --------------------------------- Filters --------------------------------- */

type Key = 'format' | 'credits' | 'qualification' | 'subject' | 'rating' | 'status';

/** Where a learner is with a course (My Course only) */
export const COURSE_STATUSES = ['Not Started', 'In Progress', 'Assessment', 'Evaluation', 'Completed'] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];

const FILTERS: { key: Key; label: string; options: string[]; multi: boolean; search?: boolean }[] = [
  { key: 'format', label: 'Formats', multi: false, options: ['Live Webinar', 'On Demand', 'E-Books', 'Podcasts', 'Conferences', 'Nano Courses', 'Compliance Packages', 'Practical Training Programs'] },
  { key: 'credits', label: 'Credits', multi: true, options: ['Nano Credit', '1 - 2 Credits', '3 - 4 Credits', '5 - 6 Credits', '7 - 8 Credits'] },
  {
    key: 'qualification',
    label: 'Qualification',
    multi: true,
    search: true,
    options: ['CPA (US)', 'EA', 'AFSP', 'CPA in Canada', 'CFP (US)', 'CIA', 'CFE', 'SHRM - CP', 'CRTP', 'PHR', 'CMA', 'SHRM - SCP', 'CFP (Canada)', 'CDFA'],
  },
  {
    key: 'subject',
    label: 'Subject Area',
    multi: true,
    search: true,
    options: ['Taxes', 'Ethics', 'Tax Planning', 'Tax Updates', 'Business Tax', 'Individual Tax', 'Excel', 'Accounting & Auditing', 'Human Resource'],
  },
  { key: 'rating', label: 'Rating', multi: false, options: ['All Rating', '5.0 Rating', '4.5+ Rating', '4.0+ Rating', '3.5+ Rating', '3.0+ Rating'] },
];

export type LibraryFilters = Record<Key, string[]>;
export const EMPTY_FILTERS: LibraryFilters = { format: [], credits: [], qualification: [], subject: [], rating: [], status: [] };
/** My Course's extra filter, first in its Filter sheet */
const STATUS_DEF = { key: 'status' as const, label: 'Status', multi: true, options: [...COURSE_STATUSES] };

/* ---------------------------- Catalog (demo data) ---------------------------- */

interface LibraryCourse extends McCourse {
  creditsNum: number;
  ratingNum: number;
  subjects: string[];
  qualifications: string[];
  /** My Course: where the learner is with it */
  status?: CourseStatus;
}

const FORMAT_OF: Record<string, string> = { 'On-Demand': 'On Demand', 'Upcoming Webinar': 'Live Webinar', 'E-Books': 'E-Books', Podcasts: 'Podcasts' };
const SUBJECTS = FILTERS[3].options;
const QUALS = FILTERS[2].options;

/** Library-only On Demand courses (demo), so the default list has a full page */
const LIBRARY_ON_DEMAND: McCourse[] = [
  { id: 'lib-lacerte-1040', type: 'On-Demand', title: 'Lacerte 1040: Mastering Individual Tax Returns', image: '/mycpe/courses/lacerte-1040.jpg', credits: '4', rating: '4.7' },
  { id: 'lib-skill-gaps', type: 'On-Demand', title: 'Bridging Skill Gaps with Career Planning', image: '/mycpe/courses/bridging-skill-gaps.jpg', credits: '2', rating: '4.5' },
  { id: 'lib-qdro-tax', type: 'On-Demand', title: 'QDROs in Divorce: Tax Consequences for Clients', image: '/mycpe/courses/qdros.jpg', credits: '3', rating: '4.6' },
  { id: 'lib-retirement', type: 'On-Demand', title: 'Retirement Planning for Business Owners', image: '/mycpe/courses/business-retirement.jpg', credits: '6', rating: '4.9' },
  { id: 'lib-well-being', type: 'On-Demand', title: 'Balancing Skill Disruption & Well-Being in Finance Teams', image: '/mycpe/courses/balancing-skill.jpg', credits: '0.5', rating: '4.4' },
];

const CATALOG: LibraryCourse[] = (() => {
  const seen = new Set<string>();
  return [...UPCOMING_WEBINARS, ...TRENDING_NOW, ...NEWLY_ADDED, ...FREE_COURSES, ...PERSONALIZED_COURSES, ...CONTINUE_LEARNING, ...LIBRARY_ON_DEMAND]
    .filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)))
    .map((c, i) => ({
      ...c,
      creditsNum: parseFloat(c.credits ?? '') || [0.2, 1, 2, 3, 4, 6, 8][i % 7],
      ratingNum: parseFloat(c.rating ?? '') || [4.8, 4.6, 4.2, 3.9, 5.0][i % 5],
      subjects: [SUBJECTS[i % SUBJECTS.length], SUBJECTS[(i * 3 + 2) % SUBJECTS.length]],
      qualifications: c.approvedFor?.length ? c.approvedFor.map((q) => (q.startsWith('CPA') ? 'CPA (US)' : q)) : [QUALS[i % 4], QUALS[(i + 5) % QUALS.length]],
    }));
})();

/** A course anywhere in the catalogue, by id */
export const findCourse = (id: string) => CATALOG.find((c) => c.id === id);

/** Demo: a returning learner's courses, every format, each at some stage (a new account has none) */
const STATUS_PATTERN: CourseStatus[] = ['In Progress', 'Not Started', 'Completed', 'In Progress', 'Assessment', 'Not Started', 'Evaluation', 'In Progress', 'Not Started', 'Completed', 'Assessment', 'Evaluation'];
const MY_COURSES: LibraryCourse[] = CATALOG.map((c, i) => {
  const status = STATUS_PATTERN[i % STATUS_PATTERN.length];
  return { ...c, status, progress: status === 'In Progress' ? (c.progress ?? 10 + ((i * 23) % 80)) : undefined };
});

const creditMatch = (n: number, opt: string) => {
  if (opt === 'Nano Credit') return n < 1;
  const [lo, hi] = opt.match(/\d+/g)!.map(Number);
  return n >= lo && n <= hi;
};
const ratingMin = (opt?: string) => (!opt || opt === 'All Rating' ? 0 : parseFloat(opt));

const matches = (c: LibraryCourse, f: LibraryFilters, q: string) =>
  (!q || c.title.toLowerCase().includes(q)) &&
  (!f.format.length || f.format.includes(FORMAT_OF[c.type] ?? '')) &&
  (!f.credits.length || f.credits.some((o) => creditMatch(c.creditsNum, o))) &&
  (!f.qualification.length || f.qualification.some((x) => c.qualifications.includes(x))) &&
  (!f.subject.length || f.subject.some((x) => c.subjects.includes(x))) &&
  c.ratingNum >= ratingMin(f.rating[0]) &&
  (!f.status.length || (c.status !== undefined && f.status.includes(c.status)));

/** The format Library always has: On Demand unless another is picked */
const DEFAULT_FORMAT = 'On Demand';
/** A format is always chosen; clearing it goes back to On Demand */
const normalize = (f: LibraryFilters): LibraryFilters => (f.format.length ? f : { ...f, format: [DEFAULT_FORMAT] });

const FORMAT_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  'Live Webinar': Radio,
  'On Demand': PlayCircle,
  'E-Books': BookOpen,
  Podcasts: Headphones,
  Conferences: Users,
  'Nano Courses': Zap,
  'Compliance Packages': ShieldCheck,
  'Practical Training Programs': GraduationCap,
};

/** The formats as a tab bar (same look as Insights' categories); the chosen one carries the course count */
const FormatTabs: React.FC<{ value?: string; count: number; onPick: (format: string) => void }> = ({ value, count, onPick }) => (
  <McTabBar
    label="Formats"
    className="mt-1"
    value={value ?? ''}
    onChange={onPick}
    items={FILTERS[0].options.map((o) => ({
      id: o,
      label: o,
      icon: FORMAT_ICON[o],
      badge: o === value ? count : undefined,
      badgeLabel: `${count} ${count === 1 ? 'course' : 'courses'}`,
    }))}
  />
);

/** Filters applied on top of the format: the format is always chosen and shows on its chips, so it isn't counted */
const appliedCount = (f: LibraryFilters) =>
  Object.entries(f).filter(([k, v]) => k !== 'format' && v.length && !(k === 'rating' && v[0] === 'All Rating')).length;

/** Each option sheet's button says what it applies (it goes back to the Filter sheet, not to results) */
const APPLY_LABEL: Record<Key | 'sort', string> = { status: 'Apply Status', sort: 'Apply Sort', format: 'Apply Format', credits: 'Apply Credits', qualification: 'Apply Qualification', subject: 'Apply Subject Area', rating: 'Apply Rating' };

/* ---------------------------------- Sheet ---------------------------------- */

/** One sheet for any row in Filter: a filter, or the sort */
type SheetDef = { key: Key | 'sort'; label: string; options: readonly string[]; multi: boolean; search?: boolean };
/** What Reset goes back to */
const resetOf = (key: SheetDef['key']) => (key === 'rating' ? ['All Rating'] : key === 'sort' ? ['Relevant'] : []);

const FilterSheet: React.FC<{ def: SheetDef | null; value: string[]; onClose: () => void; onApply: (v: string[]) => void }> = ({ def, value, onClose, onApply }) => {
  const [picked, setPicked] = useState<string[]>(value);
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (!def) return;
    setPicked(value.length ? value : resetOf(def.key));
    setQuery('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def?.key]);
  const q = query.trim().toLowerCase();
  const list = def ? def.options.filter((o) => o.toLowerCase().includes(q)) : [];
  const toggle = (o: string) => setPicked((p) => (def?.multi ? (p.includes(o) ? p.filter((x) => x !== o) : [...p, o]) : [o]));
  return (
    <BottomSheet isOpen={def !== null} onClose={onClose} maxHeight="max-h-[86%]" className="font-mc text-mc-ink">
      <McSheetHandle />
      {def && (
        <>
          <div className="relative h-14 px-2 flex items-center justify-between shrink-0">
            <button type="button" onClick={onClose} className="w-11 h-11 flex items-center justify-center text-mc-ink-2 cursor-pointer" aria-label="Back">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="absolute inset-x-20 text-center text-lg font-semibold text-mc-ink pointer-events-none">{def.label}</h2>
            <button type="button" onClick={() => setPicked(resetOf(def.key))} className="h-11 px-3 text-[15px] font-semibold text-mc-primary cursor-pointer">
              Reset
            </button>
          </div>
          {def.search && (
            <div className="px-4 pb-2 shrink-0">
              <label className="h-11 px-3 rounded-xl border border-mc-line-strong flex items-center gap-2 focus-within:border-mc-primary">
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label={`Search ${def.label}`} className="flex-1 min-w-0 bg-transparent text-sm text-mc-ink placeholder:text-[#98A2B3] outline-hidden select-text" />
                <Search className="w-[18px] h-[18px] text-mc-muted" aria-hidden="true" />
              </label>
            </div>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-1 space-y-2" role={def.multi ? 'group' : 'radiogroup'} aria-label={def.label}>
            {list.map((o) => {
              const on = picked.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  role={def.multi ? 'checkbox' : 'radio'}
                  aria-checked={on}
                  onClick={() => toggle(o)}
                  className={`w-full min-h-12 px-3.5 py-2.5 rounded-xl border flex items-center gap-3 text-left cursor-pointer transition-colors ${on ? 'bg-mc-primary-tint border-[#C4BBFB]' : 'bg-white border-mc-line active:bg-mc-page'}`}
                >
                  {def.multi ? (
                    <span className={`w-5 h-5 shrink-0 rounded-md border-2 flex items-center justify-center ${on ? 'bg-mc-primary border-mc-primary' : 'border-mc-line-strong'}`} aria-hidden="true">
                      {on && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </span>
                  ) : (
                    <span className={`w-5 h-5 shrink-0 rounded-full border-2 ${on ? 'border-mc-primary bg-mc-primary shadow-[inset_0_0_0_3px_#fff]' : 'border-mc-line-strong'}`} aria-hidden="true" />
                  )}
                  <span className={`flex-1 text-[15px] ${on ? 'font-semibold text-mc-ink' : 'font-medium text-mc-ink-2'}`}>{o}</span>
                  {def.key === 'rating' && o !== 'All Rating' && <Star className="w-4 h-4 fill-[#FDB022] text-[#FDB022]" aria-hidden="true" />}
                </button>
              );
            })}
            {!list.length && <p className="py-8 text-center text-sm text-mc-muted">No results found</p>}
          </div>
          <div className="shrink-0 px-4 pt-3 pb-6">
            <button type="button" onClick={() => onApply(picked.filter((x) => x !== 'All Rating' || def.key !== 'rating').length ? picked : [])} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
              {APPLY_LABEL[def.key]}
            </button>
          </div>
        </>
      )}
    </BottomSheet>
  );
};

/* --------------------------------- Screens --------------------------------- */

/** Course grid card (Library and My Course): picture with the bookmark on it, title, credits and rating. No format line: the tabs above already say it */
export const CourseCard: React.FC<{
  c: McCourse & { creditsNum?: number; ratingNum?: number };
  onOpen: () => void;
  /** Bookmark on the picture (left out when not given) */
  saved?: boolean;
  onSave?: () => void;
  /** Replaces the credits and rating line (e.g. progress on My Course) */
  footer?: React.ReactNode;
}> = ({ c, saved = false, onSave, onOpen, footer }) => {
  const creditsNum = c.creditsNum ?? parseFloat(c.credits ?? '');
  const ratingNum = c.ratingNum ?? parseFloat(c.rating ?? '');
  return (
    <article className="h-full rounded-2xl bg-white border border-[#E4E7EC] overflow-hidden flex flex-col">
      <div className="relative">
        <button type="button" onClick={onOpen} className="block w-full cursor-pointer" aria-label={c.title}>
          <img src={c.image} alt="" className="w-full aspect-[16/10] object-cover" draggable={false} />
        </button>
        {onSave && (
          <button
            type="button"
            onClick={onSave}
            aria-pressed={saved}
            aria-label={saved ? `Remove bookmark: ${c.title}` : `Bookmark: ${c.title}`}
            className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-white/95 shadow-[0_2px_6px_rgba(16,24,40,0.2)] flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-mc-primary text-mc-primary' : 'text-mc-primary'}`} />
          </button>
        )}
      </div>
      <div className="flex-1 px-2.5 pt-2 pb-3 flex flex-col">
        <button type="button" onClick={onOpen} className="text-left text-[13px] leading-[18px] font-semibold text-mc-ink line-clamp-2 cursor-pointer">
          {c.title}
        </button>
        <div className="mt-auto pt-2">
          {footer ?? (
            <div className="flex items-center justify-between text-xs text-mc-text">
              <span>{!creditsNum ? '' : creditsNum < 1 ? 'Nano Credit' : `${creditsNum} ${creditsNum === 1 ? 'Credit' : 'Credits'}`}</span>
              {ratingNum > 0 && (
                <span className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-[#FDB022] text-[#FDB022]" aria-hidden="true" />
                  {Number.isInteger(ratingNum) ? ratingNum : ratingNum.toFixed(1)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

/** The same course as a row (My Course list view): picture on the left, title, then the same footer as the card */
const CourseRow: React.FC<{ c: LibraryCourse; onOpen: () => void; saved: boolean; onSave: () => void; footer?: React.ReactNode }> = ({ c, onOpen, saved, onSave, footer }) => (
  <article className="relative rounded-2xl bg-white border border-[#E4E7EC] p-2.5 flex gap-3">
    <button type="button" onClick={onOpen} className="shrink-0 cursor-pointer" aria-label={c.title}>
      <img src={c.image} alt="" className="w-[112px] h-[76px] rounded-xl object-cover" draggable={false} />
    </button>
    <div className="flex-1 min-w-0 flex flex-col">
      <button type="button" onClick={onOpen} className="pr-8 text-left text-[13px] leading-[18px] font-semibold text-mc-ink line-clamp-2 cursor-pointer">
        {c.title}
      </button>
      <div className="mt-auto pt-1.5">
        {footer ?? (
          <div className="flex items-center justify-between text-xs text-mc-text">
            <span>{c.creditsNum < 1 ? 'Nano Credit' : `${c.creditsNum} ${c.creditsNum === 1 ? 'Credit' : 'Credits'}`}</span>
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-[#FDB022] text-[#FDB022]" aria-hidden="true" />
              {Number.isInteger(c.ratingNum) ? c.ratingNum : c.ratingNum.toFixed(1)}
            </span>
          </div>
        )}
      </div>
    </div>
    <button
      type="button"
      onClick={onSave}
      aria-pressed={saved}
      aria-label={saved ? `Remove bookmark: ${c.title}` : `Bookmark: ${c.title}`}
      className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full flex items-center justify-center text-mc-primary cursor-pointer active:bg-mc-primary-tint"
    >
      <Bookmark className={`w-4 h-4 ${saved ? 'fill-mc-primary' : ''}`} />
    </button>
  </article>
);

const STATUS_TONE: Record<CourseStatus, string> = {
  'Not Started': 'bg-[#F2F4F7] text-[#475467]',
  'In Progress': 'bg-mc-primary-tint text-mc-indigo',
  Assessment: 'bg-[#FFFAEB] text-[#B54708]',
  Evaluation: 'bg-[#EFF8FF] text-[#175CD3]',
  Completed: 'bg-[#ECFDF3] text-[#067647]',
};

/** My Course card footer: how far along (in progress), or the stage as a tag, with the credits */
const StatusFooter: React.FC<{ c: LibraryCourse }> = ({ c }) => {
  const credits = c.creditsNum < 1 ? 'Nano Credit' : `${c.creditsNum} ${c.creditsNum === 1 ? 'Credit' : 'Credits'}`;
  if (c.status === 'In Progress')
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full bg-[#EAECF0] overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.progress ?? 0} aria-label="Progress">
          <div className="h-full rounded-full bg-mc-primary" style={{ width: `${c.progress ?? 0}%` }} />
        </div>
        <span className="text-xs font-semibold text-mc-ink-2 tabular-nums">{c.progress ?? 0}%</span>
      </div>
    );
  return (
    <div className="flex items-center justify-between gap-1.5">
      {c.status && <span className={`h-[22px] px-2 rounded-full flex items-center text-[11px] font-semibold whitespace-nowrap ${STATUS_TONE[c.status]}`}>{c.status}</span>}
      <span className="text-[11px] text-mc-muted whitespace-nowrap">{credits}</span>
    </div>
  );
};

const SORTS = ['Newly Added', 'Trending', 'Relevant', 'Credit Low - High', 'Credit High - Low'] as const;
type Sort = (typeof SORTS)[number];
const SORT_DEF: SheetDef = { key: 'sort', label: 'Sort by', options: SORTS, multi: false };
const sortBy = (list: LibraryCourse[], s: Sort) => {
  const l = [...list];
  if (s === 'Newly Added') return l.reverse();
  if (s === 'Trending') return l.sort((a, b) => b.ratingNum - a.ratingNum);
  if (s === 'Credit Low - High') return l.sort((a, b) => a.creditsNum - b.creditsNum);
  if (s === 'Credit High - Low') return l.sort((a, b) => b.creditsNum - a.creditsNum);
  return l;
};

/** Each filter, then Sort by last (Filter sheet only): name, what's chosen, tap to change */
const FilterRows: React.FC<{ filters: LibraryFilters; onPick: (k: Key | 'sort') => void; sort?: Sort; withStatus?: boolean }> = ({ filters, onPick, sort, withStatus }) => (
  <div className="space-y-3">
    {[...(withStatus ? [STATUS_DEF] : []), ...FILTERS, ...(sort ? [SORT_DEF] : [])].map((d) => {
      const v = d.key === 'sort' ? (sort && sort !== 'Relevant' ? [sort] : []) : filters[d.key].filter((x) => x !== 'All Rating');
      return (
        <button
          key={d.key}
          type="button"
          onClick={() => onPick(d.key)}
          className={`w-full min-h-[64px] py-3 px-4 rounded-2xl border bg-white flex items-center gap-3 text-left cursor-pointer active:bg-mc-page transition-colors ${v.length ? 'border-[#C4BBFB]' : 'border-[#E4E7EC]'}`}
        >
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-mc-ink-2">{d.label}</span>
            {v.length > 0 && <span className="mt-0.5 block text-sm leading-5 font-medium text-mc-primary">{v.join(', ')}</span>}
          </span>
          {v.length > 1 && <span className="h-6 min-w-6 px-1.5 rounded-full bg-mc-primary-tint text-xs font-bold text-mc-primary flex items-center justify-center">{v.length}</span>}
          <ChevronRight className="w-5 h-5 text-mc-ink-2" aria-hidden="true" />
        </button>
      );
    })}
  </div>
);

/** Opens on On Demand until something else is picked */
export const DEFAULT_LIBRARY_FILTERS: LibraryFilters = { ...EMPTY_FILTERS, format: ['On Demand'] };

/** Library: the course catalogue, opened straight on the courses. Search, the format chips and the Filter sheet narrow it; what's applied stays shown as chips */
export const McLibrary: React.FC<{
  filters: LibraryFilters;
  onFilters: (f: LibraryFilters) => void;
  bookmarks: string[];
  onBookmark: (id: string) => void;
  onOpen: (title: string) => void;
  /** The app header (logo, Add Compliance, notifications, profile), as on Home and Insights */
  header?: React.ReactNode;
  /** 'mine': My Course. The learner's own courses, a Status filter, and each card says where they are with it */
  mode?: 'library' | 'mine';
  /** My Course on a new account: nothing enrolled yet */
  newAccount?: boolean;
  /** My Course: off to the Library */
  onBrowse?: () => void;
}> = ({ filters, onFilters: setFilters, bookmarks, onBookmark, onOpen, header, mode = 'library', newAccount, onBrowse }) => {
  const mine = mode === 'mine';
  // My Course: grid or list, and its saved courses (the bookmark in the title row)
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [savedMode, setSavedMode] = useState(false);
  const savedCourses = useMemo(
    () => bookmarks.map((id) => MY_COURSES.find((c) => c.id === id) ?? CATALOG.find((c) => c.id === id)).filter((c): c is LibraryCourse => Boolean(c)),
    [bookmarks],
  );
  const source = mine ? (savedMode ? savedCourses : newAccount ? [] : MY_COURSES) : CATALOG;
  const list = mine && view === 'list';
  // The courses always have a format (On Demand unless picked)
  const onFilters = (f: LibraryFilters) => setFilters(normalize(f));
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Key | 'sort' | null>(null);
  // Results: the Filter sheet works on a draft, applied all at once
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<LibraryFilters>(filters);
  const [sort, setSort] = useState<Sort>('Relevant');
  const [draftSort, setDraftSort] = useState<Sort>(sort);
  const q = query.trim().toLowerCase();
  const results = useMemo(() => sortBy(source.filter((c) => matches(c, filters, q)), sort), [source, filters, q, sort]);
  // A sort other than the default counts on the Filter button too
  const count = appliedCount(filters) + (sort === 'Relevant' ? 0 : 1);
  const def: SheetDef | null = editing === 'sort' ? SORT_DEF : editing === 'status' ? STATUS_DEF : (FILTERS.find((x) => x.key === editing) ?? null);
  // Everything applied besides the format, each removable on its own
  const applied = (Object.keys(filters) as Key[])
    .filter((k) => k !== 'format')
    .flatMap((k) => filters[k].filter((v) => v !== 'All Rating').map((v) => ({ k, v })));

  const searchBox = (
    <label className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-mc-line-strong bg-white flex items-center gap-2.5 focus-within:border-mc-primary">
      <Search className="w-5 h-5 text-mc-muted" aria-hidden="true" />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.currentTarget.blur();
        }}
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
  );

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      {header}
      <>
        {/* One scroller: My Course's title scrolls away; search, Filter and the tabs stay stuck on top */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar" style={{ paddingBottom: 'calc(var(--safe-bottom) + 100px)' }}>
            {/* My Course: title and subtitle, with view and saved together in one pill (as on Insights) */}
            {mine && (
              <div className="px-4 pt-4 pb-3 bg-white flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <h1 className="text-[22px] leading-7 font-bold text-mc-ink tracking-[-0.01em]">
                    {savedMode ? 'Saved' : 'My'} <span className="text-mc-primary">Courses</span>
                  </h1>
                  <p className="mt-1 text-[13px] leading-[18px] text-mc-muted">
                    {savedMode ? 'Courses you bookmarked to take later' : 'Pick up where you left off and track every course'}
                  </p>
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
          <div className={`sticky top-0 z-10 bg-white rounded-b-[20px] shadow-[0_8px_16px_-12px_rgba(16,24,40,0.22)] ${mine ? 'pt-1' : 'pt-3'}`}>
            {/* Search, with the filter button on its right */}
            <div className="px-4 flex items-center gap-2">
              {searchBox}
              <button
                type="button"
                onClick={() => {
                  setDraft(filters);
                  setDraftSort(sort);
                  setSheetOpen(true);
                }}
                className={`relative w-11 h-11 shrink-0 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                  count ? 'bg-mc-primary-tint border-[#C4BBFB] text-mc-primary' : 'bg-white border-mc-line-strong text-mc-text active:bg-mc-page'
                }`}
                aria-label={count ? `Filter, ${count} applied` : 'Filter'}
              >
                <SlidersHorizontal className="w-5 h-5" />
                {count > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-mc-primary text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white">{count}</span>
                )}
              </button>
            </div>
            {/* Formats as tabs, as in Insights */}
            <FormatTabs value={filters.format[0]} count={results.length} onPick={(o) => onFilters({ ...filters, format: [o] })} />
            {/* The rest of what's applied: why the list is narrowed, one tap to drop each */}
            {applied.length > 0 && (
              <div className="pt-2.5 pb-3 px-4 flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-mc-line">
                {applied.map(({ k, v }) => (
                  <button
                    key={k + v}
                    type="button"
                    onClick={() => onFilters({ ...filters, [k]: filters[k].filter((x) => x !== v) })}
                    className="shrink-0 h-8 pl-3 pr-2 rounded-full bg-mc-primary-tint border border-[#C4BBFB] flex items-center gap-1 text-[13px] font-medium text-mc-indigo whitespace-nowrap cursor-pointer active:bg-mc-primary-soft"
                    aria-label={`Remove ${v}`}
                  >
                    {v}
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ))}
                <button type="button" onClick={() => onFilters({ ...EMPTY_FILTERS, format: filters.format })} className="shrink-0 h-8 px-2 text-[13px] font-semibold text-mc-primary whitespace-nowrap cursor-pointer">
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* The count sits on the format tab; sorting is in the Filter sheet */}
          <div className="px-4 pt-3">
            {results.length ? (
              <ul key={view} className={`${list ? 'space-y-3' : 'grid grid-cols-2 gap-3'} animate-in fade-in duration-200`}>
                {results.map((c) => {
                  const footer = mine && c.status ? <StatusFooter c={c} /> : undefined;
                  return (
                    <li key={c.id}>
                      {list ? (
                        <CourseRow c={c} saved={bookmarks.includes(c.id)} onSave={() => onBookmark(c.id)} onOpen={() => onOpen('Course Details')} footer={footer} />
                      ) : (
                        <CourseCard c={c} saved={bookmarks.includes(c.id)} onSave={() => onBookmark(c.id)} onOpen={() => onOpen('Course Details')} footer={footer} />
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : mine && savedMode && !source.length ? (
              <div className="pt-6">
                <McEmptyState
                  icon={Bookmark}
                  title="Nothing saved yet"
                  text="Tap the bookmark on any course to keep it here for later."
                  points={['Save courses to take later', 'Build your own shortlist', 'Remove them anytime']}
                  action={{ label: 'Browse Library', icon: Search, onClick: () => onBrowse?.() }}
                />
              </div>
            ) : mine && !source.length ? (
              // A new learner: nothing enrolled yet, so the way in is the Library
              <div className="pt-6">
                <McEmptyState
                  icon={PlayCircle}
                  title="No courses yet"
                  text="Courses you start or register for show up here, with where you are in each one."
                  points={['Webinars, on-demand courses, e-books and podcasts', 'Filter by your qualification and the credits you need', 'Your progress is saved as you go']}
                  action={{ label: 'Browse Library', icon: Search, onClick: () => onBrowse?.() }}
                />
              </div>
            ) : (
              <McEmptyState
                compact
                icon={SearchX}
                title="No courses match"
                text="Try removing a filter or searching with different words."
                action={{ label: 'Clear All Filters', onClick: () => { onFilters(DEFAULT_LIBRARY_FILTERS); setQuery(''); } }}
              />
            )}
            {mine && results.length > 0 && onBrowse && (
              <button type="button" onClick={onBrowse} className="mt-4 w-full h-11 rounded-xl border border-mc-primary text-sm font-semibold text-mc-primary flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-tint">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Find more in the Library
              </button>
            )}
          </div>
        </div>
      </>

      {/* All filters in one sheet, applied together */}
      <BottomSheet isOpen={sheetOpen && !editing} onClose={() => setSheetOpen(false)} maxHeight="max-h-[88%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <div className="relative h-14 px-2 flex items-center justify-between shrink-0">
          <button type="button" onClick={() => setSheetOpen(false)} className="w-11 h-11 flex items-center justify-center text-mc-ink-2 cursor-pointer" aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="absolute inset-x-20 text-center text-lg font-semibold text-mc-ink pointer-events-none">Filter</h2>
          <button
            type="button"
            onClick={() => {
              setDraft(DEFAULT_LIBRARY_FILTERS);
              setDraftSort('Relevant');
            }}
            className="h-11 px-3 text-[15px] font-semibold text-mc-primary cursor-pointer"
          >
            Reset
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-2">
          <FilterRows filters={draft} sort={draftSort} withStatus={mine} onPick={setEditing} />
        </div>
        <div className="shrink-0 px-4 pt-3 pb-6">
          <button
            type="button"
            onClick={() => {
              onFilters(draft);
              setSort(draftSort);
              setSheetOpen(false);
            }}
            className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
          >
            Apply Filter
          </button>
        </div>
      </BottomSheet>

      <FilterSheet
        def={def}
        value={editing === 'sort' ? [draftSort] : editing ? (sheetOpen ? draft : filters)[editing] : []}
        onClose={() => setEditing(null)}
        onApply={(v) => {
          if (editing === 'sort') setDraftSort((v[0] as Sort) ?? 'Relevant');
          else if (editing) {
            // In the Filter sheet: a draft, applied together
            if (sheetOpen) setDraft((d) => normalize({ ...d, [editing]: v }));
            else onFilters({ ...filters, [editing]: v });
          }
          setEditing(null);
        }}
      />
    </div>
  );
};
