import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bookmark, FileX, Loader2, Minus, Pause, Play, Plus, RotateCw, Share2, Volume2, VolumeX, X } from 'lucide-react';
import { McToast, McToastData } from '../profile/CertificateSheets';
import { ShareSheet, Thumb, TypeLabel } from './InsightCards';
import { byId, formatInsightDate, getInsightsDemo, Insight } from './insightsData';
import { useInsightBookmarks } from './McInsights';

interface PageProps {
  id: string;
  saved: string[];
  setSaved: React.Dispatch<React.SetStateAction<string[]>>;
  onBack: () => void;
}

const IconButton: React.FC<{ label: string; onClick: () => void; dark?: boolean; pressed?: boolean; children: React.ReactNode }> = ({ label, onClick, dark, pressed, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-pressed={pressed}
    className={`w-11 h-11 rounded-full flex items-center justify-center cursor-pointer ${dark ? 'text-white active:bg-white/15' : 'text-mc-ink-2 active:bg-mc-page'}`}
  >
    {children}
  </button>
);

const useActions = (p: PageProps) => {
  const [toast, setToast] = useState<McToastData | null>(null);
  const [sharing, setSharing] = useState<Insight | null>(null);
  const toggle = useInsightBookmarks(p.saved, p.setSaved, setToast);
  const extras = (
    <>
      <ShareSheet item={sharing} onClose={() => setSharing(null)} onCopied={() => setToast({ id: Date.now(), text: 'Link copied.', tone: 'success' })} />
      <McToast toast={toast} onDone={() => setToast(null)} />
    </>
  );
  return { toggle, share: setSharing, extras };
};

const Unavailable: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="flex-1 flex flex-col bg-white" style={{ paddingTop: 'var(--safe-top)' }}>
    <div className="h-[54px] px-2 flex items-center">
      <IconButton label="Back" onClick={onBack}>
        <ArrowLeft className="w-5 h-5" />
      </IconButton>
    </div>
    <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
      <span className="w-12 h-12 rounded-full bg-mc-page text-mc-muted flex items-center justify-center" aria-hidden="true">
        <FileX className="w-6 h-6 stroke-[1.6]" />
      </span>
      <h1 className="mt-3 text-base font-semibold text-mc-ink">Content unavailable</h1>
      <p className="mt-1 text-sm text-mc-muted">This content is no longer available.</p>
      <button type="button" onClick={onBack} className="mt-4 h-11 px-5 rounded-xl bg-mc-primary text-white text-sm font-semibold cursor-pointer active:bg-mc-primary-pressed">
        Back to Insights
      </button>
    </div>
  </div>
);

/** Infographic: whole image, pinch or buttons to zoom, drag to pan, double tap to zoom in and out */
const InfographicPage: React.FC<PageProps & { item: Insight }> = (p) => {
  const { item } = p;
  const { toggle, share, extras } = useActions(p);
  const on = p.saved.includes(item.id);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ dist: number; zoom: number; x: number; y: number; pan: { x: number; y: number } } | null>(null);
  const lastTap = useRef(0);
  const clamp = (z: number) => Math.min(4, Math.max(1, z));
  const setZ = (z: number) => {
    const next = clamp(z);
    setZoom(next);
    if (next === 1) setPan({ x: 0, y: 0 });
  };
  const dist = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#0C0C14] text-white">
      <div className="shrink-0 px-2" style={{ paddingTop: 'var(--safe-top)' }}>
        <div className="h-[54px] flex items-center">
          <IconButton dark label="Close infographic" onClick={p.onBack}>
            <X className="w-5 h-5" />
          </IconButton>
          <p className="flex-1 min-w-0 px-1 text-sm font-semibold truncate">{item.title}</p>
          <IconButton dark label={on ? 'Remove bookmark' : 'Bookmark'} pressed={on} onClick={() => void toggle(item)}>
            <Bookmark className={`w-5 h-5 ${on ? 'fill-[#BDB4FE] text-[#BDB4FE]' : ''}`} />
          </IconButton>
          <IconButton dark label="Share" onClick={() => share(item)}>
            <Share2 className="w-5 h-5" />
          </IconButton>
        </div>
      </div>
      <div
        className="relative flex-1 min-h-0 overflow-hidden touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const now = Date.now();
          if (pointers.current.size === 1 && now - lastTap.current < 280) setZ(zoom > 1 ? 1 : 2.5);
          lastTap.current = now;
          gesture.current = { dist: pointers.current.size === 2 ? dist() : 0, zoom, x: e.clientX, y: e.clientY, pan };
        }}
        onPointerMove={(e) => {
          if (!pointers.current.has(e.pointerId) || !gesture.current) return;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const g = gesture.current;
          if (pointers.current.size === 2 && g.dist) setZ(g.zoom * (dist() / g.dist));
          else if (pointers.current.size === 1 && zoom > 1) setPan({ x: g.pan.x + e.clientX - g.x, y: g.pan.y + e.clientY - g.y });
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          gesture.current = pointers.current.size ? { ...gesture.current!, dist: 0, zoom, pan } : null;
        }}
        onWheel={(e) => setZ(zoom * (e.deltaY < 0 ? 1.15 : 0.87))}
      >
        <div className="absolute inset-0 transition-transform duration-75" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
          <Thumb src={item.image} type={item.type} fit="contain" className="absolute inset-0 !bg-transparent" />
        </div>
      </div>
      <div className="shrink-0 px-4 pt-2 flex items-center gap-2" style={{ paddingBottom: 'calc(var(--safe-bottom) + 14px)' }}>
        <p className="flex-1 text-xs text-white/60">{formatInsightDate(item.date)} · Pinch or double tap to zoom</p>
        <IconButton dark label="Zoom out" onClick={() => setZ(zoom / 1.5)}>
          <Minus className="w-5 h-5" />
        </IconButton>
        <span className="w-10 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
        <IconButton dark label="Zoom in" onClick={() => setZ(zoom * 1.5)}>
          <Plus className="w-5 h-5" />
        </IconButton>
      </div>
      {extras}
    </div>
  );
};

/** An infographic's own page, or a removed item (articles and videos open in their own readers) */
export const InsightPage: React.FC<PageProps> = (p) => {
  const item = byId(p.id);
  if (!item || item.removed) return <Unavailable onBack={p.onBack} />;
  return <InfographicPage {...p} item={item} />;
};
