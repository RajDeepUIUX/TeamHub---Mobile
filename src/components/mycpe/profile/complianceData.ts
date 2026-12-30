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
  /** Answers to the qualification's questions (QUESTIONS key → answer), reciprocal exemption included */
  answers?: Record<string, string>;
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
  'CPA Canada': 'Chartered Professional Accountant in Canada',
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
    answers: { reciprocal: 'Yes' },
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
  {
    id: 'afsp',
    title: 'AFSP',
    regulator: 'Internal Revenue Service (IRS)',
    license: 'P73823872',
    originalDate: '2025-01-01',
    cycleStart: '2025-01-01',
    cycleEnd: '2026-12-31',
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
    earned: 22,
    required: 45,
    status: 'in-progress',
  },
  // Added without dates: Inactive, nothing to track yet
  { id: 'crtp', title: 'CRTP', regulator: 'California Tax Education Council', license: '', originalDate: '', cycleStart: '', cycleEnd: '', earned: 0, required: 20, status: 'not-completed' },
  // Added without dates: Inactive
  { id: 'qka', title: 'QKA', regulator: 'American Society of Pension Professionals & Actuaries', license: '', originalDate: '', cycleStart: '', cycleEnd: '', earned: 0, required: 40, status: 'not-completed' },
];

/** Compliance Report lists only qualifications it can track: those with a CPE cycle */
/** No licence number or CPE cycle yet: nothing to track until they're added (flagged in Profile, Compliance and Qualification Details) */
export const needsLicense = (r: ComplianceReport) => !(r.license && r.cycleStart && r.cycleEnd);

/** Amber marker for "license details pending", the same everywhere */
export const PENDING_DOT = 'bg-[#F79009]';

export const trackable = (r: ComplianceReport) => Boolean(r.cycleEnd);

export const percent = (r: { earned: number; required: number }) => (r.required ? Math.min(100, Math.round((r.earned / r.required) * 100)) : 0);

/** Active while today falls in its CPE cycle */
export const isActive = (r: { cycleStart: string; cycleEnd: string }) => {
  const t = todayIso();
  return Boolean(r.cycleStart && r.cycleEnd) && r.cycleStart <= t && t <= r.cycleEnd;
};
export const INACTIVE_REASON = 'When your CPE cycle is within the current period, your license will show as active; if not, it will show inactive.';

/* ------------------------- Add / Edit Qualification rules ------------------------- */

export const US_STATES = [
  'Alaska', 'Alabama', 'Arkansas', 'Arizona', 'California', 'Colorado', 'Connecticut', 'District of Columbia', 'Delaware', 'Florida',
  'Georgia', 'Hawaii', 'Iowa', 'Idaho', 'Illinois', 'Indiana', 'Kansas', 'Kentucky', 'Louisiana', 'Massachusetts', 'Maryland', 'Maine',
  'Michigan', 'Minnesota', 'Missouri', 'Mississippi', 'Montana', 'North Carolina', 'North Dakota', 'Nebraska', 'New Hampshire',
  'New Jersey', 'New Mexico', 'Nevada', 'New York', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina',
  'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Virginia', 'Vermont', 'Washington', 'Wisconsin', 'West Virginia', 'Wyoming',
];

export type QuestionKey = 'stateExempt' | 'canadaCpd' | 'aftr' | 'reciprocal';

/** The extra questions some qualifications ask, worded as in the app */
export const QUESTIONS: Record<QuestionKey, { text: string; kind: 'select' | 'radio'; options: string[] }> = {
  stateExempt: {
    text: 'Are you exempt from CPE requirements in this state because you hold an active license in another state where your principal place of business is located?',
    kind: 'select',
    options: ['YES', 'NO'],
  },
  canadaCpd: {
    text: 'Are you reporting CPD through another Canadian provincial CPA body or claiming an exemption?',
    kind: 'radio',
    options: ['Yes', 'No'],
  },
  reciprocal: {
    text: 'Reciprocal license exemption',
    kind: 'radio',
    options: ['Yes', 'No'],
  },
  aftr: {
    text: 'Which of the following best describes your role?',
    kind: 'radio',
    options: ['I am exempt from taking the 6-hour AFTR course', 'I am not exempt from taking the 6-hour AFTR course'],
  },
};

export interface QualificationRule {
  /** Short code the app stores ("CPA (US)", "EA") */
  code: string;
  /** As listed in the picker */
  label: string;
  regulator: string;
  /** Asks for the state; the saved title becomes "<State> - <code>" */
  state?: boolean;
  /** Fixed first letter of the license number (PTIN "P", CTEC "A") */
  prefix?: string;
  /** Asked once the qualification (and state, when it has one) is chosen */
  questions: QuestionKey[];
}

const rule = (code: string, regulator: string, extra: Partial<QualificationRule> = {}): QualificationRule => ({
  code,
  label: FULL_NAMES[code] ? `${FULL_NAMES[code]} (${code.replace(/^California - /, '')})` : code,
  regulator,
  questions: [],
  ...extra,
});

export const QUALIFICATION_RULES: QualificationRule[] = [
  rule('CPA (US)', 'National Association of State Boards of Accountancy', { label: 'Certified Public Accountants (CPA-US)', state: true, questions: ['stateExempt'] }),
  rule('CPA Canada', 'Chartered Professional Accountants of Canada', { label: 'Chartered Professional Accountant in Canada', state: true, questions: ['stateExempt', 'canadaCpd'] }),
  rule('EA', 'Internal Revenue Service', { label: 'Enrolled Agents (EA)', prefix: 'P', questions: ['stateExempt'] }),
  rule('AFSP', 'Internal Revenue Service', { prefix: 'P', questions: ['aftr'] }),
  rule('CRTP', 'California Tax Education Council', { prefix: 'A' }),
  rule('aPHRi', 'HR Certification Institute'),
  rule('CA - Ireland', 'Chartered Accountants Ireland'),
  rule('CFE', 'Association of Certified Fraud Examiners'),
  rule('CMA', 'Institute of Management Accountants'),
  rule('CPP', 'Association for Financial Professionals'),
  rule('California - IAR', 'California DFPI'),
  rule('QKA', 'American Society of Pension Professionals & Actuaries'),
  rule('CFP (US)', 'CFP Board'),
  rule('CIA', 'The Institute of Internal Auditors'),
  rule('SHRM-CP', 'Society for Human Resource Management'),
];

export const ruleFor = (code: string) => QUALIFICATION_RULES.find((r) => r.code === code);

/** What each qualification asks, the same in onboarding and Add/Edit Qualification: the reciprocal exemption, plus its own question (AFTR role, Canadian CPD) */
export const questionsOf = (code: string): QuestionKey[] =>
  code ? ['reciprocal', ...(ruleFor(code)?.questions ?? []).filter((q) => q !== 'stateExempt')] : [];

/** What the regulator calls the number */
export const licenseNumberLabel = (code: string) => {
  const p = ruleFor(code)?.prefix;
  return p === 'P' ? 'PTIN' : p === 'A' ? 'CTEC ID' : 'License Number';
};

/** "Alaska - CPA (US)" → { code: "CPA (US)", state: "Alaska" }; "EA" → { code: "EA", state: "" } */
export const splitTitle = (title: string) => {
  const m = title.match(/^(.+) - (CPA \(US\)|CPA Canada)$/);
  return m ? { code: m[2], state: m[1] } : { code: title, state: '' };
};

/** What profile setup's License Details step collected for one license */
export interface SetupLicense {
  /** Without the regulator's prefix */
  license: string;
  originalDate: string;
  cycleStart: string;
  cycleEnd: string;
  answers: Partial<Record<QuestionKey, string>>;
  /** CPA (US) only, optional: the NASBA CPE ID without "CPE-"; one for all CPA licenses */
  cpeId?: string;
}

/** Profile setup's licenses: "Alabama - CPA (US)" per state, "Ontario - CPA Canada" per province, then the short code ("EA") */
export const setupLicenseTitles = (qualifications: string[], regions: Record<string, string[]>) =>
  qualifications.flatMap((label) => {
    if (label === 'Certified Public Accountants (CPA-US)') return (regions[label] ?? []).map((st) => ({ title: `${st} - CPA (US)`, code: 'CPA (US)', name: `CPA (US) · ${st}` }));
    if (label === 'Chartered Professional Accountant in Canada') return (regions[label] ?? []).map((pr) => ({ title: `${pr} - CPA Canada`, code: 'CPA Canada', name: `CPA in Canada · ${pr}` }));
    const code = label.match(/\(([^)]+)\)\s*$/)?.[1];
    const short = code === 'CFP-US' ? 'CFP (US)' : code ?? label;
    return [{ title: short, code: short, name: short }];
  });

/** Profile setup's qualifications as Compliance entries; the ones whose License Details weren't given wait for them */
export const fromSetup = (qualifications: string[], regions: Record<string, string[]>, licenses: Record<string, SetupLicense> = {}): ComplianceReport[] =>
  setupLicenseTitles(qualifications, regions).map(({ title, code }) => {
    const l = licenses[title];
    const rule = ruleFor(code);
    return {
      id: `setup-${title}`,
      title,
      regulator: rule?.regulator ?? '',
      license: l?.license ? `${rule?.prefix ?? ''}${l.license}` : '',
      originalDate: l?.originalDate ?? '',
      cycleStart: l?.cycleStart ?? '',
      cycleEnd: l?.cycleEnd ?? '',
      answers: (l?.answers ?? {}) as Record<string, string>,
      earned: 0,
      required: 40,
      status: 'not-completed',
    };
  });

/** Qualifications whose compliance tracker isn't built yet (demo): an active one says so on Qualification Details */
const TRACKER_SOON = ['AFSP', 'aPHRi'];
export const trackerSoon = (r: { title: string }) => TRACKER_SOON.includes(splitTitle(r.title).code);
