import React from 'react';
import { ExternalLink, Facebook, Instagram, Linkedin, Twitter, Youtube } from 'lucide-react';
import { McPageHeader } from '../common/McPage';

/** About MYCPE ONE: the live app's text, as is */
const PARAGRAPHS = [
  '🚀 Welcome to MYCPE ONE! Your ultimate learning companion designed for professionals like you. Whether you’re growing your practices 🏢 or advancing your career 📈, we’re here to support you every step of the way.',
  'With MYCPE ONE, learning is no longer a chore-it’s your personal, on-the-go professional toolkit. From 🎧audio-based courses and self-study programs to engaging 🎙️podcasts and much more, we’ve made sure you have everything you need to learn your way, anytime, anywhere.',
  '✅ And compliance? We make it effortless! Track your credits, access state-specific compliance reports, and stay informed with timely reminders-so you can focus on what truly matters: growing your career.',
  '💡 This isn’t just an app-it’s our passion project ❤️. At MYCPE ONE, we’re dedicated to empowering professionals like you to reach your fullest potential.',
  'Let’s take your professional journey to the next level-together!',
];

const SOCIAL = [
  { label: 'Facebook', icon: Facebook, href: 'https://www.facebook.com/mycpeone' },
  { label: 'Twitter', icon: Twitter, href: 'https://twitter.com/mycpeone' },
  { label: 'LinkedIn', icon: Linkedin, href: 'https://www.linkedin.com/company/mycpeone' },
  { label: 'Instagram', icon: Instagram, href: 'https://www.instagram.com/mycpeone' },
  { label: 'YouTube', icon: Youtube, href: 'https://www.youtube.com/@mycpeone' },
];

export const McAbout: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="relative flex-1 min-h-0 flex flex-col bg-white">
    <McPageHeader title="About MYCPE ONE" onBack={onBack} />
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 32px)' }}>
      {/* Logo banner */}
      <div className="h-[92px] rounded-[20px] bg-linear-to-br from-[#F3F1FD] via-[#EDEBFC] to-[#E0E4FB] border border-[#E4E0FA] flex items-center justify-center">
        <img src="/brand/logo-horizontal.png" alt="MYCPE ONE" className="h-8 w-auto" draggable={false} />
      </div>

      <div className="mt-5 space-y-4 text-[14px] leading-[25px] text-mc-ink-2">
        {PARAGRAPHS.map((p, i) => (
          <p key={i} className={i === PARAGRAPHS.length - 1 ? 'font-semibold text-mc-ink' : ''}>
            {p}
          </p>
        ))}
      </div>

      <a
        href="https://my-cpe.com/about"
        target="_blank"
        rel="noreferrer"
        className="mt-5 h-11 px-4 rounded-xl border border-mc-primary-soft bg-mc-primary-tint inline-flex items-center gap-2 text-sm font-semibold text-mc-primary active:bg-mc-primary-soft"
      >
        my-cpe.com/about
        <ExternalLink className="w-4 h-4" aria-hidden="true" />
      </a>

      <div className="mt-6 pt-5 border-t border-mc-line">
        <p className="text-xs font-semibold uppercase tracking-wide text-mc-muted">Follow us</p>
        <div className="mt-3 flex gap-3">
          {SOCIAL.map(({ label, icon: Icon, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              className="w-12 h-12 rounded-full bg-mc-primary-tint border border-mc-primary-soft text-mc-ink-2 flex items-center justify-center active:scale-95 active:bg-mc-primary-soft transition-transform"
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </div>
  </div>
);
