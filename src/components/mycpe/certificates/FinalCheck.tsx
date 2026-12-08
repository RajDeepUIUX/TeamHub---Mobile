import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Certificate, creditSummary, formatCredits, formatDate, isSessionMode, learningMethodsFor, plural, totalCredits } from './certModel';
import { Warnings } from './CertificateForm';
import { StatusText } from './CertificateTabs';

/** Everything that's about to be submitted; tap a certificate to edit it */
export const FinalCheck: React.FC<{ certificates: Certificate[]; warningsOf: (c: Certificate) => string[]; onEdit: (id: string) => void }> = ({ certificates, warningsOf, onEdit }) => (
  <ul className="space-y-3">
    {certificates.map((c, i) => (
      <li key={c.id}>
        <button
          type="button"
          onClick={() => onEdit(c.id)}
          aria-label={`Edit certificate ${i + 1}: ${c.title.trim()}`}
          className="w-full rounded-xl border border-mc-line-strong bg-white text-left active:bg-mc-page cursor-pointer"
        >
          <span className="pl-3.5 pr-2 py-3 flex items-center gap-2">
            <span className="flex-1 min-w-0">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-xs leading-4 font-medium text-mc-muted">Certificate {i + 1}</span>
                <StatusText status="Reviewed" />
              </span>
              <span className="mt-1 block text-base leading-[22px] font-semibold text-mc-ink break-words">{c.title.trim()}</span>
              <span className="mt-0.5 block text-[12px] leading-[18px] text-mc-text">{c.provider}</span>
              <span className="block text-[12px] leading-[18px] text-mc-muted">
                {[c.delivery, learningMethodsFor(c.delivery).length ? c.learning : null, isSessionMode(c) ? plural(c.sessions.length, 'Session') : formatDate(c.date)].filter(Boolean).join(' · ')}
              </span>
            </span>
            <ChevronRight className="w-5 h-5 mx-1 shrink-0 text-mc-muted" aria-hidden="true" />
          </span>
          {isSessionMode(c) ? (
            // Conference / event: each session with its own credits
            <span className="block mx-3.5 pt-2.5 pb-3 border-t border-mc-line space-y-2">
              {c.sessions.map((s, n) => (
                <span key={s.id} className="block px-3 py-2.5 rounded-lg border border-[#DAD5F9] bg-[#F8F7FE]">
                  <span className="block text-[12px] leading-5 font-semibold text-mc-ink-2 truncate">
                    Session {n + 1}
                    {s.name.trim() && ` – ${s.name.trim()}`}
                  </span>
                  <span className="block text-xs leading-4 text-mc-muted">{formatDate(s.date)}</span>
                  <span className="mt-2 pt-2 block border-t border-[#E6E2FB] space-y-1">
                    {s.allocations.map((a) => (
                      <Line key={a.id} name={a.qualification} credits={totalCredits(a)} />
                    ))}
                  </span>
                </span>
              ))}
            </span>
          ) : (
            <span className="block mx-3.5 py-2.5 border-t border-mc-line space-y-1">
              {creditSummary(c).map((q) => (
                <Line key={q.qualification} name={q.qualification} credits={q.credits} />
              ))}
            </span>
          )}
        </button>
        {warningsOf(c).length > 0 && (
          <div className="mt-2">
            <Warnings list={warningsOf(c)} />
          </div>
        )}
      </li>
    ))}
  </ul>
);

const Line: React.FC<{ name: string; credits: number }> = ({ name, credits }) => (
  <span className="flex justify-between gap-3 text-[12px] leading-5">
    <span className="min-w-0 text-mc-text break-words">{name}</span>
    <span className="shrink-0 font-semibold text-mc-ink-2 tabular-nums">{formatCredits(credits)}</span>
  </span>
);
