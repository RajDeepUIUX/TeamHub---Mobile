import { createContext, useContext } from 'react';
import { QUALIFICATIONS } from './certModel';

/** The learner's own licences, from their profile */
const LicensesContext = createContext<string[]>([]);

export const LicensesProvider = LicensesContext.Provider;

/**
 * License Selection lists only the licences on the learner's profile (no other qualifications).
 * Nothing on the profile yet: every qualification, so the form can still be filled.
 */
export const useLicenseOptions = () => {
  const mine = useContext(LicensesContext);
  return {
    options: mine.length ? mine : [...QUALIFICATIONS],
    groups: undefined as { title: string; options: string[] }[] | undefined,
  };
};
