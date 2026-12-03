import React from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { MYCPE_LATEST_VERSION } from '../data/mycpeAuthData';

/** "App update available" at the top of Profile, for every account. Display only: a tap does nothing. */
export const McAppUpdate: React.FC = () => (
  <div className="w-full min-h-[56px] px-4 py-3 rounded-[20px] bg-white flex items-center gap-3">
    <RefreshCw className="w-5 h-5 shrink-0 stroke-[1.6] text-mc-muted" aria-hidden="true" />
    <span className="flex-1 min-w-0 text-base font-medium text-mc-text truncate">App update available</span>
    <span className="h-7 px-2.5 rounded-full flex items-center bg-[#FEF3F2] text-sm font-semibold text-[#D92D20] tabular-nums">v{MYCPE_LATEST_VERSION}</span>
    <ChevronRight className="w-6 h-6 -mr-1 stroke-[1.5] text-mc-muted shrink-0" aria-hidden="true" />
  </div>
);
