import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  FileText,
  Headset,
  Mail,
  MessageSquareText,
  Paperclip,
  Phone,
  Plus,
  RotateCcw,
  Search,
  SendHorizontal,
  SlidersHorizontal,
  Ticket as TicketIcon,
  Users,
  X,
} from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McHeaderAction, McPageHeader } from '../common/McPage';
import { McEmptyState } from '../common/McEmptyState';
import { McDateSheet, McPickField, McSheetHandle, McSheetHeader, McSingleSheet, McTextField, useUnsavedGuard } from '../certificates/McFormControls';
import { formatDate } from '../certificates/certModel';
import { McToast, McToastData } from '../profile/CertificateSheets';
import { CONTACT, FAQS, newTicketId, STATUS_LABEL, STATUS_TONE, Ticket, TICKET_CATEGORIES, TicketStatus } from './supportData';
import { todayIso } from '../../common/DateWheelSheet';

const StatusChip: React.FC<{ status: TicketStatus }> = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border text-xs font-semibold whitespace-nowrap ${STATUS_TONE[status].chip}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_TONE[status].dot}`} aria-hidden="true" />
    {STATUS_LABEL[status]}
  </span>
);

const useToast = () => {
  const [toast, setToast] = useState<McToastData | null>(null);
  const seq = useRef(0);
  return { el: <McToast toast={toast} onDone={() => setToast(null)} />, say: (text: string, tone: McToastData['tone'] = 'success') => setToast({ id: ++seq.current, text, tone }) };
};

/* --------------------------------- Support home --------------------------------- */

export const McSupportHome: React.FC<{ tickets: Ticket[]; onBack: () => void; onCreate: () => void; onTickets: () => void; onTopics: () => void }> = ({
  tickets,
  onBack,
  onCreate,
  onTickets,
  onTopics,
}) => {
  const open = tickets.filter((t) => t.status !== 'resolved').length;
  const contact = [
    { label: 'Email', value: CONTACT.email, icon: Mail, href: `mailto:${CONTACT.email}` },
    { label: 'Phone', value: CONTACT.phone, icon: Phone, href: `tel:${CONTACT.phone.replace(/\D/g, '')}` },
    { label: 'MS Teams', value: 'Connect to MS Teams', icon: Users, href: 'https://teams.microsoft.com' },
  ];
  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader title="Support" onBack={onBack} />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-8">
        {/* Hero */}
        <div className="px-4 pt-5 pb-6 bg-linear-to-b from-white to-[#F3F1FD]">
          <span className="w-12 h-12 rounded-2xl bg-linear-to-br from-[#9D90F7] via-mc-primary to-[#4B3CC4] text-white flex items-center justify-center shadow-[0_8px_18px_-8px_rgba(113,98,234,0.8)]" aria-hidden="true">
            <Headset className="w-6 h-6" />
          </span>
          <h1 className="mt-3 text-[20px] leading-7 font-bold text-mc-ink">How can we help you today?</h1>
          <p className="mt-1 text-sm leading-5 text-mc-muted">Explore our FAQs or reach out to us directly by creating a support ticket.</p>
        </div>

        <div className="px-4 -mt-2 space-y-3">
          {/* Ticket */}
          <section className="p-4 rounded-2xl bg-white border border-[#E4E7EC] shadow-[0_2px_6px_-2px_rgba(16,24,40,0.08)]">
            <h2 className="text-base font-semibold text-mc-ink">Create a Support Ticket</h2>
            <p className="mt-1 text-[12px] leading-[19px] text-mc-muted">Can't find what you're looking for? Submit your question and our team will get back to you shortly.</p>
            <button type="button" onClick={onCreate} className="mt-3 w-full h-12 rounded-xl bg-mc-primary text-white text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-pressed">
              <Plus className="w-5 h-5" aria-hidden="true" />
              Create Ticket
            </button>
            <button type="button" onClick={onTickets} className="mt-2.5 w-full h-14 px-3 rounded-xl bg-mc-page flex items-center gap-3 text-left cursor-pointer active:bg-mc-line">
              <span className="w-9 h-9 rounded-xl bg-white text-mc-primary flex items-center justify-center" aria-hidden="true">
                <TicketIcon className="w-[18px] h-[18px]" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-mc-ink-2">My Tickets</span>
                <span className="block text-xs text-mc-muted">
                  {tickets.length} total{open ? ` · ${open} open` : ''}
                </span>
              </span>
              <ChevronRight className="w-5 h-5 text-mc-muted" aria-hidden="true" />
            </button>
          </section>

          {/* Help topics */}
          <button type="button" onClick={onTopics} className="w-full p-4 rounded-2xl bg-white border border-[#E4E7EC] flex items-center gap-3 text-left cursor-pointer active:bg-mc-page">
            <span className="w-11 h-11 shrink-0 rounded-2xl bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
              <BookOpen className="w-5 h-5" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-base font-semibold text-mc-ink">Browse Help Topics</span>
              <span className="block text-[12px] leading-[18px] text-mc-muted">Find quick answers and guides by category.</span>
            </span>
            <span className="w-8 h-8 rounded-full bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          {/* Contact */}
          <section className="p-4 rounded-2xl bg-white border border-[#E4E7EC]">
            <h2 className="text-base font-semibold text-mc-ink">Contact us</h2>
            <p className="mt-1 text-[12px] leading-[19px] text-mc-muted">
              We are available <span className="font-semibold text-mc-ink-2">{CONTACT.hours}</span> for strategic firm consultations.
            </p>
            <div className="mt-3 divide-y divide-mc-line">
              {contact.map(({ label, value, icon: Icon, href }) => (
                <a key={label} href={href} target={label === 'MS Teams' ? '_blank' : undefined} rel="noreferrer" className="py-2.5 flex items-center gap-3 active:opacity-70">
                  <span className="w-10 h-10 shrink-0 rounded-xl bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-mc-muted">{label}</span>
                    <span className="block text-sm font-semibold text-mc-ink-2 truncate">{value}</span>
                  </span>
                  <ChevronRight className="w-5 h-5 text-mc-muted" aria-hidden="true" />
                </a>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

/* --------------------------------- My Tickets --------------------------------- */

const FILTERS: (TicketStatus | 'all')[] = ['all', 'pending', 'in-progress', 'resolved', 'reopened'];

export const McTicketList: React.FC<{ tickets: Ticket[]; onBack: () => void; onCreate: () => void; onOpen: (id: string) => void }> = ({ tickets, onBack, onCreate, onOpen }) => {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<TicketStatus | 'all'>('all');
  const [created, setCreated] = useState('');
  const [sheet, setSheet] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [draftDate, setDraftDate] = useState('');

  const count = (s: TicketStatus | 'all') => (s === 'all' ? tickets.length : tickets.filter((t) => t.status === s).length);
  const q = query.trim().toLowerCase();
  const list = tickets.filter(
    (t) => (status === 'all' || t.status === status) && (!created || t.created === created) && (!q || `${t.id} ${t.subject} ${t.category}`.toLowerCase().includes(q))
  );

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader
        title="My Tickets"
        onBack={onBack}
        action={
          <McHeaderAction label="Create" onClick={onCreate} />
        }
      />
      <div className="shrink-0 bg-white px-4 pt-2 pb-3 border-b border-mc-line">
        <div className="flex gap-2">
          <label className="flex-1 h-11 px-3 rounded-xl border border-mc-line-strong flex items-center gap-2 focus-within:border-mc-primary">
            <Search className="w-[18px] h-[18px] text-mc-muted" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by ticket ID or subject" aria-label="Search tickets" className="flex-1 min-w-0 bg-transparent text-sm text-mc-ink placeholder:text-[#98A2B3] focus:outline-hidden select-text" />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="w-6 h-6 rounded-full flex items-center justify-center text-mc-muted cursor-pointer" aria-label="Clear search">
                <X className="w-4 h-4" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={() => {
              setDraftDate(created);
              setSheet(true);
            }}
            className={`relative w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer ${created ? 'border-mc-primary bg-mc-primary-tint text-mc-primary' : 'border-mc-line-strong text-mc-text active:bg-mc-page'}`}
            aria-label={created ? 'Filter, 1 applied' : 'Filter'}
          >
            <SlidersHorizontal className="w-[18px] h-[18px]" />
            {created && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-mc-primary text-white text-[10px] font-bold flex items-center justify-center">1</span>}
          </button>
        </div>
        <div className="mt-3 -mx-4 px-4 flex gap-2 overflow-x-auto no-scrollbar" role="radiogroup" aria-label="Status">
          {FILTERS.map((s) => {
            const on = s === status;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setStatus(s)}
                className={`shrink-0 h-8 pl-3 pr-2 rounded-full flex items-center gap-1.5 text-[12px] whitespace-nowrap cursor-pointer ${on ? 'bg-mc-primary text-white font-semibold' : 'bg-[#F4F3FA] text-mc-text font-medium'}`}
              >
                {s === 'all' ? 'All' : STATUS_LABEL[s]}
                <span className={`min-w-5 h-5 px-1 rounded-full text-[10.5px] font-semibold flex items-center justify-center ${on ? 'bg-white/25' : 'bg-white text-mc-muted'}`}>{count(s)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-3 pb-8">
        {created && (
          <div className="mb-3 flex items-center gap-2 text-[12px] text-mc-text">
            Created on <span className="font-semibold text-mc-ink-2">{formatDate(created)}</span>
            <button type="button" onClick={() => setCreated('')} className="ml-auto text-sm font-semibold text-mc-primary cursor-pointer">
              Clear
            </button>
          </div>
        )}
        {list.length ? (
          <ul className="space-y-3">
            {list.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => onOpen(t.id)} className="w-full p-4 rounded-2xl bg-white border border-[#E4E7EC] text-left cursor-pointer active:bg-mc-page">
                  <div className="flex items-center gap-2">
                    <span className="flex-1 text-xs font-medium text-mc-muted tabular-nums">#{t.id}</span>
                    <StatusChip status={t.status} />
                  </div>
                  <p className="mt-1.5 text-base leading-6 font-semibold text-mc-ink line-clamp-2">{t.subject}</p>
                  <p className="mt-0.5 text-xs text-mc-muted">{t.category}</p>
                  <div className="mt-3 pt-3 border-t border-mc-line flex items-center gap-4 text-xs">
                    <span className="text-mc-muted">
                      Created <span className="font-semibold text-mc-ink-2">{formatDate(t.created)}</span>
                    </span>
                    <span className="text-mc-muted">
                      Updated <span className="font-semibold text-mc-ink-2">{formatDate(t.updated)}</span>
                    </span>
                    <ChevronRight className="ml-auto w-4 h-4 text-mc-muted" aria-hidden="true" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <McEmptyState
            compact
            icon={TicketIcon}
            title={tickets.length ? 'No matching tickets' : "You're all set!"}
            text={tickets.length ? 'Try a different search or filter.' : "No issues so far, and that's great news. If you ever need a hand, our support team is just a tap away."}
            action={tickets.length ? { label: 'Clear Filters', onClick: () => { setQuery(''); setStatus('all'); setCreated(''); } } : { label: 'Create Ticket', icon: Plus, onClick: onCreate }}
          />
        )}
      </div>

      {/* Filter: created on (status is on the chips above) */}
      <BottomSheet isOpen={sheet} onClose={() => setSheet(false)} className="font-mc text-mc-ink">
        <McSheetHandle />
        <McSheetHeader
          title="Filter"
          onClose={() => setSheet(false)}
          action={
            <button type="button" onClick={() => setDraftDate('')} className="h-10 px-2 text-sm font-semibold text-mc-primary cursor-pointer">
              Reset
            </button>
          }
        />
        <div className="px-4 pb-6 space-y-4">
          <McPickField label="Created on" icon="calendar" value={formatDate(draftDate)} placeholder="mm/dd/yyyy" onOpen={() => setDateOpen(true)} />
          <button
            type="button"
            onClick={() => {
              setCreated(draftDate);
              setSheet(false);
            }}
            className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
          >
            Apply Filter
          </button>
        </div>
      </BottomSheet>
      <McDateSheet isOpen={dateOpen} title="Created on" value={draftDate} onClose={() => setDateOpen(false)} onApply={(iso) => { setDraftDate(iso); setDateOpen(false); }} />
    </div>
  );
};

/* ------------------------------ Submit a ticket ------------------------------ */

const MAX_MB = 5;
const OK_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];

export const McNewTicket: React.FC<{ onBack: () => void; onSubmit: (t: Ticket) => void }> = ({ onBack, onSubmit }) => {
  const [category, setCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [picking, setPicking] = useState(false);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const errors = tried
    ? {
        category: category ? undefined : 'Select a category.',
        subject: subject.trim() ? undefined : 'Enter a subject.',
        description: description.trim().length >= 10 ? undefined : 'Describe the issue in at least 10 characters.',
      }
    : {};

  const pick = (f?: File) => {
    if (!f) return;
    if (!OK_TYPES.includes(f.type)) return setFileError('Upload a PDF, PNG or JPG file.');
    if (f.size > MAX_MB * 1024 * 1024) return setFileError(`This file is larger than ${MAX_MB}MB.`);
    setFileError('');
    setFile(f);
  };

  const submit = async () => {
    setTried(true);
    if (!category || !subject.trim() || description.trim().length < 10) return;
    setSending(true);
    await new Promise((r) => setTimeout(r, 900));
    const today = todayIso();
    onSubmit({
      id: newTicketId(category),
      subject: subject.trim(),
      category,
      status: 'pending',
      created: today,
      updated: today,
      messages: [{ from: 'you', date: today, text: description.trim(), attachment: file?.name }],
    });
  };
  const [leave, unsavedSheet] = useUnsavedGuard(Boolean(category || subject.trim() || description.trim() || file), onBack);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-white">
      <McPageHeader title="Submit a Support Ticket" onBack={leave} />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-2 pb-6 space-y-4">
        <p className="text-[12px] leading-[19px] text-mc-muted">Please provide as much detail as possible, including attachments if needed. This helps us resolve your ticket faster.</p>
        <McPickField label="Category" required value={category} placeholder="Select Category" error={errors.category} onOpen={() => setPicking(true)} />
        <McTextField label="Subject" required value={subject} placeholder="A short summary of the issue" error={errors.subject} onChange={setSubject} />
        <div>
          <label htmlFor="ticket-description" className="mb-1 block text-[12px] leading-5 font-medium text-mc-ink-2">
            Description<span className="text-mc-error"> *</span>
          </label>
          <textarea
            id="ticket-description"
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, 1000))}
            rows={6}
            placeholder="Write what happened, what you expected, and any steps to see the issue."
            aria-invalid={Boolean(errors.description)}
            className={`w-full px-3.5 py-3 rounded-xl border bg-white text-base leading-6 text-mc-ink placeholder:text-[#98A2B3] resize-none outline-hidden focus-visible:border-mc-primary select-text ${errors.description ? 'border-mc-error' : 'border-mc-line-strong'}`}
          />
          <div className="mt-1 flex text-xs">
            {errors.description ? <span className="flex-1 text-mc-error font-medium" role="alert">{errors.description}</span> : <span className="flex-1" />}
            <span className="text-mc-muted tabular-nums">{description.length}/1000</span>
          </div>
        </div>

        {/* Attachment */}
        <div>
          <p className="mb-1 text-[12px] leading-5 font-medium text-mc-ink-2">Attachment</p>
          {file ? (
            <div className="p-3 rounded-xl border border-mc-line-strong flex items-center gap-3">
              <span className="w-10 h-10 shrink-0 rounded-lg bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
                <FileText className="w-5 h-5" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-mc-ink-2 truncate">{file.name}</span>
                <span className="block text-xs text-mc-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
              </span>
              <button type="button" onClick={() => setFile(null)} className="w-9 h-9 rounded-full flex items-center justify-center text-mc-muted cursor-pointer active:bg-mc-page" aria-label="Remove attachment">
                <X className="w-[18px] h-[18px]" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} className="w-full py-5 rounded-xl border-2 border-dashed border-[#C4BBFB] bg-mc-primary-tint/50 flex flex-col items-center gap-1.5 cursor-pointer active:bg-mc-primary-tint">
              <span className="w-10 h-10 rounded-full bg-white text-mc-primary flex items-center justify-center shadow-sm" aria-hidden="true">
                <Paperclip className="w-5 h-5" />
              </span>
              <span className="text-sm font-semibold text-mc-primary">Upload a file or photo</span>
              <span className="text-xs text-mc-muted">PDF, PNG, or JPG (Do not upload more than 5MB)</span>
            </button>
          )}
          {fileError && (
            <p className="mt-1.5 text-xs font-medium text-mc-error" role="alert">
              {fileError}
            </p>
          )}
          <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      </div>
      <div data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
        <button type="button" onClick={submit} disabled={sending} className="w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed disabled:opacity-70">
          {sending ? 'Submitting…' : 'Submit Ticket'}
        </button>
      </div>
      <McSingleSheet isOpen={picking} title="Category" options={TICKET_CATEGORIES} value={category || null} onClose={() => setPicking(false)} onSelect={(c) => { setCategory(c); setPicking(false); }} />
      {unsavedSheet}
    </div>
  );
};

/* -------------------------------- Ticket thread -------------------------------- */

export const McTicketThread: React.FC<{ ticket: Ticket; firstName: string; onBack: () => void; onChange: (t: Ticket) => void; created?: boolean }> = ({ ticket, firstName, onBack, onChange, created }) => {
  const [reply, setReply] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const resolved = ticket.status === 'resolved';
  const resolvedOn = resolved ? ticket.updated : '';

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [ticket.messages.length, ticket.status]);
  useEffect(() => {
    if (created) toast.say(`Ticket #${ticket.id} submitted. We'll reply soon.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = () => {
    const text = reply.trim();
    if (!text) return;
    const today = todayIso();
    onChange({ ...ticket, status: ticket.status === 'resolved' ? 'reopened' : ticket.status, updated: today, messages: [...ticket.messages, { from: 'you', date: today, text }] });
    setReply('');
  };
  const messages = useMemo(() => ticket.messages, [ticket.messages]);
  const [leave, unsavedSheet] = useUnsavedGuard(reply.trim() !== "", onBack);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader title={`#${ticket.id}`} onBack={leave} />
      <div className="shrink-0 px-4 py-3 bg-white border-b border-mc-line">
        <div className="flex items-start gap-2">
          <p className="flex-1 text-base leading-6 font-semibold text-mc-ink">{ticket.subject}</p>
          <StatusChip status={ticket.status} />
        </div>
        <p className="mt-0.5 text-xs text-mc-muted">
          {ticket.category} · Opened {formatDate(ticket.created)}
        </p>
      </div>

      <div ref={scroller} className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-4 space-y-4">
        {messages.map((m, i) =>
          m.from === 'team' ? (
            <div key={i} className="flex items-end gap-2 max-w-[88%]">
              <span className="w-8 h-8 shrink-0 rounded-full bg-linear-to-br from-[#9D90F7] to-mc-primary text-white flex items-center justify-center" aria-hidden="true">
                <Headset className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="mb-1 text-xs text-mc-muted">
                  Team MYCPE One · {formatDate(m.date)}
                </p>
                <div className="px-3.5 py-3 rounded-2xl rounded-bl-md bg-white border border-[#E4E7EC] text-sm leading-[21px] text-mc-ink-2 whitespace-pre-line">{m.text}</div>
              </div>
            </div>
          ) : (
            <div key={i} className="ml-auto max-w-[85%] flex flex-col items-end">
              <p className="mb-1 text-xs text-mc-muted">You · {formatDate(m.date)}</p>
              <div className="px-3.5 py-3 rounded-2xl rounded-br-md bg-mc-primary text-white text-sm leading-[21px] whitespace-pre-line">{m.text}</div>
              {m.attachment && (
                <span className="mt-1.5 h-7 px-2.5 rounded-full bg-white border border-mc-line flex items-center gap-1.5 text-xs font-medium text-mc-ink-2">
                  <Paperclip className="w-3.5 h-3.5 text-mc-muted" aria-hidden="true" />
                  {m.attachment}
                </span>
              )}
            </div>
          )
        )}
        {ticket.status === 'pending' && (
          <p className="text-center text-xs text-mc-muted">Our team usually replies within one business day.</p>
        )}
        {resolved && (
          <div className="pt-2 flex flex-col items-center gap-2">
            <div className="w-full flex items-center gap-3 text-xs text-mc-muted">
              <span className="flex-1 border-t border-dashed border-mc-line-strong" />
              <span className="inline-flex items-center gap-1.5">
                <CircleCheck className="w-4 h-4 text-[#17B26A]" aria-hidden="true" />
                Resolved on <span className="font-semibold text-mc-ink-2">{formatDate(resolvedOn)}</span>
              </span>
              <span className="flex-1 border-t border-dashed border-mc-line-strong" />
            </div>
          </div>
        )}
      </div>

      {/* Reply, or reopen once resolved */}
      <div data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
        {resolved ? (
          <div>
            <p className="mb-2 text-center text-xs text-mc-muted">Still need help with this?</p>
            <button
              type="button"
              onClick={() => {
                onChange({ ...ticket, status: 'reopened', updated: todayIso() });
                toast.say('Ticket reopened. Add a reply to tell us more.');
              }}
              className="w-full h-12 rounded-xl border border-mc-primary bg-mc-primary-tint text-mc-primary text-base font-semibold flex items-center justify-center gap-2 cursor-pointer active:bg-mc-primary-soft"
            >
              <RotateCcw className="w-[18px] h-[18px]" aria-hidden="true" />
              Reopen Ticket
            </button>
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl border border-mc-line-strong focus-within:border-mc-primary">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={1}
                placeholder={`Reply to the team, ${firstName}…`}
                aria-label="Reply"
                className="w-full max-h-28 bg-transparent text-[14px] leading-6 text-mc-ink placeholder:text-[#98A2B3] resize-none outline-hidden [field-sizing:content] select-text"
              />
            </div>
            <button
              type="button"
              onClick={send}
              disabled={!reply.trim()}
              className="w-11 h-11 shrink-0 rounded-full bg-mc-primary text-white flex items-center justify-center cursor-pointer active:bg-mc-primary-pressed disabled:bg-[#C4BEF7]"
              aria-label="Send reply"
            >
              <SendHorizontal className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
      {toast.el}
      {unsavedSheet}
    </div>
  );
};

/* -------------------------------- Help topics -------------------------------- */

/** A step ("1. …") or a paragraph */
const Answer: React.FC<{ paras: string[] }> = ({ paras }) => (
  <div className="space-y-2.5 text-sm leading-[22px] text-mc-text">
    {paras.map((p, i) => {
      const step = p.match(/^(\d+)\.\s+(.*)$/);
      return step ? (
        <p key={i} className="flex gap-2.5">
          <span className="w-5 h-5 mt-px shrink-0 rounded-full bg-mc-primary-tint text-mc-primary text-[10.5px] font-bold flex items-center justify-center">{step[1]}</span>
          <span>{step[2]}</span>
        </p>
      ) : (
        <p key={i}>{p}</p>
      );
    })}
  </div>
);

/** Highlights what was searched for */
const Mark: React.FC<{ text: string; q: string }> = ({ text, q }) => {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-[#FEF0C7] text-inherit rounded-sm">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
};

export const McHelpTopics: React.FC<{ onBack: () => void; onCreate: () => void }> = ({ onBack, onCreate }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const q = query.trim().toLowerCase();
  const list = FAQS.map((f, i) => ({ ...f, i })).filter((f) => !q || `${f.q} ${f.a.join(' ')}`.toLowerCase().includes(q));
  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader title="Help Topics / FAQs" onBack={onBack} />
      <div className="shrink-0 px-4 pt-2 pb-3 bg-white border-b border-mc-line">
        <label className="h-11 px-3 rounded-xl border border-mc-line-strong flex items-center gap-2 focus-within:border-mc-primary">
          <Search className="w-[18px] h-[18px] text-mc-muted" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(null);
            }}
            placeholder="Search Topics / FAQs"
            aria-label="Search Topics / FAQs"
            className="flex-1 min-w-0 bg-transparent text-sm text-mc-ink placeholder:text-[#98A2B3] focus:outline-hidden select-text"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="w-6 h-6 rounded-full flex items-center justify-center text-mc-muted cursor-pointer" aria-label="Clear search">
              <X className="w-4 h-4" />
            </button>
          )}
        </label>
        {q && <p className="mt-2 text-xs text-mc-muted">{list.length} {list.length === 1 ? 'result' : 'results'}</p>}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-3 pb-8 space-y-3">
        {list.length > 0 && (
          <ul className="rounded-2xl bg-white border border-[#E4E7EC] overflow-hidden divide-y divide-mc-line">
            {list.map((f) => {
              const on = open === f.i;
              return (
                <li key={f.i} className={on ? 'bg-[#FCFBFF]' : ''}>
                  <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : f.i)} className="w-full px-4 py-3.5 flex items-start gap-3 text-left cursor-pointer active:bg-mc-page">
                    <span className={`flex-1 text-[14px] leading-[22px] font-semibold transition-colors ${on ? 'text-mc-primary' : 'text-mc-ink'}`}>
                      <Mark text={f.q} q={q} />
                    </span>
                    <span className={`mt-0.5 w-6 h-6 shrink-0 rounded-full flex items-center justify-center transition-colors ${on ? 'bg-mc-primary-tint text-mc-primary' : 'text-mc-ink-2'}`} aria-hidden="true">
                      <ChevronDown className={`w-[18px] h-[18px] transition-transform duration-200 ${on ? 'rotate-180' : ''}`} />
                    </span>
                  </button>
                  {on && (
                    <div className="px-4 pb-4 animate-in fade-in slide-in-from-top-1 duration-200">
                      <Answer paras={f.a} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {!list.length && (
          <McEmptyState compact icon={BookOpen} title="No matching topics" text="Try other words, or ask our team directly." action={{ label: 'Create Ticket', icon: Plus, onClick: onCreate }} />
        )}
        <div className="p-4 rounded-2xl bg-mc-primary-tint border border-mc-primary-soft flex items-center gap-3">
          <MessageSquareText className="w-5 h-5 shrink-0 text-mc-primary" aria-hidden="true" />
          <p className="flex-1 text-[12px] leading-[18px] text-mc-ink-2">Didn't find your answer?</p>
          <button type="button" onClick={onCreate} className="h-9 px-3 rounded-lg bg-mc-primary text-white text-sm font-semibold cursor-pointer active:bg-mc-primary-pressed">
            Create Ticket
          </button>
        </div>
      </div>
    </div>
  );
};
