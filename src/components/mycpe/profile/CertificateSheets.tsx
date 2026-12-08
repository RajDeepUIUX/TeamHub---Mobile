import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookmarkCheck, BookmarkMinus, CircleAlert, CircleCheck, Download, Loader2, LucideIcon, RotateCw, X } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McErrorText, McSheetHandle, McSheetHeader } from '../certificates/McFormControls';

/* --------------------------------- Action menu --------------------------------- */

export interface SheetAction {
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  onSelect: () => void;
}

/** Edit / Delete for a certificate or one of its sessions; the heading says which */
export const ActionSheet: React.FC<{ open: boolean; eyebrow: string; title: string; actions: SheetAction[]; onClose: () => void }> = ({ open, eyebrow, title, actions, onClose }) => (
  <BottomSheet isOpen={open} onClose={onClose} maxHeight="max-h-[70%]" className="font-mc text-mc-ink">
    <McSheetHandle />
    <div className="px-4 pt-3 pb-2 border-b border-mc-line">
      <p className="text-xs leading-4 font-medium text-mc-muted">{eyebrow}</p>
      <p className="mt-0.5 text-[14px] leading-5 font-semibold text-mc-ink-2 line-clamp-2 [overflow-wrap:anywhere]">{title}</p>
    </div>
    <ul className="px-2 pt-1" style={{ paddingBottom: 'calc(var(--safe-bottom) + 20px)' }}>
      {actions.map(({ label, icon: Icon, danger, onSelect }) => (
        <li key={label}>
          <button
            type="button"
            onClick={onSelect}
            className={`w-full h-13 px-2 rounded-xl flex items-center gap-3 text-[14px] font-medium cursor-pointer ${danger ? 'text-mc-error active:bg-[#FEF3F2]' : 'text-mc-ink-2 active:bg-mc-page'}`}
          >
            <span className={`w-9 h-9 rounded-full flex items-center justify-center ${danger ? 'bg-[#FEF3F2]' : 'bg-mc-primary-tint text-mc-primary'}`}>
              <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            {label}
          </button>
        </li>
      ))}
    </ul>
  </BottomSheet>
);

/* ------------------------------- Download selector ------------------------------- */

/** More than one certificate file: one per qualification */
export const DownloadSheet: React.FC<{ open: boolean; title: string; qualifications: string[]; busy: string | null; onPick: (q: string) => void; onClose: () => void }> = ({
  open,
  title,
  qualifications,
  busy,
  onPick,
  onClose,
}) => (
  <BottomSheet isOpen={open} onClose={onClose} maxHeight="max-h-[80%]" className="font-mc text-mc-ink">
    <McSheetHandle />
    <McSheetHeader title="Download Certificate" onClose={onClose} />
    <p className="px-4 -mt-1 pb-3 text-[12px] leading-[18px] text-mc-text line-clamp-2">{title}</p>
    <ul className="min-h-0 overflow-y-auto no-scrollbar px-4 space-y-2" style={{ paddingBottom: 'calc(var(--safe-bottom) + 20px)' }}>
      {qualifications.map((q) => (
        <li key={q}>
          <button
            type="button"
            onClick={() => onPick(q)}
            disabled={busy !== null}
            aria-busy={busy === q}
            className="w-full min-h-13 px-3.5 py-2 rounded-xl border border-mc-line-strong bg-white flex items-center gap-3 text-left cursor-pointer active:bg-mc-primary-tint disabled:cursor-default"
          >
            <span className="flex-1 min-w-0 text-[14px] leading-5 font-medium text-mc-ink-2 [overflow-wrap:anywhere]">{q}</span>
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-mc-primary">
              {busy === q ? <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Download className="w-4 h-4" aria-hidden="true" />}
              {busy === q ? 'Downloading' : 'Download'}
            </span>
          </button>
        </li>
      ))}
    </ul>
  </BottomSheet>
);

/* --------------------------------- IRS details --------------------------------- */

export interface IrsDetails {
  firstName: string;
  lastName: string;
  ptin: string;
}

const inputClass = (error?: string) =>
  `w-full min-h-12 px-3.5 rounded-xl border bg-white text-base text-mc-ink outline-hidden focus-visible:border-mc-primary focus-visible:ring-3 focus-visible:ring-mc-primary-soft placeholder:text-[#98A2B3] select-text ${
    error ? 'border-mc-error' : 'border-mc-line-strong'
  }`;

const Field: React.FC<{ label: string; error?: string; children: (ids: { id: string; errorId?: string }) => React.ReactNode; hint?: string }> = ({ label, error, hint, children }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block mb-1 text-[12px] leading-5 font-medium text-mc-ink-2">
        {label}
        <span className="text-mc-error" aria-label="required">
          {' *'}
        </span>
      </label>
      {children({ id, errorId: error ? `${id}-error` : undefined })}
      {hint && !error && <p className="mt-1.5 text-xs leading-4 text-mc-muted">{hint}</p>}
      <McErrorText id={`${id}-error`} message={error} />
    </div>
  );
};

/** IRS rejected the reporting: correct the name or PTIN and it's sent again */
export const IrsFixSheet: React.FC<{
  open: boolean;
  initial: IrsDetails;
  onClose: () => void;
  /** Resolves with an error message, or null once the resubmission was accepted for processing */
  onSubmit: (d: IrsDetails) => Promise<string | null>;
}> = ({ open, initial, onClose, onSubmit }) => {
  const [d, setD] = useState<IrsDetails>({ ...initial, ptin: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof IrsDetails, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setD({ ...initial, ptin: '' });
      setErrors({});
      setFailure(null);
    }
  }

  const set = (k: keyof IrsDetails, v: string) => {
    setD((x) => ({ ...x, [k]: v }));
    // Shown on Submit; cleared as it's fixed
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
    setFailure(null);
  };

  const submit = async () => {
    if (lock.current) return;
    const found: typeof errors = {};
    if (!d.firstName.trim()) found.firstName = 'Enter your first name.';
    if (!d.lastName.trim()) found.lastName = 'Enter your last name.';
    if (!/^\d{8}$/.test(d.ptin)) found.ptin = 'Enter the 8 digits of your PTIN.';
    else if (d.ptin === initial.ptin && d.firstName.trim() === initial.firstName && d.lastName.trim() === initial.lastName)
      found.ptin = 'These are the details the IRS rejected. Update your name or PTIN.';
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    lock.current = true;
    setBusy(true);
    const error = await onSubmit({ firstName: d.firstName.trim(), lastName: d.lastName.trim(), ptin: d.ptin });
    lock.current = false;
    setBusy(false);
    if (error) setFailure(error);
  };

  return (
    <BottomSheet isOpen={open} onClose={() => !busy && onClose()} maxHeight="max-h-[92%]" className="font-mc text-mc-ink">
      <McSheetHandle />
      <div className="pl-4 pr-1.5 pt-1 flex items-center gap-2.5 shrink-0">
        <span className="w-9 h-9 rounded-full bg-[#FEE4E2] text-mc-error flex items-center justify-center shrink-0">
          <CircleAlert className="w-[18px] h-[18px]" aria-hidden="true" />
        </span>
        <h2 className="flex-1 text-lg leading-7 font-semibold text-mc-ink">Edit Details</h2>
        <button type="button" onClick={onClose} disabled={busy} className="w-12 h-12 flex items-center justify-center text-mc-text cursor-pointer" aria-label="Close">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto no-scrollbar px-4 pt-2 pb-4" inert={busy}>
        <p className="text-sm leading-5 text-mc-text">
          The IRS rejected this submission. It usually means the name or PTIN on file doesn’t match their records. Update the details below and we’ll resubmit automatically.
        </p>
        <div className="mt-4 space-y-3">
          <Field label="First Name" error={errors.firstName}>
            {({ id, errorId }) => (
              <input id={id} value={d.firstName} onChange={(e) => set('firstName', e.target.value)} autoComplete="given-name" aria-invalid={Boolean(errors.firstName)} aria-describedby={errorId} className={inputClass(errors.firstName)} />
            )}
          </Field>
          <Field label="Last Name" error={errors.lastName}>
            {({ id, errorId }) => (
              <input id={id} value={d.lastName} onChange={(e) => set('lastName', e.target.value)} autoComplete="family-name" aria-invalid={Boolean(errors.lastName)} aria-describedby={errorId} className={inputClass(errors.lastName)} />
            )}
          </Field>
          <Field label="PTIN ID" error={errors.ptin} hint={`Last used: ${initial.ptin}`}>
            {({ id, errorId }) => (
              <div className={`${inputClass(errors.ptin)} flex items-center gap-2 focus-within:border-mc-primary focus-within:ring-3 focus-within:ring-mc-primary-soft`}>
                <span className="text-base font-semibold text-mc-ink-2" aria-hidden="true">
                  P
                </span>
                <span className="w-px h-6 bg-mc-line-strong" aria-hidden="true" />
                <input
                  id={id}
                  value={d.ptin}
                  onChange={(e) => set('ptin', e.target.value.replace(/\D/g, '').slice(0, 8))}
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="00000000"
                  aria-label="PTIN ID, after the P"
                  aria-invalid={Boolean(errors.ptin)}
                  aria-describedby={errorId}
                  className="flex-1 min-w-0 bg-transparent outline-hidden tracking-[0.08em] tabular-nums placeholder:text-[#98A2B3] select-text"
                />
              </div>
            )}
          </Field>
        </div>
        {failure && (
          <p role="alert" className="mt-4 p-3 rounded-xl bg-[#FEF3F2] flex items-start gap-2 text-[12px] leading-[18px] font-medium text-mc-error">
            <CircleAlert className="w-4 h-4 mt-px shrink-0" aria-hidden="true" />
            {failure}
          </p>
        )}
      </div>
      <div data-toast-dock className="shrink-0 px-4 pt-3 grid grid-cols-2 gap-3 border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
        <button type="button" onClick={onClose} disabled={busy} className="h-12 rounded-xl border border-mc-line-strong text-[14px] font-semibold text-mc-text cursor-pointer active:bg-mc-page disabled:opacity-60">
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          aria-busy={busy}
          className="h-12 rounded-xl bg-mc-primary text-white text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer active:opacity-90 disabled:opacity-80 disabled:cursor-default"
        >
          {busy && <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
          {busy ? 'Submitting' : 'Submit'}
        </button>
      </div>
    </BottomSheet>
  );
};

/* ------------------------------------ Toast ------------------------------------ */

export interface McToastData {
  id: number;
  text: string;
  tone: 'progress' | 'success' | 'error';
  /** A more specific picture than the tone's (bookmarks) */
  icon?: 'bookmark' | 'bookmark-off';
  /** e.g. Undo, Retry, View */
  action?: { label: string; onClick: () => void };
}

const TOAST_ICON = {
  progress: { Icon: Loader2, tint: 'bg-mc-primary-tint text-mc-primary' },
  success: { Icon: CircleCheck, tint: 'bg-[#ECFDF3] text-[#079455]' },
  error: { Icon: CircleAlert, tint: 'bg-[#FEF3F2] text-[#D92D20]' },
  bookmark: { Icon: BookmarkCheck, tint: 'bg-mc-primary-tint text-mc-primary' },
  'bookmark-off': { Icon: BookmarkMinus, tint: 'bg-mc-page text-mc-text' },
};

/** The footer bar (or bottom navigation) visible on screen right now, if any: the toast sits just above it */
const dockTop = (layer: HTMLElement): number | null => {
  let best: number | null = null;
  document.querySelectorAll<HTMLElement>('[data-toast-dock]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.height || !r.width) return;
    // Only one that's actually on top (not one under a page opened over it)
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 24));
    if (!hit || !(el.contains(hit) || layer.contains(hit))) return;
    if (best === null || r.top < best) best = r.top;
  });
  return best;
};

/**
 * Short confirmation: a slim, light pill at the bottom, just above whatever footer or bottom navigation is showing.
 * It goes by itself after a moment, and straight away when you scroll or tap elsewhere, so it never sits on the content.
 */
export const McToast: React.FC<{ toast: McToastData | null; onDone: () => void; aboveNav?: boolean }> = ({ toast, onDone }) => {
  // Kept on screen while it slides away
  const [shown, setShown] = useState<McToastData | null>(toast);
  const [leaving, setLeaving] = useState(false);
  const [bottom, setBottom] = useState(14);
  const self = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    if (toast) {
      setShown(toast);
      setLeaving(false);
      // Above the footer that's showing; otherwise near the bottom edge
      const layer = document.getElementById('mobile-sheet-portal');
      if (layer) {
        const lr = layer.getBoundingClientRect();
        const top = dockTop(layer);
        setBottom(top !== null && top > lr.top + lr.height / 2 ? Math.round(lr.bottom - top + 10) : 14);
      }
      return;
    }
    if (!shown) return;
    setLeaving(true);
    const t = window.setTimeout(() => setShown(null), 160);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);
  useEffect(() => {
    if (!toast || toast.tone === 'progress') return;
    const t = window.setTimeout(() => doneRef.current(), toast.action ? 4000 : 2500);
    // Scrolling or tapping elsewhere means it's been seen
    const away = (e: Event) => {
      if (self.current && e.target instanceof Node && self.current.contains(e.target)) return;
      doneRef.current();
    };
    const arm = window.setTimeout(() => {
      document.addEventListener('pointerdown', away, true);
      document.addEventListener('scroll', away, true);
    }, 400);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(arm);
      document.removeEventListener('pointerdown', away, true);
      document.removeEventListener('scroll', away, true);
    };
  }, [toast?.id, toast?.tone, toast?.action]);
  if (!shown) return null;
  const { Icon, tint } = TOAST_ICON[shown.icon ?? shown.tone];
  const layer = document.getElementById('mobile-sheet-portal');
  const node = (
    <div className="absolute inset-x-4 z-[100] flex justify-center pointer-events-none" style={{ bottom: bottom }}>
      <div
        ref={self}
        key={shown.id}
        role={shown.tone === 'error' ? 'alert' : 'status'}
        onClick={() => shown.tone !== 'progress' && onDone()}
        className={`pointer-events-auto max-w-[400px] min-h-10 pl-1.5 pr-1.5 py-1 rounded-full bg-white border border-[#E4E7EC] shadow-[0_6px_16px_-6px_rgba(16,24,40,0.2)] flex items-center gap-2 font-mc ${
          leaving ? 'animate-out fade-out slide-out-to-bottom-1 duration-150 fill-mode-forwards' : 'animate-in fade-in slide-in-from-bottom-2 duration-200'
        }`}
      >
        <span className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center ${tint}`} aria-hidden="true">
          <Icon className={`w-4 h-4 ${shown.tone === 'progress' ? 'animate-spin motion-reduce:animate-none' : ''}`} />
        </span>
        <p className={`py-1 text-[12px] leading-[18px] font-medium text-mc-ink-2 ${shown.action ? '' : 'pr-2.5'}`}>{shown.text}</p>
        {shown.action && (
          <>
            <span className="w-px h-4 bg-mc-line" aria-hidden="true" />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                shown.action!.onClick();
                onDone();
              }}
              className="h-8 px-2.5 shrink-0 rounded-full text-[12px] font-semibold text-mc-primary flex items-center gap-1 cursor-pointer active:bg-mc-primary-tint"
            >
              {shown.action.label === 'Retry' && <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />}
              {shown.action.label}
            </button>
          </>
        )}
      </div>
    </div>
  );
  return layer ? createPortal(node, layer) : node;
};
