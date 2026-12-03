import React, { useState } from 'react';
import { Bookmark, BookOpen, CircleCheck, PlayCircle, Search } from 'lucide-react';
import { McEmptyState } from '../common/McEmptyState';
import { CONTINUE_LEARNING, McCourse, NEWLY_ADDED, PERSONALIZED_COURSES } from '../data/mycpeHomeData';
import { findCourse } from './McLibrary';

type Tab = 'progress' | 'completed' | 'saved';

const TABS: { id: Tab; label: string }[] = [
  { id: 'progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'saved', label: 'Saved' },
];

/** Demo: what a returning learner has finished (a new account has none) */
const COMPLETED: { course: McCourse; on: string }[] = [
  { course: NEWLY_ADDED[0], on: 'Nov 21, 2026' },
  { course: PERSONALIZED_COURSES[0] ?? NEWLY_ADDED[1], on: 'Nov 12, 2026' },
];

/** Each tab's empty state: what will show here, and how to get there */
const EMPTY: Record<Tab, { icon: React.ComponentType<{ className?: string }>; title: string; text: string; points: string[] }> = {
  progress: {
    icon: PlayCircle,
    title: 'No courses in progress',
    text: "You haven't started a course yet. Pick one from the Library and you'll pick up right where you left off, here.",
    points: ['Webinars, on-demand courses, e-books and podcasts', 'Filter by your qualification and the credits you need', 'Your progress is saved as you go'],
  },
  completed: {
    icon: CircleCheck,
    title: 'No completed courses yet',
    text: "Courses you finish show up here, with the credits you've earned.",
    points: ['Credits count towards your compliance', 'Certificates are added to Credit Certificates', 'See everything you have finished in one place'],
  },
  saved: {
    icon: Bookmark,
    title: 'Nothing saved yet',
    text: 'Tap the bookmark on any course in the Library to keep it here for later.',
    points: ['Save courses to take later', 'Build your own shortlist', 'Remove them anytime'],
  },
};

const credits = (c: McCourse) => {
  const n = parseFloat(c.credits ?? '');
  return n ? `${n} ${n === 1 ? 'Credit' : 'Credits'}` : '';
};

/** One course as a row: picture, title, then what matters for this tab */
const CourseRow: React.FC<{ c: McCourse; onOpen: () => void; children?: React.ReactNode; action?: React.ReactNode }> = ({ c, onOpen, children, action }) => (
  <li className="relative rounded-2xl bg-white border border-[#E4E7EC] p-2.5 flex gap-3">
    <button type="button" onClick={onOpen} className="shrink-0 cursor-pointer" aria-label={c.title}>
      <img src={c.image} alt="" className="w-[104px] h-[72px] rounded-xl object-cover" draggable={false} />
    </button>
    <div className="flex-1 min-w-0 flex flex-col">
      <button type="button" onClick={onOpen} className={`text-left text-[13px] leading-[18px] font-semibold text-mc-ink line-clamp-2 cursor-pointer ${action ? 'pr-8' : ''}`}>
        {c.title}
      </button>
      <div className="mt-auto pt-1.5">{children}</div>
    </div>
    {action}
  </li>
);

/** My Course: courses in progress, completed and saved. A new learner gets a way into the Library instead of blanks */
export const McMyCourses: React.FC<{
  newAccount: boolean;
  bookmarks: string[];
  onBookmark: (id: string) => void;
  onBrowse: () => void;
  onOpen: (title: string) => void;
}> = ({ newAccount, bookmarks, onBookmark, onBrowse, onOpen }) => {
  const [tab, setTab] = useState<Tab>('progress');
  const inProgress = newAccount ? [] : CONTINUE_LEARNING;
  const completed = newAccount ? [] : COMPLETED;
  const saved = bookmarks.map(findCourse).filter((c): c is NonNullable<ReturnType<typeof findCourse>> => Boolean(c));
  const counts: Record<Tab, number> = { progress: inProgress.length, completed: completed.length, saved: saved.length };
  const open = () => onOpen('Course Details');

  const body = () => {
    if (!counts[tab]) {
      const e = EMPTY[tab];
      return (
        <div className="pt-6">
          <McEmptyState icon={e.icon} title={e.title} text={e.text} points={e.points} action={{ label: 'Browse Library', icon: Search, onClick: onBrowse }} />
        </div>
      );
    }
    if (tab === 'progress')
      return (
        <ul className="space-y-3">
          {inProgress.map((c) => (
            <CourseRow key={c.id} c={c} onOpen={open}>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-[#EAECF0] overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.progress ?? 0}>
                  <div className="h-full rounded-full bg-mc-primary" style={{ width: `${c.progress ?? 0}%` }} />
                </div>
                <span className="text-xs font-semibold text-mc-ink-2 tabular-nums">{c.progress ?? 0}%</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-mc-primary">Resume</p>
            </CourseRow>
          ))}
        </ul>
      );
    if (tab === 'completed')
      return (
        <ul className="space-y-3">
          {completed.map(({ course: c, on }) => (
            <CourseRow key={c.id} c={c} onOpen={open}>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] font-semibold text-[#067647]">
                  <CircleCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  {credits(c) || 'Completed'}
                </span>
                <span className="text-mc-muted">{on}</span>
              </div>
            </CourseRow>
          ))}
        </ul>
      );
    return (
      <ul className="space-y-3">
        {saved.map((c) => (
          <CourseRow
            key={c.id}
            c={c}
            onOpen={open}
            action={
              <button
                type="button"
                onClick={() => onBookmark(c.id)}
                aria-label={`Remove bookmark: ${c.title}`}
                className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center text-mc-primary cursor-pointer active:bg-mc-primary-tint"
              >
                <Bookmark className="w-4 h-4 fill-mc-primary" />
              </button>
            }
          >
            <p className="text-xs text-mc-text">{credits(c) || c.type}</p>
          </CourseRow>
        ))}
      </ul>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <div role="tablist" aria-label="My Course" className="shrink-0 px-4 pt-3 pb-3 bg-white border-b border-mc-line">
        <div className="p-1 rounded-xl bg-[#F4F3FA] grid grid-cols-3 gap-1">
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.id)}
                className={`h-9 rounded-lg flex items-center justify-center gap-1.5 text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                  on ? 'bg-white text-mc-primary font-semibold shadow-[0_1px_3px_rgba(16,24,40,0.12)]' : 'text-mc-text font-medium'
                }`}
              >
                {t.label}
                {counts[t.id] > 0 && (
                  <span className={`min-w-5 h-5 px-1 rounded-full text-[11px] font-bold flex items-center justify-center ${on ? 'bg-mc-primary text-white' : 'bg-white text-mc-text'}`}>
                    {counts[t.id]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div key={tab} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 animate-in fade-in duration-200" style={{ paddingBottom: 'calc(var(--safe-bottom) + 100px)' }}>
        {body()}
        {counts[tab] > 0 && (
          <button type="button" onClick={onBrowse} className="mt-4 w-full h-11 rounded-xl border border-mc-primary text-sm font-semibold text-mc-primary flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-tint">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            Find more in the Library
          </button>
        )}
      </div>
    </div>
  );
};
