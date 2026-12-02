/** MyCPE users: a Subscriber has bought a plan, a Non Subscriber hasn't. MyCPE only (HRMS has UserRole). */
export type MyCpeUserType = 'Subscriber' | 'Non Subscriber';

export const MYCPE_USER_TYPES: MyCpeUserType[] = ['Subscriber', 'Non Subscriber'];

/** Just signed up (first-time Home, nothing earned or added yet) or an existing account signing in */
export type MyCpeAccountType = 'New Sign Up' | 'Existing User';

export const MYCPE_ACCOUNT_TYPES: MyCpeAccountType[] = ['New Sign Up', 'Existing User'];
