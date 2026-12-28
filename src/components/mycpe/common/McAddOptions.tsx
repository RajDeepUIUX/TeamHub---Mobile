import React from 'react';
import { ChevronRight } from 'lucide-react';

export interface McAddOption {
  title: string;
  text: string;
  icon: React.ComponentType<{ className?: string }>;
  recommended?: boolean;
}

/** The ways to add something (Upload & Auto-Fill with AI, Add Manually…) as cards; used by Add Certificate and Add Qualification */
export const McAddOptions: React.FC<{ options: McAddOption[]; onPick: (title: string) => void }> = ({ options, onPick }) => (
  <div className="space-y-3">
    {options.map(({ title, text, icon: Icon, recommended }) => (
      <button
        key={title}
        type="button"
        onClick={() => onPick(title)}
        className={`relative w-full min-h-[84px] p-3.5 rounded-2xl border bg-white flex items-center gap-3.5 text-left shadow-[0_2px_8px_-2px_rgba(16,24,40,0.06)] transition-transform active:scale-[0.985] cursor-pointer ${
          recommended ? 'border-[#B8B0F5] bg-linear-to-r from-mc-primary-tint to-white' : 'border-mc-line'
        }`}
      >
        {/* Sits on the card's edge so all the cards keep the same layout */}
        {recommended && (
          <span className="absolute -top-2.5 left-4 h-5 px-2 rounded-full bg-[#FEF0C7] border border-[#FEDF89] flex items-center text-[10px] font-semibold tracking-[0.04em] text-[#93370D]">
            RECOMMENDED
          </span>
        )}
        <span className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${recommended ? 'bg-mc-primary text-white' : 'bg-mc-primary-tint text-mc-primary'}`}>
          <Icon className="w-[22px] h-[22px] stroke-[1.6]" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[14px] leading-[22px] font-semibold text-mc-ink-2">{title}</span>
          <span className="mt-0.5 block text-[12px] leading-[18px] text-mc-muted">{text}</span>
        </span>
        <ChevronRight className="w-5 h-5 stroke-[1.8] text-[#98A2B3] shrink-0" />
      </button>
    ))}
  </div>
);
