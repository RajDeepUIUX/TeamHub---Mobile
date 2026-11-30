import React, { useState } from 'react';
import { ChevronRight, FileCheck2, Mail, Pencil } from 'lucide-react';
import { CertificateIcon, NoCertificatesArt } from '../common/McIcons';
import { McPageHeader } from '../common/McPage';
import { BottomSheet } from '../../common/BottomSheet';
import { formatCredits, formatDate, plural, SubmittedCertificate } from '../certificates/certModel';
import { McSheetHandle, McSheetHeader } from '../certificates/McFormControls';

const OPTIONS = [
  { title: 'Upload & Auto-Fill with AI', text: "Snap or upload your certificate. We'll read the title, hours, and date for you.", icon: CertificateIcon, recommended: true },
  { title: 'Add Certificate Manually', text: 'Type in course name, No. of credits, and many more.', icon: Pencil },
  { title: 'Forward by email', text: "Forward your certificate to your private MY-CPE inbox and we'll add it automatically.", icon: Mail },
];

/** Empty state until something is submitted; the ways to add a certificate are always below */
export const McCreditCertificates: React.FC<{ submitted: SubmittedCertificate[]; onBack: () => void; onOpen: (title: string) => void }> = ({ submitted, onBack, onOpen }) => {
  const [viewing, setViewing] = useState<SubmittedCertificate | null>(null);
  return (
  <div className="flex-1 min-h-0 flex flex-col bg-[#FAFBFC]">
    <McPageHeader title="Credit Certificates" onBack={onBack} />
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-[30px]" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
      {submitted.length > 0 ? (
        <ul className="rounded-xl border border-mc-line-strong bg-white divide-y divide-mc-line">
          {submitted.map((c) => (
            <li key={c.id}>
              <button type="button" aria-haspopup="dialog" onClick={() => setViewing(c)} className="w-full p-3.5 flex items-center gap-3 text-left cursor-pointer active:bg-mc-page">
                <FileCheck2 className="w-5 h-5 self-start mt-0.5 shrink-0 text-mc-primary stroke-[1.7]" aria-hidden="true" />
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] leading-5 font-semibold text-mc-ink-2 truncate">{c.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-[18px] text-mc-muted truncate">{[dateText(c.dates), plural(c.credits.length, 'Qualification')].join(' · ')}</span>
                  <span className="mt-0.5 block text-xs leading-4 font-medium text-mc-text">Submitted</span>
                </span>
                <ChevronRight className="w-5 h-5 shrink-0 stroke-[1.8] text-[#98A2B3]" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
      <>
      <NoCertificatesArt className="w-[136px] h-[124px] mx-auto" />
      <h2 className="mt-7 text-center text-2xl leading-8 font-semibold text-[#2A3343]">You don’t have any certificates available yet.</h2>
      <p className="mt-4 text-center text-sm leading-5 font-medium text-[#98A2B3]">
        Complete your courses to earn certificates
        <br />
        that will be available for download here. Keep learning and achieve your goals!
      </p>
      </>
      )}
      <div className="mt-9 space-y-3">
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
    </div>
    <SubmittedSheet certificate={viewing} onClose={() => setViewing(null)} />
  </div>
  );
};

const dateText = (dates: string[]) => (dates.length > 1 ? `${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}` : formatDate(dates[0] ?? ''));

/** What was sent */
const SubmittedSheet: React.FC<{ certificate: SubmittedCertificate | null; onClose: () => void }> = ({ certificate: c, onClose }) => (
  <BottomSheet isOpen={c !== null} onClose={onClose} maxHeight="max-h-[85%]" className="font-mc text-mc-ink">
    <McSheetHandle />
    <McSheetHeader title="Certificate Details" onClose={onClose} />
    {c && (
      <div className="min-h-0 overflow-y-auto no-scrollbar px-4 pb-10">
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
        {c.sessions.length > 0 && (
          <>
            <h3 className="mt-5 text-[15px] leading-5 font-semibold">Course Sessions ({c.sessions.length})</h3>
            <ul className="mt-2 space-y-2">
              {c.sessions.map((x, i) => (
                <li key={i} className="px-3 py-2 rounded-xl border border-[#DAD5F9] bg-[#F8F7FE]">
                  <p className="text-sm leading-5 font-medium text-mc-ink-2">{x.name}</p>
                  <p className="text-xs leading-4 text-mc-muted">{formatDate(x.date)}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3 className="mt-5 text-[15px] leading-5 font-semibold">Credits</h3>
        <dl className="mt-2 px-3 rounded-xl border border-[#DAD5F9] bg-[#F8F7FE] divide-y divide-[#E6E2FB] text-sm leading-5">
          {c.credits.map((q) => (
            <div key={q.qualification} className="py-2.5 flex justify-between gap-4">
              <dt className="min-w-0 text-mc-text">{q.qualification}</dt>
              <dd className="shrink-0 font-semibold text-mc-ink-2 tabular-nums">{formatCredits(q.credits)}</dd>
            </div>
          ))}
        </dl>
      </div>
    )}
  </BottomSheet>
);
