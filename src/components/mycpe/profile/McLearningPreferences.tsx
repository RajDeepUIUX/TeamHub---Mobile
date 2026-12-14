import React, { useEffect, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McPageHeader } from '../common/McPage';
import { McSheetHandle, McSheetHeader, useUnsavedGuard } from '../certificates/McFormControls';
import { McToast, McToastData } from './CertificateSheets';

/** Topics a learner can follow (the live app's list first) */
export const LEARNING_TOPICS = [
  'Excel',
  'Quickbooks',
  'Taxes',
  'Tax Planning',
  'SALT',
  'CFO Topics',
  'Payroll',
  'Accounting & Auditing',
  'A & A (Govt)',
  'Business Management',
  'Accounting',
  'Cyber Security',
  'Ethics',
  'Financial Planning',
  'Human Resource',
  'Data Analytics',
  'Business Law',
  'Technology',
];

/** The full list, searchable; choices apply on Done. Also used by profile setup's Topics of interest */
export const TopicSheet: React.FC<{ isOpen: boolean; selected: string[]; onClose: () => void; onDone: (topics: string[]) => void; options?: string[]; title?: string }> = ({
  isOpen,
  selected,
  onClose,
  onDone,
  options = LEARNING_TOPICS,
  title = 'Learning Preferences',
}) => {
  const [draft, setDraft] = useState<string[]>(selected);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    setDraft(selected);
    setQuery('');
    // Opened from the search box, so typing can start straight away
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);
  const q = query.trim().toLowerCase();
  const list = options.filter((t) => t.toLowerCase().includes(q));
  const toggle = (t: string) => setDraft((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} maxHeight="max-h-[88%]" className="font-mc text-mc-ink">
      <McSheetHandle />
      <McSheetHeader title={title} onClose={onClose} />
      <div className="px-4 pb-2 shrink-0">
        <label className="h-11 px-3 rounded-xl border border-mc-line-strong flex items-center gap-2 focus-within:border-mc-primary">
          <Search className="w-[18px] h-[18px] text-mc-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Learning Preference"
            aria-label="Search Learning Preference"
            className="flex-1 min-w-0 bg-transparent text-sm text-mc-ink placeholder:text-[#98A2B3] outline-hidden select-text"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="w-6 h-6 rounded-full flex items-center justify-center text-mc-muted cursor-pointer" aria-label="Clear search">
              <X className="w-4 h-4" />
            </button>
          )}
        </label>
      </div>
      <ul className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 divide-y divide-mc-line">
        {list.map((t) => {
          const on = draft.includes(t);
          return (
            <li key={t}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(t)} className="w-full min-h-[52px] py-3 flex items-center gap-3 text-left cursor-pointer">
                <span className={`w-5 h-5 shrink-0 rounded-md border-2 flex items-center justify-center transition-colors ${on ? 'bg-mc-primary border-mc-primary' : 'border-mc-line-strong'}`} aria-hidden="true">
                  {on && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                </span>
                <span className={`text-[14px] ${on ? 'font-semibold text-mc-ink' : 'text-mc-ink-2'}`}>{t}</span>
              </button>
            </li>
          );
        })}
        {!list.length && <li className="py-10 text-center text-sm text-mc-muted">No topics found</li>}
      </ul>
      <div className="shrink-0 px-4 pt-3 pb-6 border-t border-mc-line bg-white">
        <button type="button" onClick={() => onDone(draft)} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
          Done{draft.length ? ` (${draft.length})` : ''}
        </button>
      </div>
    </BottomSheet>
  );
};

/** Learning Preferences: the topics that shape recommendations on Home. The page shows what's chosen; the full list opens from search. */
export const McLearningPreferences: React.FC<{ saved: string[]; onBack: () => void; onSave: (topics: string[]) => void }> = ({ saved, onBack, onSave }) => {
  const [picked, setPicked] = useState<string[]>(saved);
  const [browsing, setBrowsing] = useState(false);
  const [toast, setToast] = useState<McToastData | null>(null);
  const dirty = picked.length !== saved.length || picked.some((t) => !saved.includes(t));
  const remove = (t: string) => setPicked((p) => p.filter((x) => x !== t));
  // No topics can't be saved: then only Keep Editing or Discard
  const [leave, unsavedSheet] = useUnsavedGuard(
    dirty,
    onBack,
    picked.length
      ? () => {
          onSave(picked);
          return true;
        }
      : undefined,
  );

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-white">
      <McPageHeader title="Learning Preferences" onBack={leave} />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-3 pb-6">
        <p className="text-[12px] leading-[19px] text-mc-muted">Select your preferred topic areas to personalize your learning for compliance goals.</p>
        <button
          type="button"
          onClick={() => setBrowsing(true)}
          className="mt-3 w-full h-11 px-3 rounded-xl border border-mc-line-strong flex items-center gap-2 text-left cursor-pointer active:bg-mc-page"
          aria-label="Search Learning Preference"
        >
          <Search className="w-[18px] h-[18px] text-mc-muted" aria-hidden="true" />
          <span className="flex-1 min-w-0 text-sm text-[#98A2B3]">Search Learning Preference</span>
        </button>

        {/* What's picked, removable */}
        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs font-semibold text-mc-muted">
            Selected Topics <span className="text-mc-primary">({picked.length})</span>
          </p>
          {picked.length > 0 && (
            <button type="button" onClick={() => setPicked([])} className="h-7 px-1 text-xs font-semibold text-mc-primary cursor-pointer">
              All Clear
            </button>
          )}
        </div>
        {picked.length ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {picked.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => remove(t)}
                className="h-8 pl-3 pr-2 rounded-full bg-mc-primary-tint border border-[#C4BBFB] flex items-center gap-1 text-[12px] font-medium text-mc-indigo cursor-pointer animate-in fade-in zoom-in-95 duration-150"
                aria-label={`Remove ${t}`}
              >
                {t}
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-3 px-4 py-6 rounded-2xl bg-mc-primary-tint border border-[#E4DFFD] text-center">
            <p className="text-sm font-semibold text-mc-ink">No topics selected</p>
            <p className="mt-1 text-[12px] leading-[18px] text-mc-muted">Search above to pick the topics you want to learn about.</p>
          </div>
        )}
      </div>

      <div data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
        <button
          type="button"
          disabled={!dirty || !picked.length}
          onClick={() => {
            onSave(picked);
            setToast({ id: Date.now(), text: 'Learning preferences saved.', tone: 'success' });
          }}
          className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed disabled:bg-[#C4BEF7] disabled:cursor-not-allowed"
        >
          Save Changes
        </button>
      </div>
      <TopicSheet
        isOpen={browsing}
        selected={picked}
        onClose={() => setBrowsing(false)}
        onDone={(topics) => {
          setPicked(topics);
          setBrowsing(false);
        }}
      />
      <McToast toast={toast} onDone={() => setToast(null)} />
      {unsavedSheet}
    </div>
  );
};
