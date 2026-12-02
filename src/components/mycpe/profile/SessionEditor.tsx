import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { McSessionStyleProvider } from '../common/McSessionStyle';
import { McPageHeader } from '../common/McPage';
import { McButton } from '../common/McUi';
import { Certificate, Session, sessionErrors, SubmittedCertificate } from '../certificates/certModel';
import { LicensesProvider } from '../certificates/certLicenses';
import { CertificateViewer } from '../certificates/CertificateViewer';
import { McConfirm, McConfirmSheet } from '../certificates/McFormControls';
import { SessionPage } from '../certificates/SessionPage';

/** One session of an imported conference certificate, edited on its own; the others aren't reviewed again */
export const SessionEditor: React.FC<{
  certificate: SubmittedCertificate;
  sessionId: string;
  licenses: string[];
  onClose: () => void;
  onSave: (c: Certificate) => Promise<void>;
}> = ({ certificate, sessionId, licenses, onClose, onSave }) => {
  const source = certificate.source.certificate;
  const index = source.sessions.findIndex((s) => s.id === sessionId);
  const [session, setSession] = useState<Session | undefined>(source.sessions[index]);
  const [flagged, setFlagged] = useState<string[]>([]);
  const [viewing, setViewing] = useState(false);
  const [confirm, setConfirm] = useState<McConfirm | null>(null);
  const [saving, setSaving] = useState(false);

  if (!session) return null;
  const errors = Object.fromEntries(sessionErrors(session).filter((e) => flagged.includes(e.key)).map((e) => [e.key, e.message]));
  const changed = JSON.stringify(session) !== JSON.stringify(source.sessions[index]);

  return (
    <LicensesProvider value={licenses}>
      <McSessionStyleProvider value="UI-1">
        <div className="relative flex-1 min-h-0 flex flex-col bg-white">
          <SessionPage
            session={session}
            number={index + 1}
            total={source.sessions.length}
            title={source.title}
            meta={`Session ${index + 1} of ${source.sessions.length}`}
            heading="Edit Session"
            doneLabel="Save Changes"
            isNew={false}
            errorKey={null}
            errors={errors}
            covered={viewing || saving}
            onChange={(s) => {
              setSession(s);
              // Cleared as each one is fixed
              setFlagged((f) => f.filter((k) => sessionErrors(s).some((e) => e.key === k)));
            }}
            onView={() => setViewing(true)}
            onConfirm={setConfirm}
            onInvalid={setFlagged}
            onClose={onClose}
            onBack={() =>
              changed
                ? setConfirm({ title: 'Discard changes?', text: "The changes you've made to this session won't be saved.", confirmLabel: 'Discard', cancelLabel: 'Keep Editing', onConfirm: onClose })
                : onClose()
            }
            onDone={async (s) => {
              setSaving(true);
              await onSave({ ...source, sessions: source.sessions.map((x) => (x.id === s.id ? s : x)) });
            }}
          />
          {saving && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/60" role="status" aria-label="Saving">
              <Loader2 className="w-8 h-8 text-mc-primary animate-spin motion-reduce:animate-none" aria-hidden="true" />
            </div>
          )}
          {viewing && <CertificateViewer file={certificate.source.file} onClose={() => setViewing(false)} />}
          <McConfirmSheet confirm={confirm} onClose={() => setConfirm(null)} />
        </div>
      </McSessionStyleProvider>
    </LicensesProvider>
  );
};

/** Stand-in for the existing course evaluation: submitting it makes the certificate available */
export const McEvaluation: React.FC<{ title: string; onBack: () => void; onSubmit: () => Promise<void> }> = ({ title, onBack, onSubmit }) => {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <McPageHeader title="Course Evaluation" onBack={() => !busy && onBack()} />
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <img src="/brand/Icon.png" alt="" className="w-14 h-16 object-contain" draggable={false} />
        <h2 className="mt-5 text-lg leading-6 font-semibold text-mc-ink">{title}</h2>
        <p className="mt-2 text-sm text-mc-muted">The existing course evaluation opens here. This screen's design isn't added yet.</p>
      </div>
      <footer data-toast-dock className="shrink-0 px-4 pt-3 border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 16px)' }}>
        <McButton
          disabled={busy}
          aria-busy={busy}
          onClick={async () => {
            setBusy(true);
            await onSubmit();
          }}
        >
          {busy && <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
          {busy ? 'Submitting' : 'Submit Evaluation'}
        </McButton>
      </footer>
    </div>
  );
};
