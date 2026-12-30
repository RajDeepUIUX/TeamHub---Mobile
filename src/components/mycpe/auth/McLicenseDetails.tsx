import React, { useEffect, useState } from 'react';
import { ChevronRight, CircleCheck, Info, X } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McDateSheet, McPickField, McSheetHandle, shiftIso } from '../certificates/McFormControls';
import { formatDate } from '../certificates/certModel';
import { McButton } from '../common/McUi';
import { ComplianceNote, CpeIdField, LicenseField, QuestionCard, RegulatorField } from '../profile/AddQualificationSheet';
import { licenseNumberLabel, questionsOf, ruleFor, SetupLicense } from '../profile/complianceData';
import { useQuickFill } from '../../../hooks/useQuickFill';

/** One license to describe: "Arizona - CPA (US)" shown as "CPA (US) · Arizona" */
export interface LicenseEntry {
  title: string;
  code: string;
  name: string;
}

/** CPA (US) licenses ask for a CPE ID too; one CPE ID covers all of them */
const CPA_US = 'CPA (US)';

type DateKey ='originalDate' | 'cycleStart' | 'cycleEnd';
const DATE_TITLE: Record<DateKey, string> = { originalDate: 'Original License Date', cycleStart: 'Cycle Start Date', cycleEnd: 'Cycle End Date' };

/** A fresh license: reciprocal No (as on the web); AFSP renews every calendar year, so its cycle starts filled */
export const blankLicense = (code: string): SetupLicense => {
  const y = new Date().getFullYear();
  return {
    license: '',
    originalDate: '',
    cycleStart: code === 'AFSP' ? `${y}-01-01` : '',
    cycleEnd: code === 'AFSP' ? `${y}-12-31` : '',
    answers: { reciprocal: 'No' },
  };
};

/** Studio Quick Fill: a license's blank fields (number, dates a cycle apart, every question) */
export const demoLicense = (code: string, l: SetupLicense): SetupLicense => {
  const y = new Date().getFullYear();
  const answers = { ...l.answers };
  questionsOf(code).forEach((q) => {
    if (!answers[q]) answers[q] = q === 'aftr' ? 'I am not exempt from taking the 6-hour AFTR course' : 'No';
  });
  return {
    license: l.license || String(10000000 + Math.floor(Math.random() * 89999999)),
    originalDate: l.originalDate || `${y - 2 - Math.floor(Math.random() * 8)}-0${1 + Math.floor(Math.random() * 9)}-15`,
    cycleStart: l.cycleStart || `${y}-01-01`,
    cycleEnd: l.cycleEnd || `${y}-12-31`,
    answers,
  };
};

/** Share of what's asked that's been answered, 0–100 */
export const licenseProgress = (code: string, l: SetupLicense) => {
  const asked = questionsOf(code);
  const parts = [l.license.trim(), l.originalDate, l.cycleStart, l.cycleEnd, ...asked.map((q) => l.answers[q] ?? '')];
  return Math.round((parts.filter(Boolean).length / parts.length) * 100);
};

/** One license's details, in a sheet; Save keeps whatever was filled (this step is optional) */
const LicenseSheet: React.FC<{ entry: LicenseEntry | null; value: SetupLicense | null; onClose: () => void; onSave: (l: SetupLicense) => void }> = ({ entry, value, onClose, onSave }) => {
  const [d, setD] = useState<SetupLicense | null>(value);
  const [picking, setPicking] = useState<DateKey | null>(null);
  useEffect(() => {
    if (entry) setD(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.title]);
  const rule = entry ? ruleFor(entry.code) : undefined;
  // While open, Quick Fill fills this sheet (not the list behind it)
  useQuickFill(entry && d && !picking ? () => setD((p) => (p ? demoLicense(entry.code, p) : p)) : undefined);
  const set = (patch: Partial<SetupLicense>) => setD((p) => (p ? { ...p, ...patch } : p));
  const endError = d && d.cycleStart && d.cycleEnd && d.cycleEnd <= d.cycleStart ? 'End date must be after the start date.' : undefined;
  const progress = entry && d ? licenseProgress(entry.code, d) : 0;

  return (
    <>
      <BottomSheet isOpen={Boolean(entry)} onClose={onClose} maxHeight="max-h-[92%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        {entry && d && (
          <>
            <div className="pl-4 pr-1.5 pt-2 pb-3 flex items-start gap-3 shrink-0 border-b border-mc-line">
              <div className="flex-1 min-w-0">
                <h2 className="text-lg leading-6 font-semibold text-mc-ink">{entry.name}</h2>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-mc-line overflow-hidden">
                    <div className="h-full rounded-full bg-mc-primary transition-[width] duration-300" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-mc-text tabular-nums">{progress}%</span>
                </div>
              </div>
              <button type="button" onClick={onClose} className="-mt-1 w-12 h-12 shrink-0 flex items-center justify-center text-mc-text cursor-pointer" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-4 space-y-4">
              <RegulatorField value={rule?.regulator ?? ''} />
              <div>
                <LicenseField label={licenseNumberLabel(entry.code)} prefix={rule?.prefix} value={d.license} onChange={(license) => set({ license })} />
              </div>
              {entry.code === CPA_US && <CpeIdField value={d.cpeId ?? ''} onChange={(cpeId) => set({ cpeId })} />}
              <McPickField label="Original License Date" required icon="calendar" value={formatDate(d.originalDate)} placeholder="mm/dd/yyyy" onOpen={() => setPicking('originalDate')} />
              <div className="grid grid-cols-2 gap-3">
                <McPickField label="Cycle Start Date" required icon="calendar" value={formatDate(d.cycleStart)} placeholder="mm/dd/yyyy" onOpen={() => setPicking('cycleStart')} />
                <McPickField label="Cycle End Date" required icon="calendar" value={formatDate(d.cycleEnd)} placeholder="mm/dd/yyyy" error={endError} onOpen={() => setPicking('cycleEnd')} />
              </div>
              <ComplianceNote />
              {questionsOf(entry.code).map((q) => (
                <QuestionCard key={q} q={q} value={d.answers[q] ?? ''} onOpenSelect={() => undefined} onChange={(v) => set({ answers: { ...d.answers, [q]: v } })} />
              ))}
            </div>
            <div className="shrink-0 px-4 pt-3 pb-6 border-t border-mc-line bg-white">
              <McButton size="md" disabled={Boolean(endError)} onClick={() => onSave(d)}>
                Save Details
              </McButton>
            </div>
          </>
        )}
      </BottomSheet>
      <McDateSheet
        isOpen={picking !== null}
        title={picking ? DATE_TITLE[picking] : ''}
        future={picking !== 'originalDate'}
        value={picking && d ? d[picking] : ''}
        // The cycle ends after it starts: the other date bounds the one being picked
        min={picking === 'cycleEnd' && d?.cycleStart ? shiftIso(d.cycleStart, 1) : undefined}
        max={picking === 'cycleStart' && d?.cycleEnd ? shiftIso(d.cycleEnd, -1) : undefined}
        applyLabel={picking === 'cycleStart' ? 'Set Start Date' : picking === 'cycleEnd' ? 'Set End Date' : undefined}
        reference={picking === 'cycleEnd' ? { label: 'Cycle Start Date', value: d?.cycleStart ?? '', side: 'before' } : picking === 'cycleStart' ? { label: 'Cycle End Date', value: d?.cycleEnd ?? '', side: 'after' } : undefined}
        onClose={() => setPicking(null)}
        onApply={(iso) => {
          if (picking) set({ [picking]: iso });
          setPicking(null);
          // Start set and no end yet: straight on to Cycle End Date
          if (picking === 'cycleStart' && !d?.cycleEnd) window.setTimeout(() => setPicking('cycleEnd'), 320);
        }}
      />
    </>
  );
};

/** Profile setup, License Details: a card per license with how much is filled in; each opens its sheet */
export const McLicenseDetails: React.FC<{
  entries: LicenseEntry[];
  licenses: Record<string, SetupLicense>;
  onChange: (title: string, l: SetupLicense) => void;
}> = ({ entries, licenses, onChange }) => {
  const [open, setOpen] = useState<LicenseEntry | null>(null);
  // A CPA (US) license without its own CPE ID shows the one given on another CPA (US) license
  const sharedCpeId = entries.map((e) => (e.code === CPA_US ? licenses[e.title]?.cpeId : undefined)).find(Boolean) ?? '';
  const valueOf = (e: LicenseEntry): SetupLicense => {
    const l = licenses[e.title] ?? blankLicense(e.code);
    return e.code === CPA_US ? { ...l, cpeId: l.cpeId ?? sharedCpeId } : l;
  };
  const done = entries.filter((e) => licenseProgress(e.code, valueOf(e)) === 100).length;

  return (
    <>
      <div className="mb-6 flex items-start gap-3">
        <div className="flex-1 min-w-0">
          {/* Title and its Optional tag on one line */}
          <h1 className="flex items-center gap-2 text-[20px] leading-8 font-bold text-mc-ink whitespace-nowrap">
            License details
            <span className="shrink-0 inline-flex h-6 px-2 rounded-full bg-mc-page border border-mc-line text-xs font-medium text-mc-muted items-center">Optional</span>
          </h1>
          <p className="mt-1.5 text-sm leading-5 text-mc-muted">Stay updated on renewals, CPE deadlines, and compliance requirements.</p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-mc-ink-2">Your licenses</p>
        <span className={`h-7 px-2.5 rounded-full border text-xs font-semibold flex items-center tabular-nums ${done === entries.length && entries.length ? 'bg-[#ECFDF3] border-[#ABEFC6] text-[#067647]' : 'bg-mc-primary-tint border-[#C4BBFB] text-mc-indigo'}`}>
          {done}/{entries.length} completed
        </span>
      </div>

      <ul className="space-y-3">
        {entries.map((e) => {
          const p = licenseProgress(e.code, valueOf(e));
          const complete = p === 100;
          return (
            <li key={e.title}>
              <button
                type="button"
                onClick={() => setOpen(e)}
                className={`w-full p-3.5 rounded-2xl bg-white border text-left cursor-pointer active:bg-mc-page transition-colors ${complete ? 'border-[#ABEFC6]' : 'border-[#E4E7EC]'}`}
              >
                <div className="flex items-center gap-2">
                  <span className="flex-1 min-w-0 text-[14px] font-semibold text-mc-ink truncate">{e.name}</span>
                  {complete ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#067647]">
                      <CircleCheck className="w-4 h-4" aria-hidden="true" />
                      Completed
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-mc-primary">{p > 0 ? 'Continue' : 'Add details'}</span>
                  )}
                  <ChevronRight className="w-4 h-4 text-mc-muted" aria-hidden="true" />
                </div>
                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="flex-1 h-1.5 rounded-full bg-mc-line overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={`${e.name} details`}>
                    <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${complete ? 'bg-[#17B26A]' : 'bg-mc-primary'}`} style={{ width: `${p}%` }} />
                  </div>
                  <span className="w-9 text-right text-xs font-semibold text-mc-text tabular-nums">{p}%</span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 p-3.5 rounded-xl bg-[#EEF4FF] border border-[#C7D7FE] flex items-start gap-2.5">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-[#3E4784]" aria-hidden="true" />
        <p className="text-[12px] leading-[19px] text-[#3E4784]">
          <span className="font-semibold">By sharing this information,</span> you'll receive timely alerts for renewals, filing deadlines, compliance updates, and other important notifications to help you stay compliant year-round.
        </p>
      </div>

      <LicenseSheet
        entry={open}
        value={open ? valueOf(open) : null}
        onClose={() => setOpen(null)}
        onSave={(l) => {
          if (open) onChange(open.title, l);
          // One CPE ID for all CPA licenses: saving it on one fills (or clears) it on every CPA (US) license
          if (open?.code === CPA_US)
            entries.filter((e) => e.code === CPA_US && e.title !== open.title).forEach((e) => onChange(e.title, { ...valueOf(e), cpeId: l.cpeId ?? '' }));
          setOpen(null);
        }}
      />
    </>
  );
};
