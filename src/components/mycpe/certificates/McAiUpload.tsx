import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useQuickFill } from '../../../hooks/useQuickFill';
import { McPageHeader } from '../common/McPage';
import { McButton } from '../common/McUi';
import { Analysis, AnalyzeStep } from './AnalyzeStep';
import { clearDraft, contentHash } from './certDraft';
import { LicensesProvider } from './certLicenses';
import { blankCertificate, Certificate, certificateHasData, CertFile, MAX_BYTES, MAX_FILES, plural, SubmittedCertificate, toPayload, toSubmitted, uid, UploadError, withoutAiTags, applyNewDetails, detailChanges, DetailChange, UPLOAD_ERROR_TEXT } from './certModel';
import { analyzeCertificate, SAMPLE_FILES, submitCertificates, uploadCertificate } from './certService';
import { CertificateViewer } from './CertificateViewer';
import { McConfirm, McConfirmSheet } from './McFormControls';
import { ReviewStep } from './ReviewStep';
import { FileSourceSheet } from './ManualFileField';
import { CompareSheet, ReplaceProgress } from './ReplaceCertificate';
import { UploadStep } from './UploadStep';

type Step = 'upload' | 'analyze' | 'review' | 'success';

interface McAiUploadProps {
  /** Signed-in account: any draft an older version saved for it is cleared */
  account: string;
  /** The learner's own licences */
  licenses: string[];
  /** Submitted before, to catch the same certificate twice */
  history: SubmittedCertificate[];
  /** Leave the flow, back to Credit Certificates */
  onClose: () => void;
  /** complete: all of them went through, so this screen closes and the success popup shows */
  onSubmitted: (certificates: SubmittedCertificate[], complete: boolean) => void;
  /** Edit a submitted certificate: opens on its review */
  edit?: SubmittedCertificate['source'];
  /** Add Certificate Manually: nothing read by AI, each file picked in the form; up to three */
  manual?: boolean;
}

/** What the learner can change, to tell whether anything was */
const signature = (c: Certificate, f: CertFile) =>
  JSON.stringify([c.title, c.date, c.delivery, c.learning, c.multiple, c.provider, c.allocations.map((a) => [a.qualification, a.rows.map((r) => [r.field, r.credits])]), c.sessions.map((x) => [x.name, x.date, x.allocations.map((a) => [a.qualification, a.rows.map((r) => [r.field, r.credits])])]), f.name, f.size]);

const kindOf = (f: File): CertFile['kind'] => {
  const ext = f.name.toLowerCase().split('.').pop();
  if (f.type === 'application/pdf' || ext === 'pdf') return 'PDF';
  if (f.type === 'image/jpeg' || ext === 'jpg' || ext === 'jpeg') return 'JPG';
  if (f.type === 'image/png' || ext === 'png') return 'PNG';
  return 'FILE';
};

/** Profile › Credit Certificates › Upload & Autofill with AI: upload, analyze, review, submitted */
export const McAiUpload: React.FC<McAiUploadProps> = ({ account, licenses, history, onClose, onSubmitted, edit, manual }) => {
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
  // Editing: what it was when opened, to ask before leaving with changes
  const original = useRef('');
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
  // Manual: the certificate is there before its file is
  const reviewList = (manual ? files : valid).map((f) => certificates[f.id]).filter((c): c is Certificate => Boolean(c));
  // Manual: the certificate and its file share this id
  const [manualId] = useState(() => edit?.certificate.id ?? uid('manual'));
  const allAnalyzed = valid.length > 0 && valid.every((f) => certificates[f.id]);

  /* ---------------------------------- Files ----------------------------------- */

  const patchFile = (id: string, patch: Partial<CertFile>) => setFiles((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const forgetHash = (id?: string) => hashes.current.forEach((owner, h) => owner === id && hashes.current.delete(h));

  const listed = useRef(files);
  listed.current = files;
  const upload = async (f: CertFile, index: number) => {
    // Same content, same certificate (a demo sample has no content: its name and size stand in)
    const hash = f.blob ? await contentHash(f.blob, f.name) : `${f.size}:${f.name}`;
    if (gone.current) return;
    const owner = hashes.current.get(hash);
    const dupe: UploadError | null = owner && owner !== f.id && listed.current.some((x) => x.id === owner) ? 'duplicate' : history.some((x) => x.hash === hash) ? 'submitted' : null;
    if (dupe) return patchFile(f.id, { status: 'error', error: dupe });
    hashes.current.set(hash, f.id);
    patchFile(f.id, { hash });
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
  /** Manual: the picked file takes the place of the one before */
  const setManualFile = (id: string, f: File | Omit<CertFile, 'id' | 'status'>) => {
    const base = f instanceof File ? { id, name: f.name, size: f.size, kind: kindOf(f) } : { ...f, id };
    const old = files.find((x) => x.id === id)?.url;
    if (old) URL.revokeObjectURL(old);
    forgetHash(id);
    const swap = (next: CertFile) => setFiles((prev) => prev.map((x) => (x.id === id ? next : x)));
    const error: UploadError | null = base.kind === 'FILE' ? 'format' : base.size > MAX_BYTES ? 'size' : null;
    if (error) return swap({ ...base, status: 'error', error });
    const url = f instanceof File ? URL.createObjectURL(f) : undefined;
    if (url) urls.current.push(url);
    const next: CertFile = { ...base, url, blob: f instanceof File ? f : undefined, status: 'uploading' };
    swap(next);
    void upload(next, 0);
  };
  /** Manual: one more empty certificate, opened */
  const addManual = (id = uid('manual')) => {
    // Once per id (the opening effect can run twice in development)
    setFiles((prev) => (prev.some((f) => f.id === id) ? prev : [...prev, { id, name: '', size: 0, kind: 'FILE', status: 'empty' }]));
    setCertificates((prev) => ({ ...prev, [id]: blankCertificate(id, { source: 'manual' }) }));
    setAnalysis((prev) => ({ ...prev, [id]: { state: 'manual', stage: 0 } }));
    setOpenId(id);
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
      if (done.length) onSubmitted(done, !failed.length);
      // All sent: the screen closes (the success popup shows over the list)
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

  /* ---------------------------------- Start ----------------------------------- */

  // Nothing is kept between visits: leaving ends the process. Clears what an older version saved.
  useEffect(() => {
    void clearDraft(account);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Opens on a certificate's review (Edit) */
  const seed = (file: CertFile, certificate: Certificate) => {
    original.current = signature(withoutAiTags(certificate), file);
    const url = file.blob ? URL.createObjectURL(file.blob) : undefined;
    if (url) urls.current.push(url);
    if (file.hash) hashes.current.set(file.hash, file.id);
    setFiles([{ ...file, url }]);
    setCertificates({ [certificate.id]: { ...withoutAiTags(certificate), reviewed: false } });
    setAnalysis({ [certificate.id]: { state: certificate.source === 'manual' ? 'manual' : 'done', stage: 0 } });
    setOpenId(certificate.id);
    setStep('review');
  };

  useEffect(() => {
    if (edit) return seed(edit.file, edit.certificate);
    // Add Certificate Manually: one empty certificate, its file still to be picked
    if (manual) {
      addManual(manualId);
      setStep('review');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Everything submitted: back to the list
  useEffect(() => {
    if (step === 'success') onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  /* -------------------------------- Navigation -------------------------------- */

  const back = () => {
    if (submitting) return;
    if (manual && !edit) {
      const untouched = files.every((f) => f.status === 'empty' && !(certificates[f.id] && certificateHasData(certificates[f.id])));
      if (untouched) return onClose();
      return setConfirm({
        title: 'Discard this process?',
        text: `The ${files.length > 1 ? 'certificates' : 'certificate'} you've uploaded and the details you've entered will be removed.`,
        confirmLabel: 'Discard',
        cancelLabel: 'Cancel',
        onConfirm: onClose,
      });
    }
    if (edit) {
      const c = certificates[edit.certificate.id];
      const f = files.find((x) => x.id === edit.certificate.id);
      if (!c || !f || signature(c, f) === original.current) return onClose();
      return setConfirm({
        title: 'Discard changes?',
        text: "The changes you've made to this certificate won't be saved.",
        confirmLabel: 'Discard',
        cancelLabel: 'Keep Editing',
        onConfirm: onClose,
      });
    }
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
    // Leaving ends the process: nothing is kept
    setConfirm({
      title: 'Discard this process?',
      text: "The certificates you've uploaded and the details you've entered will be removed.",
      confirmLabel: 'Discard',
      cancelLabel: 'Cancel',
      onConfirm: onClose,
    });
  };

  // Studio Quick Fill: three sample certificates, where there are none yet
  useQuickFill(
    step === 'upload'
      ? () => {
          if (!files.length) addFiles(SAMPLE_FILES);
        }
      : undefined
  );

  /* ------------------------- Upload New (AI-read certificates) ------------------------- */

  // A new file for a certificate AI has read: uploaded, read, compared, then kept or used
  const [renewing, setRenewing] = useState<{ id: string; file: CertFile; stage: number; error: string | null; hash?: string; next?: Certificate; changes?: DetailChange[] } | null>(null);
  const [choosingNew, setChoosingNew] = useState(false);
  const renewFor = useRef<string | null>(null);
  const renewRun = useRef(0);
  const askNewFile = (id: string) => {
    renewFor.current = id;
    setChoosingNew(true);
  };
  const stopRenewing = () => {
    renewRun.current++;
    setRenewing(null);
  };
  const attachNew = (id: string, f: CertFile, hash?: string) => {
    const url = f.blob ? URL.createObjectURL(f.blob) : undefined;
    if (url) urls.current.push(url);
    const old = files.find((x) => x.id === id)?.url;
    if (old) URL.revokeObjectURL(old);
    forgetHash(id);
    if (hash) hashes.current.set(hash, id);
    patchFile(id, { name: f.name, size: f.size, kind: f.kind, url, blob: f.blob, hash, sample: undefined, status: 'uploaded', error: undefined });
  };
  const uploadNew = async (id: string, picked: File) => {
    const run = ++renewRun.current;
    const live = () => run === renewRun.current && !gone.current;
    const temp: CertFile = { id: uid('file'), name: picked.name, size: picked.size, kind: kindOf(picked), blob: picked, status: 'uploading' };
    const fail = (error: string) => live() && setRenewing((r) => r && { ...r, error });
    setRenewing({ id, file: temp, stage: 0, error: null });
    const bad: UploadError | null = temp.kind === 'FILE' ? 'format' : temp.size > MAX_BYTES ? 'size' : null;
    if (bad) return fail(UPLOAD_ERROR_TEXT[bad]);
    const hash = await contentHash(picked, picked.name);
    if (!live()) return;
    const owner = hashes.current.get(hash);
    if (owner === id) return fail('This is the same file that is already attached.');
    if (owner && listed.current.some((x) => x.id === owner)) return fail(UPLOAD_ERROR_TEXT.duplicate);
    if (history.some((x) => x.hash === hash)) return fail(UPLOAD_ERROR_TEXT.submitted);
    const upload = await uploadCertificate(temp, 0);
    if (!live()) return;
    if (upload) return fail(UPLOAD_ERROR_TEXT[upload]);
    setRenewing((r) => r && { ...r, stage: 1, hash });
    // Demo: a different sample than this certificate, so there's something to compare
    const index = (valid.findIndex((x) => x.id === id) + 1) % 3;
    const result = await analyzeCertificate(temp, { index, onStage: () => {}, signal: new AbortController().signal }).catch(() => null);
    if (!live()) return;
    if (!result || !result.ok) return fail("AI couldn't read the course details from this file. Try a clearer copy of the certificate.");
    setRenewing((r) => r && { ...r, stage: 2 });
    await new Promise((done) => setTimeout(done, 700));
    if (!live()) return;
    const current = certificates[id];
    const changes = current ? detailChanges(current, result.certificate) : [];
    // Nothing differs: the new file just takes the old one's place
    if (!changes.length) {
      attachNew(id, temp, hash);
      return setRenewing(null);
    }
    setRenewing((r) => r && { ...r, next: result.certificate, changes });
  };
  const finishRenew = (useNew: boolean) => {
    const r = renewing;
    if (!r?.next || !r.changes) return;
    const current = certificates[r.id];
    if (useNew && current) put(applyNewDetails(current, r.next, r.changes));
    attachNew(r.id, r.file, r.hash);
    setRenewing(null);
    setSubmitError(null);
  };

  const viewed = files.find((f) => f.id === viewing);
  const sampleFor = (id: string) => SAMPLE_FILES[(files.findIndex((f) => f.id === id) + 1) % SAMPLE_FILES.length];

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
          onUploadNew={askNewFile}
          editing={Boolean(edit)}
          manual={
            manual
              ? { onPick: setManualFile, onRetry: retryUpload, onSampleFile: (id) => setManualFile(id, sampleFor(id)), onAdd: !edit && files.length < MAX_FILES ? () => addManual() : undefined }
              : undefined
          }
        />
      )}

      {viewed && <CertificateViewer file={viewed} onClose={() => setViewing(null)} />}
      {renewing && !renewing.changes && (
        <ReplaceProgress
          fileName={renewing.file.name}
          stage={renewing.stage}
          error={renewing.error}
          onClose={stopRenewing}
          onRetry={() => {
            const id = renewing.id;
            stopRenewing();
            askNewFile(id);
          }}
        />
      )}
      <CompareSheet
        open={Boolean(renewing?.changes)}
        fileName={renewing?.file.name ?? ''}
        changes={renewing?.changes ?? []}
        onUseNew={() => finishRenew(true)}
        onKeep={() => finishRenew(false)}
        onCancel={stopRenewing}
      />
      <FileSourceSheet
        open={choosingNew}
        title="Upload New Certificate"
        onClose={() => setChoosingNew(false)}
        onPick={(f) => {
          setChoosingNew(false);
          if (renewFor.current) void uploadNew(renewFor.current, f);
        }}
      />
      <McConfirmSheet confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
    </LicensesProvider>
  );
};
