import React from 'react';

/**
 * Non subscribers: the dark "Unlock Annual Access" card. Home shows it with Maybe Later (hides it); Profile always
 * shows it, without Maybe Later. One card, so both stay the same.
 */
export const McSubscribeCard: React.FC<{ onSubscribe: () => void; onLater?: () => void }> = ({ onSubscribe, onLater }) => (
  <section className={`rounded-[28px] bg-mc-ink px-6 pt-6 ${onLater ? 'pb-4' : 'pb-6'}`}>
    <h2 className="text-xl leading-[30px] font-semibold text-white">Unlock Annual Access to News &amp; CPE Subscription</h2>
    <p className="mt-1.5 text-sm leading-5 text-[#98A2B3]">Subscribe to get access to 15,000+ Hrs of CPE courses.</p>
    <button
      type="button"
      onClick={onSubscribe}
      className="mt-2 w-full h-10 rounded-xl bg-white text-mc-primary text-sm font-semibold active:bg-mc-primary-tint cursor-pointer"
    >
      Subscribe @ $199/yr
    </button>
    {onLater && (
      <button type="button" onClick={onLater} className="mt-1.5 w-full h-8 text-xs font-medium text-white active:text-mc-line-strong cursor-pointer">
        Maybe Later
      </button>
    )}
  </section>
);
