import React from 'react';
import { ArrowRight, CircleAlert, CircleCheck, Info, Sparkles } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { DetailChange, plural } from './certModel';
import { McSheetHandle } from './McFormControls';

export const REPLACE_STAGES = ['Uploading the file', 'Reading the course details with AI', 'Comparing with this certificate'];


/** Upload New, while it runs: what's happening, step by step. On a problem it says so and can be closed. */
export const ReplaceProgress: React.FC<{ fileName: string; stage: number; error: string | null; onClose: () => void; onRetry: () => void }> = ({ fileName, stage, error, onClose, onRetry }) => (
  <div className="absolute inset-0 z-50 flex items-center justify-center px-5 bg-slate-900/50 font-mc" role="dialog" aria-modal="true" aria-labelledby="replace-title">
    <div className="w-full max-w-[340px] px-5 pt-7 pb-5 rounded-3xl bg-white shadow-2xl text-center">
      {error ? (
        <span className="w-16 h-16 mx-auto rounded-full bg-[#FEF3F2] text-mc-error flex items-center justify-center">
          <CircleAlert className="w-8 h-8 stroke-[1.8]" aria-hidden="true" />
        </span>
      ) : (
        <span className="relative w-16 h-16 mx-auto flex items-center justify-center">
          <span className="absolute -inset-1.5 rounded-full border-2 border-transparent border-t-[#B9A9F7] border-l-[#B9A9F7] animate-spin motion-reduce:animate-none" aria-hidden="true" />
          <span className="w-16 h-16 rounded-full bg-linear-to-br from-[#8B6CF0] to-mc-primary text-white flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(105,65,198,0.55)]">
            <Sparkles className="w-6 h-6" aria-hidden="true" />
          </span>
        </span>
      )}
      <h2 id="replace-title" className="mt-4 text-lg leading-6 font-semibold text-mc-ink">
        {error ? "Couldn't use this file" : 'Reading your new certificate'}
      </h2>
      <p className="mt-1.5 text-sm leading-5 text-mc-text [overflow-wrap:anywhere]">
        {error ?? (
          <>
            AI is reading the course details from <span className="font-semibold text-mc-ink-2">{fileName}</span> to check them against this certificate.
          </>
        )}
      </p>
      {!error && (
        <>
          <ol className="mt-4 p-3 rounded-xl bg-[#F8F7FE] space-y-2.5 text-left" aria-live="polite">
            {REPLACE_STAGES.map((label, i) => (
              <li key={label} className={`flex items-center gap-2.5 text-[12px] leading-[18px] ${i === stage ? 'font-semibold text-mc-ink-2' : i < stage ? 'text-mc-text' : 'text-mc-muted'}`}>
                {i < stage ? (
                  <CircleCheck className="w-[18px] h-[18px] shrink-0 text-white fill-[#17B26A]" aria-hidden="true" />
                ) : i === stage ? (
                  <span className="w-[18px] h-[18px] shrink-0 rounded-full border-2 border-mc-primary-soft border-t-mc-primary animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <span className="w-[18px] h-[18px] shrink-0 rounded-full border-2 border-mc-line-strong" aria-hidden="true" />
                )}
                {label}
              </li>
            ))}
          </ol>
          <div className="mt-4 h-1.5 rounded-full bg-mc-line overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-mc-primary transition-[width] duration-700 ease-out" style={{ width: `${((stage + 0.6) / REPLACE_STAGES.length) * 100}%` }} />
          </div>
        </>
      )}
      {error && (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="h-12 rounded-xl border border-mc-line-strong text-[14px] font-semibold text-mc-text cursor-pointer active:bg-mc-page">
            Close
          </button>
          <button type="button" onClick={onRetry} className="h-12 rounded-xl bg-mc-primary text-[14px] font-semibold text-white cursor-pointer active:opacity-90">
            Try Another File
          </button>
        </div>
      )}
    </div>
  </div>
);

/** The new file reads differently: keep what's saved, or take the new details. The new file is attached either way, unless cancelled. */
export const CompareSheet: React.FC<{
  open: boolean;
  fileName: string;
  changes: DetailChange[];
  onUseNew: () => void;
  onKeep: () => void;
  onCancel: () => void;
}> = ({ open, fileName, changes, onUseNew, onKeep, onCancel }) => (
  <BottomSheet isOpen={open} onClose={onCancel} maxHeight="max-h-[90%]" className="font-mc text-mc-ink">
    <McSheetHandle />
    <div className="min-h-0 overflow-y-auto no-scrollbar px-4 pt-3">
      <span className="w-12 h-12 rounded-full bg-[#FEF0C7] ring-[6px] ring-[#FFFAEB] text-[#DC6803] flex items-center justify-center">
        <CircleAlert className="w-6 h-6 stroke-[1.9]" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg leading-7 font-semibold text-mc-ink">This certificate looks different</h2>
      <p className="mt-1 text-sm leading-5 text-mc-text [overflow-wrap:anywhere]">
        AI read <span className="font-semibold text-mc-ink-2">{fileName}</span> and found{' '}
        <span className="font-semibold text-mc-ink-2">{plural(changes.length, 'detail')}</span> that {changes.length === 1 ? "doesn't" : "don't"} match what's saved. Keep the current details, or update them from the new certificate.
      </p>
      <ul className="mt-4 space-y-3">
        {changes.map((c) => (
          <li key={c.key} className="p-3 rounded-xl bg-[#F9FAFB] border border-mc-line">
            <p className="text-[10.5px] leading-4 font-semibold tracking-[0.06em] uppercase text-mc-muted">{c.label}</p>
            <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-stretch gap-1.5">
              <div className="p-2.5 rounded-lg bg-white border border-mc-line min-w-0">
                <p className="text-[10.5px] leading-4 text-mc-muted">Current</p>
                <p className="mt-0.5 text-[12px] leading-[18px] text-mc-ink-2 [overflow-wrap:anywhere]">{c.current || '—'}</p>
              </div>
              <ArrowRight className="w-4 h-4 self-center text-mc-muted" aria-label="changes to" />
              <div className="p-2.5 rounded-lg bg-mc-primary-tint border border-[#DAD5F9] min-w-0">
                <p className="flex items-center gap-1 text-[10.5px] leading-4 text-mc-primary">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  New certificate
                </p>
                <p className="mt-0.5 text-[12px] leading-[18px] font-medium text-mc-indigo [overflow-wrap:anywhere]">{c.next}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-start gap-1.5 text-xs leading-4 text-mc-muted">
        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        The new file is attached either way. Anything AI couldn't read stays as it is.
      </p>
    </div>
    <div className="shrink-0 px-4 pt-4 space-y-2" style={{ paddingBottom: 'calc(var(--safe-bottom) + 20px)' }}>
      <button type="button" onClick={onUseNew} className="w-full h-12 rounded-xl bg-mc-primary text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:opacity-90">
        <Sparkles className="w-4 h-4" aria-hidden="true" />
        Use New Details
      </button>
      <button type="button" onClick={onKeep} className="w-full h-12 rounded-xl border border-mc-primary text-mc-primary text-[14px] font-semibold cursor-pointer active:bg-mc-primary-tint">
        Keep Current Details
      </button>
      <button type="button" onClick={onCancel} className="w-full h-11 text-[14px] font-semibold text-mc-text cursor-pointer">
        Cancel
      </button>
    </div>
  </BottomSheet>
);
