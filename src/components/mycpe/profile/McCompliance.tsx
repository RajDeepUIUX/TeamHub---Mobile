import React, { useEffect, useRef, useState } from 'react';
import { CalendarClock, ChevronDown, ChevronRight, Download, FileText, Plus, ShieldCheck, TriangleAlert } from 'lucide-react';
import { McPageHeader } from '../common/McPage';
import { McEmptyState } from '../common/McEmptyState';
import { McSingleSheet } from '../certificates/McFormControls';
import { formatDate } from '../certificates/certModel';
import { McToast, McToastData } from './CertificateSheets';
import { AddQualificationSheet } from './AddQualificationSheet';
import { todayIso } from '../../common/DateWheelSheet';
import { ComplianceReport, ComplianceStatus, isActive, needsLicense, PENDING_DOT, percent, STATUS_TEXT, STATUS_TONE } from './complianceData';

/** `part`: one part of the requirement, which reads Completed rather than Compliant */
const StatusPill: React.FC<{ status: ComplianceStatus; part?: boolean }> = ({ status, part }) => (
  <span className={`inline-flex items-center h-6 px-2.5 rounded-full border text-xs font-semibold whitespace-nowrap ${STATUS_TONE[status]}`}>
    {part && status === 'compliant' ? 'Completed' : STATUS_TEXT[status]}
  </span>
);

const Progress: React.FC<{ earned: number; required: number; status: ComplianceStatus }> = ({ earned, required, status }) => (
  <div className="flex items-center gap-3">
    <div className="flex-1 h-2 rounded-full bg-[#EAECF0] overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={required} aria-valuenow={earned}>
      <div className={`h-full rounded-full ${status === 'compliant' ? 'bg-[#17B26A]' : 'bg-mc-primary'}`} style={{ width: `${percent({ earned, required })}%` }} />
    </div>
    <span className="text-[12px] font-semibold text-mc-ink-2 tabular-nums">
      {earned}/{required}
    </span>
  </div>
);

/* ------------------------------------- List ------------------------------------- */

export const McCompliance: React.FC<{
  reports: ComplianceReport[];
  /** Opened from "+ Add Compliance": the sheet starts open */
  startAdding?: boolean;
  onBack: () => void;
  onOpenReport: (id: string) => void;
  /** No license details yet: opens it in Qualification Details to add them */
  onAddLicense: (id: string) => void;
  onAdd: (r: ComplianceReport) => void;
}> = ({ reports, startAdding, onBack, onOpenReport, onAddLicense, onAdd }) => {
  const [adding, setAdding] = useState(Boolean(startAdding));
  const [toast, setToast] = useState<McToastData | null>(null);
  const seq = useRef(0);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader title="Compliance Report" onBack={onBack} />
      {reports.length ? (
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-8">
          <div className="h-12 flex items-center justify-between gap-3">
            <p className="text-sm text-mc-muted">
              Showing <span className="font-semibold text-mc-ink-2">{reports.length} {reports.length === 1 ? 'Report' : 'Reports'}</span>
            </p>
            <button type="button" onClick={() => setAdding(true)} className="-mr-2 h-10 px-2 flex items-center gap-1 text-sm font-semibold text-mc-primary cursor-pointer active:opacity-70">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add More Qualification
            </button>
          </div>
          <ul className="space-y-3">
            {reports.map((r) => (
              <li key={r.id}>
                {needsLicense(r) ? (
                  // Same list as Profile and Qualification Details: one without license details says so, and goes to add them
                  <button
                    type="button"
                    onClick={() => onAddLicense(r.id)}
                    className="w-full text-left p-4 rounded-2xl bg-white border border-[#FEDF89] shadow-[0_1px_3px_rgba(16,24,40,0.06)] cursor-pointer active:scale-[0.99] active:bg-[#FFFAEB] transition-transform"
                  >
                    <h2 className="text-base leading-6 font-semibold text-mc-ink">{r.title}</h2>
                    <p className="mt-1 text-[12px] leading-[18px] text-mc-muted">Add your license details to track your compliance progress</p>
                    <div className="mt-3 pt-3 border-t border-mc-line flex items-center justify-between text-[12px]">
                      <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border border-[#FEDF89] bg-[#FFFAEB] text-xs font-semibold text-[#B54708]">
                        <span className={`w-1.5 h-1.5 rounded-full ${PENDING_DOT}`} aria-hidden="true" />
                        Details Pending
                      </span>
                      <span className="flex items-center gap-0.5 font-semibold text-mc-primary">
                        Add License Details
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                ) : (
                <button
                  type="button"
                  onClick={() => onOpenReport(r.id)}
                  className="w-full text-left p-4 rounded-2xl bg-white border border-[#EEEBFB] shadow-[0_1px_3px_rgba(16,24,40,0.06)] cursor-pointer active:scale-[0.99] active:bg-mc-primary-tint transition-transform"
                >
                  <h2 className="text-base leading-6 font-semibold text-mc-ink">{r.title}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-[12px] text-mc-muted">
                    <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {isActive(r) || r.cycleEnd > todayIso() ? 'Upcoming Deadline' : 'Cycle Ended'} <span className="font-medium text-mc-ink-2">{formatDate(r.cycleEnd)}</span>
                  </p>
                  <div className="mt-3">
                    <Progress earned={r.earned} required={r.required} status={r.status} />
                  </div>
                  <div className="mt-3 pt-3 border-t border-mc-line flex items-center justify-between text-[12px]">
                    <StatusPill status={r.status} />
                    <span className="flex items-center gap-0.5 font-semibold text-mc-primary">
                      View Report
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col justify-center py-8">
          <McEmptyState
            icon={ShieldCheck}
            title="No qualifications yet"
            text="Add a qualification to track your CPE cycle, credits and deadlines."
            points={['See credits earned against what you need', 'Never miss a renewal deadline', 'Download your compliance report anytime']}
            action={{ label: 'Add Qualification', icon: Plus, onClick: () => setAdding(true) }}
          />
        </div>
      )}

      <AddQualificationSheet
        isOpen={adding}
        added={reports.map((r) => r.title)}
        editNote
        onClose={() => setAdding(false)}
        onAdd={(r) => {
          onAdd(r);
          setAdding(false);
          setToast({ id: ++seq.current, text: `${r.title} added.`, tone: 'success' });
        }}
      />
      <McToast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
};

/* ------------------------------------ Details ------------------------------------ */

const Table: React.FC<{ rows: [string, React.ReactNode][]; footer?: React.ReactNode }> = ({ rows, footer }) => (
  <div className="rounded-2xl bg-white border border-[#EEEBFB] overflow-hidden">
    <dl className="divide-y divide-mc-line">
      {rows.map(([k, v]) => (
        <div key={k} className="min-h-12 px-4 py-2.5 flex items-center gap-3">
          <dt className="flex-1 text-xs leading-4 font-medium tracking-wide uppercase text-mc-muted">{k}</dt>
          <dd className="text-sm leading-5 font-medium text-mc-ink-2 text-right">{v}</dd>
        </div>
      ))}
    </dl>
    {footer && <div className="px-4 pb-4 pt-1">{footer}</div>}
  </div>
);

const Chips: React.FC<{ options: string[]; value: string; onChange: (v: string) => void; label: string }> = ({ options, value, onChange, label }) => (
  <div className="-mx-4 px-4 mb-3 flex gap-2 overflow-x-auto no-scrollbar" role="tablist" aria-label={label}>
    {options.map((o) => (
      <button
        key={o}
        type="button"
        role="tab"
        aria-selected={o === value}
        onClick={() => onChange(o)}
        className={`shrink-0 h-8 px-3.5 rounded-full border text-[12px] font-medium cursor-pointer ${
          o === value ? 'bg-mc-primary-tint border-mc-primary text-mc-indigo' : 'bg-white border-mc-line-strong text-mc-ink-2 active:bg-mc-page'
        }`}
      >
        {o}
      </button>
    ))}
  </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mt-6">
    <h2 className="mb-3 text-base leading-6 font-semibold text-mc-ink">{title}</h2>
    {children}
  </section>
);

const EarnCredits: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" onClick={onClick} className="w-full h-11 rounded-xl border border-mc-primary bg-mc-primary-tint text-sm font-semibold text-mc-primary cursor-pointer active:bg-mc-primary-soft">
    Earn Credits
  </button>
);

/** Half-ring of credits earned out of required */
/** Counts from where it is to `target` (from 0 when the page opens), easing out; jumps straight there with reduced motion */
const useCountUp = (target: number, ms = 1200) => {
  const [value, setValue] = useState(0);
  const shown = useRef(0);
  useEffect(() => {
    const from = shown.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === target) {
      shown.current = target;
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      shown.current = from + (target - from) * eased;
      setValue(shown.current);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    // A beat after the page slides in, so the fill is seen
    const wait = window.setTimeout(() => (raf = requestAnimationFrame(tick)), from === 0 ? 180 : 0);
    return () => {
      window.clearTimeout(wait);
      cancelAnimationFrame(raf);
    };
  }, [target, ms]);
  return value;
};

/** Half-ring of credits earned out of required: fills and counts up when the page opens, and again when the period changes */
const Gauge: React.FC<{ earned: number; required: number }> = ({ earned, required }) => {
  const v = useCountUp(earned);
  const p = required ? Math.min(100, (v / required) * 100) : 0;
  return (
    <div className="relative mx-auto w-[260px]" role="img" aria-label={`${earned} of ${required} credits`}>
      <svg viewBox="0 0 260 140" className="w-full" aria-hidden="true">
        <path d="M 26 130 A 104 104 0 0 1 234 130" fill="none" stroke="#E4E7EC" strokeWidth="36" pathLength={100} />
        {p > 0 && <path d="M 26 130 A 104 104 0 0 1 234 130" fill="none" stroke="#7162EA" strokeWidth="36" pathLength={100} strokeDasharray={`${p} 100`} />}
        <path
          d="M 66 130 A 64 64 0 0 1 194 130"
          fill="none"
          stroke="#7162EA"
          strokeOpacity="0.55"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="0.1 6"
          className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <span className="text-[26px] leading-8 font-bold text-mc-ink tabular-nums">{Math.round(v)}</span>
        <span className="text-[12px] text-mc-muted">Credits</span>
      </div>
      <div className="mt-1 px-[14px] flex justify-between text-sm font-medium text-mc-ink-2 tabular-nums">
        <span className="w-9 text-center">0</span>
        <span className="w-9 text-center">{required}</span>
      </div>
    </div>
  );
};

const statusOf = (earned: number, required: number): ComplianceStatus => (earned >= required ? 'compliant' : 'not-completed');

export const McComplianceDetails: React.FC<{ report: ComplianceReport; onBack: () => void; onEarnCredits: () => void }> = ({ report, onBack, onEarnCredits }) => {
  const [period, setPeriod] = useState<'Current' | 'Previous'>('Current');
  const [periodOpen, setPeriodOpen] = useState(false);
  const [year, setYear] = useState('Year 1');
  const [special, setSpecial] = useState('Ethics');
  const [delivery, setDelivery] = useState('Nano-Learning');
  const [toast, setToast] = useState<McToastData | null>(null);
  const seq = useRef(0);
  const say = (text: string) => setToast({ id: ++seq.current, text, tone: 'success' });

  // Demo figures: the previous cycle was completed
  const prev = period === 'Previous';
  const earned = prev ? report.required : report.earned;
  const status = prev ? 'compliant' : report.status;
  const start = prev ? report.cycleStart.replace(/^\d{4}/, (y) => String(+y - 2)) : report.cycleStart;
  const end = prev ? report.cycleEnd.replace(/^\d{4}/, (y) => String(+y - 2)) : report.cycleEnd;

  const perYear = Math.round(report.required / 2);
  const years: Record<string, number> = { 'Year 1': Math.min(perYear, earned), 'Year 2': Math.max(0, earned - perYear) };
  const yearEarned = years[year] ?? 0;
  const specials: Record<string, { limit: string; earned: number; min: number }> = {
    Ethics: { limit: 'Min: 4', earned: prev ? 4 : 2, min: 4 },
    'Ethics General': { limit: 'Min: 2', earned: prev ? 2 : 0, min: 2 },
    Tax: { limit: 'Min: 8', earned: prev ? 8 : 9, min: 8 },
  };
  const deliveries: Record<string, { limit: string; earned: number }> = {
    'Nano-Learning': { limit: 'Max: 10', earned: 0.4 },
    'Self Study': { limit: 'Max: 40', earned: prev ? 30 : 22 },
    'Group Live': { limit: 'Min: 20', earned: prev ? 26 : 12 },
  };
  const s = specials[special];
  const dm = deliveries[delivery];

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader title={report.title} onBack={onBack} />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-6">
        <div className="mt-2 rounded-2xl bg-white border border-[#EEEBFB] p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg leading-7 font-semibold text-mc-ink">Compliance Overview</h2>
            <button type="button" onClick={() => setPeriodOpen(true)} className="-mr-1 h-9 px-2.5 rounded-lg flex items-center gap-1 text-sm font-medium text-mc-text cursor-pointer active:bg-mc-page" aria-label={`Period: ${period}`}>
              {period}
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3">
            <Gauge earned={earned} required={report.required} />
          </div>
        </div>

        <div className="mt-3">
          <Table
            rows={[
              ['Compliance Status', <StatusPill key="s" status={status} />],
              [
                `Compliance Period (${period})`,
                <span key="p">
                  {formatDate(start)} to
                  <br />
                  {formatDate(end)}
                </span>,
              ],
              ['Upcoming Deadline', formatDate(end)],
            ]}
          />
        </div>
        <button
          type="button"
          onClick={() => say('CPE Reporting Statement downloaded.')}
          className="mt-3 w-full h-11 rounded-xl border border-mc-line-strong bg-white flex items-center justify-center gap-2 text-sm font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          CPE Reporting Statement
        </button>

        <Section title="Compliance Breakdown by Category">
          <Table
            rows={[
              ['Category', 'Total Credit(s)'],
              ['Progress', `${earned}/${report.required}`],
              ['Completion %', `${percent({ earned, required: report.required })}%`],
              ['Status', <StatusPill key="s" status={status} />],
            ]}
            footer={status !== 'compliant' && <EarnCredits onClick={onEarnCredits} />}
          />
        </Section>

        <Section title="Compliance Breakdown by Years">
          <Chips label="Year" options={Object.keys(years)} value={year} onChange={setYear} />
          <Table
            rows={[
              ['Category', year],
              ['Progress', `${yearEarned}/${perYear}`],
              ['Completion %', `${percent({ earned: yearEarned, required: perYear })}%`],
              ['Status', <StatusPill key="s" part status={statusOf(yearEarned, perYear)} />],
            ]}
            footer={yearEarned < perYear && <EarnCredits onClick={onEarnCredits} />}
          />
        </Section>

        <Section title="Compliance Breakdown by Special Requirements">
          <Chips label="Special requirement" options={Object.keys(specials)} value={special} onChange={setSpecial} />
          <Table
            rows={[
              ['Particulars', special],
              ['Limit', s.limit],
              ['Earned Credits', String(s.earned)],
              ['Status', <StatusPill key="s" part status={statusOf(s.earned, s.min)} />],
            ]}
          />
        </Section>

        <Section title="Compliance Breakdown by Delivery Method">
          <Chips label="Delivery method" options={Object.keys(deliveries)} value={delivery} onChange={setDelivery} />
          <Table
            rows={[
              ['Delivery Method', delivery],
              ['Limit', dm.limit],
              ['Earned Credits', String(dm.earned)],
              ['Status', <StatusPill key="s" part status={dm.limit.startsWith('Max') || dm.earned >= parseFloat(dm.limit.slice(5)) ? 'compliant' : 'not-completed'} />],
            ]}
          />
        </Section>

        <div className="mt-5 p-3.5 rounded-2xl bg-[#FFFAEB] border border-[#FEF0C7] flex items-start gap-2.5">
          <TriangleAlert className="w-[18px] h-[18px] mt-px shrink-0 text-[#DC6803]" aria-hidden="true" />
          <p className="text-[12px] leading-5 text-[#7A2E0E]">
            Please Note: Any credits earned <span className="font-semibold">above the maximum limit for a delivery method</span> will not be counted toward compliance requirements. However, these extra
            credits demonstrate your commitment to continuous learning and can enhance your professional expertise.
          </p>
        </div>
      </div>

      <div data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
        <button
          type="button"
          onClick={() => say('Report downloaded.')}
          className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-pressed"
        >
          Download Report
          <Download className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
      </div>

      <McSingleSheet
        isOpen={periodOpen}
        title="Compliance Period"
        options={['Current', 'Previous']}
        value={period}
        onClose={() => setPeriodOpen(false)}
        onSelect={(v) => {
          setPeriod(v as 'Current' | 'Previous');
          setPeriodOpen(false);
        }}
      />
      <McToast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
};
