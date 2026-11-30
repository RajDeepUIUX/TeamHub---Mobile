import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useQuickFill } from '../../../hooks/useQuickFill';
import { McPageHeader } from '../common/McPage';
import { McButton } from '../common/McUi';
import { Analysis, AnalyzeStep } from './AnalyzeStep';
import { clearDraft, contentHash, Draft, loadDraft, saveDraft } from './certDraft';
import { LicensesProvider } from './certLicenses';
import { blankCertificate, Certificate, certificateHasData, CertFile, MAX_BYTES, MAX_FILES, plural, SubmittedCertificate, toPayload, toSubmitted, uid, UploadError } from './certModel';
import { analyzeCertificate, SAMPLE_FILES, submitCertificates, uploadCertificate } from './certService';
import { CertificateViewer } from './CertificateViewer';
import { McConfirm, McConfirmSheet } from './McFormControls';
import { ReviewStep } from './ReviewStep';
import { UploadStep } from './UploadStep';

type Step = 'upload' | 'analyze' | 'review' | 'success';

interface McAiUploadProps {
  /** Whose draft this is */
  account: string;
  /** The learner's own licences */
  licenses: string[];
  /** Submitted before, to catch the same certificate twice */
  history: SubmittedCertificate[];
  /** Leave the flow, back to Credit Certificates */
  onClose: () => void;
  onSubmitted: (certificates: SubmittedCertificate[]) => void;
}

const kindOf = (f: File): CertFile['kind'] => {
  const ext = f.name.toLowerCase().split('.').pop();
  if (f.type === 'application/pdf' || ext === 'pdf') return 'PDF';
  if (f.type === 'image/jpeg' || ext === 'jpg' || ext === 'jpeg') return 'JPG';
  if (f.type === 'image/png' || ext === 'png') return 'PNG';
  return 'FILE';
};

/** Profile › Credit Certificates › Upload & Autofill with AI: upload, analyze, review, submitted */
export const McAiUpload: React.FC<McAiUploadProps> = ({ account, licenses, history, onClose, onSubmitted }) => {
  const [step, setStep] = useState<Step>('upload');
  const [files, setFiles] = useState<CertFile[]>([]);
  const [overLimit, setOverLimit] = useState(false);
  // Keyed by file, so each certificate stands on its own
  const [certificates, setCertificates] = useState<Record<string, Certificate>>({});
  const [analysis, setAnalysis] = useState<Record<string, Analysis>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<McConfirm | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedCertificate[]>([]);

  const submitLock = useRef(false);
  const run = useRef<AbortController | null>(null);
  const urls = useRef<string[]>([]);
  const gone = useRef(false);
  // Content → file, to catch the same file added twice
  const hashes = useRef(new Map<string, string>());
  useEffect(
    () => {
      gone.current = false;
      return () => {
        gone.current = true;
        run.current?.abort();
        urls.current.forEach((u) => URL.revokeObjectURL(u));
      };
    },
    []
  );

  const valid = files.filter((f) => f.status === 'uploaded');
  const reviewList = valid.map((f) => certificates[f.id]).filter((c): c is Certificate => Boolean(c));
  const allAnalyzed = valid.length > 0 && valid.every((f) => certificates[f.id]);

  /* ---------------------------------- Files ----------------------------------- */

  const patchFile = (id: string, patch: Partial<CertFile>) => setFiles((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const forgetHash = (id?: string) => hashes.current.forEach((owner, h) => owner === id && hashes.current.delete(h));

  const listed = useRef(files);
  listed.current = files;
  const upload = async (f: CertFile, index: number) => {
    if (f.blob) {
      const hash = await contentHash(f.blob, f.name);
      if (gone.current) return;
      const owner = hashes.current.get(hash);
      const error: UploadError | null = owner && owner !== f.id && listed.current.some((x) => x.id === owner) ? 'duplicate' : history.some((x) => x.hash === hash) ? 'submitted' : null;
      if (error) return patchFile(f.id, { status: 'error', error });
      hashes.current.set(hash, f.id);
      patchFile(f.id, { hash });
    }
    const error = await uploadCertificate(f, index);
    if (gone.current) return;
    patchFile(f.id, { status: error ? 'error' : 'uploaded', error: error ?? undefined });
  };

  /** `replaceId`: the file with an error that these take the place of */
  const addFiles = (incoming: (File | Omit<CertFile, 'id' | 'status'>)[], replaceId?: string) => {
    if (!incoming.length) return;
    const room = MAX_FILES - files.filter((f) => f.status !== 'error').length;
    const added: CertFile[] = [];
    let taken = 0;
    let over = false;
    incoming.forEach((f) => {
      const base = f instanceof File ? { id: uid('file'), name: f.name, size: f.size, kind: kindOf(f) } : { ...f, id: uid('file') };
      const error: UploadError | null = base.kind === 'FILE' ? 'format' : base.size > MAX_BYTES ? 'size' : null;
      if (error) return void added.push({ ...base, status: 'error', error });
      if (taken >= room) {
        over = true;
        return;
      }
      taken++;
      const url = f instanceof File ? URL.createObjectURL(f) : undefined;
      if (url) urls.current.push(url);
      added.push({ ...base, url, blob: f instanceof File ? f : undefined, status: 'uploading' });
    });
    setOverLimit(over);
    forgetHash(replaceId);
    setFiles((prev) => [...prev.filter((f) => f.id !== replaceId), ...added]);
    added.filter((f) => f.status === 'uploading').forEach((f, i) => void upload(f, i));
  };
  const retryUpload = (id: string) => {
    const f = files.find((x) => x.id === id);
    if (!f) return;
    patchFile(id, { status: 'uploading', error: undefined });
    void upload(f, 0);
  };
  const drop = <T,>(rec: Record<string, T>, id: string) => {
    const { [id]: _gone, ...rest } = rec;
    return rest;
  };
  const removeNow = (id: string) => {
    const url = files.find((f) => f.id === id)?.url;
    if (url) URL.revokeObjectURL(url);
    forgetHash(id);
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setCertificates((prev) => drop(prev, id));
    setAnalysis((prev) => drop(prev, id));
    setOverLimit(false);
    if (openId === id) setOpenId(null);
    if (step === 'review' && reviewList.every((c) => c.id === id)) setStep('upload');
  };
  const removeFile = (id: string) => {
    const c = certificates[id];
    if (!c || !certificateHasData(c)) return removeNow(id);
    setConfirm({
      title: 'Remove this certificate?',
      text: 'The uploaded file and its details will be removed. Your other certificates stay as they are.',
      confirmLabel: 'Remove',
      onConfirm: () => removeNow(id),
    });
  };

  /* --------------------------------- Analysis --------------------------------- */

  const setOne = (id: string, a: Analysis) => setAnalysis((prev) => ({ ...prev, [id]: a }));
  const put = (c: Certificate) => setCertificates((prev) => ({ ...prev, [c.id]: c }));

  /** All at the same time; a failure never affects the others */
  const analyze = (targets: CertFile[], signal: AbortSignal) =>
    targets.forEach(async (f) => {
      try {
        const result = await analyzeCertificate(f, {
          index: valid.findIndex((x) => x.id === f.id),
          onStage: (stage) => setOne(f.id, { state: 'analyzing', stage }),
          signal,
        });
        if (signal.aborted) return;
        if (result.ok) {
          put(result.certificate);
          setOne(f.id, { state: 'done', stage: 0 });
        } else {
          put(blankCertificate(f.id, { source: 'failed', failReason: result.reason }));
          setOne(f.id, { state: 'failed', stage: 0, reason: result.reason });
        }
      } catch {
        if (signal.aborted) return;
        put(blankCertificate(f.id, { source: 'failed', failReason: 'failed' }));
        setOne(f.id, { state: 'failed', stage: 0, reason: 'failed' });
      }
    });

  const toReview = () => {
    setStep('review');
    setOpenId((id) => id ?? valid.find((f) => !certificates[f.id]?.reviewed)?.id ?? null);
  };

  const start = () => {
    const targets = valid.filter((f) => !certificates[f.id]);
    if (!targets.length) return toReview();
    run.current?.abort();
    run.current = new AbortController();
    setAnalysis((prev) => ({ ...prev, ...Object.fromEntries(targets.map((f) => [f.id, { state: 'analyzing', stage: 0 } as Analysis])) }));
    setStep('analyze');
    analyze(targets, run.current.signal);
  };

  const retry = (id: string) => {
    const f = files.find((x) => x.id === id);
    if (!f) return;
    if (!run.current || run.current.signal.aborted) run.current = new AbortController();
    setOne(id, { state: 'analyzing', stage: 0 });
    analyze([f], run.current.signal);
  };

  const enterManually = (id: string) => {
    put(blankCertificate(id, { source: 'manual' }));
    setOne(id, { state: 'manual', stage: 0 });
  };

  /* ---------------------------------- Submit ---------------------------------- */

  const submit = async () => {
    // Guards against a second tap before the button disables
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const fileOf = (c: Certificate) => files.find((f) => f.id === c.id)!;
      const { failed } = await submitCertificates(reviewList.map((c) => toPayload(c, fileOf(c))));
      const ok = reviewList.filter((c) => !failed.includes(c.id));
      const done = ok.map((c) => toSubmitted(c, fileOf(c)));
      setSubmitted((prev) => [...prev, ...done]);
      if (done.length) onSubmitted(done);
      if (!failed.length) return setStep('success');
      // The ones that went through are done; the rest stay here to try again
      const sent = ok.map((c) => c.id);
      setFiles((prev) => prev.filter((f) => !sent.includes(f.id)));
      setCertificates((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !sent.includes(id))));
      setSubmitError(`${done.length} of ${plural(reviewList.length, 'certificate')} submitted. ${failed.length === 1 ? "This one couldn't" : "These couldn't"} be submitted. Please try again.`);
    } catch {
      setSubmitError("Your certificates couldn't be submitted. Your details are saved here. Please try again.");
    } finally {
      setSubmitting(false);
      submitLock.current = false;
    }
  };

  const startOver = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
    setFiles([]);
    setCertificates({});
    setAnalysis({});
    setOpenId(null);
    setOverLimit(false);
    setSubmitError(null);
    setSubmitted([]);
    hashes.current.clear();
    setStep('upload');
  };

  /* ---------------------------------- Draft ----------------------------------- */

  // Nothing is saved until we know whether there's a draft to continue
  const [draftReady, setDraftReady] = useState(false);
  const canSave = useRef(true);
  const discarded = useRef(false);

  const restore = (d: Draft) => {
    const back = d.files.map((f) => {
      const url = f.blob ? URL.createObjectURL(f.blob) : undefined;
      if (url) urls.current.push(url);
      if (f.hash) hashes.current.set(f.hash, f.id);
      return { ...f, url };
    });
    setFiles(back);
    setCertificates(d.certificates);
    setAnalysis(
      Object.fromEntries(
        Object.values(d.certificates).map((c) => [c.id, { state: c.source === 'failed' ? 'failed' : c.source === 'manual' ? 'manual' : 'done', stage: 0, reason: c.failReason } as Analysis])
      )
    );
    setOpenId(d.openId);
    const ready = back.filter((f) => f.status === 'uploaded');
    if (d.step === 'review' && ready.length && ready.every((f) => d.certificates[f.id])) setStep('review');
    back.filter((f) => f.status === 'uploading').forEach((f, i) => void upload(f, i));
    setDraftReady(true);
  };

  useEffect(() => {
    let on = true;
    void loadDraft(account).then((d) => {
      if (!on) return;
      if (!d) return setDraftReady(true);
      const when = new Date(d.savedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
      setConfirm({
        title: 'Continue where you left off?',
        text: `You have ${plural(d.files.length, 'certificate')} from ${when} that ${d.files.length === 1 ? "hasn't" : "haven't"} been submitted.`,
        cancelLabel: 'Start Over',
        confirmLabel: 'Continue',
        safe: true,
        onConfirm: () => restore(d),
        onDismiss: () => restore(d),
        onCancel: () => {
          void clearDraft(account);
          setDraftReady(true);
        },
      });
    });
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const keep = () => {
    if (discarded.current) return;
    if (!files.length || step === 'success') return void clearDraft(account);
    void saveDraft(account, { files, certificates, step: step === 'review' ? 'review' : 'upload', openId, savedAt: Date.now() }).then((ok) => {
      canSave.current = ok;
    });
  };
  const keepNow = useRef(keep);
  keepNow.current = draftReady ? keep : () => {};
  useEffect(() => {
    if (!draftReady) return;
    const t = window.setTimeout(() => keepNow.current(), 400);
    return () => window.clearTimeout(t);
  }, [draftReady, files, certificates, step, openId]);
  useEffect(() => () => keepNow.current(), []);

  /* -------------------------------- Navigation -------------------------------- */

  const back = () => {
    if (submitting) return;
    // Review and analysis go back to the uploads; nothing is lost
    if (step === 'review') return setStep('upload');
    if (step === 'analyze') {
      const stop = () => {
        run.current?.abort();
        setAnalysis((prev) => Object.fromEntries(Object.entries(prev).filter(([, a]) => a.state !== 'analyzing')));
        setStep('upload');
      };
      if (!Object.values(analysis).some((a) => a.state === 'analyzing')) return stop();
      return setConfirm({
        title: 'Stop analyzing?',
        text: "Certificates that haven't finished will need to be analyzed again.",
        cancelLabel: 'Keep Analyzing',
        confirmLabel: 'Stop',
        onConfirm: stop,
      });
    }
    if (step === 'success' || !files.length) return onClose();
    const discard = () => {
      discarded.current = true;
      void clearDraft(account);
      onClose();
    };
    if (!canSave.current)
      return setConfirm({
        title: 'Discard your changes?',
        text: "Your certificates and the details you've entered haven't been submitted.",
        confirmLabel: 'Discard',
        cancelLabel: 'Keep Editing',
        onConfirm: discard,
      });
    setConfirm({
      title: 'Leave and continue later?',
      text: "Your certificates and the details you've entered are kept as a draft on this device.",
      cancelLabel: 'Discard Draft',
      confirmLabel: 'Save Draft',
      safe: true,
      onConfirm: onClose,
      onCancel: discard,
    });
  };

  // Studio Quick Fill: three sample certificates, where there are none yet
  useQuickFill(
    step === 'upload' && draftReady
      ? () => {
          if (!files.length) addFiles(SAMPLE_FILES);
        }
      : undefined
  );

  const viewed = files.find((f) => f.id === viewing);

  return (
    <LicensesProvider value={licenses}>
    <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col bg-white">
      {(step === 'upload' || step === 'analyze') && <McPageHeader title="Upload & Autofill with AI" onBack={back} />}

      {step === 'upload' && (
        <UploadStep
          files={files}
          allAnalyzed={allAnalyzed}
          overLimit={overLimit}
          onAddFiles={addFiles}
          onRemoveFile={removeFile}
          onRetryUpload={retryUpload}
          onPreview={setViewing}
          onAnalyze={start}
        />
      )}
      {step === 'analyze' && <AnalyzeStep files={valid} analysis={analysis} onRetry={retry} onManual={enterManually} onReview={toReview} />}
      {step === 'review' && (
        <ReviewStep
          certificates={reviewList}
          files={files}
          openId={openId}
          retrying={Object.keys(analysis).filter((id) => analysis[id].state === 'analyzing')}
          submitting={submitting}
          submitError={submitError}
          history={history}
          viewing={viewing !== null}
          onBack={back}
          onOpen={setOpenId}
          onChange={(c) => {
            put(c);
            setSubmitError(null);
          }}
          onView={setViewing}
          onRemove={removeNow}
          onRetry={retry}
          onManual={enterManually}
          onConfirm={setConfirm}
          onSubmit={submit}
        />
      )}
      {step === 'success' && <Success certificates={submitted} onView={onClose} onAddMore={startOver} />}

      {viewed && <CertificateViewer file={viewed} onClose={() => setViewing(null)} />}
      <McConfirmSheet confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
    </LicensesProvider>
  );
};

const Success: React.FC<{ certificates: SubmittedCertificate[]; onView: () => void; onAddMore: () => void }> = ({ certificates, onView, onAddMore }) => (
  <>
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-6" style={{ paddingTop: 'calc(var(--safe-top) + 56px)' }}>
      <span className="w-16 h-16 mx-auto rounded-full bg-[#ECFDF3] text-[#067647] flex items-center justify-center">
        <Check className="w-8 h-8 stroke-[2.5]" aria-hidden="true" />
      </span>
      <div role="status">
        <h1 className="mt-5 text-center text-[22px] leading-7 font-semibold text-mc-ink">Certificates submitted successfully</h1>
        <p className="mt-2 mx-auto max-w-[330px] text-center text-sm leading-5 text-mc-text">
          Your certificate details have been submitted and will be processed according to the existing credit certificate workflow.
        </p>
      </div>
      <dl className="mt-6 rounded-xl border border-mc-line-strong divide-y divide-mc-line text-sm">
        <div className="px-4 py-3 flex justify-between gap-4">
          <dt className="text-mc-text">Certificates submitted</dt>
          <dd className="font-semibold text-mc-ink tabular-nums">{certificates.length}</dd>
        </div>
        <div className="px-4 py-3 flex justify-between gap-4">
          <dt className="text-mc-text">Submission status</dt>
          <dd className="font-semibold text-[#067647] flex items-center gap-1">
            <Check className="w-4 h-4" aria-hidden="true" />
            Successful
          </dd>
        </div>
      </dl>
      <ul className="mt-3 rounded-xl border border-mc-line-strong divide-y divide-mc-line">
        {certificates.map((c) => (
          <li key={c.id} className="px-4 py-3">
            <p className="text-sm leading-5 font-medium text-mc-ink-2">{c.title}</p>
            <p className="text-xs leading-[18px] text-mc-muted">
              {c.delivery} · {c.provider}
            </p>
          </li>
        ))}
      </ul>
    </div>
    <footer className="shrink-0 px-4 pt-3 bg-white border-t border-mc-line" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
      <McButton onClick={onView}>View Credit Certificates</McButton>
      <button type="button" onClick={onAddMore} className="mt-1 w-full h-12 text-[15px] font-semibold text-mc-primary cursor-pointer">
        Add More Certificates
      </button>
    </footer>
  </>
);
