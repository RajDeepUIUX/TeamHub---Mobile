import React, { useEffect, useRef, useState } from "react";
import { CircleCheck, CircleDashed, FileText, Info, Loader2, Lock, Pencil, ScanText, ShieldCheck, Sparkles, Trash2, X, ChevronLeft } from "lucide-react";
import { BottomSheet } from "../../common/BottomSheet";
import { McPageHeader } from "../common/McPage";
import {
  McDateSheet,
  shiftIso,
  McLabeled,
  McPickField,
  McSingleSheet,
  McSheetHandle,
  McSheetHeader,
  McErrorText,
  PickButton,
  useBox,
  useFloating,
  useUnsavedGuard,
} from "../certificates/McFormControls";
import { formatDate, formatSize } from "../certificates/certModel";
import { ScanArt } from "../certificates/AnalyzeStep";
import { FileSourceSheet } from "../certificates/ManualFileField";
import { McAddOption, McAddOptions } from "../common/McAddOptions";
import { useQuickFill } from "../../../hooks/useQuickFill";
import {
  ComplianceReport,
  QUALIFICATION_RULES,
  QUESTIONS,
  QuestionKey,
  licenseNumberLabel,
  questionsOf,
  ruleFor,
  splitTitle,
  US_STATES,
} from "./complianceData";

interface Draft {
  /** Rule code ("CPA (US)", "EA") */
  code: string;
  state: string;
  /** Without the fixed prefix */
  license: string;
  originalDate: string;
  cycleStart: string;
  cycleEnd: string;
  answers: Record<string, string>;
}
const EMPTY: Draft = {
  code: "",
  state: "",
  license: "",
  originalDate: "",
  cycleStart: "",
  cycleEnd: "",
  answers: {},
};
type DateKey = "originalDate" | "cycleStart" | "cycleEnd";
const DATE_TITLE: Record<DateKey, string> = {
  originalDate: "Original License Date",
  cycleStart: "Cycle Start Date",
  cycleEnd: "Cycle End Date",
};

/** The questions this qualification asks right now (as in onboarding's License Details): state-based ones wait for the state */
const questionsFor = (d: Draft): QuestionKey[] => {
  const r = ruleFor(d.code);
  if (!r || (r.state && !d.state)) return [];
  return questionsOf(d.code);
};

const check = (d: Draft) => {
  const e: Partial<Record<string, string>> = {};
  const r = ruleFor(d.code);
  if (!d.code) e.code = "Select a qualification.";
  if (r?.state && !d.state) e.state = "Select a state.";
  if (!d.license.trim()) e.license = "Enter your license number.";
  if (!d.originalDate) e.originalDate = "Select a license date.";
  if (!d.cycleStart) e.cycleStart = "Select a start date.";
  if (!d.cycleEnd) e.cycleEnd = "Select an end date.";
  else if (d.cycleStart && d.cycleEnd <= d.cycleStart)
    e.cycleEnd = "End date must be after the start date.";
  questionsFor(d).forEach((q) => {
    if (!d.answers[q]) e[q] = "Select an answer.";
  });
  return e;
};

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Studio Quick Fill: every blank field (qualification and state if not chosen, number, dates a cycle apart, each question), as onboarding's License Details does */
const demoDraft = (d: Draft, others: string[]): Draft => {
  // A qualification not on the profile yet (state-based ones take a state still free)
  const code =
    d.code ||
    pick(
      QUALIFICATION_RULES.filter((r) =>
        r.state ? US_STATES.some((st) => !others.includes(`${st} - ${r.code}`)) : !others.includes(r.code),
      ),
    )?.code ||
    "";
  const rule = ruleFor(code);
  const state = !rule?.state ? "" : d.state || pick(US_STATES.filter((st) => !others.includes(`${st} - ${code}`)));
  const y = new Date().getFullYear();
  const next: Draft = {
    ...d,
    code,
    state,
    license: d.license || String(10000000 + Math.floor(Math.random() * 89999999)),
    originalDate: d.originalDate || `${y - 2 - Math.floor(Math.random() * 8)}-0${1 + Math.floor(Math.random() * 9)}-15`,
    cycleStart: d.cycleStart || `${y}-01-01`,
    cycleEnd: d.cycleEnd || `${y}-12-31`,
  };
  const answers: Record<string, string> = { ...d.answers };
  questionsFor(next).forEach((q) => {
    if (!answers[q]) answers[q] = q === "aftr" ? "I am not exempt from taking the 6-hour AFTR course" : "No";
  });
  return { ...next, answers };
};

/* ------------------------------ Upload & Auto-Fill ------------------------------ */

type Step = "choose" | "reading" | "form";

/** The two ways to add a qualification, as Add Certificate offers them */
const ADD_OPTIONS: McAddOption[] = [
  {
    title: "Upload & Auto-Fill with AI",
    text: "Upload or capture your license or certificate. AI extracts available details for your review.",
    icon: ScanText,
    recommended: true,
  },
  {
    title: "Add Qualification Manually",
    text: "Enter your qualification, license and CPE cycle details manually.",
    icon: Pencil,
  },
];

const READ_STAGES = [
  "Reading your document",
  "Identifying the qualification",
  "Extracting license details",
  "Finding CPE cycle dates",
];

/**
 * Demo: what AI reads from the document. The qualification, state, license number and dates; the questions
 * (exemptions and the like) aren't on a license, so they stay for the learner to answer.
 */
const aiDraft = (others: string[]): Draft => ({
  ...demoDraft(EMPTY, others),
  answers: { reciprocal: "No" },
});

const titleOf = (d: Draft) =>
  ruleFor(d.code)?.state ? `${d.state} - ${d.code}` : d.code;

const fromReport = (r: ComplianceReport): Draft => {
  const { code, state } = splitTitle(r.title);
  const prefix = ruleFor(code)?.prefix;
  return {
    code,
    state,
    license:
      prefix && r.license.startsWith(prefix)
        ? r.license.slice(prefix.length)
        : r.license,
    originalDate: r.originalDate,
    cycleStart: r.cycleStart,
    cycleEnd: r.cycleEnd,
    // Reciprocal exemption defaults to No, as in onboarding
    answers: { reciprocal: "No", ...r.answers },
  };
};

/** Read-only, filled from the qualification */
export const RegulatorField: React.FC<{ value: string; label?: string; locked?: boolean }> = ({ value, label = "Regulator", locked }) => {
  const box = useBox();
  const floating = useFloating();
  return (
    <McLabeled label={label} floated={value !== ""}>
      {({ labelId }) => (
        <div
          aria-labelledby={labelId}
          aria-readonly="true"
          role="textbox"
          className={`${box()} !bg-[#F2F4F7] py-2 flex items-center ${floating ? "px-[15px]" : "px-3.5"}`}
        >
          <span
            className={`flex-1 min-w-0 truncate ${value ? "text-mc-ink-2" : "text-[#98A2B3]"}`}
          >
            {value || (floating ? " " : label)}
          </span>
          {locked && <Lock className="w-4 h-4 ml-2 shrink-0 text-[#98A2B3]" aria-label="Can't be changed" />}
        </div>
      )}
    </McLabeled>
  );
};

/** Last in the license form: why the license details are asked for */
export const ComplianceNote: React.FC = () => (
  <p className="p-3 rounded-xl bg-mc-primary-tint flex items-start gap-2 text-xs leading-[18px] text-mc-text">
    <Info className="w-4 h-4 mt-px shrink-0 text-mc-primary" aria-hidden="true" />
    Sharing this helps us alert you about upcoming renewals, deadlines and other compliance requirements.
  </p>
);

/** License number, with the fixed first letter some regulators use (PTIN "P", CTEC "A") */
export const LicenseField: React.FC<{
  prefix?: string;
  value: string;
  error?: string;
  onChange: (v: string) => void;
  /** "PTIN", "CTEC ID": what the regulator calls it */
  label?: string;
  /** Filled by AI and not edited since */
  ai?: boolean;
}> = ({ prefix, value, error, onChange, label = "License Number", ai }) => {
  const box = useBox();
  const floating = useFloating();
  const [focused, setFocused] = useState(false);
  return (
    <McLabeled
      label={label}
      required
      ai={ai}
      error={error}
      errorKey="license"
      floated={focused || value !== "" || Boolean(prefix)}
    >
      {({ labelId, errorId }) => (
        <div
          className={`${box(error)} py-2 flex items-center gap-2 focus-within:border-mc-primary ${floating ? "px-[11px]" : "px-2.5"}`}
        >
          {prefix && (
            <span
              className="w-8 h-8 shrink-0 rounded-lg bg-mc-primary-tint text-mc-indigo text-[14px] font-bold flex items-center justify-center"
              aria-label={`Starts with ${prefix}`}
            >
              {prefix}
            </span>
          )}
          <input
            value={value}
            inputMode={prefix ? "numeric" : undefined}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={floating ? undefined : "Enter license number"}
            aria-labelledby={labelId}
            aria-required
            aria-invalid={Boolean(error)}
            aria-describedby={errorId}
            className={`flex-1 min-w-0 bg-transparent outline-hidden placeholder:text-[#98A2B3] select-text ${prefix ? "" : "px-1"}`}
          />
        </div>
      )}
    </McLabeled>
  );
};

/** CPA (US) only, optional: the NASBA CPE ID, with its fixed "CPE-" start; the info icon shows where to find it */
export const CpeIdField: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const box = useBox();
  const floating = useFloating();
  const [tip, setTip] = useState(false);
  return (
    <div>
      {/* The CPE- start always fills the box, so the label sits on the border */}
      <McLabeled label="CPE ID (optional)" floated>
        {({ labelId }) => (
          <div className={`${box()} py-2 flex items-center gap-2 focus-within:border-mc-primary ${floating ? "pl-[11px] pr-1" : "pl-2.5 pr-1"}`}>
            <span className="h-8 px-2 shrink-0 rounded-lg bg-mc-primary-tint text-mc-indigo text-[13px] font-bold flex items-center" aria-label="Starts with CPE-">
              CPE-
            </span>
            <input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="C1523621"
              aria-labelledby={labelId}
              className="flex-1 min-w-0 bg-transparent outline-hidden placeholder:text-[#98A2B3] select-text"
            />
            <button
              type="button"
              onClick={() => setTip((t) => !t)}
              className="w-10 h-10 shrink-0 flex items-center justify-center text-mc-muted active:text-mc-primary cursor-pointer"
              aria-label="About CPE ID"
              aria-expanded={tip}
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        )}
      </McLabeled>
      {tip && (
        <p role="status" className="mt-2 px-3 py-2 rounded-lg bg-[#101828] text-white text-xs leading-[18px] animate-in fade-in duration-150">
          Your NASBA CPE ID, shown on your CPA license record in CPAverify.
        </p>
      )}
      <p className="mt-1.5 text-xs leading-[18px] text-mc-muted">
        Enter your CPE ID as shown on{" "}
        <a href="https://cpaverify.org/" target="_blank" rel="noreferrer" className="font-semibold text-mc-primary underline underline-offset-2 active:text-mc-indigo">
          CPAverify
        </a>
        , e.g. CPE-C7589. One CPE ID for all your CPA licenses.
      </p>
    </div>
  );
};

/** One extra question, on its own card */
export const QuestionCard: React.FC<{
  q: QuestionKey;
  value: string;
  error?: string;
  onOpenSelect: () => void;
  onChange: (v: string) => void;
}> = ({ q, value, error, onOpenSelect, onChange }) => {
  const { text, kind, options } = QUESTIONS[q];
  // Short answers (Yes / No) sit side by side; long ones stack
  const inline = options.length <= 3 && options.every((o) => o.length <= 10);
  return (
    <div
      data-error-key={q}
      className={`px-3.5 pt-3 pb-1.5 rounded-xl bg-mc-primary-tint border animate-in fade-in slide-in-from-bottom-1 duration-200 ${error ? "border-mc-error" : "border-[#D9D3FD]"}`}
    >
      <p id={`q-${q}`} className="text-sm leading-5 font-semibold text-mc-ink">
        {text}
        <span className="text-mc-error" aria-label="required">
          {" *"}
        </span>
      </p>
      {kind === "select" ? (
        <div className="mt-2.5 mb-1.5">
          <PickButton
            value={value}
            placeholder="Select"
            ariaLabel="Select"
            error={error}
            onOpen={onOpenSelect}
          />
        </div>
      ) : (
        <div
          role="radiogroup"
          aria-labelledby={`q-${q}`}
          className={inline ? "mt-0.5 flex gap-8" : "mt-0.5"}
        >
          {options.map((o) => {
            const on = value === o;
            return (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange(o)}
                className={`${inline ? "" : "w-full"} min-h-10 py-1.5 flex items-center gap-2.5 text-left cursor-pointer active:opacity-70`}
              >
                <span
                  className={`w-5 h-5 shrink-0 rounded-full border-2 bg-white flex items-center justify-center ${on ? "border-mc-primary" : "border-mc-line-strong"}`}
                  aria-hidden="true"
                >
                  {on && (
                    <span className="w-2.5 h-2.5 rounded-full bg-mc-primary" />
                  )}
                </span>
                <span
                  className={`text-sm leading-5 ${on ? "font-semibold text-mc-ink" : "text-mc-ink-2"}`}
                >
                  {o}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {error && (
        <div className="pb-1.5">
          <McErrorText message={error} />
        </div>
      )}
    </div>
  );
};

/**
 * The one Add Qualification form, used by Compliance Report and Qualification Details, so a change here shows in both.
 * Compliance Report only adds, in a sheet; Qualification Details adds and edits (`editing`) on a full screen (`fullScreen`).
 * Some qualifications ask more (state, license prefix, extra questions): see QUALIFICATION_RULES.
 */
export const AddQualificationSheet: React.FC<{
  isOpen: boolean;
  /** Already added, so they can't be picked again */
  added: string[];
  /** Shown from Compliance Report, where existing ones can't be edited */
  editNote?: boolean;
  editing?: ComplianceReport | null;
  /** Qualification Details: the form opens as a full screen instead of a sheet (same fields, same rules) */
  fullScreen?: boolean;
  onClose: () => void;
  onAdd: (r: ComplianceReport) => void;
  /** Editing: "Delete this qualification" in the footer (left out when it can't be deleted) */
  onDelete?: () => void;
}> = ({ isOpen, added, editNote, editing, fullScreen, onClose, onAdd, onDelete }) => {
  const [d, setD] = useState<Draft>(EMPTY);
  const [tried, setTried] = useState(false);
  const [picking, setPicking] = useState<
    "qualification" | "state" | DateKey | null
  >(null);
  // Adding starts on the choice (upload for AI, or manual); editing goes straight to the form
  const [step, setStep] = useState<Step>("form");
  const [sourceOpen, setSourceOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState(0);
  /** Fields AI filled and nobody has changed since (they carry the AI-filled tag) */
  const [aiKeys, setAiKeys] = useState<string[]>([]);
  useEffect(() => {
    if (!isOpen) return;
    setD(editing ? fromReport(editing) : EMPTY);
    setTried(false);
    setPicking(null);
    setStep(editing ? "form" : "choose");
    setFile(null);
    setAiKeys([]);
  }, [isOpen]);

  const others = added.filter((x) => x !== editing?.title);
  // Editing: the qualification is fixed, and its state once saved (one still missing can be picked)
  const stateLocked = Boolean(editing && fromReport(editing).state);
  // AI reading the document: one stage at a time, then the form opens filled in for review
  useEffect(() => {
    if (step !== "reading") return;
    if (stage >= READ_STAGES.length) {
      const read = aiDraft(others);
      setD(read);
      setAiKeys(["code", "license", "originalDate", "cycleStart", "cycleEnd", ...(ruleFor(read.code)?.state ? ["state"] : [])]);
      setTried(false);
      setStep("form");
      return;
    }
    const t = window.setTimeout(() => setStage((s) => s + 1), 750);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, stage]);
  const startReading = (f: File) => {
    setFile(f);
    setStage(0);
    setStep("reading");
  };
  const toChoose = () => {
    setD(EMPTY);
    setAiKeys([]);
    setTried(false);
    setStep("choose");
  };

  const rule = ruleFor(d.code);
  const questions = questionsFor(d);
  const errors = tried ? check(d) : {};
  // A field changed by hand is no longer AI's
  const set = (patch: Partial<Draft>) => {
    setD((p) => ({ ...p, ...patch }));
    setAiKeys((k) => k.filter((x) => !(x in patch)));
  };
  const answer = (q: QuestionKey, v: string) =>
    setD((p) => ({ ...p, answers: { ...p.answers, [q]: v } }));
  const isAi = (k: string) => aiKeys.includes(k);
  // Studio Quick Fill fills this form while it's open and no picker is over it
  useQuickFill(isOpen && step === "form" && !picking ? () => setD((p) => demoDraft(p, others)) : undefined);
  const submit = () => {
    setTried(true);
    if (Object.keys(check(d)).length) return;
    onAdd({
      ...(editing ?? {
        earned: 0,
        required: 40,
        status: "not-completed" as const,
      }),
      id: editing?.id ?? `added-${Date.now()}`,
      title: titleOf(d),
      regulator: rule?.regulator ?? "",
      license: `${rule?.prefix ?? ""}${d.license.trim()}`,
      originalDate: d.originalDate,
      cycleStart: d.cycleStart,
      cycleEnd: d.cycleEnd,
      // Only what this qualification asks
      answers: Object.fromEntries(questions.map((q) => [q, d.answers[q]])),
    });
  };
  // Where leaving goes: closed (✕, swipe), or back to the choice (Back, when adding)
  const leaveTo = useRef(onClose);
  const [guardLeave, unsavedSheet] = useUnsavedGuard(
    isOpen && step === "form" && JSON.stringify(d) !== JSON.stringify(editing ? fromReport(editing) : EMPTY),
    () => leaveTo.current(),
    // Adding closes the form itself; with something missing it stays open to fix
    () => {
      submit();
      return false;
    },
  );
  const leave = () => {
    leaveTo.current = onClose;
    guardLeave();
  };
  const back = () => {
    if (editing) return leave();
    leaveTo.current = toChoose;
    guardLeave();
  };
  const dateKey =
    picking && picking in DATE_TITLE ? (picking as DateKey) : null;

  const choose = (
    <BottomSheet isOpen={isOpen && step === "choose"} onClose={onClose} maxHeight="max-h-[92%]" className="font-mc text-mc-ink">
      <McSheetHandle />
      <McSheetHeader title="Add Qualification" onClose={onClose} />
    <div className="px-4 pt-3" style={{ paddingBottom: "calc(var(--safe-bottom) + 24px)" }}>
      {editNote && (
        <div className="mb-5 px-3 py-2.5 rounded-xl bg-mc-primary-tint border border-mc-primary-soft flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-mc-primary" aria-hidden="true" />
          <p className="text-[12px] leading-[18px] text-mc-ink-2">
            You're adding a new qualification here. To edit one you've already added, open it from{" "}
            <span className="font-semibold">Profile › Qualification Details</span> and make the changes there.
          </p>
        </div>
      )}
      <McAddOptions
        options={ADD_OPTIONS}
        onPick={(title) => (title === ADD_OPTIONS[0].title ? setSourceOpen(true) : setStep("form"))}
      />
    </div>
    </BottomSheet>
  );

  const reading = (
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pt-4 pb-6">
      <ScanArt active />
      <div role="status" aria-live="polite">
        <h2 className="mt-5 text-center text-xl leading-7 font-semibold text-mc-ink">Analyzing your document</h2>
        <p className="mt-1.5 mx-auto max-w-[320px] text-center text-sm leading-5 text-mc-text">
          AI is reading your document and extracting your qualification details.
        </p>
      </div>
      <div role="progressbar" aria-label="Analyzing document" className="mt-5 mx-auto w-48 h-1 rounded-full bg-mc-primary-soft overflow-hidden">
        <span className="mc-indeterminate block h-full w-2/5 rounded-full bg-mc-primary" />
      </div>
      <ol className="mt-6 px-4 py-3 rounded-xl border border-mc-line bg-[#F6F7F9] space-y-2.5">
        {READ_STAGES.map((s, i) => (
          <li
            key={s}
            aria-current={i === stage ? "step" : undefined}
            className={`flex items-center gap-2.5 text-[12px] leading-5 ${i === stage ? "font-semibold text-mc-ink" : i < stage ? "text-mc-text" : "text-mc-muted"}`}
          >
            {i < stage ? (
              <CircleCheck className="w-4 h-4 text-[#067647] shrink-0" aria-label="Done" />
            ) : i === stage ? (
              <Loader2 className="w-4 h-4 text-mc-primary animate-spin motion-reduce:animate-none shrink-0" aria-label="In progress" />
            ) : (
              <CircleDashed className="w-4 h-4 text-[#98A2B3] shrink-0" aria-label="Pending" />
            )}
            {s}
          </li>
        ))}
      </ol>
      {file && (
        <div className="mt-5 px-3 py-2.5 rounded-xl border border-mc-line bg-white flex items-center gap-3">
          <span className="w-9 h-9 shrink-0 rounded-lg bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
            <FileText className="w-[18px] h-[18px]" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm leading-5 font-medium text-mc-ink-2 truncate">{file.name}</p>
            <p className="text-xs leading-4 text-mc-muted">{formatSize(file.size)}</p>
          </div>
        </div>
      )}
    </div>
  );
  const readingFooter = (
    <div className="shrink-0 px-4 pt-3 pb-6 border-t border-mc-line bg-white">
      <button
        type="button"
        onClick={toChoose}
        className="w-full h-12 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
      >
        Cancel
      </button>
    </div>
  );

  const body = (
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-4">
          {/* Read by AI: say where the details came from, once, and that they're to be checked */}
          {file && aiKeys.length > 0 && (
            <div className="mb-4 px-3 py-2.5 rounded-xl bg-mc-primary-tint border border-mc-primary-soft flex items-start gap-2">
              <Sparkles className="w-4 h-4 mt-0.5 shrink-0 text-mc-primary" aria-hidden="true" />
              <p className="text-[12px] leading-[18px] text-mc-ink-2">
                AI filled the details marked <span className="font-semibold">AI-filled</span> from{" "}
                <span className="font-semibold break-all">{file.name}</span>. Check them against your document before adding.
              </p>
            </div>
          )}

          <div className="space-y-4">
            {/* Once added, the qualification (and its state) is fixed: a different one is deleted and added again */}
            {editing ? (
              <RegulatorField label="Qualification" value={rule?.label ?? ""} locked />
            ) : (
            <McPickField
              label="Qualification"
              required
              value={rule?.label ?? ""}
              placeholder="Select Qualification"
              error={errors.code}
              errorKey="code"
              ai={isAi("code")}
              onOpen={() => setPicking("qualification")}
            />
            )}
            <RegulatorField value={rule?.regulator ?? ""} />
            {rule?.state && stateLocked && <RegulatorField label="State" value={d.state} locked />}
            {rule?.state && !stateLocked && (
              <McPickField
                label="State"
                required
                value={d.state}
                placeholder="Select State"
                error={errors.state}
                errorKey="state"
                ai={isAi("state")}
                onOpen={() => setPicking("state")}
              />
            )}
            <div>
              <LicenseField
                label={licenseNumberLabel(d.code)}
                prefix={rule?.prefix}
                value={d.license}
                error={errors.license}
                onChange={(license) => set({ license })}
                ai={isAi("license")}
              />
            </div>
            <McPickField
              label="Original License Date"
              required
              icon="calendar"
              value={formatDate(d.originalDate)}
              placeholder="mm/dd/yyyy"
              error={errors.originalDate}
              ai={isAi("originalDate")}
              onOpen={() => setPicking("originalDate")}
            />
            <div className="grid grid-cols-2 gap-3">
              <McPickField
                label="Cycle Start Date"
                required
                icon="calendar"
                value={formatDate(d.cycleStart)}
                placeholder="mm/dd/yyyy"
                error={errors.cycleStart}
                ai={isAi("cycleStart")}
                onOpen={() => setPicking("cycleStart")}
              />
              <McPickField
                label="Cycle End Date"
                required
                icon="calendar"
                value={formatDate(d.cycleEnd)}
                placeholder="mm/dd/yyyy"
                error={errors.cycleEnd}
                ai={isAi("cycleEnd")}
                onOpen={() => setPicking("cycleEnd")}
              />
            </div>
            <ComplianceNote />
            {/* Same questions and answers as onboarding's License Details */}
            {questions.map((q) => (
              <QuestionCard
                key={q}
                q={q}
                value={d.answers[q] ?? ""}
                error={errors[q]}
                onOpenSelect={() => undefined}
                onChange={(v) => answer(q, v)}
              />
            ))}
          </div>
        </div>

  );
  // Editing: Save Changes only once something has actually changed
  const changed = !editing || JSON.stringify(d) !== JSON.stringify(fromReport(editing));
  const footer = editing ? (
        <div className="shrink-0 px-4 pt-3 pb-6 border-t border-mc-line bg-white flex gap-2.5">
          <button
            type="button"
            onClick={back}
            aria-label="Back"
            className="w-12 h-12 shrink-0 rounded-xl border border-mc-line-strong flex items-center justify-center text-mc-ink-2 cursor-pointer active:bg-mc-page"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="h-12 px-3 shrink-0 rounded-xl border border-[#FECDCA] flex items-center justify-center gap-1.5 text-sm font-semibold text-[#D92D20] whitespace-nowrap cursor-pointer active:bg-[#FEF3F2]"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              Delete this qualification
            </button>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={!changed}
            className="flex-1 min-w-0 h-12 px-2 rounded-xl bg-mc-primary text-white text-sm font-semibold whitespace-nowrap cursor-pointer active:bg-mc-primary-pressed disabled:cursor-not-allowed disabled:bg-mc-primary-soft disabled:text-[#9C91F0]"
          >
            Save Changes
          </button>
        </div>
  ) : (
        <div className="shrink-0 px-4 pt-3 pb-6 border-t border-mc-line bg-white flex gap-3">
          <button
            type="button"
            onClick={back}
            className="h-12 px-5 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
          >
            Back
          </button>
          <button
            type="button"
            onClick={submit}
            className="flex-1 h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
          >
            Add This Qualification
          </button>
        </div>
  );
  const title = editing ? "Edit Qualification" : "Add Qualification";
  const content = step === "reading" ? reading : body;
  // The choice is its own sheet; the form (or the reading) opens once a way is picked
  const mainOpen = isOpen && step !== "choose";
  const foot = step === "form" ? footer : step === "reading" ? readingFooter : null;

  return (
    <>
      {fullScreen ? (
        // Qualification Details: a screen of its own, over the list
        mainOpen && (
          <div className="absolute inset-0 z-30 flex flex-col bg-white font-mc text-mc-ink mc-page-in">
            <McPageHeader title={title} onBack={step === "form" ? back : toChoose} />
            <p className="shrink-0 px-4 pt-1 pb-3 text-[12px] leading-[18px] text-mc-muted border-b border-mc-line">
              {editing
                ? "Update your license and CPE cycle details."
                : "Enter one or multiple qualifications to enable CPE cycle tracking."}
            </p>
            <div className={`flex-1 min-h-0 flex flex-col ${step === "form" ? "pt-4" : ""}`}>{content}</div>
            {foot}
          </div>
        )
      ) : (
        <BottomSheet
          isOpen={mainOpen}
          onClose={leave}
          maxHeight="max-h-[92%]"
          className="font-mc text-mc-ink"
        >
          <McSheetHandle />
        <div className="pl-4 pr-1.5 pt-2 pb-3 flex items-start gap-3 shrink-0">
          <span
            className="w-10 h-10 shrink-0 rounded-xl bg-mc-primary-tint text-mc-primary flex items-center justify-center"
            aria-hidden="true"
          >
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0 pt-0.5">
            <h2 className="text-lg leading-6 font-semibold text-mc-ink">
              {title}
            </h2>
            <p className="mt-0.5 text-[12px] leading-[18px] text-mc-muted">
              {editing
                ? "Update your license and CPE cycle details."
                : "Enter one or multiple qualifications to enable CPE cycle tracking."}
            </p>
          </div>
          <button
            type="button"
            onClick={leave}
            className="-mt-1 w-12 h-12 shrink-0 flex items-center justify-center text-mc-text cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

          {content}
          {foot}
        </BottomSheet>
      )}
      {choose}
      {unsavedSheet}
      <FileSourceSheet open={sourceOpen} title="Upload License or Certificate" onClose={() => setSourceOpen(false)} onPick={startReading} />

      <McSingleSheet
        isOpen={picking === "qualification"}
        title="Qualification"
        options={QUALIFICATION_RULES.map((r) => r.label)}
        disabled={{
          // State-based ones stay open: another state can still be added
          options: QUALIFICATION_RULES.filter(
            (r) => !r.state && others.includes(r.code),
          ).map((r) => r.label),
          note: "Added",
        }}
        value={rule?.label ?? null}
        onClose={() => setPicking(null)}
        onSelect={(label) => {
          const next = QUALIFICATION_RULES.find((r) => r.label === label)!;
          // A different qualification starts its own state, prefix and questions
          if (next.code !== d.code)
            set({ code: next.code, state: "", answers: { reciprocal: "No" } });
          setPicking(null);
        }}
      />
      <McSingleSheet
        isOpen={picking === "state"}
        title="State"
        options={US_STATES}
        disabled={{
          options: US_STATES.filter((s) => others.includes(`${s} - ${d.code}`)),
          note: "Added",
        }}
        value={d.state || null}
        onClose={() => setPicking(null)}
        onSelect={(state) => {
          set({ state });
          setPicking(null);
        }}
      />
      <McDateSheet
        isOpen={dateKey !== null}
        title={dateKey ? DATE_TITLE[dateKey] : ""}
        future={dateKey !== "originalDate"}
        value={dateKey ? d[dateKey] : ""}
        // The cycle ends after it starts: the other date bounds the one being picked
        min={dateKey === "cycleEnd" && d.cycleStart ? shiftIso(d.cycleStart, 1) : undefined}
        max={dateKey === "cycleStart" && d.cycleEnd ? shiftIso(d.cycleEnd, -1) : undefined}
        applyLabel={dateKey === "cycleStart" ? "Set Start Date" : dateKey === "cycleEnd" ? "Set End Date" : undefined}
        reference={dateKey === "cycleEnd" ? { label: "Cycle Start Date", value: d.cycleStart, side: "before" } : dateKey === "cycleStart" ? { label: "Cycle End Date", value: d.cycleEnd, side: "after" } : undefined}
        onClose={() => setPicking(null)}
        onApply={(iso) => {
          if (dateKey) set({ [dateKey]: iso });
          setPicking(null);
          // Start set and no end yet: straight on to Cycle End Date
          if (dateKey === "cycleStart" && !d.cycleEnd) window.setTimeout(() => setPicking("cycleEnd"), 320);
        }}
      />
    </>
  );
};
