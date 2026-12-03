// MyCPE: text and lists exactly as in the mobile designs
import { readSession, writeSession } from '../../../utils/studioSession';

export const MYCPE_VERSION = '0.2.2';
/** The newest release in the stores; Profile offers it until it's installed */
export const MYCPE_LATEST_VERSION = '0.3.0';
const UPDATED_KEY = 'mc.app.updated';
export const updateAvailable = () => !readSession<boolean>(UPDATED_KEY);
export const markUpdated = () => writeSession(UPDATED_KEY, true);
/** What's installed now: the splash shows it */
export const installedVersion = () => (updateAvailable() ? MYCPE_VERSION : MYCPE_LATEST_VERSION);

/* -------------------------------- Onboarding -------------------------------- */

/** The design has four slides; slide 2 is the one provided so far */
export const ONBOARDING_TOTAL = 4;
export const ONBOARDING_ACTIVE = 1;
export const ONBOARDING_SLIDE = {
  eyebrow: 'Unlimited Learning',
  highlight: '15,000+',
  title: ' hours of content library at your fingertips',
};

export interface OnboardingCourse {
  image: string;
  title: string;
}
export const ONBOARDING_COURSES: OnboardingCourse[] = [
  { image: '/mycpe/onboarding/course-1.png', title: 'Forensic Accounting: Court Approved Methods' },
  { image: '/mycpe/onboarding/course-2.png', title: 'HR Next: Balancing Skill Disruption & Well-Being' },
  { image: '/mycpe/onboarding/course-3.png', title: 'Automating Financial Reporting in EXCEL' },
  { image: '/mycpe/onboarding/course-4.png', title: 'Best Tax Return Workshop - Partnerships' },
];
/** Third row of the phone: already faded in the artwork */
export const ONBOARDING_FADED_COURSES = ['/mycpe/onboarding/course-5.png', '/mycpe/onboarding/course-6.png'];

/* ------------------------------- Qualification ------------------------------- */

/** As listed in the live app */
export const MYCPE_QUALIFICATIONS = [
  'Certified Public Accountants (CPA-US)',
  'Enrolled Agents (EA)',
  'Annual Filing Season Program (AFSP)',
  'Chartered Professional Accountant in Canada',
  'Certified Financial Planner (CFP-US)',
  'Certified Internal Auditors (CIA)',
  'Certified Fraud Examiner (CFE)',
  'SHRM-Certified Professional (SHRM-CP)',
  'California Registered Tax Preparers (CRTP)',
  'Certified Management Accountant (CMA)',
];

/** Chips show the short name: "CPA (US)", "EA", "CPA in Canada" */
const SHORT: Record<string, string> = {
  'Certified Public Accountants (CPA-US)': 'CPA (US)',
  'Chartered Professional Accountant in Canada': 'CPA in Canada',
  'Certified Financial Planner (CFP-US)': 'CFP (US)',
};
export const qualificationShort = (q: string) => SHORT[q] ?? q.match(/\(([^)]+)\)\s*$/)?.[1] ?? q;

/** Profile setup asks where these are held */
export const NEEDS_STATE = 'Certified Public Accountants (CPA-US)';
export const NEEDS_PROVINCE = 'Chartered Professional Accountant in Canada';
export const CANADA_PROVINCES = [
  'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Northwest Territories',
  'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon',
];

/* ------------------------------- Preferences ------------------------------- */

/** Quick add: the most-searched topics (web portal) */
export const QUICK_TOPICS = [
  'Ethics', 'Accounting', 'Advisory', 'Leadership', 'Practice Management', 'Financial Planning',
  'Fraud & Forensics', 'Data Analytics', 'Cybersecurity', 'State & Local Tax', 'Internal Controls', 'Payroll',
];
/** Every topic search can find */
export const ALL_TOPICS = [
  ...QUICK_TOPICS, 'Tax', 'Audit', 'AI & Technology', 'Excel', 'Quickbooks', 'Taxes', 'Tax Planning', 'SALT', 'CFO Topics',
  'Accounting & Auditing', 'A & A (Govt)', 'Business Management', 'Business Law', 'Human Resource', 'Technology',
];
export const LEARNING_FORMATS = [
  'On Demand', 'Nano Courses', 'Podcasts', 'E-Books', 'Live Webinars', 'Conferences', 'In Person Event', 'Practical Training Program', 'Compliance Package',
];

/* ----------------------------------- Terms ----------------------------------- */

export const TERMS_TITLE = 'Terms, Policies & Legal Information';
/** The text itself is in termsOfUse.txt */

/* ----------------------------------- Plans ----------------------------------- */

export type MyCpePlanId = 'Silver' | 'Gold';

export interface MyCpePlan {
  id: MyCpePlanId;
  price: string;
  features: string[];
}

/** Features visible in the designs (both lists continue below the fold there) */
export const MYCPE_PLANS: MyCpePlan[] = [
  {
    id: 'Silver',
    price: '$199',
    features: [
      '15,000+ Hours of CPE Content',
      '500+ Subject Areas',
      'Mandatory Ethics Courses',
      '250+ Compliance Packages',
      '50+ Conferences and Events Access',
      'Formats: Live, Audio, Video, E-Books',
      'Audio Based Courses & Podcasts',
      'Latest News and Articles (CPE Approved)',
      'Monthly and Quarterly Updates',
      'Add External Certificates with AI',
    ],
  },
  {
    id: 'Gold',
    price: '$299',
    features: [
      '15,000+ Hours of CPE Content',
      '700+ Industry Leaders & Experts',
      'All Delivery Formats',
      'Compliance & Tracking for 100+ Qualifications',
      '250+ Compliance Packages',
      'Nano Credits',
      'News & Insights',
      "Compliance for CPA's of All 50 States",
      'Digital Magazine',
      '100+ Practical Training Programs',
    ],
  },
];
