import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, ChevronDown, CircleAlert, CircleCheck, Layers, PencilLine, Search, Sparkles, X } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { todayIso, WheelColumn } from '../../common/DateWheelSheet';
import { McButton } from '../common/McUi';
import { Check } from 'lucide-react';
import { useMcFieldStyle } from '../common/McFieldStyle';
import { Allocation, formatDate } from './certModel';

/* ------------------------------------- Field ------------------------------------- */

interface FieldProps {
  label: string;
  required?: boolean;
  /** Filled by AI and not edited since */
  ai?: boolean;
  error?: string;
  /** Where "scroll to the first invalid field" finds it */
  errorKey?: string;
  /** Text box that can carry its label on its border (MyCPE design): whether it's focused or filled */
  floated?: boolean;
  children: (ids: { labelId: string; errorId: string | undefined }) => React.ReactNode;
}

export const McErrorText: React.FC<{ id?: string; message?: string }> = ({ id, message }) =>
  message ? (
    <p id={id} role="alert" className="mt-1.5 flex items-start gap-1 text-xs leading-4 font-medium text-mc-error">
      <CircleAlert className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
      {message}
    </p>
  ) : null;

const AI_FACTS = [
  [Sparkles, 'AI read this detail from your uploaded certificate and filled it in for you.'],
  [CircleCheck, 'Check that it matches your certificate before you confirm.'],
  [PencilLine, 'You can change it. The tag goes away once you edit the field.'],
] as const;

/** Tap to see what it means */
/** prominent: stands out on a tinted note; the default stays quiet next to form labels */
export const AiTag: React.FC<{ prominent?: boolean }> = ({ prominent }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="AI-filled, what this means"
        onClick={() => setOpen(true)}
        className={`relative pointer-events-auto rounded-full inline-flex items-center gap-1 shrink-0 align-middle font-semibold cursor-pointer before:absolute before:-inset-x-2 before:-inset-y-2.5 ${
          prominent
            ? 'h-5 px-2 border border-[#C4BAF7] bg-linear-to-r from-[#F1EDFF] to-[#E6E0FE] text-[10.5px] text-mc-primary shadow-[0_1px_2px_rgba(105,65,198,0.12)] active:from-[#E6E0FE] active:to-[#DCD4FD]'
            : 'h-[18px] px-1.5 bg-mc-primary-tint text-[10.5px] text-mc-indigo active:bg-mc-primary-soft'
        }`}
      >
        <Sparkles className={prominent ? 'w-3 h-3' : 'w-2.5 h-2.5'} aria-hidden="true" />
        AI-filled
      </button>
      <BottomSheet isOpen={open} onClose={() => setOpen(false)} maxHeight="max-h-[82%]" className="font-mc text-mc-ink">
        <McSheetHandle />
        <McSheetHeader title="AI-filled" onClose={() => setOpen(false)} />
        <ul className="px-4 pt-2 pb-10 space-y-5">
          {AI_FACTS.map(([Icon, text]) => (
            <li key={text} className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-full bg-mc-primary-tint text-mc-primary flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
              </span>
              <p className="flex-1 text-[14px] leading-[22px] text-mc-ink-2">{text}</p>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </>
  );
};

export const useFloating = () => useMcFieldStyle() === 'floating';

/** MyCPE design: the label sits inside an empty box and moves onto its top border once focused or filled */
export const McFloatLabel: React.FC<{ id?: string; label: string; floated: boolean; required?: boolean; ai?: boolean; compact?: boolean }> = ({
  id,
  label,
  floated,
  required,
  ai,
  compact,
}) => (
  <span
    className={`absolute pointer-events-none flex items-center justify-between gap-2 ${
      floated ? `-top-2.5 ${compact ? 'left-[7px] right-1' : 'left-[11px] right-2'}` : `inset-y-0 ${compact ? 'left-[11px] right-1' : 'left-[15px] right-11'}`
    }`}
  >
    <span id={id} className={`min-w-0 truncate text-mc-muted ${floated ? 'px-1 h-5 leading-[18px] rounded-t-[4px] bg-white text-xs' : compact ? 'text-[12px]' : 'text-sm'}`}>
      {label}
      {required && (
        <span className="text-mc-error" aria-label="required">
          {' *'}
        </span>
      )}
    </span>
    {ai && (
      <span className="px-1 rounded-full bg-white inline-flex shrink-0">
        <AiTag />
      </span>
    )}
  </span>
);

export const McLabeled: React.FC<FieldProps> = ({ label, required, ai, error, errorKey, floated, children }) => {
  const id = useId();
  const floating = useFloating();
  if (floating && floated !== undefined)
    return (
      <div data-error-key={errorKey} className="min-w-0">
        <div className="relative">
          {children({ labelId: `${id}-label`, errorId: error ? `${id}-error` : undefined })}
          <McFloatLabel id={`${id}-label`} label={label} floated={floated} required={required} ai={ai} />
        </div>
        <McErrorText id={`${id}-error`} message={error} />
      </div>
    );
  return (
    <div data-error-key={errorKey} className="min-w-0">
      <div className="mb-1 min-h-5 flex items-center flex-wrap gap-x-1.5 text-[12px] leading-5 font-medium text-mc-ink-2">
        <span id={`${id}-label`}>
          {label}
          {required && (
            <span className="text-mc-error" aria-label="required">
              {' *'}
            </span>
          )}
        </span>
        {ai && <AiTag />}
      </div>
      {children({ labelId: `${id}-label`, errorId: error ? `${id}-error` : undefined })}
      <McErrorText id={`${id}-error`} message={error} />
    </div>
  );
};

/** Follows the studio's Text box switch: the MyCPE design's square 52px box, or the rounded HRMS look */
export const useBox = () => {
  const floating = useFloating();
  return (error?: string) =>
    `w-full bg-white border text-mc-ink transition-colors outline-hidden focus-visible:border-mc-primary ${
      floating ? 'min-h-13 rounded-[4px] text-sm' : 'min-h-12 rounded-xl text-base focus-visible:ring-3 focus-visible:ring-mc-primary-soft'
    } ${error ? 'border-mc-error' : floating ? 'border-mc-line' : 'border-mc-line-strong'}`;
};

/** Gap between fields: labels on the border need a little more room */
export const useStack = () => (useFloating() ? 'space-y-5' : 'space-y-3');

type BaseProps = Omit<FieldProps, 'children'>;

/** Wraps onto more lines instead of scrolling sideways */
export const McTextField: React.FC<BaseProps & { value: string; placeholder: string; onChange: (v: string) => void; autoFocus?: boolean; /** Which keyboard opens: "tel" gives the dialpad */ inputMode?: React.HTMLAttributes<HTMLTextAreaElement>["inputMode"]; autoComplete?: string }> = ({
  value,
  placeholder,
  onChange,
  autoFocus,
  inputMode,
  autoComplete,
  ...field
}) => {
  const box = useBox();
  const floating = useFloating();
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    // Browsers with field-sizing grow it themselves
    if (!el || CSS.supports('field-sizing', 'content')) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value, floating]);
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <McLabeled {...field} floated={focused || value !== ''}>
      {({ labelId, errorId }) => (
        <textarea
          ref={ref}
          rows={1}
          value={value}
          placeholder={floating ? undefined : placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-labelledby={labelId}
          aria-required={field.required}
          aria-invalid={Boolean(field.error)}
          aria-describedby={errorId}
          inputMode={inputMode}
          autoComplete={autoComplete}
          enterKeyHint="done"
          onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            e.currentTarget.blur();
          }}
          className={`${box(field.error)} block [field-sizing:content] resize-none overflow-hidden ${floating ? 'px-[15px] py-[15px] leading-5' : 'px-3.5 py-[11px] leading-6'} placeholder:text-[#98A2B3] select-text`}
        />
      )}
    </McLabeled>
  );
};

/** Opens a sheet; always one line, since the sheet shows the value in full */
export const McPickField: React.FC<BaseProps & { value: string; placeholder: string; onOpen: () => void; icon?: 'chevron' | 'calendar'; ariaLabel?: string }> = ({
  value,
  placeholder,
  onOpen,
  icon = 'chevron',
  ...field
}) => (
  <McLabeled {...field} floated={value !== ''}>
    {({ labelId, errorId }) => <PickButton value={value} placeholder={placeholder} onOpen={onOpen} icon={icon} error={field.error} labelledBy={labelId} describedBy={errorId} />}
  </McLabeled>
);

export const PickButton: React.FC<{
  value: string;
  placeholder: string;
  onOpen: () => void;
  icon?: 'chevron' | 'calendar';
  error?: string;
  labelledBy?: string;
  describedBy?: string;
  ariaLabel?: string;
  /** Narrow field: less padding, so long words fit */
  compact?: boolean;
}> = ({ value, placeholder, onOpen, icon = 'chevron', error, labelledBy, describedBy, ariaLabel, compact }) => {
  const box = useBox();
  const floating = useFloating();
  const id = useId();
  const Icon = icon === 'calendar' ? CalendarDays : ChevronDown;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={ariaLabel && `${ariaLabel}: ${value || placeholder}`}
      aria-labelledby={labelledBy && `${labelledBy} ${id}`}
      aria-describedby={describedBy}
      onClick={onOpen}
      className={`${box(error)} py-2 flex items-center text-left cursor-pointer ${
        floating ? (compact ? 'px-[11px] gap-1' : 'px-[15px] gap-2') : compact ? 'px-2.5 gap-1' : 'px-3.5 gap-2'
      }`}
    >
      <span id={id} className={`flex-1 min-w-0 truncate ${floating ? 'leading-5' : 'leading-[22px]'} ${value ? (compact ? 'text-sm text-mc-ink' : 'text-mc-ink') : compact ? 'text-[12px] text-[#98A2B3]' : 'text-[#98A2B3]'}`}>
        {value || (floating ? '\u00A0' : placeholder)}
      </span>
      {floating && icon === 'chevron' ? (
        <svg viewBox="0 0 14 9" className={`shrink-0 text-mc-muted ${compact ? 'w-2.5 h-[7px]' : 'w-3.5 h-[9px]'}`} aria-hidden="true">
          <path d="M0 0h14L7 9z" fill="currentColor" />
        </svg>
      ) : (
        <Icon className={`shrink-0 ${compact ? 'w-4 h-4' : 'w-5 h-5'} ${icon === 'calendar' && !floating ? 'text-mc-primary' : 'text-mc-muted'}`} aria-hidden="true" />
      )}
    </button>
  );
};

/** Decides how the rest of the form looks, so it stands out from the fields: the question, then a small switch */
export const McYesNo: React.FC<Omit<BaseProps, 'ai'> & { value: boolean | null; onChange: (v: boolean) => void }> = ({ label, required, error, errorKey, value, onChange }) => {
  const floating = useFloating();
  const id = useId();
  return (
    <div data-error-key={errorKey} className="min-w-0">
      <div className={`p-3 flex items-center gap-2.5 bg-mc-primary-tint border ${floating ? 'rounded-[4px]' : 'rounded-xl'} ${error ? 'border-mc-error' : 'border-[#B8B0F5]'}`}>
        <span className="w-8 h-8 rounded-full bg-white text-mc-primary flex items-center justify-center shrink-0" aria-hidden="true">
          <Layers className="w-[18px] h-[18px] stroke-[1.8]" />
        </span>
        <p id={`${id}-label`} className="flex-1 min-w-0 text-sm leading-5 font-semibold text-mc-ink">
          {label}
          {required && (
            // Never alone on a line
            <span className="text-mc-error" aria-label="required">
              {' *'}
            </span>
          )}
        </p>
        <div
          role="radiogroup"
          aria-labelledby={`${id}-label`}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`shrink-0 p-[3px] flex bg-white border ${floating ? 'rounded-[4px]' : 'rounded-[10px]'} border-[#B8B0F5]`}
        >
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              role="radio"
              aria-checked={value === v}
              onClick={() => value !== v && onChange(v)}
              className={`relative w-11 h-8 text-[12px] font-semibold transition-colors cursor-pointer before:absolute before:inset-x-0 before:-inset-y-2 ${floating ? 'rounded-[2px]' : 'rounded-[7px]'} ${
                value === v ? 'bg-mc-primary text-white' : 'text-mc-text'
              }`}
            >
              {v ? 'Yes' : 'No'}
            </button>
          ))}
        </div>
      </div>
      <McErrorText id={`${id}-error`} message={error} />
    </div>
  );
};

/* ------------------------------------- Sheets ------------------------------------ */

export const McSheetHandle = () => (
  <div data-sheet-handle className="pt-2.5 pb-1 -mb-1 flex justify-center shrink-0 touch-none cursor-grab active:cursor-grabbing">
    <span className="w-14 h-1 rounded-full bg-mc-line-strong" />
  </div>
);

export const McSheetHeader: React.FC<{ title: string; onClose: () => void; action?: React.ReactNode }> = ({ title, onClose, action }) => (
  <div className="pl-4 pr-1.5 pt-1 pb-1 flex items-center gap-2 shrink-0">
    <h2 className="flex-1 text-lg leading-7 font-semibold text-mc-ink">{title}</h2>
    {action}
    <button type="button" onClick={onClose} className="w-12 h-12 flex items-center justify-center text-mc-text cursor-pointer" aria-label="Close">
      <X className="w-5 h-5" />
    </button>
  </div>
);

interface OptionSheetProps {
  isOpen: boolean;
  title: string;
  options: string[];
  /** Headings in the list; same options */
  groups?: { title: string; options: string[] }[];
  /** Can't be chosen, with the reason shown */
  disabled?: { options: string[]; note: string };
  onClose: () => void;
}

const useSearch = (isOpen: boolean, options: string[]) => {
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (isOpen) setQuery('');
  }, [isOpen]);
  // As tall as its options need; while searching it keeps that height, so it doesn't jump
  const listRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    if (!isOpen) return;
    const box = listRef.current;
    setHeight(box?.clientHeight ?? 0);
    // Opens on what's already chosen, so it can be seen
    const chosen = box?.querySelector<HTMLElement>('[aria-checked=true]');
    if (box && chosen) box.scrollTop = chosen.offsetTop - box.offsetTop - (box.clientHeight - chosen.offsetHeight) / 2;
  }, [isOpen]);
  const q = query.trim().toLowerCase();
  return { query, setQuery, listRef, listStyle: { minHeight: q ? height : undefined }, list: options.filter((o) => o.toLowerCase().includes(q)) };
};

const SearchBox: React.FC<{ value: string; onChange: (v: string) => void; label: string }> = ({ value, onChange, label }) => {
  const box = useBox();
  return (
    <div className="px-4 pb-2 shrink-0">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-mc-muted pointer-events-none" aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search"
          aria-label={label}
          className={`${box()} h-12 pl-11 pr-3.5 placeholder:text-[#98A2B3] select-text [&::-webkit-search-cancel-button]:hidden`}
        />
      </div>
    </div>
  );
};

const ROW = 'w-full min-h-[52px] py-3 flex items-center gap-3 text-left text-base leading-[22px] text-mc-ink-2 cursor-pointer disabled:cursor-not-allowed disabled:text-[#98A2B3]';

/** Searchable for long lists, plain for short ones */
export const McSingleSheet: React.FC<OptionSheetProps & { value: string | null; onSelect: (v: string) => void }> = ({
  isOpen,
  title,
  options,
  disabled,
  value,
  onSelect,
  onClose,
}) => {
  const { query, setQuery, listRef, listStyle, list } = useSearch(isOpen, options);
  const long = options.length > 5;
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} maxHeight="max-h-[82%]" className="font-mc text-mc-ink">
      <McSheetHandle />
      <McSheetHeader title={title} onClose={onClose} />
      {long && <SearchBox value={query} onChange={setQuery} label={`Search ${title}`} />}
      <div ref={listRef} style={listStyle} role="radiogroup" aria-label={title} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-8 divide-y divide-mc-line">
        {list.map((o) => {
          const off = disabled?.options.includes(o) ?? false;
          const on = o === value;
          return (
            <button key={o} type="button" role="radio" aria-checked={on} disabled={off} onClick={() => onSelect(o)} className={ROW}>
              <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${on ? 'border-mc-primary' : 'border-mc-line-strong'}`}>
                {on && <span className="w-2.5 h-2.5 rounded-full bg-mc-primary" />}
              </span>
              <span className={`flex-1 ${on ? 'font-semibold' : ''}`}>{o}</span>
              {off && <span className="text-xs text-mc-muted">{disabled!.note}</span>}
            </button>
          );
        })}
        {list.length === 0 && <p className="py-10 text-center text-sm text-mc-muted">No results found</p>}
      </div>
    </BottomSheet>
  );
};

/** Choices apply on Done; searching keeps them */
export const McMultiSheet: React.FC<OptionSheetProps & { selected: string[]; onDone: (v: string[]) => void; doneLabel?: string }> = ({ isOpen, title, options, groups, selected, onDone, onClose, doneLabel = 'Done' }) => {
  const { query, setQuery, listRef, listStyle, list } = useSearch(isOpen, options);
  const [picked, setPicked] = useState(selected);
  useEffect(() => {
    if (isOpen) setPicked(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} maxHeight="max-h-[82%]" className="font-mc text-mc-ink">
      <McSheetHandle />
      <McSheetHeader
        title={title}
        onClose={onClose}
        action={
          picked.length > 0 && (
            <button type="button" onClick={() => setPicked([])} className="h-12 px-2 text-sm font-semibold text-mc-primary cursor-pointer">
              Clear
            </button>
          )
        }
      />
      <SearchBox value={query} onChange={setQuery} label={`Search ${title}`} />
      <div ref={listRef} style={listStyle} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 divide-y divide-mc-line">
        {list.map((o, i) => {
          const on = picked.includes(o);
          const group = groups?.find((g) => g.options.includes(o));
          const heading = group && group.options.find((x) => list.includes(x)) === o && list.indexOf(o) === i ? group.title : null;
          return (
            <React.Fragment key={o}>
            {heading && <h3 className={`pb-1 text-[12px] leading-5 font-semibold text-mc-muted ${i ? 'pt-5' : 'pt-2'}`}>{heading}</h3>}
            <button
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => setPicked((p) => (on ? p.filter((x) => x !== o) : [...p, o]))}
              className={ROW}
            >
              <span
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${on ? 'border-mc-primary bg-mc-primary text-white' : 'border-mc-line-strong bg-white'}`}
              >
                {on && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
              <span className={`flex-1 ${on ? 'font-semibold' : ''}`}>{o}</span>
            </button>
            </React.Fragment>
          );
        })}
        {list.length === 0 && <p className="py-10 text-center text-sm text-mc-muted">No results found</p>}
      </div>
      <div className="shrink-0 px-4 pt-3 pb-6 border-t border-mc-line flex items-center gap-4">
        <p className="text-sm font-medium text-mc-text whitespace-nowrap" aria-live="polite">
          {picked.length} selected
        </p>
        <McButton size="md" onClick={() => onDone(options.filter((o) => picked.includes(o)))}>
          {doneLabel}
        </McButton>
      </div>
    </BottomSheet>
  );
};

/** The ISO date `n` days from `iso` (for a range that must end after it starts) */
export const shiftIso = (iso: string, n: number) => {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Month / Day / Year wheels (shared wheel, MyCPE look), up to today (`future`: up to ten years ahead).
 * `min` / `max` bound a range (an End Date not before its Start Date): dates outside show faded and can't be chosen
 */
export const McDateSheet: React.FC<{ isOpen: boolean; value: string; title?: string; future?: boolean; min?: string; max?: string; applyLabel?: string; reference?: { label: string; value: string; side: 'before' | 'after' }; onClose: () => void; onApply: (iso: string) => void }> = ({
  isOpen,
  value,
  title = 'Date of Completion',
  future,
  min = '',
  max,
  applyLabel = 'Set Date',
  reference,
  onClose,
  onApply,
}) => {
  const latest = () => {
    const top = future ? `${new Date().getFullYear() + 10}-12-31` : todayIso();
    return max && max < top ? max : top;
  };
  const clamp = (iso: string) => (iso > latest() ? latest() : min && iso < min ? min : iso);
  const seed = () => {
    const [y, m, d] = clamp(value || todayIso()).split('-').map(Number);
    return { y, m, d };
  };
  const [sel, setSel] = useState(seed);
  useEffect(() => {
    if (isOpen) setSel(seed());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();
  const update = (p: Partial<typeof sel>) =>
    setSel((s) => {
      const n = { ...s, ...p };
      const next = { ...n, d: Math.min(n.d, daysIn(n.y, n.m)) };
      const want = `${next.y}-${pad(next.m)}-${pad(next.d)}`;
      const ok = clamp(want);
      if (ok === want) return next;
      const [y, m, d] = ok.split('-').map(Number);
      return { y, m, d };
    });
  const thisYear = new Date().getFullYear();
  // Outside min..max: faded, not choosable
  const out = (from: string, to: string) => from > latest() || (!!min && to < min);
  const years = Array.from({ length: thisYear + (future ? 11 : 1) - 1990 }, (_, i) => {
    const y = 1990 + i;
    return { value: y, label: String(y), disabled: out(`${y}-01-01`, `${y}-12-31`) };
  });
  const months = MONTHS.map((label, i) => ({ value: i + 1, label, disabled: out(`${sel.y}-${pad(i + 1)}-01`, `${sel.y}-${pad(i + 1)}-${pad(daysIn(sel.y, i + 1))}`) }));
  const days = Array.from({ length: daysIn(sel.y, sel.m) }, (_, i) => {
    const iso = `${sel.y}-${pad(sel.m)}-${pad(i + 1)}`;
    return { value: i + 1, label: String(i + 1), disabled: out(iso, iso) };
  });
  const iso = `${sel.y}-${pad(sel.m)}-${pad(sel.d)}`;

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} maxHeight="max-h-[82%]" className="font-mc text-mc-ink">
      <McSheetHandle />
      <McSheetHeader title={title} onClose={onClose} />
      {reference?.value ? (
        // A range: both ends side by side, the one being picked highlighted and following the wheel
        <div className="mx-4 flex items-center gap-2">
          {(reference.side === 'before'
            ? [{ label: reference.label, value: reference.value, on: false }, { label: title, value: iso, on: true }]
            : [{ label: title, value: iso, on: true }, { label: reference.label, value: reference.value, on: false }]
          ).map((x, i) => (
            <React.Fragment key={x.label}>
              {i === 1 && <ArrowRight className="w-4 h-4 shrink-0 text-[#98A2B3]" aria-hidden="true" />}
              <span className={`flex-1 min-w-0 px-3 py-2 rounded-xl border ${x.on ? 'bg-mc-primary-tint border-[#C4BBFB]' : 'bg-white border-mc-line'}`} aria-live={x.on ? 'polite' : undefined}>
                <span className={`block text-[10.5px] leading-4 truncate ${x.on ? 'text-mc-primary font-medium' : 'text-mc-muted'}`}>{x.label}</span>
                <span className={`block text-sm leading-5 font-semibold truncate tabular-nums ${x.on ? 'text-mc-ink' : 'text-mc-text'}`}>{formatDate(x.value)}</span>
              </span>
            </React.Fragment>
          ))}
        </div>
      ) : (
        <p className="px-4 text-sm text-mc-muted" aria-live="polite">
          {formatDate(iso)}
        </p>
      )}
      <div className="relative mx-4 mt-2 h-[200px]">
        <div className="absolute inset-x-0 top-20 h-10 rounded-xl bg-mc-primary-tint border border-mc-primary-soft pointer-events-none" />
        <div className="relative h-full grid grid-cols-3">
          <WheelColumn ariaLabel="Month" items={months} value={sel.m} onChange={(m) => update({ m })} />
          <WheelColumn ariaLabel="Day" items={days} value={sel.d} onChange={(d) => update({ d })} />
          <WheelColumn ariaLabel="Year" items={years} value={sel.y} onChange={(y) => update({ y })} />
        </div>
      </div>
      <div className="shrink-0 px-4 pt-4 pb-6">
        <McButton size="md" onClick={() => onApply(iso)}>
          {applyLabel}
        </McButton>
      </div>
    </BottomSheet>
  );
};

export interface McConfirm {
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Nothing is lost by confirming: not red */
  safe?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
  /** Closed without choosing */
  onDismiss?: () => void;
}

/** Confirmation used wherever a qualification with credits is about to go */
export const removeQualifications = (dropped: Allocation[], onConfirm: () => void): McConfirm => ({
  title: dropped.length === 1 ? `Remove ${dropped[0].qualification}?` : `Remove ${dropped.length} qualifications?`,
  text: `The field of study and credits entered for ${dropped.length === 1 ? 'it' : 'them'} will be removed.`,
  confirmLabel: 'Remove',
  onConfirm,
});

/** Asked before anything the learner entered is removed */
export const McConfirmSheet: React.FC<{ confirm: McConfirm | null; onClose: () => void }> = ({ confirm, onClose }) => (
  <BottomSheet
    isOpen={confirm !== null}
    onClose={() => {
      onClose();
      confirm?.onDismiss?.();
    }}
    maxHeight="max-h-[70%]"
    className="font-mc text-mc-ink"
  >
    <McSheetHandle />
    {confirm && (
      <>
        <div className="px-4 pt-4 pb-5">
          <h2 className="text-lg leading-7 font-semibold text-mc-ink">{confirm.title}</h2>
          <p className="mt-1 text-sm leading-5 text-mc-text">{confirm.text}</p>
        </div>
        <div className="px-4 pb-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              confirm.onCancel?.();
            }}
            className={`h-12 rounded-xl border bg-white text-[14px] font-semibold active:bg-mc-page cursor-pointer ${confirm.safe && confirm.onCancel ? 'border-[#FDA29B] text-mc-error' : 'border-mc-line-strong text-mc-text'}`}
          >
            {confirm.cancelLabel ?? 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              confirm.onConfirm();
            }}
            className={`h-12 rounded-xl text-[14px] font-semibold text-white active:opacity-90 cursor-pointer ${confirm.safe ? 'bg-mc-primary' : 'bg-mc-error'}`}
          >
            {confirm.confirmLabel}
          </button>
        </div>
      </>
    )}
  </BottomSheet>
);

/**
 * Leaving a screen with changes that aren't saved: asks Save or Discard first (Keep Editing / Discard where there's
 * nothing to save yet, like a half-typed password). Use the returned `leave` for Back / Close, and render `sheet`.
 */
export const useUnsavedGuard = (
  dirty: boolean,
  onLeave: () => void,
  /** Saves; true when it went through (then the screen closes). Left out: only Discard is offered */
  onSave?: () => boolean | Promise<boolean>,
) => {
  const [asking, setAsking] = useState(false);
  const leave = () => (dirty ? setAsking(true) : onLeave());
  const confirm: McConfirm | null = !asking
    ? null
    : onSave
      ? {
          title: 'Save your changes?',
          text: "You've made changes that aren't saved yet. Save them before you go, or discard them.",
          confirmLabel: 'Save',
          cancelLabel: 'Discard',
          safe: true,
          onConfirm: async () => {
            if (await onSave()) onLeave();
          },
          onCancel: onLeave,
        }
      : {
          title: 'Discard changes?',
          text: "What you've entered here won't be saved.",
          confirmLabel: 'Discard',
          cancelLabel: 'Keep Editing',
          onConfirm: onLeave,
        };
  const sheet = <McConfirmSheet confirm={confirm} onClose={() => setAsking(false)} />;
  return [leave, sheet] as const;
};

/* ---------------------------------- Date range ---------------------------------- */

export type McDateRange = { from: string; to: string };

/** A range, short: "Jun 7 – Dec 4, 2026" (the year once when both share it), "From …", "Until …" */
export const dateRangeLabel = ({ from, to }: McDateRange) => {
  if (from && from === to) return formatDate(from);
  if (from && to) {
    const a = formatDate(from);
    const b = formatDate(to);
    return from.slice(0, 4) === to.slice(0, 4) ? `${a.replace(/, \d{4}$/, '')} – ${b}` : `${a} – ${b}`;
  }
  return from ? `From ${formatDate(from)}` : to ? `Until ${formatDate(to)}` : '';
};

/**
 * Start Date and End Date side by side, each opening the calendar. Neither can cross the other, and once a Start Date
 * is set with no End Date yet, End Date opens straight after. Used by every filter that narrows by dates.
 */
export const McDateRangeFields: React.FC<{ value: McDateRange; onChange: (v: McDateRange) => void; error?: string | null; future?: boolean }> = ({ value, onChange, error, future }) => {
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const stop = (e: React.PointerEvent) => e.stopPropagation();
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        {(['from', 'to'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setPicking(k)}
            className={`min-h-12 px-3 rounded-xl border bg-white flex items-center gap-2 text-left cursor-pointer active:bg-mc-page ${error ? 'border-mc-error' : 'border-mc-line-strong'}`}
          >
            <span className="flex-1 min-w-0">
              <span className="block text-[10.5px] leading-4 text-mc-muted">{k === 'from' ? 'Start Date' : 'End Date'}</span>
              <span className={`block text-sm leading-5 ${value[k] ? 'text-mc-ink-2 font-medium' : 'text-[#98A2B3]'}`}>{value[k] ? formatDate(value[k]) : 'Select date'}</span>
            </span>
            <CalendarDays className="w-4 h-4 shrink-0 text-mc-muted" aria-hidden="true" />
          </button>
        ))}
      </div>
      <McErrorText message={error ?? undefined} />
      {/* Inside another sheet: its drag stays its own (portal events bubble up the React tree) */}
      <div className="contents" onPointerDown={stop} onPointerMove={stop} onPointerUp={stop} onPointerCancel={stop}>
        <McDateSheet
          isOpen={picking !== null}
          value={picking ? value[picking] : ''}
          title={picking === 'to' ? 'End Date' : 'Start Date'}
          future={future}
          min={picking === 'to' ? value.from : undefined}
          max={picking === 'from' && value.to ? value.to : undefined}
          applyLabel={picking === 'to' ? 'Set End Date' : 'Set Start Date'}
          reference={picking === 'to' ? { label: 'Start Date', value: value.from, side: 'before' } : { label: 'End Date', value: value.to, side: 'after' }}
          onClose={() => setPicking(null)}
          onApply={(iso) => {
            const next = picking === 'from' && !value.to;
            if (picking) onChange({ ...value, [picking]: iso });
            setPicking(null);
            if (next) window.setTimeout(() => setPicking('to'), 320);
          }}
        />
      </div>
    </>
  );
};
