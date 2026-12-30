import React from "react";
import { Bell, Plus, UserRound } from "lucide-react";
import { COMPLIANCE_PERCENT, MYCPE_AVATAR } from "../data/mycpeHomeData";

const ComplianceRing: React.FC = () => {
  const r = 13.5;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative w-[30px] h-[30px] shrink-0 rounded-full bg-mc-primary-tint">
      <svg
        viewBox="0 0 30 30"
        className="absolute inset-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="15"
          cy="15"
          r={r}
          fill="none"
          stroke="#D0D5DD"
          strokeWidth="2.4"
        />
        <circle
          cx="15"
          cy="15"
          r={r}
          fill="none"
          stroke="#7162EA"
          strokeWidth="2.4"
          strokeDasharray={`${(c * COMPLIANCE_PERCENT) / 100} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold text-mc-ink-2 tabular-nums">
        {COMPLIANCE_PERCENT}%
      </span>
    </span>
  );
};

/** The app header on Home and Insights: logo, compliance, notifications and profile */
export const McAppHeader: React.FC<{
  complianceAdded: boolean;
  /** Line under it (Home's first-time question sits flush against it) */
  bordered?: boolean;
  /** Unread notifications */
  unread?: number;
  onOpen: (title: string) => void;
  onOpenProfile: () => void;
  /** No account yet: a plain person icon instead of a photo */
  guest?: boolean;
}> = ({
  guest = false,
  complianceAdded,
  bordered = true,
  unread = 0,
  onOpen,
  onOpenProfile,
}) => (
  <header
    className={`shrink-0 bg-white ${bordered ? "border-b border-mc-line" : ""}`}
    style={{ paddingTop: "var(--safe-top)" }}
  >
    <div className="relative h-[54px] px-4 flex items-center">
      <img
        src="/brand/Icon.png"
        alt="MYCPE ONE"
        className="h-8"
        draggable={false}
      />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex">
        {complianceAdded ? (
          <button
            type="button"
            data-tour="compliance"
            onClick={() => onOpen("Compliance")}
            className="h-[30px] pr-3.5 rounded-full bg-mc-primary-tint flex items-center gap-2 text-[14px] font-semibold text-mc-ink-2 active:bg-mc-primary-soft cursor-pointer"
          >
            <ComplianceRing />
            Compliance
          </button>
        ) : (
          <button
            type="button"
            data-tour="compliance"
            onClick={() => onOpen("Add Compliance")}
            className="h-[30px] px-4 rounded-full bg-mc-primary-tint flex items-center gap-2 text-sm font-semibold text-mc-ink-2 active:bg-mc-primary-soft cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[1.6]" />
            Add Compliance
          </button>
        )}
      </div>
      {/* A guest has no notifications */}
      {!guest && (
      <button
        type="button"
        data-tour="notifications"
        onClick={() => onOpen("Notifications")}
        className="relative ml-auto w-10 h-10 mr-1 flex items-center justify-center text-mc-muted cursor-pointer"
        aria-label={
          unread ? `Notifications, ${unread} unread` : "Notifications"
        }
      >
        <Bell className="w-[22px] h-[22px] stroke-[1.5]" />
        {unread > 0 && (
          <span
            className="absolute top-1 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F04438] text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white"
            aria-hidden="true"
          >
            {unread}
          </span>
        )}
      </button>
      )}
      <button
        type="button"
        data-tour="profile"
        onClick={onOpenProfile}
        className={`${guest ? "ml-auto " : ""}w-[46px] h-[46px] rounded-full border-2 border-mc-line overflow-hidden cursor-pointer`}
        aria-label="Profile"
      >
        {guest ? (
          <span className="w-full h-full bg-mc-primary-tint text-mc-primary flex items-center justify-center">
            <UserRound className="w-[22px] h-[22px] stroke-[1.6]" aria-hidden="true" />
          </span>
        ) : (
          <img
            src={MYCPE_AVATAR}
            alt=""
            className="w-full h-full object-cover"
            draggable={false}
          />
        )}
      </button>
    </div>
  </header>
);
