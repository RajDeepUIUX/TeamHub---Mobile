import React from 'react';
import { Sparkles } from 'lucide-react';
import { NavCoursesIcon, NavHomeIcon, NavInsightsIcon, NavLibraryIcon, NavPlanIcon } from '../common/McIcons';

export type McTab = 'Home' | 'Library' | 'Plan' | 'My Courses' | 'Insights';

const TABS: { id: McTab; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'Home', icon: NavHomeIcon },
  { id: 'Library', icon: NavLibraryIcon },
  { id: 'Plan', icon: NavPlanIcon },
  { id: 'My Courses', icon: NavCoursesIcon },
  { id: 'Insights', icon: NavInsightsIcon },
];

/**
 * Overlaps the page by its corner radius so the rounded corners sit on the content.
 * Subscribers have no Plan to buy: its middle slot is Ask AI, raised above the bar.
 */
export const McBottomNav: React.FC<{ active: McTab; onChange: (tab: McTab) => void; onAskAi?: () => void }> = ({ active, onChange, onAskAi }) => (
  <nav
    className="relative z-[5] shrink-0 -mt-4 rounded-t-2xl bg-mc-line shadow-[0_-4px_16px_rgba(16,24,40,0.05)]"
    style={{ paddingBottom: 'calc(var(--safe-bottom) + 10px)' }}
    aria-label="MyCPE"
  >
    <div className="px-1.5 grid grid-cols-5">
      {TABS.map(({ id, icon: Icon }) => {
        if (id === 'Plan' && onAskAi)
          return (
            <button key="ai" type="button" onClick={onAskAi} aria-label="Ask AI" className="group relative pb-2 flex flex-col items-center cursor-pointer">
              <span className="relative -mt-5 w-14 h-14 rounded-full p-1 bg-mc-line">
                {/* A soft glow behind, so it reads as the assistant */}
                <span className="absolute inset-1 rounded-full bg-mc-primary/40 blur-md motion-safe:animate-pulse" aria-hidden="true" />
                <span className="relative w-full h-full rounded-full bg-linear-to-br from-[#9184F5] via-mc-primary to-[#5849D0] text-white flex items-center justify-center shadow-[0_6px_14px_-4px_rgba(88,73,208,0.7)] transition-transform group-active:scale-90">
                  <Sparkles className="w-[22px] h-[22px]" aria-hidden="true" />
                </span>
              </span>
              <span className="mt-0.5 text-xs leading-[18px] font-semibold text-mc-primary whitespace-nowrap">Ask AI</span>
            </button>
          );
        const on = id === active;
        return (
          <button
            key={id}
            type="button"
            aria-current={on ? 'page' : undefined}
            onClick={() => onChange(id)}
            className="group pt-2.5 pb-2 flex flex-col items-center gap-1 cursor-pointer"
          >
            <span className={`w-14 h-8 rounded-full flex items-center justify-center transition-all duration-200 group-active:scale-90 ${on ? 'bg-mc-primary/12' : 'bg-transparent'}`}>
              <Icon className={`w-6 h-6 transition-colors ${on ? 'text-mc-primary' : 'text-[#98A2B3]'}`} />
            </span>
            <span className={`text-xs leading-[18px] whitespace-nowrap transition-colors ${on ? 'font-semibold text-mc-primary' : 'text-mc-muted'}`}>{id}</span>
          </button>
        );
      })}
    </div>
  </nav>
);
