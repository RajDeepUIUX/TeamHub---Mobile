import React, { useEffect, useState } from 'react';
import { ChevronRight, CircleCheck, RefreshCw } from 'lucide-react';
import { MYCPE_LATEST_VERSION, markUpdated, updateAvailable } from '../data/mycpeAuthData';

type Phase = 'available' | 'downloading' | 'installing' | 'done' | 'gone';

/**
 * "App update available" at the top of Profile, shown only while a newer version is out.
 * A tap updates in place: the real app hands this to the platform (Android: Play in-app update,
 * iOS: the App Store page). The prototype plays the download and install, then the row leaves.
 */
export const McAppUpdate: React.FC = () => {
  const [phase, setPhase] = useState<Phase>(() => (updateAvailable() ? 'available' : 'gone'));
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (phase === 'downloading') {
      const t = setInterval(() => {
        setProgress((p) => {
          const n = Math.min(100, p + 4 + Math.round(Math.random() * 8));
          if (n === 100) {
            clearInterval(t);
            setTimeout(() => setPhase('installing'), 250);
          }
          return n;
        });
      }, 160);
      return () => clearInterval(t);
    }
    if (phase === 'installing') {
      const t = setTimeout(() => {
        markUpdated();
        setPhase('done');
      }, 1200);
      return () => clearTimeout(t);
    }
    if (phase === 'done') {
      const t = setTimeout(() => setPhase('gone'), 2200);
      return () => clearTimeout(t);
    }
  }, [phase]);

  if (phase === 'gone') return null;
  const busy = phase === 'downloading' || phase === 'installing';

  return (
    <button
      type="button"
      disabled={phase !== 'available'}
      onClick={() => {
        setProgress(0);
        setPhase('downloading');
      }}
      aria-live="polite"
      className="w-full min-h-[56px] px-4 py-3 rounded-[20px] bg-white text-left cursor-pointer active:bg-mc-page disabled:cursor-default disabled:active:bg-white animate-in fade-in duration-200"
    >
      <span className="flex items-center gap-3">
        {phase === 'done' ? (
          <CircleCheck className="w-5 h-5 shrink-0 text-[#17B26A]" aria-hidden="true" />
        ) : (
          <RefreshCw className={`w-5 h-5 shrink-0 stroke-[1.6] text-mc-muted ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
        )}
        <span className="flex-1 min-w-0 text-base font-medium text-mc-text truncate">
          {phase === 'available' && 'App update available'}
          {phase === 'downloading' && 'Downloading update…'}
          {phase === 'installing' && 'Installing update…'}
          {phase === 'done' && 'App updated'}
        </span>
        {phase === 'downloading' ? (
          <span className="text-sm font-semibold text-mc-primary tabular-nums">{progress}%</span>
        ) : (
          <span
            className={`h-7 px-2.5 rounded-full flex items-center text-sm font-semibold tabular-nums ${
              phase === 'done' ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#FEF3F2] text-[#D92D20]'
            }`}
          >
            v{MYCPE_LATEST_VERSION}
          </span>
        )}
        {phase === 'available' && <ChevronRight className="w-6 h-6 -mr-1 stroke-[1.5] text-mc-muted shrink-0" aria-hidden="true" />}
      </span>
      {busy && (
        <span className="mt-2.5 block h-1.5 rounded-full bg-mc-line overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Update progress">
          <span
            className={`block h-full rounded-full bg-mc-primary transition-[width] duration-200 ease-out ${phase === 'installing' ? 'animate-pulse' : ''}`}
            style={{ width: `${phase === 'installing' ? 100 : progress}%` }}
          />
        </span>
      )}
    </button>
  );
};
