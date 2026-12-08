import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, ChevronLeft, ChevronRight, Copy, Gift, History, Lightbulb, MessageSquareText, Mic, MicOff, Square, MoreVertical, Pencil, Search, ShieldCheck, Sparkles, SquarePen, Star, ThumbsDown, ThumbsUp, Trash2, Video, X } from 'lucide-react';
import { McConfirm, McConfirmSheet } from '../certificates/McFormControls';
import { ActionSheet, McToast, McToastData } from '../profile/CertificateSheets';
import { MYCPE_PLANS } from '../data/mycpeAuthData';
import { AiChat, AiContext, aiId, AiMessage, AiTarget, askAssistant, Block, existingPrompts, NEW_USER_PROMPTS, plainText } from './assistantData';
import { BlockView, BlockHandlers, isBubble, Suggestions } from './AssistantBlocks';
import { useVoiceInput } from './useVoiceInput';

export const DISCLAIMER = 'This response is AI-generated and may not always be accurate. Please verify important information with official sources.';

interface Props {
  /** Personalization: what the account has (nothing is assumed for a new account) */
  context: Omit<AiContext, 'recent'>;
  newAccount: boolean;
  chats: AiChat[];
  setChats: React.Dispatch<React.SetStateAction<AiChat[]>>;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
  onEnrolled: (courseId: string) => void;
  onBack: () => void;
  onTarget: (t: Exclude<AiTarget, { kind: 'retry' }>) => void;
}

const time = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
const GROUPS = [
  { label: 'Previous 7 Days', test: (d: number) => d <= 7 },
  { label: 'Previous 30 Days', test: (d: number) => d > 7 && d <= 30 },
  { label: 'Older', test: (d: number) => d > 30 },
];
const titleFor = (prompt: string) => (prompt.length > 48 ? `${prompt.slice(0, 46).trim()}…` : prompt);

/** MYCPE ONE AI Assistant: full screen over the app, conversations kept by the app while it's closed */
export const McAssistant: React.FC<Props> = ({ context, newAccount, chats, setChats, activeId, setActiveId, onEnrolled, onBack, onTarget }) => {
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<{ chatId: string; label: string } | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState<AiChat | null>(null);
  const [renaming, setRenaming] = useState<AiChat | null>(null);
  const [confirm, setConfirm] = useState<McConfirm | null>(null);
  const [toast, setToast] = useState<McToastData | null>(null);
  const [away, setAway] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stick = useRef(true);
  const toastSeq = useRef(0);

  const chat = chats.find((c) => c.id === activeId) ?? null;
  const messages = chat?.messages ?? [];
  const busy = pending !== null && pending.chatId === chat?.id;
  const say = (text: string) => setToast({ id: ++toastSeq.current, text, tone: 'success' });

  /* ---------------------------------- Scrolling ---------------------------------- */

  const toBottom = (smooth = true) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  };
  // Opening a chat: its latest messages
  // Opening a chat: its latest messages; the welcome starts at its top
  useLayoutEffect(() => {
    stick.current = true;
    if (messages.length) toBottom(false);
    else scrollRef.current?.scrollTo({ top: 0 });
    setAway(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);
  // New content follows only while the learner is at the bottom (or has just sent something)
  useEffect(() => {
    if (stick.current && (messages.length || busy)) toBottom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, busy]);

  /* ------------------------------------ Sending ------------------------------------ */

  const patchChat = (id: string, fn: (c: AiChat) => AiChat) => setChats((prev) => prev.map((c) => (c.id === id ? fn(c) : c)));

  const run = async (chatId: string, prompt: string, history: AiMessage[]) => {
    const recent = [...history].reverse().flatMap((m) => m.blocks ?? []).find((b): b is Extract<Block, { type: 'courses' }> => b.type === 'courses')?.courses ?? [];
    setPending({ chatId, label: /enrol/i.test(prompt) ? 'Processing your enrollment…' : 'MYCPE ONE AI Assistant is responding…' });
    const res = await askAssistant(prompt, { ...context, recent });
    if (res.enrolled) onEnrolled(res.enrolled);
    const at = new Date().toISOString();
    patchChat(chatId, (c) => ({ ...c, updatedAt: at, messages: [...c.messages, { id: aiId('m'), role: 'ai', blocks: res.blocks, at, prompt }] }));
    setPending((p) => (p?.chatId === chatId ? null : p));
  };

  const send = (raw: string) => {
    const prompt = raw.trim();
    if (!prompt || busy) return;
    const at = new Date().toISOString();
    const user: AiMessage = { id: aiId('m'), role: 'user', text: prompt, at };
    let id = chat?.id;
    if (!id) {
      id = aiId('chat');
      const fresh: AiChat = { id, title: titleFor(prompt), updatedAt: at, messages: [user] };
      setChats((prev) => [fresh, ...prev]);
      setActiveId(id);
    } else patchChat(id, (c) => ({ ...c, updatedAt: at, messages: [...c.messages, user] }));
    setDraft('');
    stick.current = true;
    void run(id, prompt, [...messages, user]);
  };

  /** The last answer again: it's replaced by a new try */
  const retry = () => {
    if (!chat || busy) return;
    const last = chat.messages[chat.messages.length - 1];
    if (last?.role !== 'ai' || !last.prompt) return;
    const rest = chat.messages.slice(0, -1);
    patchChat(chat.id, (c) => ({ ...c, messages: rest }));
    stick.current = true;
    void run(chat.id, last.prompt, rest);
  };

  const handlers: BlockHandlers = {
    enrolled: context.enrolled,
    subscribed: Boolean(context.subscribed),
    onPrompt: send,
    onTarget: (t) => (t.kind === 'retry' ? retry() : onTarget(t)),
  };

  // Voice: the transcript fills the box as it's heard; it's only sent with Send
  const [reviewHint, setReviewHint] = useState(false);
  const voice = useVoiceInput((text) => {
    setDraft(text);
    setReviewHint(true);
  });
  useEffect(() => {
    if (!draft.trim()) setReviewHint(false);
  }, [draft]);
  /** Send: a recording in progress is stopped first, then what's in the box goes */
  const submit = () => {
    if (voice.active) voice.stop();
    setReviewHint(false);
    send(draft);
  };

  const newChat = () => {
    if (voice.active) voice.cancel();
    setActiveId(null);
    setDraft('');
    setDrawer(false);
    setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
  };

  /* ------------------------------------- Screen ------------------------------------- */

  let lastDay = '';
  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB] font-mc text-mc-ink">
      <header className="shrink-0 bg-white border-b border-mc-line" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="h-[58px] pl-0.5 pr-1 flex items-center gap-0.5">
          <button type="button" onClick={onBack} className="w-11 h-11 flex items-center justify-center text-mc-text cursor-pointer" aria-label="Back">
            <ChevronLeft className="w-6 h-6 stroke-[1.4]" />
          </button>
          <AiAvatar size="md" />
          <div className="flex-1 min-w-0 ml-2">
            <div className="flex items-center gap-1.5">
              <h1 className="min-w-0 truncate text-sm leading-5 font-semibold text-mc-ink-2">MYCPE ONE AI Assistant</h1>
              <span className="shrink-0 h-[18px] px-1.5 rounded-full bg-mc-primary-tint border border-[#DAD5F9] text-[10px] font-semibold text-mc-primary flex items-center">Beta</span>
            </div>
            <p className="flex items-center gap-1 text-xs leading-4 text-mc-muted">
              <span className="w-1.5 h-1.5 rounded-full bg-[#17B26A]" aria-hidden="true" />
              Online
            </p>
          </div>
          <button type="button" onClick={() => setDrawer(true)} aria-haspopup="dialog" className="w-9 h-11 flex items-center justify-center text-mc-text cursor-pointer active:text-mc-primary" aria-label="Chat History">
            <History className="w-[21px] h-[21px] stroke-[1.7]" />
          </button>
          <button type="button" onClick={newChat} className="w-9 h-11 flex items-center justify-center text-mc-text cursor-pointer active:text-mc-primary" aria-label="New Chat">
            <SquarePen className="w-5 h-5 stroke-[1.7]" />
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
          stick.current = gap < 80;
          setAway(gap > 220);
        }}
        className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-4"
        aria-live="polite"
      >
        {!messages.length && !busy ? (
          <Welcome
            context={context}
            newAccount={newAccount}
            recent={chats.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 2)}
            onPrompt={send}
            onOpenChat={(id) => setActiveId(id)}
            onAllChats={() => setDrawer(true)}
          />
        ) : (
          <div className="space-y-4">
            {messages.map((m, i) => {
              const d = day(m.at);
              const sep = d !== lastDay;
              lastDay = d;
              return (
                <React.Fragment key={m.id}>
                  {sep && (
                    <div className="flex items-center gap-3 py-1" role="separator">
                      <span className="flex-1 h-px bg-mc-line" />
                      <span className="text-[10.5px] font-medium text-mc-muted">{d}</span>
                      <span className="flex-1 h-px bg-mc-line" />
                    </div>
                  )}
                  {m.role === 'user' ? (
                    <UserMessage message={m} />
                  ) : (
                    <AiResponse
                      message={m}
                      last={i === messages.length - 1 && !busy}
                      h={handlers}
                      onCopy={async () => {
                        try {
                          await navigator.clipboard.writeText(plainText(m.blocks ?? []));
                        } catch {
                          /* Clipboard not allowed here: still confirmed, as the text was selected for copying */
                        }
                        say('Copied to clipboard.');
                      }}
                      onFeedback={(f) => chat && patchChat(chat.id, (c) => ({ ...c, messages: c.messages.map((x) => (x.id === m.id ? { ...x, feedback: x.feedback === f ? undefined : f } : x)) }))}
                    />
                  )}
                </React.Fragment>
              );
            })}
            {busy && <Typing label={pending!.label} />}
          </div>
        )}
      </div>

      {away && (
        <button
          type="button"
          onClick={() => {
            stick.current = true;
            toBottom();
          }}
          className="absolute right-4 z-10 w-10 h-10 rounded-full bg-white border border-mc-line shadow-[0_4px_12px_rgba(16,24,40,0.12)] text-mc-text flex items-center justify-center cursor-pointer active:bg-mc-page"
          style={{ bottom: 'calc(var(--safe-bottom) + 132px)' }}
          aria-label="Scroll to latest"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      )}

      <footer data-toast-dock className="shrink-0 px-3 pt-2.5 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 8px)' }}>
        {voice.active && <ListeningBar seconds={voice.seconds} speaking={voice.speaking} starting={voice.status === 'starting'} demo={voice.demo}
            onCancel={() => {
              // ✕ throws the words away: the message box is left empty, ready to start again
              voice.cancel();
              setDraft('');
              setReviewHint(false);
              inputRef.current?.focus();
            }}
          />}
        {voice.error && (
          <div role="alert" className="mb-2 px-3 py-2.5 rounded-xl bg-[#FEF3F2] border border-[#FECDCA] flex items-start gap-2">
            <MicOff className="w-4 h-4 mt-px shrink-0 text-[#B42318]" aria-hidden="true" />
            <p className="flex-1 text-[12px] leading-[18px] text-[#B42318]">{voice.error}</p>
            <button type="button" onClick={voice.clearError} className="-m-1.5 w-8 h-8 flex items-center justify-center text-[#B42318] cursor-pointer" aria-label="Dismiss">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className={`flex items-end gap-1.5 pl-3.5 pr-1.5 py-1.5 rounded-3xl border bg-white transition-colors ${
            voice.active ? 'border-[#F97066] ring-3 ring-[#FEE4E2]' : 'border-mc-line-strong focus-within:border-mc-primary focus-within:ring-3 focus-within:ring-mc-primary-soft'
          }`}
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            readOnly={voice.active}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={voice.active ? 'Start speaking… your words appear here' : messages.length ? 'Ask a follow-up...' : 'Ask me anything about your account...'}
            aria-label="Message the AI Assistant"
            enterKeyHint="send"
            className={`flex-1 min-w-0 max-h-[120px] py-[7px] bg-transparent outline-none resize-none [field-sizing:content] text-[14px] leading-[22px] placeholder:text-[#98A2B3] no-scrollbar select-text ${voice.active ? 'text-mc-ink-2 caret-transparent' : 'text-mc-ink'}`}
          />
          <button
            type="button"
            onClick={() => (voice.active ? voice.stop() : voice.start(draft))}
            // While recording this is how it finishes: stops and keeps the words to review and send
            aria-label={voice.active ? 'Stop recording' : 'Voice input'}
            aria-pressed={voice.active}
            className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
              voice.active ? 'bg-[#D92D20] text-white active:bg-[#B42318]' : 'text-mc-text active:bg-mc-primary-tint active:text-mc-primary'
            }`}
          >
            {voice.active ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-5 h-5" />}
          </button>
          <button
            type="submit"
            disabled={!draft.trim() || busy}
            aria-label="Send"
            className="w-9 h-9 shrink-0 rounded-full bg-mc-primary text-white flex items-center justify-center cursor-pointer active:opacity-90 disabled:bg-mc-line disabled:text-[#98A2B3] disabled:cursor-default transition-colors"
          >
            <ArrowUp className="w-5 h-5 stroke-[2.2]" />
          </button>
        </form>
        {reviewHint && !voice.active && draft.trim() ? (
          <p className="mt-1.5 px-2 flex items-center justify-center gap-1 text-[10.5px] leading-[14px] font-medium text-mc-primary" role="status">
            <Pencil className="w-3 h-3" aria-hidden="true" />
            Review or edit your message, then tap Send.
          </p>
        ) : (
          <p className="mt-1.5 px-2 text-center text-[10.5px] leading-[14px] text-mc-muted">{DISCLAIMER}</p>
        )}
      </footer>

      {drawer && (
        <HistoryDrawer
          chats={chats}
          activeId={activeId}
          onClose={() => setDrawer(false)}
          onNew={newChat}
          onOpen={(id) => {
            setActiveId(id);
            setDrawer(false);
          }}
          onMenu={setMenu}
        />
      )}

      <ActionSheet
        open={menu !== null}
        eyebrow="Chat"
        title={menu?.title ?? ''}
        onClose={() => setMenu(null)}
        actions={[
          {
            label: 'Rename',
            icon: Pencil,
            onSelect: () => {
              setRenaming(menu);
              setMenu(null);
            },
          },
          {
            label: 'Delete',
            icon: Trash2,
            danger: true,
            onSelect: () => {
              const target = menu;
              setMenu(null);
              if (!target) return;
              setConfirm({
                title: 'Delete chat?',
                text: 'Are you sure you want to delete this conversation?',
                confirmLabel: 'Delete',
                onConfirm: () => {
                  setChats((prev) => prev.filter((c) => c.id !== target.id));
                  if (target.id === activeId) setActiveId(null);
                  say('Chat deleted.');
                },
              });
            },
          },
        ]}
      />
      {renaming && (
        <RenameDialog
          title={renaming.title}
          onCancel={() => setRenaming(null)}
          onSave={(title) => {
            patchChat(renaming.id, (c) => ({ ...c, title }));
            setRenaming(null);
            say('Chat renamed.');
          }}
        />
      )}
      <McConfirmSheet confirm={confirm} onClose={() => setConfirm(null)} />
      <McToast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
};

/* ------------------------------------- Voice ------------------------------------- */

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const BARS = [0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5, 0.75, 0.55, 0.85, 0.65, 0.4];

/** While recording: that it's listening, for how long, whether it hears speech; Cancel here, finish with Stop beside Send */
const ListeningBar: React.FC<{ seconds: number; speaking: boolean; starting: boolean; demo: boolean; onCancel: () => void }> = ({
  seconds,
  speaking,
  starting,
  demo,
  onCancel,
}) => (
  <div className="mb-2 pl-3 pr-1.5 py-1.5 rounded-2xl bg-[#FEF3F2] border border-[#FEE4E2] flex items-center gap-2.5" role="status" aria-live="polite">
    <span className="relative w-2.5 h-2.5 shrink-0" aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-[#F04438] motion-safe:animate-ping opacity-60" />
      <span className="relative block w-2.5 h-2.5 rounded-full bg-[#F04438]" />
    </span>
    <div className="min-w-0">
      <p className="text-[12px] leading-[18px] font-semibold text-[#B42318]">{starting ? 'Starting microphone…' : speaking ? 'Listening…' : 'Listening – go ahead'}</p>
      <p className="text-[10.5px] leading-[14px] text-[#B42318]/80 tabular-nums">
        {fmt(seconds)}
        {demo ? ' · sample voice' : ''}
      </p>
    </div>
    {/* Moves while speech is heard; settles in a pause */}
    <span className="flex-1 h-7 flex items-center justify-center gap-[3px]" aria-hidden="true">
      {BARS.map((h, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full bg-[#F04438] transition-[height] duration-150 ease-out"
          style={{ height: speaking ? `${Math.round(6 + h * 20 * (0.6 + ((seconds * 7 + i * 13) % 5) / 10))}px` : '4px', animation: speaking ? `mc-voice 0.${5 + (i % 4)}s ease-in-out ${i * 45}ms infinite alternate` : 'none' }}
        />
      ))}
    </span>
    <button type="button" onClick={onCancel} className="w-9 h-9 shrink-0 rounded-full bg-white text-mc-text flex items-center justify-center cursor-pointer active:bg-mc-page" aria-label="Cancel recording">
      <X className="w-[18px] h-[18px]" />
    </button>
    <style>{`@keyframes mc-voice { from { transform: scaleY(0.45); } to { transform: scaleY(1); } } @media (prefers-reduced-motion: reduce) { [style*="mc-voice"] { animation: none !important; } }`}</style>
  </div>
);

/* ----------------------------------- Messages ----------------------------------- */

const AiAvatar: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'sm' }) => (
  <span
    className={`shrink-0 rounded-full bg-linear-to-br from-[#8B7CF6] to-mc-primary text-white flex items-center justify-center ${size === 'md' ? 'w-8 h-8' : 'w-7 h-7'}`}
    aria-hidden="true"
  >
    <Sparkles className={size === 'md' ? 'w-[18px] h-[18px]' : 'w-3.5 h-3.5'} />
  </span>
);

const UserMessage: React.FC<{ message: AiMessage }> = ({ message: m }) => (
  <div className="flex flex-col items-end">
    <p className="max-w-[82%] px-3.5 py-2.5 rounded-2xl rounded-br-md bg-mc-primary text-white text-sm leading-5 whitespace-pre-wrap [overflow-wrap:anywhere] select-text">{m.text}</p>
    <span className="mt-1 mr-1 text-[10.5px] text-mc-muted">{time(m.at)}</span>
  </div>
);

const AiResponse: React.FC<{ message: AiMessage; last: boolean; h: BlockHandlers; onCopy: () => void; onFeedback: (f: 'up' | 'down') => void }> = ({ message: m, last, h, onCopy, onFeedback }) => {
  const blocks = m.blocks ?? [];
  const failed = blocks.some((b) => b.type === 'error');
  return (
    <div className="flex items-start gap-2">
      <AiAvatar />
      <div className="flex-1 min-w-0 space-y-2">
        {blocks.map((b, i) =>
          isBubble(b) ? (
            <div key={i} className="w-fit max-w-full px-3.5 py-2.5 rounded-2xl rounded-tl-md bg-white border border-[#E4E7EC] text-sm leading-[21px] text-mc-ink-2 select-text">
              <BlockView block={b} h={h} last={last} />
            </div>
          ) : (
            <div key={i}>
              <BlockView block={b} h={h} last={last} />
            </div>
          )
        )}
        <div className="-ml-2 flex items-center">
          {!failed && (
            <>
              <IconAction label="Copy" onClick={onCopy} icon={Copy} />
              <IconAction label="Like" pressed={m.feedback === 'up'} onClick={() => onFeedback('up')} icon={ThumbsUp} />
              <IconAction label="Dislike" pressed={m.feedback === 'down'} onClick={() => onFeedback('down')} icon={ThumbsDown} />
            </>
          )}
          <span className={`${failed ? 'ml-2' : 'ml-1'} text-[10.5px] text-mc-muted`}>{time(m.at)}</span>
        </div>
      </div>
    </div>
  );
};

const IconAction: React.FC<{ label: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void; pressed?: boolean }> = ({ label, icon: Icon, onClick, pressed }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-pressed={pressed}
    className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer active:bg-mc-primary-tint ${pressed ? 'text-mc-primary' : 'text-[#98A2B3]'}`}
  >
    <Icon className={`w-4 h-4 ${pressed ? 'fill-mc-primary-soft' : ''}`} />
  </button>
);

const Typing: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex items-start gap-2" role="status">
    <AiAvatar />
    <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-md bg-white border border-[#E4E7EC] flex items-center gap-2.5">
      <span className="flex gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="w-1.5 h-1.5 rounded-full bg-mc-primary animate-bounce motion-reduce:animate-none" style={{ animationDelay: `${i * 140}ms` }} />
        ))}
      </span>
      <span className="text-[12px] text-mc-text">{label}</span>
    </div>
  </div>
);

/* ------------------------------------ Welcome ------------------------------------ */

const CAPABILITIES = [
  { icon: BookOpen, text: 'Discover relevant courses' },
  { icon: Video, text: 'Explore live webinars' },
  { icon: Gift, text: 'Find free and highly rated courses' },
  { icon: ShieldCheck, text: 'Understand compliance requirements' },
  { icon: Star, text: 'Explore subscription plans' },
  { icon: Lightbulb, text: 'Get personalized recommendations' },
];

const Welcome: React.FC<{
  context: Omit<AiContext, 'recent'>;
  newAccount: boolean;
  recent: AiChat[];
  onPrompt: (p: string) => void;
  onOpenChat: (id: string) => void;
  onAllChats: () => void;
}> = ({ context: c, newAccount, recent, onPrompt, onOpenChat, onAllChats }) => {
  const name = c.firstName ? `, ${c.firstName}` : '';
  const lowest = MYCPE_PLANS.map((p) => p.price).sort()[0];
  const profile = [
    c.qualifications.length ? ['Qualifications', c.qualifications.join(', ')] : null,
    c.inProgress ? ['Courses in progress', String(c.inProgress)] : null,
    c.subscribed ? ['Subscription', `${c.subscribed} plan`] : null,
  ].filter((x): x is string[] => x !== null);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <AiAvatar />
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="px-3.5 py-3 rounded-2xl rounded-tl-md bg-white border border-[#E4E7EC] text-sm leading-[21px] text-mc-ink-2">
            {newAccount ? (
              <>
                <p className="text-[14px] font-semibold text-mc-ink">Hi{name}! I'm your MYCPE ONE AI Assistant.</p>
                <p className="mt-1">I can help you discover courses, understand compliance requirements and find the right learning plan for your professional education needs.</p>
              </>
            ) : (
              <>
                <p className="text-[14px] font-semibold text-mc-ink">Hi{name}! How can I help you today?</p>
                <p className="mt-1">I can help you find relevant courses, track your compliance requirements and manage your professional learning.</p>
              </>
            )}
          </div>

          {newAccount ? (
            <div className="rounded-2xl bg-white border border-[#E4E7EC] overflow-hidden">
              <p className="px-3.5 pt-3 pb-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-mc-muted">I can help you</p>
              <ul className="px-3.5 pb-2 grid grid-cols-1 gap-y-1">
                {CAPABILITIES.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2.5 py-1 text-[12px] leading-[18px] text-mc-ink-2">
                    <span className="w-6 h-6 rounded-md bg-mc-primary-tint text-mc-primary flex items-center justify-center shrink-0">
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
              {!c.subscribed && (
                <div className="px-3.5 py-2.5 grid grid-cols-2 gap-2 bg-[#F8F7FE] border-t border-[#E6E2FB]">
                  <p className="text-xs leading-4 text-mc-text">
                    <strong className="block text-sm font-semibold text-mc-ink">15,000+ hours</strong>of CPE content
                  </p>
                  <p className="text-xs leading-4 text-mc-text">
                    <strong className="block text-sm font-semibold text-mc-ink">From {lowest}/year</strong>subscription plans
                  </p>
                </div>
              )}
            </div>
          ) : (
            profile.length > 0 && (
              <div className="px-3.5 py-3 rounded-2xl bg-white border border-[#E4E7EC]">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-mc-muted">Your learning profile</p>
                <dl className="mt-1.5 space-y-1 text-[12px] leading-[18px]">
                  {profile.map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <dt className="shrink-0 text-mc-text">{k}:</dt>
                      <dd className="min-w-0 font-semibold text-mc-ink-2">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )
          )}
        </div>
      </div>

      <div className="pl-9">
        <p className="mb-2 text-xs font-medium text-mc-muted">Try asking</p>
        {/* A few to start with; the rest of the welcome stays in view */}
        <Suggestions prompts={newAccount ? NEW_USER_PROMPTS.slice(0, 4) : existingPrompts({ ...c, recent: [] }).slice(0, 3)} onPick={onPrompt} />
      </div>

      {!newAccount && recent.length > 0 && (
        <div className="pl-9">
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-xs font-medium text-mc-muted">Continue a conversation</p>
            <button type="button" onClick={onAllChats} className="h-8 text-xs font-semibold text-mc-primary cursor-pointer">
              View all
            </button>
          </div>
          <ul className="rounded-xl bg-white border border-[#E4E7EC] divide-y divide-mc-line overflow-hidden">
            {recent.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => onOpenChat(r.id)} className="w-full min-h-11 px-3 py-2 flex items-center gap-2.5 text-left cursor-pointer active:bg-mc-page">
                  <MessageSquareText className="w-4 h-4 shrink-0 text-mc-primary" aria-hidden="true" />
                  <span className="flex-1 min-w-0 truncate text-[12px] font-medium text-mc-ink-2">{r.title}</span>
                  <ChevronRight className="w-4 h-4 shrink-0 text-[#98A2B3]" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

/* ---------------------------------- Chat History ---------------------------------- */

const SLIDE_MS = 280;

const HistoryDrawer: React.FC<{
  chats: AiChat[];
  activeId: string | null;
  onClose: () => void;
  onNew: () => void;
  onOpen: (id: string) => void;
  onMenu: (c: AiChat) => void;
}> = ({ chats, activeId, onClose: close, onNew: startNew, onOpen: openChat, onMenu }) => {
  // Slides in on mount; slides out before it's removed
  const [slid, setSlid] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setSlid(true)));
    return () => cancelAnimationFrame(r);
  }, []);
  const leave = (then: () => void) => {
    setSlid(false);
    window.setTimeout(then, SLIDE_MS);
  };
  const onClose = () => leave(close);
  const onNew = () => leave(startNew);
  const onOpen = (id: string) => leave(() => openChat(id));
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = chats.filter((c) => !q || c.title.toLowerCase().includes(q)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const groups = GROUPS.map((g) => ({ label: g.label, items: shown.filter((c) => g.test(daysSince(c.updatedAt))) })).filter((g) => g.items.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="absolute inset-0 z-30" role="dialog" aria-modal="true" aria-label="Chat History">
      <button type="button" onClick={onClose} style={{ transitionDuration: `${SLIDE_MS}ms` }}
        className={`absolute inset-0 bg-slate-900/40 cursor-default transition-opacity ease-out ${slid ? 'opacity-100' : 'opacity-0'}`} aria-label="Close Chat History" tabIndex={-1} />
      <div
        className={`absolute inset-y-0 left-0 w-[84%] max-w-[360px] bg-white flex flex-col shadow-2xl transition-transform ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${slid ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ paddingTop: 'var(--safe-top)', transitionDuration: `${SLIDE_MS}ms` }}
      >
        <div className="h-14 pl-4 pr-1.5 flex items-center gap-2 shrink-0">
          <h2 className="flex-1 text-lg font-semibold text-mc-ink">Chat History</h2>
          <button type="button" onClick={onClose} className="w-11 h-11 flex items-center justify-center text-mc-text cursor-pointer" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-4 pb-3 flex items-center gap-2 shrink-0 border-b border-mc-line">
          <label className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-mc-page flex items-center gap-2 focus-within:ring-2 focus-within:ring-mc-primary-soft">
            <Search className="w-4 h-4 shrink-0 text-mc-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Chat"
              aria-label="Search Chat"
              className="flex-1 min-w-0 bg-transparent outline-none text-sm text-mc-ink placeholder:text-mc-muted [&::-webkit-search-cancel-button]:hidden select-text"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="-mr-2 w-8 h-8 flex items-center justify-center text-mc-muted cursor-pointer" aria-label="Clear search">
                <X className="w-4 h-4" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={onNew}
            aria-label="New Chat"
            className="w-10 h-10 shrink-0 rounded-xl bg-mc-primary text-white flex items-center justify-center cursor-pointer active:opacity-90"
          >
            <SquarePen className="w-[18px] h-[18px]" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-2 pt-2" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
          {!chats.length ? (
            <div className="px-4 pt-10 text-center">
              <MessageSquareText className="w-8 h-8 mx-auto text-[#C5CAD3]" aria-hidden="true" />
              <p className="mt-3 text-[14px] font-semibold text-mc-ink-2">No conversations yet</p>
              <p className="mt-1 text-[12px] leading-[18px] text-mc-muted">Your conversations with the AI Assistant will appear here.</p>
            </div>
          ) : !groups.length ? (
            <div className="px-4 pt-10 text-center">
              <p className="text-[14px] font-semibold text-mc-ink-2">No conversations found</p>
              <p className="mt-1 text-[12px] leading-[18px] text-mc-muted">Try searching with a different keyword.</p>
            </div>
          ) : (
            groups.map((g) => (
              <section key={g.label} className="mb-4">
                {/* As on the web: Previous 7 Days, Previous 30 Days, Older, in small grey capitals */}
                <h3 className="px-3 pt-2 pb-1.5 text-[10.5px] leading-4 font-semibold uppercase tracking-[0.06em] text-[#98A2B3]">{g.label}</h3>
                <ul className="space-y-0.5">
                  {g.items.map((c) => {
                    const on = c.id === activeId;
                    return (
                      <li key={c.id} className={`flex items-center rounded-xl ${on ? 'bg-mc-primary-tint' : ''}`}>
                        <button
                          type="button"
                          onClick={() => onOpen(c.id)}
                          aria-current={on ? 'true' : undefined}
                          className={`flex-1 min-w-0 h-11 pl-3 text-left text-sm truncate cursor-pointer rounded-xl ${on ? 'font-semibold text-mc-primary' : 'font-medium text-mc-ink-2 active:bg-mc-page'}`}
                        >
                          {c.title}
                        </button>
                        <button type="button" onClick={() => onMenu(c)} aria-haspopup="dialog" aria-label={`Actions for ${c.title}`} className={`w-10 h-11 shrink-0 flex items-center justify-center cursor-pointer ${on ? 'text-mc-primary/70' : 'text-[#98A2B3]'}`}>
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

const RenameDialog: React.FC<{ title: string; onCancel: () => void; onSave: (t: string) => void }> = ({ title, onCancel, onSave }) => {
  const [value, setValue] = useState(title);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const next = value.trim();
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center px-6 bg-slate-900/45 animate-in fade-in duration-150" role="dialog" aria-modal="true" aria-labelledby="rename-title">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (next && next !== title) onSave(next);
        }}
        className="w-full max-w-[340px] p-5 rounded-2xl bg-white shadow-2xl"
      >
        <h2 id="rename-title" className="text-lg font-semibold text-mc-ink">
          Rename Chat
        </h2>
        <input
          ref={ref}
          value={value}
          maxLength={80}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Chat name"
          className="mt-3 w-full h-12 px-3.5 rounded-xl border border-mc-line-strong text-base text-mc-ink outline-hidden focus-visible:border-mc-primary focus-visible:ring-3 focus-visible:ring-mc-primary-soft select-text"
        />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" onClick={onCancel} className="h-11 rounded-xl border border-mc-line-strong text-[14px] font-semibold text-mc-text cursor-pointer active:bg-mc-page">
            Cancel
          </button>
          <button type="submit" disabled={!next || next === title} className="h-11 rounded-xl bg-mc-primary text-white text-[14px] font-semibold cursor-pointer active:opacity-90 disabled:bg-mc-primary-soft disabled:cursor-default">
            Save
          </button>
        </div>
      </form>
    </div>
  );
};
