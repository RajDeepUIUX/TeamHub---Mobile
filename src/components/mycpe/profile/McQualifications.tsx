import React, { useRef, useState } from "react";
import {
  CalendarX2,
  ChevronRight,
  CircleAlert,
  GraduationCap,
  Info,
  PencilLine,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { BottomSheet } from "../../common/BottomSheet";
import { McHeaderAction, McPageHeader } from "../common/McPage";
import { McEmptyState } from "../common/McEmptyState";
import { McSheetHandle } from "../certificates/McFormControls";
import { McToast, McToastData } from "./CertificateSheets";
import { AddQualificationSheet } from "./AddQualificationSheet";
import {
  ComplianceReport,
  INACTIVE_REASON,
  isActive,
  trackerSoon,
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
type Explain = { kind: "inactive" | "tracker"; report: ComplianceReport };

const TRACKER_SOON_TEXT = "We're working on enabling the compliance tracker for this qualification. It will be available soon.";

/** The sheet behind the ⓘ next to Inactive, or behind a card's "Compliance Tracker Coming Soon" note */
const ExplainBody: React.FC<{
  explain: Explain;
  onClose: () => void;
}> = ({ explain, onClose }) => {
  const r = explain.report;
  const tracker = explain.kind === "tracker";
  const { name, code } = qualificationName(r.title);
  return (
    <div className="px-4 pt-2 pb-6">
      <div className="flex items-start gap-3">
        {/* Tracker note: no tile, so its longer title stays on one line (the message below carries the icon) */}
        {!tracker && (
        <span
          className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center bg-[#F2F4F7] text-[#475467]"
          aria-hidden="true"
        >
          <CalendarX2 className="w-[22px] h-[22px]" />
        </span>
        )}
        <div className="flex-1 min-w-0 pt-0.5">
          <h2 className={`leading-6 font-semibold text-mc-ink ${tracker ? "text-base whitespace-nowrap" : "text-lg"}`}>
            {tracker ? "Compliance Tracker Coming Soon" : "This qualification is inactive"}
          </h2>
          <p className="mt-0.5 text-[12px] leading-[18px] text-mc-muted">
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

      <div className={`mt-4 p-3.5 rounded-2xl flex items-start gap-2.5 ${tracker ? "bg-[#FFFAEB] border border-[#FEDF89]" : "bg-mc-primary-tint/70 border border-[#EEEBFB]"}`}>
        <Info
          className={`w-[18px] h-[18px] mt-px shrink-0 ${tracker ? "text-[#DC6803]" : "text-mc-primary"}`}
          aria-hidden="true"
        />
        <p className="text-sm leading-[21px] text-mc-ink-2">
          {tracker ? TRACKER_SOON_TEXT : INACTIVE_REASON}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
      >
        Got it
      </button>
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
    setForm(null);
    setToast({
      id: ++seq.current,
      text: "Qualification deleted successfully.",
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
          <McHeaderAction label="Add" onClick={() => setForm({ editing: null })} />
        }
      />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-8">
        <p className="pt-3 pb-3 text-[12px] leading-5 text-mc-muted">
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
                        <h2 className="text-[14px] leading-[22px] font-semibold text-mc-ink">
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
                      <p className="text-[12px] leading-[18px] text-mc-muted">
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
                    <Field label="License Number" value={r.license || "–"} />
                    <Field label="Issue Date" value={usDate(r.originalDate)} />
                    <Field label="Cycle Start Date" value={usDate(r.cycleStart)} />
                    <Field label="Expiration Date" value={usDate(r.cycleEnd)} />
                    <Field label="Cycle End Date" value={usDate(r.cycleEnd)} />
                    <Field
                      label="Reciprocal Exemption"
                      value={r.answers?.reciprocal ?? "No"}
                    />
                  </dl>
                  )}

                  {/* Active, but its tracker isn't built yet: a one-line note, the full message in a sheet */}
                  {active && !pending && trackerSoon(r) && (
                    <button
                      type="button"
                      onClick={() => setExplain({ kind: "tracker", report: r })}
                      aria-haspopup="dialog"
                      className="ml-4 mb-3 h-6 pl-2 pr-1.5 rounded-full bg-[#FFFAEB] border border-[#FEDF89] inline-flex items-center gap-1 cursor-pointer active:bg-[#FEF0C7]"
                    >
                      <CircleAlert className="w-3 h-3 shrink-0 text-[#DC6803]" aria-hidden="true" />
                      <span className="text-[11px] font-medium text-[#93370D] whitespace-nowrap">Compliance Tracker Coming Soon</span>
                      <ChevronRight className="w-3 h-3 shrink-0 text-[#B54708]" aria-hidden="true" />
                    </button>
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
                    {/* A qualification is required (signup asks for one), so the last one stays */}
                    {reports.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setDeleting(r)}
                      className="h-9 px-3 rounded-lg border border-[#FECDCA] bg-white flex items-center gap-1.5 text-sm font-semibold text-[#D92D20] cursor-pointer active:bg-[#FEF3F2]"
                      aria-label={`Delete ${name}`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      Delete
                    </button>
                    )}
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
        onDelete={form?.editing && reports.length > 1 ? () => setDeleting(form.editing) : undefined}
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
              {/* With a tracker running, its data goes too */}
              {!needsLicense(deleting) && !trackerSoon(deleting)
                ? "and all of its Compliance Tracker data will be permanently deleted. Are you sure you want to delete it?"
                : "will be removed from your profile. Are you sure you want to delete it?"}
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
