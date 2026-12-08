import React from 'react';
import { Check } from 'lucide-react';

type IconType = React.ComponentType<{ className?: string }>;

/** Two stacked cards over a soft glow; the front one carries the icon. Sparkles drift (still with reduced motion). */
const Illustration: React.FC<{ icon: IconType; tone: 'brand' | 'error'; small?: boolean }> = ({ icon: Icon, tone, small }) => {
  const error = tone === 'error';
  const size = small ? 'w-[132px] h-[104px]' : 'w-[184px] h-[148px]';
  return (
    <div className={`relative ${size}`} aria-hidden="true">
      {/* Glow */}
      <div className={`absolute inset-0 rounded-full blur-2xl ${error ? 'bg-[#FEE4E2]' : 'bg-[#E3E0FB]'}`} />
      <div className={`absolute inset-[18%] rounded-full ${error ? 'bg-[#FEF3F2]' : 'bg-[#F3F1FD]'}`} />
      {/* Back card */}
      <div className={`absolute ${small ? 'left-[22px] top-[20px] w-[64px] h-[72px]' : 'left-[30px] top-[26px] w-[90px] h-[102px]'} rounded-2xl bg-white/80 border border-[#EAECF0] -rotate-[10deg] shadow-sm`}>
        <div className={`${small ? 'mx-2.5 mt-3 space-y-1.5' : 'mx-3.5 mt-4 space-y-2'}`}>
          <div className="h-1.5 w-3/4 rounded-full bg-[#EAECF0]" />
          <div className="h-1.5 w-1/2 rounded-full bg-[#EAECF0]" />
          <div className="h-1.5 w-2/3 rounded-full bg-[#EAECF0]" />
        </div>
      </div>
      {/* Front card with the icon */}
      <div
        className={`absolute mc-float-slow ${small ? 'right-[20px] top-[14px] w-[70px] h-[78px]' : 'right-[28px] top-[18px] w-[98px] h-[110px]'} rounded-2xl bg-white border border-[#EAECF0] rotate-[6deg] shadow-[0_12px_24px_-10px_rgba(16,24,40,0.25)] flex flex-col items-center justify-center`}
      >
        <span
          className={`${small ? 'w-10 h-10 rounded-xl' : 'w-14 h-14 rounded-2xl'} flex items-center justify-center text-white shadow-[0_6px_14px_-4px_rgba(113,98,234,0.6)] ${
            error ? 'bg-linear-to-br from-[#F97066] to-[#D92D20]' : 'bg-linear-to-br from-[#9D90F7] via-[#7162EA] to-[#4B3CC4]'
          }`}
        >
          <Icon className={small ? 'w-5 h-5' : 'w-7 h-7'} />
        </span>
        <div className={`${small ? 'mt-2 w-8' : 'mt-3 w-12'} h-1.5 rounded-full bg-[#EAECF0]`} />
      </div>
      {/* Sparkles */}
      <svg viewBox="0 0 24 24" className={`absolute mc-float ${small ? 'left-1 top-1 w-4 h-4' : 'left-2 top-2 w-5 h-5'} ${error ? 'text-[#FDA29B]' : 'text-[#A99CF8]'}`}>
        <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" />
      </svg>
      <svg viewBox="0 0 24 24" className={`absolute mc-float-slow ${small ? 'right-0 bottom-3 w-3 h-3' : 'right-1 bottom-5 w-3.5 h-3.5'} ${error ? 'text-[#FECDCA]' : 'text-[#C4BBFB]'}`}>
        <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="currentColor" />
      </svg>
      <span className={`absolute mc-float rounded-full ${small ? 'left-3 bottom-4 w-2 h-2' : 'left-5 bottom-6 w-2.5 h-2.5'} ${error ? 'bg-[#FECDCA]' : 'bg-[#C4BBFB]'}`} />
    </div>
  );
};

/**
 * MyCPE empty / fallback state: illustration, title, text, an optional short list of what's possible, and the action.
 * `compact` sits inside a feed (smaller, no list).
 */
export const McEmptyState: React.FC<{
  icon: IconType;
  title: string;
  text: string;
  /** What adding the first one gives you */
  points?: string[];
  action?: { label: string; icon?: IconType; onClick: () => void };
  secondary?: { label: string; onClick: () => void };
  tone?: 'brand' | 'error';
  compact?: boolean;
}> = ({ icon, title, text, points, action, secondary, tone = 'brand', compact }) => {
  const ActionIcon = action?.icon;
  return (
    <div
      className={`flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-2 duration-300 ${compact ? 'pt-8 pb-6 px-4' : 'px-6'}`}
      role={tone === 'error' ? 'alert' : undefined}
    >
      <Illustration icon={icon} tone={tone} small={compact} />
      <h2 className={`${compact ? 'mt-3 text-base' : 'mt-5 text-xl'} leading-7 font-bold text-mc-ink`}>{title}</h2>
      <p className={`mt-1.5 max-w-[290px] ${compact ? 'text-[12px] leading-5' : 'text-sm leading-[22px]'} text-mc-muted`}>{text}</p>

      {points && !compact && (
        <ul className="mt-5 w-full max-w-[300px] p-3.5 rounded-2xl bg-white border border-[#EEEBFB] space-y-2.5 text-left">
          {points.map((p) => (
            <li key={p} className="flex items-center gap-2.5 text-[12px] leading-[18px] font-medium text-mc-ink-2">
              <span className="w-5 h-5 shrink-0 rounded-full bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
                <Check className="w-3 h-3 stroke-[3]" />
              </span>
              {p}
            </li>
          ))}
        </ul>
      )}

      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className={`${compact ? 'mt-4 h-11 px-5 text-sm' : 'mt-6 h-12 px-6 text-base'} rounded-xl font-semibold flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-transform ${
            tone === 'error'
              ? 'bg-white border border-[#FECDCA] text-[#D92D20] active:bg-[#FEF3F2]'
              : 'bg-linear-to-r from-[#8B7CF6] via-mc-primary to-[#5B3FD0] text-white shadow-[0_10px_20px_-10px_rgba(113,98,234,0.8)]'
          }`}
        >
          {ActionIcon && <ActionIcon className={compact ? 'w-4 h-4' : 'w-5 h-5'} aria-hidden="true" />}
          {action.label}
        </button>
      )}
      {secondary && (
        <button type="button" onClick={secondary.onClick} className="mt-2 h-10 px-3 text-sm font-semibold text-mc-primary cursor-pointer active:opacity-70">
          {secondary.label}
        </button>
      )}
    </div>
  );
};
