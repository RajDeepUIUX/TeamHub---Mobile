import React from 'react';
import { Award, BookOpen, CalendarDays, ChevronRight, CircleAlert, CircleCheck, Clock3, Headphones, Info, PlayCircle, RotateCw, Star, TriangleAlert, Video, WifiOff } from 'lucide-react';
import { formatDate } from '../certificates/certModel';
import { AiCourse, AiCourseType, AiTarget, Block, ERROR_TEXT } from './assistantData';

export interface BlockHandlers {
  enrolled: string[];
  subscribed: boolean;
  onTarget: (t: AiTarget) => void;
  onPrompt: (p: string) => void;
}

/* ----------------------------------- Text ----------------------------------- */

/** **bold** and [links](url) inside a line */
const inline = (s: string): React.ReactNode[] =>
  s.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i} className="font-semibold text-mc-ink">{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link)
      return (
        <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" className="font-medium text-mc-link underline underline-offset-2">
          {link[1]}
        </a>
      );
    return part;
  });

/** Paragraphs, bullet and numbered lists */
export const RichText: React.FC<{ text: string }> = ({ text }) => (
  <div className="space-y-2">
    {text.split(/\n{2,}/).map((para, i) => {
      const lines = para.split('\n');
      const bullets = lines.filter((l) => /^[-•] /.test(l));
      const numbered = lines.filter((l) => /^\d+\. /.test(l));
      const lead = lines.filter((l) => !/^([-•]|\d+\.) /.test(l));
      return (
        <div key={i} className="space-y-1.5">
          {lead.length > 0 && <p>{inline(lead.join(' '))}</p>}
          {bullets.length > 0 && (
            <ul className="pl-4 list-disc space-y-1 marker:text-mc-primary">
              {bullets.map((l) => (
                <li key={l}>{inline(l.slice(2))}</li>
              ))}
            </ul>
          )}
          {numbered.length > 0 && (
            <ol className="pl-5 list-decimal space-y-1 marker:font-semibold marker:text-mc-muted">
              {numbered.map((l) => (
                <li key={l}>{inline(l.replace(/^\d+\. /, ''))}</li>
              ))}
            </ol>
          )}
        </div>
      );
    })}
  </div>
);

/* ---------------------------------- Courses ---------------------------------- */

const TYPE_ICON: Record<AiCourseType, React.ComponentType<{ className?: string }>> = { 'On-Demand': PlayCircle, Podcasts: Headphones, 'E-Books': BookOpen, Webinar: Video };
const credits = (n: number) => `${n} ${n === 1 ? 'Credit' : 'Credits'}`;

const Meta: React.FC<{ icon: React.ComponentType<{ className?: string }>; children: React.ReactNode; tone?: string }> = ({ icon: Icon, children, tone = 'text-[#98A2B3]' }) => (
  <span className="inline-flex items-center gap-1 whitespace-nowrap">
    <Icon className={`w-3.5 h-3.5 ${tone}`} aria-hidden="true" />
    {children}
  </span>
);

/** Compact recommendation: title, type · credits · rating, and what can be done with it */
const CourseCard: React.FC<{ course: AiCourse; h: BlockHandlers }> = ({ course: c, h }) => {
  const enrolled = h.enrolled.includes(c.id);
  const locked = c.access === 'subscription' && !h.subscribed;
  const label = enrolled ? 'Continue Learning' : locked ? 'View Course' : 'Start Learning';
  const open = () => h.onTarget({ kind: 'course', title: c.title });
  return (
    <li className="p-3 rounded-xl bg-white border border-[#E4E7EC] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <button type="button" onClick={open} className="block w-full text-left text-sm leading-5 font-semibold text-mc-ink-2 [overflow-wrap:anywhere] cursor-pointer active:text-mc-primary">
        {c.title}
      </button>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-4 text-mc-text">
        <Meta icon={TYPE_ICON[c.type]}>{c.type}</Meta>
        <Meta icon={Award}>{credits(c.credits)}</Meta>
        <Meta icon={Star} tone="text-[#F79009] fill-[#F79009]">
          {c.rating.toFixed(1)}
        </Meta>
        {c.access === 'free' && <span className="h-5 px-1.5 rounded-md bg-[#ECFDF3] text-[10.5px] font-semibold text-[#067647] flex items-center">Free</span>}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        {enrolled ? <span className="text-xs font-medium text-[#067647]">Enrolled</span> : locked ? <span className="text-xs text-mc-muted">Included with a subscription</span> : <span />}
        <button
          type="button"
          onClick={open}
          className={`h-8 px-3 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer ${enrolled || !locked ? 'bg-mc-primary text-white active:opacity-90' : 'bg-mc-primary-tint text-mc-primary active:bg-mc-primary-soft'}`}
        >
          {label}
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
};

/* ------------------------------------ Blocks ------------------------------------ */

const Bar: React.FC<{ value: number; max: number }> = ({ value, max }) => (
  <div className="h-1.5 rounded-full bg-mc-line overflow-hidden" aria-hidden="true">
    <div className={`h-full rounded-full ${value >= max ? 'bg-[#17B26A]' : 'bg-mc-primary'}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
  </div>
);

const NOTICE = {
  info: { icon: Info, box: 'bg-[#F5F8FF] border-[#D1E0FF]', ink: 'text-[#2D31A6]' },
  warning: { icon: TriangleAlert, box: 'bg-[#FFFAEB] border-[#FEDF89]', ink: 'text-[#B54708]' },
  error: { icon: CircleAlert, box: 'bg-[#FEF3F2] border-[#FECDCA]', ink: 'text-[#B42318]' },
};

/** True when the block reads as a chat bubble (text); the rest use the response's full width */
export const isBubble = (b: Block) => b.type === 'text';

export const BlockView: React.FC<{ block: Block; h: BlockHandlers; last: boolean }> = ({ block: b, h, last }) => {
  switch (b.type) {
    case 'text':
      return <RichText text={b.text} />;

    case 'courses':
      return (
        <ul className="space-y-2">
          {b.courses.map((c) => (
            <CourseCard key={c.id} course={c} h={h} />
          ))}
        </ul>
      );

    case 'webinars':
      return (
        <ul className="space-y-2">
          {b.webinars.map((w) => (
            <li key={w.id} className="p-3 rounded-xl bg-white border border-[#E4E7EC] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <button type="button" onClick={() => h.onTarget({ kind: 'course', title: w.title })} className="block w-full text-left text-sm leading-5 font-semibold text-mc-ink-2 cursor-pointer active:text-mc-primary">
                {w.title}
              </button>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-4 text-mc-text">
                <Meta icon={CalendarDays}>{formatDate(w.date)}</Meta>
                <Meta icon={Clock3}>{w.time}</Meta>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-4 text-mc-text">
                <Meta icon={Award}>{credits(w.credits)}</Meta>
                {w.rating !== undefined && (
                  <Meta icon={Star} tone="text-[#F79009] fill-[#F79009]">
                    {w.rating.toFixed(1)}
                  </Meta>
                )}
              </div>
              <div className="mt-2.5 flex justify-end">
                <button type="button" onClick={() => h.onTarget({ kind: 'course', title: w.title })} className="h-8 px-3 rounded-full bg-mc-primary text-white text-xs font-semibold flex items-center gap-1 cursor-pointer active:opacity-90">
                  View Webinar
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      );

    case 'compliance':
      return (
        <ul className="space-y-2">
          {b.items.map((c) => {
            const pending = Math.max(0, c.required - c.earned);
            return (
              <li key={c.qualification + c.jurisdiction} className="p-3 rounded-xl bg-white border border-[#E4E7EC]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm leading-5 font-semibold text-mc-ink-2">
                      {c.qualification} – {c.jurisdiction}
                    </p>
                    <p className="text-xs leading-4 text-mc-muted">{c.cycle}</p>
                  </div>
                  <span className={`shrink-0 h-6 px-2 rounded-full text-[10.5px] font-semibold flex items-center ${pending ? 'bg-[#FFFAEB] text-[#B54708]' : 'bg-[#ECFDF3] text-[#067647]'}`}>
                    {pending ? 'In Progress' : 'Compliant'}
                  </span>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between text-xs">
                  <span className="text-mc-text">Total credits</span>
                  <span className="text-mc-ink-2">
                    <strong className="font-semibold">{c.earned}</strong> of {c.required} · <span className="text-[#B54708] font-medium">{pending} pending</span>
                  </span>
                </div>
                <div className="mt-1.5">
                  <Bar value={c.earned} max={c.required} />
                </div>
                {c.special.map((s) => (
                  <div key={s.label} className="mt-2.5 pt-2.5 border-t border-mc-line">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-mc-text">{s.label} (subject area)</span>
                      <span className="text-mc-ink-2">
                        <strong className="font-semibold">{s.earned}</strong> of {s.required}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <Bar value={s.earned} max={s.required} />
                    </div>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
      );

    case 'requirements':
      return (
        <div className="rounded-xl bg-white border border-[#E4E7EC] overflow-hidden">
          <p className="px-3 py-2.5 text-sm font-semibold text-mc-ink-2 bg-[#F8F7FE] border-b border-[#E6E2FB]">{b.title}</p>
          {b.sections.map((s) => (
            <div key={s.heading} className="px-3 py-2.5 border-b last:border-b-0 border-mc-line">
              <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-mc-muted">{s.heading}</p>
              <dl className="text-[12px] leading-5">
                {s.rows.map(([k, v]) => (
                  <div key={k} className="py-0.5 flex justify-between gap-3">
                    <dt className="text-mc-text">{k}</dt>
                    <dd className="font-semibold text-mc-ink-2 text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      );

    case 'plans':
      return (
        <ul className="space-y-2">
          {b.plans.map((p) => (
            <li key={p.id} className={`p-3 rounded-xl bg-white border ${b.current === p.id ? 'border-mc-primary' : 'border-[#E4E7EC]'}`}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[14px] font-semibold text-mc-ink-2">{p.id}</p>
                <p className="text-sm text-mc-text">
                  <strong className="text-lg font-semibold text-mc-ink">{p.price}</strong>/year
                </p>
              </div>
              {b.current === p.id && <p className="mt-0.5 text-xs font-semibold text-mc-primary">Your current plan</p>}
              <ul className="mt-2 space-y-1">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-1.5 text-xs leading-4 text-mc-text">
                    <CircleCheck className="w-3.5 h-3.5 shrink-0 text-[#17B26A]" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => h.onTarget({ kind: 'plans', plan: p.id })}
                className="mt-3 w-full h-9 rounded-full bg-mc-primary-tint text-mc-primary text-[12px] font-semibold cursor-pointer active:bg-mc-primary-soft"
              >
                {b.current === p.id ? 'View Plan' : 'Explore Plan'}
              </button>
            </li>
          ))}
        </ul>
      );

    case 'enrolled':
      return (
        <div className="p-3.5 rounded-xl bg-white border border-[#ABEFC6]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#ECFDF3] text-[#079455] flex items-center justify-center shrink-0">
              <CircleCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <p className="text-[14px] font-semibold text-mc-ink">You're enrolled!</p>
          </div>
          <p className="mt-2 text-sm leading-5 text-mc-text">
            You have successfully enrolled in <strong className="font-semibold text-mc-ink-2">{b.course.title}</strong>.
          </p>
          <p className="mt-1 text-xs leading-4 text-mc-muted">A confirmation email has been sent to {b.email}.</p>
          <button type="button" onClick={() => h.onTarget({ kind: 'course', title: b.course.title })} className="mt-3 w-full h-10 rounded-full bg-mc-primary text-white text-sm font-semibold cursor-pointer active:opacity-90">
            Open Course
          </button>
        </div>
      );

    case 'notice': {
      const n = NOTICE[b.tone];
      return (
        <div className={`p-3 rounded-xl border flex items-start gap-2.5 ${n.box}`}>
          <n.icon className={`w-[18px] h-[18px] mt-px shrink-0 ${n.ink}`} aria-hidden="true" />
          <div className="min-w-0">
            <p className={`text-sm leading-5 font-semibold ${n.ink}`}>{b.title}</p>
            <p className="mt-0.5 text-[12px] leading-[18px] text-mc-text">{b.text}</p>
          </div>
        </div>
      );
    }

    case 'action':
      return (
        <button
          type="button"
          onClick={() => h.onTarget(b.target)}
          disabled={b.target.kind === 'retry' && !last}
          className="h-10 px-4 rounded-full bg-mc-primary text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer active:opacity-90 disabled:bg-mc-primary-soft disabled:cursor-default"
        >
          {b.target.kind === 'retry' && <RotateCw className="w-4 h-4" aria-hidden="true" />}
          {b.label}
          {b.target.kind !== 'retry' && <ChevronRight className="w-4 h-4" aria-hidden="true" />}
        </button>
      );

    case 'suggestions':
      return <Suggestions prompts={b.prompts} onPick={h.onPrompt} disabled={!last} />;

    case 'error': {
      const e = ERROR_TEXT[b.kind];
      const Icon = b.kind === 'network' ? WifiOff : CircleAlert;
      return (
        <div className="p-3 rounded-xl bg-[#FEF3F2] border border-[#FECDCA]">
          <div className="flex items-start gap-2.5">
            <Icon className="w-[18px] h-[18px] mt-px shrink-0 text-[#B42318]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm leading-5 font-semibold text-[#B42318]">{e.title}</p>
              <p className="mt-0.5 text-[12px] leading-[18px] text-mc-text">{e.text}</p>
            </div>
          </div>
          {(e.retry || b.kind === 'session') && last && (
            <button
              type="button"
              onClick={() => h.onTarget(e.retry ? { kind: 'retry' } : { kind: 'signin' })}
              className="mt-2.5 ml-7 h-9 px-3.5 rounded-full bg-white border border-[#FECDCA] text-[12px] font-semibold text-[#B42318] inline-flex items-center gap-1.5 cursor-pointer active:bg-[#FEE4E2]"
            >
              {e.retry && <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />}
              {e.retry ? 'Retry' : 'Sign In Again'}
            </button>
          )}
        </div>
      );
    }
  }
};

/** Prompts to tap: compact outlined pills that wrap */
export const Suggestions: React.FC<{ prompts: string[]; onPick: (p: string) => void; disabled?: boolean }> = ({ prompts, onPick, disabled }) => (
  <div className="flex flex-wrap gap-2">
    {prompts.map((p) => (
      <button
        key={p}
        type="button"
        disabled={disabled}
        onClick={() => onPick(p)}
        className="min-h-9 px-3.5 py-1.5 rounded-full border border-[#C9C2F7] bg-white text-[12px] leading-[18px] font-medium text-mc-primary text-left cursor-pointer active:bg-mc-primary-tint disabled:opacity-50 disabled:cursor-default"
      >
        {p}
      </button>
    ))}
  </div>
);
