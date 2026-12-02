/** Notification Preferences: groups, rows and reminder timing, as on the live app */

export type Channel = 'email' | 'app';

export interface NotifRow {
  id: string;
  title: string;
  desc?: string;
  /** Channels this notification can go by */
  channels: Channel[];
  /** Has its own timing sheet */
  detail?: boolean;
}

export interface NotifGroup {
  id: string;
  title: string;
  icon: 'bell' | 'tag' | 'megaphone' | 'send';
  rows: NotifRow[];
  /** Always sent: shown, never switchable */
  locked?: boolean;
}

export const GROUPS: NotifGroup[] = [
  {
    id: 'course',
    title: 'Course updates and Reminders',
    icon: 'bell',
    rows: [
      { id: 'live', title: 'Live webinar reminders', desc: 'Reminders before a live webinar you registered for.', channels: ['email', 'app'], detail: true },
      { id: 'conference', title: 'Virtual conference reminders', desc: 'Reminders before a virtual conference you registered for.', channels: ['email', 'app'], detail: true },
      { id: 'evaluation', title: 'Pending evaluation reminders', desc: 'A follow-up if you still haven’t submitted the evaluation for a live webinar you attended.', channels: ['email', 'app'] },
      { id: 'learning', title: 'Learning reminders', desc: 'Gentle nudges to keep you learning.', channels: ['email', 'app'], detail: true },
      { id: 'credit', title: 'Compliance credit reminder', desc: 'A regular update on your CPE progress toward your requirement.', channels: ['email', 'app'] },
      { id: 'license', title: 'License deadline reminders', desc: 'Reminders before your license cycle ends, if you still have credits to complete.', channels: ['email', 'app'], detail: true },
      { id: 'profile', title: 'Incomplete profile reminders', desc: 'Reminders to complete missing profile details.', channels: ['email', 'app'] },
      { id: 'certificates', title: 'Course certificates', desc: 'Get notified when your course certificate is ready.', channels: ['email', 'app'] },
      { id: 'missed', title: 'Missed live courses', desc: 'A note when a live webinar you missed has new dates, so you can still join.', channels: ['email', 'app'] },
    ],
  },
  {
    id: 'offers',
    title: 'Recommendations and offers',
    icon: 'tag',
    rows: [
      { id: 'personalization', title: 'Learning personalization', desc: 'Reminders to update your topics of interest so we can suggest the right courses.', channels: ['email', 'app'] },
      { id: 'announcements', title: 'Announcements and updates', channels: ['email'] },
    ],
  },
  {
    id: 'reports',
    title: 'Reports and feedback',
    icon: 'megaphone',
    rows: [
      { id: 'yearly', title: 'Yearly learning report on demand', channels: ['email'] },
      { id: 'ratings', title: 'Ratings and reviews', channels: ['email'] },
    ],
  },
  {
    id: 'always',
    title: 'Always sent',
    icon: 'send',
    locked: true,
    rows: [
      'Account and security',
      'Payments and receipts',
      'Renewal reminders',
      'Course registration confirmations',
      'Evaluation form after course',
      'License compliance updates',
      'Package and program updates',
      'Course cancellations',
      'Support tickets',
    ].map((title, i) => ({ id: `always-${i}`, title, channels: ['email', 'app'] as Channel[] })),
  },
];

/** Reminder timing sheets */
export const DETAILS: Record<string, { heading: string; options: { id: string; label: string; note?: string }[]; footnote: string }> = {
  live: {
    heading: 'Remind me',
    options: [
      { id: '12h', label: '12 hrs before' },
      { id: '30m', label: '30 min before' },
    ],
    footnote: 'Each reminder is checked every 15 minutes and sent once, in the 15 minutes before its point (e.g. between 24 hrs and 23 hrs 45 min before).',
  },
  conference: {
    heading: 'Remind me',
    options: [
      { id: '1d', label: '1 day before' },
      { id: '30m', label: '30 min before' },
    ],
    footnote: '1-day reminder: checked every 30 minutes. 30-min reminder: checked every 15 minutes. Each sent once.',
  },
  learning: {
    heading: 'Remind me when',
    options: [
      { id: 'idle', label: 'I haven’t taken a course in a while' },
      { id: 'unfinished', label: 'I left a course unfinished', note: 'App only' },
      { id: 'milestone', label: 'I reach a learning milestone' },
    ],
    footnote: 'Checked daily at 2:00 PM. Each email is sent once.',
  },
  license: {
    heading: 'Remind me',
    options: [
      { id: '45d', label: '45 days before' },
      { id: '30d', label: '30 days before' },
      { id: '7d', label: '7 days before' },
    ],
    footnote: 'Checked daily at 12:00 PM against your cycle end date.',
  },
};

export interface NotifPrefs {
  paused: Record<Channel, boolean>;
  /** rowId → channels on */
  on: Record<string, Channel[]>;
  /** rowId → timing options picked */
  timing: Record<string, string[]>;
}

export const defaultPrefs = (): NotifPrefs => ({
  paused: { email: false, app: false },
  on: Object.fromEntries(GROUPS.filter((g) => !g.locked).flatMap((g) => g.rows.map((r) => [r.id, [...r.channels]]))),
  timing: { live: ['30m'], conference: ['1d', '30m'], learning: ['idle', 'unfinished', 'milestone'], license: ['45d', '30d', '7d'] },
});
