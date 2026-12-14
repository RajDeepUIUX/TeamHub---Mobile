import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Info, Lock, PencilLine, Trash2, X } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McPageHeader } from '../common/McPage';
import { McDateSheet, McMultiSheet, McPickField, McSheetHandle, McSheetHeader, McSingleSheet, McTextField, useUnsavedGuard } from '../certificates/McFormControls';
import { formatDate } from '../certificates/certModel';
import { McToast, McToastData } from './CertificateSheets';
import { McAccount, MYCPE_AVATAR } from '../data/mycpeHomeData';
import { CITIES, COUNTRIES, DESIGNATIONS, formatPhone, INDUSTRIES, McBasicDetails, ORG_CATEGORIES, STATE_TIME_ZONE, STATES, TIME_ZONES } from '../data/mycpeProfileData';
import { useQuickFill } from '../../../hooks/useQuickFill';

/** Studio Quick Fill: every empty field gets a realistic value; what's already there stays (locked IDs aren't touched) */
const demoDetails = (d: McBasicDetails): McBasicDetails => {
  const country = d.country || 'United States';
  const states = STATES[country];
  const state = d.state || (states ? (states.includes('Massachusetts') ? 'Massachusetts' : states[0]) : 'Ontario');
  const city = d.city || CITIES[state]?.[0] || 'Boston';
  return {
    ...d,
    dob: d.dob || '1990-04-12',
    mobile: d.mobile || '(617) 555-0142',
    phone: d.phone.replace(/\D/g, '').length === 10 ? d.phone : '(617) 555-0188',
    organization: d.organization.trim() || 'Brightline CPA Group',
    orgCategory: d.orgCategory || 'Public Accounting Firm',
    designation: d.designation || 'Manager',
    industries: d.industries.length ? d.industries : ['Public Accounting', 'Accounting'],
    address1: d.address1.trim() || '125 Summer Street',
    address2: d.address2.trim() || 'Suite 1200',
    country,
    state,
    city,
    postalCode: d.postalCode.trim() || (country === 'United States' ? '02110' : 'M5H 2N2'),
    timeZone: d.timeZone || STATE_TIME_ZONE[state] || 'America/New_York',
  };
};

type Picker = 'orgCategory' | 'designation' | 'industries' | 'country' | 'state' | 'city' | 'timeZone' | 'dob' | null;
type Sheet = { kind: 'photo' } | { kind: 'name' } | { kind: 'email' } | { kind: 'info'; title: string; text: string } | null;

const INFO = {
  dob: { title: 'Date of birth', text: 'Your date of birth helps us verify your identity when your CPE credits are reported to boards and regulators.' },
  ptin: { title: 'PTIN', text: 'Your Preparer Tax Identification Number is used to report your IRS CE credits. To change it, contact Support.' },
  ctec: { title: 'CTEC ID', text: 'Your California Tax Education Council ID is used to report your CTEC credits. To change it, contact Support.' },
  cfp: { title: 'CFP Board ID', text: 'Your CFP Board ID is used to report your CFP® CE credits. To change it, contact Support.' },
};

/** Locked value: grey, with an optional prefix tile (P for PTIN, A for CTEC) */
const LockedField: React.FC<{ label: string; value: string; prefix?: string; required?: boolean; onInfo?: () => void }> = ({ label, value, prefix, required, onInfo }) => (
  <div>
    <p className="mb-1 text-[12px] leading-5 font-medium text-mc-ink-2">
      {label}
      {required && <span className="text-mc-error"> *</span>}
    </p>
    <div className="flex items-center gap-2">
      <div className="flex-1 min-w-0 min-h-12 px-3 rounded-xl bg-[#F2F4F7] border border-[#E4E7EC] flex items-center gap-2.5">
        {prefix && <span className="w-7 h-7 shrink-0 rounded-md bg-white border border-mc-line text-sm font-bold text-mc-ink-2 flex items-center justify-center">{prefix}</span>}
        <span className={`flex-1 min-w-0 truncate text-base ${value ? 'text-mc-text' : 'text-[#98A2B3]'}`}>{value || 'Not added'}</span>
        <Lock className="w-4 h-4 shrink-0 text-[#98A2B3]" aria-label="Locked" />
      </div>
      {onInfo && (
        <button type="button" onClick={onInfo} className="w-9 h-9 shrink-0 -mr-1.5 flex items-center justify-center text-[#667085] cursor-pointer active:text-mc-ink-2" aria-label={`About ${label}`}>
          <Info className="w-5 h-5" />
        </button>
      )}
    </div>
  </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="p-4 rounded-2xl bg-white border border-[#E4E7EC] space-y-4">
    <h2 className="text-[14px] leading-5 font-semibold text-mc-ink">{title}</h2>
    {children}
  </section>
);

const check = (d: McBasicDetails) => {
  const e: Partial<Record<keyof McBasicDetails, string>> = {};
  if (d.phone.replace(/\D/g, '').length !== 10) e.phone = 'Enter a 10-digit phone number.';
  if (!d.organization.trim()) e.organization = 'Enter your organization name.';
  if (!d.orgCategory) e.orgCategory = 'Select an organization category.';
  if (!d.designation) e.designation = 'Select your designation.';
  if (!d.industries.length) e.industries = 'Select at least one industry.';
  if (!d.address1.trim()) e.address1 = 'Enter your street address.';
  if (!d.country) e.country = 'Select your country.';
  if (!d.state.trim()) e.state = STATES[d.country] ? 'Select your state or province.' : 'Enter your state or province.';
  if (!d.city.trim()) e.city = CITIES[d.state] ? 'Select your city.' : 'Enter your city.';
  if (!d.postalCode.trim()) e.postalCode = 'Enter your postal code.';
  if (!d.timeZone) e.timeZone = 'Select your timezone.';
  return e;
};

/** Basic Details: opened from the name / email at the top of Profile */
export const McBasicDetailsPage: React.FC<{
  account: McAccount;
  details: McBasicDetails;
  onBack: () => void;
  onSave: (d: McBasicDetails) => void;
  onAccountChange: (a: McAccount) => void;
}> = ({ account, details, onBack, onSave, onAccountChange }) => {
  const [d, setD] = useState<McBasicDetails>(details);
  const [tried, setTried] = useState(false);
  const [picking, setPicking] = useState<Picker>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [name, setName] = useState({ first: account.firstName, last: account.lastName });
  const [newEmail, setNewEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<McToastData | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  const say = (text: string, tone: McToastData['tone'] = 'success') => setToast({ id: ++seq.current, text, tone });

  const errors = tried ? check(d) : {};
  const set = (patch: Partial<McBasicDetails>) => setD((p) => ({ ...p, ...patch }));
  const changed = JSON.stringify(d) !== JSON.stringify(details);
  // Not while a picker or sheet is over the page
  useQuickFill(!picking && !sheet ? () => setD(demoDetails) : undefined);

  const save = async () => {
    setTried(true);
    const e = check(d);
    if (Object.keys(e).length) {
      // To the first field that needs attention
      document.querySelector('[data-basic-details] [role=alert]')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return false;
    }
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    onSave(d);
    say('Basic details saved.');
    return true;
  };
  const [leave, unsavedSheet] = useUnsavedGuard(changed, onBack, save);

  const pickPhoto = (f?: File) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => set({ photo: String(reader.result) });
    reader.readAsDataURL(f);
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]" data-basic-details>
      <McPageHeader title="Basic Details" onBack={leave} />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-6 space-y-4">
        {/* Photo */}
        <div className="flex flex-col items-center">
          <div className="relative">
            <span className="block w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-[0_6px_16px_-6px_rgba(16,24,40,0.25)] bg-white">
              <img src={d.photo || MYCPE_AVATAR} alt="Profile photo" className="w-full h-full object-cover" draggable={false} />
            </span>
            <button
              type="button"
              onClick={() => setSheet({ kind: 'photo' })}
              className="absolute right-0 bottom-0 w-8 h-8 rounded-full bg-mc-primary text-white border-2 border-white flex items-center justify-center shadow cursor-pointer active:bg-mc-primary-pressed"
              aria-label="Change profile photo"
            >
              <PencilLine className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-2 text-xs text-mc-muted">Profile Photo</p>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pickPhoto(e.target.files?.[0])} />
        </div>

        <Section title="Personal Details">
          <div>
            <LockedField label="Email" required value={account.email} />
            <button type="button" onClick={() => setSheet({ kind: 'email' })} className="mt-1.5 ml-auto block text-sm font-semibold text-mc-primary underline underline-offset-2 cursor-pointer">
              Update email address
            </button>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-3">
              <LockedField label="First name" required value={account.firstName} />
              <LockedField label="Last name" required value={account.lastName} />
            </div>
            <button type="button" onClick={() => setSheet({ kind: 'name' })} className="mt-1.5 ml-auto block text-sm font-semibold text-mc-primary underline underline-offset-2 cursor-pointer">
              Update name
            </button>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <McPickField label="DOB" icon="calendar" value={formatDate(d.dob)} placeholder="mm/dd/yyyy" onOpen={() => setPicking('dob')} />
            </div>
            <button type="button" onClick={() => setSheet({ kind: 'info', ...INFO.dob })} className="mb-1.5 w-9 h-9 shrink-0 -mr-1.5 flex items-center justify-center text-[#667085] cursor-pointer" aria-label="About date of birth">
              <Info className="w-5 h-5" />
            </button>
          </div>
          <McTextField label="Mobile Number" value={d.mobile} placeholder="Mobile Number" inputMode="tel" autoComplete="tel" onChange={(v) => set({ mobile: formatPhone(v) })} />
          <McTextField label="Phone Number" required value={d.phone} placeholder="(000) 000-0000" inputMode="tel" autoComplete="tel" error={errors.phone} onChange={(v) => set({ phone: formatPhone(v) })} />
        </Section>

        <Section title="Work Details">
          <McTextField label="Organization Name" required value={d.organization} placeholder="Organization Name" error={errors.organization} onChange={(organization) => set({ organization })} />
          <McPickField label="Organization Category" required value={d.orgCategory} placeholder="Select Organization Category" error={errors.orgCategory} onOpen={() => setPicking('orgCategory')} />
          <McPickField label="Designation" required value={d.designation} placeholder="Select Designation" error={errors.designation} onOpen={() => setPicking('designation')} />
          <McPickField label="Industry" required value={d.industries.join(', ')} placeholder="Select Industry" error={errors.industries} onOpen={() => setPicking('industries')} />
          <LockedField label="PTIN" prefix="P" value={d.ptin} onInfo={() => setSheet({ kind: 'info', ...INFO.ptin })} />
          <LockedField label="CTEC ID" prefix="A" value={d.ctec} onInfo={() => setSheet({ kind: 'info', ...INFO.ctec })} />
          <LockedField label="CFP Board ID" value={d.cfpBoard} onInfo={() => setSheet({ kind: 'info', ...INFO.cfp })} />
        </Section>

        <Section title="Where are you located?">
          <McTextField label="Address 1" required value={d.address1} placeholder="Street address" error={errors.address1} onChange={(address1) => set({ address1 })} />
          <McTextField label="Address 2 (optional)" value={d.address2} placeholder="Apartment, suite, floor" onChange={(address2) => set({ address2 })} />
          {/* Country | State, then City | Postal code: each place follows the one before it (typed in where there's no list) */}
          <div className="grid grid-cols-2 gap-3">
            <McPickField label="Country" required value={d.country} placeholder="Select country" error={errors.country} onOpen={() => setPicking('country')} />
            {!d.country || STATES[d.country] ? (
              <McPickField
                label="State / Province"
                required
                value={d.state}
                placeholder={d.country ? 'Select state' : 'Select country first'}
                error={errors.state}
                onOpen={() => d.country && setPicking('state')}
              />
            ) : (
              <McTextField label="State / Province" required value={d.state} placeholder="State / Province" error={errors.state} onChange={(state) => set({ state })} />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {!d.state || CITIES[d.state] ? (
              <McPickField
                label="City"
                required
                value={d.city}
                placeholder={d.state ? 'Select city' : 'Select state first'}
                error={errors.city}
                onOpen={() => d.state && setPicking('city')}
              />
            ) : (
              <McTextField label="City" required value={d.city} placeholder="City" error={errors.city} onChange={(city) => set({ city })} />
            )}
            <McTextField label="Postal code" required value={d.postalCode} placeholder="e.g. 94105" error={errors.postalCode} onChange={(postalCode) => set({ postalCode })} />
          </div>
          <div>
            <McPickField label="Timezone" required value={d.timeZone} placeholder="Select timezone" error={errors.timeZone} onOpen={() => setPicking('timeZone')} />
            <p className="mt-1.5 text-xs text-mc-muted">Used for live webinar times and deadline reminders.</p>
          </div>
        </Section>
      </div>

      <div data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
        <button
          type="button"
          onClick={() => void save()}
          disabled={!changed || saving}
          className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed disabled:bg-[#C4BEF7] disabled:cursor-not-allowed"
        >
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>

      {/* Pickers: the live app's lists */}
      <McSingleSheet isOpen={picking === 'orgCategory'} title="Organization Category" options={ORG_CATEGORIES} value={d.orgCategory || null} onClose={() => setPicking(null)} onSelect={(orgCategory) => { set({ orgCategory }); setPicking(null); }} />
      <McSingleSheet isOpen={picking === 'designation'} title="Designation" options={DESIGNATIONS} value={d.designation || null} onClose={() => setPicking(null)} onSelect={(designation) => { set({ designation }); setPicking(null); }} />
      <McMultiSheet isOpen={picking === 'industries'} title="Industry" options={INDUSTRIES} selected={d.industries} doneLabel="Apply" onClose={() => setPicking(null)} onDone={(industries) => { set({ industries }); setPicking(null); }} />
      <McSingleSheet
        isOpen={picking === 'country'}
        title="Country"
        options={COUNTRIES}
        value={d.country || null}
        onClose={() => setPicking(null)}
        onSelect={(country) => {
          // A new country starts its state and city again
          if (country !== d.country) set({ country, state: '', city: '' });
          setPicking(null);
        }}
      />
      <McSingleSheet
        isOpen={picking === 'state'}
        title="State / Province"
        options={STATES[d.country] ?? []}
        value={d.state || null}
        onClose={() => setPicking(null)}
        onSelect={(state) => {
          if (state !== d.state) set({ state, city: '', timeZone: STATE_TIME_ZONE[state] ?? d.timeZone });
          setPicking(null);
        }}
      />
      <McSingleSheet isOpen={picking === 'city'} title="City" options={CITIES[d.state] ?? []} value={d.city || null} onClose={() => setPicking(null)} onSelect={(city) => { set({ city }); setPicking(null); }} />
      <McSingleSheet isOpen={picking === 'timeZone'} title="Timezone" options={TIME_ZONES} value={d.timeZone || null} onClose={() => setPicking(null)} onSelect={(timeZone) => { set({ timeZone }); setPicking(null); }} />
      <McDateSheet isOpen={picking === 'dob'} title="Date of Birth" value={d.dob} onClose={() => setPicking(null)} onApply={(dob) => { set({ dob }); setPicking(null); }} />

      <BottomSheet isOpen={sheet !== null} onClose={() => setSheet(null)} className="font-mc text-mc-ink">
        <McSheetHandle />
        {sheet?.kind === 'photo' && (
          <>
            <McSheetHeader title="Profile Photo" onClose={() => setSheet(null)} />
            <div className="px-4 pb-6 space-y-1">
              {[
                { label: 'Take Photo', icon: Camera, run: () => { fileRef.current?.setAttribute('capture', 'user'); fileRef.current?.click(); } },
                { label: 'Choose from Gallery', icon: ImagePlus, run: () => { fileRef.current?.removeAttribute('capture'); fileRef.current?.click(); } },
                ...(d.photo ? [{ label: 'Remove Photo', icon: Trash2, run: () => set({ photo: '' }), danger: true }] : []),
              ].map(({ label, icon: Icon, run, danger }) => (
                <button key={label} type="button" onClick={() => { setSheet(null); run(); }} className={`w-full h-14 px-2 rounded-xl flex items-center gap-3 text-left text-base font-medium cursor-pointer active:bg-mc-page ${danger ? 'text-[#D92D20]' : 'text-mc-ink-2'}`}>
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${danger ? 'bg-[#FEF3F2]' : 'bg-mc-primary-tint text-mc-primary'}`}>
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
        {sheet?.kind === 'name' && (
          <>
            <McSheetHeader title="Update name" onClose={() => setSheet(null)} />
            <div className="px-4 pb-6 space-y-4">
              <p className="text-sm leading-5 text-mc-muted">Use your name exactly as it appears on your licenses, so your certificates match.</p>
              <div className="grid grid-cols-2 gap-3">
                <McTextField label="First name" required value={name.first} placeholder="First name" onChange={(first) => setName((n) => ({ ...n, first }))} />
                <McTextField label="Last name" required value={name.last} placeholder="Last name" onChange={(last) => setName((n) => ({ ...n, last }))} />
              </div>
              <button
                type="button"
                disabled={!name.first.trim() || !name.last.trim()}
                onClick={() => { onAccountChange({ ...account, firstName: name.first.trim(), lastName: name.last.trim() }); setSheet(null); say('Name updated.'); }}
                className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed disabled:bg-[#C4BEF7]"
              >
                Update Name
              </button>
            </div>
          </>
        )}
        {sheet?.kind === 'email' && (
          <>
            <McSheetHeader title="Update email address" onClose={() => setSheet(null)} />
            <div className="px-4 pb-6 space-y-4">
              <p className="text-sm leading-5 text-mc-muted">
                We'll send a verification link to your new email. Your email changes once it's verified. Current: <span className="font-semibold text-mc-ink-2">{account.email}</span>
              </p>
              <McTextField label="New email address" required value={newEmail} placeholder="name@example.com" onChange={setNewEmail} />
              <button
                type="button"
                disabled={!/^\S+@\S+\.\S+$/.test(newEmail)}
                onClick={() => { setSheet(null); say(`Verification link sent to ${newEmail}.`); setNewEmail(''); }}
                className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed disabled:bg-[#C4BEF7]"
              >
                Send Verification Link
              </button>
            </div>
          </>
        )}
        {sheet?.kind === 'info' && (
          <div className="px-4 pt-2 pb-6">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
                <Info className="w-5 h-5" />
              </span>
              <div className="flex-1 min-w-0 pt-0.5">
                <h2 className="text-lg leading-6 font-semibold text-mc-ink">{sheet.title}</h2>
                <p className="mt-1 text-sm leading-[22px] text-mc-text">{sheet.text}</p>
              </div>
              <button type="button" onClick={() => setSheet(null)} className="-mt-1 -mr-2 w-10 h-10 shrink-0 flex items-center justify-center text-mc-text cursor-pointer" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <button type="button" onClick={() => setSheet(null)} className="mt-5 w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed">
              Got it
            </button>
          </div>
        )}
      </BottomSheet>
      <McToast toast={toast} onDone={() => setToast(null)} />
      {unsavedSheet}
    </div>
  );
};
