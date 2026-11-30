import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronRight, FileCheck2, Layers, Mail, MonitorPlay, Pencil, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { CertificateIcon, NoCertificatesArt } from '../common/McIcons';
import { McPageHeader } from '../common/McPage';
import { BottomSheet } from '../../common/BottomSheet';
import { formatCredits, formatDate, plural, SubmittedCertificate, today } from '../certificates/certModel';
import { McConfirmSheet, McSheetHandle, McSheetHeader } from '../certificates/McFormControls';

const OPTIONS = [
  { title: 'Upload & Auto-Fill with AI', text: "Snap or upload your certificate. We'll read the title, hours, and date for you.", icon: CertificateIcon, recommended: true },
  { title: 'Add Certificate Manually', text: 'Type in course name, No. of credits, and many more.', icon: Pencil },
  { title: 'Forward by email', text: "Forward your certificate to your private MY-CPE inbox and we'll add it automatically.", icon: Mail },
];

/** Completion date filter: how far back */
const PERIODS = [
  { id: 'all', label: 'Any time', days: 0 },
  { id: '30', label: 'Last 30 days', days: 30 },
  { id: '180', label: 'Last 6 months', days: 180 },
  { id: '365', label: 'Last 12 months', days: 365 },
] as const;
type PeriodId = (typeof PERIODS)[number]['id'];

interface Filters {
  qualifications: string[];
  delivery: string[];
  period: PeriodId;
}
const NO_FILTERS: Filters = { qualifications: [], delivery: [], period: 'all' };
const filterCount = (f: Filters) => f.qualifications.length + f.delivery.length + (f.period === 'all' ? 0 : 1);

/**
 * First visit (nothing added yet): empty state with the ways to add a certificate.
 * Once something is added: the list, with search and filters, and Add in the header for the same ways.
 */
export const McCreditCertificates: React.FC<{
  submitted: SubmittedCertificate[];
  onBack: () => void;
  onOpen: (title: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}> = ({ submitted, onBack, onOpen, onEdit, onDelete }) => {
  const [adding, setAdding] = useState(false);
  const listed = submitted.length > 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#FAFBFC]">
      <McPageHeader
        title="Credit Certificates"
        onBack={onBack}
        action={
          listed && (
            <button type="button" onClick={() => setAdding(true)} aria-haspopup="dialog" className="h-12 px-2 flex items-center gap-1 text-[15px] font-semibold text-mc-primary cursor-pointer active:opacity-70">
              <Plus className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
              Add
            </button>
          )
        }
      />
      {listed ? (
        <CertificateList certificates={submitted} onEdit={onEdit} onDelete={onDelete} />
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-[30px]" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
          <NoCertificatesArt className="w-[136px] h-[124px] mx-auto" />
          <h2 className="mt-7 text-center text-2xl leading-8 font-semibold text-[#2A3343]">You don’t have any certificates available yet.</h2>
          <p className="mt-4 text-center text-sm leading-5 font-medium text-[#98A2B3]">
            Complete your courses to earn certificates
            <br />
            that will be available for download here. Keep learning and achieve your goals!
          </p>
          <div className="mt-9">
            <AddOptions onOpen={onOpen} />
          </div>
        </div>
      )}

      <BottomSheet isOpen={adding} onClose={() => setAdding(false)} maxHeight="max-h-[92%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <McSheetHeader title="Add Certificate" onClose={() => setAdding(false)} />
        <div className="px-4 pt-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
          <AddOptions
            onOpen={(title) => {
              setAdding(false);
              onOpen(title);
            }}
          />
        </div>
      </BottomSheet>
    </div>
  );
};

/** The three ways to add a certificate */
const AddOptions: React.FC<{ onOpen: (title: string) => void }> = ({ onOpen }) => (
  <div className="space-y-3">
    {OPTIONS.map(({ title, text, icon: Icon, recommended }) => (
      <button
        key={title}
        type="button"
        onClick={() => onOpen(title)}
        className={`relative w-full min-h-[84px] p-3.5 rounded-2xl border bg-white flex items-center gap-3.5 text-left shadow-[0_2px_8px_-2px_rgba(16,24,40,0.06)] transition-transform active:scale-[0.985] cursor-pointer ${
          recommended ? 'border-[#B8B0F5] bg-linear-to-r from-mc-primary-tint to-white' : 'border-mc-line'
        }`}
      >
        {/* Sits on the card's edge so all three cards keep the same layout */}
        {recommended && (
          <span className="absolute -top-2.5 left-4 h-5 px-2 rounded-full bg-[#FEF0C7] border border-[#FEDF89] flex items-center text-[10px] font-semibold tracking-[0.04em] text-[#93370D]">
            RECOMMENDED
          </span>
        )}
        <span className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${recommended ? 'bg-mc-primary text-white' : 'bg-mc-primary-tint text-mc-primary'}`}>
          <Icon className="w-[22px] h-[22px] stroke-[1.6]" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] leading-[22px] font-semibold text-mc-ink-2">{title}</span>
          <span className="mt-0.5 block text-[13px] leading-[18px] text-mc-muted">{text}</span>
        </span>
        <ChevronRight className="w-5 h-5 stroke-[1.8] text-[#98A2B3] shrink-0" />
      </button>
    ))}
  </div>
);

const daysAgo = (days: number) => {
  const d = new Date(`${today()}T00:00:00`);
  d.setDate(d.getDate() - days);
  return d.toLocaleDateString('en-CA');
};
const lastDate = (c: SubmittedCertificate) => c.dates[c.dates.length - 1] ?? '';

/** Search, filters and the certificates, latest completion first */
const CertificateList: React.FC<{ certificates: SubmittedCertificate[]; onEdit: (id: string) => void; onDelete: (id: string) => void }> = ({ certificates, onEdit, onDelete }) => {
  const [deleting, setDeleting] = useState<SubmittedCertificate | null>(null);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtering, setFiltering] = useState(false);
  const [viewing, setViewing] = useState<SubmittedCertificate | null>(null);

  const qualifications = useMemo(() => [...new Set(certificates.flatMap((c) => c.credits.map((q) => q.qualification)))].sort(), [certificates]);
  const deliveries = useMemo(() => [...new Set(certificates.map((c) => c.delivery).filter(Boolean))].sort(), [certificates]);

  const q = query.trim().toLowerCase();
  const period = PERIODS.find((p) => p.id === filters.period)!;
  const from = period.days ? daysAgo(period.days) : '';
  const shown = certificates
    .filter((c) => !q || c.title.toLowerCase().includes(q) || c.provider.toLowerCase().includes(q))
    .filter((c) => !filters.qualifications.length || c.credits.some((x) => filters.qualifications.includes(x.qualification)))
    .filter((c) => !filters.delivery.length || filters.delivery.includes(c.delivery))
    .filter((c) => !from || c.dates.some((d) => d >= from))
    .sort((a, b) => lastDate(b).localeCompare(lastDate(a)));
  const count = filterCount(filters);
  const narrowed = Boolean(q) || count > 0;

  return (
    <>
      <div className="shrink-0 px-4 pt-3 pb-3 flex items-center gap-2 bg-white border-b border-mc-line">
        <label className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-mc-line-strong bg-white flex items-center gap-2 focus-within:border-mc-primary">
          <Search className="w-[18px] h-[18px] shrink-0 text-mc-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by course or provider"
            aria-label="Search certificates"
            className="flex-1 min-w-0 bg-transparent outline-none text-[15px] text-mc-ink placeholder:text-mc-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="-mr-2 w-9 h-9 flex items-center justify-center text-mc-muted cursor-pointer" aria-label="Clear search">
              <X className="w-4 h-4" />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={() => setFiltering(true)}
          aria-haspopup="dialog"
          aria-label={count ? `Filters, ${count} applied` : 'Filters'}
          className={`relative w-11 h-11 shrink-0 rounded-xl border flex items-center justify-center cursor-pointer active:bg-mc-primary-tint ${
            count ? 'border-mc-primary bg-mc-primary-tint text-mc-primary' : 'border-mc-line-strong bg-white text-mc-text'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5 stroke-[1.8]" />
          {count > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-mc-primary text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">{count}</span>
          )}
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
        <div className="mb-2.5 min-h-8 flex items-center justify-between gap-3">
          <p className="text-[13px] leading-5 font-medium text-mc-muted">
            {narrowed ? `${shown.length} of ${plural(certificates.length, 'certificate')}` : plural(certificates.length, 'certificate')}
          </p>
          {narrowed && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilters(NO_FILTERS);
              }}
              className="h-8 -mr-1 px-1 text-[13px] font-semibold text-mc-primary cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>

        {shown.length ? (
          <ul className="space-y-3">
            {shown.map((c) => (
              <li key={c.id} className="rounded-xl border border-mc-line-strong bg-white overflow-hidden">
                <button type="button" aria-haspopup="dialog" onClick={() => setViewing(c)} className="w-full px-3.5 pt-3 pb-3 flex items-start gap-2 text-left cursor-pointer active:bg-mc-page">
                  <span className="flex-1 min-w-0">
                    <span className="inline-flex items-center gap-1 h-5 px-2 rounded-full bg-mc-primary-tint border border-[#DAD5F9] text-[11px] font-semibold text-mc-primary">
                      <FileCheck2 className="w-3 h-3" aria-hidden="true" />
                      Imported Certificate
                    </span>
                    <span className="mt-2 block text-[15px] leading-5 font-semibold text-mc-ink-2 line-clamp-2 [overflow-wrap:anywhere]">{c.title}</span>
                    <span className="mt-1.5 flex items-center gap-1.5 text-[13px] leading-[18px] text-mc-text">
                      <CalendarDays className="w-3.5 h-3.5 shrink-0 text-mc-muted" aria-hidden="true" />
                      <span className="truncate">Completed {dateText(c.dates)}</span>
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 text-[13px] leading-[18px] text-mc-text">
                      <MonitorPlay className="w-3.5 h-3.5 shrink-0 text-mc-muted" aria-hidden="true" />
                      <span className="truncate">{[c.delivery, c.learning].filter(Boolean).join(' · ')}</span>
                    </span>
                    {c.sessions.length > 0 && (
                      <span className="mt-1 flex items-center gap-1.5 text-[13px] leading-[18px] text-mc-text">
                        <Layers className="w-3.5 h-3.5 shrink-0 text-mc-muted" aria-hidden="true" />
                        {plural(c.sessions.length, 'Session')}
                      </span>
                    )}
                  </span>
                  <ChevronRight className="w-5 h-5 mt-7 shrink-0 stroke-[1.8] text-[#98A2B3]" aria-hidden="true" />
                </button>
                <div className="flex border-t border-mc-line">
                  <button
                    type="button"
                    onClick={() => onEdit(c.id)}
                    aria-label={`Edit ${c.title}`}
                    className="flex-1 h-11 flex items-center justify-center gap-1.5 text-[13px] font-semibold text-mc-primary cursor-pointer active:bg-mc-primary-tint"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                    Edit
                  </button>
                  <span className="w-px my-2.5 bg-mc-line" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setDeleting(c)}
                    aria-label={`Delete ${c.title}`}
                    className="flex-1 h-11 flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[#D92D20] cursor-pointer active:bg-[#FEF3F2]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="pt-10 text-center">
            <p className="text-base leading-6 font-semibold text-mc-ink-2">No certificates found</p>
            <p className="mt-1 text-sm leading-5 text-mc-muted">Try a different search or change the filters.</p>
          </div>
        )}
      </div>

      <FilterSheet
        open={filtering}
        value={filters}
        qualifications={qualifications}
        deliveries={deliveries}
        onApply={(f) => {
          setFilters(f);
          setFiltering(false);
        }}
        onClose={() => setFiltering(false)}
      />
      <SubmittedSheet certificate={viewing} onClose={() => setViewing(null)} />
      <McConfirmSheet
        confirm={
          deleting && {
            title: 'Delete this certificate?',
            text: `"${deleting.title}" and its credits will be removed from your Credit Certificates. This can't be undone.`,
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            onConfirm: () => onDelete(deleting.id),
          }
        }
        onClose={() => setDeleting(null)}
      />
    </>
  );
};

/** Filters are picked here and only applied with Apply */
const FilterSheet: React.FC<{
  open: boolean;
  value: Filters;
  qualifications: string[];
  deliveries: string[];
  onApply: (f: Filters) => void;
  onClose: () => void;
}> = ({ open, value, qualifications, deliveries, onApply, onClose }) => {
  const [draft, setDraft] = useState<Filters>(value);
  const [wasOpen, setWasOpen] = useState(open);
  // Starts from what's applied each time it opens
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(value);
  }
  const toggle = (key: 'qualifications' | 'delivery', item: string) =>
    setDraft((d) => ({ ...d, [key]: d[key].includes(item) ? d[key].filter((x) => x !== item) : [...d[key], item] }));

  return (
    <BottomSheet isOpen={open} onClose={onClose} maxHeight="max-h-[85%]" className="font-mc text-mc-ink">
      <McSheetHandle />
      <McSheetHeader title="Filters" onClose={onClose} />
      <div className="min-h-0 overflow-y-auto no-scrollbar px-4 pt-1 pb-4 space-y-5">
        <ChipGroup label="Date of Completion" items={PERIODS.map((p) => ({ id: p.id, label: p.label }))} selected={[draft.period]} onToggle={(id) => setDraft((d) => ({ ...d, period: id as PeriodId }))} />
        <ChipGroup label="Qualification" items={qualifications.map((x) => ({ id: x, label: x }))} selected={draft.qualifications} onToggle={(x) => toggle('qualifications', x)} />
        <ChipGroup label="Method of Delivery" items={deliveries.map((x) => ({ id: x, label: x }))} selected={draft.delivery} onToggle={(x) => toggle('delivery', x)} />
      </div>
      <div className="shrink-0 px-4 pt-3 flex gap-3 border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
        <button
          type="button"
          onClick={() => setDraft(NO_FILTERS)}
          disabled={filterCount(draft) === 0}
          className="flex-1 h-12 rounded-xl border border-mc-line-strong text-[15px] font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page disabled:text-mc-muted disabled:cursor-default"
        >
          Reset
        </button>
        <button type="button" onClick={() => onApply(draft)} className="flex-1 h-12 rounded-xl bg-mc-primary text-white text-[15px] font-semibold cursor-pointer active:opacity-90">
          Apply
        </button>
      </div>
    </BottomSheet>
  );
};

const ChipGroup: React.FC<{ label: string; items: { id: string; label: string }[]; selected: string[]; onToggle: (id: string) => void }> = ({ label, items, selected, onToggle }) =>
  items.length ? (
    <fieldset>
      <legend className="mb-2 text-sm leading-5 font-semibold text-mc-ink-2">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((x) => {
          const on = selected.includes(x.id);
          return (
            <button
              key={x.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(x.id)}
              className={`h-9 px-3.5 rounded-full border text-[13px] font-medium cursor-pointer transition-colors ${
                on ? 'border-mc-primary bg-mc-primary-tint text-mc-primary' : 'border-mc-line-strong bg-white text-mc-text active:bg-mc-page'
              }`}
            >
              {x.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  ) : null;

const dateText = (dates: string[]) => (dates.length > 1 ? `${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}` : formatDate(dates[0] ?? ''));

const CreditLines: React.FC<{ credits: { qualification: string; credits: number }[] }> = ({ credits }) => (
  <dl className="divide-y divide-[#E6E2FB] text-sm leading-5">
    {credits.map((q) => (
      <div key={q.qualification} className="py-2 flex justify-between gap-4">
        <dt className="min-w-0 text-mc-text">{q.qualification}</dt>
        <dd className="shrink-0 font-semibold text-mc-ink-2 tabular-nums">{formatCredits(q.credits)}</dd>
      </div>
    ))}
  </dl>
);

/** What was sent; a conference or event shows each session with its own credits */
const SubmittedSheet: React.FC<{ certificate: SubmittedCertificate | null; onClose: () => void }> = ({ certificate: c, onClose }) => (
  <BottomSheet isOpen={c !== null} onClose={onClose} maxHeight="max-h-[85%]" className="font-mc text-mc-ink">
    <McSheetHandle />
    <McSheetHeader title="Certificate Details" onClose={onClose} />
    {c && (
      <div className="min-h-0 overflow-y-auto no-scrollbar px-4" style={{ paddingBottom: 'calc(var(--safe-bottom) + 32px)' }}>
        <p className="text-base leading-[22px] font-semibold text-mc-ink">{c.title}</p>
        <dl className="mt-3 divide-y divide-mc-line border-y border-mc-line text-sm leading-5">
          {(
            [
              ['Status', 'Submitted'],
              ['Submitted on', formatDate(c.submittedOn)],
              ['Date of Completion', dateText(c.dates)],
              ['Method of Delivery', c.delivery],
              ['Learning Method', c.learning],
              ['Provider', c.provider],
              ['File', c.fileName],
            ] as [string, string | null][]
          )
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="py-2.5 flex justify-between gap-4">
                <dt className="shrink-0 text-mc-muted">{k}</dt>
                <dd className="min-w-0 text-right font-medium text-mc-ink-2 [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
        </dl>
        {c.sessions.length > 0 ? (
          <>
            <h3 className="mt-5 text-[15px] leading-5 font-semibold">Course Sessions ({c.sessions.length})</h3>
            <ul className="mt-2 space-y-2">
              {c.sessions.map((x, i) => (
                <li key={i} className="px-3 pt-2.5 pb-1 rounded-xl border border-[#DAD5F9] bg-[#F8F7FE]">
                  <p className="text-sm leading-5 font-semibold text-mc-ink-2">
                    Session {i + 1}
                    {x.name && ` – ${x.name}`}
                  </p>
                  <p className="text-xs leading-4 text-mc-muted">{formatDate(x.date)}</p>
                  <div className="mt-1.5 border-t border-[#E6E2FB]">
                    <CreditLines credits={x.credits} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h3 className="mt-5 text-[15px] leading-5 font-semibold">Credits</h3>
            <div className="mt-2 px-3 rounded-xl border border-[#DAD5F9] bg-[#F8F7FE]">
              <CreditLines credits={c.credits} />
            </div>
          </>
        )}
      </div>
    )}
  </BottomSheet>
);
