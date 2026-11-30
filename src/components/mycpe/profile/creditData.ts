// Credit Certificates: one listing for MYCPE ONE, firm-issued and imported certificates (no UI here)
import { Allocation, blankCertificate, Certificate, CertFile, isSessionMode, newAllocation, newRow, newSession, SubmittedCertificate, toSubmitted, totalCredits } from '../certificates/certModel';

export type CertSource = 'mycpe' | 'firm' | 'imported';
export const SOURCE_LABEL: Record<CertSource, string> = {
  mycpe: 'MYCPE ONE Certificates',
  firm: 'Firm-Issued Certificates',
  imported: 'Imported Certificates',
};

export type CertStatus = 'completed' | 'evaluation';
export const STATUS_LABEL: Record<CertStatus, string> = { completed: 'Completed', evaluation: 'Evaluations to Complete' };

export interface SubjectCredit {
  area: string;
  credits: number;
}
/** One qualification and the subject areas it counts towards */
export interface QualBreakdown {
  qualification: string;
  subjects: SubjectCredit[];
}
export interface CreditSession {
  id: string;
  name: string;
  date: string;
  breakdown: QualBreakdown[];
}

/** Regulatory reporting, separate from completion */
export type Reporting =
  | { state: 'reported'; body: string }
  | { state: 'failed' | 'resubmitted'; body: 'IRS'; ptin: string };

export interface CreditCertificate {
  id: string;
  source: CertSource;
  title: string;
  /** Completion (or finish) dates; a conference can span more than one */
  dates: string[];
  delivery: string;
  learning: string | null;
  provider: string;
  /** One credit value for the whole certificate, where the system has one */
  credits?: number;
  subjects: string[];
  breakdown: QualBreakdown[];
  sessions: CreditSession[];
  status: CertStatus;
  reporting?: Reporting;
  /** Qualification-specific certificate files; with one or none, Download starts straight away */
  downloads: string[];
  /** Imported only */
  imported?: { submittedOn: string; file: CertFile };
}

export const creditText = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return `${r} ${r === 1 ? 'Credit' : 'Credits'}`;
};

export const qualTotal = (q: QualBreakdown) => q.subjects.reduce((s, x) => s + x.credits, 0);

/* ---------------------------------- Imported ---------------------------------- */

const breakdownOf = (allocations: Allocation[], oneField: boolean): QualBreakdown[] =>
  allocations.map((a) => ({
    qualification: a.qualification,
    subjects: (oneField ? a.rows.slice(0, 1) : a.rows).map((r) => ({ area: r.field ?? '', credits: Number(r.credits) || 0 })),
  }));

/** Totals per qualification across sessions (never added together across qualifications) */
export const qualificationTotals = (c: CreditCertificate): { qualification: string; credits: number }[] => {
  const all = c.sessions.length ? c.sessions.flatMap((s) => s.breakdown) : c.breakdown;
  const totals = new Map<string, number>();
  all.forEach((q) => totals.set(q.qualification, (totals.get(q.qualification) ?? 0) + qualTotal(q)));
  return [...totals].map(([qualification, credits]) => ({ qualification, credits }));
};

export const fromSubmitted = (s: SubmittedCertificate): CreditCertificate => {
  const c = s.source.certificate;
  const sessionMode = isSessionMode(c);
  const breakdown = sessionMode ? [] : breakdownOf(c.allocations, true);
  const sessions = sessionMode ? c.sessions.map((x) => ({ id: x.id, name: x.name.trim(), date: x.date, breakdown: breakdownOf(x.allocations, false) })) : [];
  const subjects = [...new Set((sessionMode ? sessions.flatMap((x) => x.breakdown) : breakdown).flatMap((q) => q.subjects.map((x) => x.area)).filter(Boolean))];
  return {
    id: s.id,
    source: 'imported',
    title: s.title,
    dates: s.dates,
    delivery: s.delivery,
    learning: s.learning,
    provider: s.provider,
    // One qualification, one value: that's the certificate's credit
    credits: !sessionMode && breakdown.length === 1 ? qualTotal(breakdown[0]) : undefined,
    subjects,
    breakdown,
    sessions,
    status: 'completed',
    downloads: [],
    imported: { submittedOn: s.submittedOn, file: s.source.file },
  };
};

/** The submitted certificate again, after a session was changed or removed */
export const resubmit = (s: SubmittedCertificate, certificate: Certificate): SubmittedCertificate => ({
  ...toSubmitted(certificate, s.source.file),
  submittedOn: s.submittedOn,
  hash: s.hash,
});

/* ---------------------------------- Demo data ---------------------------------- */

const q = (qualification: string, ...subjects: [string, number][]): QualBreakdown => ({ qualification, subjects: subjects.map(([area, credits]) => ({ area, credits })) });

/** Earned through MYCPE ONE or issued by the firm */
export const EARNED_CERTIFICATES: CreditCertificate[] = [
  {
    id: 'mycpe-iras',
    source: 'mycpe',
    title: 'Practical Guide to IRAs – Contributions & Distributions for Traditional, Roth, SEP & SIMPLE IRAs',
    dates: ['2026-09-14'],
    delivery: 'Self Study Program',
    learning: 'On Demand',
    provider: 'MYCPE ONE',
    credits: 8,
    subjects: ['Taxes'],
    breakdown: [q('Alaska - CPA (US)', ['Taxes', 8]), q('CMA', ['Taxes', 8]), q('EA', ['Federal Tax Law Updates', 8])],
    sessions: [],
    status: 'completed',
    downloads: ['Alaska - CPA (US)', 'CMA', 'EA'],
  },
  {
    id: 'firm-qdro',
    source: 'firm',
    title: 'Qualified Domestic Relations Order (QDROs) – What you need to know',
    dates: ['2026-09-18'],
    delivery: 'Self Study Program',
    learning: 'On Demand',
    provider: 'MYCPE ONE',
    credits: 1.5,
    subjects: ['Finance'],
    breakdown: [q('Alaska - CPA (US)', ['Finance', 1.5])],
    sessions: [],
    status: 'completed',
    reporting: { state: 'reported', body: 'IDFA' },
    downloads: ['Alaska - CPA (US)'],
  },
  {
    id: 'mycpe-estate',
    source: 'mycpe',
    title: 'The Role of Estate and Gift Tax in Financial Planning',
    dates: ['2026-09-09'],
    delivery: 'Self Study Program',
    learning: 'E-Books',
    provider: 'MYCPE ONE',
    credits: 1,
    subjects: ['Taxes'],
    breakdown: [q('EA', ['Taxes', 1])],
    sessions: [],
    status: 'completed',
    reporting: { state: 'failed', body: 'IRS', ptin: '65785755' },
    downloads: ['EA'],
  },
  {
    id: 'firm-ethics',
    source: 'firm',
    title: 'Firm Ethics & Independence Refresher 2026',
    dates: ['2026-09-02'],
    delivery: 'Group Program',
    learning: 'Live Webinars',
    provider: 'MYCPE ONE',
    credits: 1,
    subjects: ['Ethics'],
    breakdown: [q('Alaska - CPA (US)', ['Ethics', 1])],
    sessions: [],
    status: 'evaluation',
    downloads: ['Alaska - CPA (US)'],
  },
  {
    id: 'mycpe-1120s',
    source: 'mycpe',
    title: 'Form 1120S in Lacerte: Getting Started with Setup & Basic Information',
    dates: ['2026-08-22'],
    delivery: 'Self Study Program',
    learning: 'Podcasts',
    provider: 'MYCPE ONE',
    credits: 1,
    subjects: ['Taxes'],
    breakdown: [q('Alaska - CPA (US)', ['Taxes', 1])],
    sessions: [],
    status: 'evaluation',
    downloads: ['Alaska - CPA (US)'],
  },
];

const alloc = (qualification: string, ...fields: [string, string][]): Allocation => newAllocation(qualification, fields.map(([f, c]) => newRow(f, c)));
const file = (id: string, name: string, size: number, sample?: number): CertFile => ({ id, name, size, kind: name.endsWith('.jpg') ? 'JPG' : 'PDF', sample, status: 'uploaded' });
const submitted = (certificate: Certificate, f: CertFile, submittedOn: string): SubmittedCertificate => ({
  ...toSubmitted({ ...certificate, reviewed: true }, f),
  submittedOn,
  // Not the Quick Fill samples' files, so those can still be uploaded as new
  hash: undefined,
});

/** Imported earlier (no AI tags: they were reviewed and submitted) */
export const importedSeed = (): SubmittedCertificate[] => [
  submitted(
    blankCertificate('imp-engage', {
      title: 'AICPA ENGAGE 2026',
      delivery: 'Group Program',
      learning: 'Virtual Conference',
      multiple: true,
      provider: 'AICPA',
      sessions: [
        newSession('2026-06-11', 'Income Tax Planning With High-Exemption Amounts', [alloc('Alaska - CPA (US)', ['Taxes', '1.5'], ['Auditing', '1.5']), alloc('CA - Ireland', ['Accounting & Auditing', '1.5'])]),
        newSession('2026-06-11', 'Navigating the Estate and Gift Tax IRS Labyrinth', [alloc('EA', ['Federal Ethics', '1.0'])]),
      ],
    }),
    file('imp-engage', 'AICPA-ENGAGE-2026-Certificate.pdf', 1_884_160),
    '2026-06-14'
  ),
  submitted(
    blankCertificate('imp-reporting', {
      title: 'Financial Reporting Update for Private Companies',
      date: '2026-09-15',
      delivery: 'Group Program',
      learning: 'In-Person Events',
      multiple: false,
      provider: 'AICPA',
      allocations: [alloc('Idaho - CPA (US)', ['Finance', '2.0'])],
    }),
    file('imp-reporting', 'Financial-Reporting-Update.pdf', 948_224),
    '2026-09-17'
  ),
  submitted(
    blankCertificate('imp-conference', {
      title: 'Annual Accounting and Finance Conference',
      delivery: 'Group Program',
      learning: 'Virtual Conference',
      multiple: true,
      provider: 'AICPA',
      sessions: [
        newSession('2026-11-18', 'Advanced Financial Reporting', [
          alloc('CA - Ireland', ['Accounting', '2.0'], ['Auditing', '1.0']),
          alloc('CMA', ['Accounting', '3.0']),
          alloc('Alaska - CPA (US)', ['Accounting', '2.0'], ['Finance', '1.0']),
        ]),
        newSession('2026-11-18', 'Professional Ethics', [alloc('California - IAR', ['Ethics', '2.0']), alloc('CFE', ['Behavioral Ethics', '2.0'])]),
        newSession('2026-11-19', 'Business and Technology', [alloc('CA - Ireland', ['Business Law', '1.0'], ['Information Technology', '2.0']), alloc('CMA', ['Information Technology', '3.0'])]),
      ],
    }),
    file('imp-conference', 'Annual-Accounting-and-Finance-Conference.pdf', 2_516_582, 0),
    '2026-11-22'
  ),
  submitted(
    blankCertificate('imp-afm', {
      title: 'Advanced Financial Management',
      date: '2026-11-20',
      delivery: 'Self Study Program',
      learning: 'On Demand',
      provider: 'Becker Professional Education',
      allocations: [alloc('CMA', ['Finance', '2.0']), alloc('CFE', ['Finance', '2.0']), alloc('Alaska - CPA (US)', ['Finance', '2.0'])],
    }),
    file('imp-afm', 'Advanced-Financial-Management.pdf', 1_153_434, 1),
    '2026-11-22'
  ),
  submitted(
    blankCertificate('imp-ethics', {
      title: 'Emerging Trends in Professional Ethics',
      date: '2026-11-21',
      delivery: 'Publication',
      provider: 'ACFE',
      allocations: [alloc('CFE', ['Ethics', '1.0']), alloc('CMA', ['Behavioral Ethics', '1.0'])],
    }),
    file('imp-ethics', 'Emerging-Trends-in-Professional-Ethics.jpg', 3_355_443, 2),
    '2026-11-22'
  ),
];

/** Credit Certificates opens empty (first visit) with &certs=new in the URL */
export const startsEmpty = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('certs') === 'new';
