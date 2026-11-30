// Upload & Autofill with AI: option lists, conditional rules, validation and totals (no UI here)

/* ------------------------------------ Options ------------------------------------ */

export const DELIVERY_METHODS = [
  'Group Program',
  'Self Study Program',
  'Blended Learning Programs',
  'Committee / Firm Meeting',
  'Publication',
  'Instruction',
  'University',
  'Technical Reviewer',
  'Informal Learning',
  'Certification Programs',
  'Editorial Advisory Credit',
  'Fraud Magazine',
  'ACFE Working Group',
  'CFE Exam Development',
  'ACFE-Approved Certification Programs',
  'Chapter Programming',
  'Project Work',
  'Mentoring',
];

const LEARNING_METHODS: Record<string, string[]> = {
  'Group Program': ['Live Webinars', 'In-Person Events', 'Virtual Conference'],
  'Self Study Program': ['On Demand', 'E-Books', 'Podcasts', 'Nano Courses'],
};

export const PROVIDERS = ['AICPA', 'ACFE', 'Becker Professional Education', 'Checkpoint Learning (Thomson Reuters)', 'CPA Academy', 'Kaplan'];

export const QUALIFICATIONS = [
  'AFSP',
  'Alabama - CPA (US)',
  'Alaska - CPA (US)',
  'CA - Ireland',
  'CFE',
  'CMA',
  'CPE',
  'CPP',
  'California - IAR',
  'EA',
  'Idaho - CPA (US)',
  'Iowa - CPA (US)',
];

/** No qualification-specific mapping exists in the app, so every qualification offers the full list */
export const FIELDS_OF_STUDY = [
  'Accounting',
  'Accounting & Auditing',
  'Auditing',
  'Behavioral Ethics',
  'Business Law',
  'Communications and Marketing',
  'Ethics',
  'Federal Ethics',
  'Federal Tax Law',
  'Federal Tax Update',
  'Finance',
  'Information Technology',
];

/* ------------------------------------- Model ------------------------------------- */

export const MAX_FILES = 5;
export const MAX_BYTES = 20 * 1024 * 1024;
/** Per field of study. Placeholder until the product limit is confirmed. */
export const MAX_CREDITS = 100;
export const ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

export interface CertFile {
  id: string;
  name: string;
  size: number;
  kind: 'PDF' | 'JPG' | 'PNG' | 'FILE';
  /** Preview of the real file; none for a demo sample */
  url?: string;
  /** Demo sample (Quick Fill): which sample result it stands for */
  sample?: number;
  /** The picked file itself (kept for the draft) */
  blob?: Blob;
  /** Same content, same hash */
  hash?: string;
  /** empty: Add Certificate Manually, before a file is picked */
  status: 'empty' | 'uploading' | 'uploaded' | 'error';
  error?: UploadError;
}

export type UploadError = 'format' | 'size' | 'content' | 'upload' | 'duplicate' | 'submitted';
export const UPLOAD_ERROR_TEXT: Record<UploadError, string> = {
  format: 'Unsupported file format. Please upload a PDF, JPG, or PNG file.',
  size: 'This file exceeds the 20 MB limit.',
  content: 'Uploaded file does not contain certificate details.',
  upload: 'This file could not be uploaded. Please try again.',
  duplicate: 'This file has already been added.',
  submitted: 'This certificate has already been submitted.',
};

export interface FieldRow {
  id: string;
  field: string | null;
  credits: string;
}
export interface Allocation {
  id: string;
  qualification: string;
  rows: FieldRow[];
  /** Filled by AI and not edited since */
  ai?: boolean;
}
export interface Session {
  id: string;
  name: string;
  /** YYYY-MM-DD */
  date: string;
  allocations: Allocation[];
  /** Filled by AI and not edited since */
  ai?: SessionAiField[];
}

export type SessionAiField = 'name' | 'date' | 'quals';
export type FailReason = 'failed' | 'not_certificate';
export type AiField = 'title' | 'date' | 'delivery' | 'learning' | 'multiple' | 'provider' | 'quals';

export interface Certificate {
  /** Same as its file's id */
  id: string;
  title: string;
  date: string;
  delivery: string | null;
  learning: string | null;
  multiple: boolean | null;
  provider: string | null;
  allocations: Allocation[];
  sessions: Session[];

  source: 'ai' | 'manual' | 'failed';
  failReason?: FailReason;
  /** Filled by AI and not edited since */
  aiFilled: AiField[];
  /** Labels of the fields AI couldn't identify */
  unidentified: string[];
  nameMismatch?: boolean;

  reviewed: boolean;
  /** Confirm & Continue was tapped with something missing */
  attempted: boolean;
  /** Error keys found by that tap and not fixed since: the only ones shown, so a field just added or being edited is never red */
  flagged: string[];
  /** Opened at least once */
  visited: boolean;
}

let seq = 0;
export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export const newRow = (field: string | null = null, credits = ''): FieldRow => ({ id: uid('row'), field, credits });
export const newAllocation = (qualification: string, rows: FieldRow[] = [newRow()]): Allocation => ({ id: uid('alloc'), qualification, rows });
export const newSession = (date = '', name = '', allocations: Allocation[] = []): Session => ({ id: uid('session'), name, date, allocations });
export const blankCertificate = (id: string, patch: Partial<Certificate> = {}): Certificate => settle({
  id,
  title: '',
  date: '',
  delivery: null,
  learning: null,
  multiple: null,
  provider: null,
  allocations: [],
  sessions: [],
  source: 'ai',
  aiFilled: [],
  unidentified: [],
  reviewed: false,
  attempted: false,
  flagged: [],
  visited: false,
  ...patch,
});

/* ------------------------------- Conditional rules ------------------------------- */

export const learningMethodsFor = (delivery: string | null) => (delivery ? LEARNING_METHODS[delivery] ?? [] : []);

/** "Does this certificate include multiple sessions?" */
export const asksSessions = (c: Pick<Certificate, 'delivery' | 'learning'>) =>
  c.delivery === 'Group Program' && (c.learning === 'In-Person Events' || c.learning === 'Virtual Conference');

/** Date, qualifications and credits live in course sessions instead of on the certificate */
export const isSessionMode = (c: Certificate) => asksSessions(c) && c.multiple === true;

/** Drops whatever the current selections no longer allow */
const settle = (c: Certificate): Certificate => {
  const learning = c.learning && learningMethodsFor(c.delivery).includes(c.learning) ? c.learning : null;
  const next = { ...c, learning };
  // A hidden answer is dropped, and what AI said about it
  if (!asksSessions(next)) return { ...next, multiple: null, sessions: [], aiFilled: next.aiFilled.filter((f) => f !== 'multiple') };
  // No unless AI or the learner says otherwise
  if (next.multiple !== true) return { ...next, multiple: false, sessions: [] };
  // Session mode always has at least one session; the certificate's own date and qualifications are kept, unused, in case it's switched back
  return next.sessions.length ? next : { ...next, sessions: [newSession(next.date)] };
};

export const setDelivery = (c: Certificate, delivery: string) => settle({ ...c, delivery });
export const setLearning = (c: Certificate, learning: string) => settle({ ...c, learning });
export const setMultiple = (c: Certificate, multiple: boolean) => settle({ ...c, multiple });

const rowHasData = (r: FieldRow) => Boolean(r.field || r.credits);
export const allocationHasData = (a: Allocation) => a.rows.some(rowHasData);
export const sessionHasData = (s: Session) => Boolean(s.name.trim() || s.allocations.length);
export const certificateHasData = (c: Certificate) =>
  Boolean(c.title || c.date || c.delivery || c.provider || c.allocations.length || c.sessions.some(sessionHasData));

/** A change that would remove entered session details */
export const losesSessions = (from: Certificate, to: Certificate) => isSessionMode(from) && !isSessionMode(to) && from.sessions.some(sessionHasData);

/* --------------------------------- Allocations ---------------------------------- */

/** Keeps the allocations already made and adds blank ones for new qualifications, in list order */
export const withQualifications = (allocations: Allocation[], selected: string[]) =>
  selected.map((q) => allocations.find((a) => a.qualification === q) ?? newAllocation(q));

/** A field of study can be used once per qualification */
export const fieldsTaken = (a: Allocation, exceptRow: string) => a.rows.filter((r) => r.id !== exceptRow && r.field).map((r) => r.field as string);

export const updateRow = (a: Allocation, rowId: string, patch: Partial<FieldRow>): Allocation => {
  if (patch.field && fieldsTaken(a, rowId).includes(patch.field)) return a;
  return { ...a, ai: false, rows: a.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)) };
};
/** Course sessions only; a certificate without sessions allows one field of study per qualification */
export const addRow = (a: Allocation): Allocation => ({ ...a, ai: false, rows: [...a.rows, newRow()] });
export const removeRow = (a: Allocation, rowId: string): Allocation => (a.rows.length > 1 ? { ...a, ai: false, rows: a.rows.filter((r) => r.id !== rowId) } : a);

const rowsText = (a: Allocation, multiple: boolean) => JSON.stringify((multiple ? a.rows : a.rows.slice(0, 1)).map((r) => [r.field, Number(r.credits)]));
/** The first qualification is complete and at least one other is different */
export const canApplyToAll = (list: Allocation[], multiple: boolean) =>
  list.length > 1 && allocationErrors(list.slice(0, 1), !multiple).length === 0 && list.some((a) => rowsText(a, multiple) !== rowsText(list[0], multiple));
/** The first qualification's fields of study and credits, for every other one */
export const applyToAll = (list: Allocation[]): Allocation[] =>
  list.map((a, i) => (i === 0 ? a : { ...a, ai: false, rows: list[0].rows.map((r) => newRow(r.field, r.credits)) }));

/** Digits and one decimal point */
export const cleanCredits = (v: string) => {
  const [whole, ...rest] = v.replace(/,/g, '.').replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${whole}.${rest.join('')}` : whole;
};
const creditValue = (v: string) => (/^(\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN);
export const totalCredits = (a: Allocation) => a.rows.reduce((sum, r) => sum + (creditValue(r.credits) || 0), 0);
export const formatCredits = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return `${Number.isInteger(r * 10) ? r.toFixed(1) : r.toFixed(2)} ${r === 1 ? 'Credit' : 'Credits'}`;
};

/** Credits per qualification, across sessions. Not summed together: the same course counts separately towards each licence. */
export const creditSummary = (c: Certificate) => {
  const totals = new Map<string, number>();
  const allocations = isSessionMode(c) ? c.sessions.flatMap((s) => s.allocations) : c.allocations.map((a) => ({ ...a, rows: a.rows.slice(0, 1) }));
  allocations.forEach((a) => totals.set(a.qualification, (totals.get(a.qualification) ?? 0) + totalCredits(a)));
  return [...totals].map(([qualification, credits]) => ({ qualification, credits }));
};

/** Fields AI couldn't identify that the learner hasn't filled in yet */
export const stillUnidentified = (c: Certificate) => {
  const sessions = isSessionMode(c);
  const allocations = sessions ? c.sessions.flatMap((s) => s.allocations) : c.allocations;
  const filled: Record<string, boolean> = {
    'Course Title': Boolean(c.title.trim()),
    'Date of Completion': sessions ? c.sessions.every((s) => s.date) : Boolean(c.date),
    'Method of Delivery': Boolean(c.delivery),
    'Continuing Education Provider': Boolean(c.provider),
    Credits: allocations.length > 0 && allocations.every((a) => totalCredits(a) > 0),
  };
  return c.unidentified.filter((label) => !filled[label]);
};

/* ---------------------------------- Validation ---------------------------------- */

export interface CertError {
  key: string;
  message: string;
  sessionId?: string;
}
export const rowKey = (allocId: string, rowId: string, part: 'field' | 'credits') => `${allocId}/${rowId}/${part}`;
export const sessionKey = (sessionId: string, part: 'name' | 'date' | 'quals') => `${sessionId}/${part}`;

const allocationErrors = (allocations: Allocation[], oneField: boolean, sessionId?: string): CertError[] =>
  allocations.flatMap((a) =>
    (oneField ? a.rows.slice(0, 1) : a.rows).flatMap((r) => {
      const out: CertError[] = [];
      if (!r.field) out.push({ key: rowKey(a.id, r.id, 'field'), message: 'Select a field of study.', sessionId });
      else if (fieldsTaken(a, r.id).includes(r.field) && !oneField) out.push({ key: rowKey(a.id, r.id, 'field'), message: 'Already added.', sessionId });
      if (!r.credits) out.push({ key: rowKey(a.id, r.id, 'credits'), message: 'Enter credits.', sessionId });
      else if (!(creditValue(r.credits) > 0)) out.push({ key: rowKey(a.id, r.id, 'credits'), message: 'Enter valid credits.', sessionId });
      else if (creditValue(r.credits) > MAX_CREDITS) out.push({ key: rowKey(a.id, r.id, 'credits'), message: `Enter up to ${MAX_CREDITS}.`, sessionId });
      return out;
    })
  );

export const today = () => new Date().toLocaleDateString('en-CA');
const dateError = (iso: string) => (!iso ? 'Select the date of completion.' : iso > today() ? "Date of completion can't be in the future." : null);

export const sessionErrors = (s: Session): CertError[] => [
  ...(s.name.trim() ? [] : [{ key: sessionKey(s.id, 'name'), message: 'Enter the session name.', sessionId: s.id }]),
  ...(dateError(s.date) ? [{ key: sessionKey(s.id, 'date'), message: dateError(s.date)!, sessionId: s.id }] : []),
  ...(s.allocations.length ? [] : [{ key: sessionKey(s.id, 'quals'), message: 'Select at least one qualification.', sessionId: s.id }]),
  ...allocationErrors(s.allocations, false, s.id),
];

/** Errors in the order the fields appear; fields that aren't showing are never checked */
export const validateCertificate = (c: Certificate, file: CertFile | undefined): CertError[] => {
  const sessions = isSessionMode(c);
  const out: CertError[] = [];
  if (!c.title.trim()) out.push({ key: 'title', message: 'Enter the course title.' });
  const date = sessions ? null : dateError(c.date);
  if (date) out.push({ key: 'date', message: date });
  if (!c.delivery) out.push({ key: 'delivery', message: 'Select the method of delivery.' });
  if (learningMethodsFor(c.delivery).length && !c.learning) out.push({ key: 'learning', message: 'Select the learning method.' });
  if (asksSessions(c) && c.multiple === null) out.push({ key: 'multiple', message: 'Select Yes or No.' });
  if (!c.provider) out.push({ key: 'provider', message: 'Select the provider.' });
  if (sessions) {
    if (!c.sessions.length) out.push({ key: 'sessions', message: 'Add at least one session.' });
    c.sessions.forEach((s) => out.push(...sessionErrors(s)));
  } else {
    if (!c.allocations.length) out.push({ key: 'quals', message: 'Select at least one qualification.' });
    out.push(...allocationErrors(c.allocations, true));
  }
  if (!file || file.status !== 'uploaded') out.push({ key: 'file', message: 'Upload the certificate.' });
  return out;
};

export type ReviewStatus = 'Needs Review' | 'Incomplete' | 'Reviewed' | 'Analysis Failed';
export const reviewStatus = (c: Certificate, file: CertFile | undefined, isOpen: boolean): ReviewStatus => {
  if (c.source === 'failed') return 'Analysis Failed';
  if (c.reviewed) return 'Reviewed';
  if ((c.attempted || (c.visited && !isOpen)) && validateCertificate(c, file).length) return 'Incomplete';
  return 'Needs Review';
};

/* ----------------------------------- Duplicates ---------------------------------- */

const datesOf = (c: Certificate) => (isSessionMode(c) ? c.sessions.map((s) => s.date) : [c.date]).filter(Boolean);
const sameTitle = (a: string, b: string) => a.trim() !== '' && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Things to check before submitting. They're shown, but don't stop anyone. */
export const warningsFor = (c: Certificate, all: Certificate[], submitted: SubmittedCertificate[]): string[] => {
  const dates = datesOf(c);
  const out: string[] = [];
  if (c.nameMismatch) out.push("The certificate holder's name doesn't match your name.");
  const twin = all.findIndex((x) => x.id !== c.id && sameTitle(x.title, c.title) && datesOf(x).some((d) => dates.includes(d)));
  if (twin >= 0) out.push(`Same course title and date as Certificate ${twin + 1}.`);
  if (submitted.some((x) => sameTitle(x.title, c.title) && x.dates.some((d) => dates.includes(d)))) out.push('You have already submitted a certificate with this course title and date.');
  return out;
};

/* ------------------------------------ Display ------------------------------------ */

export const formatDate = (iso: string) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
export const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* ----------------------------------- Submission ---------------------------------- */

/** Only what applies to the certificate's structure is sent */
export const toPayload = (c: Certificate, file: CertFile) => {
  const rows = (a: Allocation, oneField: boolean) => ({
    qualification: a.qualification,
    fieldsOfStudy: (oneField ? a.rows.slice(0, 1) : a.rows).map((r) => ({ fieldOfStudy: r.field, credits: Number(r.credits) })),
  });
  const base = { fileId: file.id, fileName: file.name, courseTitle: c.title.trim(), methodOfDelivery: c.delivery, provider: c.provider };
  const learning = learningMethodsFor(c.delivery).length ? { learningMethod: c.learning } : {};
  return isSessionMode(c)
    ? {
        ...base,
        ...learning,
        multipleSessions: true as const,
        sessions: c.sessions.map((s) => ({ name: s.name.trim(), dateOfCompletion: s.date, qualifications: s.allocations.map((a) => rows(a, false)) })),
      }
    : {
        ...base,
        ...learning,
        ...(asksSessions(c) ? { multipleSessions: false as const } : {}),
        dateOfCompletion: c.date,
        qualifications: c.allocations.map((a) => rows(a, true)),
      };
};
export type CertificatePayload = ReturnType<typeof toPayload>;

/** What Credit Certificates shows after a submission */
export interface SubmittedCertificate {
  id: string;
  title: string;
  provider: string;
  delivery: string;
  learning: string | null;
  dates: string[];
  /** Conference / event: each session with its own credits */
  sessions: { name: string; date: string; credits: { qualification: string; credits: number }[] }[];
  credits: { qualification: string; credits: number }[];
  submittedOn: string;
  fileName: string;
  hash?: string;
  /** What was reviewed, so Edit can open it again */
  source: { certificate: Certificate; file: CertFile };
}
/* ---------------------------------- Upload New ---------------------------------- */

/** Course structure: method, sessions and the qualifications they carry go together */
const structureOf = (c: Certificate) =>
  isSessionMode(c)
    ? c.sessions.map((s) => `${s.name.trim()}|${s.date}|${s.allocations.map((a) => `${a.qualification}:${totalCredits(a)}`).join(',')}`).join(';')
    : c.allocations.map((a) => `${a.qualification}:${totalCredits(a)}`).join(',');
const qualText = (c: Certificate) =>
  isSessionMode(c) ? plural(c.sessions.length, 'session') : c.allocations.map((a) => `${a.qualification} (${formatCredits(totalCredits(a))})`).join(', ');

export interface DetailChange {
  key: 'title' | 'date' | 'delivery' | 'learning' | 'provider' | 'quals';
  label: string;
  current: string;
  next: string;
}

/** What the new file reads differently from what's there; anything it couldn't read doesn't count */
export const detailChanges = (current: Certificate, next: Certificate): DetailChange[] => {
  const out: DetailChange[] = [];
  const diff = (key: DetailChange['key'], label: string, a: string, b: string) => {
    if (b.trim() && a.trim().toLowerCase() !== b.trim().toLowerCase()) out.push({ key, label, current: a, next: b });
  };
  diff('title', 'Course Title', current.title, next.title);
  if (!isSessionMode(current) && !isSessionMode(next)) diff('date', 'Date of Completion', formatDate(current.date), formatDate(next.date));
  diff('delivery', 'Method of Delivery', current.delivery ?? '', next.delivery ?? '');
  diff('learning', 'Learning Method', current.learning ?? '', next.learning ?? '');
  diff('provider', 'Continuing Education Provider', current.provider ?? '', next.provider ?? '');
  const nextHasCredits = isSessionMode(next) ? next.sessions.length > 0 : next.allocations.length > 0;
  if (nextHasCredits && structureOf(current) !== structureOf(next))
    out.push({ key: 'quals', label: isSessionMode(next) ? 'Course Sessions' : 'Qualifications & Credits', current: qualText(current), next: qualText(next) });
  return out;
};

/** Use New Details: what changed comes from the new file and shows as AI-filled */
export const applyNewDetails = (current: Certificate, next: Certificate, changes: DetailChange[]): Certificate => {
  const has = (k: DetailChange['key']) => changes.some((x) => x.key === k);
  // Method, learning method, sessions and credits are one structure: a change to any of them takes the new one whole
  const structure = has('delivery') || has('learning') || has('quals');
  const tagged: AiField[] = [];
  let out: Certificate = { ...current, reviewed: false, flagged: [] };
  if (has('title')) (out = { ...out, title: next.title }), tagged.push('title');
  if (has('date')) (out = { ...out, date: next.date }), tagged.push('date');
  if (has('provider')) (out = { ...out, provider: next.provider }), tagged.push('provider');
  if (structure) {
    out = { ...out, delivery: next.delivery, learning: next.learning, multiple: next.multiple, sessions: next.sessions, allocations: next.allocations, date: next.date || out.date };
    tagged.push(...(['date', 'delivery', 'learning', 'multiple', 'quals'] as AiField[]).filter((f) => next.aiFilled.includes(f) && (f !== 'date' || next.date)));
  }
  return { ...out, aiFilled: [...new Set([...current.aiFilled, ...tagged])] };
};

/** Once saved, nothing is shown as AI-filled any more (editing a submitted certificate) */
export const withoutAiTags = (c: Certificate): Certificate => ({
  ...c,
  aiFilled: [],
  allocations: c.allocations.map((a) => ({ ...a, ai: false })),
  sessions: c.sessions.map((s) => ({ ...s, ai: [], allocations: s.allocations.map((a) => ({ ...a, ai: false })) })),
});

export const toSubmitted = (c: Certificate, file: CertFile): SubmittedCertificate => ({
  id: c.id,
  title: c.title.trim(),
  provider: c.provider ?? '',
  delivery: c.delivery ?? '',
  learning: learningMethodsFor(c.delivery).length ? c.learning : null,
  dates: [...new Set(datesOf(c))].sort(),
  sessions: isSessionMode(c) ? c.sessions.map((x) => ({ name: x.name.trim(), date: x.date, credits: x.allocations.map((a) => ({ qualification: a.qualification, credits: totalCredits(a) })) })) : [],
  credits: creditSummary(c),
  submittedOn: today(),
  fileName: file.name,
  hash: file.hash,
  source: { certificate: c, file: { ...file, url: undefined } },
});
