import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Clock,
  FileText,
  GraduationCap,
  Hash,
  Headphones,
  MapPin,
  Mic,
  PencilLine,
  PlayCircle,
  Plus,
  Radio,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { McButton, McField, McSelectField, useFieldSpacing } from '../common/McUi';
import { McMultiSheet, McSingleSheet } from '../certificates/McFormControls';
import { McQualificationSheet } from './McQualificationSheet';
import { TopicSheet } from '../profile/McLearningPreferences';
import {
  ALL_TOPICS,
  CANADA_PROVINCES,
  LEARNING_FORMATS,
  NEEDS_PROVINCE,
  NEEDS_STATE,
  QUICK_TOPICS,
  qualificationShort,
} from '../data/mycpeAuthData';
import { CITIES, COUNTRIES, STATE_TIME_ZONE, STATES, TIME_ZONES } from '../data/mycpeProfileData';
import { useQuickFill } from '../../../hooks/useQuickFill';
import { setupLicenseTitles, SetupLicense, US_STATES } from '../profile/complianceData';
import { blankLicense, demoLicense, licenseProgress, McLicenseDetails } from './McLicenseDetails';
import { McProfileSetupResult } from '../data/mycpeHomeData';

const STEPS = ['Address', 'Qualifications', 'License Details', 'Topics of interest', 'Preferred formats', 'Review'] as const;
const REVIEW = STEPS.length - 1;

const FORMAT_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  'On Demand': PlayCircle,
  'Nano Courses': Zap,
  Podcasts: Mic,
  'E-Books': FileText,
  'Live Webinars': Radio,
  Conferences: Users,
  'In Person Event': MapPin,
  'Practical Training Program': GraduationCap,
  'Compliance Package': ShieldCheck,
};

type Address = McProfileSetupResult['address'];
const EMPTY_ADDRESS: Address = { address1: '', address2: '', country: '', state: '', city: '', postalCode: '', timeZone: '' };

/** A step's heading, its line under it, and an Optional tag */
const StepTitle: React.FC<{ title: string; text?: string; optional?: boolean }> = ({ title, text, optional }) => (
  <div className="mb-6">
    <h1 className="text-[20px] leading-8 font-bold text-mc-ink">
      {title}
      {optional && <span className="ml-2 align-middle inline-flex h-6 px-2 rounded-full bg-mc-page border border-mc-line text-xs font-medium text-mc-muted items-center">Optional</span>}
    </h1>
    {text && <p className="mt-1.5 text-sm leading-5 text-mc-muted">{text}</p>}
  </div>
);

/** Removable chip */
const Chip: React.FC<{ label: string; onRemove: () => void }> = ({ label, onRemove }) => (
  <button
    type="button"
    onClick={onRemove}
    aria-label={`Remove ${label}`}
    className="h-8 pl-3 pr-2 rounded-full bg-mc-primary-tint border border-[#C4BBFB] flex items-center gap-1 text-[12px] font-medium text-mc-indigo cursor-pointer animate-in fade-in zoom-in-95 duration-150"
  >
    {label}
    <X className="w-3.5 h-3.5" aria-hidden="true" />
  </button>
);

/* --------------------------------- Review --------------------------------- */

/** One step's answers on the Review step, with Edit to jump back to it */
const ReviewCard: React.FC<{ n: number; title: string; optional?: boolean; onEdit: () => void; children: React.ReactNode }> = ({ n, title, optional, onEdit, children }) => (
  <section className="p-3.5 rounded-2xl bg-mc-primary-tint border border-[#D9D3FD]">
    <div className="flex items-center gap-2.5">
      <span className="w-6 h-6 shrink-0 rounded-full bg-mc-primary text-white text-xs font-bold flex items-center justify-center tabular-nums" aria-hidden="true">
        {n}
      </span>
      <h2 className="flex-1 min-w-0 text-[14px] leading-[22px] font-semibold text-mc-ink">
        {title}
        {optional && <span className="ml-1.5 text-xs font-medium text-mc-muted">Optional</span>}
      </h2>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${title}`}
        className="-my-1 h-8 px-2.5 rounded-lg bg-white border border-[#D9D3FD] flex items-center gap-1 text-[12px] font-semibold text-mc-primary cursor-pointer active:bg-mc-primary-soft"
      >
        <PencilLine className="w-3.5 h-3.5" aria-hidden="true" />
        Edit
      </button>
    </div>
    <div className="mt-2.5 pl-[34px] text-sm leading-5 text-mc-ink-2">{children}</div>
  </section>
);

/** Nothing given on an optional step */
const NotAdded: React.FC = () => <p className="text-mc-muted">Not added</p>;

/** Read-only chips for picked topics and formats */
const Tags: React.FC<{ items: string[] }> = ({ items }) => (
  <div className="flex flex-wrap gap-1.5">
    {items.map((t) => (
      <span key={t} className="h-7 px-2.5 rounded-full bg-white border border-[#D9D3FD] flex items-center text-[12px] font-medium text-mc-indigo">
        {t}
      </span>
    ))}
  </div>
);

/* ---------------------------------- Done ---------------------------------- */

/** Profile Setup Complete: a badge that pops in with a burst, then on into the app */
const SetupComplete: React.FC<{ onContinue: () => void }> = ({ onContinue: go }) => {
  // Continues once: by itself after a moment, or on a tap
  const cb = useRef(go);
  cb.current = go;
  const left = useRef(false);
  const onContinue = () => {
    if (left.current) return;
    left.current = true;
    cb.current();
  };
  useEffect(() => {
    const t = window.setTimeout(onContinue, 2800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const dots = Array.from({ length: 12 }, (_, i) => i);
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center px-6 bg-slate-900/55 animate-in fade-in duration-200" onClick={onContinue} role="dialog" aria-modal="true" aria-label="Profile Setup Complete">
      <div className="w-full max-w-[340px] rounded-[28px] bg-white px-6 pt-8 pb-7 text-center shadow-2xl animate-in zoom-in-90 fade-in duration-300">
        <div className="relative mx-auto w-24 h-24">
          {/* Burst */}
          {dots.map((i) => (
            <span
              key={i}
              className="absolute left-1/2 top-1/2 w-2 h-2 -ml-1 -mt-1 rounded-full mc-burst"
              style={{ background: ['#17B26A', '#7162EA', '#FDB022', '#36BFFA'][i % 4], ['--a' as string]: `${i * 30}deg` }}
              aria-hidden="true"
            />
          ))}
          <svg viewBox="0 0 96 96" className="relative w-24 h-24 mc-badge-pop" aria-hidden="true">
            <path
              d="M48 6l9 7 11-2 4 10 10 5-2 11 7 9-7 9 2 11-10 5-4 10-11-2-9 7-9-7-11 2-4-10-10-5 2-11-7-9 7-9-2-11 10-5 4-10 11 2z"
              fill="#17B26A"
            />
            <path d="M33 49l10 10 21-22" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" className="mc-tick-draw" />
          </svg>
        </div>
        <h2 className="mt-6 text-xl leading-7 font-bold text-mc-ink">Profile Setup Complete!</h2>
        <p className="mt-2 text-sm leading-[21px] text-mc-text">Awesome! Your learning journey is now ready, Start exploring courses</p>
      </div>
    </div>
  );
};

/* -------------------------------- Quick Fill -------------------------------- */

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const pickSome = <T,>(items: T[], n: number) => [...items].sort(() => Math.random() - 0.5).slice(0, n);
const STREETS = ['1450 Market Street', '221 Pine Avenue', '88 Harbor Drive', '742 Elm Street', '19 Lakeview Road', '305 Maple Court'];
const SUITES = ['Suite 300', 'Apt 4B', 'Floor 12', ''];

/** A believable US address: the state has cities and a time zone */
const demoAddress = (): McProfileSetupResult['address'] => {
  const state = pick((STATES['United States'] ?? []).filter((x) => CITIES[x]));
  return {
    address1: pick(STREETS),
    address2: pick(SUITES),
    country: 'United States',
    state,
    city: pick(CITIES[state] ?? ['']),
    postalCode: String(10000 + Math.floor(Math.random() * 89999)),
    timeZone: STATE_TIME_ZONE[state] ?? 'America/New_York',
  };
};

/* ---------------------------------- Flow ---------------------------------- */

/** Complete your profile, right after sign up: Address, Qualifications, License Details, Preferences */
export const McProfileSetup: React.FC<{
  qualifications: string[];
  onBack: () => void;
  onDone: (result: McProfileSetupResult) => void;
}> = ({ qualifications: signedUp, onBack, onDone }) => {
  const spacing = useFieldSpacing();
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState(false);
  const [address, setAddress] = useState<Address>(EMPTY_ADDRESS);
  const [quals, setQuals] = useState<string[]>(signedUp);
  const [regions, setRegions] = useState<Record<string, string[]>>({});
  const [topics, setTopics] = useState<string[]>([]);
  const [formats, setFormats] = useState<string[]>([]);
  // License Details, by license title
  const [licenses, setLicenses] = useState<Record<string, SetupLicense>>({});
  const [sheet, setSheet] = useState<'country' | 'state' | 'city' | 'timeZone' | 'quals' | 'usStates' | 'province' | 'topics' | null>(null);
  const [done, setDone] = useState(false);
  // Editing a step from Review: Next goes straight back there
  const [fromReview, setFromReview] = useState(false);

  const setA = (patch: Partial<Address>) => setAddress((a) => ({ ...a, ...patch }));

  // Studio Quick Fill: the step on screen, blank fields only (License Details has nothing to fill)
  useQuickFill(
    done || sheet
      ? undefined
      : () => {
          setTried(false);
          if (step === 0) {
            const demo = demoAddress();
            // A chosen country keeps its state and city
            const keep = address.country && address.country !== demo.country;
            setAddress((a) => ({
              address1: a.address1 || demo.address1,
              address2: a.address2 || demo.address2,
              country: a.country || demo.country,
              state: a.state || (keep ? '' : demo.state),
              city: a.city || (keep || (a.state && a.state !== demo.state) ? '' : demo.city),
              postalCode: a.postalCode || demo.postalCode,
              timeZone: a.timeZone || demo.timeZone,
            }));
          } else if (step === 1) {
            // Always the same demo: CPA (US) in Arizona and California, plus EA
            setQuals([NEEDS_STATE, 'Enrolled Agents (EA)']);
            setRegions({ [NEEDS_STATE]: ['Arizona', 'California'] });
          } else if (step === 2) {
            // Every license: a number, dates a cycle apart, and its questions answered
            setLicenses((all) => {
              const next = { ...all };
              setupLicenseTitles(quals, regions).forEach(({ title, code }) => {
                next[title] = demoLicense(code, next[title] ?? blankLicense(code));
              });
              return next;
            });
          } else if (step === 3) {
            setTopics((t) => (t.length ? t : pickSome(QUICK_TOPICS, 3)));
          } else if (step === 4) {
            setFormats((f) => (f.length ? f : pickSome(LEARNING_FORMATS, 2)));
          }
        },
  );
  const stateList = STATES[address.country];
  const cityList = CITIES[address.state];

  // Each step's checks, shown once Next was tried
  const addressErrors = useMemo(() => {
    const e: Partial<Record<keyof Address, string>> = {};
    if (!address.address1.trim()) e.address1 = 'Enter your address.';
    if (!address.country) e.country = 'Select your country.';
    if (!address.state.trim()) e.state = 'Select your state.';
    if (!address.city.trim()) e.city = 'Select your city.';
    if (!address.postalCode.trim()) e.postalCode = 'Enter your postal code.';
    if (!address.timeZone) e.timeZone = 'Select your time zone.';
    return e;
  }, [address]);
  const detailed = quals.filter((q) => q === NEEDS_STATE || q === NEEDS_PROVINCE);
  const qualErrors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!quals.length) e.quals = 'Select at least one qualification.';
    detailed.forEach((q) => {
      if (!regions[q]?.length) e[q] = q === NEEDS_STATE ? 'Select a state.' : 'Select a province.';
    });
    return e;
  }, [quals, regions, detailed]);
  const errors: Record<string, string | undefined> = tried ? (step === 0 ? addressErrors : step === 1 ? qualErrors : {}) : {};

  const finish = () => setDone(true);
  const next = () => {
    const blocking = step === 0 ? addressErrors : step === 1 ? qualErrors : {};
    if (Object.keys(blocking).length) {
      setTried(true);
      return;
    }
    setTried(false);
    if (step === REVIEW) finish();
    else go(fromReview ? REVIEW : step + 1);
  };
  const go = (to: number) => {
    setStep(to);
    if (to === REVIEW) setFromReview(false);
  };
  const back = () => {
    setTried(false);
    if (fromReview) go(REVIEW);
    else if (step === 0) onBack();
    else setStep((s) => s - 1);
  };
  const edit = (to: number) => {
    setTried(false);
    setFromReview(true);
    setStep(to);
  };

  const addTopic = (t: string) => setTopics((p) => (p.includes(t) ? p : [...p, t]));

  const body = () => {
    if (step === 0)
      return (
        <>
          <StepTitle title="Where Are You Located?" text="Used for live webinar times and your state's CPE rules." />
          <div className={spacing.stack}>
            <McField icon={<MapPin className="w-5 h-5" />} label="Address 1*" value={address.address1} error={errors.address1} onChange={(v) => setA({ address1: v })} />
            <McField icon={<MapPin className="w-5 h-5" />} label="Address 2" value={address.address2} onChange={(v) => setA({ address2: v })} />
            <div className={spacing.pair}>
              <McSelectField icon={<Building2 className="w-5 h-5" />} label="Country*" value={address.country} error={errors.country} onOpen={() => setSheet('country')} />
              {!address.country || stateList ? (
                <McSelectField icon={<MapPin className="w-5 h-5" />} label="State*" value={address.state} error={errors.state} onOpen={() => address.country && setSheet('state')} />
              ) : (
                <McField icon={<MapPin className="w-5 h-5" />} label="State*" value={address.state} error={errors.state} onChange={(v) => setA({ state: v })} />
              )}
            </div>
            <div className={spacing.pair}>
              {!address.state || cityList ? (
                <McSelectField icon={<Building2 className="w-5 h-5" />} label="City*" value={address.city} error={errors.city} onOpen={() => address.state && setSheet('city')} />
              ) : (
                <McField icon={<Building2 className="w-5 h-5" />} label="City*" value={address.city} error={errors.city} onChange={(v) => setA({ city: v })} />
              )}
              <McField icon={<Hash className="w-5 h-5" />} label="Postal Code*" value={address.postalCode} error={errors.postalCode} onChange={(v) => setA({ postalCode: v })} />
            </div>
            <McSelectField icon={<Clock className="w-5 h-5" />} label="Time Zone*" value={address.timeZone} error={errors.timeZone} onOpen={() => setSheet('timeZone')} />
          </div>
        </>
      );

    if (step === 1)
      return (
        <>
          <StepTitle title="Add Qualifications" text="Select all professional designations you hold." />
          <McSelectField
            icon={<GraduationCap className="w-5 h-5" />}
            label="Qualification*"
            value={quals.length ? `${quals.length} ${quals.length === 1 ? 'qualification' : 'qualifications'} selected` : ''}
            error={errors.quals}
            onOpen={() => setSheet('quals')}
          />
          {quals.length > 0 && (
            <>
              <p className="mt-6 mb-3 text-sm font-semibold text-mc-ink-2">Selected qualifications</p>
              <div className="space-y-3">
                {quals.map((q) => {
                  const state = q === NEEDS_STATE;
                  const region = state || q === NEEDS_PROVINCE;
                  const picked = regions[q] ?? [];
                  const short = qualificationShort(q);
                  const name = q.replace(/\s*\([^)]*\)\s*$/, '');
                  return (
                    <section key={q} data-error-key={q} className={`p-3.5 rounded-2xl bg-white border animate-in fade-in duration-200 ${errors[q] ? 'border-mc-error' : 'border-[#E4E7EC]'}`}>
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 shrink-0 rounded-xl bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
                          <GraduationCap className="w-[18px] h-[18px]" />
                        </span>
                        <p className="flex-1 min-w-0 text-sm leading-5">
                          <span className="font-bold text-mc-primary">{short}</span>
                          {name !== short && <span className="ml-1.5 text-mc-muted">{name}</span>}
                        </p>
                        <button
                          type="button"
                          onClick={() => setQuals((p) => p.filter((x) => x !== q))}
                          aria-label={`Remove ${q}`}
                          className="-mr-1.5 w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-mc-muted cursor-pointer active:bg-mc-page"
                        >
                          <Trash2 className="w-[18px] h-[18px]" />
                        </button>
                      </div>
                      {/* CPA-US: the states; CPA in Canada: the provinces (several of either) */}
                      {region && (
                        <div className="mt-3">
                          <McSelectField
                            icon={<MapPin className="w-5 h-5" />}
                            label={state ? 'Select State*' : 'Select Province*'}
                            value={picked.length > 1 ? `${picked.length} ${state ? 'states' : 'provinces'} selected` : (picked[0] ?? '')}
                            error={errors[q]}
                            onOpen={() => setSheet(state ? 'usStates' : 'province')}
                          />
                          {/* One shows in the field; chips only once there are several */}
                          {picked.length > 1 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {picked.map((st) => (
                                <Chip key={st} label={st} onRemove={() => setRegions((r) => ({ ...r, [q]: picked.filter((x) => x !== st) }))} />
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            </>
          )}
        </>
      );

    if (step === 2)
      return (
        <McLicenseDetails
          entries={setupLicenseTitles(quals, regions)}
          licenses={licenses}
          onChange={(title, l) => setLicenses((all) => ({ ...all, [title]: l }))}
        />
      );

    if (step === REVIEW) {
      const entries = setupLicenseTitles(quals, regions);
      return (
        <>
          <StepTitle title="Review your profile" text="Here's everything you've shared. Tap Edit on any section to make a change." />
          <div className="space-y-3">
            <ReviewCard n={1} title="Address" onEdit={() => edit(0)}>
              <p>{[address.address1, address.address2].filter(Boolean).join(', ')}</p>
              <p>{[address.city, `${address.state} ${address.postalCode}`.trim(), address.country].filter(Boolean).join(', ')}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-mc-muted">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {address.timeZone}
              </p>
            </ReviewCard>

            <ReviewCard n={2} title="Qualifications" onEdit={() => edit(1)}>
              <ul className="space-y-1.5">
                {quals.map((q) => (
                  <li key={q}>
                    <span className="font-semibold text-mc-ink">{qualificationShort(q)}</span>
                    {regions[q]?.length ? <span className="text-mc-muted"> · {regions[q].join(', ')}</span> : null}
                  </li>
                ))}
              </ul>
            </ReviewCard>

            <ReviewCard n={3} title="License Details" optional onEdit={() => edit(2)}>
              <ul className="space-y-1.5">
                {entries.map((e) => {
                  const p = licenseProgress(e.code, licenses[e.title] ?? blankLicense(e.code));
                  return (
                    <li key={e.title} className="flex items-center gap-2">
                      <span className="flex-1 min-w-0 truncate">{e.name}</span>
                      <span className={`shrink-0 text-xs font-semibold ${p === 100 ? 'text-[#067647]' : p > 0 ? 'text-mc-primary' : 'text-mc-muted'}`}>
                        {p === 100 ? 'Completed' : p > 0 ? `${p}% filled` : 'Not added'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </ReviewCard>

            <ReviewCard n={4} title="Topics of interest" optional onEdit={() => edit(3)}>
              {topics.length ? <Tags items={topics} /> : <NotAdded />}
            </ReviewCard>

            <ReviewCard n={5} title="Preferred formats" optional onEdit={() => edit(4)}>
              {formats.length ? <Tags items={formats} /> : <NotAdded />}
            </ReviewCard>
          </div>
        </>
      );
    }

    if (step === 4)
      return (
        <>
          <StepTitle title="Preferred formats" text="Select all learning formats you enjoy. You can change these later in your profile." optional />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Preferred formats">
            {LEARNING_FORMATS.map((f) => {
              const on = formats.includes(f);
              const Icon = FORMAT_ICON[f] ?? BookOpen;
              return (
                <button
                  key={f}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => setFormats((p) => (on ? p.filter((x) => x !== f) : [...p, f]))}
                  className={`h-10 px-3.5 rounded-full border flex items-center gap-1.5 text-[12px] cursor-pointer transition-colors ${
                    on ? 'bg-mc-primary-tint border-mc-primary text-mc-indigo font-semibold' : 'bg-white border-mc-line-strong text-mc-ink-2 font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {f}
                </button>
              );
            })}
          </div>
          {formats.length > 0 && (
            // Same count-and-clear row as Topics; below the options so they don't jump
            <div className="mt-4 flex items-center justify-between animate-in fade-in duration-200">
              <p className="text-[12px] font-medium text-mc-text">
                Selected formats
                <span className="ml-1.5 inline-flex min-w-5 h-5 px-1.5 rounded-full bg-mc-primary text-white text-[10.5px] font-bold items-center justify-center tabular-nums align-middle">{formats.length}</span>
              </p>
              <button type="button" onClick={() => setFormats([])} className="-my-2 h-9 px-1 text-[12px] font-semibold text-mc-primary cursor-pointer active:opacity-60">
                Clear all
              </button>
            </div>
          )}
        </>
      );

    return (
      <>
        <StepTitle title="Topics of interest" text="Help us recommend courses that suit you. Search for any topic, or add popular ones below." optional />

        <section>
          {/* Opens the full list, as in Profile > Learning Preference */}
          <button
            type="button"
            onClick={() => setSheet('topics')}
            className="w-full h-11 px-3 rounded-xl border border-mc-line-strong bg-white flex items-center gap-2 text-left cursor-pointer active:bg-mc-page"
            aria-label="Search topics"
          >
            <Search className="w-[18px] h-[18px] text-mc-muted shrink-0" aria-hidden="true" />
            <span className="flex-1 min-w-0 truncate text-sm text-[#98A2B3]">Search topics (e.g., Tax, Business Law, Leadership)</span>
          </button>
          {/* What's picked, under its own heading, with Clear all beside it */}
          {topics.length > 0 && (
            <div className="mt-4 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-medium text-mc-text">
                  Selected topics
                  <span className="ml-1.5 inline-flex min-w-5 h-5 px-1.5 rounded-full bg-mc-primary text-white text-[10.5px] font-bold items-center justify-center tabular-nums align-middle">{topics.length}</span>
                </p>
                <button type="button" onClick={() => setTopics([])} className="-my-2 h-9 px-1 text-[12px] font-semibold text-mc-primary cursor-pointer active:opacity-60">
                  Clear all
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {topics.map((t) => (
                  <Chip key={t} label={t} onRemove={() => setTopics((p) => p.filter((x) => x !== t))} />
                ))}
              </div>
            </div>
          )}
          <p className="mt-5 text-[12px] font-medium text-mc-text">Quick add</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK_TOPICS.filter((t) => !topics.includes(t)).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => addTopic(t)}
                className="h-8 pl-2 pr-3 rounded-lg border border-mc-line-strong bg-white flex items-center gap-1 text-[12px] text-mc-ink-2 cursor-pointer active:bg-mc-primary-tint"
              >
                <Plus className="w-3.5 h-3.5 text-mc-muted" aria-hidden="true" />
                {t}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs italic leading-[18px] text-mc-muted">Quick add shows our most-searched topics. Don't see yours? Search above to find and add any topic.</p>
        </section>

      </>
    );
  };

  const last = step === REVIEW;
  // License Details, topics and formats are optional
  const skippable = step >= 2 && !last;
  const skip = () => {
    setTried(false);
    go(fromReview ? REVIEW : step + 1);
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-white font-mc">
      <header className="shrink-0 bg-white border-b border-mc-line" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="relative h-14 px-2 flex items-center">
          <button type="button" onClick={back} className="w-11 h-11 flex items-center justify-center text-mc-ink-2 cursor-pointer" aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="absolute inset-x-16 text-center text-base font-semibold text-mc-ink-2 pointer-events-none">Complete your profile</h1>
          {/* Only the optional steps can be skipped */}
          {skippable && (
            <button
              key={step}
              type="button"
              onClick={skip}
              className="ml-auto h-11 px-3 text-sm font-semibold text-mc-primary cursor-pointer active:opacity-60 animate-in fade-in duration-200"
            >
              Skip
            </button>
          )}
        </div>

        {/* Progress: one segment per step; finished ones can be tapped to go back */}
        <div className="px-4 pb-3">
          <div className="flex items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
            {STEPS.map((name, i) => {
              // Editing from Review: every other step is already done
              const state = i === step ? 'current' : i < step || fromReview ? 'done' : 'next';
              return (
                <button
                  key={name}
                  type="button"
                  disabled={state !== 'done'}
                  onClick={() => {
                    setTried(false);
                    go(i);
                  }}
                  className="flex-1 py-1.5 cursor-pointer disabled:cursor-default"
                  aria-label={state === 'done' ? `Back to ${name}` : name}
                >
                  <span className="block h-1.5 rounded-full bg-mc-line overflow-hidden">
                    <span
                      className="block h-full rounded-full bg-mc-primary transition-[width] duration-500 ease-out"
                      style={{ width: state === 'next' ? '0%' : '100%' }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-1">
            <p className="min-w-0 truncate text-[12px] leading-5">
              <span className="font-semibold text-mc-primary tabular-nums">
                Step {step + 1} of {STEPS.length}
              </span>
              <span className="text-mc-muted"> · </span>
              <span key={step} className="font-semibold text-mc-ink animate-in fade-in slide-in-from-bottom-1 duration-200">
                {STEPS[step]}
              </span>
            </p>
          </div>
        </div>
      </header>

      <div key={step} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-6 pb-6 animate-in fade-in slide-in-from-right-2 duration-200">
        {body()}
      </div>

      <footer className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
        <McButton size="md" onClick={next}>
          {last ? 'Complete Setup' : fromReview ? 'Save & Review' : 'Next'}
        </McButton>
      </footer>

      {/* Pickers */}
      <McSingleSheet
        isOpen={sheet === 'country'}
        title="Country"
        options={COUNTRIES}
        value={address.country || null}
        onClose={() => setSheet(null)}
        onSelect={(country) => {
          if (country !== address.country) setA({ country, state: '', city: '' });
          setSheet(null);
        }}
      />
      <McSingleSheet
        isOpen={sheet === 'state'}
        title="State"
        options={stateList ?? []}
        value={address.state || null}
        onClose={() => setSheet(null)}
        onSelect={(state) => {
          if (state !== address.state) setA({ state, city: '' });
          setSheet(null);
        }}
      />
      <McSingleSheet
        isOpen={sheet === 'city'}
        title="City"
        options={cityList ?? []}
        value={address.city || null}
        onClose={() => setSheet(null)}
        onSelect={(city) => {
          setA({ city });
          setSheet(null);
        }}
      />
      <McSingleSheet
        isOpen={sheet === 'timeZone'}
        title="Time Zone"
        options={TIME_ZONES}
        value={address.timeZone || null}
        onClose={() => setSheet(null)}
        onSelect={(timeZone) => {
          setA({ timeZone });
          setSheet(null);
        }}
      />
      <McQualificationSheet
        isOpen={sheet === 'quals'}
        selected={quals}
        onClose={() => setSheet(null)}
        onSelect={(next) => {
          setQuals(next);
          setSheet(null);
        }}
      />
      <McMultiSheet
        isOpen={sheet === 'usStates'}
        title="Select State"
        options={US_STATES}
        selected={regions[NEEDS_STATE] ?? []}
        doneLabel="Select"
        onClose={() => setSheet(null)}
        onDone={(v) => {
          setRegions((r) => ({ ...r, [NEEDS_STATE]: v }));
          setSheet(null);
        }}
      />
      <McMultiSheet
        isOpen={sheet === 'province'}
        title="Select Province"
        options={CANADA_PROVINCES}
        selected={regions[NEEDS_PROVINCE] ?? []}
        doneLabel="Select"
        onClose={() => setSheet(null)}
        onDone={(v) => {
          setRegions((r) => ({ ...r, [NEEDS_PROVINCE]: v }));
          setSheet(null);
        }}
      />

      <TopicSheet
        isOpen={sheet === 'topics'}
        title="Topics of interest"
        options={ALL_TOPICS}
        selected={topics}
        onClose={() => setSheet(null)}
        onDone={(t) => {
          setTopics(t);
          setSheet(null);
        }}
      />

      {done && (
        <SetupComplete
          onContinue={() =>
            onDone({
              address,
              qualifications: quals,
              regions: Object.fromEntries(Object.entries(regions).filter(([q]) => quals.includes(q))),
              topics,
              formats,
              licenses,
            })
          }
        />
      )}
    </div>
  );
};
