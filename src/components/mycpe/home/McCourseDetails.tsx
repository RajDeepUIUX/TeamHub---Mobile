import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Award, BadgeCheck, BookOpen, Bookmark, CalendarDays, Check, ChevronDown, CircleAlert, Clock, FileText, ListChecks, MonitorPlay, Pencil, Play, RotateCcw, Share2, Signal, Star, StarHalf, ThumbsUp, UserRound, X } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McSheetHandle, McSheetHeader } from '../certificates/McFormControls';
import { McPageHeader, McRow } from '../common/McPage';
import { McSuccessPopup } from '../common/McSuccessPopup';
import { McTabBar } from '../common/McTabBar';
import { MYCPE_PLANS } from '../data/mycpeAuthData';
import { FREE_COURSES } from '../data/mycpeHomeData';
import { CourseInfo, courseInfoOf } from './courseInfo';
import { McToast, McToastData } from '../profile/CertificateSheets';
import { CATALOG, CourseCard } from './McLibrary';
import { METHOD } from './courseMethods';

/* ------------------------------ Content (demo) ------------------------------ */

const OBJECTIVES = [
  'Analyze how to take advantage of DSUE.',
  'Discuss the consequences of not claiming DSUE.',
  'Analyze Form 706.',
  'Explain what is included in a taxable estate.',
  'Review deductions available for estate tax purposes.',
];
const OVERVIEW = [
  'In the ever-evolving world of estate planning, staying informed is crucial, especially in 2024. The Tax Cuts and Jobs Act (TCJA) has dramatically increased the lifetime exclusion from estate taxes to an impressive $12,920,000, offering substantial benefits to clients. But what if your clients’ estates are below this threshold? Here’s why it matters: after the first spouse passes away, filing Form 706 becomes an essential step to secure the Deceased Spouse Unused Exemption (DSUE), which can greatly enhance the estate tax exemption.',
  'This CE Course will dive deep into how the TCJA’s provisions are set to expire, causing the lifetime exclusion to shrink to half its current value. With lawmakers in Congress pushing for even deeper cuts, it’s more important than ever to understand the strategies for maximizing these exemptions before it’s too late. Join us as we unpack this critical estate planning tools, preparing you to protect your clients\' wealth against upcoming tax changes.',
];
const MAJOR_TOPICS = ['DSUE Filing Essentials', 'Lifetime Exclusion Strategies', 'Form 706 Preparation', 'Portability Case Analysis'];
const CLOSING =
  'Join us, we will demystify the process of preparing Form 706 and, more importantly, show you how to secure that all-important DSUE portability. To drive these points home, we\'ll wrap up the course with an enlightening case study.';
const EA_NOTE =
  'Looking to fulfill your Enrolled Agent (EA) Continuing Education (CE) requirements? MY-CPE online Enrolled Agent CE courses are the best for you. Earn EA CE Credits while enhancing your domain knowledge and expertise in diverse tax regulations and practices. Our courses are designed to provide you with the latest updates and deep insights to keep you ahead in your field. With flexible scheduling and a user-friendly platform, MY-CPE offers you a greater convenient and interactive learning experience. Join MY-CPE today and take the next step in advancing your career as an Enrolled Agent.';
const VIEW_MORE = [
  'View more AFSP CE Courses for your continuing professional education.',
  'View more CTEC Approved Courses for your continuing professional education.',
  'View more MRTP CE Courses Courses for your continuing education.',
  'View more ORTP CE Courses for your continuing professional education.',
];

const CREDIT_ROWS: { license: string; status: 'Approved' | 'Eligible' }[] = [
  { license: 'Auditing for Certified Public Accountants (CPA-US)', status: 'Approved' },
  { license: 'Auditing for Certified Public Accountants (CPA-US)', status: 'Eligible' },
  { license: 'Internal Auditing for Certified Internal Auditors (CIA)', status: 'Eligible' },
  { license: 'Auditing for Certified Public Accountants (CPA-US)', status: 'Approved' },
  { license: 'Auditing for Certified Public Accountants (CPA-US)', status: 'Approved' },
  { license: 'Auditing for Certified Public Accountants (CPA-US)', status: 'Eligible' },
  { license: 'CLE for Colorado', status: 'Eligible' },
  { license: 'Auditing for Certified Public Accountants (CPA-US)', status: 'Approved' },
  { license: 'CLE for Arkansas', status: 'Eligible' },
];

const NASBA_TEXT =
  'MY-CPE LLC (Sponsor Id#: 143597) is registered with the National Association of State Boards of Accountancy (NASBA) as a sponsor of continuing professional education on the National Registry of CPE Sponsors. State boards of accountancy have final authority on the acceptance of individual courses for CPE credit. Complaints regarding registered sponsors may be submitted to the National Registry of CPE Sponsors through its website: www.NASBARegistry.org.';

const INSTRUCTOR = {
  name: 'J.Patrick Garverick',
  credentials: 'CPA, MT, CFP',
  role: 'Owner, The Garvs, LLC (dba The Tax U)',
  bio: [
    'Pat Garverick is a Certified Public Accountant who currently lives in the Phoenix, Arizona area. He began his career in public accounting in 1988 after obtaining his Bachelor of Science in Business Administration (BSBA) in Accounting from The Ohio State University. After receiving his Master of Taxation (MT) degree from Arizona State University in 1992, Mr. Garverick began operating his own tax and financial planning business. He also started writing, reviewing, and teaching tax and financial planning continuing professional education courses around the country.',
    'In addition to being a CPA, Pat is also a Certified Financial Planner (CFP®). This role serves to enhance the knowledge he brings as he writes and presents continuing education material. Mr. Garverick is a member of the Arizona Society of Certified Public Accountants and the American Institute of Certified Public Accountants.',
  ],
};

const FAQS: { q: string; a: string }[] = [
  {
    q: 'What is a Live Webinar Group Internet-Based Credit?',
    a: 'On Demand QAS (Quality Assurance Service) is a NASBA and other regulatory bodies approved program designed for Professionals to complete their Continuing Professional Education credits through self-paced, interactive courses that meet the highest standards of quality and compliance. We are approved by NASBA, IRS, CFP Board, HRCI, SHRM, Payroll Org, FP Canada, and 25+ other regulatory bodies.',
  },
  { q: 'How do I earn credits through live webinars?', a: 'Attend the full session and respond to the polling questions shown during it. Your credits are added once the session ends.' },
  { q: 'Are the live webinars approved by NASBA and other regulatory bodies?', a: 'Yes. The credits each qualification can earn, and whether they are approved or eligible, are listed in the Credits tab.' },
  { q: 'What are the requirements to maintain compliance with live webinar courses?', a: 'Stay for the whole session and answer the required number of polling questions. The Compliance tab lists the course level, instructional method and prerequisites.' },
  { q: 'How can I access my webinar completion certificates?', a: 'Certificates are issued once you complete the course and can be found in Profile › Credit Certificates.' },
  { q: 'How are credits reported to governing bodies?', a: 'IRS credits are reported for you when your PTIN is added in Basic Details. For other bodies, download your certificate and submit it as they require.' },
];

const RATING_BARS = [
  { label: 'Excellent', share: 86 },
  { label: 'Very Good', share: 64 },
  { label: 'Average', share: 24 },
  { label: 'Poor', share: 12 },
  { label: 'Terrible', share: 5 },
];
const REVIEWS = [
  { name: 'Vikkielea Choroski, EA', rating: 4.6, text: 'I learned what I was looking for and more; I left with a complete understanding of basis and why it is important. Instructor did an amazing job!', helpful: 12 },
  { name: 'Marcus Bennett, CPA', rating: 5, text: 'Clear walk-through of Form 706 and the DSUE election. The case study at the end tied everything together.', helpful: 8 },
  { name: 'Priya Raman, CFP', rating: 4.5, text: 'Practical and well paced. I now have a checklist I can use with clients after the first spouse passes.', helpful: 5 },
  { name: 'Daniel Ortiz, EA', rating: 4, text: 'Good refresher on portability. Would have liked a few more examples on state estate taxes.', helpful: 3 },
];

const RECOMMEND_TOPICS = ['Business Management', 'Accounting', 'Taxes', 'Cybersecurity'];

/* ------------------------- Eligible qualifications ------------------------- */

/** Courses mapped to more qualifications than the catalogue lists (demo) */
const QUALS_OF: Record<string, string[]> = {
  'payroll-obbb': ['CPA (US)', 'EA', 'AFSP', 'SHRM - CP', 'CRTP'],
  'form-1099': ['CPA (US)', 'EA', 'AFSP', 'SHRM - CP', 'CRTP'],
};
const GAP = 8;

const QualChip: React.FC<{ q: string }> = ({ q }) => (
  <span className="h-8 pl-2 pr-3 shrink-0 rounded-lg bg-mc-primary-tint border border-[#C4BBFB] flex items-center gap-1.5 text-[12px] font-semibold text-mc-indigo whitespace-nowrap">
    <BadgeCheck className="w-4 h-4 text-mc-primary" aria-hidden="true" />
    {q}
  </span>
);
const MORE_CHIP = 'h-8 px-3 shrink-0 rounded-lg bg-mc-primary-soft border border-[#C4BBFB] text-[12px] font-semibold text-mc-indigo whitespace-nowrap';

/**
 * "Eligible for Your Qualifications": one row only. As many chips as fit, then "+N more" at the end of the same row,
 * which opens the full list.
 */
const EligibleFor: React.FC<{ quals: string[] }> = ({ quals }) => {
  const row = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(quals.length);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const el = row.current;
    const m = measure.current;
    if (!el || !m) return;
    const count = () => {
      const kids = [...m.children] as HTMLElement[];
      const widths = kids.slice(0, quals.length).map((k) => k.offsetWidth);
      const more = kids[quals.length]?.offsetWidth ?? 80;
      const room = el.clientWidth;
      let used = 0;
      let k = 0;
      for (; k < widths.length; k++) {
        const next = used + (k ? GAP : 0) + widths[k];
        const rest = k + 1 < widths.length ? GAP + more : 0;
        if (next + rest > room) break;
        used = next;
      }
      setFit(Math.max(1, k));
    };
    count();
    const ro = new ResizeObserver(count);
    ro.observe(el);
    return () => ro.disconnect();
  }, [quals]);

  const hidden = quals.length - fit;
  return (
    <section className="mt-4" aria-label="Eligible for Your Qualifications">
      <h3 className="text-[12px] leading-[18px] font-semibold text-mc-muted">Eligible for Your Qualifications</h3>
      <div ref={row} className="relative mt-2 flex gap-2 overflow-hidden">
        {quals.slice(0, fit).map((q) => (
          <QualChip key={q} q={q} />
        ))}
        {hidden > 0 && (
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={`${MORE_CHIP} cursor-pointer active:opacity-70`} aria-label={`Show all ${quals.length} qualifications`}>
            +{hidden} more
          </button>
        )}
        {/* Off-screen copy at natural width, to know what fits */}
        <div ref={measure} className="absolute left-0 top-0 flex gap-2 invisible pointer-events-none" aria-hidden="true">
          {quals.map((q) => (
            <QualChip key={q} q={q} />
          ))}
          <span className={MORE_CHIP}>+{quals.length} more</span>
        </div>
      </div>

      <BottomSheet isOpen={open} onClose={() => setOpen(false)} maxHeight="max-h-[70%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <McSheetHeader title="Eligible Qualifications" onClose={() => setOpen(false)} />
        <ul className="px-4 pb-6 flex flex-wrap gap-2">
          {quals.map((q) => (
            <li key={q}>
              <QualChip q={q} />
            </li>
          ))}
        </ul>
      </BottomSheet>
    </section>
  );
};

/* ------------------------------ Learning formats ------------------------------ */

/** Courses offered in more than one learning method (demo); the rest have only the one on their card */
const FORMATS_OF: Record<string, string[]> = {
  'payroll-obbb': ['On Demand', 'Live Webinars'],
  'wages-1040': ['Live Webinars', 'On Demand'],
};

/** The learning method under the title: a plain tag, or with more than one, a picker that opens the list */
const FormatChip: React.FC<{ formats: string[]; value: string; onChange: (f: string) => void }> = ({ formats, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const m = METHOD[value] ?? METHOD['On Demand'];
  const Icon = m.icon;
  const body = (
    <>
      <Icon className="w-4 h-4 text-mc-primary" aria-hidden="true" />
      {m.label}
    </>
  );
  if (formats.length < 2) return <span className="h-8 pl-2.5 pr-3 rounded-lg border border-mc-line-strong inline-flex items-center gap-1.5 text-[12px] font-semibold text-mc-ink-2">{body}</span>;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Learning method: ${m.label}. Change`}
        className="h-8 pl-2.5 pr-2 rounded-lg border border-mc-line-strong bg-white inline-flex items-center gap-1.5 text-[12px] font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
      >
        {body}
        <span className="ml-0.5 w-px h-4 bg-mc-line" aria-hidden="true" />
        <ChevronDown className="w-4 h-4 text-mc-muted" aria-hidden="true" />
      </button>
      <BottomSheet isOpen={open} onClose={() => setOpen(false)} className="font-mc text-mc-ink">
        <McSheetHandle />
        <McSheetHeader title="Select Learning Method" onClose={() => setOpen(false)} />
        <div className="px-4 pb-6 space-y-2" role="radiogroup" aria-label="Learning method">
          {formats.map((f) => {
            const fm = METHOD[f] ?? METHOD['On Demand'];
            const FIcon = fm.icon;
            const on = f === value;
            return (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  onChange(f);
                  setOpen(false);
                }}
                className={`w-full min-h-14 px-3.5 rounded-xl border flex items-center gap-3 text-left cursor-pointer transition-colors ${on ? 'bg-mc-primary-tint border-[#C4BBFB]' : 'bg-white border-mc-line active:bg-mc-page'}`}
              >
                <span className={`w-9 h-9 shrink-0 rounded-lg flex items-center justify-center ${on ? 'bg-white text-mc-primary' : 'bg-mc-page text-mc-text'}`} aria-hidden="true">
                  <FIcon className="w-[18px] h-[18px]" />
                </span>
                <span className={`flex-1 text-[14px] ${on ? 'font-semibold text-mc-ink' : 'font-medium text-mc-ink-2'}`}>{fm.label}</span>
                <span className={`w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${on ? 'border-mc-primary' : 'border-mc-line-strong'}`} aria-hidden="true">
                  {on && <span className="w-2.5 h-2.5 rounded-full bg-mc-primary" />}
                </span>
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
};

/* ------------------------- Credit expiry per qualification ------------------------- */

/**
 * Courses whose credit expires on a different date for each qualification (demo: Payroll After the OBBB).
 * Dates are days from today, so the demo always reads the same: soonest first.
 */
const EXPIRY_DAYS: Record<string, { qualification: string; days: number }[]> = {
  'payroll-obbb': [
    { qualification: 'CFP (CA)', days: 1 },
    { qualification: 'FPC', days: 3 },
    { qualification: 'QAFP', days: 5 },
    { qualification: 'CFP (US)', days: 7 },
  ],
};
type ExpiryRow = { qualification: string; days: number; date: string };
const expiriesOf = (id: string): ExpiryRow[] | null => {
  const rows = EXPIRY_DAYS[id];
  if (!rows) return null;
  const today = new Date();
  return [...rows]
    .sort((a, b) => a.days - b.days)
    .map((r) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + r.days);
      return { ...r, date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) };
    });
};

/** "Limited Time to Complete This Course": each qualification's expiry date and the days left */
const CreditExpirySheet: React.FC<{ isOpen: boolean; rows: ExpiryRow[]; onClose: () => void }> = ({ isOpen, rows, onClose }) => (
  <BottomSheet isOpen={isOpen} onClose={onClose} maxHeight="max-h-[88%]" className="font-mc text-mc-ink">
    <McSheetHandle />
    <div className="pl-4 pr-1.5 pt-2 pb-3 flex items-start gap-3 shrink-0">
      <span className="w-10 h-10 shrink-0 rounded-xl bg-[#FEF0C7] text-[#DC6803] flex items-center justify-center" aria-hidden="true">
        <Clock className="w-5 h-5" />
      </span>
      <div className="flex-1 min-w-0 pt-0.5">
        <h2 className="text-lg leading-6 font-semibold text-mc-ink">Limited Time to Complete</h2>
        <p className="mt-0.5 text-[12px] leading-[18px] text-mc-muted">Credit for each qualification expires on its own date.</p>
      </div>
      <button type="button" onClick={onClose} className="-mt-1 w-12 h-12 shrink-0 flex items-center justify-center text-mc-text cursor-pointer" aria-label="Close">
        <X className="w-5 h-5" />
      </button>
    </div>
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-2">
      {/* Phone-width table: qualification and date on the left, days remaining on the right */}
      <div className="rounded-xl border border-mc-line overflow-hidden">
        <div className="px-3.5 h-9 bg-mc-page flex items-center justify-between text-[10.5px] font-semibold tracking-wide text-mc-muted uppercase">
          <span>Qualification · Credit Expiry Date</span>
          <span>Days Remaining</span>
        </div>
        <ul>
          {rows.map((r) => {
            const urgent = r.days <= 3;
            return (
              <li key={r.qualification} className="px-3.5 py-3 border-t border-mc-line flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm leading-5 font-semibold text-mc-ink">{r.qualification}</p>
                  <p className="mt-0.5 text-[12px] leading-[18px] text-mc-text">{r.date}</p>
                </div>
                <span
                  className={`h-6 px-2.5 shrink-0 rounded-full text-[12px] font-semibold flex items-center ${urgent ? 'bg-[#FEE4E2] text-[#B42318]' : 'bg-[#FEF0C7] text-[#B54708]'}`}
                >
                  {r.days} {r.days === 1 ? 'day' : 'days'}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <ul className="mt-3 p-3.5 rounded-xl bg-[#FFFAEB] border border-[#FEDF89] space-y-2 list-disc pl-7 text-[12px] leading-[18px] text-[#93370D]">
        <li>Finish all course activities before a qualification’s expiry date to get its credit and certificate.</li>
        <li>Miss a date and that qualification’s credit and certificate are lost. The others stay eligible.</li>
      </ul>
    </div>
    <div className="shrink-0 px-4 pt-3 pb-6">
      <button type="button" onClick={onClose} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
        Close
      </button>
    </div>
  </BottomSheet>
);

const TABS = [
  { id: 'course', label: 'Course' },
  { id: 'credits', label: 'Credits' },
  { id: 'compliance', label: 'Compliance' },
  { id: 'instructor', label: 'Instructor' },
  { id: 'faqs', label: 'FAQ’s' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'recommended', label: 'Recommended' },
];

/* --------------------------------- Pieces --------------------------------- */

const Ticks: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="mt-3 space-y-3">
    {items.map((t) => (
      <li key={t} className="flex items-start gap-3 text-sm leading-5 text-mc-text">
        <span className="mt-px w-5 h-5 shrink-0 rounded-full bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
          <Check className="w-3 h-3 stroke-[3]" />
        </span>
        {t}
      </li>
    ))}
  </ul>
);

const H: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <h3 className={`text-[15px] leading-6 font-semibold text-mc-ink ${className}`}>{children}</h3>
);

const Stars: React.FC<{ value: number }> = ({ value }) => (
  <span className="flex items-center gap-0.5" aria-label={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((i) => {
      const Icon = value >= i ? Star : value >= i - 0.5 ? StarHalf : Star;
      return <Icon key={i} className={`w-4 h-4 ${value >= i - 0.5 ? 'fill-[#FDB022] text-[#FDB022]' : 'text-[#D0D5DD]'}`} aria-hidden="true" />;
    })}
  </span>
);

const initials = (name: string) =>
  name
    .split(',')[0]
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

const Avatar: React.FC<{ name: string; size?: string }> = ({ name, size = 'w-11 h-11 text-sm' }) => (
  <span className={`${size} shrink-0 rounded-full bg-mc-primary-soft text-mc-indigo font-bold flex items-center justify-center`} aria-hidden="true">
    {initials(name)}
  </span>
);

/* ---------------------------------- Panes ---------------------------------- */

const CoursePane: React.FC = () => (
  <div className="space-y-6">
    <section>
      <H>Learning Objective</H>
      <Ticks items={OBJECTIVES} />
    </section>
    <section>
      <H>Course Overview</H>
      {OVERVIEW.map((p) => (
        <p key={p.slice(0, 20)} className="mt-3 text-sm leading-[22px] text-mc-text">
          {p}
        </p>
      ))}
    </section>
    <section>
      <H>Major Topics:</H>
      <Ticks items={MAJOR_TOPICS} />
    </section>
    <p className="text-[15px] leading-6 font-semibold text-mc-ink">{CLOSING}</p>
    <p className="text-sm leading-[22px] text-mc-text">{EA_NOTE}</p>
    <Ticks items={VIEW_MORE} />
  </div>
);

const CreditsPane: React.FC<{ method: string }> = ({ method }) => (
  <section>
    <H>{method} Credits for All Qualifications</H>
    <div className="mt-3 rounded-xl border border-mc-line overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-mc-primary-tint">
          <tr className="text-[12px] font-semibold text-mc-ink-2">
            <th className="px-3 py-2.5">License details</th>
            <th className="px-2 py-2.5 w-16 text-center">Credits</th>
            <th className="px-2 py-2.5 w-[84px] text-center">Status</th>
          </tr>
        </thead>
        <tbody>
          {CREDIT_ROWS.map((r, i) => (
            <tr key={i} className="border-t border-mc-line">
              <td className="px-3 py-2.5 text-[12px] leading-[18px] text-mc-text">{r.license}</td>
              <td className="px-2 py-2.5 text-[12px] text-mc-text text-center whitespace-nowrap">2 CPE</td>
              <td className="px-2 py-2.5 text-center">
                <span
                  className={`inline-flex w-[68px] h-6 rounded-md border text-[10.5px] font-semibold items-center justify-center ${
                    r.status === 'Approved' ? 'bg-[#ECFDF3] border-[#ABEFC6] text-[#067647]' : 'bg-[#FFFAEB] border-[#FEDF89] text-[#B54708]'
                  }`}
                >
                  {r.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const CompliancePane: React.FC<{ credits: number }> = ({ credits }) => {
  const facts: { label: string; value: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { label: 'Credits', value: String(credits), icon: Award },
    { label: 'Course Level', value: 'Basic', icon: Signal },
    { label: 'Instructional Method', value: 'QAS Self-Study', icon: MonitorPlay },
    { label: 'Pre-requisites', value: 'None', icon: ListChecks },
    { label: 'Advance Preparation', value: 'None', icon: BookOpen },
  ];
  return (
    <div className="space-y-6">
      <section>
        <H>Additional Information</H>
        <dl className="mt-3 p-4 rounded-2xl bg-mc-primary-tint border border-[#E4DFFD] grid grid-cols-2 gap-x-3 gap-y-4">
          {facts.map(({ label, value, icon: Icon }, i) => (
            // An odd one out at the end takes the whole row, so there's no gap beside it
            <div key={label} className={`flex items-center gap-2.5 min-w-0 ${i === facts.length - 1 && facts.length % 2 ? 'col-span-2' : ''}`}>
              <span className="w-9 h-9 shrink-0 rounded-lg bg-white border border-[#E4DFFD] text-mc-primary flex items-center justify-center" aria-hidden="true">
                <Icon className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0">
                <dt className="text-[12px] leading-4 text-mc-muted">{label}</dt>
                <dd className="mt-0.5 text-sm leading-5 font-semibold text-mc-ink">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <H>Approved by</H>
        <div className="mt-3 p-4 rounded-2xl bg-mc-primary-tint border border-[#C4BBFB]">
          <div className="flex items-start gap-3">
            <span className="w-14 h-14 shrink-0 rounded-xl bg-white border border-[#E4DFFD] flex flex-col items-center justify-center text-[#1D3A8A] leading-none" aria-hidden="true">
              <span className="text-lg font-black tracking-tight">CPE</span>
              <span className="mt-0.5 text-[7px] font-bold tracking-widest">SPONSORS</span>
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-mc-ink">NASBA APPROVED</p>
              <p className="mt-0.5 text-[12px] leading-[18px] text-mc-text">MY-CPE LLC, 1600 Highway 6 south, suite 250, sugar land, TX, 77478</p>
            </div>
          </div>
          <p className="mt-3 text-[12px] leading-[19px] text-mc-text">{NASBA_TEXT}</p>
        </div>
      </section>
    </div>
  );
};

const InstructorPane: React.FC<{ onMore: () => void }> = ({ onMore }) => (
  <section>
    <H>About Instructor</H>
    <div className="mt-3 flex items-center gap-3">
      <Avatar name={INSTRUCTOR.name} size="w-16 h-16 text-lg" />
      <div className="min-w-0">
        <p className="text-[15px] leading-6 font-semibold text-mc-ink">
          {INSTRUCTOR.name} {INSTRUCTOR.credentials}
        </p>
        <p className="text-[12px] leading-[18px] text-mc-muted">{INSTRUCTOR.role}</p>
      </div>
    </div>
    <p className="mt-3 text-sm leading-[22px] text-mc-text line-clamp-6">{INSTRUCTOR.bio[0]}</p>
    <button type="button" onClick={onMore} className="mt-1 h-8 text-sm font-semibold text-mc-primary underline underline-offset-2 cursor-pointer active:opacity-60">
      See More
    </button>
  </section>
);

const FaqPane: React.FC<{ method: string }> = ({ method }) => {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section>
      <H>{method} FAQ’s</H>
      <ul className="mt-2 -mx-4">
        {FAQS.map((f, i) => {
          const on = open === i;
          return (
            <li key={f.q} className="border-b border-mc-line last:border-b-0">
              <button
                type="button"
                onClick={() => setOpen(on ? null : i)}
                aria-expanded={on}
                className="w-full px-4 py-3.5 flex items-start gap-3 text-left cursor-pointer active:bg-mc-page"
              >
                <span className={`flex-1 text-sm leading-5 ${on ? 'font-semibold text-mc-primary' : 'font-medium text-mc-ink-2'}`}>{f.q}</span>
                <ChevronDown className={`mt-0.5 w-5 h-5 shrink-0 transition-transform duration-200 ${on ? 'rotate-180 text-mc-primary' : 'text-mc-muted'}`} aria-hidden="true" />
              </button>
              {on && <p className="px-4 pb-4 -mt-1 text-sm leading-[22px] text-mc-text animate-in fade-in duration-150">{f.a}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

const ReviewsPane: React.FC<{ rating: number }> = ({ rating }) => {
  const [helped, setHelped] = useState<number[]>([]);
  return (
    <div>
      <section>
        <H>Reviews and Ratings</H>
        <p className="mt-2 flex items-baseline gap-1.5">
          <span className="text-2xl font-semibold text-mc-primary">{rating.toFixed(1)}</span>
          <span className="text-sm text-mc-text">out of 5</span>
        </p>
        <ul className="mt-3 space-y-2.5">
          {RATING_BARS.map((b) => (
            <li key={b.label} className="flex items-center gap-3">
              <span className="w-[72px] shrink-0 text-[12px] text-mc-text">{b.label}</span>
              <span className="flex-1 h-2 rounded-full bg-mc-line overflow-hidden" aria-hidden="true">
                <span className="block h-full rounded-full bg-mc-primary" style={{ width: `${b.share}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <ul className="mt-5 -mx-4 border-t border-mc-line">
        {REVIEWS.map((r, i) => {
          const on = helped.includes(i);
          return (
            <li key={r.name} className="px-4 py-4 border-b border-mc-line last:border-b-0">
              <div className="flex items-center gap-3">
                <Avatar name={r.name} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-mc-ink truncate">{r.name}</p>
                  <p className="mt-0.5 flex items-center gap-1.5">
                    <span className="text-[12px] font-semibold text-[#DC6803]">{r.rating.toFixed(1)}</span>
                    <Stars value={r.rating} />
                  </p>
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-[22px] text-mc-text">{r.text}</p>
              <button
                type="button"
                onClick={() => setHelped((p) => (on ? p.filter((x) => x !== i) : [...p, i]))}
                aria-pressed={on}
                className={`mt-2 -ml-1 h-8 px-1 flex items-center gap-1.5 text-[12px] font-medium cursor-pointer active:opacity-60 ${on ? 'text-mc-primary' : 'text-mc-text'}`}
              >
                <ThumbsUp className={`w-4 h-4 ${on ? 'fill-current' : ''}`} aria-hidden="true" />
                Helpful{r.helpful + (on ? 1 : 0) > 0 ? ` (${r.helpful + (on ? 1 : 0)})` : ''}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const RecommendedPane: React.FC<{
  currentId: string;
  bookmarks: string[];
  onBookmark: (id: string) => void;
  onOpenCourse: (c: CourseInfo) => void;
  onEditTopics: () => void;
  onSeeAll: () => void;
}> = ({ currentId, bookmarks, onBookmark, onOpenCourse, onEditTopics, onSeeAll }) => {
  const [topic, setTopic] = useState(RECOMMEND_TOPICS[0]);
  const at = RECOMMEND_TOPICS.indexOf(topic);
  // Demo: each topic shows a different slice of the catalogue
  const list = CATALOG.filter((c) => c.id !== currentId)
    .slice(at * 3)
    .concat(CATALOG.filter((c) => c.id !== currentId))
    .slice(0, 6);
  return (
    <section>
      <div className="flex items-center justify-between">
        <H>Recommended Courses</H>
        <div className="-mr-1 flex items-center">
          <button type="button" onClick={onEditTopics} className="w-9 h-9 flex items-center justify-center text-mc-muted cursor-pointer active:text-mc-ink-2" aria-label="Edit learning preferences">
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" onClick={onSeeAll} className="h-9 px-1 text-sm font-semibold text-mc-primary cursor-pointer active:opacity-60">
            See all
          </button>
        </div>
      </div>
      <div className="mt-2 -mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar" role="tablist" aria-label="Topic">
        {RECOMMEND_TOPICS.map((t) => {
          const on = t === topic;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTopic(t)}
              className={`h-8 px-3 shrink-0 rounded-full border text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                on ? 'bg-mc-primary-tint border-[#C4BBFB] text-mc-indigo font-semibold' : 'bg-white border-mc-line-strong text-mc-text active:bg-mc-page'
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>
      <McRow className="mt-3 -mx-4 px-4 gap-3 pb-1">
        {list.map((c) => (
          <div key={`${topic}-${c.id}`} className="w-[168px] shrink-0 animate-in fade-in duration-200">
            <CourseCard c={c} saved={bookmarks.includes(c.id)} onSave={() => onBookmark(c.id)} onOpen={() => onOpenCourse(courseInfoOf(c))} />
          </div>
        ))}
      </McRow>
    </section>
  );
};

/* ---------------------------------- Screen ---------------------------------- */

/**
 * Course Details (Library / My Course / Home): the course, then sticky tabs. The button at the bottom follows the
 * learner along: Start Learning → (registered) Watch Now → Resume with how much is done.
 */
export const McCourseDetails: React.FC<{
  course: CourseInfo;
  /** undefined: not registered yet; 0: registered; 1–100: % watched */
  progress?: number;
  subscriber: boolean;
  bookmarks: string[];
  onBookmark: (id: string) => void;
  onBack: () => void;
  onRegister: () => void;
  onWatch: () => void;
  onSubscribe: () => void;
  onOpenCourse: (c: CourseInfo) => void;
  onEditTopics: () => void;
  onSeeAll: () => void;
  /** Guest: every course asks to create an account first */
  onCreateAccount?: () => void;
}> = ({ course, progress, subscriber, bookmarks, onBookmark, onBack, onRegister, onWatch, onSubscribe, onOpenCourse, onEditTopics, onSeeAll, onCreateAccount }) => {
  const [tab, setTab] = useState('course');
  const [starting, setStarting] = useState(false);
  const [congrats, setCongrats] = useState(false);
  const [bio, setBio] = useState(false);
  const [expiryOpen, setExpiryOpen] = useState(false);
  const quals = QUALS_OF[course.id] ?? course.qualifications ?? [];
  const expiries = useMemo(() => (onCreateAccount ? null : expiriesOf(course.id)), [course.id, onCreateAccount]);
  const [toast, setToast] = useState<McToastData | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const tabsTop = useRef<HTMLDivElement>(null);

  // Every learning method it comes in; the one its card showed is picked first
  const formats = useMemo(() => {
    const all = FORMATS_OF[course.id] ?? [];
    return [course.learning, ...all.filter((f) => f !== course.learning)];
  }, [course.id, course.learning]);
  const [format, setFormat] = useState(course.learning);
  const [formatFor, setFormatFor] = useState(course.id);
  if (formatFor !== course.id) {
    setFormatFor(course.id);
    setFormat(course.learning);
  }
  const method = METHOD[format] ?? METHOD['On Demand'];
  const saved = bookmarks.includes(course.id);
  const registered = progress !== undefined;
  const started = (progress ?? 0) > 0;
  const done = (progress ?? 0) >= 100;

  // Switching tab once the tabs are stuck: the new tab starts right under them
  const pick = (id: string) => {
    setTab(id);
    const s = scroller.current;
    const top = tabsTop.current?.offsetTop ?? 0;
    if (s && s.scrollTop > top) s.scrollTo({ top });
  };

  const start = () => {
    setStarting(true);
    window.setTimeout(() => {
      setStarting(false);
      onRegister();
      setCongrats(true);
    }, 700);
  };

  const share = async () => {
    const url = `${window.location.origin}/course/${course.id}`;
    try {
      if (navigator.share) await navigator.share({ title: course.title, url });
      else {
        await navigator.clipboard?.writeText(url);
        setToast({ id: Date.now(), text: 'Course link copied.', tone: 'success' });
      }
    } catch {
      /* closed the share sheet */
    }
  };

  const silver = MYCPE_PLANS.find((p) => p.id === 'Silver')?.price ?? '$199';
  const cta = onCreateAccount ? (
    <button type="button" onClick={onCreateAccount} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
      {FREE_COURSES.some((f) => f.id === course.id) ? 'Create Account to Access Free Course' : 'Create Account to Access This Course'}
    </button>
  ) : !subscriber ? (
    // Not subscribed: the course is the same, the button opens the plans
    <button type="button" onClick={onSubscribe} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
      Subscribe @ {silver}/yr
    </button>
  ) : !registered ? (
    <button
      type="button"
      onClick={start}
      disabled={starting}
      className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-pressed disabled:opacity-80"
    >
      {starting ? 'Starting…' : 'Start Learning'}
      {!starting && <ArrowRight className="w-5 h-5" aria-hidden="true" />}
    </button>
  ) : done ? (
    // Finished: it can be watched again
    <button type="button" onClick={onWatch} className="w-full h-12 rounded-xl border border-mc-primary bg-white text-mc-primary text-base font-semibold flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-tint">
      <RotateCcw className="w-4 h-4" aria-hidden="true" />
      Watch Again
    </button>
  ) : !started ? (
    <button type="button" onClick={onWatch} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-pressed">
      Watch Now
      <ArrowRight className="w-5 h-5" aria-hidden="true" />
    </button>
  ) : (
    // Resume: the button fills up as much as has been watched
    <button
      type="button"
      onClick={onWatch}
      className="relative w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold overflow-hidden cursor-pointer active:bg-mc-primary-pressed"
      aria-label={`Resume, ${progress}% completed`}
    >
      <span className="absolute inset-y-0 left-0 bg-white/15" style={{ width: `${progress}%` }} aria-hidden="true" />
      <span className="relative flex items-center justify-center gap-2">
        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
        Resume
        <span className="h-6 px-2 rounded-full bg-white/20 text-[12px] font-bold tabular-nums flex items-center">{progress}%</span>
      </span>
    </button>
  );

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-white">
      <McPageHeader
        title="Continuing Education"
        onBack={onBack}
        action={
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => onBookmark(course.id)}
              aria-pressed={saved}
              className="w-10 h-10 flex items-center justify-center text-mc-ink-2 cursor-pointer active:opacity-60"
              aria-label={saved ? 'Remove from saved' : 'Save course'}
            >
              <Bookmark className={`w-5 h-5 ${saved ? 'fill-mc-primary text-mc-primary' : ''}`} />
            </button>
            <button type="button" onClick={share} className="w-10 h-10 flex items-center justify-center text-mc-ink-2 cursor-pointer active:opacity-60" aria-label="Share course">
              <Share2 className="w-5 h-5" />
            </button>
          </div>
        }
      />

      <div ref={scroller} className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar">
        <div className="px-4 pt-2 pb-5">
          <FormatChip formats={formats} value={format} onChange={setFormat} />
          <h2 className="mt-3 text-lg leading-[26px] font-semibold text-mc-ink">{course.title}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-mc-text">
            {course.credits} {course.credits === 1 ? 'Credit' : 'Credits'}
            <span className="w-1 h-1 rounded-full bg-mc-muted" aria-hidden="true" />
            <Star className="w-4 h-4 fill-[#FDB022] text-[#FDB022]" aria-hidden="true" />
            {course.rating.toFixed(1)}
          </p>

          {expiries && (
            // Credit expires at different times per qualification: said up front, with the dates one tap away
            <div className="mt-3 p-3 rounded-xl bg-[#FFFAEB] border border-[#FEDF89] flex items-start gap-2.5" role="note">
              <CircleAlert className="mt-px w-[18px] h-[18px] shrink-0 text-[#DC6803]" aria-hidden="true" />
              <p className="text-[12px] leading-[18px] text-[#93370D]">
                Credit for each qualification expires on a different date. Finish before yours expires.{' '}
                <button type="button" onClick={() => setExpiryOpen(true)} aria-haspopup="dialog" className="font-semibold text-mc-primary underline underline-offset-2 cursor-pointer active:opacity-60">
                  View Credit Expiry Dates
                </button>
              </p>
            </div>
          )}

          {quals.length > 0 && <EligibleFor quals={quals} />}

          <div className="mt-4 rounded-2xl border border-mc-line overflow-hidden shadow-[0_4px_14px_-6px_rgba(16,24,40,0.15)]">
            <div className="relative aspect-[16/8] bg-mc-page">
              <img src={course.image} alt="" className="w-full h-full object-cover" draggable={false} />
              {started && (
                <span className="absolute inset-x-0 bottom-0 h-1 bg-black/25" aria-hidden="true">
                  <span className="block h-full bg-mc-primary" style={{ width: `${progress}%` }} />
                </span>
              )}
            </div>
            <dl className="p-3.5 grid grid-cols-2 gap-x-3 gap-y-3">
              <div className="flex items-start gap-2">
                <UserRound className="mt-0.5 w-4 h-4 shrink-0 text-mc-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="sr-only">Instructor</dt>
                  <dd className="text-[12px] leading-[18px] font-medium text-mc-ink-2">J. Patrick Garverick</dd>
                  <dd className="text-[12px] leading-[18px] text-mc-muted">CFP, CPA</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 w-4 h-4 shrink-0 text-mc-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-[12px] leading-[18px] text-mc-muted">Published on</dt>
                  <dd className="text-[12px] leading-[18px] font-medium text-mc-ink-2">Aug 22, 2021</dd>
                </div>
              </div>
              <div className="col-span-2 flex items-start gap-2">
                <FileText className="mt-0.5 w-4 h-4 shrink-0 text-mc-primary" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-[12px] leading-[18px] text-mc-muted">Subject Area</dt>
                  <dd className="text-[12px] leading-[18px] font-medium text-mc-ink-2">Accounting &amp; Auditing (Governmental)</dd>
                </div>
              </div>
            </dl>
          </div>
        </div>

        {/* Tabs: stick to the top once the course above has scrolled away */}
        <div ref={tabsTop} aria-hidden="true" />
        <div className="sticky top-0 z-[2] bg-white border-b border-mc-line shadow-[0_6px_10px_-10px_rgba(16,24,40,0.35)]">
          <McTabBar items={TABS} value={tab} onChange={pick} label="Course details" />
        </div>

        <div key={tab} className="px-4 pt-4 pb-8 min-h-[60%] animate-in fade-in duration-150" role="tabpanel">
          {tab === 'course' && <CoursePane />}
          {tab === 'credits' && <CreditsPane method={method.label} />}
          {tab === 'compliance' && <CompliancePane credits={course.credits} />}
          {tab === 'instructor' && <InstructorPane onMore={() => setBio(true)} />}
          {tab === 'faqs' && <FaqPane method={method.label} />}
          {tab === 'reviews' && <ReviewsPane rating={course.rating} />}
          {tab === 'recommended' && (
            <RecommendedPane currentId={course.id} bookmarks={bookmarks} onBookmark={onBookmark} onOpenCourse={onOpenCourse} onEditTopics={onEditTopics} onSeeAll={onSeeAll} />
          )}
        </div>
      </div>

      <div data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
        {cta}
      </div>

      {expiries && <CreditExpirySheet isOpen={expiryOpen} rows={expiries} onClose={() => setExpiryOpen(false)} />}

      {/* Instructor: the full profile */}
      <BottomSheet isOpen={bio} onClose={() => setBio(false)} maxHeight="max-h-[85%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <McSheetHeader title="About Instructor" onClose={() => setBio(false)} />
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-6">
          <div className="flex items-center gap-3">
            <Avatar name={INSTRUCTOR.name} size="w-16 h-16 text-lg" />
            <div className="min-w-0">
              <p className="text-[15px] leading-6 font-semibold text-mc-ink">
                {INSTRUCTOR.name} {INSTRUCTOR.credentials}
              </p>
              <p className="text-[12px] leading-[18px] text-mc-muted">{INSTRUCTOR.role}</p>
            </div>
          </div>
          {INSTRUCTOR.bio.map((p) => (
            <p key={p.slice(0, 20)} className="mt-3 text-sm leading-[22px] text-mc-text">
              {p}
            </p>
          ))}
        </div>
      </BottomSheet>

      {congrats && <McSuccessPopup title="Congratulations!" text={`Your ${method.label} course has been successfully registered.`} onClose={() => setCongrats(false)} />}
      <McToast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
};
