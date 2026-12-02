import React, { useEffect, useState } from "react";
import { Info, ShieldCheck, X } from "lucide-react";
import { BottomSheet } from "../../common/BottomSheet";
import { McPageHeader } from "../common/McPage";
import {
  McDateSheet,
  McPickField,
  McSingleSheet,
  McTextField,
  McSheetHandle,
} from "../certificates/McFormControls";
import { formatDate, QUALIFICATIONS } from "../certificates/certModel";
import { ComplianceReport, regulatorFor } from "./complianceData";

interface Draft {
  qualification: string;
  regulator: string;
  license: string;
  originalDate: string;
  cycleStart: string;
  cycleEnd: string;
  expiration: string;
  reciprocal: string;
}
const EMPTY: Draft = {
  qualification: "",
  regulator: "",
  license: "",
  originalDate: "",
  cycleStart: "",
  cycleEnd: "",
  expiration: "",
  reciprocal: "",
};
type DateKey = "originalDate" | "expiration" | "cycleStart" | "cycleEnd";
const DATE_TITLE: Record<DateKey, string> = {
  originalDate: "Original License Date",
  expiration: "Expiration Date",
  cycleStart: "Cycle Start Date",
  cycleEnd: "Cycle End Date",
};

const check = (d: Draft) => {
  const e: Partial<Record<keyof Draft, string>> = {};
  if (!d.qualification) e.qualification = "Select a qualification.";
  if (!d.license.trim()) e.license = "Enter your license number.";
  if (!d.originalDate) e.originalDate = "Select the original license date.";
  if (!d.cycleStart) e.cycleStart = "Select a start date.";
  if (!d.cycleEnd) e.cycleEnd = "Select an end date.";
  else if (d.cycleStart && d.cycleEnd <= d.cycleStart)
    e.cycleEnd = "End date must be after the start date.";
  return e;
};

/**
 * The one Add Qualification form, used by Compliance Report and Qualification Details, so a change here shows in both.
 * Compliance Report only adds, in a sheet; Qualification Details adds and edits (`editing`) on a full screen (`fullScreen`).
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
}> = ({ isOpen, added, editNote, editing, fullScreen, onClose, onAdd }) => {
  const [d, setD] = useState<Draft>(EMPTY);
  const [tried, setTried] = useState(false);
  const [picking, setPicking] = useState<"qualification" | DateKey | null>(
    null,
  );
  useEffect(() => {
    if (!isOpen) return;
    setD(
      editing
        ? {
            qualification: editing.title,
            regulator: editing.regulator,
            license: editing.license,
            originalDate: editing.originalDate,
            cycleStart: editing.cycleStart,
            cycleEnd: editing.cycleEnd,
            expiration: editing.expiration ?? "",
            reciprocal: editing.reciprocal ?? "",
          }
        : EMPTY,
    );
    setTried(false);
    setPicking(null);
  }, [isOpen]);

  const errors = tried ? check(d) : {};
  const set = (patch: Partial<Draft>) => setD((p) => ({ ...p, ...patch }));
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
      title: d.qualification,
      regulator: d.regulator.trim(),
      license: d.license.trim(),
      originalDate: d.originalDate,
      cycleStart: d.cycleStart,
      cycleEnd: d.cycleEnd,
      expiration: d.expiration,
      reciprocal: d.reciprocal.trim(),
    });
  };
  const dateKey = picking && picking !== "qualification" ? picking : null;

  const body = (
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-4">
          {editNote && !editing && (
            <div className="mb-4 px-3 py-2.5 rounded-xl bg-mc-primary-tint border border-mc-primary-soft flex items-start gap-2">
              <Info
                className="w-4 h-4 mt-0.5 shrink-0 text-mc-primary"
                aria-hidden="true"
              />
              <p className="text-[13px] leading-[18px] text-mc-ink-2">
                You're adding a new qualification here. To edit one you've
                already added, open it from{" "}
                <span className="font-semibold">
                  Profile › Qualification Details
                </span>{" "}
                and make the changes there.
              </p>
            </div>
          )}

          <div className="space-y-4">
            <McPickField
              label="Qualification"
              required
              value={d.qualification}
              placeholder="Select Qualification"
              error={errors.qualification}
              onOpen={() => setPicking("qualification")}
            />
            <McTextField
              label="Regulator"
              value={d.regulator}
              placeholder="Regulator"
              onChange={(regulator) => set({ regulator })}
            />
            <McTextField
              label="License Number"
              required
              value={d.license}
              placeholder="Enter license number"
              error={errors.license}
              onChange={(license) => set({ license })}
            />
            <McPickField
              label="Original License Date"
              required
              icon="calendar"
              value={formatDate(d.originalDate)}
              placeholder="mm/dd/yyyy"
              error={errors.originalDate}
              onOpen={() => setPicking("originalDate")}
            />
            <McPickField
              label="Expiration Date"
              icon="calendar"
              value={formatDate(d.expiration)}
              placeholder="mm/dd/yyyy"
              onOpen={() => setPicking("expiration")}
            />
            <div className="grid grid-cols-2 gap-3">
              <McPickField
                label="Cycle Start Date"
                required
                icon="calendar"
                value={formatDate(d.cycleStart)}
                placeholder="mm/dd/yyyy"
                error={errors.cycleStart}
                onOpen={() => setPicking("cycleStart")}
              />
              <McPickField
                label="Cycle End Date"
                required
                icon="calendar"
                value={formatDate(d.cycleEnd)}
                placeholder="mm/dd/yyyy"
                error={errors.cycleEnd}
                onOpen={() => setPicking("cycleEnd")}
              />
            </div>
            <McTextField
              label="Reciprocal Exemption"
              value={d.reciprocal}
              placeholder="e.g. Texas, Oklahoma"
              onChange={(reciprocal) => set({ reciprocal })}
            />
          </div>

          <p className="mt-5 text-[13px] leading-5 text-mc-muted">
            By sharing above information, our Compliance Tracking System will
            keep you informed about upcoming deadlines, renewals, and other
            compliance requirements, ensuring you stay compliant.
          </p>
        </div>

  );
  const footer = (
        <div className="shrink-0 px-4 pt-3 pb-6 border-t border-mc-line bg-white flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-12 px-5 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
          >
            Back
          </button>
          <button
            type="button"
            onClick={submit}
            className="flex-1 h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
          >
            {editing ? "Save Changes" : "Add This Qualification"}
          </button>
        </div>
  );
  const title = editing ? "Edit Qualification" : "Add Qualification";

  return (
    <>
      {fullScreen ? (
        // Qualification Details: a screen of its own, over the list
        isOpen && (
          <div className="absolute inset-0 z-30 flex flex-col bg-white font-mc text-mc-ink mc-page-in">
            <McPageHeader title={title} onBack={onClose} />
            <p className="shrink-0 px-4 pt-1 pb-3 text-[13px] leading-[18px] text-mc-muted border-b border-mc-line">
              {editing
                ? "Update your license and CPE cycle details."
                : "Enter one or multiple qualifications to enable CPE cycle tracking."}
            </p>
            <div className="flex-1 min-h-0 flex flex-col pt-4">{body}</div>
            {footer}
          </div>
        )
      ) : (
        <BottomSheet
          isOpen={isOpen}
          onClose={onClose}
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
              {editing ? "Edit Qualification" : "Add Qualification"}
            </h2>
            <p className="mt-0.5 text-[13px] leading-[18px] text-mc-muted">
              {editing
                ? "Update your license and CPE cycle details."
                : "Enter one or multiple qualifications to enable CPE cycle tracking."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mt-1 w-12 h-12 shrink-0 flex items-center justify-center text-mc-text cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

          {body}
          {footer}
        </BottomSheet>
      )}

      <McSingleSheet
        isOpen={picking === "qualification"}
        title="Qualification"
        options={QUALIFICATIONS}
        disabled={{
          options: added.filter((x) => x !== editing?.title),
          note: "Added",
        }}
        value={d.qualification || null}
        onClose={() => setPicking(null)}
        onSelect={(qualification) => {
          // The regulator follows the qualification unless it was typed in
          set({
            qualification,
            regulator:
              !d.regulator || d.regulator === regulatorFor(d.qualification)
                ? regulatorFor(qualification)
                : d.regulator,
          });
          setPicking(null);
        }}
      />
      <McDateSheet
        isOpen={dateKey !== null}
        title={dateKey ? DATE_TITLE[dateKey] : ""}
        future={dateKey !== "originalDate"}
        value={dateKey ? d[dateKey] : ""}
        onClose={() => setPicking(null)}
        onApply={(iso) => {
          if (dateKey) set({ [dateKey]: iso });
          setPicking(null);
        }}
      />
    </>
  );
};
