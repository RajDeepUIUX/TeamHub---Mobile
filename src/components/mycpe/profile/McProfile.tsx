import React, { useLayoutEffect, useRef, useState } from 'react';
import { McSubscribeCard } from '../common/McSubscribeCard';
import { ChevronRight, CircleHelp, Download, FileText, GraduationCap, Info, Settings, UserRound, X } from 'lucide-react';
import { AppTourIcon, AskAiIcon, CertificateIcon, ComplianceIcon, DollarIcon, InvoiceIcon, LogoutIcon, NoLicenseIcon, PreferenceIcon } from '../common/McIcons';
import { McRow } from '../common/McPage';
import { McAccount, MYCPE_AVATAR } from '../data/mycpeHomeData';
import { ComplianceReport, needsLicense, PENDING_DOT } from './complianceData';
import { McAppUpdate } from './McAppUpdate';
import { McConfirm, McConfirmSheet } from '../certificates/McFormControls';

type Icon = React.ComponentType<{ className?: string }>;

const GROUPS: { title: string; items: { label: string; icon: Icon }[] }[] = [
  {
    title: 'Offline Access',
    items: [{ label: 'Downloads', icon: Download }],
  },
  {
    title: 'Profile Preferences',
    items: [
      { label: 'Qualification Details', icon: GraduationCap },
      { label: 'Learning Preference', icon: PreferenceIcon },
    ],
  },
  {
    title: 'Learning & Compliance',
    items: [
      { label: 'Compliance', icon: ComplianceIcon },
      { label: 'Credit Certificates', icon: CertificateIcon },
    ],
  },
  {
    title: 'Subscription and Billing',
    items: [
      { label: 'Subscription Plan', icon: DollarIcon },
      { label: 'Invoice', icon: InvoiceIcon },
    ],
  },
  {
    title: 'Support & Account',
    items: [
      { label: 'Support', icon: CircleHelp },
      { label: 'Privacy Policy', icon: FileText },
      { label: 'About us', icon: Info },
      { label: 'Take App Tour', icon: AppTourIcon },
      { label: 'Account Settings', icon: Settings },
    ],
  },
];

/** All a guest's profile lists, under the app update: nothing that needs an account */
const GUEST_OPEN = ['Privacy Policy', 'About us'];

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Credits ring: earned out of required */
const CreditRing: React.FC<{ earned: number; required: number }> = ({ earned, required }) => {
  const p = required ? Math.min(100, (earned / required) * 100) : 0;
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative w-[84px] h-[84px] shrink-0">
      <svg viewBox="0 0 84 84" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="#fff" stroke="#fff" strokeWidth="8" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="#7162EA"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${(c * p) / 100} ${c}`}
          className="transition-[stroke-dasharray] duration-700 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-mc-ink-2 tabular-nums">{fmt(Math.round(p * 10) / 10)}%</span>
    </span>
  );
};

/** Dashed white card inside the qualification section: nothing to track yet, and the one action that fixes it */
const EmptyPrompt: React.FC<{ title: string; text: string; action: string; onAction: () => void }> = ({ title, text, action, onAction }) => (
  <div className="relative m-4 rounded-xl bg-white px-3 pt-[18px] pb-4 text-center animate-in fade-in duration-200">
    <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" rx="12" fill="none" stroke="#B8B0F5" strokeDasharray="5 5" />
    </svg>
    <NoLicenseIcon className="w-6 h-6 mx-auto text-[#98A2B3]" />
    <h2 className="mt-2.5 text-base leading-6 font-semibold text-[#2A3343]">{title}</h2>
    <p className="mt-1 mx-auto max-w-[260px] text-sm leading-5 text-mc-muted">{text}</p>
    <button type="button" onClick={onAction} className="mt-3 w-full h-10 rounded-xl bg-mc-primary text-white text-sm font-semibold active:bg-mc-primary-pressed cursor-pointer">
      {action}
    </button>
  </div>
);

/** The profile's qualifications, one at a time: its credits, or a prompt to add its licence details.
 *  Always shown: signup requires a qualification, while licence details can come later. */
const LicenseCard: React.FC<{ qualifications: ComplianceReport[]; onAddLicense: (id: string) => void }> = ({ qualifications, onAddLicense }) => {
  const [activeId, setActiveId] = useState(qualifications[0]?.id);
  const active = qualifications.find((q) => q.id === activeId) ?? qualifications[0];
  const ref = useRef<HTMLElement>(null);
  // The chosen chip slides into view
  useLayoutEffect(() => {
    const chip = ref.current?.querySelector<HTMLElement>(`[data-q="${active?.id}"]`);
    const row = chip?.parentElement;
    if (!chip || !row) return;
    row.scrollTo({ left: Math.max(0, chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2), behavior: 'smooth' });
  }, [active?.id]);
  if (!active) return null;
  const pending = qualifications.filter(needsLicense).length;
  return (
    <section ref={ref} className="rounded-[26px] border border-mc-line bg-mc-primary-soft overflow-hidden">
      <McRow className="px-4 pt-4 gap-2.5">
        {qualifications.map((q) => {
          const on = q.id === active.id;
          return (
            <button
              key={q.id}
              data-q={q.id}
              type="button"
              aria-pressed={on}
              onClick={() => setActiveId(q.id)}
              aria-label={needsLicense(q) ? `${q.title}, license details pending` : undefined}
              className={`shrink-0 h-9 px-3 rounded-lg flex items-center gap-1.5 whitespace-nowrap text-sm font-medium cursor-pointer transition-colors ${
                on ? 'bg-mc-primary text-white shadow-[0_4px_10px_-4px_rgba(113,98,234,0.7)]' : 'bg-white text-mc-ink active:bg-mc-page'
              }`}
            >
              {/* Pending at a glance, without opening each one */}
              {needsLicense(q) && <span className={`w-2 h-2 shrink-0 rounded-full ${PENDING_DOT} ring-2 ${on ? 'ring-white/90' : 'ring-[#FEF0C7]'}`} aria-hidden="true" />}
              {q.title}
            </button>
          );
        })}
      </McRow>
      {pending > 0 && (
        <p className="px-4 pt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#B54708]">
          <span className={`w-2 h-2 rounded-full ${PENDING_DOT}`} aria-hidden="true" />
          {pending} {pending === 1 ? 'qualification needs' : 'qualifications need'} license details
        </p>
      )}

      {!needsLicense(active) ? (
        <div key={active.id} className="px-4 pt-4 pb-5 flex items-center gap-4 animate-in fade-in duration-200">
          <CreditRing earned={active.earned} required={active.required} />
          <div className="min-w-0">
            <p className="text-mc-ink">
              <span className="text-[24px] leading-8 font-bold tabular-nums">{fmt(active.earned)}</span>
              <span className="text-lg font-medium text-mc-text"> / {fmt(active.required)} Credits</span>
            </p>
            <p className="mt-0.5 text-sm text-mc-muted">{fmt(Math.max(0, active.required - active.earned))} Remaining</p>
          </div>
        </div>
      ) : (
        <EmptyPrompt
          key={active.id}
          title="No License Details Added"
          text="Add your license details to track your compliance progress"
          action="Add License Details"
          onAction={() => onAddLicense(active.id)}
        />
      )}
    </section>
  );
};

interface McProfileProps {
  account: McAccount;
  /** Chosen in Basic Details; the default avatar otherwise */
  photo?: string;
  /** Qualifications on the profile (signup requires at least one) */
  qualifications: ComplianceReport[];
  /** "Add License Details" for one of them */
  onAddLicense: (id: string) => void;
  onClose: () => void;
  onOpen: (title: string) => void;
  onLogout: () => void;
  /** Real phone: prototype switches */
  footer?: React.ReactNode;
  /** Non subscribers (new or existing): the subscribe card, right under the profile card */
  onSubscribe?: () => void;
  /** No account yet: nothing personal to show; anything that needs an account asks to create one */
  guest?: { onCreateAccount: () => void; onSignIn: () => void; onLocked: (label: string) => void };
}

/** Logout, asked first so a stray tap doesn't sign the learner out */
const LogoutButton: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const [confirm, setConfirm] = useState<McConfirm | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => setConfirm({ title: 'Log out?', text: 'You will need to sign in again to access your account.', confirmLabel: 'Logout', onConfirm: onLogout })}
        className="w-full h-[53px] px-4 rounded-2xl flex items-center gap-3 text-left text-base font-semibold text-[#D92D20] cursor-pointer active:bg-[#FEF3F2]"
      >
        <LogoutIcon className="w-5 h-5 text-[#D92D20]" />
        Logout
      </button>
      <McConfirmSheet confirm={confirm} onClose={() => setConfirm(null)} />
    </>
  );
};

export const McProfile: React.FC<McProfileProps> = ({ account, photo, qualifications, onAddLicense, onClose, onOpen, onLogout, footer, onSubscribe, guest }) => (
  <div className="flex-1 min-h-0 flex flex-col bg-mc-page">
    {/* Title + person stay; the list scrolls under them */}
    <div className="relative z-[1] shrink-0 px-4" style={{ paddingTop: 'calc(var(--safe-top) + 11px)' }}>
      <div className="flex items-center justify-between">
        <h1 className="text-lg leading-7 font-semibold text-mc-ink">Profile</h1>
        <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-white text-mc-ink-2 flex items-center justify-center active:bg-mc-line cursor-pointer" aria-label="Close">
          <X className="w-[18px] h-[18px] stroke-[1.6]" />
        </button>
      </div>
      {guest ? (
        // No account: no name, email or photo to show
        <div className="mt-5 rounded-[28px] p-1 bg-linear-to-b from-white to-[#F4EEF6] shadow-[0_10px_18px_-6px_rgba(86,98,190,0.22)]">
          <div className="px-3 pt-3.5 pb-3 rounded-3xl bg-linear-to-b from-[#F6F6F7] to-[#F0F0F5]">
            <div className="flex items-center gap-4">
              <span className="w-[50px] h-[50px] rounded-full bg-mc-primary-tint text-mc-primary flex items-center justify-center shrink-0" aria-hidden="true">
                <UserRound className="w-6 h-6 stroke-[1.6]" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-base leading-6 font-semibold text-[#2A3343]">Guest User</span>
                <span className="block text-sm leading-5 text-mc-muted">Create an account to get started</span>
              </span>
            </div>
            <div className="mt-3.5 flex gap-2.5">
              <button type="button" onClick={guest.onSignIn} className="flex-1 h-10 rounded-xl border border-mc-primary bg-white text-mc-primary text-sm font-semibold cursor-pointer active:bg-mc-primary-tint">
                Sign In
              </button>
              <button type="button" onClick={guest.onCreateAccount} className="flex-1 h-10 rounded-xl bg-mc-primary text-white text-sm font-semibold cursor-pointer active:bg-mc-primary-pressed">
                Create Account
              </button>
            </div>
          </div>
        </div>
      ) : (
      <button
        type="button"
        onClick={() => onOpen('My Profile')}
        className="mt-5 w-full rounded-[28px] p-1 bg-linear-to-b from-white to-[#F4EEF6] shadow-[0_10px_18px_-6px_rgba(86,98,190,0.22)] text-left cursor-pointer"
      >
        <span className="h-[74px] px-3 rounded-3xl bg-linear-to-b from-[#F6F6F7] to-[#F0F0F5] flex items-center gap-4">
          <span className="w-[50px] h-[50px] rounded-full border-2 border-mc-line overflow-hidden shrink-0">
            <img src={photo || MYCPE_AVATAR} alt="" className="w-full h-full object-cover" draggable={false} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-base leading-6 font-semibold text-[#2A3343] truncate">
              {account.firstName} {account.lastName}
            </span>
            <span className="block text-sm leading-5 text-mc-muted truncate">{account.email}</span>
          </span>
          <ChevronRight className="w-6 h-6 mr-1 stroke-[1.5] text-mc-muted shrink-0" />
        </span>
      </button>
      )}
    </div>

    <div className="flex-1 min-h-0 mt-2 overflow-y-auto no-scrollbar px-4 pt-4 space-y-5" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
      {onSubscribe && !guest && <McSubscribeCard onSubscribe={onSubscribe} />}
      {!guest && <LicenseCard qualifications={qualifications} onAddLicense={onAddLicense} />}
      {/* What's new in the app: the new Ask AI, and the update waiting in the store */}
      <section className="rounded-[28px] bg-white overflow-hidden">
        <h2 className="h-11 pt-4 px-4 text-sm leading-5 font-medium text-[#98A2B3]">What's New</h2>
        {!guest && (
        <button type="button" onClick={() => onOpen('Ask AI')} className="w-full h-[53px] px-4 flex items-center gap-3 text-left active:bg-mc-page cursor-pointer">
          <AskAiIcon className="w-5 h-5 shrink-0 text-mc-primary" accent="#fff" />
          <span className="flex-1 min-w-0 text-base font-medium text-mc-text truncate">Ask AI</span>
          <span className="h-6 px-2 rounded-md bg-linear-to-r from-[#8B7CF6] to-mc-primary text-[10.5px] font-bold tracking-wide text-white flex items-center">NEW</span>
          <ChevronRight className="w-6 h-6 mr-1 stroke-[1.5] text-mc-muted shrink-0" aria-hidden="true" />
        </button>
        )}
        <McAppUpdate />
      </section>
      {/* A guest sees only Privacy Policy and About us; empty groups go */}
      {GROUPS.map((g) => ({ ...g, items: guest ? g.items.filter((it) => GUEST_OPEN.includes(it.label)) : g.items }))
        .filter((g) => g.items.length)
        .map((g) => (
        <section key={g.title} className="rounded-[28px] bg-white overflow-hidden">
          <h2 className="h-11 pt-4 px-4 text-sm leading-5 font-medium text-[#98A2B3]">{g.title}</h2>
          {g.items.map(({ label, icon: Icon }) => (
            <button key={label} type="button" onClick={() => onOpen(label)} className="w-full h-[53px] px-4 flex items-center gap-3 text-left active:bg-mc-page cursor-pointer">
              <Icon className="w-5 h-5 stroke-[1.6] text-mc-muted shrink-0" />
              <span className="flex-1 text-base font-medium text-mc-text">{label}</span>
              <ChevronRight className="w-6 h-6 mr-1 stroke-[1.5] text-mc-muted shrink-0" />
            </button>
          ))}
        </section>
      ))}
      {!guest && <LogoutButton onLogout={onLogout} />}
      {footer}
    </div>
  </div>
);
