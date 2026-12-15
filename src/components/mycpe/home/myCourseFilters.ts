import { dateRangeLabel } from '../certificates/McFormControls';

/**
 * Course filters for My Course and the Library (same rows; the Library leaves out Enrollment Year, Only Show
 * Assigned and Status, which only mean something for courses the learner has, and sorts the catalogue its own way).
 * My Course filters. Which filters show depends on the Method of Delivery:
 * - Group Program / Self Study Program: Learning Methods, Qualification, Enrollment Year, Only Show Assigned Courses,
 *   Status, Course Level, Credits, Subject Area, Sort by
 * - Compliance Packages: Enrollment Year, Only Show Assigned Packages, Status, Credits, Sort by
 * - Practical Training Programs: Topics, Qualification, Enrollment Year, Only Show Assigned Courses, Status, Credits, Sort by
 * Qualification starts on the learner's own qualifications. Enrollment Year is only for existing learners.
 */

export const DELIVERIES = ['Group Program', 'Self Study Program', 'Compliance Packages', 'Practical Training Programs'] as const;
export type Delivery = (typeof DELIVERIES)[number];
export const DEFAULT_DELIVERY: Delivery = 'Self Study Program';

/** Only Group and Self Study programs have learning methods */
export const LEARNING_METHODS: Partial<Record<Delivery, string[]>> = {
  'Group Program': ['Live Webinars', 'Conferences', 'In-Person Events'],
  'Self Study Program': ['On Demand', 'Nano Courses', 'E-Books', 'Podcasts'],
};

export const COURSE_STATUS = ['Not Started', 'In Progress', 'Assessment', 'Evaluation', 'Completed'];
const PACKAGE_STATUS = ['Not Started', 'In Progress', 'Inactive', 'Completed'];
const PROGRAM_STATUS = ['Not Started', 'In Progress', 'Completed'];
export const STATUS_OF: Record<Delivery, string[]> = {
  'Group Program': COURSE_STATUS,
  'Self Study Program': COURSE_STATUS,
  'Compliance Packages': PACKAGE_STATUS,
  'Practical Training Programs': PROGRAM_STATUS,
};

export const ENROLLMENT_YEARS = ['2026', '2025', '2024'];
export const COURSE_LEVELS = ['All Levels', 'Basic', 'Intermediate', 'Advanced', 'Update', 'Overview'];
const COURSE_CREDITS = ['All Credits', 'Nano Credits', '0.5 Credits', '1 - 2 Credits', '3 - 4 Credits', '5 - 6 Credits', '7 - 8 Credits', 'More than 8 Credits'];
const PACKAGE_CREDITS = ['All Credits', 'Less than 20 Credits', '21 - 40 Credits', '41 - 80 Credits', 'More than 80 Credits'];
export const PTP_TOPICS = ['AI', 'Audit', 'Tax', 'Leadership'];
export const MY_SORTS = ['Recently Registered', 'First Registered', 'Recently Completed', 'A to Z', 'Z to A', 'Credits: Low to High', 'Credits: High to Low'];
export const LIBRARY_SORTS = ['Relevant', 'Newly Added', 'Trending', 'A to Z', 'Z to A', 'Credits: Low to High', 'Credits: High to Low'];
export type CourseMode = 'mine' | 'library';
/** The first sort is the default, and doesn't count as a filter */
export const sortsOf = (mode: CourseMode) => (mode === 'mine' ? MY_SORTS : LIBRARY_SORTS);
export const defaultSort = (mode: CourseMode) => sortsOf(mode)[0];

export type MyKey = 'delivery' | 'learning' | 'dates' | 'topics' | 'qualification' | 'year' | 'assigned' | 'status' | 'level' | 'credits' | 'subject' | 'sort';
export type MyFilters = Partial<Record<MyKey, string[]>>;

export interface MyDef {
  key: MyKey;
  label: string;
  options: string[];
  multi: boolean;
  search?: boolean;
  /** Single-select lists that start on "All …": picking it means no filter */
  all?: string;
}

/** Learning methods that run on set dates, so they can be narrowed by a Date Range */
export const DATED_METHODS = ['Live Webinars', 'Conferences'];
/** Date Range shows only while Live Webinars or Conferences is picked (Group Program) */
export const hasDateRange = (delivery: string, learning: string[] = []) => delivery === 'Group Program' && learning.some((l) => DATED_METHODS.includes(l));
/** A Date Range kept as [Start, End], either may be empty */
export const rangeOf = (f: MyFilters) => ({ from: f.dates?.[0] ?? '', to: f.dates?.[1] ?? '' });

const isPackage = (d: string) => d === 'Compliance Packages';
const isProgram = (d: string) => d === 'Practical Training Programs';

/** The Filter sheet's rows for a delivery, in order */
export const myDefs = (delivery: string, o: { qualifications: string[]; subjects: string[]; existing: boolean; mode: CourseMode; learning?: string[] }): MyDef[] => {
  const mine = o.mode === 'mine';
  const pkg = isPackage(delivery);
  const ptp = isProgram(delivery);
  const learning = LEARNING_METHODS[delivery as Delivery];
  const defs: (MyDef | false)[] = [
    { key: 'delivery', label: 'Method of Delivery', options: [...DELIVERIES], multi: false },
    Boolean(learning) && { key: 'learning', label: 'Learning Methods', options: learning ?? [], multi: true },
    ptp && { key: 'topics', label: 'Topics', options: PTP_TOPICS, multi: true },
    !pkg && { key: 'qualification', label: 'Qualification', options: o.qualifications, multi: true, search: true },
    mine && o.existing && { key: 'year', label: 'Enrollment Year', options: ENROLLMENT_YEARS, multi: false },
    mine && { key: 'assigned', label: pkg ? 'Only Show Assigned Packages' : 'Only Show Assigned Courses', options: ['Yes', 'No'], multi: false },
    mine && { key: 'status', label: 'Status', options: STATUS_OF[delivery as Delivery] ?? COURSE_STATUS, multi: true },
    !pkg && !ptp && { key: 'level', label: 'Course Level', options: COURSE_LEVELS, multi: false, all: 'All Levels' },
    { key: 'credits', label: 'Credits', options: pkg || ptp ? PACKAGE_CREDITS : COURSE_CREDITS, multi: false, all: 'All Credits' },
    !pkg && !ptp && { key: 'subject', label: 'Subject Area', options: o.subjects, multi: true, search: true },
    hasDateRange(delivery, o.learning) && { key: 'dates', label: 'Date Range', options: [], multi: false },
    { key: 'sort', label: 'Sort by', options: sortsOf(o.mode), multi: false },
  ];
  return defs.filter((d): d is MyDef => Boolean(d));
};

/** Learning method chosen from the start */
export const DEFAULT_LEARNING = 'On Demand';

/** Starting point: Self Study with On Demand, the learner's own qualifications, newest registrations first */
export const defaultMyFilters = (qualifications: string[], mode: CourseMode, delivery: string = DEFAULT_DELIVERY): MyFilters => ({
  delivery: [delivery],
  ...(delivery === DEFAULT_DELIVERY ? { learning: [DEFAULT_LEARNING] } : {}),
  ...(qualifications.length && !isPackage(delivery) ? { qualification: qualifications } : {}),
  sort: [defaultSort(mode)],
});

/**
 * Another delivery: its rows keep only values they still offer (learning methods, statuses and credit ranges differ).
 * Rows it doesn't have stay as they were, unused, so Qualification is still there on the way back from Compliance Packages.
 */
export const switchDelivery = (f: MyFilters, delivery: string, defs: MyDef[]): MyFilters => {
  const next: MyFilters = { ...f, delivery: [delivery] };
  defs.forEach((d) => {
    if (d.key === 'delivery' || d.key === 'dates') return;
    const kept = (f[d.key] ?? []).filter((v) => d.options.includes(v));
    if (kept.length) next[d.key] = kept;
    else delete next[d.key];
  });
  if (!defs.some((d) => d.key === 'dates')) delete next.dates;
  if (!next.sort) next.sort = [defs.find((d) => d.key === 'sort')?.options[0] ?? MY_SORTS[0]];
  return next;
};

/** What a row shows as chosen ("All …", the default sort and "No" count as nothing) */
export const shownValue = (d: MyDef, f: MyFilters): string[] =>
  d.key === 'dates' ? [dateRangeLabel(rangeOf(f))].filter(Boolean) :
  (f[d.key] ?? []).filter((v) => v !== d.all && !(d.key === 'sort' && v === d.options[0]) && !(d.key === 'assigned' && v === 'No'));

/* --------------------------------- Matching --------------------------------- */

/** A course on My Course, with everything the filters look at */
export interface MyCourseFacts {
  title: string;
  delivery: Delivery;
  learning?: string;
  topic?: string;
  /** When a webinar or conference runs (ISO) */
  date?: string;
  qualifications: string[];
  subjects: string[];
  year: string;
  assigned: boolean;
  status: string;
  level: string;
  creditsNum: number;
  ratingNum?: number;
  /** Order registered in (Library: order added): higher is more recent */
  registered: number;
  /** Order completed in, when completed: higher is more recent */
  completed?: number;
}

const creditFits = (n: number, opt: string) => {
  if (opt === 'Nano Credits') return n < 0.5;
  if (opt === '0.5 Credits') return n === 0.5;
  if (opt === 'More than 8 Credits') return n > 8;
  if (opt === 'Less than 20 Credits') return n <= 20;
  if (opt === 'More than 80 Credits') return n > 80;
  const [lo, hi] = (opt.match(/\d+/g) ?? []).map(Number);
  return n >= lo && n <= hi;
};

export const matchesMine = (c: MyCourseFacts, f: MyFilters, defs: MyDef[], q: string) => {
  if (q && !c.title.toLowerCase().includes(q)) return false;
  if (c.delivery !== (f.delivery?.[0] ?? DEFAULT_DELIVERY)) return false;
  return defs.every((d) => {
    const v = shownValue(d, f);
    if (!v.length || d.key === 'delivery' || d.key === 'sort') return true;
    switch (d.key) {
      case 'dates': {
        const { from, to } = rangeOf(f);
        return Boolean(c.date) && (!from || c.date! >= from) && (!to || c.date! <= to);
      }
      case 'learning':
        return Boolean(c.learning && v.includes(c.learning));
      case 'topics':
        return Boolean(c.topic && v.includes(c.topic));
      case 'qualification':
        return v.some((x) => c.qualifications.includes(x));
      case 'year':
        return v.includes(c.year);
      case 'assigned':
        return c.assigned;
      case 'status':
        return v.includes(c.status);
      case 'level':
        return v.includes(c.level);
      case 'credits':
        return creditFits(c.creditsNum, v[0]);
      case 'subject':
        return v.some((x) => c.subjects.includes(x));
      default:
        return true;
    }
  });
};

export const sortMine = <T extends MyCourseFacts>(list: T[], sort = MY_SORTS[0]) => {
  const l = [...list];
  switch (sort) {
    case 'Relevant':
      return l;
    case 'Newly Added':
      return l.sort((a, b) => b.registered - a.registered);
    case 'Trending':
      return l.sort((a, b) => (b.ratingNum ?? 0) - (a.ratingNum ?? 0));
    case 'First Registered':
      return l.sort((a, b) => a.registered - b.registered);
    case 'Recently Completed':
      // Completed ones first, newest first; the rest after, by registration
      return l.sort((a, b) => (b.completed ?? -1) - (a.completed ?? -1) || b.registered - a.registered);
    case 'A to Z':
      return l.sort((a, b) => a.title.localeCompare(b.title));
    case 'Z to A':
      return l.sort((a, b) => b.title.localeCompare(a.title));
    case 'Credits: Low to High':
      return l.sort((a, b) => a.creditsNum - b.creditsNum);
    case 'Credits: High to Low':
      return l.sort((a, b) => b.creditsNum - a.creditsNum);
    default:
      return l.sort((a, b) => b.registered - a.registered);
  }
};
