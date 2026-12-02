import React, { useRef, useState } from "react";
import {
  CalendarX2,
  GraduationCap,
  Info,
  PencilLine,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { todayIso } from "../../common/DateWheelSheet";
import { BottomSheet } from "../../common/BottomSheet";
import { McPageHeader } from "../common/McPage";
import { McEmptyState } from "../common/McEmptyState";
import { McSheetHandle } from "../certificates/McFormControls";
import { McToast, McToastData } from "./CertificateSheets";
import { AddQualificationSheet } from "./AddQualificationSheet";
import {
  ComplianceReport,
  INACTIVE_REASON,
  isActive,
  needsLicense,
  PENDING_DOT,
  qualificationName,
} from "./complianceData";

/** mm/dd/yyyy, as on the web; a dash when there's no date */
const usDate = (iso?: string) => {
  if (!iso) return "–";
  const [y, m, d] = iso.split("-");
  return `${m}/${d}/${y}`;
};

const ActivePill: React.FC<{ active: boolean }> = ({ active }) =>
  active ? (
    <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] text-xs font-semibold text-[#067647]">
      <span
        className="w-1.5 h-1.5 rounded-full bg-[#17B26A]"
        aria-hidden="true"
      />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 h-6 pl-2 pr-2.5 rounded-full bg-[#F2F4F7] border border-[#E4E7EC] text-xs font-semibold text-[#475467]">
      <span
        className="w-2 h-2 rounded-full border-[1.5px] border-[#98A2B3]"
        aria-hidden="true"
      />
      Inactive
    </span>
  );

const Field: React.FC<{ label: string; value?: string; wide?: boolean }> = ({
  label,
  value,
  wide,
}) => (
  <div className={wide ? "col-span-2" : ""}>
    <dt className="text-xs leading-4 text-mc-muted">{label}</dt>
    <dd
      className={`mt-1 text-sm leading-5 ${value && value !== "–" && value !== "Not available" ? "font-semibold text-mc-ink" : "font-medium text-[#98A2B3]"}`}
    >
      {value || "–"}
    </dd>
  </div>
);

/** Why it's inactive: the web's tooltip, as a sheet */
type Explain = { kind: "inactive"; report: ComplianceReport };

/** Whole months between two ISO dates */
const monthsBetween = (a: string, b: string) => {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.max(0, (by - ay) * 12 + (bm - am) - (bd < ad ? 1 : 0));
};
const ago = (n: number) =>
  n < 1 ? "less than a month" : `${n} month${n === 1 ? "" : "s"}`;

/** The CPE cycle as a bar, with where today falls */
const CycleTimeline: React.FC<{ start: string; end: string }> = ({
  start,
  end,
}) => {
  const today = todayIso();
  const after = today > end;
  const note = after
    ? `Ended ${ago(monthsBetween(end, today))} ago`
    : `Starts in ${ago(monthsBetween(today, start))}`;
  return (
    <div>
      <div className="relative h-8 flex items-center">
        {/* Today sits outside the cycle */}
        <div
          className={`flex-1 flex items-center ${after ? "" : "flex-row-reverse"}`}
        >
          <span className="w-3 h-3 shrink-0 rounded-full border-2 border-[#98A2B3] bg-white" />
          <span className="flex-1 h-1.5 rounded-full bg-[#D0D5DD]" />
          <span className="w-3 h-3 shrink-0 rounded-full border-2 border-[#98A2B3] bg-white" />
          <span className="w-10 h-0 border-t-2 border-dashed border-[#D0D5DD]" />
          <span className="relative w-3.5 h-3.5 shrink-0 rounded-full bg-[#F04438] ring-4 ring-[#FEE4E2]">
            <span className="absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 h-[18px] rounded-md bg-mc-ink text-white text-[10px] font-semibold flex items-center whitespace-nowrap">
              Today
            </span>
          </span>
        </div>
      </div>
      <div className={`mt-1 flex text-xs ${after ? "" : "flex-row-reverse"}`}>
        <div className={after ? "text-left" : "text-right"}>
          <p className="text-mc-muted">{after ? "Cycle start" : "Cycle end"}</p>
          <p className="font-semibold text-mc-ink-2">
            {usDate(after ? start : end)}
          </p>
        </div>
        <span className="flex-1" />
        <div className={after ? "text-right mr-[52px]" : "text-left ml-[52px]"}>
          <p className="text-mc-muted">{after ? "Cycle end" : "Cycle start"}</p>
          <p className="font-semibold text-mc-ink-2">
            {usDate(after ? end : start)}
          </p>
        </div>
      </div>
      <p className="mt-3 inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-[#FEF3F2] text-xs font-semibold text-[#B42318]">
        <CalendarX2 className="w-3.5 h-3.5" aria-hidden="true" />
        {note}
      </p>
    </div>
  );
};

/** The sheet behind the ⓘ next to Inactive */
const ExplainBody: React.FC<{
  explain: Explain;
  onClose: () => void;
  onUpdate: (r: ComplianceReport) => void;
}> = ({ explain, onClose, onUpdate }) => {
  const r = explain.report;
  const { name, code } = qualificationName(r.title);
  const hasCycle = Boolean(r.cycleStart && r.cycleEnd);
  return (
    <div className="px-4 pt-2 pb-6">
      <div className="flex items-start gap-3">
        <span
          className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center bg-[#F2F4F7] text-[#475467]"
          aria-hidden="true"
        >
          <CalendarX2 className="w-[22px] h-[22px]" />
        </span>
        <div className="flex-1 min-w-0 pt-0.5">
          <h2 className="text-lg leading-6 font-semibold text-mc-ink">
            This qualification is inactive
          </h2>
          <p className="mt-0.5 text-[13px] leading-[18px] text-mc-muted">
            {name}
            {code && <span className="whitespace-nowrap"> ({code})</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mt-1 -mr-2 w-10 h-10 shrink-0 flex items-center justify-center text-mc-text cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="mt-4 p-3.5 rounded-2xl bg-mc-primary-tint/70 border border-[#EEEBFB] flex items-start gap-2.5">
        <Info
          className="w-[18px] h-[18px] mt-px shrink-0 text-mc-primary"
          aria-hidden="true"
        />
        <p className="text-sm leading-[21px] text-mc-ink-2">
          {INACTIVE_REASON}
        </p>
      </div>

      <div className="mt-3 p-4 rounded-2xl bg-white border border-mc-line">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-mc-muted">
            Your CPE cycle
          </p>
          {hasCycle ? (
            <CycleTimeline start={r.cycleStart} end={r.cycleEnd} />
          ) : (
            <p className="text-sm leading-5 text-mc-text">
              <span className="font-semibold text-mc-ink-2">
                No cycle dates added yet.
              </span>{" "}
              Add your cycle start and end dates to start tracking.
            </p>
          )}
      </div>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 h-12 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
        >
          Got it
        </button>
        <button
          type="button"
          onClick={() => onUpdate(r)}
          className="flex-1 h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
        >
          {hasCycle ? "Update Cycle" : "Add Cycle Dates"}
        </button>
      </div>
    </div>
  );
};

/** Qualification Details: every qualification on the profile, added and edited with the shared Add Qualification form */
export const McQualifications: React.FC<{
  reports: ComplianceReport[];
  onBack: () => void;
  onAdd: (r: ComplianceReport) => void;
  onSave: (r: ComplianceReport) => void;
  onDelete: (id: string) => void;
  /** Undo a delete: back where it was */
  onRestore: (r: ComplianceReport, at: number) => void;
  /** Opened from Profile's "Add License Details": that qualification's form opens first */
  startEditing?: string;
}> = ({ reports, onBack, onAdd, onSave, onDelete, onRestore, startEditing }) => {
  const [form, setForm] = useState<{ editing: ComplianceReport | null } | null>(() => {
    const r = startEditing ? reports.find((x) => x.id === startEditing) : undefined;
    return r ? { editing: r } : null;
  });
  const [explain, setExplain] = useState<Explain | null>(null);
  const [deleting, setDeleting] = useState<ComplianceReport | null>(null);
  const [toast, setToast] = useState<McToastData | null>(null);
  const seq = useRef(0);

  const remove = (r: ComplianceReport) => {
    const at = reports.findIndex((x) => x.id === r.id);
    onDelete(r.id);
    setDeleting(null);
    setToast({
      id: ++seq.current,
      text: "Qualification deleted.",
      tone: "success",
      action: { label: "Undo", onClick: () => onRestore(r, at) },
    });
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader
        title="Qualification"
        onBack={onBack}
        action={
          <button
            type="button"
            onClick={() => setForm({ editing: null })}
            className="h-10 px-2 flex items-center gap-1 text-sm font-semibold text-mc-primary cursor-pointer active:opacity-70"
          >
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            Add
          </button>
        }
      />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-8">
        <p className="pt-3 pb-3 text-[13px] leading-5 text-mc-muted">
          Enter your License details to ensure accurate compliance tracking.
        </p>
        {reports.length ? (
          <ul className="space-y-3">
            {reports.map((r) => {
              const active = isActive(r);
              const pending = needsLicense(r);
              const { name, code } = qualificationName(r.title);
              return (
                <li
                  key={r.id}
                  className={`rounded-2xl bg-white border ${pending ? "border-[#FEDF89]" : "border-[#E4E7EC]"} shadow-[0_2px_6px_-2px_rgba(16,24,40,0.08)] overflow-hidden`}
                >
                  {/* Name and code: white, anchored by the icon, so the card stands clear of the grey page */}
                  <div className="px-4 py-3.5 border-b border-mc-line">
                    {/* Icon centred on the name */}
                    <div className="flex items-center gap-3">
                      <span
                        className="w-10 h-10 shrink-0 rounded-xl bg-mc-primary-tint border border-mc-primary-soft text-mc-primary flex items-center justify-center"
                        aria-hidden="true"
                      >
                        <GraduationCap className="w-5 h-5" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-[15px] leading-[22px] font-semibold text-mc-ink">
                          {name}
                          {code && (
                            <span className="font-semibold text-mc-primary whitespace-nowrap">
                              {" "}
                              ({code})
                            </span>
                          )}
                        </h2>
                      </div>
                    </div>
                  </div>

                  {/* Details, or what's missing */}
                  {pending ? (
                    <div className="px-4 py-3.5">
                      <p className="text-[13px] leading-[18px] text-mc-muted">
                        Add your license details to track your compliance progress
                      </p>
                      <button
                        type="button"
                        onClick={() => setForm({ editing: r })}
                        className="mt-3 w-full h-10 rounded-xl bg-mc-primary text-white text-sm font-semibold cursor-pointer active:bg-mc-primary-pressed"
                      >
                        Add License Details
                      </button>
                    </div>
                  ) : (
                  <dl className="px-4 py-3.5 grid grid-cols-2 gap-x-4 gap-y-3.5">
                    <Field
                      label="Expiration Date"
                      value={usDate(r.expiration)}
                    />
                    <Field label="Cycle End Date" value={usDate(r.cycleEnd)} />
                    <Field label="License Number" value={r.license || "–"} />
                    <Field label="Issue Date" value={usDate(r.originalDate)} />
                    <Field
                      label="Reciprocal Exemption"
                      value={r.reciprocal || "Not available"}
                      wide
                    />
                  </dl>
                  )}

                  {/* Status and actions */}
                  <div className="px-4 py-2.5 border-t border-mc-line flex items-center gap-2">
                    <span className="flex items-center">
                      {pending ? (
                        <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border border-[#FEDF89] bg-[#FFFAEB] text-xs font-semibold text-[#B54708]">
                        <span className={`w-1.5 h-1.5 rounded-full ${PENDING_DOT}`} aria-hidden="true" />
                        Details Pending
                      </span>
                      ) : (
                        <ActivePill active={active} />
                      )}
                      {/* Only an inactive one needs explaining */}
                      {!active && !pending && (
                        <button
                          type="button"
                          onClick={() =>
                            setExplain({ kind: "inactive", report: r })
                          }
                          className="w-8 h-8 -my-1 flex items-center justify-center text-[#667085] cursor-pointer active:text-mc-ink-2"
                          aria-label="Why is this inactive?"
                        >
                          <Info className="w-4 h-4" />
                        </button>
                      )}
                    </span>
                    <span className="flex-1" />
                    {!pending && (
                    <button
                      type="button"
                      onClick={() => setForm({ editing: r })}
                      className="h-9 px-3 rounded-lg border border-mc-line-strong bg-white flex items-center gap-1.5 text-sm font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
                      aria-label={`Edit ${name}`}
                    >
                      <PencilLine className="w-4 h-4" aria-hidden="true" />
                      Edit
                    </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleting(r)}
                      className="h-9 px-3 rounded-lg border border-[#FECDCA] bg-white flex items-center gap-1.5 text-sm font-semibold text-[#D92D20] cursor-pointer active:bg-[#FEF3F2]"
                      aria-label={`Delete ${name}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="pt-6">
            <McEmptyState
              icon={GraduationCap}
              title="No qualifications yet"
              text="Add your license details to start tracking your compliance."
              points={[
                "Track your CPE cycle and expiry dates",
                "Get reminders before renewals",
                "Keep every license in one place",
              ]}
              action={{
                label: "Add Qualification",
                icon: Plus,
                onClick: () => setForm({ editing: null }),
              }}
            />
          </div>
        )}
      </div>

      <AddQualificationSheet
        isOpen={form !== null}
        editing={form?.editing}
        fullScreen
        added={reports.map((r) => r.title)}
        onClose={() => setForm(null)}
        onAdd={(r) => {
          const editing = form?.editing;
          if (editing) onSave(r);
          else onAdd(r);
          setForm(null);
          setToast({
            id: ++seq.current,
            text: editing ? "Qualification updated." : `${r.title} added.`,
            tone: "success",
          });
        }}
      />

      {/* Why it's inactive: what the web shows on hover */}
      <BottomSheet
        isOpen={explain !== null}
        onClose={() => setExplain(null)}
        className="font-mc text-mc-ink"
      >
        <McSheetHandle />
        {explain && (
          <ExplainBody
            explain={explain}
            onClose={() => setExplain(null)}
            onUpdate={(r) => {
              setExplain(null);
              setForm({ editing: r });
            }}
          />
        )}
      </BottomSheet>

      {/* Delete: confirmed, then undoable */}
      <BottomSheet
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        className="font-mc text-mc-ink"
      >
        <McSheetHandle />
        {deleting && (
          <div className="px-4 pt-3 pb-6">
            <span
              className="w-12 h-12 rounded-full bg-[#FEF3F2] text-[#D92D20] flex items-center justify-center"
              aria-hidden="true"
            >
              <Trash2 className="w-6 h-6" />
            </span>
            <h2 className="mt-3 text-lg leading-7 font-semibold text-mc-ink">
              Delete this qualification?
            </h2>
            <p className="mt-1 text-sm leading-[22px] text-mc-text">
              <span className="font-semibold text-mc-ink-2">
                {qualificationName(deleting.title).name}
              </span>{" "}
              and its compliance tracking will be removed from your profile.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="flex-1 h-12 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => remove(deleting)}
                className="flex-1 h-12 rounded-xl bg-[#D92D20] text-white text-base font-semibold cursor-pointer active:bg-[#B42318]"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
      <McToast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
};
