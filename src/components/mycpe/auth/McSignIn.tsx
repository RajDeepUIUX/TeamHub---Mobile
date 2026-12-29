import React, { useState } from 'react';
import { Lock, Mail } from 'lucide-react';
import { McAuthPage, McButton, McField, useFieldSpacing } from '../common/McUi';
import { useQuickFill } from '../../../hooks/useQuickFill';
import { demoEmail, demoPassword } from '../data/mycpeDemo';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Method = 'password' | 'code';
const METHODS: { id: Method; label: string }[] = [
  { id: 'password', label: 'Password' },
  { id: 'code', label: 'One-Time Code' },
];

export const McSignIn: React.FC<{
  onSignIn: () => void;
  /** One-Time Code: the code is sent to this email */
  onSendCode: (email: string) => void;
  onForgot: () => void;
  onSignUp: () => void;
  initialEmail?: string;
  initialMethod?: Method;
}> = ({ onSignIn, onSendCode, onForgot, onSignUp, initialEmail, initialMethod = 'password' }) => {
  const [method, setMethod] = useState<Method>(initialMethod);
  // Filled as in the design
  const [email, setEmail] = useState(initialEmail ?? 'Johndoe@my-cpe.com');
  const [password, setPassword] = useState('');
  const spacing = useFieldSpacing();
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const byCode = method === 'code';

  // Only blank fields are filled
  useQuickFill(() => {
    if (!email.trim()) setEmail(demoEmail());
    if (!byCode && !password) setPassword(demoPassword());
    setErrors({});
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) found.email = 'Enter a valid email.';
    if (!byCode && !password) found.password = 'Enter your password.';
    setErrors(found);
    if (Object.keys(found).length) return;
    if (byCode) onSendCode(email.trim());
    else onSignIn();
  };

  return (
    <McAuthPage title="Welcome back!" subtitle="Continuing Education at Your Fingertips!">
      <div role="tablist" aria-label="Sign in with" className="grid grid-cols-2 gap-1 mb-6">
        {METHODS.map((m) => {
          const on = m.id === method;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => {
                setMethod(m.id);
                setErrors({});
              }}
              className={`h-12 rounded-xl text-base font-semibold transition-colors cursor-pointer ${
                on ? 'bg-white text-mc-primary shadow-[0_2px_8px_rgba(16,24,40,0.08)]' : 'text-mc-text active:bg-white/60'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={submit} noValidate>
        <div className={spacing.stack}>
          <McField
            icon={<Mail className="w-5 h-5" />}
            label="Email*"
            type="email"
            autoComplete="email"
            value={email}
            error={errors.email}
            onChange={(v) => {
              setEmail(v);
              setErrors((p) => ({ ...p, email: undefined }));
            }}
          />
          {!byCode && (
            <McField
              icon={<Lock className="w-5 h-5" />}
              label="Password*"
              type="password"
              autoComplete="current-password"
              value={password}
              error={errors.password}
              onChange={(v) => {
                setPassword(v);
                setErrors((p) => ({ ...p, password: undefined }));
              }}
            />
          )}
        </div>
        {!byCode && (
          <div className="mt-2 flex justify-end">
            <button type="button" onClick={onForgot} className="text-sm leading-5 text-mc-primary underline underline-offset-[3px] cursor-pointer">
              Forgot Password?
            </button>
          </div>
        )}
        <McButton type="submit" className={byCode ? 'mt-6' : 'mt-8'}>
          {byCode ? 'Send Verification Code' : 'Sign In'}
        </McButton>
      </form>
      <p className="mt-6 text-center text-base font-medium text-mc-text">
        New to MYCPE ONE?{' '}
        <button type="button" onClick={onSignUp} className="font-semibold text-mc-primary cursor-pointer">
          Sign up
        </button>
      </p>
    </McAuthPage>
  );
};
