/** Support: tickets, categories and help topics (prototype data) */

export type TicketStatus = 'pending' | 'in-progress' | 'resolved' | 'reopened';

export interface TicketMessage {
  from: 'you' | 'team';
  /** Team member who replied */
  author?: string;
  /** ISO */
  date: string;
  text: string;
  attachment?: string;
}

export interface Ticket {
  id: string;
  subject: string;
  category: string;
  status: TicketStatus;
  created: string;
  updated: string;
  messages: TicketMessage[];
}

export const STATUS_LABEL: Record<TicketStatus, string> = {
  pending: 'Pending',
  'in-progress': 'In Progress',
  resolved: 'Resolved',
  reopened: 'Reopen',
};

export const STATUS_TONE: Record<TicketStatus, { chip: string; dot: string }> = {
  pending: { chip: 'bg-[#FFFAEB] border-[#FEDF89] text-[#B54708]', dot: 'bg-[#F79009]' },
  'in-progress': { chip: 'bg-[#EFF8FF] border-[#B2DDFF] text-[#175CD3]', dot: 'bg-[#2E90FA]' },
  resolved: { chip: 'bg-[#ECFDF3] border-[#ABEFC6] text-[#067647]', dot: 'bg-[#17B26A]' },
  reopened: { chip: 'bg-mc-primary-tint border-mc-primary-soft text-mc-indigo', dot: 'bg-mc-primary' },
};

export const TICKET_CATEGORIES = [
  'Billing',
  'Course Access',
  'Technical Issue',
  'Account & Login Issues',
  'Payment & Refunds',
  'Content Error',
  'Subscription & Renewal',
  'Mobile App issues',
  'Feature Request',
  'Certification',
];

/** Two-letter ticket prefix by category, as on the live app (#BI… for Billing) */
const PREFIX: Record<string, string> = {
  Billing: 'BI',
  'Course Access': 'CA',
  'Technical Issue': 'TI',
  'Account & Login Issues': 'AL',
  'Payment & Refunds': 'PR',
  'Content Error': 'CE',
  'Subscription & Renewal': 'SR',
  'Mobile App issues': 'MA',
  'Feature Request': 'FR',
  Certification: 'CT',
};
export const newTicketId = (category: string) => `${PREFIX[category] ?? 'OT'}${Math.floor(1700000000 + Math.random() * 99999999)}`;

const reply = (name: string, body: string) => `Hi ${name},\n\n${body}\n\nRegards,\nBailey\nMYCPE ONE Support Team`;

export const seedTickets = (firstName: string): Ticket[] => [
  {
    id: 'CT1796120448',
    subject: 'Certificate not showing for completed webinar',
    category: 'Certification',
    status: 'in-progress',
    created: '2026-11-30',
    updated: '2026-12-01',
    messages: [
      { from: 'you', date: '2026-11-30', text: 'I attended the live webinar "IRS Liens and Levies" on Nov 28 but the certificate is not in my Credit Certificates.' },
      {
        from: 'team',
        author: 'Bailey',
        date: '2026-12-01',
        text: reply(firstName, "Thanks for letting us know. We're checking your attendance record with the webinar team and will update this ticket within one business day."),
      },
    ],
  },
  {
    id: 'BI1795691363',
    subject: 'Inquiry',
    category: 'Billing',
    status: 'resolved',
    created: '2026-11-26',
    updated: '2026-11-26',
    messages: [
      { from: 'you', date: '2026-11-26', text: 'Need assistance with billing.' },
      {
        from: 'team',
        author: 'Bailey',
        date: '2026-11-26',
        text: reply(firstName, "Thank you for reaching out.\n\nI'd be happy to help. Could you please provide a few more details about the billing issue you're experiencing so we can assist you more effectively?"),
      },
    ],
  },
  {
    id: 'MA1765468346',
    subject: 'App closes when I open a downloaded course',
    category: 'Mobile App issues',
    status: 'pending',
    created: '2026-11-18',
    updated: '2026-11-18',
    messages: [{ from: 'you', date: '2026-11-18', text: 'The app closes as soon as I open a course from Downloads while offline. I am on Android 14.' }],
  },
  {
    id: 'PR1765467649',
    subject: 'Refund not received for cancelled webinar',
    category: 'Payment & Refunds',
    status: 'reopened',
    created: '2026-11-10',
    updated: '2026-11-24',
    messages: [
      { from: 'you', date: '2026-11-10', text: 'The Nov 8 webinar was cancelled but I have not received my $49 refund.' },
      { from: 'team', author: 'Bailey', date: '2026-11-12', text: reply(firstName, 'We have issued the refund. It should reach your card within 5-7 business days.') },
      { from: 'you', date: '2026-11-24', text: 'It has been 12 days and the refund still is not on my statement.' },
    ],
  },
  {
    id: 'SR1765468600',
    subject: 'Auto-renewal date on my plan',
    category: 'Subscription & Renewal',
    status: 'resolved',
    created: '2025-12-11',
    updated: '2025-12-12',
    messages: [
      { from: 'you', date: '2025-12-11', text: 'When will my Silver plan renew, and can I switch it to manual renewal?' },
      { from: 'team', author: 'Bailey', date: '2025-12-12', text: reply(firstName, 'Your plan renews on Jan 15, 2027. You can turn off auto-renewal anytime from Profile › Subscription Plan.') },
    ],
  },
];

/** Help Topics / FAQs, in the live app's order. Each answer is paragraphs; a paragraph starting "1." etc. is a step. */
export const FAQS: { q: string; a: string[] }[] = [
  {
    q: 'How can I identify if a course on MYCPE ONE is eligible for my continuing education requirements?',
    a: [
      'MYCPE ONE allows you to filter and view courses based on your professional qualifications. To access courses relevant to your continuing education needs, please follow these steps:',
      '1. Go to the top right corner of the page and click on your name.',
      '2. From the dropdown menu, select “My Profile.”',
      '3. Navigate to the “Qualification Details” section and add your professional qualifications (e.g., CPA, EA, CFP, etc.).',
      'Once added, you’ll be able to view courses tagged specifically for your qualification. For example, if you select CPA, you’ll see a list of all courses that are eligible for CPA continuing education. You can also filter further based on the course format — such as Live Webinars, On-Demand, E-Books, or Short Courses — depending on your preferred learning style.',
    ],
  },
  {
    q: 'How can I access the Course Catalogs on MYCPE ONE?',
    a: [
      'Open the Library tab from the bottom navigation. You’ll find every course grouped by format — Live Webinars, On-Demand, E-Books and Podcasts.',
      'Use the search and filters to narrow the catalog by qualification, field of study, credits or date.',
    ],
  },
  {
    q: 'How can I get my certificate after attending a Live or On-Demand webinar?',
    a: [
      '1. Attend the full session (for Live) or watch the full course (for On-Demand).',
      '2. Answer the required polling questions or quizzes, then complete the evaluation.',
      '3. Your certificate appears in Profile › Credit Certificates, ready to download.',
      'Live webinar certificates can take up to 24 hours to appear.',
    ],
  },
  {
    q: 'I’ve just completed my webinar/course, but I can only see a General Certificate instead of one for my qualification. Why is that?',
    a: [
      'A General Certificate is issued when no qualification is added to your profile, or when the course isn’t approved for the qualification you hold.',
      'Add your qualification under Profile › Qualification Details. For eligible courses, your qualification-specific certificate will then be generated.',
    ],
  },
  {
    q: 'Does MYCPE ONE report credit on behalf of users?',
    a: [
      'Yes, for the IRS: when your PTIN is added in Profile › Basic Details, IRS-approved credits are reported for you automatically.',
      'For state boards and other bodies, download your certificates from Profile › Credit Certificates and report them as your board requires.',
    ],
  },
  {
    q: 'What are the support team’s working hours, and how can I contact them?',
    a: [
      'Our team is available Mon-Fri, 9am - 6pm EST.',
      'You can create a support ticket from Profile › Support, email support@my-cpe.com, call 646-688-5128, or connect with us on MS Teams.',
    ],
  },
  {
    q: 'How can I add external credits earned outside of MYCPE ONE?',
    a: [
      '1. Go to Profile › Credit Certificates.',
      '2. Tap Add, then upload your certificate (AI reads the details for you) or enter them manually.',
      '3. Review the details and submit. The credits count towards your compliance tracking.',
    ],
  },
  {
    q: 'I’m stuck with the Review Quiz or Final Quiz — it’s not allowing me to proceed, or the video progress isn’t moving forward. What should I do?',
    a: [
      'Make sure the video has been watched to the end without skipping ahead — progress only counts for the parts you’ve watched.',
      'If it still won’t move forward, close and reopen the course, check your internet connection, and try again. If the issue continues, create a support ticket with the course name and a screenshot, and we’ll help right away.',
    ],
  },
];

export const CONTACT = {
  hours: 'Mon-Fri, 9am - 6pm EST',
  email: 'support@my-cpe.com',
  phone: '646-688-5128',
};
