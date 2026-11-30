import { createContext, useContext } from 'react';

/** How a course session opens, for comparing designs: 'UI-1' = its own page, 'UI-2' = bottom sheet */
export type McSessionStyle = 'UI-1' | 'UI-2';

export const MC_SESSION_STYLES: { id: McSessionStyle; label: string }[] = [
  { id: 'UI-1', label: 'UI-1' },
  { id: 'UI-2', label: 'UI-2' },
];

const McSessionStyleContext = createContext<McSessionStyle>('UI-2');

export const McSessionStyleProvider = McSessionStyleContext.Provider;

export const useMcSessionStyle = () => useContext(McSessionStyleContext);
