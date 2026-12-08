import React, { useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Check, ChevronRight, Search } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { formatDate, learningMethodsFor, today } from '../certificates/certModel';
import { McDateSheet, McErrorText, McSheetHandle } from '../certificates/McFormControls';
import { CertSource, CertStatus, CreditCertificate, qualificationTotals, SOURCE_LABEL, STATUS_LABEL } from './creditData';

/* ------------------------------------ Model ------------------------------------ */

export const PERIODS = [
  { id: 'all', label: 'Any time', days: 0 },
  { id: '30', label: 'Last 30 days', days: 30 },
  { id: '180', label: 'Last 6 months', days: 180 },
  { id: '365', label: 'Last 12 months', days: 365 },
  { id: 'custom', label: 'Custom Range', days: 0 },
] as const;
type PeriodId = (typeof PERIODS)[number]['id'];

// The web portal's credit ranges
const RANGES = [
  { id: 'nano', label: 'Nano Credits', test: (v: number) => v < 0.5 },
  { id: '0.5', label: '0.5 Credits', test: (v: number) => v === 0.5 },
  { id: '1-2', label: '1–2 Credits', test: (v: number) => v > 0.5 && v <= 2 },
  { id: '3-4', label: '3–4 Credits', test: (v: number) => v > 2 && v <= 4 },
  { id: '5-6', label: '5–6 Credits', test: (v: number) => v > 4 && v <= 6 },
  { id: '7-8', label: '7–8 Credits', test: (v: number) => v > 6 && v <= 8 },
  { id: '8+', label: 'More than 8 Credits', test: (v: number) => v > 8 },
];
// The web portal's course formats; any other method a certificate has comes after them
const BASE_DELIVERY = ['Group Program', 'Self Study Program', 'Compliance Package', 'Practical Training Program', 'Eligibility Program', 'Inhouse Training Programs', 'Chapter Programming'];

export interface Filters {
  status: CertStatus[];
  source: 'all' | CertSource;
  period: PeriodId;
  from: string;
  to: string;
  qualifications: string[];
  delivery: string | null;
  /** Only for a delivery method that has learning methods (Group Program, Self Study Program) */
  learning: string | null;
  credits: string[];
  subjects: string[];
  /** Leaves out options no certificate has; not a filter in itself */
  hideNull: boolean;
}
export const NO_FILTERS: Filters = { status: [], source: 'all', period: 'all', from: '', to: '', qualifications: [], delivery: null, learning: null, credits: [], subjects: [], hideNull: false };

const daysAgo = (days: number) => {
  const d = new Date(`${today()}T00:00:00`);
  d.setDate(d.getDate() - days);
  return d.toLocaleDateString('en-CA');
};
const creditValues = (c: CreditCertificate) => (c.credits !== undefined ? [c.credits] : qualificationTotals(c).map((x) => x.credits));
const qualsOf = (c: CreditCertificate) => qualificationTotals(c).map((x) => x.qualification);
const subjectsOf = (c: CreditCertificate) => [...new Set([...c.subjects, ...c.sessions.flatMap((s) => s.breakdown.flatMap((q) => q.subjects.map((x) => x.area)))].filter(Boolean))];

export const matchesQuery = (c: CreditCertificate, query: string) => {
  const q = query.trim().toLowerCase();
  return !q || c.title.toLowerCase().includes(q) || c.provider.toLowerCase().includes(q);
};

export const matches = (c: CreditCertificate, f: Filters) => {
  const period = PERIODS.find((p) => p.id === f.period)!;
  const from = f.period === 'custom' ? f.from : period.days ? daysAgo(period.days) : '';
  const to = f.period === 'custom' ? f.to : '';
  return (
    (!f.status.length || f.status.includes(c.status)) &&
    (f.source === 'all' || c.source === f.source) &&
    (!from || c.dates.some((d) => d >= from)) &&
    (!to || c.dates.some((d) => d <= to)) &&
    (!f.qualifications.length || qualsOf(c).some((q) => f.qualifications.includes(q))) &&
    (!f.delivery || c.delivery === f.delivery) &&
    (!f.learning || c.learning === f.learning) &&
    (!f.credits.length || creditValues(c).some((v) => RANGES.some((r) => f.credits.includes(r.id) && r.test(v)))) &&
    (!f.subjects.length || subjectsOf(c).some((s) => f.subjects.includes(s)))
  );
};

/** A period's dates, short: "Jun 7 – Dec 4, 2026", the year once when both share it */
const spanText = (from: string, to: string) => {
  const a = formatDate(from);
  const b = formatDate(to);
  return from.slice(0, 4) === to.slice(0, 4) ? `${a.replace(/, \d{4}$/, '')} – ${b}` : `${a} – ${b}`;
};

const rangeLabel = (f: Filters) =>
  f.from && f.to ? `${formatDate(f.from)} – ${formatDate(f.to)}` : f.from ? `From ${formatDate(f.from)}` : f.to ? `Until ${formatDate(f.to)}` : 'Custom Range';

/** Applied filters, one removable chip each */
export const appliedChips = (f: Filters): { key: string; label: string; remove: (f: Filters) => Filters }[] => [
  ...f.status.map((s) => ({ key: `status-${s}`, label: STATUS_LABEL[s], remove: (x: Filters) => ({ ...x, status: x.status.filter((y) => y !== s) }) })),
  ...(f.source !== 'all' ? [{ key: 'source', label: SOURCE_LABEL[f.source], remove: (x: Filters) => ({ ...x, source: 'all' as const }) }] : []),
  ...(f.period !== 'all'
    ? [{ key: 'period', label: f.period === 'custom' ? rangeLabel(f) : PERIODS.find((p) => p.id === f.period)!.label, remove: (x: Filters) => ({ ...x, period: 'all' as const, from: '', to: '' }) }]
    : []),
  ...f.qualifications.map((q) => ({ key: `q-${q}`, label: q, remove: (x: Filters) => ({ ...x, qualifications: x.qualifications.filter((y) => y !== q) }) })),
  ...(f.delivery ? [{ key: 'delivery', label: f.delivery, remove: (x: Filters) => ({ ...x, delivery: null, learning: null }) }] : []),
  ...(f.learning ? [{ key: 'learning', label: f.learning, remove: (x: Filters) => ({ ...x, learning: null }) }] : []),
  ...f.credits.map((r) => ({ key: `c-${r}`, label: RANGES.find((x) => x.id === r)!.label, remove: (x: Filters) => ({ ...x, credits: x.credits.filter((y) => y !== r) }) })),
  ...f.subjects.map((s) => ({ key: `s-${s}`, label: s, remove: (x: Filters) => ({ ...x, subjects: x.subjects.filter((y) => y !== s) }) })),
];
export const filterCount = (f: Filters) => appliedChips(f).length;

/* ------------------------------------- Sheet ------------------------------------- */

interface Option {
  id: string;
  label: string;
  /** Certificates with it; -1 when it doesn't apply (time periods) */
  count: number;
  /** Shown on the right in place of a count: a period's actual dates */
  hint?: string;
}

type SectionKey = 'status' | 'source' | 'period' | 'qualifications' | 'delivery' | 'learning' | 'credits' | 'subjects';

interface Section {
  key: SectionKey;
  label: string;
  multi: boolean;
  /** Single choice that's never empty: the option that stands for "nothing narrowed" */
  required?: string;
  /** Long lists get a search box */
  search?: boolean;
  options: Option[];
  /** What's chosen, as option ids ([] = nothing narrowed) */
  value: (f: Filters) => string[];
  set: (f: Filters, ids: string[]) => Filters;
}

const labelsOf = (s: Section, f: Filters) => s.value(f).filter((id) => id !== s.required).map((id) => (s.key === 'period' && id === 'custom' ? rangeLabel(f) : (s.options.find((o) => o.id === id)?.label ?? id)));

/** Same pattern as the Library's Filter: one row per filter with what's chosen; each opens its own sheet. Applied with Apply Filter */
export const FilterSheet: React.FC<{
  open: boolean;
  value: Filters;
  certificates: CreditCertificate[];
  /** Search on the listing, kept as it is */
  query: string;
  onApply: (f: Filters) => void;
  onClose: () => void;
}> = ({ open, value, certificates, onApply, onClose }) => {
  const [draft, setDraft] = useState<Filters>(value);
  const [editing, setEditing] = useState<SectionKey | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(value);
      setEditing(null);
    }
  }

  const sections: Section[] = useMemo(() => {
    const count = (test: (c: CreditCertificate) => boolean) => certificates.filter(test).length;
    const quals = [...new Set(certificates.flatMap(qualsOf))].sort();
    const subjects = [...new Set(certificates.flatMap(subjectsOf))].sort();
    const deliveries = [...new Set([...BASE_DELIVERY, ...certificates.map((c) => c.delivery).filter(Boolean)])];
    return [
      {
        key: 'source',
        label: 'Certificate Source',
        multi: false,
        options: (['mycpe', 'firm', 'imported'] as CertSource[]).map((s) => ({ id: s, label: SOURCE_LABEL[s], count: count((c) => c.source === s) })),
        value: (f) => (f.source === 'all' ? [] : [f.source]),
        set: (f, ids) => ({ ...f, source: (ids[0] as CertSource) ?? 'all' }),
      },
      {
        key: 'delivery',
        label: 'Method of Delivery',
        multi: false,
        options: deliveries.map((d) => ({ id: d, label: d, count: count((c) => c.delivery === d) })),
        value: (f) => (f.delivery ? [f.delivery] : []),
        // A new delivery method keeps the learning method only if it still belongs to it
        set: (f, ids) => ({ ...f, delivery: ids[0] ?? null, learning: f.learning && learningMethodsFor(ids[0] ?? null).includes(f.learning) ? f.learning : null }),
      },
      // Shown once Method of Delivery is Group Program or Self Study Program; its options follow that choice
      {
        key: 'learning',
        label: 'Learning Method',
        multi: false,
        options: [],
        value: (f) => (f.learning ? [f.learning] : []),
        set: (f, ids) => ({ ...f, learning: ids[0] ?? null }),
      },
      {
        key: 'credits',
        label: 'Credits',
        multi: true,
        options: RANGES.map((r) => ({ id: r.id, label: r.label, count: count((c) => creditValues(c).some(r.test)) })),
        value: (f) => f.credits,
        set: (f, ids) => ({ ...f, credits: ids }),
      },
      {
        key: 'qualifications',
        label: 'Qualification',
        multi: true,
        search: true,
        options: quals.map((q) => ({ id: q, label: q, count: count((c) => qualsOf(c).includes(q)) })),
        value: (f) => f.qualifications,
        set: (f, ids) => ({ ...f, qualifications: ids }),
      },
      {
        key: 'subjects',
        label: 'Subject Area',
        multi: true,
        search: true,
        options: subjects.map((s) => ({ id: s, label: s, count: count((c) => subjectsOf(c).includes(s)) })),
        value: (f) => f.subjects,
        set: (f, ids) => ({ ...f, subjects: ids }),
      },
      // Sort by: one of All, Evaluations to Complete or Completed; All is the default and isn't shown as chosen
      {
        key: 'status',
        label: 'Sort by',
        multi: false,
        required: 'all',
        options: [
          { id: 'all', label: 'All', count: certificates.length },
          ...(['evaluation', 'completed'] as CertStatus[]).map((s) => ({ id: s, label: STATUS_LABEL[s], count: count((c) => c.status === s) })),
        ],
        value: (f) => (f.status.length ? f.status.slice(0, 1) : ['all']),
        set: (f, ids) => ({ ...f, status: ids[0] && ids[0] !== 'all' ? [ids[0] as CertStatus] : [] }),
      },
      {
        key: 'period',
        label: 'Date of Completion',
        multi: false,
        options: PERIODS.filter((p) => p.id !== 'all').map((p) => ({ id: p.id, label: p.label, count: -1, hint: p.days ? spanText(daysAgo(p.days), today()) : undefined })),
        value: (f) => (f.period === 'all' ? [] : [f.period]),
        set: (f, ids) => ({ ...f, period: (ids[0] as PeriodId) ?? 'all', ...(ids[0] === 'custom' ? {} : { from: '', to: '' }) }),
      },
    ];
  }, [certificates]);
  // Learning Method only for a delivery method that has them, listing that method's own
  const learningFor = learningMethodsFor(draft.delivery);
  const shown: Section[] = sections.flatMap((s) =>
    s.key !== 'learning'
      ? [s]
      : learningFor.length
        ? [{ ...s, options: learningFor.map((m) => ({ id: m, label: m, count: certificates.filter((c) => c.delivery === draft.delivery && c.learning === m).length })) }]
        : [],
  );
  const section = shown.find((s) => s.key === editing) ?? null;

  return (
    <>
      <BottomSheet isOpen={open && !editing} onClose={onClose} maxHeight="max-h-[88%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <div className="relative h-14 px-2 flex items-center justify-between shrink-0">
          <button type="button" onClick={onClose} className="w-11 h-11 flex items-center justify-center text-mc-ink-2 cursor-pointer" aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="absolute inset-x-20 text-center text-lg font-semibold text-mc-ink pointer-events-none">Filter</h2>
          <button type="button" onClick={() => setDraft({ ...NO_FILTERS, hideNull: draft.hideNull })} className="h-11 px-3 text-[14px] font-semibold text-mc-primary cursor-pointer">
            Reset
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-2 space-y-3">
          {shown.map((s) => {
            const v = labelsOf(s, draft);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setEditing(s.key)}
                className={`w-full min-h-[64px] py-3 px-4 rounded-2xl border bg-white flex items-center gap-3 text-left cursor-pointer active:bg-mc-page transition-colors ${v.length ? 'border-[#C4BBFB]' : 'border-[#E4E7EC]'}`}
              >
                <span className="flex-1 min-w-0">
                  <span className="block text-[14px] font-semibold text-mc-ink-2">{s.label}</span>
                  {v.length > 0 && <span className="mt-0.5 block text-sm leading-5 font-medium text-mc-primary">{v.join(', ')}</span>}
                </span>
                {v.length > 1 && <span className="h-6 min-w-6 px-1.5 rounded-full bg-mc-primary-tint text-xs font-bold text-mc-primary flex items-center justify-center">{v.length}</span>}
                <ChevronRight className="w-5 h-5 text-mc-ink-2" aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <div data-toast-dock className="shrink-0 px-4 pt-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
          <button type="button" onClick={() => onApply(draft)} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
            Apply Filter
          </button>
        </div>
      </BottomSheet>

      <OptionSheet
        section={section}
        draft={draft}
        onClose={() => setEditing(null)}
        onApply={(f) => {
          setDraft(f);
          setEditing(null);
        }}
      />
    </>
  );
};

/** One filter's options (checkboxes or radios, with how many certificates have each), applied back to the Filter sheet */
const OptionSheet: React.FC<{ section: Section | null; draft: Filters; onClose: () => void; onApply: (f: Filters) => void }> = ({ section, draft, onClose, onApply }) => {
  const [picked, setPicked] = useState<string[]>([]);
  const [range, setRange] = useState({ from: '', to: '' });
  const [find, setFind] = useState('');
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [shownFor, setShownFor] = useState<SectionKey | null>(null);
  if ((section?.key ?? null) !== shownFor) {
    setShownFor(section?.key ?? null);
    if (section) {
      setPicked(section.value(draft));
      setRange({ from: draft.from, to: draft.to });
      setFind('');
      setRangeError(null);
    }
  }
  const term = find.trim().toLowerCase();
  const list = section ? section.options.filter((o) => o.label.toLowerCase().includes(term)) : [];
  const toggle = (id: string) => {
    setRangeError(null);
    setPicked((p) => (section?.multi ? (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]) : p[0] === id && !section?.required ? [] : [id]));
  };
  const custom = section?.key === 'period' && picked[0] === 'custom';
  const apply = () => {
    if (!section) return;
    if (custom) {
      if (range.from && range.to && range.to < range.from) return setRangeError("End date can't be before the start date.");
      // No dates picked: nothing narrowed
      if (!range.from && !range.to) return onApply({ ...draft, period: 'all', from: '', to: '' });
      return onApply({ ...draft, period: 'custom', ...range });
    }
    onApply(section.set(draft, picked));
  };

  return (
    <>
      <BottomSheet isOpen={section !== null} onClose={onClose} maxHeight="max-h-[86%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        {section && (
          <>
            <div className="relative h-14 px-2 flex items-center justify-between shrink-0">
              <button type="button" onClick={onClose} className="w-11 h-11 flex items-center justify-center text-mc-ink-2 cursor-pointer" aria-label="Back">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="absolute inset-x-20 text-center text-lg font-semibold text-mc-ink pointer-events-none truncate">{section.label}</h2>
              <button
                type="button"
                onClick={() => {
                  setPicked(section.required ? [section.required] : []);
                  setRange({ from: '', to: '' });
                  setRangeError(null);
                }}
                className="h-11 px-3 text-[14px] font-semibold text-mc-primary cursor-pointer"
              >
                Reset
              </button>
            </div>
            {section.search && (
              <div className="px-4 pb-2 shrink-0">
                <label className="h-11 px-3 rounded-xl border border-mc-line-strong flex items-center gap-2 focus-within:border-mc-primary">
                  <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search" aria-label={`Search ${section.label}`} className="flex-1 min-w-0 bg-transparent text-sm text-mc-ink placeholder:text-[#98A2B3] outline-hidden select-text" />
                  <Search className="w-[18px] h-[18px] text-mc-muted" aria-hidden="true" />
                </label>
              </div>
            )}
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-1 space-y-2" role={section.multi ? 'group' : 'radiogroup'} aria-label={section.label}>
              {list.map((o) => {
                const on = picked.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    role={section.multi ? 'checkbox' : 'radio'}
                    aria-checked={on}
                    onClick={() => toggle(o.id)}
                    className={`w-full min-h-12 px-3.5 py-2.5 rounded-xl border flex items-center gap-3 text-left cursor-pointer transition-colors ${on ? 'bg-mc-primary-tint border-[#C4BBFB]' : 'bg-white border-mc-line active:bg-mc-page'}`}
                  >
                    {section.multi ? (
                      <span className={`w-5 h-5 shrink-0 rounded-md border-2 flex items-center justify-center ${on ? 'bg-mc-primary border-mc-primary' : 'border-mc-line-strong'}`} aria-hidden="true">
                        {on && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                      </span>
                    ) : (
                      <span className={`w-5 h-5 shrink-0 rounded-full border-2 ${on ? 'border-mc-primary bg-mc-primary shadow-[inset_0_0_0_3px_#fff]' : 'border-mc-line-strong'}`} aria-hidden="true" />
                    )}
                    <span className={`flex-1 text-[14px] ${on ? 'font-semibold text-mc-ink' : 'font-medium text-mc-ink-2'}`}>{o.label}</span>
                    {o.hint && <span className={`text-xs tabular-nums whitespace-nowrap ${on ? 'font-medium text-mc-primary' : 'text-mc-muted'}`}>{o.hint}</span>}
                    {o.count >= 0 && <span className={`text-[12px] tabular-nums ${on ? 'font-semibold text-mc-primary' : 'text-mc-muted'}`}>{o.count}</span>}
                  </button>
                );
              })}
              {!list.length && <p className="py-8 text-center text-sm text-mc-muted">No results found</p>}
              {/* Custom Range: its two dates */}
              {custom && (
                <div className="pt-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['from', 'to'] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setPicking(k)}
                        className={`min-h-12 px-3 rounded-xl border bg-white flex items-center gap-2 text-left cursor-pointer active:bg-mc-page ${rangeError ? 'border-mc-error' : 'border-mc-line-strong'}`}
                      >
                        <span className="flex-1 min-w-0">
                          <span className="block text-[10.5px] leading-4 text-mc-muted">{k === 'from' ? 'Start Date' : 'End Date'}</span>
                          <span className={`block text-sm leading-5 ${range[k] ? 'text-mc-ink-2 font-medium' : 'text-[#98A2B3]'}`}>{range[k] ? formatDate(range[k]) : 'Select date'}</span>
                        </span>
                        <CalendarDays className="w-4 h-4 shrink-0 text-mc-muted" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <McErrorText message={rangeError ?? undefined} />
                </div>
              )}
            </div>
            <div className="shrink-0 px-4 pt-3 pb-6">
              <button type="button" onClick={apply} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
                Apply {section.label}
              </button>
            </div>
          </>
        )}
      </BottomSheet>
      <McDateSheet
        isOpen={picking !== null}
        value={picking ? range[picking] : ''}
        title={picking === 'to' ? 'End Date' : 'Start Date'}
        // End Date can't be before Start Date, nor Start Date after End Date
        min={picking === 'to' ? range.from : undefined}
        max={picking === 'from' && range.to ? range.to : undefined}
        applyLabel={picking === 'to' ? 'Set End Date' : 'Set Start Date'}
        // The other date, kept in view while picking this one
        reference={picking === 'to' ? { label: 'Start Date', value: range.from, side: 'before' } : { label: 'End Date', value: range.to, side: 'after' }}
        onClose={() => setPicking(null)}
        onApply={(iso) => {
          if (picking) setRange((r) => ({ ...r, [picking]: iso }));
          setRangeError(null);
          setPicking(null);
          // Start Date set and no End Date yet: straight on to End Date, once this sheet has gone down
          if (picking === 'from' && !range.to) window.setTimeout(() => setPicking('to'), 320);
        }}
      />
    </>
  );
};
