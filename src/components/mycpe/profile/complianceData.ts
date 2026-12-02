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
}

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
  },
];

export const percent = (r: { earned: number; required: number }) => (r.required ? Math.min(100, Math.round((r.earned / r.required) * 100)) : 0);

/** Active while today falls in its CPE cycle */
export const isActive = (r: { cycleStart: string; cycleEnd: string }) => {
  const t = todayIso();
  return Boolean(r.cycleStart && r.cycleEnd) && r.cycleStart <= t && t <= r.cycleEnd;
};
export const INACTIVE_REASON = 'When your CPE cycle is within the current period, your license will show as active; if not, it will show inactive.';
