import { createContext, useContext } from 'react';
import { QUALIFICATIONS } from './certModel';

/** The learner's own licences, from their profile */
const LicensesContext = createContext<string[]>([]);

export const LicensesProvider = LicensesContext.Provider;

/** Own licences first, then everything else */
export const useLicenseOptions = () => {
  const mine = useContext(LicensesContext);
  const others = QUALIFICATIONS.filter((q) => !mine.includes(q));
  return {
    options: [...mine, ...others],
    groups: mine.length
      ? [
          { title: 'Your licenses', options: mine },
          { title: 'Other qualifications', options: others },
        ]
      : undefined,
  };
};
