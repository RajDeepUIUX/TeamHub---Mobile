import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bookmark, Check, ChevronDown, ChevronRight, Search, SearchX, SlidersHorizontal, Star, X } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McSheetHandle } from '../certificates/McFormControls';
import { McEmptyState } from '../common/McEmptyState';
import { CONTINUE_LEARNING, FREE_COURSES, McCourse, NEWLY_ADDED, PERSONALIZED_COURSES, TRENDING_NOW, UPCOMING_WEBINARS } from '../data/mycpeHomeData';

/* --------------------------------- Filters --------------------------------- */

type Key = 'format' | 'credits' | 'qualification' | 'subject' | 'rating';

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
export const EMPTY_FILTERS: LibraryFilters = { format: [], credits: [], qualification: [], subject: [], rating: [] };

/* ---------------------------- Catalog (demo data) ---------------------------- */

interface LibraryCourse extends McCourse {
  creditsNum: number;
  ratingNum: number;
  subjects: string[];
  qualifications: string[];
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

/** A course anywhere in the catalogue, by id (My Course's Saved list) */
export const findCourse = (id: string) => CATALOG.find((c) => c.id === id);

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
  c.ratingNum >= ratingMin(f.rating[0]);

/** The format Library always has: On Demand unless another is picked */
const DEFAULT_FORMAT = 'On Demand';
/** A format is always chosen; clearing it goes back to On Demand */
const normalize = (f: LibraryFilters): LibraryFilters => (f.format.length ? f : { ...f, format: [DEFAULT_FORMAT] });

/** Filters applied on top of the format: the format is always chosen and shows on its chips, so it isn't counted */
const appliedCount = (f: LibraryFilters) =>
  Object.entries(f).filter(([k, v]) => k !== 'format' && v.length && !(k === 'rating' && v[0] === 'All Rating')).length;

/** Each option sheet's button says what it applies (it goes back to the Filter sheet, not to results) */
const APPLY_LABEL: Record<Key, string> = { format: 'Apply Format', credits: 'Apply Credits', qualification: 'Apply Qualification', subject: 'Apply Subject Area', rating: 'Apply Rating' };

/* ---------------------------------- Sheet ---------------------------------- */

const FilterSheet: React.FC<{ def: (typeof FILTERS)[number] | null; value: string[]; onClose: () => void; onApply: (v: string[]) => void }> = ({ def, value, onClose, onApply }) => {
  const [picked, setPicked] = useState<string[]>(value);
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (!def) return;
    setPicked(value.length ? value : def.key === 'rating' ? ['All Rating'] : []);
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
            <button type="button" onClick={() => setPicked(def.key === 'rating' ? ['All Rating'] : [])} className="h-11 px-3 text-[15px] font-semibold text-mc-primary cursor-pointer">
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

/** Results grid card: picture with the bookmark on it, title, credits and rating. No format line: the format chips above already say it */
const ResultCard: React.FC<{ c: LibraryCourse; saved: boolean; onSave: () => void; onOpen: () => void }> = ({ c, saved, onSave, onOpen }) => (
  <article className="h-full rounded-2xl bg-white border border-[#E4E7EC] overflow-hidden flex flex-col">
    <div className="relative">
      <button type="button" onClick={onOpen} className="block w-full cursor-pointer" aria-label={c.title}>
        <img src={c.image} alt="" className="w-full aspect-[16/10] object-cover" draggable={false} />
      </button>
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? `Remove bookmark: ${c.title}` : `Bookmark: ${c.title}`}
        className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-white/95 shadow-[0_2px_6px_rgba(16,24,40,0.2)] flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
      >
        <Bookmark className={`w-4 h-4 ${saved ? 'fill-mc-primary text-mc-primary' : 'text-mc-primary'}`} />
      </button>
    </div>
    <div className="flex-1 px-2.5 pt-2 pb-3 flex flex-col">
      <button type="button" onClick={onOpen} className="text-left text-[13px] leading-[18px] font-semibold text-mc-ink line-clamp-2 cursor-pointer">
        {c.title}
      </button>
      <div className="mt-auto pt-2 flex items-center justify-between text-xs text-mc-text">
        <span>{c.creditsNum < 1 ? 'Nano Credit' : `${c.creditsNum} ${c.creditsNum === 1 ? 'Credit' : 'Credits'}`}</span>
        <span className="flex items-center gap-1">
          <Star className="w-3.5 h-3.5 fill-[#FDB022] text-[#FDB022]" aria-hidden="true" />
          {Number.isInteger(c.ratingNum) ? c.ratingNum : c.ratingNum.toFixed(1)}
        </span>
      </div>
    </div>
  </article>
);

const SORTS = ['Newly Added', 'Trending', 'Relevant', 'Credit Low - High', 'Credit High - Low'] as const;
type Sort = (typeof SORTS)[number];
const sortBy = (list: LibraryCourse[], s: Sort) => {
  const l = [...list];
  if (s === 'Newly Added') return l.reverse();
  if (s === 'Trending') return l.sort((a, b) => b.ratingNum - a.ratingNum);
  if (s === 'Credit Low - High') return l.sort((a, b) => a.creditsNum - b.creditsNum);
  if (s === 'Credit High - Low') return l.sort((a, b) => b.creditsNum - a.creditsNum);
  return l;
};

/** `compact`: the filter step, which has to fit on one screen */
const FilterRows: React.FC<{ filters: LibraryFilters; onPick: (k: Key) => void; compact?: boolean }> = ({ filters, onPick, compact }) => (
  <div className={compact ? 'space-y-2' : 'space-y-3'}>
    {FILTERS.map((d) => {
      const v = filters[d.key].filter((x) => x !== 'All Rating');
      return (
        <button
          key={d.key}
          type="button"
          onClick={() => onPick(d.key)}
          className={`w-full ${compact ? 'min-h-14 py-2' : 'min-h-[64px] py-3'} px-4 rounded-2xl border bg-white flex items-center gap-3 text-left cursor-pointer active:bg-mc-page transition-colors ${v.length ? 'border-[#C4BBFB]' : 'border-[#E4E7EC]'}`}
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
  /** Filters chosen this session: until then, Library opens on the filter step */
  started: boolean;
  onStart: () => void;
  /** The app header (logo, Add Compliance, notifications, profile), as on Home and Insights */
  header?: React.ReactNode;
}> = ({ filters, onFilters: setFilters, bookmarks, onBookmark, onOpen, started, onStart, header }) => {
  // On the filter step a format can be left open; the courses always have one (On Demand unless picked)
  const onFilters = (f: LibraryFilters) => setFilters(started ? normalize(f) : f);
  const start = (f: LibraryFilters = filters) => {
    setFilters(normalize(f));
    onStart();
  };
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Key | null>(null);
  // Results: the Filter sheet works on a draft, applied all at once
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<LibraryFilters>(filters);
  const [sort, setSort] = useState<Sort>('Relevant');
  const [sortOpen, setSortOpen] = useState(false);
  const q = query.trim().toLowerCase();
  const results = useMemo(() => sortBy(CATALOG.filter((c) => matches(c, filters, q)), sort), [filters, q, sort]);
  const count = appliedCount(filters);
  const def = FILTERS.find((x) => x.key === editing) ?? null;
  // Everything applied besides the format, each removable on its own
  const applied = (Object.keys(filters) as Key[])
    .filter((k) => k !== 'format')
    .flatMap((k) => filters[k].filter((v) => v !== 'All Rating').map((v) => ({ k, v })));

  const searchBox = (
    <label className="flex-1 h-12 px-3.5 rounded-xl border border-mc-line-strong bg-white flex items-center gap-2.5 focus-within:border-mc-primary">
      <Search className="w-5 h-5 text-mc-muted" aria-hidden="true" />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.currentTarget.blur();
          if (!started) start();
        }}
        placeholder="Search Courses"
        aria-label="Search Courses"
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
      {!started ? (
        // First visit after logging in: say why we ask, then the filters, then the courses
        <>
          {/* What this step is for, the filters, then the courses */}
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4" style={{ paddingBottom: 'calc(var(--safe-bottom) + 100px)' }}>
            <h1 className="text-xl leading-7 font-bold text-mc-ink">Find courses that count for you</h1>
            <p className="mt-1 text-[13px] leading-[19px] text-mc-muted">
              Choose a format, your qualification and the credits you need, and we'll show only the courses that fit. You can change these anytime.
            </p>
            <div className="mt-4 mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-mc-ink-2">Filters</h2>
              {appliedCount({ ...filters, format: [] }) + filters.format.length > 0 && (
                <button type="button" onClick={() => onFilters(EMPTY_FILTERS)} className="h-8 px-1 text-[13px] font-semibold text-mc-primary cursor-pointer">
                  Clear all
                </button>
              )}
            </div>
            <FilterRows compact filters={filters} onPick={setEditing} />
            <button type="button" onClick={() => start()} className="mt-4 w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
              View Results
            </button>
          </div>
        </>
      ) : (
      <>
          <div className="shrink-0 pt-3 bg-white shadow-[0_6px_14px_-12px_rgba(16,24,40,0.25)]">
            <div className="px-4 flex items-center gap-2">{searchBox}</div>
            {/* Filter button, then the formats one tap away */}
            <div className="mt-3 pb-3 flex items-center">
              <div className="pl-4 pr-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(filters);
                    setSheetOpen(true);
                  }}
                  className="relative w-11 h-11 rounded-xl bg-mc-primary text-white flex items-center justify-center cursor-pointer active:bg-mc-primary-pressed"
                  aria-label={count ? `Filter, ${count} applied` : 'Filter'}
                >
                  <SlidersHorizontal className="w-5 h-5" />
                  {count > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-white text-mc-primary text-[11px] font-bold flex items-center justify-center ring-2 ring-mc-primary">{count}</span>}
                </button>
              </div>
              <div className="flex-1 min-w-0 pr-4 flex gap-2 overflow-x-auto no-scrollbar" role="radiogroup" aria-label="Formats">
                {FILTERS[0].options.map((o) => {
                  const on = filters.format[0] === o;
                  return (
                    <button
                      key={o}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => !on && onFilters({ ...filters, format: [o] })}
                      className={`shrink-0 h-11 px-4 rounded-xl border text-sm whitespace-nowrap cursor-pointer transition-colors ${on ? 'bg-mc-primary border-mc-primary text-white font-semibold shadow-[0_4px_10px_-4px_rgba(113,98,234,0.7)]' : 'bg-[#F4F3FA] border-transparent text-mc-ink-2 font-medium active:bg-mc-primary-tint'}`}
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* The rest of what's applied: why the list is narrowed, one tap to drop each */}
            {applied.length > 0 && (
              <div className="-mt-1 pb-3 px-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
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

          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4" style={{ paddingBottom: 'calc(var(--safe-bottom) + 100px)' }}>
            <div className="relative mb-3 flex items-center justify-between">
              <p className="text-[15px] font-semibold text-mc-ink-2">
                {results.length} {results.length === 1 ? 'Course' : 'Courses'} found
              </p>
              <button type="button" onClick={() => setSortOpen((o) => !o)} aria-expanded={sortOpen} className="h-9 -mr-1 px-2 rounded-lg flex items-center gap-1 text-sm font-medium text-mc-text cursor-pointer active:bg-mc-page">
                {sort === 'Relevant' ? 'Sort by' : sort}
                <ChevronDown className={`w-4 h-4 transition-transform ${sortOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {sortOpen && (
                <>
                  <button type="button" className="fixed inset-0 z-10 cursor-default" onClick={() => setSortOpen(false)} aria-label="Close sort" />
                  <ul className="absolute right-0 top-10 z-20 w-52 py-1 rounded-xl bg-white border border-mc-line shadow-[0_12px_28px_-8px_rgba(16,24,40,0.25)] animate-in fade-in zoom-in-95 duration-150 origin-top-right" role="listbox" aria-label="Sort by">
                    {SORTS.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={s === sort}
                          onClick={() => {
                            setSort(s);
                            setSortOpen(false);
                          }}
                          className={`w-full h-11 px-4 flex items-center justify-between text-left text-sm cursor-pointer active:bg-mc-page ${s === sort ? 'font-semibold text-mc-primary' : 'text-mc-ink-2'}`}
                        >
                          {s}
                          {s === sort && <Check className="w-4 h-4" aria-hidden="true" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            {results.length ? (
              <ul className="grid grid-cols-2 gap-3">
                {results.map((c) => (
                  <li key={c.id}>
                    <ResultCard c={c} saved={bookmarks.includes(c.id)} onSave={() => onBookmark(c.id)} onOpen={() => onOpen('Course Details')} />
                  </li>
                ))}
              </ul>
            ) : (
              <McEmptyState
                compact
                icon={SearchX}
                title="No courses match"
                text="Try removing a filter or searching with different words."
                action={{ label: 'Clear All Filters', onClick: () => { onFilters(DEFAULT_LIBRARY_FILTERS); setQuery(''); } }}
              />
            )}
          </div>
      </>
      )}

      {/* All filters in one sheet, applied together */}
      <BottomSheet isOpen={sheetOpen && !editing} onClose={() => setSheetOpen(false)} maxHeight="max-h-[88%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <div className="relative h-14 px-2 flex items-center justify-between shrink-0">
          <button type="button" onClick={() => setSheetOpen(false)} className="w-11 h-11 flex items-center justify-center text-mc-ink-2 cursor-pointer" aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="absolute inset-x-20 text-center text-lg font-semibold text-mc-ink pointer-events-none">Filter</h2>
          <button type="button" onClick={() => setDraft(DEFAULT_LIBRARY_FILTERS)} className="h-11 px-3 text-[15px] font-semibold text-mc-primary cursor-pointer">
            Reset
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-2">
          <FilterRows filters={draft} onPick={setEditing} />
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
        def={def}
        value={editing ? (sheetOpen ? draft : filters)[editing] : []}
        onClose={() => setEditing(null)}
        onApply={(v) => {
          if (editing) {
            // In the Filter sheet: a draft, applied together. On the filter step: straight away
            if (sheetOpen) setDraft((d) => normalize({ ...d, [editing]: v }));
            else onFilters({ ...filters, [editing]: v });
          }
          setEditing(null);
        }}
      />
    </div>
  );
};
