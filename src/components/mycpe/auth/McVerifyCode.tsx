import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { McButton, McGrid } from '../common/McUi';
import { useQuickFill } from '../../../hooks/useQuickFill';

const LENGTH = 6;
const RESEND_SECONDS = 5 * 60;

/** th****n@yopmail.com: first two letters and the last one before the @ */
const maskEmail = (email: string) => {
  const [name, domain] = email.split('@');
  if (!domain) return email;
  if (name.length <= 3) return `${name[0] ?? ''}****@${domain}`;
  return `${name.slice(0, 2)}****${name.slice(-1)}@${domain}`;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Security Verification: the 6-digit code sent for a One-Time Code sign in */
export const McVerifyCode: React.FC<{ email: string; onVerified: () => void; onBack: () => void }> = ({ email, onVerified, onBack }) => {
  const [digits, setDigits] = useState<string[]>(() => Array(LENGTH).fill(''));
  const [left, setLeft] = useState(RESEND_SECONDS);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const complete = digits.every((d) => d !== '');

  useEffect(() => {
    if (left <= 0) return;
    const t = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);

  useEffect(() => {
    boxes.current[0]?.focus();
  }, []);

  useQuickFill(() => setDigits(Array.from({ length: LENGTH }, () => String(Math.floor(Math.random() * 10)))));

  /** Typed or pasted digits fill from this box onwards */
  const fill = (from: number, text: string) => {
    const typed = text.replace(/\D/g, '');
    if (!typed) return;
    const next = [...digits];
    let i = from;
    for (const ch of typed) {
      if (i >= LENGTH) break;
      next[i++] = ch;
    }
    setDigits(next);
    boxes.current[Math.min(i, LENGTH - 1)]?.focus();
  };

  const onKey = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Backspace') return;
    e.preventDefault();
    const next = [...digits];
    if (next[i]) next[i] = '';
    else if (i > 0) {
      next[i - 1] = '';
      boxes.current[i - 1]?.focus();
    }
    setDigits(next);
  };

  const resend = () => {
    setDigits(Array(LENGTH).fill(''));
    setLeft(RESEND_SECONDS);
    boxes.current[0]?.focus();
  };

  return (
    <div className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar bg-mc-page">
      <McGrid height={240} mask="linear-gradient(to bottom, transparent 10px, #000 63px, #000 170px, transparent 238px)" />
      <div
        className="absolute inset-x-0 h-56 pointer-events-none"
        style={{ top: 'var(--safe-top)', background: 'radial-gradient(160px 80px at 50% 120px, rgba(113,125,255,0.14), transparent 100%)' }}
        aria-hidden="true"
      />
      <div className="relative px-4" style={{ paddingTop: 'calc(var(--safe-top) + 16px)', paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Sign In"
            className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-mc-ink shadow-[0_1px_2px_rgba(16,24,40,0.06)] active:bg-mc-primary-soft cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-semibold text-mc-ink">Security Verification</h1>
        </div>

        <h2 className="mt-10 text-[28px] leading-9 font-bold text-mc-ink">Enter Code</h2>
        <p className="mt-2 text-sm leading-5 text-mc-muted">
          We've sent a 6-digit code to <span className="font-semibold text-mc-ink">{maskEmail(email)}</span>
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (complete) onVerified();
          }}
          noValidate
        >
          <div className="mt-6 grid grid-cols-6 gap-2.5">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  boxes.current[i] = el;
                }}
                value={d}
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                maxLength={LENGTH}
                aria-label={`Digit ${i + 1}`}
                onChange={(e) => fill(i, e.target.value.slice(d ? 1 : 0) || e.target.value)}
                onKeyDown={(e) => onKey(i, e)}
                onPaste={(e) => {
                  e.preventDefault();
                  fill(i, e.clipboardData.getData('text'));
                }}
                onFocus={(e) => e.target.select()}
                className="w-full aspect-square rounded-xl bg-white border border-mc-line text-center text-2xl font-bold text-mc-ink focus:outline-hidden focus:border-mc-primary select-text"
              />
            ))}
          </div>

          <McButton type="submit" disabled={!complete} className="mt-8">
            Verify &amp; Sign In
          </McButton>
        </form>

        <p className="mt-6 text-center text-sm text-mc-muted">
          {left > 0 ? (
            <>Resend code in {clock(left)}</>
          ) : (
            <>
              Didn't get the code?{' '}
              <button type="button" onClick={resend} className="font-semibold text-mc-primary cursor-pointer">
                Resend code
              </button>
            </>
          )}
        </p>
        <p className="mt-5 text-center text-sm text-mc-muted">
          Change email address?{' '}
          <button type="button" onClick={onBack} className="ml-1 font-semibold text-mc-primary cursor-pointer">
            Back to Sign In
          </button>
        </p>
      </div>
    </div>
  );
};
