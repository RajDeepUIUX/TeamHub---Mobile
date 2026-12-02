import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, Eye, Loader2, MoreVertical } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { formatDate } from '../certificates/certModel';
import { McSheetHandle, McSheetHeader } from '../certificates/McFormControls';
import { dateText, ReportingRow, SourcePill } from './CertificateCard';
import { creditText, CreditCertificate, CreditSession, QualBreakdown, qualTotal, STATUS_LABEL } from './creditData';

/** Qualification first, its subject areas under it, credits on the right */
export const Breakdown: React.FC<{ groups: QualBreakdown[] }> = ({ groups }) => (
  <div className="divide-y divide-[#E6E2FB]">
    {groups.map((g) => {
      const named = g.subjects.filter((x) => x.area);
      return (
        <div key={g.qualification} className="py-2">
          <div className="flex justify-between gap-4 text-sm leading-5">
            <p className="min-w-0 font-semibold text-mc-ink-2 [overflow-wrap:anywhere]">{g.qualification}</p>
            {!named.length && <p className="shrink-0 font-semibold text-mc-ink-2 tabular-nums">{creditText(qualTotal(g))}</p>}
          </div>
          {named.map((x) => (
            <div key={x.area} className="mt-1 flex justify-between gap-4 text-[13px] leading-[18px]">
              <p className="min-w-0 text-mc-text [overflow-wrap:anywhere]">{x.area}</p>
              <p className="shrink-0 font-medium text-mc-ink-2 tabular-nums">{creditText(x.credits)}</p>
            </div>
          ))}
        </div>
      );
    })}
  </div>
);

interface DetailsProps {
  certificate: CreditCertificate | null;
  /** Opened from the session count: the sessions are brought into view */
  focus?: 'sessions';
  downloading: boolean;
  onClose: () => void;
  onDownload: () => void;
  onComplete: () => void;
  onFixReporting: () => void;
  onPreview: () => void;
  onSessionMenu: (session: CreditSession, index: number) => void;
}

/** Everything about one certificate; Download or Complete Now stays at the bottom */
export const CertificateDetails: React.FC<DetailsProps> = ({ certificate: c, focus, downloading, onClose, onDownload, onComplete, onFixReporting, onPreview, onSessionMenu }) => {
  const sessionsRef = useRef<HTMLHeadingElement>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const id = c?.id;
  useEffect(() => {
    setCollapsed([]);
    if (!id || focus !== 'sessions') return;
    const t = window.setTimeout(() => sessionsRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 320);
    return () => window.clearTimeout(t);
  }, [id, focus]);

  const rows: [string, React.ReactNode][] = c
    ? (
        [
          ['Certificate Status', STATUS_LABEL[c.status]],
          ['Submission Status', c.imported && 'Submitted'],
          ['Submitted on', c.imported && formatDate(c.imported.submittedOn)],
          [c.status === 'evaluation' ? 'Finished on' : 'Date of Completion', dateText(c.dates)],
          ['Method of Delivery', c.delivery],
          ['Learning Method', c.learning],
          ['Continuing Education Provider', c.provider],
          ['Subject Area', !c.sessions.length && c.subjects.join(', ')],
        ] as [string, React.ReactNode][]
      ).filter(([, v]) => v)
    : [];

  return (
    <BottomSheet isOpen={c !== null} onClose={onClose} maxHeight={c?.sessions.length ? 'max-h-[94%]' : 'max-h-[88%]'} className="font-mc text-mc-ink">
      <McSheetHandle />
      <McSheetHeader title="Certificate Details" onClose={onClose} />
      {c && (
        <>
          <div className="min-h-0 overflow-y-auto no-scrollbar px-4 pb-5">
            {c.source !== 'mycpe' && (
              <div className="mb-2">
                <SourcePill source={c.source} />
              </div>
            )}
            <p className="text-base leading-[22px] font-semibold text-mc-ink [overflow-wrap:anywhere]">{c.title}</p>
            <dl className="mt-3 divide-y divide-mc-line border-y border-mc-line text-sm leading-5">
              {rows.map(([k, v]) => (
                <div key={k} className="py-2.5 flex justify-between gap-4">
                  <dt className="shrink-0 max-w-[45%] text-mc-muted">{k}</dt>
                  <dd className={`min-w-0 text-right font-medium [overflow-wrap:anywhere] ${k === 'Certificate Status' ? (c.status === 'completed' ? 'text-[#067647]' : 'text-[#B54708]') : 'text-mc-ink-2'}`}>{v}</dd>
                </div>
              ))}
              {c.reporting && (
                <div className="py-2.5">
                  <dt className="mb-1.5 text-mc-muted">Regulatory Reporting</dt>
                  <dd>
                    <ReportingRow reporting={c.reporting} onFix={onFixReporting} compact />
                  </dd>
                </div>
              )}
              {c.imported && (
                <div className="py-2.5">
                  <dt className="mb-1.5 text-mc-muted">Certificate File</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={onPreview}
                      className="w-full min-h-11 px-3 py-2 rounded-lg border border-mc-line-strong flex items-center gap-2.5 text-left cursor-pointer active:bg-mc-page"
                    >
                      <span className="flex-1 min-w-0 text-[13px] leading-[18px] font-medium text-mc-ink-2 [overflow-wrap:anywhere]">{c.imported.file.name}</span>
                      <span className="flex items-center gap-1 text-[13px] font-semibold text-mc-primary">
                        <Eye className="w-4 h-4" aria-hidden="true" />
                        View
                      </span>
                    </button>
                  </dd>
                </div>
              )}
            </dl>

            {c.sessions.length > 0 ? (
              <>
                <h3 ref={sessionsRef} className="mt-5 scroll-mt-2 text-[15px] leading-5 font-semibold">
                  Course Sessions ({c.sessions.length})
                </h3>
                <ul className="mt-2 space-y-2.5">
                  {c.sessions.map((s, i) => {
                    const open = !collapsed.includes(s.id);
                    return (
                      <li key={s.id} className="rounded-xl border border-[#DAD5F9] bg-[#F8F7FE]">
                        <div className="flex items-start">
                          <button
                            type="button"
                            aria-expanded={open}
                            onClick={() => setCollapsed((x) => (open ? [...x, s.id] : x.filter((y) => y !== s.id)))}
                            className="flex-1 min-w-0 pl-3 pr-1 py-2.5 flex items-start gap-2 text-left cursor-pointer"
                          >
                            <span className="flex-1 min-w-0">
                              <span className="block text-sm leading-5 font-semibold text-mc-ink-2 [overflow-wrap:anywhere]">
                                Session {i + 1}
                                {s.name && ` – ${s.name}`}
                              </span>
                              <span className="block text-xs leading-4 text-mc-muted">{formatDate(s.date)}</span>
                            </span>
                            <ChevronDown className={`w-4 h-4 mt-0.5 shrink-0 text-mc-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                          </button>
                          {c.source === 'imported' && (
                            <button
                              type="button"
                              onClick={() => onSessionMenu(s, i)}
                              aria-haspopup="dialog"
                              aria-label={`Actions for Session ${i + 1}`}
                              className="w-10 h-11 mr-0.5 flex items-center justify-center text-mc-text cursor-pointer rounded-lg active:bg-mc-primary-tint"
                            >
                              <MoreVertical className="w-[18px] h-[18px]" />
                            </button>
                          )}
                        </div>
                        {open && (
                          <div className="mx-3 border-t border-[#E6E2FB]">
                            <Breakdown groups={s.breakdown} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <>
                <h3 className="mt-5 text-[15px] leading-5 font-semibold">Credits</h3>
                <div className="mt-2 px-3 rounded-xl border border-[#DAD5F9] bg-[#F8F7FE]">
                  <Breakdown groups={c.breakdown} />
                </div>
              </>
            )}
          </div>
          <div data-toast-dock className="shrink-0 px-4 pt-3 border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 20px)' }}>
            {c.status === 'completed' ? (
              <button
                type="button"
                onClick={onDownload}
                disabled={downloading}
                aria-busy={downloading}
                className="w-full h-12 rounded-xl bg-mc-primary text-white text-[15px] font-semibold flex items-center justify-center gap-2 cursor-pointer active:opacity-90 disabled:opacity-70 disabled:cursor-default"
              >
                {downloading ? <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Download className="w-5 h-5" aria-hidden="true" />}
                {downloading ? 'Downloading' : 'Download Certificate'}
              </button>
            ) : (
              <button type="button" onClick={onComplete} className="w-full h-12 rounded-xl bg-mc-primary text-white text-[15px] font-semibold cursor-pointer active:opacity-90">
                Complete Now
              </button>
            )}
          </div>
        </>
      )}
    </BottomSheet>
  );
};
