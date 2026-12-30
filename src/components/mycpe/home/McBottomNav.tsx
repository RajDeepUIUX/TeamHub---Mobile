import React from "react";
import { House } from "lucide-react";
import {
  AskAiIcon,
  NavCoursesIcon,
  NavInsightsIcon,
  NavLibraryIcon,
  NavPlanIcon,
} from "../common/McIcons";

export type McTab = "Home" | "Library" | "Plan" | "My Courses" | "Free Courses" | "Insights";

const HomeIcon: React.FC<{ className?: string }> = ({ className }) => (
  <House className={`${className} stroke-[1.5]`} aria-hidden="true" />
);

const TABS: {
  id: McTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "Home", label: "Home", icon: HomeIcon },
  { id: "Library", label: "Library", icon: NavLibraryIcon },
  { id: "Plan", label: "Plan", icon: NavPlanIcon },
  { id: "My Courses", label: "My Course", icon: NavCoursesIcon },
  { id: "Insights", label: "News", icon: NavInsightsIcon },
];

/** A guest has no courses of their own yet: Free Courses takes My Course's place */
const GUEST_TABS = TABS.map((t) => (t.id === "My Courses" ? { ...t, id: "Free Courses" as McTab, label: "Free Courses" } : t));

/** Notch around the raised circle: ring radius, and the curve where the bar's edge bends into it */
const NOTCH = 33;
const SHOULDER = 10;

/**
 * White bar with rounded top corners; the open tab's icon rises into a purple circle sitting in a notch cut into the
 * bar (the notch shows the page colour behind, `surface`). Subscribers have no Plan to buy: that slot is Ask AI.
 */
export const McBottomNav: React.FC<{
  active: McTab;
  onChange: (tab: McTab) => void;
  onAskAi?: () => void;
  surface?: string;
  guest?: boolean;
}> = ({ active, onChange, onAskAi, surface = "#F7F7FB", guest = false }) => (
  <nav
    data-tour="nav"
    data-toast-dock
    className="relative z-[5] shrink-0 -mt-4 rounded-t-[22px] bg-white shadow-[0_-6px_20px_rgba(16,24,40,0.06)]"
    style={{ paddingBottom: "calc(var(--safe-bottom) + 6px)" }}
    aria-label="MyCPE"
  >
    <div className="px-1.5 grid grid-cols-5">
      {(guest ? GUEST_TABS : TABS).map(({ id, label, icon: Icon }) => {
        const ai = id === "Plan" && Boolean(onAskAi);
        const on = !ai && id === active;
        const TabIcon = ai ? AskAiIcon : Icon;
        return (
          <button
            key={ai ? "ai" : id}
            data-tour={ai ? "ask-ai" : undefined}
            type="button"
            aria-current={on ? "page" : undefined}
            aria-label={ai ? "Ask AI" : undefined}
            onClick={() => (ai ? onAskAi!() : onChange(id))}
            className="group relative h-[62px] flex flex-col items-center justify-end pb-2 cursor-pointer"
          >
            {/* The notch: a ring of the page colour, its edges eased into the bar */}
            {on && (
              // Only inside the bar: content scrolling behind it isn't covered
              <span
                className="absolute -left-4 -right-4 top-0 h-10 overflow-hidden pointer-events-none"
                aria-hidden="true"
              >
                <span className="absolute left-1/2 top-0 animate-in fade-in zoom-in-90 duration-300">
                  <span
                    className="absolute rounded-full"
                    style={{
                      width: NOTCH * 2,
                      height: NOTCH * 2,
                      left: -NOTCH,
                      top: -NOTCH,
                      background: surface,
                    }}
                  />
                  <span
                    className="absolute"
                    style={{
                      width: SHOULDER,
                      height: SHOULDER,
                      top: 0,
                      left: -NOTCH - SHOULDER + 0.5,
                      background: `radial-gradient(circle at 0% 100%, transparent ${SHOULDER - 0.5}px, ${surface} ${SHOULDER}px)`,
                    }}
                  />
                  <span
                    className="absolute"
                    style={{
                      width: SHOULDER,
                      height: SHOULDER,
                      top: 0,
                      left: NOTCH - 0.5,
                      background: `radial-gradient(circle at 100% 100%, transparent ${SHOULDER - 0.5}px, ${surface} ${SHOULDER}px)`,
                    }}
                  />
                </span>
              </span>
            )}
            {ai ? (
              // Ask AI: a small gradient orb with a turning glow ring and a sparkle that twinkles now and then
              <span className="absolute left-1/2 top-[3px] -translate-x-1/2 w-[33px] h-[33px] transition-transform duration-150 group-active:scale-90">
                <span
                  className="absolute inset-0 rounded-full mc-ai-ring"
                  style={{ background: "conic-gradient(from 0deg, #C4BBFB, #7162EA, #F0ABFC, #7162EA, #C4BBFB)" }}
                  aria-hidden="true"
                />
                <span className="absolute inset-[2px] rounded-full bg-linear-to-br from-[#9D90F7] via-mc-primary to-[#4B3CC4] shadow-[0_4px_10px_-2px_rgba(113,98,234,0.6)] flex items-center justify-center">
                  <AskAiIcon className="w-[19px] h-[19px] text-white" accent="#6A5AE0" />
                </span>
              </span>
            ) : (
              /* Rises and fills when open */
              <span
                className={`absolute left-1/2 -translate-x-1/2 rounded-full flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${
                  on
                    ? "-top-[26px] w-[52px] h-[52px] bg-mc-primary text-white shadow-[0_6px_14px_-4px_rgba(113,98,234,0.55)]"
                    : "top-2 w-9 h-9 bg-transparent text-[#98A2B3] group-active:scale-90"
                }`}
              >
                <TabIcon className={`transition-all duration-300 ${on ? "w-[22px] h-[22px]" : "w-6 h-6"}`} />
              </span>
            )}
            <span
              className={`text-xs leading-[18px] whitespace-nowrap transition-colors ${
                on
                  ? "font-semibold text-mc-primary"
                  : ai
                    ? "font-semibold bg-linear-to-r from-[#7162EA] to-[#C026D3] bg-clip-text text-transparent"
                    : "text-mc-muted"
              }`}
            >
              {ai ? "Ask AI" : label}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);
