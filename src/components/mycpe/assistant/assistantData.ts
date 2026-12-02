/**
 * MOCK SERVICE. The AI Assistant has no backend in this prototype: `askAssistant` routes a prompt by its words to a canned,
 * structured answer built from the app's own course, plan and compliance data. Replace it with the real assistant API.
 *
 * Demo outcomes: a prompt with "fail" fails once (Retry works); offline gives the network message;
 * enrolling in "IRS Statute of Limitations" fails the first time; &aidemo=unavailable / session in the URL shows those states.
 */
import { CONTINUE_LEARNING, COMPLIANCE_PERCENT, FREE_COURSES, LICENSE_STATES, NEWLY_ADDED, PERSONALIZED_COURSES, TRENDING_NOW, UPCOMING_WEBINARS } from '../data/mycpeHomeData';
import { MYCPE_PLANS, MyCpePlanId } from '../data/mycpeAuthData';

/* ------------------------------------ Types ------------------------------------ */

export type AiCourseType = 'On-Demand' | 'Podcasts' | 'E-Books' | 'Webinar';

export interface AiCourse {
  id: string;
  title: string;
  type: AiCourseType;
  credits: number;
  rating: number;
  /** Free to everyone, or included with a subscription */
  access: 'free' | 'subscription';
  instructor?: string;
}

export interface AiWebinar {
  id: string;
  title: string;
  date: string;
  time: string;
  credits: number;
  rating?: number;
}

export interface ComplianceItem {
  qualification: string;
  jurisdiction: string;
  cycle: string;
  required: number;
  earned: number;
  special: { label: string; required: number; earned: number }[];
}

export type ErrorKind = 'failed' | 'network' | 'unavailable' | 'session';

export type Block =
  | { type: 'text'; text: string }
  | { type: 'courses'; courses: AiCourse[] }
  | { type: 'webinars'; webinars: AiWebinar[] }
  | { type: 'compliance'; items: ComplianceItem[] }
  | { type: 'requirements'; title: string; sections: { heading: string; rows: [string, string][] }[] }
  | { type: 'plans'; plans: { id: MyCpePlanId; price: string; features: string[] }[]; current: MyCpePlanId | null }
  | { type: 'enrolled'; course: AiCourse; email: string }
  | { type: 'notice'; tone: 'info' | 'warning' | 'error'; title: string; text: string }
  | { type: 'action'; label: string; target: AiTarget }
  | { type: 'suggestions'; prompts: string[] }
  | { type: 'error'; kind: ErrorKind };

/** Where an answer's button goes in the app */
export type AiTarget = { kind: 'course'; title: string } | { kind: 'plans'; plan?: MyCpePlanId } | { kind: 'compliance' } | { kind: 'add-compliance' } | { kind: 'retry' } | { kind: 'signin' };

export interface AiMessage {
  id: string;
  role: 'user' | 'ai';
  /** User: the prompt; AI: what it answered */
  text?: string;
  blocks?: Block[];
  at: string;
  feedback?: 'up' | 'down';
  /** AI: the prompt it answered, for Retry */
  prompt?: string;
}

export interface AiChat {
  id: string;
  title: string;
  updatedAt: string;
  messages: AiMessage[];
}

export interface AiContext {
  firstName: string;
  email: string;
  /** "CPA (US) – Massachusetts"; empty when none added */
  qualifications: string[];
  inProgress: number;
  complianceAdded: boolean;
  subscribed: MyCpePlanId | null;
  enrolled: string[];
  /** Courses shown last in this chat, for "enroll me in it" */
  recent: AiCourse[];
}

let seq = 0;
export const aiId = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/* ------------------------------------ Catalog ------------------------------------ */

const clean = (t: string) => t.replace(/\.{3}$/, '').trim();
const fromHome = (c: { id: string; title: string; type: string; credits?: string; rating?: string }, access: AiCourse['access']): AiCourse => ({
  id: c.id,
  title: clean(c.title),
  type: c.type === 'Upcoming Webinar' ? 'Webinar' : (c.type as AiCourseType),
  credits: Number(c.credits ?? 1),
  rating: Number(c.rating ?? 4.6),
  access,
});

export const IRS_COURSES: AiCourse[] = [
  { id: 'irs-liens', title: 'IRS Tax Liens & Levies: Clarifying IRS Enforcement Methods', type: 'On-Demand', credits: 1, rating: 4.7, access: 'free', instructor: 'Nicholas Preusch' },
  { id: 'irs-penalties', title: 'Reducing IRS Penalties', type: 'On-Demand', credits: 2, rating: 4.7, access: 'free', instructor: 'Marc Dombrowski' },
  { id: 'irs-statute', title: 'IRS Statute of Limitations', type: 'On-Demand', credits: 2, rating: 4.6, access: 'free', instructor: 'Nicholas Preusch' },
];
const FREE = FREE_COURSES.map((c) => fromHome(c, 'free'));
const TOP_RATED = [...TRENDING_NOW.map((c) => fromHome(c, 'subscription')), fromHome(PERSONALIZED_COURSES[0], 'subscription')];
const LATEST = NEWLY_ADDED.map((c) => fromHome(c, 'subscription'));
const RECOMMENDED = [fromHome(PERSONALIZED_COURSES[0], 'subscription'), ...IRS_COURSES.slice(1, 2), ...FREE.slice(0, 1)];
const CATALOG = [...IRS_COURSES, ...FREE, ...TOP_RATED, ...LATEST];

const WEBINARS: AiWebinar[] = [
  { id: UPCOMING_WEBINARS[0].id, title: UPCOMING_WEBINARS[0].title, date: '2026-12-03', time: '1:00 PM – 3:00 PM EST', credits: Number(UPCOMING_WEBINARS[0].credits), rating: Number(UPCOMING_WEBINARS[0].rating) },
  { id: 'web-ethics', title: 'Ethics for CPAs: Navigating Professional Responsibility', date: '2026-12-04', time: '11:00 AM – 3:00 PM EST', credits: 4, rating: 4.7 },
  { id: 'web-yearend', title: 'Year-End Tax Planning for Individuals 2026', date: '2026-12-08', time: '2:00 PM – 4:00 PM EST', credits: 2 },
];

const COMPLIANCE: ComplianceItem[] = LICENSE_STATES.map((l, i) => ({
  qualification: l.qualification,
  jurisdiction: l.state,
  cycle: i === 0 ? 'Jul 1, 2025 – Jun 30, 2027' : 'Jan 1, 2026 – Dec 31, 2027',
  required: 80,
  earned: i === 0 ? Math.round((80 * COMPLIANCE_PERCENT) / 100) : 18,
  special: [{ label: 'Ethics', required: 4, earned: i === 0 ? 2 : 0 }],
}));

const REQUIREMENTS: Record<string, { title: string; sections: { heading: string; rows: [string, string][] }[] }> = {
  california: {
    title: 'California – CPA (US)',
    sections: [
      { heading: 'Total requirement', rows: [['Credits per cycle', '80'], ['Reporting cycle', '2 years'], ['Minimum each year', '20']] },
      { heading: 'Subject-area requirements', rows: [['Ethics', '4'], ['Regulatory Review', '2 (every 6 years)']] },
    ],
  },
  massachusetts: {
    title: 'Massachusetts – CPA (US)',
    sections: [
      { heading: 'Total requirement', rows: [['Credits per cycle', '80'], ['Reporting cycle', '2 years'], ['Minimum each year', '20']] },
      { heading: 'Subject-area requirements', rows: [['Ethics (Massachusetts-specific)', '4']] },
    ],
  },
};

/* --------------------------------- Suggestions --------------------------------- */

export const NEW_USER_PROMPTS = ['Subscription plans', 'Upcoming live webinars', 'Highly rated courses', 'State requirements', 'Find free courses', 'Explore qualifications'];
export const existingPrompts = (ctx: AiContext) =>
  [
    ctx.complianceAdded && 'Show my compliance status',
    'Recommend courses for me',
    ctx.inProgress > 0 && 'Show my in-progress courses',
    'Upcoming live webinars',
    ctx.complianceAdded && 'Show my pending credits',
    'Highly rated courses',
  ].filter((x): x is string => Boolean(x));

export const contextFor = (p: { firstName: string; email: string; complianceAdded: boolean; hasStartedCourses: boolean; enrolled: string[] }): Omit<AiContext, 'recent'> => ({
  firstName: p.firstName,
  email: p.email,
  qualifications: p.complianceAdded ? LICENSE_STATES.map((l) => `${l.qualification} – ${l.state}`) : [],
  inProgress: p.hasStartedCourses ? CONTINUE_LEARNING.length : 0,
  complianceAdded: p.complianceAdded,
  subscribed: null,
  enrolled: p.enrolled,
});

/* ----------------------------------- Responder ----------------------------------- */

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));
const text = (t: string): Block => ({ type: 'text', text: t });

export interface AiAnswer {
  blocks: Block[];
  /** Courses the learner is now enrolled in */
  enrolled?: string;
}

/** The course a prompt is about: named, or "it" from the last list */
const courseIn = (q: string, ctx: AiContext) => {
  const byTitle = CATALOG.find((c) => q.includes(c.title.toLowerCase())) ?? CATALOG.find((c) => c.title.toLowerCase().split(/[:–-]/)[0].trim().length > 8 && q.includes(c.title.toLowerCase().split(/[:–-]/)[0].trim()));
  if (byTitle) return byTitle;
  if (ctx.recent.length === 1 || has(q, ' it', 'this course', 'first')) return ctx.recent[0];
  return undefined;
};

const failedEnrolment = new Set<string>();

/** Synchronous answer (also builds the demo history) */
export const answer = (prompt: string, ctx: AiContext): AiAnswer => {
  const q = ` ${prompt.toLowerCase().trim()} `;

  if (has(q, 'enrol')) {
    const c = courseIn(q, ctx);
    if (!c) return { blocks: [text("I couldn't tell which course you'd like to enroll in. Which one do you mean?"), { type: 'suggestions', prompts: IRS_COURSES.map((x) => `Enroll me in "${x.title}"`) }] };
    if (ctx.enrolled.includes(c.id))
      return { blocks: [{ type: 'notice', tone: 'info', title: "You're already enrolled", text: `You're already enrolled in ${c.title}. Pick up where you left off.` }, { type: 'action', label: 'Continue Learning', target: { kind: 'course', title: c.title } }] };
    if (c.access === 'subscription' && !ctx.subscribed)
      return {
        blocks: [
          { type: 'notice', tone: 'warning', title: 'Subscription required', text: `${c.title} is included with a MYCPE ONE subscription. Choose a plan to enroll.` },
          { type: 'action', label: 'Explore Plans', target: { kind: 'plans' } },
        ],
      };
    if (c.id === 'irs-statute' && !failedEnrolment.has(c.id)) {
      failedEnrolment.add(c.id);
      return { blocks: [{ type: 'notice', tone: 'error', title: "Enrollment didn't go through", text: `I couldn't enroll you in ${c.title}. Nothing was charged. Please try again.` }, { type: 'action', label: 'Retry', target: { kind: 'retry' } }] };
    }
    return { blocks: [{ type: 'enrolled', course: c, email: ctx.email }], enrolled: c.id };
  }

  if (has(q, 'irs')) {
    return {
      blocks: [
        text('Here are some top-rated IRS courses, sorted by rating and relevance.'),
        { type: 'courses', courses: IRS_COURSES },
        text('These courses offer a total of **5 credits**. They are taught by highly rated instructors, including Nicholas Preusch and Marc Dombrowski.'),
      ],
    };
  }

  if (has(q, 'shrm')) return { blocks: [{ type: 'notice', tone: 'info', title: 'No matching courses', text: "I couldn't find SHRM courses scheduled for next week." }, { type: 'suggestions', prompts: ['Upcoming live webinars', 'Highly rated courses'] }] };

  if (has(q, 'webinar', 'live')) return { blocks: [text('Here are the upcoming live webinars you can register for:'), { type: 'webinars', webinars: WEBINARS }] };

  if (has(q, 'free')) return { blocks: [text('These courses are **free** for everyone on MYCPE ONE:'), { type: 'courses', courses: FREE }] };

  if (has(q, 'highly rated', 'top rated', 'top-rated', 'best')) return { blocks: [text('Here are some of the highest-rated courses right now:'), { type: 'courses', courses: TOP_RATED }] };

  if (has(q, 'latest', 'newly', 'new course', 'published')) return { blocks: [text('These are the latest published courses:'), { type: 'courses', courses: LATEST }] };

  if (has(q, 'recommend', 'suggest')) {
    return {
      blocks: [
        text(ctx.qualifications.length ? `Based on your qualifications (${ctx.qualifications.join(', ')}), here are courses I'd recommend:` : 'Here are some popular courses to get you started:'),
        { type: 'courses', courses: RECOMMENDED },
        ...(ctx.qualifications.length ? [] : [text('Add your qualifications and I can recommend courses for your requirements.'), { type: 'action', label: 'Add Compliance', target: { kind: 'add-compliance' } } as Block]),
      ],
    };
  }

  if (has(q, 'compliance status', 'pending credit', 'my compliance', 'my credits')) {
    if (!ctx.complianceAdded)
      return {
        blocks: [
          { type: 'notice', tone: 'info', title: 'No qualifications added', text: "You haven't added a qualification yet, so there's no compliance to track. Add one and I'll show your progress." },
          { type: 'action', label: 'Add Compliance', target: { kind: 'add-compliance' } },
        ],
      };
    const pendingOnly = has(q, 'pending');
    return {
      blocks: [
        text(pendingOnly ? 'Here are the credits you still need for each qualification:' : "Here's your compliance status for each qualification:"),
        { type: 'compliance', items: COMPLIANCE },
        { type: 'action', label: 'Open Compliance Tracker', target: { kind: 'compliance' } },
      ],
    };
  }

  if (has(q, 'state requirement', 'requirement')) {
    const state = Object.keys(REQUIREMENTS).find((s) => q.includes(s));
    if (!state)
      return {
        blocks: [
          text('Which state and qualification would you like the requirements for?'),
          { type: 'suggestions', prompts: ['California CPA requirements', 'Massachusetts CPA requirements'] },
        ],
      };
    const r = REQUIREMENTS[state];
    return { blocks: [text(`Here are the continuing education requirements for **${r.title}**:`), { type: 'requirements', ...r }, text('Requirements can change. Check the state board for the latest rules.')] };
  }

  if (has(q, 'subscription', 'plan', 'pricing', 'price')) {
    return {
      blocks: [
        text(ctx.subscribed ? `You're on the **${ctx.subscribed}** plan. Here's how the plans compare:` : "You don't have a subscription yet. Here are the plans available:"),
        { type: 'plans', plans: MYCPE_PLANS.map((p) => ({ id: p.id, price: p.price, features: p.features.slice(0, 3) })), current: ctx.subscribed },
      ],
    };
  }

  if (has(q, 'in-progress', 'in progress', 'continue')) {
    if (!ctx.inProgress) return { blocks: [{ type: 'notice', tone: 'info', title: 'No courses in progress', text: "You haven't started a course yet. Here are a few good places to start." }, { type: 'courses', courses: FREE }] };
    return {
      blocks: [
        text(`You have **${ctx.inProgress} courses** in progress:`),
        { type: 'courses', courses: CONTINUE_LEARNING.map((c) => ({ ...fromHome(c, 'free'), credits: 1 })) },
      ],
    };
  }

  if (has(q, 'firm', 'group', 'manager', 'trainer', 'participant'))
    return { blocks: [{ type: 'notice', tone: 'warning', title: "You don't have access to this", text: 'Firm groups, managers, trainers and participants are only visible to firm admins and managers. Your account is an individual learner account.' }] };

  if (has(q, 'qualification'))
    return {
      blocks: [
        text('MYCPE ONE tracks compliance for 100+ qualifications, including:\n- CPA (US) for all 50 states\n- EA (Enrolled Agent)\n- CMA, CFE and CIA\n- SHRM and HRCI'),
        { type: 'action', label: 'Add Compliance', target: { kind: 'add-compliance' } },
      ],
    };

  if (has(q, ' hi ', ' hello ', ' hey '))
    return { blocks: [text(`Hi${ctx.firstName ? `, ${ctx.firstName}` : ''}! What would you like to do today?`), { type: 'suggestions', prompts: ['Recommend courses for me', 'Upcoming live webinars'] }] };

  return {
    blocks: [
      text("I can help with courses, live webinars, compliance requirements, your learning progress and subscription plans. Try one of these:"),
      { type: 'suggestions', prompts: ['Suggest me IRS courses', 'Upcoming live webinars', 'Subscription plans'] },
    ],
  };
};

const failedOnce = new Set<string>();
const urlDemo = () => (typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('aidemo') ?? '');

/** The assistant's reply; an error comes back as an error block */
export const askAssistant = async (prompt: string, ctx: AiContext): Promise<AiAnswer> => {
  await new Promise((done) => setTimeout(done, has(prompt.toLowerCase(), 'enrol') ? 1900 : 1300));
  if (typeof navigator !== 'undefined' && !navigator.onLine) return { blocks: [{ type: 'error', kind: 'network' }] };
  const demo = urlDemo();
  if (demo === 'unavailable' || demo === 'session') return { blocks: [{ type: 'error', kind: demo }] };
  const key = prompt.trim().toLowerCase();
  if (key.includes('fail') && !failedOnce.has(key)) {
    failedOnce.add(key);
    return { blocks: [{ type: 'error', kind: 'failed' }] };
  }
  return answer(prompt, ctx);
};

/** Readable text of an answer, for Copy */
export const plainText = (blocks: Block[]) =>
  blocks
    .map((b) => {
      switch (b.type) {
        case 'text':
          return b.text.replace(/\*\*/g, '');
        case 'courses':
          return b.courses.map((c) => `• ${c.title} – ${c.type}, ${c.credits} ${c.credits === 1 ? 'Credit' : 'Credits'}, rating ${c.rating}`).join('\n');
        case 'webinars':
          return b.webinars.map((w) => `• ${w.title} – ${w.date}, ${w.time}, ${w.credits} Credits`).join('\n');
        case 'compliance':
          return b.items.map((c) => `• ${c.qualification} (${c.jurisdiction}): ${c.earned} of ${c.required} credits`).join('\n');
        case 'requirements':
          return [b.title, ...b.sections.flatMap((s) => [s.heading, ...s.rows.map(([k, v]) => `${k}: ${v}`)])].join('\n');
        case 'plans':
          return b.plans.map((p) => `• ${p.id} – ${p.price}/year`).join('\n');
        case 'enrolled':
          return `You're enrolled! You have successfully enrolled in ${b.course.title}.`;
        case 'notice':
          return `${b.title}. ${b.text}`;
        default:
          return '';
      }
    })
    .filter(Boolean)
    .join('\n\n');

/* --------------------------------- Demo history --------------------------------- */

const daysAgo = (d: number, h = 10) => {
  const x = new Date();
  x.setDate(x.getDate() - d);
  x.setHours(h, 24, 0, 0);
  return x.toISOString();
};

/** An existing account's earlier chats (shared with the web portal in the real service) */
export const seedChats = (ctx: AiContext): AiChat[] =>
  (
    [
      ['Suggest me IRS courses', 2],
      ['Share me free courses', 12],
      ['Hi', 21],
      ['Show my compliance status', 38],
      ['Show me SHRM courses of next week', 44],
      ["Show me all my firm's groups", 52],
      ['Latest published courses', 63],
    ] as [string, number][]
  ).map(([prompt, d]) => {
    const at = daysAgo(d);
    const reply = daysAgo(d, 10);
    return {
      id: aiId('chat'),
      title: prompt,
      updatedAt: at,
      messages: [
        { id: aiId('m'), role: 'user', text: prompt, at },
        { id: aiId('m'), role: 'ai', blocks: answer(prompt, ctx).blocks, at: reply, prompt },
      ],
    };
  });

export const ERROR_TEXT: Record<ErrorKind, { title: string; text: string; retry: boolean }> = {
  failed: { title: "I couldn't respond", text: 'Something went wrong while generating a response. Please try again.', retry: true },
  network: { title: "You're offline", text: 'Check your internet connection and try again.', retry: true },
  unavailable: { title: 'Assistant temporarily unavailable', text: 'The AI Assistant is taking a short break. Please try again in a few minutes.', retry: true },
  session: { title: 'Your session has expired', text: 'Sign in again to continue the conversation.', retry: false },
};
