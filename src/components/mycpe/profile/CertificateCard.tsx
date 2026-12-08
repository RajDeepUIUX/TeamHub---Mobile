import React from 'react';
import { Award, BookOpen, Building2, CalendarDays, ChevronRight, CircleAlert, CircleCheck, ClipboardList, Clock3, Download, FileCheck2, Layers, Loader2, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { formatDate, plural } from '../certificates/certModel';
import { McCheckBox } from '../common/McUi';
import { CertSource, CertStatus, creditText, CreditCertificate, qualificationTotals, Reporting, STATUS_LABEL } from './creditData';

export const dateText = (dates: string[]) => (dates.length > 1 ? `${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}` : formatDate(dates[0] ?? ''));
export const whenText = (c: CreditCertificate) => `${c.status === 'evaluation' ? 'Finished' : 'Completed'} ${dateText(c.dates)}`;

/** Firm-issued and imported say where they came from; MYCPE ONE is the default and says nothing */
export const SourcePill: React.FC<{ source: CertSource }> = ({ source }) =>
  source === 'mycpe' ? null : source === 'firm' ? (
    <span className="inline-flex items-center gap-1 h-5 px-2 rounded-full bg-[#F0FDF9] border border-[#99F6E0] text-[10.5px] font-semibold text-[#107569] whitespace-nowrap">
      <Building2 className="w-3 h-3" aria-hidden="true" />
      Firm-Issued Certificate
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 h-5 px-2 rounded-full bg-mc-primary-tint border border-[#DAD5F9] text-[10.5px] font-semibold text-mc-primary whitespace-nowrap">
      <FileCheck2 className="w-3 h-3" aria-hidden="true" />
      Imported Certificate
    </span>
  );

/** On a card, where it came from sits on the top border: a solid tag, half above the edge */
export const SourceTag: React.FC<{ source: CertSource }> = ({ source }) =>
  source === 'mycpe' ? null : (
    <span
      className={`absolute -top-2.5 left-4 z-[1] inline-flex items-center gap-1 h-5 px-2 rounded-md text-[10.5px] font-semibold text-white whitespace-nowrap shadow-[0_1px_2px_rgba(16,24,40,0.12)] ${
        source === 'firm' ? 'bg-[#0E9384]' : 'bg-mc-primary'
      }`}
    >
      {source === 'firm' ? <Building2 className="w-3 h-3" aria-hidden="true" /> : <FileCheck2 className="w-3 h-3" aria-hidden="true" />}
      {source === 'firm' ? 'Firm-Issued Certificate' : 'Imported Certificate'}
    </span>
  );

/** Small round icon action in a card's footer */
const FooterIcon: React.FC<{ label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }> = ({ label, onClick, danger, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center cursor-pointer ${danger ? 'text-[#D92D20] active:bg-[#FEF3F2]' : 'text-mc-text active:bg-mc-page'}`}
  >
    {children}
  </button>
);

export const StatusChip: React.FC<{ status: CertStatus }> = ({ status }) =>
  status === 'completed' ? (
    <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-[#ECFDF3] border border-[#D1FADF] text-xs font-semibold text-[#067647] whitespace-nowrap">
      <CircleCheck className="w-3.5 h-3.5" aria-hidden="true" />
      {STATUS_LABEL.completed}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-[#FFFAEB] border border-[#FEF0C7] text-xs font-semibold text-[#B54708] whitespace-nowrap">
      <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
      {STATUS_LABEL.evaluation}
    </span>
  );

export const reportingText = (r: Reporting) =>
  r.state === 'reported' ? `Reported to ${r.body}` : r.state === 'failed' ? 'IRS Reporting Failed' : 'Resubmitted to IRS · Awaiting confirmation';

/** Reporting sits apart from completion: a failure is a tappable row; the others are quiet */
export const ReportingRow: React.FC<{ reporting: Reporting; onFix: () => void; compact?: boolean }> = ({ reporting: r, onFix, compact }) =>
  r.state === 'failed' ? (
    <button
      type="button"
      onClick={onFix}
      aria-haspopup="dialog"
      className={`w-full flex items-center gap-1.5 text-left cursor-pointer active:bg-[#FEE4E2] bg-[#FEF3F2] text-[#B42318] ${compact ? 'min-h-10 px-3 rounded-lg' : 'min-h-11 px-4'}`}
    >
      <CircleAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="flex-1 text-[12px] leading-[18px] font-semibold">IRS Reporting Failed</span>
      <span className="flex items-center text-[12px] font-semibold">
        Fix Details
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </span>
    </button>
  ) : (
    <p className={`flex items-center gap-1.5 text-[12px] leading-[18px] ${compact ? '' : 'min-h-10 px-4'} ${r.state === 'reported' ? 'text-mc-text' : 'text-[#B54708]'}`}>
      {r.state === 'reported' ? <ShieldCheck className="w-4 h-4 shrink-0 text-[#079455]" aria-hidden="true" /> : <Clock3 className="w-4 h-4 shrink-0" aria-hidden="true" />}
      {reportingText(r)}
    </p>
  );

interface CardProps {
  certificate: CreditCertificate;
  /** Selection mode: the checkbox takes over from opening and the actions */
  selecting: boolean;
  selected: boolean;
  downloading: boolean;
  onOpen: (focus?: 'sessions') => void;
  onToggle: () => void;
  /** Imported only: the learner's own entry, so they can change or remove it */
  onEdit: () => void;
  onDelete: () => void;
  onDownload: () => void;
  onComplete: () => void;
  onFixReporting: () => void;
}

/** One card for every source; only what the certificate has is shown */
export const CertificateCard: React.FC<CardProps> = ({ certificate: c, selecting, selected, downloading, onOpen, onToggle, onEdit, onDelete, onDownload, onComplete, onFixReporting }) => {
  const eligible = c.status === 'completed';
  const imported = c.source === 'imported';
  const totals = c.credits === undefined && !c.sessions.length ? qualificationTotals(c) : [];
  const learningLine = [c.sessions.length ? null : c.subjects.join(', '), c.delivery, c.learning].filter(Boolean).join(' · ');

  return (
    <li className="relative">
      <SourceTag source={c.source} />
      <div
      className={`rounded-2xl border overflow-hidden transition-colors shadow-[0_1px_2px_rgba(16,24,40,0.04),0_4px_12px_-4px_rgba(16,24,40,0.06)] ${
        selecting && selected ? 'border-mc-primary bg-[#FAF9FF] ring-1 ring-mc-primary' : 'border-[#E4E7EC] bg-white'
      } ${selecting && !eligible ? 'opacity-55' : ''}`}
    >
      <div className="flex">
        {selecting && (
          <button
            type="button"
            role="checkbox"
            aria-checked={selected}
            aria-disabled={!eligible}
            aria-label={eligible ? `Select ${c.title}` : `${c.title}, not available for download`}
            onClick={() => eligible && onToggle()}
            className={`pl-4 pr-0.5 pt-4 flex items-start ${eligible ? 'cursor-pointer' : 'cursor-not-allowed'}`}
          >
            <McCheckBox checked={selected} />
          </button>
        )}
        <div className="flex-1 min-w-0">
          <button
            type="button"
            aria-haspopup={selecting ? undefined : 'dialog'}
            onClick={() => (selecting ? eligible && onToggle() : onOpen())}
            className={`w-full pl-4 pr-3 pb-3.5 flex items-start gap-2 text-left cursor-pointer ${c.source === 'mycpe' ? 'pt-4' : 'pt-5'} ${selecting ? '' : 'active:bg-[#FCFCFD]'}`}
          >
            <span className="flex-1 min-w-0">
              <span className="block text-base leading-[22px] font-semibold text-mc-ink [overflow-wrap:anywhere]">{c.title}</span>
              {learningLine && (
                <span className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-[18px] text-mc-text">
                  <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#98A2B3]" aria-hidden="true" />
                  <span className="min-w-0">{learningLine}</span>
                </span>
              )}
              <span className="mt-1 flex items-start gap-1.5 text-[12px] leading-[18px] text-mc-text">
                <CalendarDays className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#98A2B3]" aria-hidden="true" />
                <span className="min-w-0">{whenText(c)}</span>
              </span>
              {(c.credits !== undefined || totals.length > 0) && (
                <span className="mt-3 flex flex-wrap gap-1.5">
                  {c.credits !== undefined ? (
                    <CreditBadge text={creditText(c.credits)} strong />
                  ) : (
                    <>
                      {totals.slice(0, 2).map((t) => (
                        <CreditBadge key={t.qualification} label={t.qualification} text={creditText(t.credits)} />
                      ))}
                      {totals.length > 2 && (
                        <span className="h-7 px-2.5 rounded-lg flex items-center text-xs font-semibold text-mc-primary">+{plural(totals.length - 2, 'more qualification')}</span>
                      )}
                    </>
                  )}
                </span>
              )}
            </span>
            {!selecting && <ChevronRight className="w-5 h-5 mt-0.5 shrink-0 stroke-[1.8] text-[#98A2B3]" aria-hidden="true" />}
          </button>
          {c.sessions.length > 0 && (
            <button
              type="button"
              aria-haspopup={selecting ? undefined : 'dialog'}
              onClick={() => (selecting ? eligible && onToggle() : onOpen('sessions'))}
              className="w-[calc(100%-32px)] mx-4 mb-3.5 h-11 pl-1.5 pr-3 rounded-xl bg-linear-to-r from-mc-primary-tint to-[#FAF9FF] flex items-center gap-2.5 text-left cursor-pointer active:from-mc-primary-soft"
            >
              <span className="w-8 h-8 rounded-lg bg-white text-mc-primary flex items-center justify-center shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
                <Layers className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="flex-1 text-[12px] font-semibold text-mc-ink-2">{plural(c.sessions.length, 'Course Session')}</span>
              <span className="text-xs font-semibold text-mc-primary">View</span>
              <ChevronRight className="w-4 h-4 -ml-1.5 shrink-0 text-mc-primary" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-2 border-t border-[#F2F4F7] bg-[#FCFCFD]">
        <StatusChip status={c.status} />
        {selecting ? (
          !eligible && <span className="text-xs text-mc-muted">Not available for download</span>
        ) : (
          <span className="flex items-center gap-1">
            {eligible && (
              <button
                type="button"
                onClick={onDownload}
                disabled={downloading}
                aria-busy={downloading}
                aria-label={downloading ? `Downloading ${c.title}` : `Download ${c.title}`}
                className="w-9 h-9 shrink-0 rounded-full bg-mc-primary-tint flex items-center justify-center text-mc-primary cursor-pointer active:bg-mc-primary-soft disabled:cursor-default"
              >
                {downloading ? <Loader2 className="w-[18px] h-[18px] animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Download className="w-[18px] h-[18px]" aria-hidden="true" />}
              </button>
            )}
            {imported && (
              <>
                <FooterIcon label={`Edit ${c.title}`} onClick={onEdit}>
                  <Pencil className="w-[18px] h-[18px]" aria-hidden="true" />
                </FooterIcon>
                <FooterIcon label={`Delete ${c.title}`} onClick={onDelete} danger>
                  <Trash2 className="w-[18px] h-[18px]" aria-hidden="true" />
                </FooterIcon>
              </>
            )}
            {!eligible && (
              <button type="button" onClick={onComplete} className="h-9 px-4 rounded-full bg-mc-primary text-white text-[12px] font-semibold shadow-[0_2px_6px_-2px_rgba(113,98,234,0.6)] cursor-pointer active:opacity-90">
                Complete Now
              </button>
            )}
          </span>
        )}
      </div>
      {c.reporting && (
        <div className="border-t border-[#F2F4F7]">
          <ReportingRow reporting={c.reporting} onFix={onFixReporting} />
        </div>
      )}
      </div>
    </li>
  );
};

/** Credits: the certificate's own value stands out; per qualification it names the qualification */
const CreditBadge: React.FC<{ label?: string; text: string; strong?: boolean }> = ({ label, text, strong }) => (
  <span
    className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs whitespace-nowrap ${
      strong ? 'bg-mc-primary-tint text-mc-primary font-semibold' : 'bg-[#F8F7FE] border border-[#E6E2FB] text-mc-ink-2'
    }`}
  >
    <Award className={`w-3.5 h-3.5 ${strong ? '' : 'text-mc-primary'}`} aria-hidden="true" />
    {label && <span className="font-medium text-mc-text">{label}</span>}
    <span className="font-semibold">{text}</span>
  </span>
);

/** Listing refresh: placeholders the size of a card */
export const CardSkeleton: React.FC = () => (
  <li className="rounded-xl border border-mc-line bg-white overflow-hidden" aria-hidden="true">
    <div className="px-3.5 pt-3.5 pb-3 space-y-2 animate-pulse motion-reduce:animate-none">
      <div className="h-4 w-4/5 rounded bg-mc-line" />
      <div className="h-3 w-3/5 rounded bg-mc-line" />
      <div className="h-3 w-2/5 rounded bg-mc-line" />
    </div>
    <div className="h-12 px-3.5 flex items-center justify-between border-t border-mc-line animate-pulse motion-reduce:animate-none">
      <div className="h-5 w-24 rounded bg-mc-line" />
      <div className="h-5 w-20 rounded bg-mc-line" />
    </div>
  </li>
);
