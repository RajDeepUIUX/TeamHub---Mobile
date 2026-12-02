import { LICENSE_STATES } from '../data/mycpeHomeData';
import { todayIso } from '../../common/DateWheelSheet';

/** Compliance Report: one per qualification on the learner's profile (demo figures) */

export type ComplianceStatus = 'compliant' | 'in-progress' | 'not-completed';

export interface ComplianceReport {
  id: string;
  /** As shown: "Alabama - CPA (US)" */
  title: string;
  regulator: string;
  license: string;
  /** ISO dates */
  originalDate: string;
  cycleStart: string;
  cycleEnd: string;
  earned: number;
  required: number;
  status: ComplianceStatus;
  /** Licence expiry (ISO); empty when not given */
  expiration?: string;
  /** Reciprocal exemption, when there is one */
  reciprocal?: string;
  /** No compliance tracker for this qualification yet */
  trackerSoon?: boolean;
}

/** Full names of the short codes the app lists qualifications by */
const FULL_NAMES: Record<string, string> = {
  'CPA (US)': 'Certified Public Accountants',
  EA: 'Enrolled Agent',
  AFSP: 'Annual Filing Season Program',
  aPHRi: 'Associate Professional in Human Resources - International',
  CRTP: 'California Registered Tax Preparers',
  QKA: 'Qualified 401(k) Administrator',
  CFE: 'Certified Fraud Examiner',
  CMA: 'Certified Management Accountant',
  CPP: 'Certified Payroll Professional',
  'CA - Ireland': 'Chartered Accountant - Ireland',
  'California - IAR': 'California - Investment Adviser Representative',
};

/** "Massachusetts - CPA (US)" → { name: "Massachusetts - Certified Public Accountants", code: "CPA-US" }; "EA" → Enrolled Agent (EA) */
export const qualificationName = (title: string) => {
  const state = title.match(/^(.+) - CPA \(US\)$/);
  if (state) return { name: `${state[1]} - ${FULL_NAMES['CPA (US)']}`, code: 'CPA-US' };
  const full = FULL_NAMES[title];
  if (full) return { name: full, code: title.replace(/^California - /, '') };
  const other = title.match(/^(.+) - (.+)$/);
  if (other) return { name: `${other[1]} - ${FULL_NAMES[other[2]] ?? other[2]}`, code: other[2] };
  return { name: title, code: '' };
};

export const STATUS_TEXT: Record<ComplianceStatus, string> = {
  compliant: 'Compliant',
  'in-progress': 'In Progress',
  'not-completed': 'Not Completed',
};

export const STATUS_TONE: Record<ComplianceStatus, string> = {
  compliant: 'bg-[#ECFDF3] border-[#ABEFC6] text-[#067647]',
  'in-progress': 'bg-[#FFFAEB] border-[#FEDF89] text-[#B54708]',
  'not-completed': 'bg-[#FEF3F2] border-[#FECDCA] text-[#B42318]',
};

/** Who governs a qualification, filled in when it's chosen (it can still be changed) */
export const regulatorFor = (qualification: string) => {
  const cpa = qualification.match(/^(.+) - CPA \(US\)$/);
  if (cpa) return `${cpa[1]} Board of Accountancy`;
  const known: Record<string, string> = {
    AFSP: 'Internal Revenue Service (IRS)',
    EA: 'Internal Revenue Service (IRS)',
    'CA - Ireland': 'Chartered Accountants Ireland',
    CFE: 'Association of Certified Fraud Examiners',
    CMA: 'Institute of Management Accountants',
    CPP: 'Association for Financial Professionals',
    'California - IAR': 'California DFPI',
  };
  return known[qualification] ?? '';
};

const fromLicense = (state: string, qualification: string, i: number): ComplianceReport => {
  const title = `${state} - ${qualification}`;
  return {
    id: `licence-${i}`,
    title,
    regulator: `${state} Board of Accountancy`,
    license: ['CPA-48213', 'CPA-120934'][i] ?? `CPA-${10000 + i}`,
    originalDate: ['2016-06-14', '2019-03-02'][i] ?? '2020-01-01',
    cycleStart: '2025-01-01',
    cycleEnd: '2026-12-31',
    earned: [57, 35][i] ?? 0,
    required: [80, 40][i] ?? 40,
    expiration: ['2027-06-30', '2026-12-31'][i] ?? '',
    status: (['not-completed', 'in-progress'] as const)[i] ?? 'not-completed',
  };
};

/** Signed-in learner: the licences on their profile, and two more qualifications */
export const complianceSeed = (): ComplianceReport[] => [
  ...LICENSE_STATES.map((l, i) => fromLicense(l.state, l.qualification, i)),
  {
    id: 'alaska',
    title: 'Alaska - CPA (US)',
    regulator: 'Alaska Board of Accountancy',
    license: 'CPA-77310',
    originalDate: '2018-09-21',
    cycleStart: '2025-01-01',
    cycleEnd: '2026-12-31',
    earned: 40,
    required: 40,
    status: 'compliant',
    expiration: '2027-12-31',
    reciprocal: 'Texas, Oklahoma',
  },
  {
    id: 'ea',
    title: 'EA',
    regulator: 'Internal Revenue Service (IRS)',
    license: '00093321',
    originalDate: '2021-05-10',
    // Cycle ended: the qualification shows as Inactive
    cycleStart: '2023-01-01',
    cycleEnd: '2025-12-31',
    earned: 18,
    required: 72,
    status: 'not-completed',
    expiration: '2026-03-31',
  },
  {
    id: 'afsp',
    title: 'AFSP',
    regulator: 'Internal Revenue Service (IRS)',
    license: 'P73823872',
    originalDate: '2025-01-01',
    cycleStart: '2025-01-01',
    cycleEnd: '2026-12-31',
    expiration: '2025-12-31',
    earned: 12,
    required: 18,
    status: 'in-progress',
  },
  {
    id: 'aphri',
    title: 'aPHRi',
    regulator: 'HR Certification Institute',
    license: '2406552',
    originalDate: '2024-06-03',
    cycleStart: '2024-07-01',
    cycleEnd: '2027-06-30',
    expiration: '2027-06-30',
    earned: 22,
    required: 45,
    status: 'in-progress',
  },
  // Added without dates: Inactive, nothing to track yet
  { id: 'crtp', title: 'CRTP', regulator: 'California Tax Education Council', license: '', originalDate: '', cycleStart: '', cycleEnd: '', earned: 0, required: 20, status: 'not-completed' },
  // No tracker for this one yet
  { id: 'qka', title: 'QKA', regulator: 'American Society of Pension Professionals & Actuaries', license: '', originalDate: '', cycleStart: '', cycleEnd: '', earned: 0, required: 40, status: 'not-completed', trackerSoon: true },
];

/** Compliance Report lists only qualifications it can track (a cycle, and a tracker) */
export const trackable = (r: ComplianceReport) => Boolean(r.cycleEnd) && !r.trackerSoon;
export const TRACKER_SOON_TITLE = 'Compliance tracker coming soon';
export const TRACKER_SOON_TEXT = "We're working on enabling the compliance tracker for this qualification. It will be available soon.";

export const percent = (r: { earned: number; required: number }) => (r.required ? Math.min(100, Math.round((r.earned / r.required) * 100)) : 0);

/** Active while today falls in its CPE cycle */
export const isActive = (r: { cycleStart: string; cycleEnd: string }) => {
  const t = todayIso();
  return Boolean(r.cycleStart && r.cycleEnd) && r.cycleStart <= t && t <= r.cycleEnd;
};
export const INACTIVE_REASON = 'When your CPE cycle is within the current period, your license will show as active; if not, it will show inactive.';
