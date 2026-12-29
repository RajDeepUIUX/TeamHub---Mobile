import React from 'react';
import { Fingerprint } from 'lucide-react';
import { McButton } from '../common/McUi';
import { writeSession } from '../../../utils/studioSession';

/** The choice made here; Account Settings > Biometric Login starts from it */
export const BIOMETRIC_KEY = 'mc.biometric';

/** After signing in: offer Face ID / fingerprint login instead of the password */
export const McBiometricSetup: React.FC<{ onEnable: () => void; onSkip: () => void }> = ({ onEnable, onSkip }) => (
  <div className="relative flex-1 min-h-0 overflow-y-auto no-scrollbar bg-mc-page flex flex-col">
    {/* Faint dots fading in towards the bottom */}
    <div
      className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none"
      style={{
        backgroundImage: 'radial-gradient(rgba(102,112,133,0.22) 1px, transparent 1.2px)',
        backgroundSize: '14px 14px',
        maskImage: 'linear-gradient(to bottom, transparent, #000)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent, #000)',
      }}
      aria-hidden="true"
    />
    <div className="relative flex-1 flex flex-col justify-center px-5" style={{ paddingTop: 'var(--safe-top)', paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
      <Fingerprint className="w-20 h-20 mx-auto text-mc-primary stroke-[1.5]" aria-hidden="true" />
      <h1 className="mt-8 text-center text-2xl font-semibold text-mc-ink">Enable Biometric login</h1>
      <p className="mt-3 text-center text-sm leading-6 text-mc-muted">Log in to MYCPE ONE using your phone’s Face ID / fingerprint instead of your password.</p>
      <McButton
        className="mt-8"
        onClick={() => {
          writeSession(BIOMETRIC_KEY, true);
          onEnable();
        }}
      >
        Enable Biometric login
      </McButton>
      <button
        type="button"
        onClick={() => {
          writeSession(BIOMETRIC_KEY, false);
          onSkip();
        }}
        className="mt-4 w-full h-14 rounded-xl border border-mc-primary text-base font-semibold text-mc-primary bg-white active:bg-mc-primary-soft cursor-pointer"
      >
        Skip for now
      </button>
    </div>
  </div>
);
