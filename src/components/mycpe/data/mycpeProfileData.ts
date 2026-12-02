/** Basic Details: the learner's profile beyond name and email, and the lists its pickers offer (as on the live app) */

export interface McBasicDetails {
  /** Data URL of a chosen photo; empty uses the default avatar */
  photo: string;
  /** ISO */
  dob: string;
  mobile: string;
  phone: string;
  organization: string;
  orgCategory: string;
  designation: string;
  industries: string[];
  /** Locked IDs, shown with their prefix */
  ptin: string;
  ctec: string;
  cfpBoard: string;
  address1: string;
  address2: string;
  country: string;
  state: string;
  city: string;
  postalCode: string;
  timeZone: string;
}

export const DEFAULT_DETAILS: McBasicDetails = {
  photo: '',
  dob: '1998-11-16',
  mobile: '',
  phone: '(982) 502-2466',
  organization: 'MYCPEONE',
  orgCategory: '',
  designation: '',
  industries: [],
  ptin: '13252444',
  ctec: '432423',
  cfpBoard: '132524',
  address1: '1450 Market Street',
  address2: 'Suite 300',
  country: 'United States',
  state: 'California',
  city: 'San Francisco',
  postalCode: '94103',
  timeZone: 'America/Los_Angeles',
};

export const ORG_CATEGORIES = [
  'Own Practice/ Firm',
  'Public Accounting Firm',
  'Private Corporation',
  'Government Agency',
  'Non-Profit Organization',
  'Educational Institution',
];

export const DESIGNATIONS = [
  'Owner',
  'Partner',
  'Principal',
  'Chief Executive Officer (CEO)',
  'President',
  'Finance Manager',
  'Auditor',
  'Manager',
  'Human Resources (HR) Manager',
  'Other(s)',
  'Chairman',
  'Vice President (VP)',
  'Managing Director',
  'Managing Partner',
  'Founder',
  'Co-Founder',
  'Chief Financial Officer (CFO)',
  'Officer',
  'Chief Operating Officer (COO)',
  'Chief Technology Officer (CTO)',
  'Director',
];

export const INDUSTRIES = ['Public Accounting', 'Other(s)', 'Finance', 'Accounting', 'Law/Legal', 'Human Resources', 'Banking'];

/** United States first, then A–Z */
export const COUNTRIES = [
  'United States',
  'Albania',
  'Algeria',
  'American Samoa',
  'Andorra',
  'Angola',
  'Anguilla',
  'Antarctica',
  'Argentina',
  'Australia',
  'Austria',
  'Bahamas',
  'Bangladesh',
  'Belgium',
  'Bermuda',
  'Brazil',
  'Canada',
  'China',
  'France',
  'Germany',
  'India',
  'Ireland',
  'Italy',
  'Japan',
  'Mexico',
  'Netherlands',
  'New Zealand',
  'Philippines',
  'Singapore',
  'South Africa',
  'Spain',
  'United Arab Emirates',
  'United Kingdom',
];

export const TIME_ZONES = [
  'America/Anchorage',
  'America/Chicago',
  'America/Phoenix',
  'America/Los_Angeles',
  'America/Denver',
  'America/New_York',
  'Pacific/Honolulu',
  'America/Puerto_Rico',
];

/** (982) 502-2466 as it's typed */
export const formatPhone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
};

/** States / provinces for the countries the app lists them for; elsewhere they're typed in */
export const STATES: Record<string, string[]> = {
  'United States': ['Alabama', 'Alaska', 'Arizona', 'California', 'Colorado', 'Florida', 'Georgia', 'Illinois', 'Massachusetts', 'New Jersey', 'New York', 'North Carolina', 'Ohio', 'Pennsylvania', 'Texas', 'Washington'],
  Canada: ['Alberta', 'British Columbia', 'Manitoba', 'Nova Scotia', 'Ontario', 'Quebec', 'Saskatchewan'],
  India: ['Delhi', 'Gujarat', 'Karnataka', 'Maharashtra', 'Tamil Nadu', 'Telangana', 'West Bengal'],
  'United Kingdom': ['England', 'Northern Ireland', 'Scotland', 'Wales'],
  Australia: ['New South Wales', 'Queensland', 'South Australia', 'Victoria', 'Western Australia'],
};

export const CITIES: Record<string, string[]> = {
  Alabama: ['Birmingham', 'Huntsville', 'Montgomery', 'Mobile'],
  Alaska: ['Anchorage', 'Fairbanks', 'Juneau'],
  Arizona: ['Phoenix', 'Scottsdale', 'Tucson', 'Mesa'],
  California: ['Los Angeles', 'San Diego', 'San Francisco', 'San Jose', 'Sacramento'],
  Colorado: ['Denver', 'Boulder', 'Colorado Springs'],
  Florida: ['Miami', 'Orlando', 'Tampa', 'Jacksonville'],
  Georgia: ['Atlanta', 'Savannah', 'Augusta'],
  Illinois: ['Chicago', 'Naperville', 'Springfield'],
  Massachusetts: ['Boston', 'Cambridge', 'Worcester'],
  'New Jersey': ['Newark', 'Jersey City', 'Princeton'],
  'New York': ['New York City', 'Buffalo', 'Albany', 'Rochester'],
  'North Carolina': ['Charlotte', 'Raleigh', 'Durham'],
  Ohio: ['Columbus', 'Cleveland', 'Cincinnati'],
  Pennsylvania: ['Philadelphia', 'Pittsburgh', 'Harrisburg'],
  Texas: ['Houston', 'Dallas', 'Austin', 'San Antonio'],
  Washington: ['Seattle', 'Spokane', 'Tacoma'],
  Alberta: ['Calgary', 'Edmonton'],
  'British Columbia': ['Vancouver', 'Victoria'],
  Manitoba: ['Winnipeg'],
  'Nova Scotia': ['Halifax'],
  Ontario: ['Toronto', 'Ottawa', 'Mississauga'],
  Quebec: ['Montreal', 'Quebec City'],
  Saskatchewan: ['Saskatoon', 'Regina'],
  Delhi: ['New Delhi'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara'],
  Karnataka: ['Bengaluru', 'Mysuru'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur'],
  'Tamil Nadu': ['Chennai', 'Coimbatore'],
  Telangana: ['Hyderabad'],
  'West Bengal': ['Kolkata'],
  England: ['London', 'Manchester', 'Birmingham'],
  'Northern Ireland': ['Belfast'],
  Scotland: ['Edinburgh', 'Glasgow'],
  Wales: ['Cardiff'],
  'New South Wales': ['Sydney', 'Newcastle'],
  Queensland: ['Brisbane', 'Gold Coast'],
  'South Australia': ['Adelaide'],
  Victoria: ['Melbourne'],
  'Western Australia': ['Perth'],
};

/** US states: their time zone, filled in when the state is picked (it can still be changed) */
export const STATE_TIME_ZONE: Record<string, string> = {
  Alabama: 'America/Chicago',
  Alaska: 'America/Anchorage',
  Arizona: 'America/Phoenix',
  California: 'America/Los_Angeles',
  Colorado: 'America/Denver',
  Florida: 'America/New_York',
  Georgia: 'America/New_York',
  Illinois: 'America/Chicago',
  Massachusetts: 'America/New_York',
  'New Jersey': 'America/New_York',
  'New York': 'America/New_York',
  'North Carolina': 'America/New_York',
  Ohio: 'America/New_York',
  Pennsylvania: 'America/New_York',
  Texas: 'America/Chicago',
  Washington: 'America/Los_Angeles',
};
