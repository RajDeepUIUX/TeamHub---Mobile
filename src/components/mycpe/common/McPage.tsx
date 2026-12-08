import React, { useRef } from 'react';
import { ChevronLeft, Plus } from 'lucide-react';

/** The page's main action in the header (Add, Create): a simple purple link, medium weight. Every page header uses this one */
export const McHeaderAction: React.FC<{ label: string; onClick: () => void; icon?: React.ComponentType<{ className?: string }>; haspopup?: boolean }> = ({ label, onClick, icon: Icon = Plus, haspopup }) => (
  <button
    type="button"
    onClick={onClick}
    aria-haspopup={haspopup ? 'dialog' : undefined}
    className="h-10 px-2 flex items-center gap-1 text-[14px] font-medium text-mc-primary cursor-pointer active:opacity-60"
  >
    <Icon className="w-[18px] h-[18px] stroke-[2]" aria-hidden="true" />
    {label}
  </button>
);

/** White header with a back arrow, a centred title and an optional action on the right */
export const McPageHeader: React.FC<{ title: string; onBack: () => void; action?: React.ReactNode }> = ({ title, onBack, action }) => (
  <header className="shrink-0 bg-white" style={{ paddingTop: 'var(--safe-top)' }}>
    <div className="relative h-[54px] flex items-center px-4">
      {/* Back: a round button, so it doesn't read as part of the title */}
      <button type="button" onClick={onBack} className="-ml-1 w-9 h-9 rounded-full bg-mc-page flex items-center justify-center text-mc-ink-2 cursor-pointer active:bg-mc-line" aria-label="Back">
        <ChevronLeft className="w-5 h-5 stroke-[2]" />
      </button>
      {/* The module's name: the heading of the page */}
      <h1 className={`absolute ${action ? "inset-x-24" : "inset-x-14"} text-center text-[16px] font-semibold text-mc-ink truncate pointer-events-none`}>{title}</h1>
      {action && <div className="ml-auto -mr-2 relative">{action}</div>}
    </div>
  </header>
);

/** Stand-in for a screen whose design hasn't been provided yet */
export const McPending: React.FC<{ title: string; note?: string }> = ({ title, note }) => (
  <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
    <img src="/brand/Icon.png" alt="" className="w-14 h-16 object-contain" draggable={false} />
    <h2 className="mt-5 text-2xl font-semibold text-mc-ink">{title}</h2>
    {note && <span className="mt-2 px-3 h-7 rounded-full bg-mc-primary-soft text-mc-indigo text-xs font-semibold flex items-center">{note}</span>}
    <p className="mt-2 text-sm text-mc-muted">This screen's design isn't added yet.</p>
  </div>
);

/** Horizontal row that scrolls by touch / trackpad and, on desktop, by dragging a card's image (dragging text selects it) */
export const McRow: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  return (
    <div
      ref={ref}
      className={`flex overflow-x-auto overscroll-x-contain no-scrollbar ${className}`}
      onPointerDown={(e) => {
        suppressClick.current = false;
        const onImage = e.target instanceof HTMLImageElement || e.target === e.currentTarget;
        if (e.pointerType === 'mouse' && onImage && ref.current) drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !ref.current) return;
        // Button released outside the row
        if (e.buttons === 0) {
          drag.current = null;
          return;
        }
        if (Math.abs(e.clientX - d.x) > 4) d.moved = true;
        if (d.moved) window.getSelection()?.removeAllRanges();
        if (d.moved) ref.current.scrollLeft = d.left - (e.clientX - d.x);
      }}
      onPointerUp={() => {
        suppressClick.current = Boolean(drag.current?.moved);
        drag.current = null;
      }}
      onClickCapture={(e) => {
        // A drag isn't a tap on the card under it
        if (!suppressClick.current) return;
        suppressClick.current = false;
        e.stopPropagation();
        e.preventDefault();
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {children}
    </div>
  );
};
