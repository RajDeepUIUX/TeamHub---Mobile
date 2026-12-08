import React, { memo, useState } from 'react';
import { Bookmark, Building2, Clock, ImageIcon, Landmark, Link2, Mail, MessageCircle, Newspaper, Play, Share2, MoreHorizontal } from 'lucide-react';
import { BottomSheet } from '../../common/BottomSheet';
import { McSheetHandle, McSheetHeader } from '../certificates/McFormControls';
import { formatInsightDate, Insight, InsightType, TYPE_LABEL } from './insightsData';

const TYPE_ICON: Record<InsightType, React.ComponentType<{ className?: string }>> = {
  daily: Newspaper,
  regulatory: Landmark,
  industry: Building2,
  video: Play,
  infographic: ImageIcon,
};

/** Loads in place: a shimmer until the picture arrives, a neutral placeholder if there's none or it fails */
export const Thumb: React.FC<{ src?: string; type: InsightType; className?: string; fit?: 'cover' | 'contain' }> = ({ src, type, className = '', fit = 'cover' }) => {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>(src ? 'loading' : 'failed');
  const Icon = TYPE_ICON[type];
  return (
    <div className={`${className.split(' ').includes('absolute') ? '' : 'relative'} overflow-hidden bg-mc-page ${className}`}>
      {state !== 'failed' && (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setState('ready')}
          onError={() => setState('failed')}
          className={`absolute inset-0 w-full h-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} transition-opacity duration-300 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      {state === 'loading' && <div className="absolute inset-0 mc-skel" aria-hidden="true" />}
      {state === 'failed' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F2F4F7] text-[#98A2B3]" aria-hidden="true">
          <Icon className="w-6 h-6 stroke-[1.5]" />
        </div>
      )}
    </div>
  );
};

/** Small, quiet type label: icon and text, one colour for every type */
export const TypeLabel: React.FC<{ item: Insight; showType: boolean }> = ({ item, showType }) => {
  const Icon = TYPE_ICON[item.type];
  const detail = item.authority ?? item.industry ?? (showType ? undefined : item.topic);
  const parts = [showType ? TYPE_LABEL[item.type] : null, detail].filter(Boolean);
  if (!parts.length) return null;
  return (
    <p className="flex items-center gap-1 text-[10.5px] leading-4 font-semibold text-mc-indigo uppercase tracking-[0.02em] min-w-0">
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{parts.join(' · ')}</span>
    </p>
  );
};

export const Actions: React.FC<{ item: Insight; saved: boolean; onSave: () => void; onShare: () => void }> = ({ item, saved, onSave, onShare }) => (
  <div className="-mr-2 flex items-center shrink-0">
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSave();
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove bookmark: ${item.title}` : `Bookmark: ${item.title}`}
      className="w-10 h-10 flex items-center justify-center rounded-full cursor-pointer active:bg-mc-primary-tint"
    >
      <Bookmark
        className={`w-[19px] h-[19px] transition-transform duration-200 ${saved ? 'fill-mc-primary text-mc-primary scale-110' : 'text-mc-muted stroke-[1.7]'}`}
        aria-hidden="true"
      />
    </button>
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onShare();
      }}
      aria-label={`Share: ${item.title}`}
      className="w-10 h-10 flex items-center justify-center rounded-full text-mc-muted cursor-pointer active:bg-mc-page"
    >
      <Share2 className="w-[18px] h-[18px] stroke-[1.7]" aria-hidden="true" />
    </button>
  </div>
);

const Meta: React.FC<{ item: Insight }> = ({ item }) => (
  <p className="flex items-center gap-1.5 text-xs leading-4 text-mc-muted min-w-0">
    <span className="truncate">{formatInsightDate(item.date)}</span>
    {item.readMins && (
      <>
        <span aria-hidden="true">·</span>
        <span className="whitespace-nowrap">{item.readMins} min read</span>
      </>
    )}
    {item.duration && (
      <>
        <span aria-hidden="true">·</span>
        <span className="whitespace-nowrap flex items-center gap-1">
          <Clock className="w-3 h-3" aria-hidden="true" />
          {item.duration}
        </span>
      </>
    )}
  </p>
);

/** Thumbnail (default): big picture on top. List: small picture beside the text, more per screen. */
export type InsightView = 'thumb' | 'list';

interface CardProps {
  item: Insight;
  saved: boolean;
  /** In Bookmarks, where types are mixed */
  showType: boolean;
  /** Its chip / type label: only when the feed isn't already narrowed to one chip */
  label: boolean;
  view: InsightView;
  onOpen: (item: Insight) => void;
  onSave: (item: Insight) => void;
  onShare: (item: Insight) => void;
}

const playable = (item: Insight) => item.type === 'video';
const openLabel = (item: Insight) => (item.type === 'video' ? `Play: ${item.title}` : item.type === 'infographic' ? `View infographic: ${item.title}` : `Open: ${item.title}`);

const PlayBadge: React.FC<{ small?: boolean }> = ({ small }) => (
  <span
    className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/95 flex items-center justify-center shadow-md ${small ? 'w-7 h-7' : 'w-12 h-12'}`}
    aria-hidden="true"
  >
    <Play className={`ml-0.5 fill-mc-primary text-mc-primary ${small ? 'w-3.5 h-3.5' : 'w-5 h-5'}`} />
  </span>
);

/** Thumbnail view, as on the live app: the picture leads, then title, date, save and share */
const ThumbCard: React.FC<CardProps> = ({ item, saved, showType, label, onOpen, onSave, onShare }) => {
  const short = item.format === 'short';
  // Infographics are tall: a taller picture shows what's inside at a glance
  const tall = item.type === 'infographic';
  return (
    <article className="p-3 rounded-2xl bg-white border border-mc-line shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <button type="button" onClick={() => onOpen(item)} className="relative block w-full cursor-pointer" aria-label={openLabel(item)}>
        <Thumb src={item.image} type={item.type} className={`w-full rounded-xl ${short ? 'aspect-[4/5]' : tall ? 'aspect-[3/4]' : 'aspect-video'}`} />
        {playable(item) && (
          <>
            <PlayBadge />
            <span className="absolute right-2 bottom-2 h-6 px-2 rounded-md bg-black/65 text-white text-xs font-semibold flex items-center tabular-nums" aria-hidden="true">
              {item.duration}
            </span>
          </>
        )}
      </button>
      <div className="pt-3">
        {label && <TypeLabel item={item} showType={showType} />}
        <button type="button" onClick={() => onOpen(item)} className={`block text-left text-[14px] leading-[22px] font-semibold text-mc-ink cursor-pointer ${label ? 'mt-1' : ''}`}>
          {item.title}
        </button>
      </div>
      <div className="mt-0.5 flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <Meta item={item} />
        </div>
        <Actions item={item} saved={saved} onSave={() => onSave(item)} onShare={() => onShare(item)} />
      </div>
    </article>
  );
};

/**
 * List view: picture beside the text. The title shows at most 3 lines (then "…"), and the picture is exactly that tall,
 * so there's no empty space under the text and more fits on a screen
 */
const ListCard: React.FC<CardProps> = ({ item, saved, showType, label, onOpen, onSave, onShare }) => (
  <article className="rounded-2xl bg-white border border-mc-line overflow-hidden">
    <button type="button" onClick={() => onOpen(item)} className="w-full px-3 pt-3 pb-1 flex items-start gap-3 text-left cursor-pointer active:bg-mc-primary-tint/50" aria-label={openLabel(item)}>
      <span className="relative shrink-0">
        {/* 3 lines of the title (3 × 20px) */}
        <Thumb src={item.image} type={item.type} className="w-[60px] h-[60px] rounded-lg" />
        {playable(item) && <PlayBadge small />}
      </span>
      <span className="flex-1 min-w-0 flex flex-col gap-0.5">
        {label && <TypeLabel item={item} showType={showType} />}
        <span className={`text-[14px] leading-5 font-semibold text-mc-ink ${label ? 'line-clamp-2' : 'line-clamp-3'}`}>{item.title}</span>
      </span>
    </button>
    <div className="pl-3 pr-1.5 pb-0.5 flex items-center gap-2">
      <div className="flex-1 min-w-0">
        <Meta item={item} />
      </div>
      <Actions item={item} saved={saved} onSave={() => onSave(item)} onShare={() => onShare(item)} />
    </div>
  </article>
);

/** Re-renders only when its own bookmark (or the view) changes */
export const InsightCard = memo<CardProps>((p) => (p.view === 'list' ? <ListCard {...p} /> : <ThumbCard {...p} />));

/* -------------------------------- Skeletons -------------------------------- */

const Bar: React.FC<{ className: string }> = ({ className }) => <div className={`mc-skel rounded-md ${className}`} />;

const ActionDots = () => (
  <div className="flex gap-3">
    <Bar className="w-6 h-6 rounded-full" />
    <Bar className="w-6 h-6 rounded-full" />
  </div>
);

/** `list`: list card; `wide` / `short`: thumbnail card with a wide or upright picture */
export type SkeletonKind = 'list' | 'wide' | 'short';

export const SkeletonCard: React.FC<{ kind: SkeletonKind }> = ({ kind }) =>
  kind === 'list' ? (
    <div className="rounded-2xl bg-white border border-mc-line p-3" aria-hidden="true">
      <div className="flex gap-3">
        <Bar className="w-[92px] h-[92px] shrink-0 rounded-xl" />
        <div className="flex-1 pt-0.5 space-y-2">
          <Bar className="h-3 w-24" />
          <Bar className="h-4 w-full" />
          <Bar className="h-4 w-11/12" />
          <Bar className="h-4 w-3/5" />
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <Bar className="h-3 w-36" />
        <ActionDots />
      </div>
    </div>
  ) : (
    <div className="p-3 rounded-2xl bg-white border border-mc-line" aria-hidden="true">
      <div className={`mc-skel w-full rounded-xl ${kind === 'short' ? 'aspect-[4/5]' : 'aspect-video'}`} />
      <div className="pt-3 space-y-2">
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-2/3" />
        <div className="pt-1 flex items-center justify-between">
          <Bar className="h-3 w-32" />
          <ActionDots />
        </div>
      </div>
    </div>
  );

/** Shape follows the view and what's loading */
export const SkeletonList: React.FC<{ kind: SkeletonKind; count?: number }> = ({ kind, count = 3 }) => (
  <div className="space-y-3" role="status" aria-label="Loading content">
    {Array.from({ length: count }, (_, i) => (
      <SkeletonCard key={i} kind={kind} />
    ))}
  </div>
);

/* ------------------------------- Share sheet ------------------------------- */

/** The phone's share sheet stand-in: apps, email, copy link */
export const ShareSheet: React.FC<{ item: Insight | null; onClose: () => void; onCopied: () => void }> = ({ item, onClose, onCopied }) => {
  const link = item ? `https://my-cpe.com/insights/${item.id}` : '';
  const options = [
    { label: 'Messages', icon: MessageCircle, tone: 'bg-[#ECFDF3] text-[#067647]' },
    { label: 'Email', icon: Mail, tone: 'bg-[#EFF8FF] text-[#175CD3]' },
    { label: 'Copy link', icon: Link2, tone: 'bg-mc-primary-tint text-mc-primary' },
    { label: 'More', icon: MoreHorizontal, tone: 'bg-mc-page text-mc-text' },
  ];
  return (
    <BottomSheet isOpen={item !== null} onClose={onClose} className="font-mc text-mc-ink">
      <McSheetHandle />
      <McSheetHeader title="Share" onClose={onClose} />
      {item && (
        <div className="px-4 pb-7">
          <div className="p-2.5 rounded-xl bg-mc-primary-tint flex items-center gap-3">
            <Thumb src={item.image} type={item.type} className="w-12 h-12 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="text-sm leading-5 font-semibold text-mc-ink line-clamp-2">{item.title}</p>
              <p className="text-xs text-mc-muted truncate">{link.replace('https://', '')}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {options.map(({ label, icon: Icon, tone }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (label === 'Copy link') {
                    navigator.clipboard?.writeText(link).catch(() => undefined);
                    onCopied();
                  } else if (label === 'More' && navigator.share) {
                    navigator.share({ title: item.title, url: link }).catch(() => undefined);
                  } else if (label === 'Email') {
                    window.open(`mailto:?subject=${encodeURIComponent(item.title)}&body=${encodeURIComponent(link)}`, '_blank');
                  }
                  onClose();
                }}
                className="py-2 flex flex-col items-center gap-1.5 rounded-xl cursor-pointer active:bg-mc-page"
              >
                <span className={`w-12 h-12 rounded-full flex items-center justify-center ${tone}`}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-mc-ink-2">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </BottomSheet>
  );
};
