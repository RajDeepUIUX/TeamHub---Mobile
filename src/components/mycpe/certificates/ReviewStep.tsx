import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { CircleAlert, Loader2, Plus, Trash2 } from 'lucide-react';
import { useQuickFill } from '../../../hooks/useQuickFill';
import { McPageHeader } from '../common/McPage';
import { McButton, McCheckBox } from '../common/McUi';
import { AiField, Certificate, CertFile, certificateHasData, learningMethodsFor, newSession, reviewStatus, Session, sessionHasData, SubmittedCertificate, validateCertificate, warningsFor } from './certModel';
import { CertificateForm, FailedCertificate } from './CertificateForm';
import { CertificateTabs, CourseHeader } from './CertificateTabs';
import { fillBlanks } from './certQuickFill';
import { FinalCheck } from './FinalCheck';
import { scrollToError, useKeyboardRoom } from './formScroll';
import { McConfirm } from './McFormControls';
import { SessionPage } from './SessionPage';

interface ReviewStepProps {
  certificates: Certificate[];
  files: CertFile[];
  openId: string | null;
  retrying: string[];
  submitting: boolean;
  submitError: string | null;
  history: SubmittedCertificate[];
  /** The certificate is being viewed over this screen */
  viewing: boolean;
  onBack: () => void;
  onOpen: (id: string | null) => void;
  onChange: (c: Certificate) => void;
  onView: (id: string) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  onManual: (id: string) => void;
  onConfirm: (c: McConfirm) => void;
  onSubmit: () => void;
  /** A certificate AI read: pick a new file to replace its file */
  onUploadNew?: (id: string) => void;
  /** Add Certificate Manually: typed in, each with its file picked in the form; up to three */
  manual?: { onPick: (id: string, f: File) => void; onRetry: (id: string) => void; onSampleFile: (id: string) => void; onAdd?: () => void };
  /** Editing a submitted certificate: saved straight away, no final check */
  editing?: boolean;
}

/** One certificate at a time with the tabs as a map, then a final check */
export const ReviewStep: React.FC<ReviewStepProps> = (p) => {
  const { certificates } = p;
  const total = certificates.length;
  const panelId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const scrolls = useRef<Record<string, number>>({});
  const [checking, setChecking] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [openSession, setOpenSession] = useState<{ id: string; isNew?: boolean; errorKey?: string } | null>(null);
  useKeyboardRoom(scrollRef);

  const fileOf = (id: string) => p.files.find((f) => f.id === id)!;
  const current = certificates.find((x) => x.id === p.openId) ?? certificates.find((x) => !x.reviewed) ?? certificates[0];
  const currentId = current?.id;
  const reviewed = certificates.filter((x) => x.reviewed).length;
  const ready = total > 0 && certificates.every((x) => x.reviewed && x.source !== 'failed' && validateCertificate(x, fileOf(x.id)).length === 0);
  const final = checking && ready;

  // Each certificate keeps its place
  const place = final ? 'final' : (currentId ?? '');
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = place === 'final' ? 0 : (scrolls.current[place] ?? 0);
  }, [place]);
  // Removed the last certificate left to review
  useEffect(() => {
    if (checking && !ready) setChecking(false);
  }, [checking, ready]);
  // Confirmed again for whatever is about to be submitted
  useEffect(() => {
    setAgreed(false);
  }, [final, total]);

  // Back from a session: its card has the focus and is in view
  const lastSession = useRef<string | null>(null);
  useEffect(() => {
    if (openSession) lastSession.current = openSession.id;
    else if (lastSession.current) {
      const box = scrollRef.current;
      const el = box?.querySelector<HTMLElement>(`[data-session="${CSS.escape(lastSession.current)}"]`);
      lastSession.current = null;
      if (!box || !el) return;
      el.focus({ preventScroll: true });
      const b = box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      if (r.top < b.top || r.bottom > b.bottom) scrollToError(scrollRef, el.dataset.errorKey!);
    }
  }, [openSession]);

  // Studio Quick Fill: blanks of the certificate on screen
  useQuickFill(
    current && current.source !== 'failed' && !final
      ? () => {
          // Manual: a sample file too, when none is in yet
          if (p.manual && !['uploaded', 'uploading'].includes(fileOf(current.id).status)) p.manual.onSampleFile(current.id);
          change(fillBlanks(current));
        }
      : undefined
  );

  if (!current) return null;
  const c = current;
  const file = fileOf(c.id);
  const failed = c.source === 'failed';
  const retrying = p.retrying.includes(c.id);

  const invalid = c.flagged.length ? validateCertificate(c, file).filter((e) => c.flagged.includes(e.key)) : [];
  const errors = Object.fromEntries(invalid.map((e) => [e.key, e.message]));
  const errorSessions = [...new Set(invalid.flatMap((e) => e.sessionId ?? []))];
  const titleOf = (x: Certificate) => x.title.trim() || fileOf(x.id).name || 'New Certificate';

  function change(next: Certificate, edited?: AiField) {
    const keys = validateCertificate(next, fileOf(next.id)).map((e) => e.key);
    p.onChange({
      ...next,
      reviewed: false,
      flagged: next.flagged.filter((k) => keys.includes(k)),
      aiFilled: edited ? next.aiFilled.filter((f) => f !== edited) : next.aiFilled,
    });
  }

  const open = (id: string) => {
    if (id !== c.id && !c.visited) p.onChange({ ...c, visited: true });
    setChecking(false);
    p.onOpen(id);
  };

  /** True when it can be submitted; otherwise goes to the first thing missing */
  const confirmReview = () => {
    const found = validateCertificate(c, file);
    if (!found.length) {
      p.onChange({ ...c, attempted: false, flagged: [], visited: true, reviewed: true });
      return true;
    }
    p.onChange({ ...c, attempted: true, flagged: found.map((e) => e.key), visited: true, reviewed: false });
    if (found[0].sessionId) setOpenSession({ id: found[0].sessionId, errorKey: found[0].key });
    else scrollToError(scrollRef, found[0].key);
    return false;
  };

  const main = () => {
    if (failed) return p.onRetry(c.id);
    if (final) {
      // Submit stays disabled until the details are confirmed
      if (agreed) p.onSubmit();
      return;
    }
    if (!confirmReview()) return;
    if (p.editing) return p.onSubmit();
    // The next one still to review, wrapping round; after the last one, the final check
    const i = certificates.findIndex((x) => x.id === c.id);
    const next = [...certificates.slice(i + 1), ...certificates.slice(0, i)].find((x) => !x.reviewed);
    if (next) {
      delete scrolls.current[next.id];
      p.onOpen(next.id);
    } else setChecking(true);
  };
  const submitLabel = total === 1 ? 'Submit Certificate' : `Submit ${total} Certificates`;
  const label = failed ? (retrying ? 'Analyzing' : 'Retry') : p.editing ? (p.submitting ? 'Saving' : 'Save Changes') : p.submitting ? 'Submitting' : final ? submitLabel : 'Confirm & Continue';
  const busy = p.submitting || (failed && retrying);

  /* --------------------------------- Sessions --------------------------------- */

  const session = c.sessions.find((s) => s.id === openSession?.id);
  const setSessions = (sessions: Session[]) => change({ ...c, sessions });
  const closeSession = () => {
    // Added by mistake and left untouched
    if (session && openSession?.isNew && !session.date && !sessionHasData(session) && c.sessions.length > 1) setSessions(c.sessions.filter((s) => s.id !== session.id));
    setOpenSession(null);
  };

  const warningsOf = (x: Certificate) => warningsFor(x, certificates, p.history);
  const meta = failed ? undefined : [c.delivery, learningMethodsFor(c.delivery).length ? c.learning : null].filter(Boolean).join(' · ');

  return (
    <>
      <div className="flex-1 min-h-0 flex flex-col" inert={Boolean(session) || p.viewing}>
        <McPageHeader
          title={final ? 'Review & Submit' : p.editing ? 'Edit Certificate' : p.manual ? 'Add Certificate Manually' : 'Review Certificates'}
          onBack={() => {
            if (p.submitting) return;
            if (final) setChecking(false);
            else p.onBack();
          }}
        />
        {!final && (
          // Stays put while the form scrolls; the shadow shows the form going under it
          <div className={`relative z-10 shrink-0 flex flex-col transition-shadow ${scrolled ? 'shadow-[0_6px_12px_-6px_rgba(16,24,40,0.18)]' : ''}`}>
            {total > 1 && (
              <CertificateTabs
                tabs={certificates.map((x) => ({ id: x.id, title: titleOf(x), status: reviewStatus(x, fileOf(x.id), x.id === c.id) }))}
                activeId={c.id}
                panelId={panelId}
                onSelect={open}
              />
            )}
            {!p.manual && <CourseHeader title={titleOf(c)} meta={meta} onView={() => p.onView(c.id)} />}
          </div>
        )}

        <div
          ref={scrollRef}
          id={panelId}
          role={total > 1 && !final ? 'tabpanel' : undefined}
          aria-labelledby={total > 1 && !final ? `${panelId}-${c.id}` : undefined}
          inert={p.submitting}
          onScroll={(e) => {
            if (!final) scrolls.current[c.id] = e.currentTarget.scrollTop;
            setScrolled(e.currentTarget.scrollTop > 4);
          }}
          className={`flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-6 ${final ? 'pt-4 bg-mc-page' : 'pt-3'}`}
        >
          {!final && !(p.editing && !p.manual) && (
            <p className="mb-4 text-sm leading-5 text-mc-text">
              {p.manual ? 'Upload your certificate and enter its details exactly as they appear on it.' : 'Review and confirm the details of your uploaded certificates.'}
            </p>
          )}
          {final ? (
            <FinalCheck certificates={certificates} warningsOf={warningsOf} onEdit={open} />
          ) : failed ? (
            <FailedCertificate certificate={c} retrying={retrying} others={total > 1} onManual={() => p.onManual(c.id)} onRemove={() => p.onRemove(c.id)} />
          ) : (
            <CertificateForm
              key={c.id}
              certificate={c}
              file={file}
              errors={errors}
              errorSessions={errorSessions}
              warnings={warningsOf(c)}
              onChange={change}
              onOpenSession={(id) => setOpenSession({ id })}
              onAddSession={() => {
                const s = newSession();
                setSessions([...c.sessions, s]);
                setOpenSession({ id: s.id, isNew: true });
              }}
              onView={() => p.onView(c.id)}
              onRemove={() => {
                if (!certificateHasData(c)) return p.onRemove(c.id);
                p.onConfirm({
                  title: 'Remove this certificate?',
                  text: 'The uploaded file and its details will be removed. Your other certificates stay as they are.',
                  confirmLabel: 'Remove',
                  onConfirm: () => p.onRemove(c.id),
                });
              }}
              onConfirm={p.onConfirm}
              manual={p.manual && { onPick: (f) => p.manual!.onPick(c.id, f), onRetry: () => p.manual!.onRetry(c.id) }}
              onUploadNew={c.source === 'ai' && p.onUploadNew ? () => p.onUploadNew!(c.id) : undefined}
            />
          )}
          {p.manual && !final && !p.editing && (
            <div className="mt-5 space-y-2">
              {total > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    if (!certificateHasData(c) && file.status === 'empty') return p.onRemove(c.id);
                    p.onConfirm({
                      title: 'Remove this certificate?',
                      text: 'The file and details of this certificate will be removed. Your other certificates stay as they are.',
                      confirmLabel: 'Remove',
                      onConfirm: () => p.onRemove(c.id),
                    });
                  }}
                  className="w-full min-h-11 text-sm font-semibold text-mc-error flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Remove This Certificate
                </button>
              )}
              {p.manual.onAdd && (
                <button
                  type="button"
                  onClick={p.manual.onAdd}
                  className="w-full h-12 rounded-xl border border-dashed border-mc-primary bg-mc-primary-tint text-[14px] font-semibold text-mc-primary flex items-center justify-center gap-1.5 cursor-pointer active:bg-mc-primary-soft"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  Add Another Certificate
                </button>
              )}
            </div>
          )}
        </div>

        <footer data-toast-dock className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
          {p.submitError && (final || p.editing) && (
            <p role="alert" className="mb-2 flex items-start gap-1.5 text-[12px] leading-[18px] font-medium text-mc-error">
              <CircleAlert className="w-4 h-4 mt-px shrink-0" aria-hidden="true" />
              {p.submitError}
            </p>
          )}
          {final && (
            <div className="mb-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={agreed}
                disabled={p.submitting}
                onClick={() => setAgreed((a) => !a)}
                className="w-full min-h-11 flex items-center gap-2.5 text-left text-[12px] leading-[18px] text-mc-ink-2 cursor-pointer"
              >
                <McCheckBox checked={agreed} />
                I confirm that these details match my {total === 1 ? 'certificate' : 'certificates'}.
              </button>
            </div>
          )}
          {total > 1 && !final && (
            <div className="mb-2.5 flex items-center gap-3">
              <p className="text-[12px] leading-5 font-medium text-mc-text whitespace-nowrap" aria-live="polite">
                {reviewed === total ? 'All certificates reviewed' : `${reviewed} of ${total} certificates reviewed`}
              </p>
              <span className="flex-1 flex gap-1" aria-hidden="true">
                {certificates.map((x) => (
                  <span key={x.id} className={`flex-1 h-1 rounded-full ${x.reviewed ? 'bg-[#17B26A]' : 'bg-mc-line'}`} />
                ))}
              </span>
            </div>
          )}
          <McButton disabled={busy || (final && !agreed)} aria-busy={busy} onClick={main}>
            {busy && <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
            {label}
          </McButton>
        </footer>
      </div>

      {session && (
        <SessionPage
          key={session.id}
          session={session}
          number={c.sessions.indexOf(session) + 1}
          total={c.sessions.length}
          title={titleOf(c)}
          meta={total > 1 ? `Certificate ${certificates.indexOf(c) + 1}` : undefined}
          isNew={Boolean(openSession?.isNew)}
          errorKey={openSession?.errorKey ?? null}
          errors={errors}
          covered={p.viewing}
          onChange={(s) => setSessions(c.sessions.map((x) => (x.id === s.id ? s : x)))}
          onRemove={() => {
            const remove = () => {
              setOpenSession(null);
              setSessions(c.sessions.filter((x) => x.id !== session.id));
            };
            if (!sessionHasData(session)) return remove();
            p.onConfirm({
              title: `Remove Session ${c.sessions.indexOf(session) + 1}?`,
              text: 'The details and credits entered for this session will be removed.',
              confirmLabel: 'Remove',
              onConfirm: remove,
            });
          }}
          onView={() => p.onView(c.id)}
          onConfirm={p.onConfirm}
          onInvalid={(keys) => p.onChange({ ...c, flagged: [...new Set([...c.flagged, ...keys])] })}
          onClose={closeSession}
        />
      )}
    </>
  );
};
