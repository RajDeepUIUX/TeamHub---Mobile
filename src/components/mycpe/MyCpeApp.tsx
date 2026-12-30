import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useProduct } from '../../context/ProductContext';
import { MYCPE_ACCOUNT_TYPES, MYCPE_USER_TYPES, MyCpeAccountType, MyCpeUserType } from '../../types/mycpe';
import { ProductSwitcher } from '../product/ProductSwitcher';
import { McSplash } from './auth/McSplash';
import { McOnboarding } from './auth/McOnboarding';
import { McSignIn } from './auth/McSignIn';
import { McSignUp } from './auth/McSignUp';
import { McVerifyCode } from './auth/McVerifyCode';
import { McBiometricSetup } from './auth/McBiometricSetup';
import { McProfileSetup } from './auth/McProfileSetup';
import { McSubscribe } from './subscription/McSubscribe';
import { McMain, McView } from './home/McMain';
import { McPending } from './common/McPage';
import { DEFAULT_ACCOUNT, GUEST_HOME, McAccount, McHomeState, NEW_HOME, RETURNING_HOME } from './data/mycpeHomeData';
import { MyCpePlanId } from './data/mycpeAuthData';
import { readSession, writeSession } from '../../utils/studioSession';

/** 'forgot' and the Subscriber's 'home' are stand-ins until their designs are added */
type McStage = 'splash' | 'onboarding' | 'signin' | 'verify' | 'biometric' | 'signup' | 'setup' | 'plans' | 'forgot' | 'home';
const STAGES: McStage[] = ['splash', 'onboarding', 'signin', 'verify', 'biometric', 'signup', 'setup', 'plans', 'forgot', 'home'];

/** ?screen=signup opens a MyCPE screen directly; home / profile / certificates take &new=1 for a new account */
const params = () => new URLSearchParams(window.location.search);
const initialPage = () => {
  const s = params().get('screen');
  return s === 'profile' || s === 'certificates' || s === 'ai-upload' ? s : undefined;
};
const fromUrl = () => params().has('screen');
/** A ?screen= link opens there; otherwise the screen open before a reload (after a code change), else the splash */
const initialStage = (): McStage =>
  initialPage() ? 'home' : (STAGES.find((x) => x === params().get('screen')) ?? (fromUrl() ? undefined : STAGES.find((x) => x === readSession<McStage>('mc.app.stage'))) ?? 'splash');
/** Kept for a reload, unless a ?screen= link says where to open */
const kept = <T,>(key: string): T | undefined => (fromUrl() ? undefined : readSession<T>(`mc.app.${key}`));
/** A guest hasn't signed in: no name or email anywhere */
const GUEST_ACCOUNT: McAccount = { firstName: '', lastName: '', email: '' };
/** Which account a Home belongs to, and the Home each account starts on */
const kindOf = (h: McHomeState): MyCpeAccountType => (h.guest ? 'Guest User' : h.newAccount ? 'New Sign Up' : 'Existing User');
const homeFor = (t: MyCpeAccountType) => (t === 'Guest User' ? GUEST_HOME : t === 'New Sign Up' ? NEW_HOME : RETURNING_HOME);

interface MyCpeAppProps {
  userType: MyCpeUserType;
  onUserTypeChange: (type: MyCpeUserType) => void;
  /** Guest User / New Sign Up / Existing User: switching it opens Home as that account */
  accountType: MyCpeAccountType;
  onAccountTypeChange: (type: MyCpeAccountType) => void;
  /** Real phone: no studio toolbar, so its switches show in the app */
  isPhone?: boolean;
}

/**
 * MyCPE experience: completely separate from HRMS (Staff / Manager / Client). No shared screens, navigation,
 * theme or data. Everything for MyCPE lives under components/mycpe; screens are added here as they're specified.
 */
export const MyCpeApp: React.FC<MyCpeAppProps> = ({ userType, onUserTypeChange, accountType, onAccountTypeChange, isPhone = false }) => {
  const { onSwitchProduct } = useProduct();
  const [stage, setStage] = useState<McStage>(initialStage);
  const [account, setAccount] = useState<McAccount>(() => kept<McAccount>('account') ?? DEFAULT_ACCOUNT);
  // A Subscriber's plan (the prototype's Subscriber switch starts on Silver)
  const [plan, setPlan] = useState<MyCpePlanId>(() => kept<MyCpePlanId>('plan') ?? 'Silver');
  const [home, setHome] = useState<McHomeState>(() => {
    const saved = kept<McHomeState>('home');
    return saved && kindOf(saved) === accountType ? saved : homeFor(accountType);
  });
  // Just signed up: Plans, then Complete your profile, before Home
  const [settingUp, setSettingUp] = useState<boolean>(() => kept<boolean>('settingUp') ?? false);
  useEffect(() => writeSession('mc.app.settingUp', settingUp), [settingUp]);
  // Picked at sign up, carried into profile setup
  const [signupQuals, setSignupQuals] = useState<string[]>(() => kept<string[]>('signupQuals') ?? []);
  useEffect(() => writeSession('mc.app.signupQuals', signupQuals), [signupQuals]);
  // Bumped to start Home afresh with the other account's data
  const [mainKey, setMainKey] = useState(0);
  // What's open in the app, so switching account shows the same screen with that account's data
  const view = useRef<McView | undefined>(kept<McView>('view'));
  useEffect(() => {
    writeSession('mc.app.stage', stage);
    writeSession('mc.app.account', account);
    writeSession('mc.app.plan', plan);
    writeSession('mc.app.home', home);
  }, [stage, account, plan, home]);

  // The Guest User / New Sign Up / Existing User switch: straight to that account's Home, no sign-out and sign-in
  useEffect(() => {
    if (kindOf(home) === accountType) return;
    setHome(homeFor(accountType));
    setSettingUp(false);
    setStage('home');
    setMainKey((k) => k + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountType]);

  // Plans are only for Non Subscribers (just signed up: on to Complete your profile)
  useEffect(() => {
    if (userType === 'Subscriber' && stage === 'plans') setStage(settingUp ? 'setup' : 'home');
  }, [userType, stage, settingUp]);

  // One-Time Code sign in: where the code went (kept for a reload, and for Back to Sign In)
  const [codeEmail, setCodeEmail] = useState<string>(() => kept<string>('codeEmail') ?? '');
  useEffect(() => writeSession('mc.app.codeEmail', codeEmail), [codeEmail]);

  const signIn = () => {
    setSettingUp(false);
    setHome(RETURNING_HOME);
    onAccountTypeChange('Existing User');
    setStage('home');
  };

  /** Prototype switches for phones: Subscriber / Non Subscriber and HRMS / MyCPE */
  const switches = (
    <div className="space-y-2">
      <div role="radiogroup" aria-label="MyCPE user" className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-mc-line">
        {MYCPE_USER_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={t === userType}
            onClick={() => onUserTypeChange(t)}
            className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${t === userType ? 'bg-white text-mc-primary shadow-2xs' : 'text-mc-text'}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div role="radiogroup" aria-label="MyCPE account" className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-mc-line">
        {MYCPE_ACCOUNT_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={t === accountType}
            onClick={() => onAccountTypeChange(t)}
            className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${t === accountType ? 'bg-white text-mc-primary shadow-2xs' : 'text-mc-text'}`}
          >
            {t}
          </button>
        ))}
      </div>
      <ProductSwitcher />
    </div>
  );

  const screen = () => {
    switch (stage) {
      case 'splash':
        return <McSplash onDone={() => setStage('onboarding')} />;
      case 'onboarding':
        return <McOnboarding onGetStarted={() => setStage(accountType === 'Guest User' ? 'home' : 'signup')} onHaveAccount={() => setStage('signin')} />;
      case 'signin':
        return (
          <McSignIn
            initialEmail={codeEmail || undefined}
            initialMethod={codeEmail ? 'code' : 'password'}
            onSignIn={() => setStage('biometric')}
            onSendCode={(email) => {
              setCodeEmail(email);
              setStage('verify');
            }}
            onForgot={() => setStage('forgot')}
            onSignUp={() => setStage('signup')}
          />
        );
      case 'verify':
        // One-Time Code sign in
        return <McVerifyCode email={codeEmail} onVerified={() => setStage('biometric')} onBack={() => setStage('signin')} />;
      case 'biometric':
        return (
          <McBiometricSetup
            onEnable={() => {
              setCodeEmail('');
              signIn();
            }}
            onSkip={() => {
              setCodeEmail('');
              signIn();
            }}
          />
        );
      case 'signup':
        return (
          <McSignUp
            onSignIn={() => setStage('signin')}
            onCreated={(created, quals) => {
              // A new account: no plan yet, the first-time Home. Plans come first, then Complete your profile
              setAccount(created);
              setSignupQuals(quals);
              setHome(NEW_HOME);
              onAccountTypeChange('New Sign Up');
              onUserTypeChange('Non Subscriber');
              setSettingUp(true);
              setStage('plans');
            }}
          />
        );
      case 'setup':
        // Complete your profile: Address, Qualifications, License Details, Preferences
        return (
          <McProfileSetup
            qualifications={signupQuals}
            onBack={() => setStage('plans')}
            onDone={(setup) => {
              // Into the first-time Home, with what setup collected (the plan picked before is kept)
              setHome((h) => ({ ...h, setup }));
              setSettingUp(false);
              setStage('home');
            }}
          />
        );
      case 'plans':
        return (
          <McSubscribe
            onClose={() => setStage(settingUp ? 'setup' : 'home')}
            onSubscribe={(p) => {
              setPlan(p);
              onUserTypeChange('Subscriber');
              setStage(settingUp ? 'setup' : 'home');
            }}
          />
        );
      case 'home':
        return (
          <McMain
            key={mainKey}
            account={home.guest ? GUEST_ACCOUNT : account}
            home={home}
            plan={userType === 'Subscriber' && !home.guest ? plan : null}
            onHomeChange={(patch) => setHome((h) => ({ ...h, ...patch }))}
            onSubscribed={(p) => {
              setPlan(p);
              onUserTypeChange('Subscriber');
            }}
            onAccountChange={setAccount}
            onCreateAccount={() => setStage('signup')}
            onSignIn={() => setStage('signin')}
            onLogout={() => {
              view.current = undefined;
              writeSession('mc.app.view', undefined);
              setStage('signin');
            }}
            initialPage={initialPage()}
            initialView={initialPage() ? undefined : view.current}
            onViewChange={(v) => {
              view.current = v;
              writeSession('mc.app.view', v);
            }}
            switches={isPhone ? switches : undefined}
          />
        );
      default:
        return <McPending title="Forgot Password" />;
    }
  };

  const canGoBack = stage === 'forgot';
  // A guest who tapped Create Account can go back to browsing
  const guestSignup = stage === 'signup' && accountType === 'Guest User';
  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-white font-mc text-mc-ink select-none">
      {screen()}

      {(canGoBack || guestSignup || (isPhone && ['onboarding', 'signin', 'signup'].includes(stage))) && (
        <button
          type="button"
          onClick={() => (guestSignup ? setStage('home') : canGoBack ? setStage('signin') : onSwitchProduct(null))}
          className="absolute left-2 z-10 w-10 h-10 flex items-center justify-center text-mc-ink-2 cursor-pointer"
          style={{ top: 'calc(var(--safe-top) + 6px)' }}
          aria-label={guestSignup ? 'Back' : canGoBack ? 'Back to Sign In' : 'Back to HRMS / MyCPE selection'}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}

    </div>
  );
};
