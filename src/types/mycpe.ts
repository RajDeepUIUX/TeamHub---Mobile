/** MyCPE users: a Subscriber has bought a plan, a Non Subscriber hasn't. MyCPE only (HRMS has UserRole). */
export type MyCpeUserType = 'Subscriber' | 'Non Subscriber';

export const MYCPE_USER_TYPES: MyCpeUserType[] = ['Subscriber', 'Non Subscriber'];

/** Browsing without an account (Get Started straight to Home), just signed up, or an existing account signing in */
export type MyCpeAccountType = 'Guest User' | 'New Sign Up' | 'Existing User';

export const MYCPE_ACCOUNT_TYPES: MyCpeAccountType[] = ['Guest User', 'New Sign Up', 'Existing User'];
