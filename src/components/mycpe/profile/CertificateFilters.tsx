import React, { useMemo, useState } from 'react';
import { CalendarDays, Check, Search, X } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { formatDate, today } from '../certificates/certModel';
import { McDateSheet, McErrorText, McSheetHandle, McSheetHeader } from '../certificates/McFormControls';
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
  credits: string[];
  subjects: string[];
  /** Leaves out options no certificate has; not a filter in itself */
  hideNull: boolean;
}
export const NO_FILTERS: Filters = { status: [], source: 'all', period: 'all', from: '', to: '', qualifications: [], delivery: null, credits: [], subjects: [], hideNull: false };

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
    (!f.credits.length || creditValues(c).some((v) => RANGES.some((r) => f.credits.includes(r.id) && r.test(v)))) &&
    (!f.subjects.length || subjectsOf(c).some((s) => f.subjects.includes(s)))
  );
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
  ...(f.delivery ? [{ key: 'delivery', label: f.delivery, remove: (x: Filters) => ({ ...x, delivery: null }) }] : []),
  ...f.credits.map((r) => ({ key: `c-${r}`, label: RANGES.find((x) => x.id === r)!.label, remove: (x: Filters) => ({ ...x, credits: x.credits.filter((y) => y !== r) }) })),
  ...f.subjects.map((s) => ({ key: `s-${s}`, label: s, remove: (x: Filters) => ({ ...x, subjects: x.subjects.filter((y) => y !== s) }) })),
];
export const filterCount = (f: Filters) => appliedChips(f).length;

/* ------------------------------------- Sheet ------------------------------------- */

interface Option {
  id: string;
  label: string;
  count: number;
}

/** Picked here, applied with Show; the count follows what's picked */
export const FilterSheet: React.FC<{
  open: boolean;
  value: Filters;
  certificates: CreditCertificate[];
  /** Search on the listing, kept as it is */
  query: string;
  onApply: (f: Filters) => void;
  onClose: () => void;
}> = ({ open, value, certificates, query, onApply, onClose }) => {
  const [draft, setDraft] = useState<Filters>(value);
  const [find, setFind] = useState('');
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(value);
      setFind('');
      setRangeError(null);
    }
  }

  const count = (test: (c: CreditCertificate) => boolean) => certificates.filter(test).length;
  const options = useMemo(() => {
    const quals = [...new Set(certificates.flatMap(qualsOf))].sort();
    const subjects = [...new Set(certificates.flatMap(subjectsOf))].sort();
    const deliveries = [...new Set([...BASE_DELIVERY, ...certificates.map((c) => c.delivery).filter(Boolean)])];
    return {
      status: (['evaluation', 'completed'] as CertStatus[]).map((s) => ({ id: s, label: STATUS_LABEL[s], count: count((c) => c.status === s) })),
      source: [
        { id: 'all', label: 'All Sources', count: certificates.length },
        ...(['mycpe', 'firm', 'imported'] as CertSource[]).map((s) => ({ id: s, label: SOURCE_LABEL[s], count: count((c) => c.source === s) })),
      ],
      period: PERIODS.map((p) => ({ id: p.id, label: p.label, count: -1 })),
      quals: quals.map((q) => ({ id: q, label: q, count: count((c) => qualsOf(c).includes(q)) })),
      delivery: deliveries.map((d) => ({ id: d, label: d, count: count((c) => c.delivery === d) })),
      credits: [
        { id: 'all', label: 'All Credits', count: certificates.length },
        ...RANGES.map((r) => ({ id: r.id, label: r.label, count: count((c) => creditValues(c).some(r.test)) })),
      ],
      subjects: subjects.map((s) => ({ id: s, label: s, count: count((c) => subjectsOf(c).includes(s)) })),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [certificates]);

  const shown = certificates.filter((c) => matchesQuery(c, query) && matches(c, draft)).length;
  const toggle = <K extends 'status' | 'qualifications' | 'credits' | 'subjects'>(key: K, id: string) =>
    setDraft((d) => ({ ...d, [key]: (d[key] as string[]).includes(id) ? (d[key] as string[]).filter((x) => x !== id) : [...(d[key] as string[]), id] }));

  const term = find.trim().toLowerCase();
  /** Options left by the filter search and Hide Null Data (none of the certificates has it; a selected one stays); a section whose name matches keeps them all */
  const visible = (label: string, list: Option[], selected: string[] = []) => {
    const byName = !term || label.toLowerCase().includes(term);
    return list.filter((o) => (byName || o.label.toLowerCase().includes(term)) && (!draft.hideNull || o.count !== 0 || selected.includes(o.id)));
  };

  const apply = () => {
    if (draft.period === 'custom' && draft.from && draft.to && draft.to < draft.from) return setRangeError("End date can't be before the start date.");
    onApply(draft.period === 'custom' && !draft.from && !draft.to ? { ...draft, period: 'all' } : draft);
  };

  const sections = [
    { label: 'Status', multi: true, list: visible('Status', options.status, draft.status), selected: draft.status, onToggle: (id: string) => toggle('status', id) },
    {
      label: 'Certificate Source',
      rows: true,
      list: visible('Certificate Source', options.source, [draft.source]),
      selected: [draft.source],
      onToggle: (id: string) => setDraft((d) => ({ ...d, source: id as Filters['source'] })),
    },
    {
      label: 'Date of Completion',
      list: visible('Date of Completion', options.period),
      selected: [draft.period],
      onToggle: (id: string) => {
        setRangeError(null);
        setDraft((d) => ({ ...d, period: id as PeriodId }));
      },
    },
    { label: 'Qualification', multi: true, list: visible('Qualification', options.quals, draft.qualifications), selected: draft.qualifications, onToggle: (id: string) => toggle('qualifications', id), long: true },
    {
      label: 'Method of Delivery',
      rows: true,
      list: visible('Method of Delivery', options.delivery, draft.delivery ? [draft.delivery] : []),
      selected: draft.delivery ? [draft.delivery] : [],
      onToggle: (id: string) => setDraft((d) => ({ ...d, delivery: d.delivery === id ? null : id })),
    },
    {
      label: 'Credits',
      multi: true,
      list: visible('Credits', options.credits, draft.credits.length ? draft.credits : ['all']),
      selected: draft.credits.length ? draft.credits : ['all'],
      onToggle: (id: string) => (id === 'all' ? setDraft((d) => ({ ...d, credits: [] })) : toggle('credits', id)),
    },
    { label: 'Subject Area', multi: true, list: visible('Subject Area', options.subjects, draft.subjects), selected: draft.subjects, onToggle: (id: string) => toggle('subjects', id), long: true },
  ];
  const nothing = sections.every((s) => !s.list.length);

  return (
    <>
      <BottomSheet isOpen={open} onClose={onClose} maxHeight="max-h-[92%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <McSheetHeader title="Filters" onClose={onClose} />
        <div className="shrink-0 px-4 pb-3 border-b border-mc-line space-y-2.5">
          <label className="h-11 px-3 rounded-xl border border-mc-line-strong bg-white flex items-center gap-2 focus-within:border-mc-primary">
            <Search className="w-[18px] h-[18px] shrink-0 text-mc-muted" aria-hidden="true" />
            <input
              type="search"
              value={find}
              onChange={(e) => setFind(e.target.value)}
              placeholder="Find a filter, e.g. CPA, Taxes"
              aria-label="Find a filter"
              className="flex-1 min-w-0 bg-transparent outline-none text-[15px] text-mc-ink placeholder:text-mc-muted [&::-webkit-search-cancel-button]:hidden select-text"
            />
            {find && (
              <button type="button" onClick={() => setFind('')} className="-mr-2 w-9 h-9 flex items-center justify-center text-mc-muted cursor-pointer" aria-label="Clear filter search">
                <X className="w-4 h-4" />
              </button>
            )}
          </label>
          <button
            type="button"
            role="switch"
            aria-checked={draft.hideNull}
            onClick={() => setDraft((d) => ({ ...d, hideNull: !d.hideNull }))}
            className="w-full min-h-9 flex items-center justify-between gap-3 text-left text-sm font-medium text-mc-ink-2 cursor-pointer"
          >
            Hide Null Data
            <span className={`relative w-10 h-6 rounded-full transition-colors ${draft.hideNull ? 'bg-mc-primary' : 'bg-mc-line-strong'}`} aria-hidden="true">
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-[left] ${draft.hideNull ? 'left-[18px]' : 'left-0.5'}`} />
            </span>
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-5 space-y-6">
          {nothing && <p className="py-6 text-center text-sm text-mc-muted">No filters match “{find.trim()}”.</p>}
          {sections.map((s) =>
            s.list.length ? (
              <ChipGroup key={s.label} label={s.label} multi={Boolean(s.multi)} rows={Boolean(s.rows)} items={s.list} selected={s.selected} onToggle={s.onToggle} long={s.long && !term}>
                {s.label === 'Date of Completion' && draft.period === 'custom' && (
                  <div className="mt-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['from', 'to'] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setPicking(k)}
                          className={`min-h-12 px-3 rounded-xl border bg-white flex items-center gap-2 text-left cursor-pointer active:bg-mc-page ${rangeError ? 'border-mc-error' : 'border-mc-line-strong'}`}
                        >
                          <span className="flex-1 min-w-0">
                            <span className="block text-[11px] leading-4 text-mc-muted">{k === 'from' ? 'Start Date' : 'End Date'}</span>
                            <span className={`block text-sm leading-5 ${draft[k] ? 'text-mc-ink-2 font-medium' : 'text-[#98A2B3]'}`}>{draft[k] ? formatDate(draft[k]) : 'Select date'}</span>
                          </span>
                          <CalendarDays className="w-4 h-4 shrink-0 text-mc-muted" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                    <McErrorText message={rangeError ?? undefined} />
                  </div>
                )}
              </ChipGroup>
            ) : null
          )}
        </div>
        <div data-toast-dock className="shrink-0 px-4 pt-3 flex gap-3 border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
          <button
            type="button"
            onClick={() => {
              setRangeError(null);
              setDraft({ ...NO_FILTERS, hideNull: draft.hideNull });
            }}
            disabled={filterCount(draft) === 0}
            className="w-[38%] h-12 rounded-xl border border-mc-line-strong text-[15px] font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page disabled:text-mc-muted disabled:cursor-default"
          >
            Reset
          </button>
          <button type="button" onClick={apply} className="flex-1 h-12 rounded-xl bg-mc-primary text-white text-[15px] font-semibold cursor-pointer active:opacity-90">
            Show {shown} {shown === 1 ? 'Certificate' : 'Certificates'}
          </button>
        </div>
      </BottomSheet>
      <McDateSheet
        isOpen={picking !== null}
        value={picking ? draft[picking] : ''}
        onClose={() => setPicking(null)}
        onApply={(iso) => {
          if (picking) setDraft((d) => ({ ...d, [picking]: iso }));
          setRangeError(null);
          setPicking(null);
        }}
      />
    </>
  );
};

const LONG = 6;

/** Selected: centred dot drawn as the fill inside an inset white ring */
const Radio: React.FC<{ on: boolean }> = ({ on }) => (
  <span
    className={`w-[18px] h-[18px] shrink-0 rounded-full border-[1.5px] ${on ? 'border-mc-primary bg-mc-primary shadow-[inset_0_0_0_3.5px_#fff]' : 'border-[#C5CAD3] bg-white'}`}
    aria-hidden="true"
  />
);

const ChipGroup: React.FC<{
  label: string;
  /** Select any or select one */
  multi: boolean;
  /** Long labels: one option per row in a list instead of pills */
  rows?: boolean;
  items: Option[];
  selected: string[];
  onToggle: (id: string) => void;
  /** Many options: searchable, a few shown and the rest on request */
  long?: boolean;
  children?: React.ReactNode;
}> = ({ label, multi, rows, items, selected, onToggle, long, children }) => {
  const [all, setAll] = useState(false);
  const [find, setFind] = useState('');
  const term = find.trim().toLowerCase();
  const found = term ? items.filter((x) => x.label.toLowerCase().includes(term)) : items;
  // Selected ones are always in view
  const list = long && !all && !term && found.length > LONG + 1 ? [...found.slice(0, LONG), ...found.slice(LONG).filter((x) => selected.includes(x.id))] : found;
  const hidden = found.length - list.length;
  const role = multi ? 'checkbox' : 'radio';

  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="mb-2.5 flex items-center justify-between gap-2" aria-hidden="true">
        <span className="text-[15px] leading-5 font-semibold text-mc-ink-2">{label}</span>
        <span className="text-xs font-medium text-mc-muted">{multi ? 'Select any' : 'Select one'}</span>
      </div>
      {long && items.length > LONG + 1 && (
        <label className="mb-2.5 h-10 px-3 rounded-xl bg-mc-page flex items-center gap-2 focus-within:ring-2 focus-within:ring-mc-primary-soft">
          <Search className="w-4 h-4 shrink-0 text-mc-muted" aria-hidden="true" />
          <input
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder={label === 'Subject Area' ? 'Search subject areas' : 'Search qualifications'}
            aria-label={`Search ${label}`}
            className="flex-1 min-w-0 bg-transparent outline-none text-sm text-mc-ink placeholder:text-mc-muted [&::-webkit-search-cancel-button]:hidden select-text"
          />
        </label>
      )}

      {rows ? (
        <div className="rounded-xl border border-mc-line overflow-hidden divide-y divide-mc-line">
          {list.map((x) => {
            const on = selected.includes(x.id);
            return (
              <button
                key={x.id}
                type="button"
                role={role}
                aria-checked={on}
                onClick={() => onToggle(x.id)}
                className={`w-full min-h-11 px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer transition-colors ${on ? 'bg-mc-primary-tint' : 'bg-white active:bg-mc-page'}`}
              >
                <Radio on={on} />
                <span className={`flex-1 min-w-0 text-sm leading-5 ${on ? 'font-semibold text-mc-primary' : 'text-mc-ink-2'}`}>{x.label}</span>
                {x.count >= 0 && <span className={`text-[13px] tabular-nums ${on ? 'font-semibold text-mc-primary' : 'text-mc-muted'}`}>{x.count}</span>}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {list.map((x) => {
            const on = selected.includes(x.id);
            return (
              <button
                key={x.id}
                type="button"
                role={role}
                aria-checked={on}
                onClick={() => onToggle(x.id)}
                className={`min-h-9 px-3.5 py-1.5 rounded-full border flex items-center gap-1.5 text-[13px] leading-[18px] font-medium cursor-pointer transition-colors ${
                  on ? 'border-mc-primary bg-mc-primary-tint text-mc-primary' : 'border-mc-line-strong bg-white text-mc-ink-2 active:bg-mc-page'
                }`}
              >
                {on && <Check className="w-3.5 h-3.5 -ml-0.5 stroke-[2.6]" aria-hidden="true" />}
                {x.label}
                {x.count >= 0 && (
                  <span className={`min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center text-[11px] font-semibold tabular-nums ${on ? 'bg-mc-primary text-white' : 'bg-mc-page text-mc-muted'}`}>
                    {x.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {hidden > 0 && (
        <button type="button" onClick={() => setAll(true)} className="mt-1.5 min-h-9 text-[13px] font-semibold text-mc-primary cursor-pointer">
          Show {hidden} more
        </button>
      )}
      {term && !found.length && <p className="py-1 text-[13px] text-mc-muted">No matches.</p>}
      {children}
    </fieldset>
  );
};
