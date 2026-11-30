import React from 'react';
import { BookOpen, Building2, CalendarDays, ChevronRight, CircleAlert, CircleCheck, ClipboardList, Clock3, Download, FileCheck2, Layers, Loader2, MoreVertical, ShieldCheck } from 'lucide-react';
import { formatDate, plural } from '../certificates/certModel';
import { McCheckBox } from '../common/McUi';
import { CertSource, CertStatus, creditText, CreditCertificate, qualificationTotals, Reporting, STATUS_LABEL } from './creditData';

export const dateText = (dates: string[]) => (dates.length > 1 ? `${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}` : formatDate(dates[0] ?? ''));
export const whenText = (c: CreditCertificate) => `${c.status === 'evaluation' ? 'Finished' : 'Completed'} ${dateText(c.dates)}`;

/** Firm-issued and imported say where they came from; MYCPE ONE is the default and says nothing */
export const SourcePill: React.FC<{ source: CertSource }> = ({ source }) =>
  source === 'mycpe' ? null : source === 'firm' ? (
    <span className="inline-flex items-center gap-1 h-5 px-2 rounded-full bg-[#F0FDF9] border border-[#99F6E0] text-[11px] font-semibold text-[#107569] whitespace-nowrap">
      <Building2 className="w-3 h-3" aria-hidden="true" />
      Firm-Issued Certificate
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 h-5 px-2 rounded-full bg-mc-primary-tint border border-[#DAD5F9] text-[11px] font-semibold text-mc-primary whitespace-nowrap">
      <FileCheck2 className="w-3 h-3" aria-hidden="true" />
      Imported Certificate
    </span>
  );

export const StatusChip: React.FC<{ status: CertStatus }> = ({ status }) =>
  status === 'completed' ? (
    <span className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-[#ECFDF3] text-xs font-semibold text-[#067647] whitespace-nowrap">
      <CircleCheck className="w-3.5 h-3.5" aria-hidden="true" />
      {STATUS_LABEL.completed}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-[#FFFAEB] text-xs font-semibold text-[#B54708] whitespace-nowrap">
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
      className={`w-full flex items-center gap-1.5 text-left cursor-pointer active:bg-[#FEE4E2] bg-[#FEF3F2] text-[#B42318] ${compact ? 'min-h-10 px-3 rounded-lg' : 'min-h-10 px-3.5'}`}
    >
      <CircleAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="flex-1 text-[13px] leading-[18px] font-semibold">IRS Reporting Failed</span>
      <span className="flex items-center text-[13px] font-semibold">
        Fix Details
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </span>
    </button>
  ) : (
    <p className={`flex items-center gap-1.5 text-[13px] leading-[18px] ${compact ? '' : 'min-h-9 px-3.5'} ${r.state === 'reported' ? 'text-mc-text' : 'text-[#B54708]'}`}>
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
  onMenu: () => void;
  onDownload: () => void;
  onComplete: () => void;
  onFixReporting: () => void;
}

/** One card for every source; only what the certificate has is shown */
export const CertificateCard: React.FC<CardProps> = ({ certificate: c, selecting, selected, downloading, onOpen, onToggle, onMenu, onDownload, onComplete, onFixReporting }) => {
  const eligible = c.status === 'completed';
  const imported = c.source === 'imported';
  const totals = c.credits === undefined && !c.sessions.length ? qualificationTotals(c) : [];
  const learningLine = [c.sessions.length ? null : c.subjects.join(', '), c.delivery, c.learning].filter(Boolean).join(' · ');

  return (
    <li
      className={`rounded-xl border overflow-hidden transition-colors ${selecting && selected ? 'border-mc-primary bg-[#F8F7FE]' : 'border-mc-line-strong bg-white'} ${selecting && !eligible ? 'opacity-60' : ''}`}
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
            className={`pl-3.5 pr-1 pt-3 flex items-start ${eligible ? 'cursor-pointer' : 'cursor-not-allowed'}`}
          >
            <McCheckBox checked={selected} />
          </button>
        )}
        <div className="flex-1 min-w-0">
          {c.source !== 'mycpe' && (
            <div className="pl-3.5 pr-1 pt-2 flex items-center gap-2 min-h-9">
              <span className="flex-1 min-w-0">
                <SourcePill source={c.source} />
              </span>
              {imported && !selecting && (
                <button type="button" onClick={onMenu} aria-haspopup="dialog" aria-label={`Actions for ${c.title}`} className="w-10 h-9 -my-1 flex items-center justify-center text-mc-text rounded-lg cursor-pointer active:bg-mc-page">
                  <MoreVertical className="w-5 h-5" />
                </button>
              )}
            </div>
          )}
          <button
            type="button"
            aria-haspopup={selecting ? undefined : 'dialog'}
            onClick={() => (selecting ? eligible && onToggle() : onOpen())}
            className={`w-full pl-3.5 pr-2.5 pb-3 flex items-start gap-1.5 text-left cursor-pointer ${c.source === 'mycpe' ? 'pt-3' : 'pt-1.5'} ${selecting ? '' : 'active:bg-mc-page'}`}
          >
            <span className="flex-1 min-w-0">
              <span className="flex items-start gap-3">
                <span className="flex-1 min-w-0 text-[15px] leading-5 font-semibold text-mc-ink-2 [overflow-wrap:anywhere]">{c.title}</span>
                {c.credits !== undefined && <span className="shrink-0 pt-px text-[13px] leading-[18px] font-semibold text-mc-primary whitespace-nowrap">{creditText(c.credits)}</span>}
              </span>
              {learningLine && (
                <span className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-[18px] text-mc-text">
                  <BookOpen className="w-3.5 h-3.5 mt-0.5 shrink-0 text-mc-muted" aria-hidden="true" />
                  <span className="min-w-0">{learningLine}</span>
                </span>
              )}
              <span className="mt-1 flex items-start gap-1.5 text-[13px] leading-[18px] text-mc-text">
                <CalendarDays className="w-3.5 h-3.5 mt-0.5 shrink-0 text-mc-muted" aria-hidden="true" />
                <span className="min-w-0">{whenText(c)}</span>
              </span>
              {totals.length > 0 && (
                <span className="mt-2 block px-2.5 py-1.5 rounded-lg bg-[#F8F7FE] border border-[#E6E2FB]">
                  {totals.slice(0, 2).map((t) => (
                    <span key={t.qualification} className="flex justify-between gap-3 text-[13px] leading-5">
                      <span className="min-w-0 text-mc-text [overflow-wrap:anywhere]">{t.qualification}</span>
                      <span className="shrink-0 font-semibold text-mc-ink-2 tabular-nums">{creditText(t.credits)}</span>
                    </span>
                  ))}
                  {totals.length > 2 && <span className="block text-[13px] leading-5 font-semibold text-mc-primary">+{plural(totals.length - 2, 'more qualification')}</span>}
                </span>
              )}
            </span>
            {!selecting && <ChevronRight className="w-5 h-5 mt-px shrink-0 stroke-[1.8] text-[#98A2B3]" aria-hidden="true" />}
          </button>
          {c.sessions.length > 0 && (
            <button
              type="button"
              aria-haspopup={selecting ? undefined : 'dialog'}
              onClick={() => (selecting ? eligible && onToggle() : onOpen('sessions'))}
              className="w-[calc(100%-24px)] mx-3 mb-3 h-10 px-2.5 rounded-lg bg-[#F8F7FE] border border-[#E6E2FB] flex items-center gap-2 text-left cursor-pointer active:bg-mc-primary-tint"
            >
              <Layers className="w-4 h-4 shrink-0 text-mc-primary" aria-hidden="true" />
              <span className="flex-1 text-[13px] font-semibold text-mc-ink-2">{plural(c.sessions.length, 'Course Session')}</span>
              <ChevronRight className="w-4 h-4 shrink-0 text-mc-primary" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-12 px-3.5 py-2 flex items-center justify-between gap-2 border-t border-mc-line">
        <StatusChip status={c.status} />
        {selecting ? (
          !eligible && <span className="text-xs text-mc-muted">Not available for download</span>
        ) : eligible ? (
          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            aria-busy={downloading}
            className="-mr-2 h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-[13px] font-semibold text-mc-primary cursor-pointer active:bg-mc-primary-tint disabled:cursor-default"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Download className="w-4 h-4" aria-hidden="true" />}
            {downloading ? 'Downloading' : 'Download'}
          </button>
        ) : (
          <button type="button" onClick={onComplete} className="h-9 px-3.5 rounded-lg bg-mc-primary text-white text-[13px] font-semibold cursor-pointer active:opacity-90">
            Complete Now
          </button>
        )}
      </div>
      {c.reporting && (
        <div className="border-t border-mc-line">
          <ReportingRow reporting={c.reporting} onFix={onFixReporting} />
        </div>
      )}
    </li>
  );
};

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
