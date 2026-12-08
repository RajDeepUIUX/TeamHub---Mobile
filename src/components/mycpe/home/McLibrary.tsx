import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Check, Search, Star } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McSheetHandle } from '../certificates/McFormControls';
import { McEmptyState } from '../common/McEmptyState';
import { McTabBar } from '../common/McTabBar';
import { CONTINUE_LEARNING, FREE_COURSES, McCourse, NEWLY_ADDED, PERSONALIZED_COURSES, TRENDING_NOW, UPCOMING_WEBINARS } from '../data/mycpeHomeData';

/* ---------------------------- Catalog (demo data) ---------------------------- */

/** Qualifications and subject areas the demo courses are tagged with (and the filters list) */
export const QUALS = ['CPA (US)', 'EA', 'AFSP', 'CPA in Canada', 'CFP (US)', 'CIA', 'CFE', 'SHRM - CP', 'CRTP', 'PHR', 'CMA', 'SHRM - SCP', 'CFP (Canada)', 'CDFA'];
export const SUBJECTS = ['Taxes', 'Ethics', 'Tax Planning', 'Tax Updates', 'Business Tax', 'Individual Tax', 'Excel', 'Accounting & Auditing', 'Human Resource'];

export interface LibraryCourse extends McCourse {
  creditsNum: number;
  ratingNum: number;
  subjects: string[];
  qualifications: string[];
}


/** Library-only On Demand courses (demo), so the default list has a full page */
const LIBRARY_ON_DEMAND: McCourse[] = [
  { id: 'lib-lacerte-1040', type: 'On-Demand', title: 'Lacerte 1040: Mastering Individual Tax Returns', image: '/mycpe/courses/lacerte-1040.jpg', credits: '4', rating: '4.7' },
  { id: 'lib-skill-gaps', type: 'On-Demand', title: 'Bridging Skill Gaps with Career Planning', image: '/mycpe/courses/bridging-skill-gaps.jpg', credits: '2', rating: '4.5' },
  { id: 'lib-qdro-tax', type: 'On-Demand', title: 'QDROs in Divorce: Tax Consequences for Clients', image: '/mycpe/courses/qdros.jpg', credits: '3', rating: '4.6' },
  { id: 'lib-retirement', type: 'On-Demand', title: 'Retirement Planning for Business Owners', image: '/mycpe/courses/business-retirement.jpg', credits: '6', rating: '4.9' },
  { id: 'lib-well-being', type: 'On-Demand', title: 'Balancing Skill Disruption & Well-Being in Finance Teams', image: '/mycpe/courses/balancing-skill.jpg', credits: '0.5', rating: '4.4' },
];

export const CATALOG: LibraryCourse[] = (() => {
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

/* ---------------------------------- Sheet ---------------------------------- */

/** One sheet for any row in Filter: a filter, or the sort. My Course passes its own reset and button label */
export type SheetDef = { key: string; label: string; options: readonly string[]; multi: boolean; search?: boolean; reset?: string[]; applyLabel?: string };
/** What Reset goes back to */
const resetOf = (def: SheetDef) => def.reset ?? (def.key === 'rating' ? ['All Rating'] : def.key === 'sort' ? ['Relevant'] : []);

export const FilterSheet: React.FC<{ def: SheetDef | null; value: string[]; onClose: () => void; onApply: (v: string[]) => void }> = ({ def, value, onClose, onApply }) => {
  const [picked, setPicked] = useState<string[]>(value);
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (!def) return;
    setPicked(value.length ? value : resetOf(def));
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
            <button type="button" onClick={() => setPicked(resetOf(def))} className="h-11 px-3 text-[14px] font-semibold text-mc-primary cursor-pointer">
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
                  <span className={`flex-1 text-[14px] ${on ? 'font-semibold text-mc-ink' : 'font-medium text-mc-ink-2'}`}>{o}</span>
                  {def.key === 'rating' && o !== 'All Rating' && <Star className="w-4 h-4 fill-[#FDB022] text-[#FDB022]" aria-hidden="true" />}
                </button>
              );
            })}
            {!list.length && <p className="py-8 text-center text-sm text-mc-muted">No results found</p>}
          </div>
          <div className="shrink-0 px-4 pt-3 pb-6">
            <button type="button" onClick={() => onApply(picked.filter((x) => x !== 'All Rating' || def.key !== 'rating').length ? picked : [])} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
              {def.applyLabel ?? 'Apply'}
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
  /** On the picture, top left (the learning method) */
  tag?: React.ReactNode;
}> = ({ c, saved = false, onSave, onOpen, footer, tag }) => {
  const creditsNum = c.creditsNum ?? parseFloat(c.credits ?? '');
  const ratingNum = c.ratingNum ?? parseFloat(c.rating ?? '');
  return (
    <article className="h-full rounded-2xl bg-white border border-[#E4E7EC] overflow-hidden flex flex-col">
      <div className="relative">
        <button type="button" onClick={onOpen} className="block w-full cursor-pointer" aria-label={c.title}>
          <img src={c.image} alt="" className="w-full aspect-[16/10] object-cover" draggable={false} />
        </button>
        {tag && <div className="absolute top-1.5 left-1.5 pointer-events-none">{tag}</div>}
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
        <button type="button" onClick={onOpen} className="text-left text-[12px] leading-[18px] font-semibold text-mc-ink line-clamp-2 cursor-pointer">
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
export const CourseRow: React.FC<{ c: McCourse & { creditsNum: number; ratingNum: number }; onOpen: () => void; saved: boolean; onSave: () => void; footer?: React.ReactNode; tag?: React.ReactNode }> = ({ c, onOpen, saved, onSave, footer, tag }) => (
  <article className="relative rounded-2xl bg-white border border-[#E4E7EC] p-2.5 flex gap-3">
    <button type="button" onClick={onOpen} className="shrink-0 cursor-pointer" aria-label={c.title}>
      <img src={c.image} alt="" className="w-[112px] h-[76px] rounded-xl object-cover" draggable={false} />
    </button>
    <div className="flex-1 min-w-0 flex flex-col">
      {/* Row: the learning method sits above the title (the picture is too small for it) */}
      {tag && <div className="mb-1 flex">{tag}</div>}
      <button type="button" onClick={onOpen} className="pr-8 text-left text-[12px] leading-[18px] font-semibold text-mc-ink line-clamp-2 cursor-pointer">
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

const STATUS_TONE: Record<string, string> = {
  Inactive: 'bg-[#FEF3F2] text-[#B42318]',
  'Not Started': 'bg-[#F2F4F7] text-[#475467]',
  'In Progress': 'bg-mc-primary-tint text-mc-indigo',
  Assessment: 'bg-[#FFFAEB] text-[#B54708]',
  Evaluation: 'bg-[#EFF8FF] text-[#175CD3]',
  Completed: 'bg-[#ECFDF3] text-[#067647]',
};

/** My Course card footer: how far along (in progress), or the stage as a tag, with the credits */
export const StatusFooter: React.FC<{ c: { status?: string; progress?: number; creditsNum: number } }> = ({ c }) => {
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
      {c.status && <span className={`h-[22px] px-2 rounded-full flex items-center text-[10.5px] font-semibold whitespace-nowrap ${STATUS_TONE[c.status]}`}>{c.status}</span>}
      <span className="text-[10.5px] text-mc-muted whitespace-nowrap">{credits}</span>
    </div>
  );
};
