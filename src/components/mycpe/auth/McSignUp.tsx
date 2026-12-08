import React, { useState } from 'react';
import { GraduationCap, Lock, Mail, User, X } from 'lucide-react';
import { McAuthPage, McButton, McCheckBox, McField, McSelectField, useFieldSpacing } from '../common/McUi';
import { McQualificationSheet } from './McQualificationSheet';
import { McTermsSheet } from './McTermsSheet';
import { EMAIL_RE } from './McSignIn';
import { McAccount } from '../data/mycpeHomeData';
import { qualificationShort } from '../data/mycpeAuthData';
import { useQuickFill } from '../../../hooks/useQuickFill';
import { demoEmail, demoFirstName, demoLastName, demoPassword, demoQualifications } from '../data/mycpeDemo';

type Key = 'firstName' | 'lastName' | 'email' | 'password' | 'qualification';

export const McSignUp: React.FC<{ onCreated: (account: McAccount, qualifications: string[]) => void; onSignIn: () => void }> = ({ onCreated, onSignIn }) => {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [qualifications, setQualifications] = useState<string[]>([]);
  const [accepted, setAccepted] = useState(false);
  const spacing = useFieldSpacing();
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [sheet, setSheet] = useState<'qualification' | 'terms' | null>(null);

  const clear = (k: Key) => setErrors((p) => ({ ...p, [k]: undefined }));
  const set = (k: keyof typeof form) => (v: string) => {
    setForm((p) => ({ ...p, [k]: v }));
    clear(k);
  };

  // Only blank fields are filled; the email matches the name
  useQuickFill(() => {
    const firstName = form.firstName.trim() || demoFirstName();
    const lastName = form.lastName.trim() || demoLastName();
    setForm({ firstName, lastName, email: form.email.trim() || demoEmail(firstName, lastName), password: form.password || demoPassword() });
    if (!qualifications.length) setQualifications(demoQualifications());
    setAccepted(true);
    setErrors({});
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accepted) return;
    const found: typeof errors = {};
    if (!form.firstName.trim()) found.firstName = 'Enter your first name.';
    if (!form.lastName.trim()) found.lastName = 'Enter your last name.';
    if (!EMAIL_RE.test(form.email.trim())) found.email = 'Enter a valid email.';
    if (!form.password) found.password = 'Enter a password.';
    if (!qualifications.length) found.qualification = 'Select your qualification.';
    setErrors(found);
    if (!Object.keys(found).length) onCreated({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim() }, qualifications);
  };

  const link = (text: string) => (
    <button type="button" onClick={() => setSheet('terms')} className="text-mc-link cursor-pointer">
      {text}
    </button>
  );

  return (
    <>
      <McAuthPage title="Create your free account" subtitle="Add basic Details">
        <form onSubmit={submit} noValidate>
          <div className={spacing.stack}>
            <div className={spacing.pair}>
              <McField icon={<User className="w-5 h-5" />} label="First Name*" autoComplete="given-name" value={form.firstName} error={errors.firstName} onChange={set('firstName')} />
              <McField icon={<User className="w-5 h-5" />} label="Last Name*" autoComplete="family-name" value={form.lastName} error={errors.lastName} onChange={set('lastName')} />
            </div>
            <McField icon={<Mail className="w-5 h-5" />} label="Email*" type="email" autoComplete="email" value={form.email} error={errors.email} onChange={set('email')} />
            <McField icon={<Lock className="w-5 h-5" />} label="Password*" type="password" autoComplete="new-password" value={form.password} error={errors.password} onChange={set('password')} />
            <div>
              <McSelectField
                icon={<GraduationCap className="w-5 h-5" />}
                label="Qualification*"
                value={qualifications.length > 1 ? `${qualifications.length} qualifications selected` : qualifications.map(qualificationShort).join('')}
                error={errors.qualification}
                onOpen={() => setSheet('qualification')}
              />
              {/* What's picked, by its short name, each removable */}
              {qualifications.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {qualifications.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQualifications((p) => p.filter((x) => x !== q))}
                      aria-label={`Remove ${q}`}
                      className="h-8 pl-3 pr-2 rounded-full bg-mc-primary-tint border border-[#C4BBFB] flex items-center gap-1 text-[12px] font-medium text-mc-indigo cursor-pointer animate-in fade-in zoom-in-95 duration-150"
                    >
                      {qualificationShort(q)}
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 flex items-start gap-2 text-sm leading-5 text-mc-text">
            <button
              type="button"
              role="checkbox"
              aria-checked={accepted}
              aria-label="I accept the MYCPE ONE Terms of Services and Privacy Policy"
              onClick={() => (accepted ? setAccepted(false) : setSheet('terms'))}
              className="-m-2 p-2 pt-2.5 cursor-pointer"
            >
              <McCheckBox checked={accepted} />
            </button>
            <p>
              <span onClick={() => (accepted ? setAccepted(false) : setSheet('terms'))} className="cursor-pointer">
                I accept the MYCPE ONE
              </span>{' '}
              {link('Terms of Services')} and {link('Privacy Policy.')}
            </p>
          </div>

          <McButton type="submit" disabled={!accepted} className="mt-4">
            Get Started
          </McButton>
        </form>
        <p className="mt-6 text-center text-base font-medium text-mc-text">
          Already have an account?{' '}
          <button type="button" onClick={onSignIn} className="font-semibold text-mc-primary cursor-pointer">
            Sign In
          </button>
        </p>
        <p className="mt-10 text-center text-xs leading-[18px] text-mc-text">
          Get your free CPE Wallet to save certificates, track credits, and manage your learning.
        </p>
      </McAuthPage>

      <McQualificationSheet
        isOpen={sheet === 'qualification'}
        selected={qualifications}
        onClose={() => setSheet(null)}
        onSelect={(next) => {
          setQualifications(next);
          clear('qualification');
          setSheet(null);
        }}
      />
      <McTermsSheet
        isOpen={sheet === 'terms'}
        onClose={() => setSheet(null)}
        onAccept={() => {
          setAccepted(true);
          setSheet(null);
        }}
      />
    </>
  );
};
