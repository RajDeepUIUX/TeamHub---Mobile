/**
 * MYCPE ONE Insights: sample content, and a stand-in for the content service (paged, cached, can fail on demand).
 * Prototype only; figures and titles are representative.
 */

export type InsightType = 'daily' | 'regulatory' | 'industry' | 'video' | 'infographic';
export type InsightCategory = 'all' | InsightType;

export interface Insight {
  id: string;
  type: InsightType;
  title: string;
  /** ISO date */
  date: string;
  /** Missing: a neutral placeholder; a bad URL shows the image-failure state */
  image?: string;
  /** Its chip in the second row (e.g. Accounting & Taxes, IRS Updates, M&A Updates) */
  topic?: string;
  /** Regulatory Updates: the authority, only where known */
  authority?: string;
  /** All Industry Updates: its category */
  industry?: string;
  readMins?: number;
  /** Video Shorts: m:ss */
  duration?: string;
  /** Video Shorts: an upright Short or a wide Video */
  format?: 'short' | 'video';
  /** Taken down after it was listed: its page says so */
  removed?: boolean;
}

export const CATEGORIES: { id: InsightCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'daily', label: 'Daily News & Insights' },
  { id: 'regulatory', label: 'Regulatory Updates' },
  { id: 'industry', label: 'All Industry Updates' },
  { id: 'video', label: 'Video Shorts' },
  { id: 'infographic', label: 'Infographics' },
];

/** How a single item's type reads on its card */
export const TYPE_LABEL: Record<InsightType, string> = {
  daily: 'Daily News & Insights',
  regulatory: 'Regulatory Update',
  industry: 'Industry Update',
  video: 'Video Short',
  infographic: 'Infographic',
};

/** Second-row chips per category, as on the live app; Infographics has none. Video Shorts has its two formats, no All. */
export const SUBCATEGORIES: Partial<Record<InsightCategory, string[]>> = {
  daily: ['All', 'Accounting & Taxes', 'Monthly News Capsule'],
  regulatory: ['All', 'IRS Updates', 'PCAOB Updates', 'FASB Reporting', 'GASB Reporting', 'Monthly Regulatory Capsule', 'CPA State Board Updates'],
  industry: ['All', 'M&A Updates', 'People Updates', 'Monthly Accounting Industry Capsule', 'Top CPA Firms Updates', 'Expert Insights'],
  video: ['Shorts', 'Videos'],
};

const IMG = (name: string) => `/mycpe/courses/${name}.jpg`;
const PICS = ['tech-driven-growth', 'bbb-tax-update', 'impact-of-tech', 'payroll-obbb', 'transform-tax', 'balancing-skill', 'business-retirement', 'qdros', 'lacerte-1040', 'bridging-skill-gaps'];
const pic = (i: number) => IMG(PICS[i % PICS.length]);

/** Newest first: 2 Dec 2026 and back */
const day = (n: number) => {
  const d = new Date(2026, 11, 2 - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const FEATURED_TITLE = 'How Did a Dallas Tax Preparer Allegedly Pull Off $6M in Tax Fraud?';

const DAILY: [string, string, number][] = [
  [FEATURED_TITLE, 'Accounting & Taxes', 6],
  ['Could Your 2026 Tax Strategy Backfire in 2027?', 'Accounting & Taxes', 5],
  ['November 2026 News Capsule: Key Updates for CPAs', 'Monthly News Capsule', 7],
  ['How Britain Taxed Itself into a Corner Over 1,000 Years', 'Accounting & Taxes', 6],
  ['Year-End Tax Planning Checklist for Small Business Clients', 'Accounting & Taxes', 6],
  ['When Will I Get My IRS Tax Refund in 2027?', 'Accounting & Taxes', 4],
  ['Cybersecurity Basics Every Accounting Practice Should Have', 'Accounting & Taxes', 5],
  ['October 2026 News Capsule: Standards, Rulings and Deadlines', 'Monthly News Capsule', 8],
  ['Payroll Tax Changes Taking Effect in January 2027', 'Accounting & Taxes', 4],
  ['Inflation Adjustments for 2027 Retirement Plan Limits', 'Accounting & Taxes', 3],
];
/** Title, authority (only where known), chip */
const REGULATORY: [string, string | undefined, string][] = [
  ['The IRS Is Giving Americans a Little Tax Breathing Room in 2027', 'IRS', 'IRS Updates'],
  ['PCAOB Adopts Amendments on Firm Quality Control Reporting', 'PCAOB', 'PCAOB Updates'],
  ['Why Are Unpaid Taxes About to Get More Expensive in 2027 Season?', 'IRS', 'IRS Updates'],
  ['FASB Issues Update on Income Tax Disclosures', 'FASB', 'FASB Reporting'],
  ['GASB Clarifies Lease Guidance for State and Local Governments', 'GASB', 'GASB Reporting'],
  ['November 2026 Regulatory Capsule: Rules and Deadlines to Know', undefined, 'Monthly Regulatory Capsule'],
  ['State Boards Align CPE Reporting Windows for 2027', undefined, 'CPA State Board Updates'],
  ['FASB Proposes Simplified Credit Loss Approach for Private Companies', 'FASB', 'FASB Reporting'],
];
const INDUSTRY: [string, string][] = [
  ['November 2026 Recap: Accounting Industry Firm Updates in 10 Mins', 'Monthly Accounting Industry Capsule'],
  ['Stephano Slack Expands with CAS Practice Acquisition', 'M&A Updates'],
  ['New Managing Partner Named at National Tax Practice', 'People Updates'],
  ['What the Top 100 CPA Firms Are Prioritizing for 2027', 'Top CPA Firms Updates'],
  ['Expert View: Pricing Advisory Work in an AI Era', 'Expert Insights'],
  ['Two Advisory Firms Combine to Expand Into the Southeast', 'M&A Updates'],
];
/** Title, length, format: Shorts are upright, Videos are wide */
const VIDEOS: [string, string, 'short' | 'video'][] = [
  ['GoPro Rolls the Tape on a $285 Million AI Deal', '0:58', 'short'],
  ['From $750M Settlements to AI Power Plays: The Stories That Shook Finance', '6:42', 'video'],
  ['Amazon Ads Catch FTC Heat Over a $20B Seller Crunch', '0:52', 'short'],
  ['Form 1099-K in 60 Seconds', '1:02', 'short'],
  ['Franklin CPA $4.6M Tax Fraud, $10.6B Crime, Tax Refund 2026, AI Bubble Updates', '8:15', 'video'],
  ['What the New PCAOB Rule Means for You', '0:47', 'short'],
  ['Weekly Tax Roundup: What Changed Before Busy Season', '5:30', 'video'],
  ['Retirement Limits for 2027, Explained', '0:44', 'short'],
  ['Inside the Audit: How Firms Use AI Today', '7:05', 'video'],
];
const INFOGRAPHICS = [
  'Top 10 Mega Deals That Shaped Meta’s Empire',
  'The Youngest Billionaires Powering the Forbes 400',
  'Top 10 Countries Behind the Global Billionaire Boom',
  '2027 Tax Calendar at a Glance',
];

/** Spread the types over the dates, newest first, as a mixed feed would come back */
const build = (): Insight[] => {
  const all: Insight[] = [];
  let n = 0;
  const queues: (() => Insight | null | undefined)[] = [
    () => {
      const x = DAILY.shift();
      return x && { id: `d${n}`, type: 'daily', title: x[0], topic: x[1], readMins: x[2], date: '', image: pic(n) };
    },
    () => {
      const x = REGULATORY.shift();
      return x && { id: `r${n}`, type: 'regulatory', title: x[0], authority: x[1], topic: x[2], readMins: 3, date: '', image: pic(n + 3) };
    },
    () => {
      const x = INDUSTRY.shift();
      return x && { id: `i${n}`, type: 'industry', title: x[0], topic: x[1], readMins: 4, date: '', image: pic(n + 5) };
    },
    () => {
      const x = VIDEOS.shift();
      return x && { id: `v${n}`, type: 'video', title: x[0], duration: x[1], format: x[2], date: '', image: pic(n + 1) };
    },
    () => {
      const x = INFOGRAPHICS.shift();
      return x ? { id: `g${n}`, type: 'infographic', title: x, date: '', image: pic(n + 7) } : null;
    },
  ];
  const order = [0, 1, 3, 0, 2, 4, 0, 1, 3, 2, 0, 3];
  for (let guard = 0; guard < 200 && queues.some((_, i) => [DAILY, REGULATORY, INDUSTRY, VIDEOS, INFOGRAPHICS][i].length); guard++) {
    const q = queues[order[guard % order.length]]();
    if (!q) continue;
    q.date = day(Math.floor(n / 2));
    all.push(q);
    n++;
  }
  return all;
};

export const INSIGHTS: Insight[] = (() => {
  const list = build();
  // A few states worth seeing: no thumbnail, a thumbnail that fails to load, an item since taken down
  const noImage = list.find((x) => x.topic === 'CPA State Board Updates');
  if (noImage) noImage.image = undefined;
  const broken = list.find((x) => x.topic === 'People Updates');
  if (broken) broken.image = '/mycpe/courses/missing-image.jpg';
  const gone = list.find((x) => x.title.startsWith('Cybersecurity Basics'));
  if (gone) gone.removed = true;
  return list;
})();

export const byId = (id: string) => INSIGHTS.find((x) => x.id === id);

/** An existing account has a few saved already */
export const SEED_SAVED = INSIGHTS.filter((_, i) => i % 5 === 1).map((x) => x.id);

export const formatInsightDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/* ------------------------------ Article content ------------------------------ */

/** Readable types: these open in the summary reader, one after another */
export const isArticle = (x: Insight) => x.type === 'daily' || x.type === 'regulatory' || x.type === 'industry';

/** Full article: paragraphs, headings and lists; **bold** marks emphasis */
export type ArticleBlock = { kind: 'p'; text: string } | { kind: 'h'; text: string } | { kind: 'ul'; items: string[] };

const FEATURED: { summary: string; body: ArticleBlock[] } = {
  summary:
    'Veronica Williams, a Dallas-based tax preparer, has been indicted on 40 federal counts related to a multimillion-dollar fraud scheme involving fabricated tax credits and business losses. This case, alongside similar prosecutions in Texas, highlights vulnerabilities in the tax preparation system and underscores the importance of rigorous documentation and verification processes for preparers and tax authorities to prevent widespread tax fraud.',
  body: [
    {
      kind: 'p',
      text: "What happens when a tax preparer promises clients bigger refunds but allegedly uses fabricated credits and business losses to deliver them? For years, a Dallas storefront processed tax returns that federal prosecutors now say formed part of a multimillion-dollar fraud scheme. At the center is **Veronica Williams, who faces a 40-count federal indictment** involving fraudulent refund claims, concealed business income, and questionable loan documents. But this isn't an isolated incident. Other Texas tax preparers have faced criminal proceedings over similar practices. **How did these schemes operate, what weaknesses made them possible, and why did questionable filings continue across multiple tax seasons?**",
    },
    { kind: 'h', text: 'How Did the Alleged $6M Scheme Work?' },
    {
      kind: 'p',
      text: 'Williams operated Veronica Tax Services, also known as Veronica Taxs Service, in Dallas from approximately 2019 through 2025. According to federal prosecutors, her alleged misconduct involved several methods:',
    },
    {
      kind: 'p',
      text: "**False tax credits:** Between 2021 and 2026, Williams allegedly claimed fraudulent coronavirus-related sick and family leave credits and residential clean energy credits on clients' returns. The IRS estimates the false leave credits alone caused **more than $6 million in losses**.",
    },
    { kind: 'p', text: "**Fabricated business losses:** She allegedly reported nonexistent business losses to reduce clients' taxable income, increase refunds, or both." },
    { kind: 'p', text: '**Unreported business income:** Prosecutors accuse Williams of failing to report approximately **$2.65 million in gross business receipts** on her federal returns for 2020 through 2024.' },
    { kind: 'p', text: '**Fake withholding claims:** She allegedly fabricated Form 1099 withholding amounts on her personal returns for 2022 through 2024 to increase her claimed refunds.' },
    { kind: 'h', text: 'What Should CPA Firms Watch For?' },
    {
      kind: 'ul',
      items: [
        '**Verify credit eligibility:** Ask for evidence behind sick leave, family leave and clean energy credits, and question unexplained discrepancies.',
        '**Check withholding information:** Question unusual Form 1099 amounts and inconsistencies with taxpayer records.',
        '**Strengthen preparer reviews:** Flag unexpectedly large refunds, repeated unusual credit claims, and incomplete client documentation.',
      ],
    },
    {
      kind: 'p',
      text: "Consider a CPA firm reviewing a client's return with a substantial clean energy credit but no supporting invoices. A preparer who requests additional documentation before filing may prevent an unsupported claim and the resulting exposure.",
    },
    { kind: 'h', text: 'What Happens Next?' },
    {
      kind: 'p',
      text: 'Williams now faces federal prosecution. If convicted, she could receive up to three years in prison for each false-return count and up to 30 years for the financial-institution charge. These are statutory maximums, not a prediction of her sentence. **Will the IRS identify suspicious credit claims and repeated filing patterns earlier, or will tax preparer fraud continue coming to light years after the returns reach the agency?** For CPA firms, the answer could influence how they approach documentation, return reviews, and client protection.',
    },
  ],
};

const AUTHORS = ['CA Nemin Vora', 'Priya Shah, CPA', 'Daniel Brooks, EA', 'Megan Ortiz, CPA'];
const hash = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);

/** The summary shown first in the reader: at most this many words; the rest is in the full article */
export const SUMMARY_WORDS = 62;
const capWords = (text: string, n = SUMMARY_WORDS) => {
  const words = text.split(/\s+/);
  return words.length <= n ? text : `${words.slice(0, n).join(' ').replace(/[,;:.]$/, '')}…`;
};

/** Short version shown first in the reader */
export const summaryOf = (x: Insight) =>
  capWords(
    x.title === FEATURED_TITLE
      ? FEATURED.summary
      : `${x.title}. Here's a quick look at what changed, who it affects and what it could mean for your clients and your firm, with the key dates and the practical steps practitioners should take before the next filing deadline.`
  );

export const viewsOf = (x: Insight) => 80 + (hash(x.id) % 900);
export const authorOf = (x: Insight) => AUTHORS[hash(x.id) % AUTHORS.length];

/** Full article */
export const articleBlocks = (x: Insight): ArticleBlock[] =>
  x.title === FEATURED_TITLE
    ? FEATURED.body
    : [
        { kind: 'p', text: summaryOf(x) },
        { kind: 'h', text: 'What Changed?' },
        {
          kind: 'p',
          text: 'The update applies from the dates noted in the official release. Practitioners should review **engagement letters, client communications and internal checklists** to make sure they reflect the change.',
        },
        { kind: 'h', text: 'What Should You Do Now?' },
        {
          kind: 'ul',
          items: [
            '**Review affected clients:** Identify who this applies to before the next filing deadline.',
            '**Update templates:** Build the change into your workpapers and review steps.',
            '**Communicate early:** Let clients know what to expect and what documents you will need.',
          ],
        },
        { kind: 'p', text: 'We will continue to follow this topic and share further updates in MYCPE ONE Insights as more guidance becomes available.' },
      ];

/** Same type first, then other articles; never the article itself */
export const relatedTo = (x: Insight, n = 3) =>
  [...INSIGHTS.filter((y) => y.type === x.type), ...INSIGHTS.filter((y) => isArticle(y) && y.type !== x.type)].filter((y) => y.id !== x.id && !y.removed).slice(0, n);

/** Plain text, for reading aloud */
export const plainArticle = (x: Insight) =>
  [x.title, ...articleBlocks(x).flatMap((b) => (b.kind === 'ul' ? b.items : [b.text]))].join('. ').replace(/\*\*/g, '');

/* ------------------------------ Demo service ------------------------------ */

/** Studio switch for showing loading, error and empty states */
export type InsightsDemo = 'normal' | 'slow' | 'fail' | 'offline' | 'empty' | 'more-fails' | 'bookmark-fails' | 'video-fails';
export const INSIGHTS_DEMOS: { id: InsightsDemo; label: string }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'slow', label: 'Slow loading' },
  { id: 'fail', label: 'Loading fails' },
  { id: 'offline', label: 'Offline' },
  { id: 'empty', label: 'No content' },
  { id: 'more-fails', label: 'Load more fails' },
  { id: 'bookmark-fails', label: 'Bookmark fails' },
  { id: 'video-fails', label: 'Video fails' },
];
let demo: InsightsDemo = 'normal';
const listeners = new Set<() => void>();
export const getInsightsDemo = () => demo;
export const setInsightsDemo = (d: InsightsDemo) => {
  demo = d;
  listeners.forEach((l) => l());
};
export const onInsightsDemo = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const isOffline = () => demo === 'offline' || (typeof navigator !== 'undefined' && navigator.onLine === false);

export const PAGE_SIZE = 6;
export class InsightsError extends Error {
  constructor(public kind: 'offline' | 'failed') {
    super(kind);
  }
}

export const matches = (x: Insight, cat: InsightCategory, sub: string) =>
  (cat === 'all' || x.type === cat) &&
  (sub === 'All' || x.topic === sub || (sub === 'Shorts' && x.format === 'short') || (sub === 'Videos' && x.format === 'video'));

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** One page of a feed, newest first. Page 0 is the first request; "load more" asks for the next. */
export const fetchInsights = async (cat: InsightCategory, sub: string, page: number): Promise<{ items: Insight[]; done: boolean }> => {
  await wait(demo === 'slow' ? 2600 : page === 0 ? 750 : 900);
  if (isOffline()) throw new InsightsError('offline');
  if (demo === 'fail' && page === 0) throw new InsightsError('failed');
  if (demo === 'more-fails' && page > 0) throw new InsightsError('failed');
  const list = demo === 'empty' ? [] : INSIGHTS.filter((x) => matches(x, cat, sub));
  const items = list.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  return { items, done: (page + 1) * PAGE_SIZE >= list.length };
};

/** Saving or removing a bookmark; fails on demand */
export const saveBookmark = async () => {
  await wait(250);
  if (demo === 'bookmark-fails' || isOffline()) throw new InsightsError('failed');
};
