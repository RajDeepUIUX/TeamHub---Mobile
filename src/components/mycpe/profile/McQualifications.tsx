import React, { useRef, useState } from 'react';
import { BadgeCheck, CalendarDays, CircleAlert, GraduationCap, Hash, Info, PencilLine, Plus } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McPageHeader } from '../common/McPage';
import { McSheetHandle, McSheetHeader } from '../certificates/McFormControls';
import { formatDate } from '../certificates/certModel';
import { McToast, McToastData } from './CertificateSheets';
import { AddQualificationSheet } from './AddQualificationSheet';
import { ComplianceReport, INACTIVE_REASON, isActive, percent } from './complianceData';

const ActivePill: React.FC<{ active: boolean }> = ({ active }) =>
  active ? (
    <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] text-xs font-semibold text-[#067647]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#17B26A]" aria-hidden="true" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#FEF3F2] border border-[#FECDCA] text-xs font-semibold text-[#B42318]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#F04438]" aria-hidden="true" />
      Inactive
    </span>
  );

/** Qualification Details: every qualification on the profile, added and edited with the shared Add Qualification form */
export const McQualifications: React.FC<{
  reports: ComplianceReport[];
  onBack: () => void;
  onAdd: (r: ComplianceReport) => void;
  onSave: (r: ComplianceReport) => void;
}> = ({ reports, onBack, onAdd, onSave }) => {
  const [form, setForm] = useState<{ editing: ComplianceReport | null } | null>(null);
  const [why, setWhy] = useState<ComplianceReport | null>(null);
  const [toast, setToast] = useState<McToastData | null>(null);
  const seq = useRef(0);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
      <McPageHeader
        title="Qualification"
        onBack={onBack}
        action={
          <button type="button" onClick={() => setForm({ editing: null })} className="h-10 px-2 flex items-center gap-1 text-sm font-semibold text-mc-primary cursor-pointer active:opacity-70">
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            Add
          </button>
        }
      />
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 pb-8">
        <p className="pt-3 pb-3 text-[13px] leading-5 text-mc-muted">Enter your License details to ensure accurate compliance tracking.</p>
        {reports.length ? (
          <ul className="space-y-3">
            {reports.map((r) => {
              const active = isActive(r);
              const p = percent(r);
              return (
                <li key={r.id} className="rounded-2xl bg-white border border-[#EEEBFB] shadow-[0_1px_3px_rgba(16,24,40,0.06)] overflow-hidden">
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="w-10 h-10 shrink-0 rounded-xl bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
                        <GraduationCap className="w-5 h-5" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-base leading-6 font-semibold text-mc-ink">{r.title}</h2>
                        {r.regulator && <p className="text-[13px] leading-[18px] text-mc-muted truncate">{r.regulator}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => setForm({ editing: r })}
                        className="-mr-1 -mt-1 w-10 h-10 shrink-0 rounded-xl bg-mc-page text-mc-text flex items-center justify-center cursor-pointer active:bg-mc-line"
                        aria-label={`Edit ${r.title}`}
                      >
                        <PencilLine className="w-[18px] h-[18px]" />
                      </button>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-2">
                      <div className="px-3 py-2 rounded-xl bg-mc-primary-tint/70">
                        <dt className="flex items-center gap-1 text-[11px] leading-4 font-medium text-mc-muted">
                          <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                          Expiration Date
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-mc-ink-2">{active ? formatDate(r.cycleEnd) : '-'}</dd>
                      </div>
                      <div className="px-3 py-2 rounded-xl bg-mc-primary-tint/70">
                        <dt className="flex items-center gap-1 text-[11px] leading-4 font-medium text-mc-muted">
                          <Hash className="w-3.5 h-3.5" aria-hidden="true" />
                          License Number
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-mc-ink-2 truncate">{r.license || '-'}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="px-4 py-2.5 border-t border-mc-line flex items-center gap-2">
                    <ActivePill active={active} />
                    {!active && (
                      <button type="button" onClick={() => setWhy(r)} className="-ml-1 w-9 h-9 flex items-center justify-center text-mc-muted cursor-pointer active:text-mc-ink-2" aria-label="Why is this inactive?">
                        <Info className="w-[18px] h-[18px]" />
                      </button>
                    )}
                    <span className="ml-auto flex items-center gap-2">
                      <span className="w-16 h-1.5 rounded-full bg-[#EAECF0] overflow-hidden" aria-hidden="true">
                        <span className={`block h-full rounded-full ${p === 100 ? 'bg-[#17B26A]' : 'bg-mc-primary'}`} style={{ width: `${p}%` }} />
                      </span>
                      <span className={`text-sm font-semibold tabular-nums ${p === 100 ? 'text-[#067647]' : 'text-mc-primary'}`}>{p}%</span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="pt-16 flex flex-col items-center text-center px-6">
            <span className="w-16 h-16 rounded-2xl bg-mc-primary-tint text-mc-primary flex items-center justify-center" aria-hidden="true">
              <GraduationCap className="w-8 h-8" />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-mc-ink">No qualifications yet</h2>
            <p className="mt-1 text-sm leading-5 text-mc-muted">Add your license details to start tracking your compliance.</p>
            <button type="button" onClick={() => setForm({ editing: null })} className="mt-5 h-12 px-6 rounded-xl bg-mc-primary text-white text-base font-semibold flex items-center gap-2 cursor-pointer active:bg-mc-primary-pressed">
              <Plus className="w-5 h-5" aria-hidden="true" />
              Add Qualification
            </button>
          </div>
        )}
      </div>

      <AddQualificationSheet
        isOpen={form !== null}
        editing={form?.editing}
        added={reports.map((r) => r.title)}
        onClose={() => setForm(null)}
        onAdd={(r) => {
          const editing = form?.editing;
          if (editing) onSave(r);
          else onAdd(r);
          setForm(null);
          setToast({ id: ++seq.current, text: editing ? 'Qualification updated.' : `${r.title} added.`, tone: 'success' });
        }}
      />

      {/* Why it's inactive: the web's tooltip, as a sheet */}
      <BottomSheet isOpen={why !== null} onClose={() => setWhy(null)} className="font-mc text-mc-ink">
        <McSheetHandle />
        <McSheetHeader title="Why is it inactive?" onClose={() => setWhy(null)} />
        <div className="px-4 pb-6">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 shrink-0 rounded-full bg-[#FEF3F2] text-[#D92D20] flex items-center justify-center" aria-hidden="true">
              <CircleAlert className="w-5 h-5" />
            </span>
            <p className="pt-0.5 text-sm leading-[22px] text-mc-ink-2">{INACTIVE_REASON}</p>
          </div>
          {why && (
            <dl className="mt-4 rounded-xl bg-mc-primary-tint divide-y divide-mc-primary-soft">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm">
                <dt className="text-mc-muted">{why.title} cycle</dt>
                <dd className="font-semibold text-mc-ink-2 text-right">
                  {why.cycleStart && why.cycleEnd ? `${formatDate(why.cycleStart)} – ${formatDate(why.cycleEnd)}` : 'Not added'}
                </dd>
              </div>
            </dl>
          )}
          <div className="mt-5 flex gap-3">
            <button type="button" onClick={() => setWhy(null)} className="flex-1 h-12 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page">
              Got it
            </button>
            <button
              type="button"
              onClick={() => {
                const r = why;
                setWhy(null);
                if (r) setForm({ editing: r });
              }}
              className="flex-1 h-12 rounded-xl bg-mc-primary text-white text-base font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:bg-mc-primary-pressed"
            >
              <BadgeCheck className="w-[18px] h-[18px]" aria-hidden="true" />
              Update Cycle
            </button>
          </div>
        </div>
      </BottomSheet>
      <McToast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
};
