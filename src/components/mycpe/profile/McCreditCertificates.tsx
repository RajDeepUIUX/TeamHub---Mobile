import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Download, FileText, Mail, Pencil, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { CertificateIcon, NoCertificatesArt } from '../common/McIcons';
import { McPageHeader } from '../common/McPage';
import { BottomSheet } from '../../common/BottomSheet';
import { plural } from '../certificates/certModel';
import { CertificateViewer } from '../certificates/CertificateViewer';
import { McConfirm, McConfirmSheet, McSheetHandle, McSheetHeader } from '../certificates/McFormControls';
import { CardSkeleton, CertificateCard } from './CertificateCard';
import { CertificateDetails } from './CertificateDetails';
import { appliedChips, filterCount, Filters, FilterSheet, matches, matchesQuery, NO_FILTERS } from './CertificateFilters';
import { ActionSheet, DownloadSheet, IrsDetails, IrsFixSheet, McToast, McToastData, SheetAction } from './CertificateSheets';
import { CreditCertificate, CreditSession } from './creditData';

const OPTIONS = [
  { title: 'Upload & Auto-Fill with AI', text: 'Upload or capture your certificates. AI extracts available details for your review.', icon: CertificateIcon, recommended: true },
  { title: 'Add Certificate Manually', text: 'Enter certificate details, qualifications and credits manually.', icon: Pencil },
  { title: 'Forward by email', text: "Forward your certificate to your private MY-CPE inbox and we'll add it automatically.", icon: Mail },
];

interface Props {
  certificates: CreditCertificate[];
  /** The top page: anything opened from here (session edit) comes back to its details */
  active: boolean;
  account: { firstName: string; lastName: string };
  /** Feedback from screens opened from here (saved, deleted, evaluation done) */
  notice: McToastData | null;
  onBack: () => void;
  onOpen: (title: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onEditSession: (id: string, sessionId: string) => void;
  onDeleteSession: (id: string, sessionId: string) => void;
  onComplete: (id: string) => void;
  /** Error message, or null once the IRS resubmission was accepted */
  onResubmitIrs: (id: string, d: IrsDetails) => Promise<string | null>;
}

/**
 * MYCPE ONE, firm-issued and imported certificates in one list: search, filters, details, downloads and bulk selection.
 * With none at all (first visit): the ways to add one.
 */
export const McCreditCertificates: React.FC<Props> = (p) => {
  const [adding, setAdding] = useState(false);
  const listed = p.certificates.length > 0;

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader
        title="Credit Certificates"
        onBack={p.onBack}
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
        <CertificateList {...p} onAdd={() => setAdding(true)} />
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
            <AddOptions onOpen={p.onOpen} />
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
              p.onOpen(title);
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

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
// Demo: this one's download fails the first time, to show Retry
const failsOnce = new Set(['mycpe-estate']);

const CertificateList: React.FC<Props & { onAdd: () => void }> = (p) => {
  const { certificates } = p;
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtering, setFiltering] = useState(false);
  const [viewing, setViewing] = useState<{ id: string; focus?: 'sessions' } | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [sessionMenu, setSessionMenu] = useState<{ id: string; session: CreditSession; index: number } | null>(null);
  const [confirm, setConfirm] = useState<McConfirm | null>(null);
  const [choosing, setChoosing] = useState<string | null>(null);
  const [fixing, setFixing] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<string[]>([]);
  const [toast, setToast] = useState<McToastData | null>(null);
  const reopen = useRef<string | null>(null);
  const toastSeq = useRef(0);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 650);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (p.notice) setToast(p.notice);
  }, [p.notice]);
  // Back from editing a session: its certificate's details again
  useEffect(() => {
    if (!p.active || !reopen.current) return;
    const id = reopen.current;
    reopen.current = null;
    const t = window.setTimeout(() => setViewing({ id, focus: 'sessions' }), 250);
    return () => window.clearTimeout(t);
  }, [p.active]);

  const say = (text: string, tone: McToastData['tone'], action?: McToastData['action']) => setToast({ id: ++toastSeq.current, text, tone, action });
  const find = (id: string | null | undefined) => certificates.find((c) => c.id === id) ?? null;

  const shown = certificates.filter((c) => matchesQuery(c, query) && matches(c, filters)).sort((a, b) => (b.dates.at(-1) ?? '').localeCompare(a.dates.at(-1) ?? ''));
  const count = filterCount(filters);
  const chips = appliedChips(filters);
  const eligible = shown.filter((c) => c.status === 'completed');
  const picked = selected.filter((id) => eligible.some((c) => c.id === id));
  const allPicked = eligible.length > 0 && picked.length === eligible.length;

  /* --------------------------------- Downloads --------------------------------- */

  const run = async (key: string, progress: string, done: string, fail?: boolean, retry?: () => void) => {
    // One at a time for the same thing
    if (busy.includes(key)) return;
    setBusy((b) => [...b, key]);
    say(progress, 'progress');
    await wait(1300);
    setBusy((b) => b.filter((x) => x !== key));
    if (fail) return say("Couldn't download. Check your connection and try again.", 'error', retry && { label: 'Retry', onClick: retry });
    say(done, 'success');
  };
  const download = (c: CreditCertificate, qualification?: string) => {
    if (c.downloads.length > 1 && !qualification) return setChoosing(c.id);
    setChoosing(null);
    const fail = failsOnce.delete(c.id);
    const file = c.imported?.file;
    void run(c.id, 'Downloading certificate…', 'Certificate downloaded.', fail, () => download(c, qualification)).then(() => {
      // The learner's own upload, when this session still has it
      if (!fail && file?.blob) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file.blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
    });
  };
  const bulk = (kind: 'zip' | 'report') =>
    kind === 'zip'
      ? run('zip', `Preparing ${plural(picked.length, 'certificate')} (ZIP)…`, `${plural(picked.length, 'certificate')} downloaded as a ZIP file.`)
      : run('report', 'Preparing your certificate report…', 'Certificate report downloaded.');

  /* ---------------------------------- Actions ---------------------------------- */

  const menuFor = find(menu);
  const actions: SheetAction[] = menuFor
    ? [
        {
          label: 'Edit Certificate',
          icon: Pencil,
          onSelect: () => {
            setMenu(null);
            p.onEdit(menuFor.id);
          },
        },
        {
          label: 'Delete Certificate',
          icon: Trash2,
          danger: true,
          onSelect: () => {
            setMenu(null);
            const conference = menuFor.sessions.length > 0;
            setConfirm({
              title: 'Delete this certificate?',
              text: conference
                ? `“${menuFor.title}” and all its sessions and associated credits will be removed from your Credit Certificates. This can't be undone.`
                : `“${menuFor.title}” and its credits will be removed from your Credit Certificates. This can't be undone.`,
              confirmLabel: conference ? 'Delete Certificate' : 'Delete',
              onConfirm: () => {
                setSelected((s) => s.filter((x) => x !== menuFor.id));
                p.onDelete(menuFor.id);
                say('Certificate deleted.', 'success');
              },
            });
          },
        },
      ]
    : [];
  const sessionActions: SheetAction[] = sessionMenu
    ? [
        {
          label: 'Edit Session',
          icon: Pencil,
          onSelect: () => {
            const { id, session } = sessionMenu;
            setSessionMenu(null);
            setViewing(null);
            reopen.current = id;
            p.onEditSession(id, session.id);
          },
        },
        {
          label: 'Delete Session',
          icon: Trash2,
          danger: true,
          onSelect: () => {
            const { id, session, index } = sessionMenu;
            const c = find(id);
            setSessionMenu(null);
            const name = session.name || `Session ${index + 1}`;
            const last = (c?.sessions.length ?? 0) <= 1;
            setConfirm({
              title: 'Delete this session?',
              text: last
                ? `“${name}” is the only session, so “${c?.title}” will be removed from your Credit Certificates. This can't be undone.`
                : `“${name}” and its associated credits will be removed from this conference certificate. Other sessions will remain unchanged.`,
              confirmLabel: 'Delete Session',
              onConfirm: () => {
                p.onDeleteSession(id, session.id);
                say(last ? 'Certificate deleted.' : 'Session deleted.', 'success');
              },
            });
          },
        },
      ]
    : [];

  const viewed = find(viewing?.id);
  const fixFor = find(fixing);
  const previewFile = find(previewing)?.imported?.file;
  const chooseFor = find(choosing);

  const cardProps = (c: CreditCertificate) => ({
    certificate: c,
    selecting,
    selected: selected.includes(c.id),
    downloading: busy.includes(c.id),
    onOpen: (focus?: 'sessions') => setViewing({ id: c.id, focus }),
    onToggle: () => setSelected((s) => (s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id])),
    onMenu: () => setMenu(c.id),
    onDownload: () => download(c),
    onComplete: () => p.onComplete(c.id),
    onFixReporting: () => setFixing(c.id),
  });

  return (
    <>
      <div className="shrink-0 px-4 pt-3 pb-3 bg-white border-b border-mc-line">
        <div className="flex items-center gap-2">
          <label className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-mc-line-strong bg-white flex items-center gap-2 focus-within:border-mc-primary">
            <Search className="w-[18px] h-[18px] shrink-0 text-mc-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by course or provider"
              aria-label="Search certificates"
              className="flex-1 min-w-0 bg-transparent outline-none text-[15px] text-mc-ink placeholder:text-mc-muted [&::-webkit-search-cancel-button]:hidden select-text"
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
        {chips.length > 0 && (
          <div className="mt-2.5 -mx-4 px-4 flex items-center gap-2 overflow-x-auto no-scrollbar" aria-label="Applied filters">
            {chips.map((x) => (
              <button
                key={x.key}
                type="button"
                onClick={() => setFilters(x.remove(filters))}
                aria-label={`Remove filter ${x.label}`}
                className="shrink-0 h-8 pl-3 pr-2 rounded-full border border-mc-primary bg-mc-primary-tint flex items-center gap-1 text-[13px] font-medium text-mc-primary whitespace-nowrap cursor-pointer active:bg-mc-primary-soft"
              >
                {x.label}
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ))}
            <button type="button" onClick={() => setFilters({ ...NO_FILTERS, hideNull: filters.hideNull })} className="shrink-0 h-8 px-1 text-[13px] font-semibold text-mc-primary whitespace-nowrap cursor-pointer">
              Clear All
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-2" style={{ paddingBottom: selecting ? 24 : 'calc(var(--safe-bottom) + 24px)' }}>
        {!loading && shown.length > 0 && (
          // While selecting, the count and Select All stay pinned on top as the list scrolls
          <div
            className={`mb-2 min-h-10 flex items-center justify-between gap-3 ${
              selecting ? 'sticky -top-2 z-10 -mx-4 -mt-2 px-4 pt-2 pb-1 bg-[#F7F7FB] shadow-[0_6px_10px_-10px_rgba(16,24,40,0.35)]' : ''
            }`}
          >
            {selecting ? (
              <>
                <span className="flex items-center gap-1">
                  <button type="button" onClick={() => { setSelecting(false); setSelected([]); }} aria-label="Exit selection" className="-ml-2 w-10 h-10 flex items-center justify-center text-mc-text cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                  <span className="text-[13px] leading-5 font-semibold text-mc-ink-2" aria-live="polite">
                    {picked.length} of {eligible.length} selected
                  </span>
                </span>
                <button
                  type="button"
                  disabled={!eligible.length}
                  onClick={() => setSelected(allPicked ? [] : eligible.map((c) => c.id))}
                  className="h-10 -mr-1 px-1 text-[13px] font-semibold text-mc-primary cursor-pointer disabled:text-mc-muted"
                >
                  {allPicked ? 'Deselect All' : `Select All (${eligible.length})`}
                </button>
              </>
            ) : (
              <>
                <p className="text-[13px] leading-5 font-semibold text-mc-text">{plural(shown.length, 'certificate')}</p>
                <button type="button" onClick={() => setSelecting(true)} className="h-10 -mr-1 px-1 text-[13px] font-semibold text-mc-primary cursor-pointer">
                  Select
                </button>
              </>
            )}
          </div>
        )}

        {loading ? (
          <ul className="pt-2 space-y-3" aria-label="Loading certificates">
            {[0, 1, 2].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </ul>
        ) : shown.length ? (
          <ul className="space-y-3">
            {shown.map((c) => (
              <CertificateCard key={c.id} {...cardProps(c)} />
            ))}
          </ul>
        ) : count > 0 ? (
          <div className="pt-12 text-center">
            <p className="text-base leading-6 font-semibold text-mc-ink-2">No certificates match your filters.</p>
            <button
              type="button"
              onClick={() => setFilters({ ...NO_FILTERS, hideNull: filters.hideNull })}
              className="mt-4 h-11 px-5 rounded-xl border border-mc-primary text-[15px] font-semibold text-mc-primary cursor-pointer active:bg-mc-primary-tint"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="pt-12 text-center">
            <p className="text-base leading-6 font-semibold text-mc-ink-2">No certificates found.</p>
            <p className="mt-1 text-sm leading-5 text-mc-muted">Try searching with a different course or provider name.</p>
          </div>
        )}
      </div>

      {selecting && (
        <footer data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line space-y-2" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
          <button
            type="button"
            disabled={!picked.length || busy.includes('zip')}
            onClick={() => void bulk('zip')}
            className="w-full h-12 rounded-xl bg-mc-primary text-white text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer active:opacity-90 disabled:bg-mc-primary-soft disabled:text-white disabled:cursor-default"
          >
            <Download className="w-5 h-5" aria-hidden="true" />
            {picked.length ? `Download ${plural(picked.length, 'Certificate')} (ZIP)` : 'Download Certificates (ZIP)'}
          </button>
          <button
            type="button"
            disabled={!picked.length || busy.includes('report')}
            onClick={() => void bulk('report')}
            className="w-full h-12 rounded-xl border border-mc-primary text-mc-primary text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-tint disabled:border-mc-line-strong disabled:text-mc-muted disabled:cursor-default"
          >
            <FileText className="w-5 h-5" aria-hidden="true" />
            Download Report
          </button>
        </footer>
      )}

      <FilterSheet open={filtering} value={filters} certificates={certificates} query={query} onApply={(f) => { setFilters(f); setFiltering(false); }} onClose={() => setFiltering(false)} />
      <CertificateDetails
        certificate={viewed}
        focus={viewing?.focus}
        downloading={viewed ? busy.includes(viewed.id) : false}
        onClose={() => setViewing(null)}
        onDownload={() => viewed && download(viewed)}
        onComplete={() => {
          if (!viewed) return;
          setViewing(null);
          p.onComplete(viewed.id);
        }}
        onFixReporting={() => viewed && setFixing(viewed.id)}
        onPreview={() => {
          if (!viewed) return;
          setViewing(null);
          setPreviewing(viewed.id);
        }}
        onSessionMenu={(session, index) => viewed && setSessionMenu({ id: viewed.id, session, index })}
      />
      <ActionSheet open={menuFor !== null} eyebrow="Certificate" title={menuFor?.title ?? ''} actions={actions} onClose={() => setMenu(null)} />
      <ActionSheet
        open={sessionMenu !== null}
        eyebrow={sessionMenu ? `Session ${sessionMenu.index + 1} · ${find(sessionMenu.id)?.title ?? ''}` : ''}
        title={sessionMenu?.session.name || `Session ${(sessionMenu?.index ?? 0) + 1}`}
        actions={sessionActions}
        onClose={() => setSessionMenu(null)}
      />
      <DownloadSheet
        open={chooseFor !== null}
        title={chooseFor?.title ?? ''}
        qualifications={chooseFor?.downloads ?? []}
        busy={null}
        onPick={(q) => chooseFor && download(chooseFor, q)}
        onClose={() => setChoosing(null)}
      />
      <IrsFixSheet
        open={fixFor !== null && fixFor.reporting?.state === 'failed'}
        initial={{ firstName: p.account.firstName, lastName: p.account.lastName, ptin: fixFor?.reporting && 'ptin' in fixFor.reporting ? fixFor.reporting.ptin : '' }}
        onClose={() => setFixing(null)}
        onSubmit={async (d) => {
          if (!fixFor) return null;
          const error = await p.onResubmitIrs(fixFor.id, d);
          if (!error) {
            setFixing(null);
            say("Details sent to the IRS. We'll update the reporting status once the IRS confirms.", 'success');
          }
          return error;
        }}
      />
      <McConfirmSheet confirm={confirm} onClose={() => setConfirm(null)} />
      {previewFile && (
        <CertificateViewer
          file={previewFile}
          onClose={() => {
            const id = previewing;
            setPreviewing(null);
            if (id) setViewing({ id });
          }}
        />
      )}
      <McToast toast={toast} onDone={() => setToast(null)} />
    </>
  );
};
