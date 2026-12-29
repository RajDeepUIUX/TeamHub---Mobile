import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleX,
  Eye,
  EyeOff,
  Fingerprint,
  Lock,
  Mail,
  Megaphone,
  Pause,
  Send,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McPageHeader } from '../common/McPage';
import { McSheetHandle, useUnsavedGuard } from '../certificates/McFormControls';
import { McToast, McToastData } from './CertificateSheets';
import { readSession, writeSession } from '../../../utils/studioSession';
import { BIOMETRIC_KEY } from '../auth/McBiometricSetup';
import { Channel, defaultPrefs, DETAILS, GROUPS, NotifGroup, NotifPrefs } from './notificationData';

/* -------------------------------- Shared bits -------------------------------- */

const Switch: React.FC<{ on: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label: string; size?: 'md' | 'lg' }> = ({ on, onChange, disabled, label, size = 'md' }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange?.(!on)}
    className={`relative shrink-0 rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed ${size === 'lg' ? 'w-[52px] h-8' : 'w-11 h-6'} ${
      on ? (disabled ? 'bg-[#C4BEF7]' : 'bg-mc-primary') : 'bg-[#D0D5DD]'
    }`}
  >
    <span
      className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-white shadow-sm flex items-center justify-center transition-[left] duration-200 ${size === 'lg' ? 'w-6 h-6' : 'w-[18px] h-[18px]'} ${
        on ? (size === 'lg' ? 'left-[24px]' : 'left-[23px]') : 'left-[3px]'
      }`}
    >
      {size === 'lg' && on && <Check className="w-3.5 h-3.5 text-mc-primary stroke-[3]" aria-hidden="true" />}
    </span>
  </button>
);

const useToast = () => {
  const [toast, setToast] = useState<McToastData | null>(null);
  const seq = useRef(0);
  return { el: <McToast toast={toast} onDone={() => setToast(null)} />, say: (text: string, tone: McToastData['tone'] = 'success') => setToast({ id: ++seq.current, text, tone }) };
};

/* ------------------------------ Account Settings ------------------------------ */

export const McAccountSettings: React.FC<{
  personalized: boolean;
  onPersonalized: (v: boolean) => void;
  onBack: () => void;
  onChangePassword: () => void;
  onNotifications: () => void;
  onDeleteAccount: () => void;
  /** A confirmation from a screen opened from here (e.g. password updated) */
  message?: { id: number; text: string } | null;
}> = ({ personalized, onPersonalized, onBack, onChangePassword, onNotifications, onDeleteAccount, message }) => {
  // Set at sign in (Enable Biometric login / Skip for now); on until then
  const [biometric, setBiometric] = useState(() => readSession<boolean>(BIOMETRIC_KEY) ?? true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [typed, setTyped] = useState('');
  const toast = useToast();
  useEffect(() => {
    if (message) toast.say(message.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message?.id]);
  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader title="Account Settings" onBack={onBack} />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-8 space-y-3">
        <section className="rounded-2xl bg-white border border-[#E4E7EC] overflow-hidden divide-y divide-mc-line">
          {[
            { label: 'Change Password', icon: Lock, run: onChangePassword },
            { label: 'Notification Preferences', icon: Bell, run: onNotifications },
          ].map(({ label, icon: Icon, run }) => (
            <button key={label} type="button" onClick={run} className="w-full h-14 px-4 flex items-center gap-3 text-left cursor-pointer active:bg-mc-page">
              <span className="w-9 h-9 rounded-xl bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
                <Icon className="w-[18px] h-[18px]" />
              </span>
              <span className="flex-1 text-[14px] font-medium text-mc-ink-2">{label}</span>
              <ChevronRight className="w-5 h-5 text-mc-muted" aria-hidden="true" />
            </button>
          ))}
          <div className="px-4 py-3.5 flex items-center gap-3">
            <span className="w-9 h-9 shrink-0 rounded-xl bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
              <Fingerprint className="w-[18px] h-[18px]" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-medium text-mc-ink-2">Biometric Login</span>
              <span className="block text-[12px] leading-[18px] text-mc-muted">Use Face ID / fingerprint to log in without your password.</span>
            </span>
            <Switch
              size="lg"
              on={biometric}
              label="Biometric Login"
              onChange={(v) => {
                setBiometric(v);
                writeSession(BIOMETRIC_KEY, v);
                toast.say(v ? 'Biometric login turned on.' : 'Biometric login turned off.');
              }}
            />
          </div>
        </section>

        <section className="p-4 rounded-2xl bg-mc-primary-tint border border-mc-primary-soft flex items-start gap-3">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-white text-mc-primary flex items-center justify-center" aria-hidden="true">
            <Sparkles className="w-[18px] h-[18px]" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[14px] font-semibold text-mc-ink">Personalized Feed</span>
            <span className="block text-[12px] leading-[18px] text-mc-text">Show learning recommendations based on your qualifications or Topic of interest.</span>
          </span>
          <Switch
            size="lg"
            on={personalized}
            label="Personalized Feed"
            onChange={(v) => {
              onPersonalized(v);
              toast.say(v ? 'Personalized feed is on.' : 'Personalized feed is off.');
            }}
          />
        </section>

        <button type="button" onClick={() => setConfirmDelete(true)} className="w-full h-14 px-4 rounded-2xl flex items-center gap-3 text-left text-[14px] font-semibold text-[#D92D20] cursor-pointer active:bg-[#FEF3F2]">
          <Trash2 className="w-5 h-5" aria-hidden="true" />
          Delete Account
        </button>
      </div>

      <BottomSheet isOpen={confirmDelete} onClose={() => setConfirmDelete(false)} className="font-mc text-mc-ink">
        <McSheetHandle />
        <div className="px-4 pt-3 pb-6">
          <span className="w-12 h-12 rounded-full bg-[#FEF3F2] text-[#D92D20] flex items-center justify-center" aria-hidden="true">
            <TriangleAlert className="w-6 h-6" />
          </span>
          <h2 className="mt-3 text-lg leading-7 font-semibold text-mc-ink">Delete your account?</h2>
          <p className="mt-1 text-sm leading-[22px] text-mc-text">Your courses, certificates, credits and compliance history will be permanently deleted. This can't be undone.</p>
          <label className="mt-4 block text-[12px] font-medium text-mc-ink-2">
            Type <span className="font-bold">DELETE</span> to confirm
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="mt-1.5 w-full h-12 px-3.5 rounded-xl border border-mc-line-strong text-base text-mc-ink outline-hidden focus:border-[#D92D20] select-text"
              autoCapitalize="characters"
            />
          </label>
          <div className="mt-5 flex gap-3">
            <button type="button" onClick={() => setConfirmDelete(false)} className="flex-1 h-12 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page">
              Cancel
            </button>
            <button
              type="button"
              disabled={typed.trim().toUpperCase() !== 'DELETE'}
              onClick={() => {
                setConfirmDelete(false);
                onDeleteAccount();
              }}
              className="flex-1 h-12 rounded-xl bg-[#D92D20] text-white text-base font-semibold cursor-pointer active:bg-[#B42318] disabled:bg-[#FDA29B] disabled:cursor-not-allowed"
            >
              Delete Account
            </button>
          </div>
        </div>
      </BottomSheet>
      {toast.el}
    </div>
  );
};

/* ------------------------------- Change Password ------------------------------- */

const RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: '8-20 characters', test: (p) => p.length >= 8 && p.length <= 20 },
  { label: 'Lower case', test: (p) => /[a-z]/.test(p) },
  { label: 'Upper case', test: (p) => /[A-Z]/.test(p) },
  { label: 'Number', test: (p) => /\d/.test(p) },
  { label: 'Special character', test: (p) => /[^A-Za-z0-9]/.test(p) },
];
const strengthOf = (passed: number) => (passed === 5 ? { label: 'Strong', tone: 'bg-[#079455]' } : passed >= 3 ? { label: 'Medium', tone: 'bg-[#DC6803]' } : { label: 'Weak', tone: 'bg-[#E54A2E]' });

const PasswordField: React.FC<{
  label: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  error?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  children?: React.ReactNode;
}> = ({ label, value, placeholder, onChange, error, onFocus, onBlur, children }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <label className="mb-1 block text-[12px] leading-5 font-medium text-mc-ink-2">
        {label}
        <span className="text-mc-error"> *</span>
      </label>
      <div className={`h-12 pl-3.5 pr-1 rounded-xl border bg-white flex items-center focus-within:border-mc-primary ${error ? 'border-mc-error' : 'border-mc-line-strong'}`}>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          aria-label={label}
          aria-invalid={Boolean(error)}
          className="flex-1 min-w-0 bg-transparent text-base text-mc-ink placeholder:text-[#98A2B3] outline-hidden select-text"
        />
        <button type="button" onClick={() => setShow((s) => !s)} className="w-10 h-10 flex items-center justify-center text-mc-muted cursor-pointer" aria-label={show ? `Hide ${label}` : `Show ${label}`}>
          {show ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
        </button>
      </div>
      {children}
      {error && (
        <p className="mt-1.5 text-xs font-medium text-mc-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export const McChangePassword: React.FC<{ onBack: () => void; onDone: () => void }> = ({ onBack, onDone }) => {
  const [old, setOld] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [focused, setFocused] = useState(false);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const passed = RULES.filter((r) => r.test(next)).length;
  const strength = strengthOf(passed);
  const ready = old && passed === 5 && confirm === next;
  const errors = tried
    ? {
        old: old ? undefined : 'Enter your current password.',
        next: passed === 5 ? (next === old ? 'Use a password different from your current one.' : undefined) : 'Your new password doesn’t meet all the requirements.',
        confirm: confirm === next ? undefined : 'Passwords don’t match.',
      }
    : { confirm: confirm && confirm.length >= next.length && confirm !== next ? 'Passwords don’t match.' : undefined };

  const submit = async () => {
    setTried(true);
    if (!ready || next === old) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 900));
    setSaving(false);
    // Demo: "wrongpass" as the current password shows the failure
    if (old === 'wrongpass') return toast.say('Your current password is incorrect.', 'error');
    onDone();
  };
  // A half-typed password can't be saved: only Keep Editing or Discard
  const [leave, unsavedSheet] = useUnsavedGuard(Boolean(old || next || confirm), onBack);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader title="Update Password" onBack={leave} />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-6">
        <div className="p-4 rounded-2xl bg-white border border-[#E4E7EC] space-y-4">
          <PasswordField label="Old Password" value={old} placeholder="Enter your current password" onChange={setOld} error={errors.old} />
          <PasswordField label="New Password" value={next} placeholder="Create a password" onChange={setNext} error={errors.next} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
            {/* Once you've moved on: one quiet line instead of the panel */}
            {!focused && next && passed < 5 && !tried && (
              <p className="mt-1.5 text-xs font-medium text-[#B54708]">{passed} of 5 requirements met. Tap the field to see what's missing.</p>
            )}
            {!focused && next && passed === 5 && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#067647]">
                <CircleCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Strong password
              </p>
            )}
            {/* Floats over the fields below while typing, so nothing moves */}
            {focused && (
              <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 rounded-xl border border-mc-line overflow-hidden shadow-[0_12px_28px_-8px_rgba(16,24,40,0.28)] animate-in fade-in slide-in-from-top-1 duration-150" aria-live="polite">
                <div className={`px-3.5 py-2.5 text-white text-sm font-semibold flex items-center gap-2 transition-colors ${strength.tone}`}>
                  Password Strength: {strength.label}
                  <span className="ml-auto flex gap-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <span key={i} className={`w-4 h-1 rounded-full ${i < passed ? 'bg-white' : 'bg-white/35'}`} />
                    ))}
                  </span>
                </div>
                <ul className="px-3.5 py-2.5 space-y-2 bg-white">
                  {RULES.map((r) => {
                    const ok = r.test(next);
                    return (
                      <li key={r.label} className={`flex items-center gap-2 text-sm ${ok ? 'text-mc-ink-2' : 'text-mc-text'}`}>
                        {ok ? <CircleCheck className="w-[18px] h-[18px] fill-[#17B26A] text-white" aria-hidden="true" /> : <CircleX className="w-[18px] h-[18px] fill-[#F04438] text-white" aria-hidden="true" />}
                        {r.label}
                        <span className="sr-only">{ok ? 'met' : 'not met'}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </PasswordField>
          <PasswordField label="Confirm Password" value={confirm} placeholder="Re-enter the new password" onChange={setConfirm} error={errors.confirm}>
            {confirm && confirm === next && passed === 5 && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#067647]">
                <CircleCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Passwords match
              </p>
            )}
          </PasswordField>
        </div>
      </div>
      <div data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
        <button
          type="button"
          onClick={submit}
          disabled={!ready || saving}
          className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed disabled:bg-[#D0D5DD] disabled:text-[#667085] disabled:cursor-not-allowed"
        >
          {saving ? 'Updating…' : 'Update Password'}
        </button>
      </div>
      {toast.el}
      {unsavedSheet}
    </div>
  );
};

/* ---------------------------- Notification Preferences ---------------------------- */

const GROUP_ICON = { bell: Bell, tag: Tag, megaphone: Megaphone, send: Send };
const CHANNEL_LABEL: Record<Channel, string> = { email: 'Email', app: 'App' };

export const McNotificationPrefs: React.FC<{ saved: NotifPrefs; onBack: () => void; onSave: (p: NotifPrefs) => void }> = ({ saved, onBack, onSave }) => {
  const [p, setP] = useState<NotifPrefs>(saved);
  const [open, setOpen] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [draftTiming, setDraftTiming] = useState<string[]>([]);
  const [draftChannels, setDraftChannels] = useState<Channel[]>([]);
  const toast = useToast();
  const dirty = JSON.stringify(p) !== JSON.stringify(saved);

  const isOn = (row: string, c: Channel) => (p.on[row] ?? []).includes(c);
  const setRow = (row: string, c: Channel, v: boolean) =>
    setP((x) => ({ ...x, on: { ...x.on, [row]: v ? [...new Set([...(x.on[row] ?? []), c])] : (x.on[row] ?? []).filter((y) => y !== c) } }));
  const groupChannels = (g: NotifGroup) => (['email', 'app'] as Channel[]).filter((c) => g.rows.some((r) => r.channels.includes(c)));
  const groupOn = (g: NotifGroup, c: Channel) => g.rows.filter((r) => r.channels.includes(c)).some((r) => isOn(r.id, c));
  const setGroup = (g: NotifGroup, c: Channel, v: boolean) => g.rows.filter((r) => r.channels.includes(c)).forEach((r) => setRow(r.id, c, v));
  const enabled = (g: NotifGroup) => g.rows.filter((r) => (p.on[r.id] ?? []).length > 0).length;

  const openDetail = (id: string) => {
    setDetail(id);
    setDraftTiming(p.timing[id] ?? []);
    setDraftChannels(p.on[id] ?? []);
  };
  const detailRow = useMemo(() => GROUPS.flatMap((g) => g.rows).find((r) => r.id === detail), [detail]);
  const [leave, unsavedSheet] = useUnsavedGuard(dirty, onBack, () => {
    onSave(p);
    return true;
  });

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader title="Notification Preferences" onBack={leave} />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-6 space-y-3">
        {/* Pause */}
        <section className={`p-4 rounded-2xl border transition-colors ${p.paused.email || p.paused.app ? 'bg-[#FFFCF5] border-[#FEDF89]' : 'bg-white border-[#E4E7EC]'}`}>
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 shrink-0 rounded-full bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
              <Pause className="w-5 h-5" />
            </span>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold text-mc-ink">Pause all optional notifications</h2>
              <p className="mt-0.5 text-[12px] leading-[18px] text-mc-muted">Stops every email or app notification below until you turn this off. Your selections are kept.</p>
              <div className="mt-3 flex items-center gap-5">
                {(['email', 'app'] as Channel[]).map((c) => (
                  <span key={c} className="flex items-center gap-2 text-sm font-medium text-mc-ink-2">
                    {CHANNEL_LABEL[c]}
                    <Switch on={p.paused[c]} label={`Pause ${CHANNEL_LABEL[c]}`} onChange={(v) => setP((x) => ({ ...x, paused: { ...x.paused, [c]: v } }))} />
                  </span>
                ))}
              </div>
            </div>
          </div>
          {(['email', 'app'] as Channel[])
            .filter((c) => p.paused[c])
            .map((c) => (
              <p key={c} className="mt-3 px-3 py-2.5 rounded-xl bg-[#FFFAEB] border border-[#FEDF89] text-[12px] leading-[18px] text-[#93370D] animate-in fade-in duration-150" role="status">
                {c === 'email' ? 'Optional emails are paused. You will not receive any of the emails below until you resume.' : 'App notifications are paused. You will not receive any of the app notifications below until you resume.'}
              </p>
            ))}
        </section>

        {/* Groups */}
        {GROUPS.map((g) => {
          const Icon = GROUP_ICON[g.icon];
          const chans = groupChannels(g);
          const expanded = open === g.id;
          const dim = !g.locked && chans.every((c) => p.paused[c]);
          return (
            <section key={g.id} className={`rounded-2xl bg-white border border-[#E4E7EC] overflow-hidden transition-opacity ${dim ? 'opacity-60' : ''}`}>
              <div className="p-4 flex items-start gap-3">
                <span className="w-11 h-11 shrink-0 rounded-full bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
                  <Icon className="w-5 h-5" />
                </span>
                <button type="button" onClick={() => setOpen(expanded ? null : g.id)} aria-expanded={expanded} className="flex-1 min-w-0 text-left cursor-pointer">
                  <span className="text-base leading-6 font-semibold text-mc-ink">{g.title}</span>{' '}
                  <span className="text-[12px] text-mc-muted whitespace-nowrap">{g.locked ? '(Can’t be turned off)' : `(${enabled(g)}/${g.rows.length} Enabled)`}</span>
                </button>
                <button type="button" onClick={() => setOpen(expanded ? null : g.id)} className="-mr-1.5 w-9 h-9 shrink-0 flex items-center justify-center text-mc-muted cursor-pointer" aria-label={expanded ? `Collapse ${g.title}` : `Expand ${g.title}`}>
                  <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {!expanded && (
                <div className="px-4 pb-4 pl-[72px] -mt-2 flex items-center gap-5">
                  {chans.map((c) => (
                    <span key={c} className="flex items-center gap-2 text-sm font-medium text-mc-ink-2">
                      {CHANNEL_LABEL[c]}
                      <Switch on={g.locked ? true : groupOn(g, c)} disabled={g.locked || p.paused[c]} label={`${g.title}: ${CHANNEL_LABEL[c]}`} onChange={(v) => setGroup(g, c, v)} />
                    </span>
                  ))}
                </div>
              )}

              {expanded && (
                <div className="border-t border-mc-line animate-in fade-in duration-150">
                  <div className="px-4 py-2 flex justify-end gap-0 text-xs font-semibold text-mc-muted bg-[#FCFCFD]">
                    {chans.map((c) => (
                      <span key={c} className="w-14 text-center">
                        {CHANNEL_LABEL[c]}
                      </span>
                    ))}
                    {!g.locked && <span className="w-7" />}
                  </div>
                  <ul className="divide-y divide-mc-line">
                    {g.rows.map((r) => (
                      <li key={r.id} className="px-4 py-3 flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-mc-ink-2">{r.title}</p>
                          {r.desc && <p className="mt-0.5 text-xs leading-[17px] text-mc-muted">{r.desc}</p>}
                        </div>
                        {g.locked ? (
                          <span className="w-28 text-center text-xs font-medium text-mc-muted">Always on</span>
                        ) : (
                          <>
                            {chans.map((c) => (
                              <span key={c} className="w-14 flex justify-center">
                                {r.channels.includes(c) ? (
                                  <Switch on={isOn(r.id, c)} disabled={p.paused[c]} label={`${r.title}: ${CHANNEL_LABEL[c]}`} onChange={(v) => setRow(r.id, c, v)} />
                                ) : (
                                  <span className="text-xs text-[#98A2B3]">–</span>
                                )}
                              </span>
                            ))}
                            <span className="w-7 flex justify-end">
                              {r.detail && (
                                <button type="button" onClick={() => openDetail(r.id)} className="w-7 h-9 flex items-center justify-end text-mc-muted cursor-pointer" aria-label={`${r.title} timing`}>
                                  <ChevronRight className="w-5 h-5" />
                                </button>
                              )}
                            </span>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <div data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line flex gap-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
        <button type="button" onClick={() => setP(saved)} disabled={!dirty} className="flex-1 h-12 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page disabled:bg-mc-page disabled:text-[#98A2B3] disabled:border-transparent disabled:cursor-not-allowed">
          Discard
        </button>
        <button
          type="button"
          disabled={!dirty}
          onClick={() => {
            onSave(p);
            toast.say('Notification preferences saved.');
          }}
          className="flex-1 h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed disabled:bg-mc-page disabled:text-[#98A2B3] disabled:cursor-not-allowed"
        >
          Save Changes
        </button>
      </div>

      {/* Timing sheet */}
      <BottomSheet isOpen={detail !== null} onClose={() => setDetail(null)} className="font-mc text-mc-ink">
        <McSheetHandle />
        {detail && detailRow && (
          <div className="px-4 pt-2 pb-6">
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <h2 className="text-lg leading-7 font-semibold text-mc-ink">{detailRow.title}</h2>
                <p className="mt-0.5 text-sm leading-5 text-mc-muted">{detailRow.desc}</p>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="w-10 h-10 shrink-0 rounded-full bg-mc-page flex items-center justify-center text-mc-text cursor-pointer" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <span className="text-sm font-medium text-mc-text mr-1">Sent by</span>
              {detailRow.channels.map((c) => {
                const on = draftChannels.includes(c);
                const Icon = c === 'email' ? Mail : Smartphone;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setDraftChannels((x) => (on ? x.filter((y) => y !== c) : [...x, c]))}
                    className={`h-9 px-3 rounded-full border flex items-center gap-1.5 text-sm font-semibold cursor-pointer ${on ? 'bg-mc-primary-tint border-[#C4BBFB] text-mc-primary' : 'bg-white border-mc-line-strong text-mc-muted'}`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {CHANNEL_LABEL[c]}
                    {on && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 rounded-2xl border border-mc-line overflow-hidden">
              <p className="px-4 py-2.5 bg-[#F9FAFB] text-sm font-semibold text-mc-ink-2">{DETAILS[detail].heading}</p>
              {DETAILS[detail].options.map((o) => {
                const on = draftTiming.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setDraftTiming((x) => (on ? x.filter((y) => y !== o.id) : [...x, o.id]))}
                    className="w-full h-12 px-4 border-t border-mc-line flex items-center gap-3 text-left cursor-pointer active:bg-mc-page"
                  >
                    <span className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ${on ? 'bg-mc-primary border-mc-primary' : 'border-mc-line-strong'}`} aria-hidden="true">
                      {on && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </span>
                    <span className="text-sm font-medium text-mc-ink-2">{o.label}</span>
                    {o.note && <span className="text-xs text-mc-muted">{o.note}</span>}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs leading-[17px] text-mc-muted">{DETAILS[detail].footnote}</p>
            <button
              type="button"
              onClick={() => {
                setP((x) => ({ ...x, timing: { ...x.timing, [detail]: draftTiming }, on: { ...x.on, [detail]: draftChannels } }));
                setDetail(null);
              }}
              className="mt-4 w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
            >
              Save
            </button>
          </div>
        )}
      </BottomSheet>
      {toast.el}
      {unsavedSheet}
    </div>
  );
};

export { defaultPrefs };
