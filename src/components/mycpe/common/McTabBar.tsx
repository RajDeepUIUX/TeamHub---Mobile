import React, { useLayoutEffect, useRef, useState } from 'react';

export interface McTabItem {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  /** A count in a circle after the label (left out when undefined) */
  badge?: number;
  badgeLabel?: string;
}

/**
 * The tab bar Insights uses for its categories: icon + label, the chosen one in purple with a gradient line that
 * slides to it. Scrolls sideways when the tabs don't fit; `fill` spreads a few tabs across the full width instead.
 */
export const McTabBar: React.FC<{ items: McTabItem[]; value: string; onChange: (id: string) => void; label: string; fill?: boolean; className?: string }> = ({
  items,
  value,
  onChange,
  label,
  fill,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState({ left: 0, width: 0 });
  const badges = items.map((i) => i.badge ?? '').join(',');
  useLayoutEffect(() => {
    const row = ref.current;
    const tab = row?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(value)}"]`);
    if (!row || !tab) return;
    const inset = fill ? 8 : 12;
    setLine({ left: tab.offsetLeft + inset, width: tab.offsetWidth - inset * 2 });
    if (!fill) row.scrollTo({ left: Math.max(0, tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2), behavior: 'smooth' });
  }, [value, badges, fill]);

  return (
    <div ref={ref} role="tablist" aria-label={label} className={`relative px-2 flex overflow-x-auto overscroll-x-contain no-scrollbar ${className}`}>
      {items.map(({ id, label: text, icon: Icon, badge, badgeLabel }) => {
        const on = id === value;
        return (
          <button
            key={id}
            data-tab={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => !on && onChange(id)}
            className={`relative h-12 flex items-center gap-1.5 text-sm whitespace-nowrap cursor-pointer transition-colors ${fill ? 'flex-1 min-w-0 px-2 justify-center' : 'shrink-0 px-3'} ${
              on ? 'font-semibold text-mc-primary' : 'font-medium text-mc-muted active:text-mc-ink-2'
            }`}
          >
            {Icon && <Icon className={`w-4 h-4 shrink-0 transition-transform ${on ? 'scale-110' : ''}`} aria-hidden="true" />}
            {text}
            {badge !== undefined && (
              <span
                key={badge}
                className={`min-w-5 h-5 px-1.5 rounded-full text-[10.5px] font-bold flex items-center justify-center tabular-nums animate-in zoom-in-75 duration-200 ${
                  on ? 'bg-mc-primary text-white' : 'bg-[#F2F4F7] text-mc-text'
                }`}
                aria-label={badgeLabel}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
      <span
        className="absolute bottom-0 h-[3px] rounded-t-full bg-linear-to-r from-[#8B7CF6] to-mc-primary transition-[left,width] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
        style={{ left: line.left, width: line.width }}
        aria-hidden="true"
      />
    </div>
  );
};
