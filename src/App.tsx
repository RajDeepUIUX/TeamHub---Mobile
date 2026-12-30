import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  RotateCcw,
  Wand2,
  LogOut,
  Smartphone,
  Eye,
  Hand,
  Maximize2,
} from 'lucide-react';
import { MobileDeviceFrame, DeviceModel } from './design-system/components/MobileDeviceFrame';
import { ScreenTransition } from './design-system/components/ScreenTransition';
import { AttendanceRecord, AttendanceKPIs as AttendanceKPIsType } from './types/attendance';
import { ALL_ATTENDANCE_RECORDS, currentAttendanceCycle, kpisFrom } from './data/attendanceMonths';
import { AttendanceKPIs } from './components/attendance/AttendanceKPIs';
import { AttendanceCard } from './components/attendance/AttendanceCard';
import { PunchLogsSheet } from './components/attendance/PunchLogsSheet';
import { RequestEditSheet } from './components/attendance/RequestEditSheet';
import { FilterSheet } from './components/attendance/FilterSheet';
import { toDateKey } from './design-system/components/RangeCalendar';
import { KPISummarySheet } from './components/attendance/KPISummarySheet';
import { ApplyLeaveView } from './components/attendance/ApplyLeaveView';
import { PublicHolidaysView } from './components/holidays/PublicHolidaysView';
import { WFORecord } from './types/wfo';
import { WFODaysView } from './components/wfo/WFODaysView';
import { WFODetailsView } from './components/wfo/WFODetailsView';
import { AddWFOSheet } from './components/wfo/AddWFOSheet';
import { INITIAL_WFO_RECORDS, TEAM_WFO_RECORDS_SEED, WFO_MANAGER, WFO_TEAM, formatINR as formatWFOINR, wfoAllowanceFor } from './data/wfoData';
import { TeamWFOView, WFODecision } from './components/wfo/TeamWFOView';
import { BottomSheetProvider } from './context/BottomSheetContext';
import { BottomSheet } from './components/common/BottomSheet';
import { LeavesView } from './components/leaves/LeavesView';
import { ApplyLeaveView as LeavesApplyView } from './components/leaves/ApplyLeaveView';
import { LeaveSubmittedModal } from './components/leaves/LeaveSubmittedModal';
import { LeaveDetailsView } from './components/leaves/LeaveDetailsView';
import { INITIAL_LEAVE_BALANCE, INITIAL_LEAVE_REQUESTS, TEAM_LEAVE_REQUESTS_SEED } from './data/leavesData';
import { TeamLeavesView } from './components/leaves/TeamLeavesView';
import type { LeaveDecision } from './components/leaves/LeaveReviewSheet';
import { LeaveRequest, LeaveBalance, LeaveDurationType } from './types/leaves';
import { UserRole, USER_ROLES } from './types/user';
import { APP_PRODUCTS, AppProduct } from './types/product';
import { MYCPE_ACCOUNT_TYPES, MYCPE_USER_TYPES, MyCpeAccountType, MyCpeUserType } from './types/mycpe';
import { ProductProvider } from './context/ProductContext';
import { ProductChooser } from './components/product/ProductChooser';
import { MyCpeApp } from './components/mycpe/MyCpeApp';
import { McFieldStyle, McFieldStyleProvider, MC_FIELD_STYLES } from './components/mycpe/common/McFieldStyle';
import { McSessionStyle, McSessionStyleProvider } from './components/mycpe/common/McSessionStyle';
import { runQuickFill } from './hooks/useQuickFill';
import { PhoneQuickFill } from './components/PhoneQuickFill';
import { ClientApp } from './components/client/ClientApp';
import { HomeDashboard } from './components/home/HomeDashboard';
import { CelebrationsView, CelebrationTab } from './components/home/CelebrationsView';
import { ComingSoonView } from './components/home/ComingSoonView';
import { AppBottomNav, AppTab } from './components/home/AppBottomNav';
import { AppHeader } from './components/home/AppHeader';
import { MyProfileView } from './components/profile/MyProfileView';
import { StaffReviewView } from './components/profile/StaffReviewView';
import { AnnualReviewView } from './components/profile/AnnualReviewView';
import { AdvanceSalaryView } from './components/support/AdvanceSalaryView';
import { AdvanceDraft, AdvanceRequestView } from './components/support/AdvanceRequestView';
import { AdvanceGuidelineSheet } from './components/support/AdvanceGuidelineSheet';
import { CabDecision, CabRequestView } from './components/support/CabRequestView';
import { CabRequestFormView } from './components/support/CabRequestFormView';
import { CAB_MANAGER, CAB_REQUESTS_SEED, CAB_TEAM, CabDraft, CabRequest, cabTitle } from './data/cabRequestData';
import {
  ADVANCE_MANAGER,
  ADVANCE_REQUESTS_SEED,
  ADVANCE_TEAM,
  AdvanceRequest,
  AdvanceRequestType,
  TEAM_ADVANCE_REQUESTS_SEED,
  formatINR as formatAdvanceINR,
  isEvLoan,
} from './data/advanceSalaryData';
import type { AdvanceDecision } from './components/support/TeamAdvanceList';
import { REVIEW_CYCLES_SEED, ReviewCycle } from './data/annualReviewData';
import { MY_PROFILE_SEED, MyProfileData } from './data/profileData';
import { WishSheet } from './components/home/WishSheet';
import { BIRTHDAYS, ANNIVERSARIES, TeamCelebration } from './data/dashboardData';
import { HOLIDAYS_DATA } from './data/holidayData';
import { AuthFlow, APP_VERSION } from './components/auth/AuthFlow';
import { ProfileView } from './components/profile/ProfileView';
import { NotificationsView } from './components/notifications/NotificationsView';
import {
  AppNotification,
  STAFF_NOTIFICATIONS_SEED,
  MANAGER_NOTIFICATIONS_SEED,
} from './data/notificationsData';
import { MoreView, MoreModule, MORE_GROUPS } from './components/more/MoreView';
import { PoliciesView } from './components/more/PoliciesView';
import { SalaryStructureView, DeclarationRecord } from './components/payroll/SalaryStructureView';
import { ExpenseReimbursementView } from './components/payroll/ExpenseReimbursementView';
import { TEAM_EXPENSE_REQUESTS_SEED, ExpenseRequest, EXPENSE_KIND_LABEL, makeTrackingNo, STAFF_BRANCH } from './data/reimbursementData';
import { SideDrawer } from './components/home/SideDrawer';
import { WorkTimingView } from './components/more/WorkTimingView';
import { OTRequestView } from './components/more/OTRequestView';
import { AddOTRequestView } from './components/more/AddOTRequestView';
import { OTRequest } from './types/overtime';
import { TEAM_OT_REQUESTS_SEED } from './data/overtimeData';
import { RequestFlexibilityView } from './components/more/RequestFlexibilityView';
import { FlexRequest } from './types/workTiming';
import { TEAM_FLEX_REQUESTS_SEED } from './data/workTimingData';
import { Declarant } from './data/staffDeclaration';
import { CompanyFeedView, FeedPostView } from './components/feed/CompanyFeedView';
import { RecognitionsView } from './components/more/RecognitionsView';
import { TrainingRequestView, TrainingScope } from './components/more/TrainingRequestView';
import { AddTrainingRequestView } from './components/more/AddTrainingRequestView';
import { TRAINING_BRANCH, TRAINING_REQUESTS_SEED, TRAINING_TEAM, TrainingPerson, TrainingRequest } from './data/trainingRequestData';
import { TrainingNeedView, NeedScope } from './components/more/TrainingNeedView';
import { AddTrainingNeedView } from './components/more/AddTrainingNeedView';
import { TRAINING_NEEDS_SEED, TrainingNeed } from './data/trainingNeedData';
import { RECOGNITIONS_SEED } from './data/recognitionsData';
import { FEED_POSTS_SEED, FeedCategory, FeedPost, FeedReaction } from './data/companyFeedData';
import { MyTeamView } from './components/more/MyTeamView';
import { MY_TEAM_SEED, TeamMemberRecord, profileForMember } from './data/myTeamData';
import type { FlexDecision } from './components/more/FlexReviewSheet';
import { ResignationView } from './components/resignation/ResignationView';
import { ApplyResignationView } from './components/resignation/ApplyResignationView';
import { ResignationRecord, ReviewDecision } from './types/resignation';
import { REPORTING_MANAGER, CURRENT_STAFF, TEAM_RESIGNATIONS_SEED, toISODate } from './data/resignationData';
import type { ResignationFormData } from './components/resignation/ApplyResignationView';
import { TicketsView } from './components/tickets/TicketsView';
import { RelevantContactsView } from './components/more/RelevantContactsView';
import { VoipDirectoryView } from './components/more/VoipDirectoryView';
import { AssetsView } from './components/assets/AssetsView';
import { ASSETS_SEED, TEAM_ASSET_MEMBERS } from './data/assetsData';
import type { AssetRecord } from './types/assets';
import { CreateTicketView } from './components/tickets/CreateTicketView';
import { Ticket } from './types/tickets';
import { STAFF_TICKETS_SEED, TEAM_TICKETS_SEED } from './data/ticketsData';
import type { NewTicketData } from './components/tickets/CreateTicketView';
import { TeamAttendanceView, TeamAttendanceVersion } from './components/attendance/TeamAttendanceView';
import { SegmentedTabs } from './design-system/components/SegmentedTabs';
import type { AttendanceDecision } from './components/attendance/AttendanceReviewSheet';
import { FilterIconButton } from './components/common/TeamFilterSheet';
import { clearSession, readSession, writeSession } from './utils/studioSession';
import { getInsightsOnScreen, INSIGHTS_DEMOS, InsightsDemo, onInsightsOnScreen, setInsightsDemo } from './components/mycpe/insights/insightsData';
import {
  TEAM_ATTENDANCE_REQUESTS_SEED,
  TEAM_DAILY_ATTENDANCE_SEED,
  TEAM_HISTORY,
  generateMemberDays,
  ATTENDANCE_REVIEWER,
  ATTENDANCE_STAFF_CODE,
} from './data/teamAttendanceData';

/** URL options for opening on a real phone: ?product=hrms / ?product=mycpe, ?role=manager (HRMS), ?frame=1 (force the mockup) / ?frame=0 (force full screen) */
const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();

const initialRole = (): UserRole => {
  const r = urlParams.get('role')?.toLowerCase();
  return USER_ROLES.find((role) => role.toLowerCase() === r) ?? 'Staff';
};

/** ?product= picks the product; a ?role= link is an HRMS link. Otherwise the one open before a reload, or the app asks first. */
const initialProduct = (): AppProduct | null => {
  const p = urlParams.get('product')?.toLowerCase();
  const picked = APP_PRODUCTS.find((x) => x.toLowerCase() === p);
  const kept = readSession<AppProduct | null>('product');
  return picked ?? (urlParams.has('role') ? 'HRMS' : APP_PRODUCTS.find((x) => x === kept) ?? null);
};

/** A real phone (touch screen, phone/tablet width): show the app full screen instead of the studio mockup */
const detectPhone = () => {
  const frame = urlParams.get('frame');
  if (frame === '1') return false;
  if (frame === '0') return true;
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse) and (max-width: 820px)').matches;
};

export default function App() {
  // Mobile Frame & Canvas State - Pixel 8 active by default
  const [device] = useState<DeviceModel>('pixel8');
  const [isPhone, setIsPhone] = useState(detectPhone);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse) and (max-width: 820px)');
    const update = () => setIsPhone(detectPhone());
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Full-screen app on a phone: app-coloured page behind it, no pull-to-refresh / bounce revealing the dark studio background
  useEffect(() => {
    const { body, documentElement } = document;
    body.style.background = isPhone ? '#F8FAFC' : '';
    body.style.overscrollBehavior = isPhone ? 'none' : '';
    documentElement.style.overscrollBehavior = isPhone ? 'none' : '';
  }, [isPhone]);

  // HRMS or MyCPE (null = ask with the "View this app as" screen). Everything else in this file is HRMS.
  const [product, setProduct] = useState<AppProduct | null>(initialProduct);
  useEffect(() => {
    document.title = product === 'MyCPE' ? 'MyCPE' : 'MYCPE ONE HRMS 24*7 - Product Design & UX';
  }, [product]);

  // MyCPE: Subscriber / Non Subscriber (?user=subscriber). Restarting replays its splash + sign-in flow.
  const [mycpeUser, setMycpeUser] = useState<MyCpeUserType>(() =>
    urlParams.has('user')
      ? urlParams.get('user')?.toLowerCase() === 'subscriber'
        ? 'Subscriber'
        : 'Non Subscriber'
      : (readSession<MyCpeUserType>('mc.user') ?? 'Non Subscriber')
  );
  // MyCPE: Guest User / New Sign Up / Existing User (?new=1 for a new sign-up); Guest User by default
  const [mycpeAccount, setMycpeAccount] = useState<MyCpeAccountType>(() =>
    urlParams.has('new') ? 'New Sign Up' : urlParams.has('screen') ? 'Existing User' : (readSession<MyCpeAccountType>('mc.account') ?? 'Guest User')
  );
  const [mycpeRun, setMycpeRun] = useState(0);
  // Demo: which text box design MyCPE forms use
  const [mycpeFields, setMycpeFields] = useState<McFieldStyle>(() => readSession<McFieldStyle>('fields') ?? 'icon');
  // Kept across a reload (see studioSession)
  useEffect(() => writeSession('product', product), [product]);
  useEffect(() => writeSession('mc.user', mycpeUser), [mycpeUser]);
  useEffect(() => writeSession('mc.account', mycpeAccount), [mycpeAccount]);
  useEffect(() => writeSession('fields', mycpeFields), [mycpeFields]);
  // Studio: a phone keyboard in the emulator (kept across a reload; a real phone opens its own)
  const [keyboard, setKeyboard] = useState<boolean>(() => readSession<boolean>('keyboard') ?? false);
  useEffect(() => writeSession('keyboard', keyboard), [keyboard]);
  // MyCPE Insights demo: loading, error and empty states on demand
  const [insightsDemo, setInsightsDemoState] = useState<InsightsDemo>('normal');
  // The Insights picker only while an Insights screen is showing
  const insightsOnScreen = useSyncExternalStore(onInsightsOnScreen, getInsightsOnScreen);
  // Course sessions open in the UI-2 style (the UI-1 / UI-2 comparison switch was removed)
  const mycpeSessions: McSessionStyle = 'UI-2';
  // Quick Fill (studio toolbar, both products): says so briefly when the screen has no form
  const [nothingToFill, setNothingToFill] = useState(false);

  // Logged-in user role (Staff by default, or ?role= in the URL); Manager review screens come later
  const [userRole, setUserRole] = useState<UserRole>(initialRole);
  // Team's Attendance inner screens (V2 member / team records, bulk review) hide the My / Team tabs
  const [teamMemberOpen, setTeamMemberOpen] = useState(false);

  // Auth: splash -> login (or forgot-password flow) -> app
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  // Client opens signed in; its drawer Log out shows the login flow again
  const [clientSignedOut, setClientSignedOut] = useState(false);

  // Main app navigation (bottom nav). Home dashboard is the first screen after login.
  const [appTab, setAppTab] = useState<AppTab>('home');
  const [celebrationsTab, setCelebrationsTab] = useState<CelebrationTab | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Notifications per role; events (approvals, new requests, IT review) add to the right inbox
  const [staffNotifications, setStaffNotifications] = useState<AppNotification[]>(STAFF_NOTIFICATIONS_SEED);
  const [managerNotifications, setManagerNotifications] = useState<AppNotification[]>(MANAGER_NOTIFICATIONS_SEED);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const pushNotification = (to: 'Staff' | 'Manager', n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
    const item: AppNotification = {
      ...n,
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    (to === 'Staff' ? setStaffNotifications : setManagerNotifications)((prev) => [item, ...prev]);
  };
  // Module opened from the More tab (e.g. 'work-timing'); null shows the module list
  const [moreModule, setMoreModule] = useState<string | null>(null);
  // Salary Structure Declarations finished this session (both signatures done), listed with View Details
  const [salarySubmissions, setSalarySubmissions] = useState<{ declarationId: string; record: DeclarationRecord }[]>([]);
  // Side drawer (replaces the More tab). Modules opened from it return to the tab they were opened on
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Unsaved profile edits: leaving for another module (menu, notifications, bottom nav) asks first; switching
  // profile tabs never does. A ref so a confirmed action does not ask again.
  const profileDirtyRef = useRef(false);
  const [pendingLeave, setPendingLeave] = useState<null | (() => void)>(null);
  // The side menu / notifications would cover the confirmation, so close them first and ask once they've slid away.
  // "Discard" then carries on to the module that was picked.
  const askToLeave = (action: () => void) => {
    const overlayOpen = isMenuOpen || isNotificationsOpen;
    setIsMenuOpen(false);
    setIsNotificationsOpen(false);
    if (overlayOpen) window.setTimeout(() => setPendingLeave(() => action), 220);
    else setPendingLeave(() => action);
  };
  const [moreReturnTab, setMoreReturnTab] = useState<AppTab>('home');
  // Company Feed: shared by every role; read state + the user's reactions live for the session
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>(FEED_POSTS_SEED);
  const [feedReactions, setFeedReactions] = useState<Record<string, FeedReaction>>({});
  const [feedCategory, setFeedCategory] = useState<FeedCategory>('General');
  const [openFeedPostId, setOpenFeedPostId] = useState<string | null>(null);
  const openFeedPost = feedPosts.find((p) => p.id === openFeedPostId) ?? null;
  // Expense Reimbursement: one shared list so the manager's decisions show on the staff side
  const [expenseRequests, setExpenseRequests] = useState<ExpenseRequest[]>(TEAM_EXPENSE_REQUESTS_SEED);
  // My Team (Manager only): the manager's whole hierarchy
  const [myTeam] = useState<TeamMemberRecord[]>(MY_TEAM_SEED);
  // OT requests (staff & manager keep their own lists): one per person, auto-approved, changes only via a ticket
  const [staffOTRequests, setStaffOTRequests] = useState<OTRequest[]>([]);
  const [managerOTRequests, setManagerOTRequests] = useState<OTRequest[]>([]);
  // Manager: the rest of the team's OT requests (the staff member's own come from staffOTRequests)
  const [teamOTRequests, setTeamOTRequests] = useState<OTRequest[]>(TEAM_OT_REQUESTS_SEED);
  const [isAddingOT, setIsAddingOT] = useState(false);
  // Work Timing: flexibility requests (empty initially) and the request flow
  const [flexRequests, setFlexRequests] = useState<FlexRequest[]>([]);
  // Manager: the rest of the team's requests, and their own ("My Work Timing")
  const [teamFlexRequests, setTeamFlexRequests] = useState<FlexRequest[]>(TEAM_FLEX_REQUESTS_SEED);
  const [managerFlexRequests, setManagerFlexRequests] = useState<FlexRequest[]>([]);
  const [isRequestingFlex, setIsRequestingFlex] = useState(false);
  // Pending request being edited (null = creating a new one)
  const [editingFlex, setEditingFlex] = useState<FlexRequest | null>(null);
  // Module opened from the profile menu (e.g. 'Resignation'); null shows the profile itself
  const [profileModule, setProfileModule] = useState<string | null>(null);
  // Profile modules can also be opened from Home (Staff Review) or More (Support);
  // when true, Back from the module returns there instead of the Profile menu
  const [profileModuleFromApp, setProfileModuleFromApp] = useState(false);
  const closeProfileModule = () => {
    setProfileModule(null);
    if (profileModuleFromApp) setIsProfileOpen(false);
  };
  // Staff Review › Start Evaluation (Team Member Annual Review)
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [reviewCycles, setReviewCycles] = useState<ReviewCycle[]>(REVIEW_CYCLES_SEED);
  // Support › Adv. Salary & EV Loan: one shared list so manager decisions reflect on the staff side
  const [advanceRequests, setAdvanceRequests] = useState<AdvanceRequest[]>([...ADVANCE_REQUESTS_SEED, ...TEAM_ADVANCE_REQUESTS_SEED]);
  /** 'new' = raising a request, an id = editing it, null = list */
  const [advanceFormFor, setAdvanceFormFor] = useState<string | null>(null);
  const [advanceSubmittedType, setAdvanceSubmittedType] = useState<AdvanceRequestType | null>(null);
  const [advanceGuideOpen, setAdvanceGuideOpen] = useState(false);
  const submitAdvance = (draft: AdvanceDraft) => {
    if (advanceFormFor && advanceFormFor !== 'new') {
      setAdvanceRequests((prev) => prev.map((r) => (r.id === advanceFormFor ? { ...r, ...draft } : r)));
      showToast('Request updated.');
    } else {
      setAdvanceRequests((prev) => [
        {
          ...draft,
          id: `adv-${Date.now()}`,
          staffName: resignationUser.staffName,
          staffCode: resignationUser.staffCode,
          // EV loans go straight to the CTM (Employee > CTM > HR > Finance)
          status: isEvLoan(draft.type) ? 'CTM Review Pending' : 'Manager Review Pending',
          submittedOn: toISODate(new Date()),
          rcUploaded: isEvLoan(draft.type) ? false : undefined,
          comments: [],
        },
        ...prev,
      ]);
      setAdvanceSubmittedType(draft.type);
      if (!isManager && !isEvLoan(draft.type)) {
        pushNotification('Manager', {
          category: 'Adv. Salary',
          title: `Advance salary request from ${resignationUser.staffName}`,
          body: `${formatAdvanceINR(draft.amount)} over ${draft.months} months. Review it in Team's Requests.`,
          link: 'advance-salary',
          actionRequired: true,
        });
      }
    }
    setAdvanceFormFor(null);
  };
  // Reporting manager's decision: approved requests move on to the CTM
  const reviewAdvance = (id: string, decision: AdvanceDecision, comment: string) => {
    const req = advanceRequests.find((r) => r.id === id);
    const now = new Date().toISOString();
    setAdvanceRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status: decision === 'Approved' ? 'Manager Approved' : 'Manager Rejected',
              comments: [
                ...r.comments,
                ...(comment ? [{ id: `c-${Date.now()}`, author: ADVANCE_MANAGER, role: 'Manager' as const, text: comment, createdAt: now }] : []),
                {
                  id: `c-${Date.now()}-s`,
                  author: 'System',
                  role: 'System' as const,
                  text: `${decision === 'Approved' ? 'Approved' : 'Rejected'} by ${ADVANCE_MANAGER}.${
                    decision === 'Approved' ? ' Sent to the CTM for review.' : ''
                  }`,
                  createdAt: now,
                },
              ],
            }
          : r
      )
    );
    showToast(decision === 'Approved' ? 'Request approved and sent to the CTM.' : 'Request rejected.');
    if (req?.staffName === CURRENT_STAFF.staffName) {
      pushNotification('Staff', {
        category: 'Adv. Salary',
        title: `Your advance salary request was ${decision.toLowerCase()}`,
        body: `${formatAdvanceINR(req.amount)} over ${req.months} months${comment ? ` — "${comment}"` : ''}`,
        link: 'advance-salary',
      });
    }
  };
  // My Profile details (view mode by default; "Edit Profile" opens it straight in edit mode)
  const [myProfile, setMyProfile] = useState<MyProfileData>(MY_PROFILE_SEED);
  // My Team > Edit Details: manager edits a member's full profile (saved per staff code)
  const [editingMemberCode, setEditingMemberCode] = useState<string | null>(null);
  const [teamProfiles, setTeamProfiles] = useState<Record<string, MyProfileData>>({});
  // L&D › Training Request: one list shared by staff and manager logins
  const [trainingRequests, setTrainingRequests] = useState<TrainingRequest[]>(TRAINING_REQUESTS_SEED);
  const [trainingScope, setTrainingScope] = useState<TrainingScope>('my');
  const [trainingForm, setTrainingForm] = useState<null | { scope: TrainingScope; editId?: string }>(null);
  // L&D › Training Need Identification
  const [trainingNeeds, setTrainingNeeds] = useState<TrainingNeed[]>(TRAINING_NEEDS_SEED);
  const [needScope, setNeedScope] = useState<NeedScope>('my');
  const [needForm, setNeedForm] = useState<null | { scope: NeedScope; editId?: string }>(null);
  // Leaving My Team closes any open member profile
  useEffect(() => {
    if (appTab !== 'more' || moreModule !== 'my-team') setEditingMemberCode(null);
    if (appTab !== 'more' || moreModule !== 'training-request') setTrainingForm(null);
    if (appTab !== 'more' || moreModule !== 'training-need') setNeedForm(null);
  }, [appTab, moreModule]);
  const [myProfileStartEditing, setMyProfileStartEditing] = useState(false);
  // Resignation module: no logs initially; newest first
  const [resignations, setResignations] = useState<ResignationRecord[]>([]);
  // Other team members' resignations (seen by the reporting manager)
  const [teamResignations, setTeamResignations] = useState<ResignationRecord[]>(TEAM_RESIGNATIONS_SEED);
  // The manager's own resignations ("My Resignation" tab in Manager role)
  const [managerResignations, setManagerResignations] = useState<ResignationRecord[]>([]);
  const [isApplyingResignation, setIsApplyingResignation] = useState(false);
  // Tickets module: staff member's tickets, the rest of the team's, and the manager's own
  const [staffTickets, setStaffTickets] = useState<Ticket[]>(STAFF_TICKETS_SEED);
  const [teamTickets, setTeamTickets] = useState<Ticket[]>(TEAM_TICKETS_SEED);
  const [managerTickets, setManagerTickets] = useState<Ticket[]>([]);
  const [isCreatingTicket, setIsCreatingTicket] = useState(false);

  // Assets module: one shared list so a staff member's return request shows on the manager's Team tab
  const [assets, setAssets] = useState<AssetRecord[]>(ASSETS_SEED);

  // Support › Cab Request: one shared list so manager decisions reflect on the staff side
  const [cabRequests, setCabRequests] = useState<CabRequest[]>(CAB_REQUESTS_SEED);
  /** 'new' = raising a request, an id = editing it, null = list */
  const [cabFormFor, setCabFormFor] = useState<string | null>(null);
  const [cabSubmitted, setCabSubmitted] = useState(false);

  const isManager = userRole === 'Manager';
  const myOTRequests = isManager ? managerOTRequests : staffOTRequests;
  // Identity used for the resignation module: staff = John, manager = his reporting manager
  const resignationUser = isManager
    ? { staffName: REPORTING_MANAGER, staffCode: 'A01120', designation: 'Design Manager', department: 'Product Design' }
    : CURRENT_STAFF;
  const myResignations = isManager ? managerResignations : resignations;
  // Fills the WFH/Hybrid Staff Declaration
  const declarant: Declarant = isManager
    ? {
        name: resignationUser.staffName,
        staffCode: resignationUser.staffCode,
        designation: resignationUser.designation,
        department: resignationUser.department,
        personalEmail: 'naveendas.home@gmail.com',
        officialEmail: 'naveen.das@my-cpe.com',
      }
    : {
        name: resignationUser.staffName,
        staffCode: resignationUser.staffCode,
        designation: resignationUser.designation,
        department: resignationUser.department,
        personalEmail: String(myProfile.values.personalEmail ?? ''),
        officialEmail: String(myProfile.values.officialEmail ?? ''),
      };
  const myAdvanceRequests = advanceRequests.filter((r) => r.staffName === resignationUser.staffName);

  const requestAssetReturn = (ids: string[]) => {
    const today = toISODate(new Date());
    setAssets((prev) =>
      prev.map((a) => (ids.includes(a.id) && a.status === 'Assigned' ? { ...a, status: 'Return Requested', returnRequestedOn: today } : a))
    );
    showToast(ids.length === 1 ? 'Return requested. IT will collect it from your desk.' : `Return requested for ${ids.length} assets.`);
    if (!isManager) {
      pushNotification('Manager', {
        category: 'Assets',
        title: `Asset return requested by ${resignationUser.staffName}`,
        body: `${ids.length} ${ids.length === 1 ? 'asset is' : 'assets are'} being handed back to IT. See Team's Assets.`,
        link: 'assets',
      });
    }
  };
  const setMyResignations = isManager ? setManagerResignations : setResignations;

  const submitCabRequest = (draft: CabDraft) => {
    if (cabFormFor && cabFormFor !== 'new') {
      setCabRequests((prev) => prev.map((r) => (r.id === cabFormFor ? { ...r, ...draft } : r)));
      showToast('Cab request updated.');
    } else {
      setCabRequests((prev) => [
        {
          ...draft,
          id: `cab-${Date.now()}`,
          staffName: resignationUser.staffName,
          staffCode: resignationUser.staffCode,
          status: 'Pending',
          submittedOn: toISODate(new Date()),
        },
        ...prev,
      ]);
      setCabSubmitted(true);
      if (!isManager) {
        pushNotification('Manager', {
          category: 'Cab Request',
          title: `Cab request from ${resignationUser.staffName}`,
          body: `${cabTitle(draft)} · pickup at ${draft.pickupTime}. Review it in Team's Requests.`,
          link: 'cab-request',
          actionRequired: true,
        });
      }
    }
    setCabFormFor(null);
  };
  const closeCabRequest = (id: string, how: 'cancel' | 'stop') => {
    const today = toISODate(new Date());
    setCabRequests((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: how === 'stop' ? 'Terminated' : 'Cancelled', terminatedOn: how === 'stop' ? today : r.terminatedOn } : r
      )
    );
    showToast(how === 'stop' ? 'Daily cab stopped from today.' : 'Cab request cancelled.');
  };
  const reviewCabRequest = (id: string, decision: CabDecision, comment: string) => {
    const req = cabRequests.find((r) => r.id === id);
    setCabRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: decision, review: { by: CAB_MANAGER, comment, on: toISODate(new Date()) } } : r))
    );
    showToast(decision === 'Approved' ? 'Cab request approved.' : 'Cab request rejected.');
    if (req?.staffName === CURRENT_STAFF.staffName) {
      pushNotification('Staff', {
        category: 'Cab Request',
        title: `Your cab request was ${decision.toLowerCase()}`,
        body: `${cabTitle(req)} · ${req.pickupTime}${comment ? ` — "${comment}"` : ''}`,
        link: 'cab-request',
      });
    }
  };

  const submitResignation = (data: ResignationFormData) => {
    setMyResignations((prev) => [
      {
        id: `resig-${Date.now()}`,
        ...resignationUser,
        ...data,
        status: 'Notice',
        // A manager's own resignation goes to their manager
        reportingManager: isManager ? 'Priya Nair' : REPORTING_MANAGER,
        managerApproval: 'Pending',
        ctmApproval: 'Pending',
      },
      ...prev,
    ]);
    setIsApplyingResignation(false);
    showToast('Resignation submitted to your reporting manager.');
    if (!isManager) {
      pushNotification('Manager', {
        category: 'Resignation',
        title: `Resignation submitted by ${resignationUser.staffName}`,
        body: `Last working day would be ${data.lastWorkingDate}. Review it in Team Resignations.`,
        link: 'resignation',
        actionRequired: true,
      });
    }
  };

  // Manager decision → updates the shared record, so the staff side reflects it instantly
  const reviewResignation = (id: string, decision: ReviewDecision, comment: string) => {
    const apply = (list: ResignationRecord[]) =>
      list.map((r) =>
        r.id === id
          ? {
              ...r,
              managerApproval: decision,
              managerComment: comment || undefined,
              managerReviewedAt: toISODate(new Date()),
              status: decision === 'Rejected' ? ('Rejected' as const) : r.status,
            }
          : r
      );
    setResignations(apply);
    setTeamResignations(apply);
    showToast(`Resignation ${decision === 'Approved' ? 'approved' : 'rejected'}.`);
    if (resignations.some((x) => x.id === id)) {
      pushNotification('Staff', {
        category: 'Resignation',
        title: `Your resignation was ${decision.toLowerCase()}`,
        body: comment ? `${ATTENDANCE_REVIEWER}: “${comment}”` : `Reviewed by ${ATTENDANCE_REVIEWER}.`,
        link: 'resignation',
      });
    }
  };

  const byNewest = (list: Ticket[]) => [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const myTickets = byNewest(isManager ? managerTickets : staffTickets);
  const teamTicketList = byNewest([...staffTickets, ...teamTickets]);

  // Applies a change to whichever list holds the ticket, so staff and manager views stay in sync
  const updateTicket = (id: string, change: (t: Ticket) => Ticket) => {
    const apply = (list: Ticket[]) => list.map((t) => (t.id === id ? change(t) : t));
    setStaffTickets(apply);
    setTeamTickets(apply);
    setManagerTickets(apply);
  };

  const createTicket = (data: NewTicketData) => {
    const all = [...staffTickets, ...teamTickets, ...managerTickets];
    const nextId = String(Math.max(93400, ...all.map((t) => Number(t.id) || 0)) + 1);
    const ticket: Ticket = {
      id: nextId,
      staffName: resignationUser.staffName,
      staffCode: resignationUser.staffCode,
      ...data,
      status: 'Open',
      createdAt: new Date().toISOString(),
      comments: [],
    };
    (isManager ? setManagerTickets : setStaffTickets)((prev) => [ticket, ...prev]);
    setIsCreatingTicket(false);
    showToast(`Ticket #${nextId} created. The team will get back to you soon.`);
  };

  const commentOnTicket = (id: string, text: string) =>
    updateTicket(id, (t) => ({
      ...t,
      comments: [
        ...t.comments,
        {
          id: `c-${Date.now()}`,
          author: resignationUser.staffName,
          role: isManager ? 'Manager' : 'Staff',
          text,
          createdAt: new Date().toISOString(),
        },
      ],
    }));

  const reopenTicket = (id: string, reason: string) => {
    updateTicket(id, (t) => ({
      ...t,
      status: 'Open',
      comments: [
        ...t.comments,
        {
          id: `c-${Date.now()}`,
          author: 'System',
          role: 'System',
          text: `Reopened by ${resignationUser.staffName}: “${reason}”`,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    showToast(`Ticket #${id} reopened.`);
  };

  // Manager decision on an attendance edit request → reflected on the staff member's card
  const reviewAttendanceMany = (ids: string[], decision: AttendanceDecision, comment: string) => {
    const reviewedAt = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    const idSet = new Set(ids);
    const apply = (list: AttendanceRecord[]) =>
      list.map((r) =>
        idSet.has(r.id)
          ? {
              ...r,
              editStatus: decision,
              editReviewedBy: ATTENDANCE_REVIEWER,
              editReviewedAt: reviewedAt,
              managerRemark: comment || undefined,
              ...(decision === 'approved'
                ? { status: 'full_day' as const, statusLabel: 'Full Day (Approved)' }
                : { statusLabel: 'Rejected' }),
            }
          : r
      );
    setRecords(apply);
    setTeamAttendanceRequests(apply);
    const verb = decision === 'approved' ? 'approved' : 'rejected';
    records
      .filter((x) => idSet.has(x.id))
      .forEach((x) =>
        pushNotification('Staff', {
          category: 'Attendance',
          title: `Attendance edit ${verb} for ${x.dateFormatted}`,
          body: comment ? `${ATTENDANCE_REVIEWER}: “${comment}”` : `Reviewed by ${ATTENDANCE_REVIEWER}.`,
          link: 'attendance',
        })
      );
    showToast(ids.length === 1 ? `Edit request ${verb}.` : `${ids.length} edit requests ${verb}.`);
  };
  const reviewAttendance = (id: string, decision: AttendanceDecision, comment: string) =>
    reviewAttendanceMany([id], decision, comment);
  // Profile photo (data URL); null shows first + last name initials
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [wishTarget, setWishTarget] = useState<{ person: TeamCelebration; kind: 'birthday' | 'anniversary' } | null>(null);

  const todayKey = toDateKey(new Date());
  const upcomingHolidays = HOLIDAYS_DATA.filter((h) => h.date >= todayKey).sort((a, b) => a.date.localeCompare(b.date));
  const holidaysNext30Days = upcomingHolidays.filter(
    (h) => new Date(`${h.date}T00:00:00`).getTime() - Date.now() <= 30 * 86400000
  ).length;

  const myNotifications = isManager ? managerNotifications : staffNotifications;
  const setMyNotifications = isManager ? setManagerNotifications : setStaffNotifications;
  const unreadNotifications = myNotifications.filter((n) => !n.read).length;

  const openNotification = (n: AppNotification) => {
    if (profileDirtyRef.current) return askToLeave(() => openNotification(n));
    setMyNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    if (!n.link) return;
    setIsNotificationsOpen(false);
    setIsProfileOpen(false);
    setProfileModule(null);
    setCelebrationsTab(null);
    setMoreModule(null);
    switch (n.link) {
      case 'attendance':
      case 'leaves':
        setActiveModuleTab(n.link === 'leaves' ? 'Leaves' : 'Attendance');
        setAppTab('attendance');
        break;
      case 'work-timing':
        setIsRequestingFlex(false);
        setEditingFlex(null);
        setAppTab('more');
        setMoreModule('work-timing');
        break;
      case 'ot-request':
        setIsAddingOT(false);
        setAppTab('more');
        setMoreModule('ot-request');
        break;
      case 'cab-request':
        setAppTab('home');
        setProfileModuleFromApp(false);
        setIsProfileOpen(true);
        setCabFormFor(null);
        setProfileModule('Cab Request');
        break;
      case 'wfo':
        setSelectedWFORecord(null);
        setActiveModuleTab('WFO Days');
        setAppTab('attendance');
        break;
      case 'advance-salary':
        setAppTab('home');
        setProfileModuleFromApp(false);
        setIsProfileOpen(true);
        setAdvanceFormFor(null);
        setProfileModule('Adv. Salary & EV Loan');
        break;
      case 'tickets':
      case 'resignation':
      case 'assets':
        setAppTab('home');
        setProfileModuleFromApp(false);
        setIsProfileOpen(true);
        setProfileModule(n.link === 'tickets' ? 'Tickets' : n.link === 'assets' ? 'Asset' : 'Resignation');
        break;
      case 'celebrations':
        setAppTab('home');
        setCelebrationsTab('Birthdays');
        break;
      case 'reimbursement':
        setAppTab('more');
        setMoreModule('expense-reimbursement');
        break;
      case 'training-request':
        setTrainingForm(null);
        setTrainingScope(isManager ? 'team' : 'my');
        setAppTab('more');
        setMoreModule('training-request');
        break;
      case 'training-need':
        setNeedForm(null);
        setNeedScope('my');
        setAppTab('more');
        setMoreModule('training-need');
        break;
    }
  };

  const openMoreModule = (m: MoreModule) => {
    if (m.id === 'my-team' || m.id === 'recognitions') {
      setMoreModule(m.id);
    } else if (m.id === 'training-request') {
      setTrainingForm(null);
      setTrainingScope('my');
      setMoreModule(m.id);
    } else if (m.id === 'training-need') {
      setNeedForm(null);
      setNeedScope('my');
      setMoreModule(m.id);
    } else if (m.id === 'company-feed') {
      setOpenFeedPostId(null);
      setMoreModule(m.id);
    } else if (m.id === 'policies' || m.id === 'expense-reimbursement' || m.id === 'salary-structure-declaration') {
      setMoreModule(m.id);
    } else if (m.id === 'Attendance' || m.id === 'Leaves' || m.id === 'Holidays' || m.id === 'WFO Days') {
      setSelectedWFORecord(null);
      setActiveModuleTab(m.id);
      setAppTab('attendance');
    } else if (m.id === 'work-timing') {
      setIsRequestingFlex(false);
      setEditingFlex(null);
      setMoreModule(m.id);
    } else if (m.id === 'ot-request') {
      setIsAddingOT(false);
      setMoreModule(m.id);
    } else if (
      m.id === 'Resignation' ||
      m.id === 'Tickets' ||
      m.id === 'Relevant Contacts' ||
      m.id === 'Asset' ||
      m.id === 'VOIP Directory' ||
      m.id === 'Adv. Salary & EV Loan' ||
      m.id === 'Cab Request'
    ) {
      // Support modules live in the profile flow; Back returns to the screen underneath
      setIsApplyingResignation(false);
      setIsCreatingTicket(false);
      setAdvanceFormFor(null);
      setCabFormFor(null);
      setProfileModuleFromApp(true);
      setProfileModule(m.id);
      setIsProfileOpen(true);
    } else {
      showToast(`${m.label} is coming soon.`);
    }
  };

  // Screens that live under the hidden 'more' tab (the rest open in Attendance or the profile flow)
  const MORE_SCREENS = ['my-team', 'recognitions', 'training-request', 'training-need', 'company-feed', 'policies', 'expense-reimbursement', 'salary-structure-declaration', 'work-timing', 'ot-request'];
  const openFromDrawer = (m: MoreModule) => {
    if (profileDirtyRef.current) return askToLeave(() => openFromDrawer(m));
    setIsMenuOpen(false);
    setIsNotificationsOpen(false);
    setCelebrationsTab(null);
    if (MORE_SCREENS.includes(m.id)) {
      setIsProfileOpen(false);
      setProfileModule(null);
      if (appTab !== 'more') setMoreReturnTab(appTab);
      setAppTab('more');
    } else if (['Attendance', 'Leaves', 'Holidays', 'WFO Days'].includes(m.id)) {
      setIsProfileOpen(false);
      setProfileModule(null);
    }
    // Support modules open in the profile flow over the current screen
    openMoreModule(m);
  };
  /** HRMS / MyCPE switch (studio toolbar, phone side menu); null reopens "View this app as". HRMS state is kept. */
  const switchProduct = (next: AppProduct | null) => {
    if (next === product) return;
    if (profileDirtyRef.current) return askToLeave(() => switchProduct(next));
    setIsMenuOpen(false);
    setIsNotificationsOpen(false);
    setToastMessage(null);
    setProduct(next);
  };

  /** Prototype role switch from the side menu (phones don't show the studio toolbar) */
  const switchRole = (role: UserRole) => {
    setIsMenuOpen(false);
    setUserRole(role);
    setIsLoggedIn(true);
    setClientSignedOut(false);
    showToast(`Viewing as ${role}`);
  };

  const closeMoreModule = () => {
    setMoreModule(null);
    setAppTab(moreReturnTab === 'more' ? 'home' : moreReturnTab);
  };

  const handleAppTabChange = (tab: AppTab) => {
    if (profileDirtyRef.current) return askToLeave(() => handleAppTabChange(tab));
    setCelebrationsTab(null);
    setIsProfileOpen(false);
    setProfileModule(null);
    setMoreModule(null);
    setOpenFeedPostId(null);
    setIsNotificationsOpen(false);
    setReviewingLeaveId(null);
    if (tab === 'attendance') setActiveModuleTab('Attendance');
    // Leaves lives on the Attendance & Leaves screen
    if (tab === 'leaves') {
      setActiveModuleTab('Leaves');
      setAppTab('attendance');
      return;
    }
    setAppTab(tab);
  };
  // Zoom is the viewer's own setting: kept across reloads and restarts, changed only by the - / + buttons
  const [scale, setScaleState] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('studio.zoom'));
      return saved >= 75 && saved <= 200 ? saved : 100;
    } catch {
      return 100;
    }
  });
  const setScale = (v: number) => {
    setScaleState(v);
    try {
      localStorage.setItem('studio.zoom', String(v));
    } catch {
      /* storage blocked: zoom still works for this visit */
    }
  };
  const [showThumbZones, setShowThumbZones] = useState(false);
  const [showHitboxes, setShowHitboxes] = useState(false);
  const [viewMode, setViewMode] = useState<'simulator' | 'deviceOnly'>('simulator');

  // Navigation Sub-tabs: Attendance | Holidays | Leaves | WFO Days (Leaves active by default)
  const [activeModuleTab, setActiveModuleTab] = useState<'Attendance' | 'Holidays' | 'Leaves' | 'WFO Days'>('Leaves');

  // Leaves Module State
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance>(INITIAL_LEAVE_BALANCE);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(INITIAL_LEAVE_REQUESTS);
  // Manager's own leaves ("My Leaves") and the rest of the team's requests ("Team's Leaves")
  const [managerLeaveBalance, setManagerLeaveBalance] = useState<LeaveBalance>(INITIAL_LEAVE_BALANCE);
  const [managerLeaveRequests, setManagerLeaveRequests] = useState<LeaveRequest[]>([]);
  const [teamLeaveRequests, setTeamLeaveRequests] = useState<LeaveRequest[]>(TEAM_LEAVE_REQUESTS_SEED);
  const [leavesTab, setLeavesTab] = useState<'mine' | 'team'>('team');
  const myLeaveRequests = isManager ? managerLeaveRequests : leaveRequests;
  const setMyLeaveRequests = isManager ? setManagerLeaveRequests : setLeaveRequests;
  const myLeaveBalance = isManager ? managerLeaveBalance : leaveBalance;
  const setMyLeaveBalance = isManager ? setManagerLeaveBalance : setLeaveBalance;
  // Staff member's requests + the rest of the team's: pending first, then most recent
  // Manager reviewing a team member's leave; looked up by id so the screen reflects the decision
  const [reviewingLeaveId, setReviewingLeaveId] = useState<string | null>(null);
  const teamLeaveList = [...leaveRequests, ...teamLeaveRequests].sort((a, b) =>
    a.status === 'Pending' && b.status !== 'Pending'
      ? -1
      : b.status === 'Pending' && a.status !== 'Pending'
        ? 1
        : b.startDate.localeCompare(a.startDate)
  );
  const reviewingLeave = reviewingLeaveId ? teamLeaveList.find((r) => r.id === reviewingLeaveId) ?? null : null;
  const [isApplyingLeaveOpen, setIsApplyingLeaveOpen] = useState(false);
  const [submittedLeave, setSubmittedLeave] = useState<{
    request: LeaveRequest;
    code: string;
    appliedAt: string;
  } | null>(null);

  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);
  const [editingLeave, setEditingLeave] = useState<LeaveRequest | null>(null);

  // After the success popup, return to the main Leaves listing
  const handleLeaveSubmittedDone = useCallback(() => {
    setSubmittedLeave(null);
    setIsApplyingLeaveOpen(false);
    setActiveModuleTab('Leaves');
  }, []);

  // Attendance Data
  const [records, setRecords] = useState<AttendanceRecord[]>(ALL_ATTENDANCE_RECORDS);
  // Manager's "Team's Attendance": other team members' edit requests (the staff member's own come from `records`)
  const [teamAttendanceRequests, setTeamAttendanceRequests] = useState<AttendanceRecord[]>(TEAM_ATTENDANCE_REQUESTS_SEED);
  const [attendanceTab, setAttendanceTab] = useState<'mine' | 'team'>('team');
  // Design exploration for Team's Attendance: V1 = single list, V2 = member list → member, V3 = staff picker
  const [teamAttendanceVersion, setTeamAttendanceVersion] = useState<TeamAttendanceVersion>('V1');

  // Staff member's own edit requests + the rest of the team's, newest first
  const teamAttendanceList = [
    ...records.filter((r) => r.editRequested).map((r) => ({ ...r, staffCode: r.staffCode ?? ATTENDANCE_STAFF_CODE })),
    ...teamAttendanceRequests,
  ].sort((a, b) => b.date.localeCompare(a.date));
  // Regular (non-edit) days for the team: John's own recent days + the rest of the team
  const myCycleRecords = records.filter((r) => r.date >= TEAM_HISTORY.from && r.date <= TEAM_HISTORY.to);
  const teamDailyAttendance = [
    ...myCycleRecords.filter((r) => !r.editRequested).map((r) => ({ ...r, staffCode: r.staffCode ?? ATTENDANCE_STAFF_CODE })),
    // Days of the cycle not yet in John's own records
    ...generateMemberDays(
      { staffName: CURRENT_STAFF.staffName, staffCode: ATTENDANCE_STAFF_CODE, workMode: 'Office', branch: 'Gota - Ahmedabad' },
      0,
      new Set(myCycleRecords.map((r) => r.date))
    ),
    ...TEAM_DAILY_ATTENDANCE_SEED,
  ];

  // Active Sheets & Dedicated Views
  const [selectedPunchRecord, setSelectedPunchRecord] = useState<AttendanceRecord | null>(null);
  const [selectedEditRecord, setSelectedEditRecord] = useState<AttendanceRecord | null>(null);
  const [applyingLeaveRecord, setApplyingLeaveRecord] = useState<AttendanceRecord | null>(null);
  const [selectedWFORecord, setSelectedWFORecord] = useState<WFORecord | null>(null);
  const [editingWFORecordFromDetails, setEditingWFORecordFromDetails] = useState<WFORecord | null>(null);
  // WFO Days: one shared list so the manager's decisions reflect on the staff side
  const [wfoRecords, setWfoRecords] = useState<WFORecord[]>([...INITIAL_WFO_RECORDS, ...TEAM_WFO_RECORDS_SEED]);
  const [wfoTab, setWfoTab] = useState<'mine' | 'team'>('team');
  const myWFORecords = wfoRecords.filter((r) => r.staffName === resignationUser.staffName);
  const teamWFOList = wfoRecords.filter((r) => WFO_TEAM.includes(r.staffName));
  const submitWFO = (month: string, year: number, days: number, idToEdit?: string) => {
    // Guard: never create a second request for a month that already has one
    const duplicate = myWFORecords.some((r) => r.month === month && r.year === year && r.id !== idToEdit && r.status !== 'Rejected');
    if (duplicate) return;
    const fields = { month, year, days, monthYear: `${month} ${year}`, status: 'Pending' as const, review: undefined };
    if (idToEdit) {
      setWfoRecords((prev) => prev.map((r) => (r.id === idToEdit ? { ...r, ...fields } : r)));
      setSelectedWFORecord((sel) => (sel?.id === idToEdit ? { ...sel, ...fields } : sel));
    } else {
      setWfoRecords((prev) => [
        {
          ...fields,
          id: `wfo-${year}-${month.toLowerCase().slice(0, 3)}-${Date.now()}`,
          staffName: resignationUser.staffName,
          staffCode: resignationUser.staffCode,
          submittedAt: 'Just now',
        },
        ...prev,
      ]);
    }
    if (!isManager) {
      pushNotification('Manager', {
        category: 'WFO Days',
        title: `WFO days ${idToEdit ? 'updated' : 'submitted'} by ${resignationUser.staffName}`,
        body: `${month} ${year} · ${days} days (${formatWFOINR(wfoAllowanceFor(days))}). Review it in Team's WFO Days.`,
        link: 'wfo',
        actionRequired: true,
      });
    }
  };
  const reviewWFO = (id: string, decision: WFODecision, comment: string) => {
    const rec = wfoRecords.find((r) => r.id === id);
    setWfoRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: decision, review: { by: WFO_MANAGER, comment, on: toISODate(new Date()) } } : r))
    );
    showToast(decision === 'Approved' ? 'WFO days approved.' : 'WFO days rejected.');
    if (rec?.staffName === CURRENT_STAFF.staffName) {
      pushNotification('Staff', {
        category: 'WFO Days',
        title: `Your WFO days for ${rec.monthYear} were ${decision.toLowerCase()}`,
        body: comment ? `${WFO_MANAGER}: “${comment}”` : `${rec.days} days · reviewed by ${WFO_MANAGER}.`,
        link: 'wfo',
      });
    }
  };
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [isKPISummaryOpen, setIsKPISummaryOpen] = useState(false);

  // Filter criteria
  const [activeFilterStatus, setActiveFilterStatus] = useState<string>('All');
  const [activeWorkMode, setActiveWorkMode] = useState<string>('Office');
  // Default range follows the real date: the 26th → today
  const [attendanceRange, setAttendanceRange] = useState(() => currentAttendanceCycle());
  const resetAttendanceRange = () => {
    setAttendanceRange(currentAttendanceCycle());
    setActiveFilterStatus('All');
  };
  // KPIs count the days inside the selected range
  const kpis: AttendanceKPIsType = kpisFrom(
    records.filter((r) => r.date >= toDateKey(attendanceRange.from) && r.date <= toDateKey(attendanceRange.to))
  );
  const rangeLabel = `${attendanceRange.from.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${attendanceRange.to.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

  // Toast message
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleUploadLeaveDocument = (id: string, fileName: string) => {
    setMyLeaveRequests((prev) => prev.map((r) => (r.id === id ? { ...r, attachmentName: fileName } : r)));
    setSelectedLeave((prev) => (prev?.id === id ? { ...prev, attachmentName: fileName } : prev));
    showToast('Document uploaded.');
  };

  const handleCancelLeave = (id: string) => {
    setMyLeaveRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Rejected' as const } : r))
    );
    setSelectedLeave((prev) => (prev?.id === id ? null : prev));
    showToast('Leave request cancelled.');
  };

  const reviewLeaves = (ids: string[], decision: LeaveDecision, comment: string) => {
    const reviewedAt = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    const idSet = new Set(ids);
    const apply = (list: LeaveRequest[]) =>
      list.map((r) =>
        idSet.has(r.id) ? { ...r, status: decision, managerComment: comment || undefined, reviewedAt } : r
      );
    // Rejected PTO goes back to the staff member's balance
    const refunded = leaveRequests
      .filter((r) => idSet.has(r.id) && decision === 'Rejected' && r.type === 'PTO')
      .reduce((n, r) => n + r.daysCount, 0);
    if (refunded) setLeaveBalance((b) => ({ ...b, ptoAvailable: Math.min(b.ptoTotal, b.ptoAvailable + refunded) }));
    setLeaveRequests(apply);
    setTeamLeaveRequests(apply);
    const verb = decision === 'Approved' ? 'approved' : 'rejected';
    leaveRequests
      .filter((x) => idSet.has(x.id))
      .forEach((x) =>
        pushNotification('Staff', {
          category: 'Leaves',
          title: `Leave ${verb}`,
          body: `Your leave for ${x.dateRange} was ${verb} by ${ATTENDANCE_REVIEWER}${comment ? ` — “${comment}”` : '.'}`,
          link: 'leaves',
        })
      );
    showToast(ids.length === 1 ? `Leave request ${verb}.` : `${ids.length} leave requests ${verb}.`);
  };

  const myFlexRequests = isManager ? managerFlexRequests : flexRequests;
  const setMyFlexRequests = isManager ? setManagerFlexRequests : setFlexRequests;
  // Staff member's requests + the rest of the team's: pending first, then newest
  const teamFlexList = [...flexRequests, ...teamFlexRequests].sort((a, b) =>
    a.status === 'Pending' && b.status !== 'Pending'
      ? -1
      : b.status === 'Pending' && a.status !== 'Pending'
        ? 1
        : b.submittedAt.localeCompare(a.submittedAt)
  );

  const threadNote = (author: string, role: 'Staff' | 'Manager' | 'System', text: string) => ({
    id: `fc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    author,
    role,
    text,
    createdAt: new Date().toISOString(),
  });

  // Applies a change to whichever list holds the request (staff, team or manager's own)
  const updateFlex = (id: string, change: (r: FlexRequest) => FlexRequest) => {
    const apply = (list: FlexRequest[]) => list.map((r) => (r.id === id ? change(r) : r));
    setFlexRequests(apply);
    setTeamFlexRequests(apply);
    setManagerFlexRequests(apply);
  };

  // Prototype stand-in for the IT team: ~3.5s after a request is approved, IT marks its review done
  const IT_REVIEW_DELAY_MS = 3500;
  const itReviewTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  // Requests already Approved in the demo data when the app loads are left alone; otherwise every refresh
  // would fire "IT review done" toasts a few seconds later (even on the sign-in page)
  const approvedAtLoad = useRef<Set<string> | null>(null);
  useEffect(() => {
    const approved = [...flexRequests, ...teamFlexRequests, ...managerFlexRequests].filter((r) => r.status === 'Approved');
    if (!approvedAtLoad.current) approvedAtLoad.current = new Set(approved.map((r) => r.id));
    approved.forEach((req) => {
      if (itReviewTimers.current.has(req.id) || approvedAtLoad.current!.has(req.id)) return;
      const timer = setTimeout(() => {
        itReviewTimers.current.delete(req.id);
        const itReviewedAt = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
        updateFlex(req.id, (r) =>
          r.status !== 'Approved'
            ? r
            : {
                ...r,
                status: 'IT Review Done',
                itReviewedBy: 'IT Support',
                itReviewedAt,
                comments: [
                  ...(r.comments ?? []),
                  threadNote(
                    'System',
                    'System',
                    r.wfh && Object.keys(r.wfh.assets).length ? 'IT review done — assets will be dispatched to the delivery address' : 'IT review done'
                  ),
                ],
              }
        );
        showToast(`IT review done for ${req.staffName.split(' ')[0]}'s ${req.type} request.`);
        if (req.staffName === CURRENT_STAFF.staffName) {
          pushNotification('Staff', {
            category: 'Work Timing',
            title: `IT review done for your ${req.type} request`,
            body: req.wfh && Object.keys(req.wfh.assets).length
              ? 'Your assets will be dispatched to the delivery address. The signed agreement is ready to view.'
              : 'Everything is set up. The arrangement is now active.',
            link: 'work-timing',
          });
        }
      }, IT_REVIEW_DELAY_MS);
      itReviewTimers.current.set(req.id, timer);
    });
    // updateFlex / threadNote / showToast are stable enough for this demo timer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flexRequests, teamFlexRequests, managerFlexRequests]);
  useEffect(() => {
    const timers = itReviewTimers.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      // Forget them too, so a remount (e.g. React StrictMode in dev) schedules them again
      timers.clear();
    };
  }, []);

  const commentOnFlex = (id: string, text: string) =>
    updateFlex(id, (r) => ({
      ...r,
      comments: [...(r.comments ?? []), threadNote(resignationUser.staffName, isManager ? 'Manager' : 'Staff', text)],
    }));

  // Manager decision on flexibility requests → reflected on the staff member's list
  const reviewFlex = (ids: string[], decision: FlexDecision, comment: string) => {
    const reviewedAt = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    const idSet = new Set(ids);
    const apply = (list: FlexRequest[]) =>
      list.map((r) =>
        idSet.has(r.id)
          ? {
              ...r,
              status: decision,
              managerComment: comment || undefined,
              reviewedBy: ATTENDANCE_REVIEWER,
              reviewedAt,
              comments: [
                ...(r.comments ?? []),
                threadNote('System', 'System', `${decision} by ${ATTENDANCE_REVIEWER}${comment ? `: “${comment}”` : ''}`),
              ],
            }
          : r
      );
    setFlexRequests(apply);
    setTeamFlexRequests(apply);
    const verb = decision === 'Approved' ? 'approved' : 'rejected';
    flexRequests
      .filter((x) => idSet.has(x.id))
      .forEach((x) =>
        pushNotification('Staff', {
          category: 'Work Timing',
          title: `${x.type} request ${verb}`,
          body: comment ? `${ATTENDANCE_REVIEWER}: “${comment}”` : `Reviewed by ${ATTENDANCE_REVIEWER}.`,
          link: 'work-timing',
        })
      );
    showToast(ids.length === 1 ? `Request ${verb}.` : `${ids.length} requests ${verb}.`);
  };

  // Staff member's OT request + the rest of the team's (view-only for the manager), newest first
  const teamOTList = [...staffOTRequests, ...teamOTRequests].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  // Submit Request Edit
  const handleSubmitEdit = (
    recordId: string,
    officeTime: string,
    workingTime: string,
    reason: string,
    note?: string
  ) => {
    setRecords((prev) =>
      prev.map((rec) => {
        if (rec.id === recordId) {
          return {
            ...rec,
            reqOfficeHrs: officeTime,
            reqWorkHrs: workingTime,
            editRequested: true,
            editStatus: 'pending' as const,
            editReason: reason,
            editNote: note,
            editRequestedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
            staffCode: ATTENDANCE_STAFF_CODE,
          };
        }
        return rec;
      })
    );
    showToast('Attendance edit request submitted successfully.');
    const rec = records.find((x) => x.id === recordId);
    pushNotification('Manager', {
      category: 'Attendance',
      title: `Attendance edit request from ${CURRENT_STAFF.staffName}`,
      body: `${rec?.dateFormatted ?? ''} · ${reason}${note ? ` — “${note}”` : ''}`,
      link: 'attendance',
      actionRequired: true,
    });
  };

  // Submit Apply Leave
  const handleSubmitLeave = (
    recordId: string,
    data: { reason: string; duration: LeaveDurationType; description: string; attachmentName?: string }
  ) => {
    const label = `${data.reason} · ${data.duration}`;
    setRecords((prev) => prev.map((rec) => (rec.id === recordId ? { ...rec, leaveApplied: true, leaveType: label } : rec)));
    showToast(`Leave request submitted: ${label}.`);
  };

  // Filter records
  const filteredRecords = records
    .filter((rec) => {
      if (rec.date < toDateKey(attendanceRange.from) || rec.date > toDateKey(attendanceRange.to)) return false;
      if (activeFilterStatus === 'All') return true;
      if (activeFilterStatus === 'Full Day' && rec.status === 'full_day') return true;
      if (activeFilterStatus === 'Half Day' && rec.status === 'half_day') return true;
      if (activeFilterStatus === 'Absent' && rec.status === 'absent') return true;
      if (activeFilterStatus === 'WO' && rec.status === 'weekly_off') return true;
      return false;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  // Which screen is showing (mirrors the render chain below) and how deep it sits, for the slide transition
  const trainingMe: TrainingPerson = isManager
    ? { staffName: REPORTING_MANAGER, staffCode: 'A01120', reportingManager: 'Priya Nair', branch: TRAINING_BRANCH }
    : { staffName: CURRENT_STAFF.staffName, staffCode: CURRENT_STAFF.staffCode, reportingManager: REPORTING_MANAGER, branch: TRAINING_BRANCH };
  // Staff logins have no Team tab
  const trainingTab: TrainingScope = !isManager && trainingScope === 'team' ? 'my' : trainingScope;
  const needTab: NeedScope = !isManager && needScope === 'team' ? 'my' : needScope;
  const editingNeed = needForm?.editId ? trainingNeeds.find((n) => n.id === needForm.editId) : undefined;
  const editingTraining = trainingForm?.editId ? trainingRequests.find((r) => r.id === trainingForm.editId) : undefined;

  const editingMember = moreModule === 'my-team' ? myTeam.find((m) => m.staffCode === editingMemberCode) ?? null : null;
  // The signed-in manager is in their own team list; their edits go to My Profile
  const isSelf = (m: TeamMemberRecord) => m.staffCode === myProfile.values.employeeId;
  const memberProfile = (m: TeamMemberRecord) =>
    isSelf(m) ? myProfile : teamProfiles[m.staffCode] ?? profileForMember(m, MY_PROFILE_SEED);

  const screen = ((): { key: string; depth: number } => {
    if (isNotificationsOpen) return { key: 'notifications', depth: 1 };
    if (isProfileOpen) {
      if (!profileModule) return { key: 'profile', depth: 1 };
      const inForm =
        (profileModule === 'Staff Review' && isEvaluating) ||
        (profileModule === 'Tickets' && isCreatingTicket) ||
        (profileModule === 'Resignation' && isApplyingResignation) ||
        (profileModule === 'Adv. Salary & EV Loan' && Boolean(advanceFormFor)) ||
        (profileModule === 'Cab Request' && Boolean(cabFormFor));
      return { key: `profile/${profileModule}${inForm ? '/form' : ''}`, depth: inForm ? 3 : 2 };
    }
    if (celebrationsTab) return { key: 'celebrations', depth: 1 };
    if (appTab === 'more' && moreModule === 'recognitions') return { key: 'more/recognitions', depth: 1 };
    if (appTab === 'more' && moreModule === 'policies') return { key: 'more/policies', depth: 1 };
    if (appTab === 'more' && moreModule === 'salary-structure-declaration') return { key: 'more/salary-structure', depth: 1 };
    if (appTab === 'more' && moreModule === 'expense-reimbursement') return { key: 'more/expense-reimbursement', depth: 1 };
    if (appTab === 'more' && moreModule === 'training-request') {
      return { key: `more/training-request${trainingForm ? '/form' : ''}`, depth: trainingForm ? 2 : 1 };
    }
    if (appTab === 'more' && moreModule === 'training-need') {
      return { key: `more/training-need${needForm ? '/form' : ''}`, depth: needForm ? 2 : 1 };
    }
    if (appTab === 'more' && moreModule === 'my-team') {
      return { key: `more/my-team${editingMember ? '/profile' : ''}`, depth: editingMember ? 2 : 1 };
    }
    if (appTab === 'more' && moreModule === 'company-feed') {
      return { key: `more/company-feed${openFeedPost ? '/post' : ''}`, depth: openFeedPost ? 2 : 1 };
    }
    if (appTab === 'more' && (moreModule === 'work-timing' || moreModule === 'ot-request')) {
      const inForm = moreModule === 'work-timing' ? isRequestingFlex || Boolean(editingFlex) : isAddingOT;
      return { key: `more/${moreModule}${inForm ? '/form' : ''}`, depth: inForm ? 2 : 1 };
    }
    if (appTab !== 'attendance') return { key: appTab, depth: 0 };
    if (editingLeave) return { key: 'attendance/edit-leave', depth: 2 };
    if (isApplyingLeaveOpen) return { key: 'attendance/apply-leave', depth: 2 };
    if (reviewingLeave) return { key: 'attendance/team-leave', depth: 1 };
    if (selectedLeave) return { key: 'attendance/leave', depth: 1 };
    if (applyingLeaveRecord) return { key: 'attendance/apply-for-day', depth: 1 };
    if (selectedWFORecord) return { key: 'attendance/wfo', depth: 1 };
    return { key: 'attendance', depth: 0 };
  })();

  return (
    <div className={`flex flex-col antialiased ${isPhone ? 'h-dvh bg-[#F8FAFC] overflow-hidden' : 'min-h-screen bg-slate-900 text-slate-100'}`}>
      {/* Top Studio Control Bar (desktop only; on a phone the app fills the screen) */}
      <header className={`h-13 border-b border-slate-800 bg-slate-950/80 px-5 flex items-center justify-between z-30 select-none ${isPhone ? 'hidden' : ''}`}>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-[#2F68FE] flex items-center justify-center text-white font-bold text-xs shadow-xs">
            {product === 'HRMS' ? 'HR' : 'MC'}
          </div>
          <div>
            <span className="font-semibold text-xs tracking-tight text-white">
              {product === 'HRMS' ? 'MYCPE ONE HRMS 24*7' : product === 'MyCPE' ? 'MyCPE' : 'MYCPE ONE'}
            </span>
            {product === 'HRMS' && (
              <span className="text-[11px] text-slate-400 ml-2">
                Attendance &amp; Leaves
              </span>
            )}
          </div>
        </div>

        {/* Device Controls */}
        <div className="flex items-center gap-2">
          {/* Quick Fill: fills the blank fields of the form on screen (both products) */}
          {product && (
            <button
              type="button"
              onClick={() => {
                if (runQuickFill()) return setNothingToFill(false);
                setNothingToFill(true);
                setTimeout(() => setNothingToFill(false), 1800);
              }}
              className="h-7.5 w-32 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 active:bg-slate-700 flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer"
            >
              {!nothingToFill && <Wand2 className="w-3.5 h-3.5" />}
              {nothingToFill ? 'No form here' : 'Quick Fill'}
            </button>
          )}

          {/* Product Selector: HRMS or MyCPE */}
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
            {APP_PRODUCTS.map((p) => (
              <button
                key={p}
                onClick={() => switchProduct(p)}
                className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                  product === p ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-400 active:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Keyboard: with it, focusing a text box slides up a phone keyboard, as on a real phone */}
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700" role="radiogroup" aria-label="Keyboard">
            <span className="pl-2 pr-1.5 text-xs text-slate-400">Keyboard</span>
            {[
              { on: true, label: 'With' },
              { on: false, label: 'Without' },
            ].map((k) => (
              <button
                key={k.label}
                type="button"
                role="radio"
                aria-checked={keyboard === k.on}
                onClick={() => setKeyboard(k.on)}
                className={`h-6.5 px-2.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${keyboard === k.on ? 'bg-indigo-500 text-white' : 'text-slate-300'}`}
              >
                {k.label}
              </button>
            ))}
          </div>

          {/* MyCPE demo: compare text box designs */}
          {product === 'MyCPE' && (
            <label className="h-7.5 pl-2.5 rounded-lg bg-slate-800 border border-slate-700 flex items-center gap-1.5 text-xs text-slate-400">
              Text box
              <select
                value={mycpeFields}
                onChange={(e) => setMycpeFields(e.target.value as McFieldStyle)}
                className="h-full pr-1.5 rounded-r-lg bg-slate-800 text-xs font-medium text-white cursor-pointer focus:outline-hidden"
              >
                {MC_FIELD_STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* MyCPE Insights: show its loading, error and empty states (only while an Insights screen is showing) */}
          {product === 'MyCPE' && insightsOnScreen && (
            <label className="h-7.5 pl-2.5 rounded-lg bg-slate-800 border border-slate-700 flex items-center gap-1.5 text-xs text-slate-400">
              Insights
              <select
                value={insightsDemo}
                onChange={(e) => {
                  const d = e.target.value as InsightsDemo;
                  setInsightsDemoState(d);
                  setInsightsDemo(d);
                }}
                className="h-full pr-1.5 rounded-r-lg bg-slate-800 text-xs font-medium text-white cursor-pointer focus:outline-hidden"
              >
                {INSIGHTS_DEMOS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {/* MyCPE user: Subscriber / Non Subscriber */}
          {product === 'MyCPE' && (
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
              {MYCPE_USER_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setMycpeUser(t)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                    mycpeUser === t ? 'bg-mc-primary text-white shadow-xs' : 'text-slate-400 active:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {/* MyCPE account: Guest User / New Sign Up / Existing User (opens Home as that account, no sign-out needed) */}
          {product === 'MyCPE' && (
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
              {MYCPE_ACCOUNT_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setMycpeAccount(t)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                    mycpeAccount === t ? 'bg-mc-primary text-white shadow-xs' : 'text-slate-400 active:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {/* User Role Selector (HRMS only) */}
          {product === 'HRMS' && (
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700">
            {USER_ROLES.map((role) => (
              <button
                key={role}
                onClick={() => {
                  if (role === userRole) return;
                  setUserRole(role);
                  showToast(`Logged in as ${role}`);
                }}
                className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                  userRole === role
                    ? 'bg-[#2F68FE] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
          )}

          {/* Log out: replays splash + login flow */}
          {product === 'HRMS' && isLoggedIn && (
            <button
              onClick={() => {
                setIsProfileOpen(false);
                setIsLoggedIn(false);
              }}
              className="h-7 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 text-xs font-medium transition-colors"
              title="Log out"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log out
            </button>
          )}

          {/* MyCPE: start again from the splash screen */}
          {product === 'MyCPE' && (
            <button
              onClick={() => {
                // Start over: forget the MyCPE screen kept for reloads
                clearSession('mc.app');
                setMycpeRun((n) => n + 1);
              }}
              className="w-7 h-7 rounded-lg bg-slate-800 active:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
              title="Restart MyCPE"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Reset Demo Data Button (HRMS) */}
          {product === 'HRMS' && (
          <button
            onClick={() => {
              setRecords(ALL_ATTENDANCE_RECORDS);
              resetAttendanceRange();
              setActiveFilterStatus('All');
              showToast('Demo data reset to initial screenshot state.');
            }}
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs transition-colors"
            title="Reset Data"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          )}

          {/* Zoom / Scale */}
          <div className="flex items-center gap-1 pl-2 border-l border-slate-800">
            <button
              onClick={() => setScale(Math.max(75, scale - 10))}
              className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs font-mono"
            >
              -
            </button>
            <span className="text-xs font-mono text-slate-400 w-9 text-center">
              {scale}%
            </span>
            <button
              onClick={() => setScale(Math.min(200, scale + 10))}
              className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-xs font-mono"
            >
              +
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Canvas */}
      <main className={`flex-1 flex relative ${isPhone ? 'min-h-0' : 'p-4 overflow-auto bg-slate-900'}`}>
        {/* Toast Notification */}
        {toastMessage && product === 'HRMS' && (
          <div className="absolute inset-x-0 top-6 z-50 flex justify-center pointer-events-none">
          <div className="animate-in fade-in slide-in-from-top-3 duration-300">
            <div className="bg-[#1E293B] text-white px-4 py-2.5 rounded-xl border border-slate-700 shadow-xl flex items-center gap-2 text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          </div>
          </div>
        )}

        {/* zoom (not transform) so the enlarged device takes real space and the canvas can scroll to all of it */}
        <div className={isPhone ? 'w-full' : 'm-auto shrink-0'} style={isPhone ? undefined : { zoom: scale / 100 }}>
          <ProductProvider value={{ product, onSwitchProduct: switchProduct }}>
          <BottomSheetProvider>
            <MobileDeviceFrame
              bare={isPhone}
              immersive={product === 'MyCPE'}
              activeDevice={device}
              showThumbZoneOverlay={showThumbZones}
              showTouchHitboxOverlay={showHitboxes}
              keyboard={keyboard}
            >
              {/* MyCPE is its own app — nothing shared with HRMS. Client (HRMS) is its own app too, with no link to the Staff / Manager flows */}
              {product === null ? (
                <ProductChooser />
              ) : product === 'MyCPE' ? (
                <McFieldStyleProvider value={mycpeFields}>
                  <McSessionStyleProvider value={mycpeSessions}>
                    <MyCpeApp key={mycpeRun} userType={mycpeUser} onUserTypeChange={setMycpeUser} accountType={mycpeAccount} onAccountTypeChange={setMycpeAccount} isPhone={isPhone} />
                  </McSessionStyleProvider>
                </McFieldStyleProvider>
              ) : userRole === 'Client' && clientSignedOut ? (
                <AuthFlow onAuthenticated={() => setClientSignedOut(false)} />
              ) : userRole === 'Client' ? (
                <ClientApp onLogout={() => setClientSignedOut(true)} onSwitchRole={isPhone ? switchRole : undefined} />
              ) : !isLoggedIn ? (
                <AuthFlow
                  onAuthenticated={() => {
                    setIsLoggedIn(true);
                    setAppTab('home');
                    setCelebrationsTab(null);
                    showToast(`Signed in as ${userRole}`);
                  }}
                />
              ) : (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <AppHeader
                    fullName="John Smith"
                    profilePhoto={profilePhoto}
                    unreadNotifications={unreadNotifications}
                    onOpenNotifications={() => setIsNotificationsOpen(true)}
                    onOpenMenu={() => setIsMenuOpen(true)}
                    onGoHome={() => handleAppTabChange('home')}
                    onOpenProfile={() => {
                      setIsNotificationsOpen(false);
                      setProfileModule(null);
                      setIsProfileOpen(true);
                    }}
                  />
                  <SideDrawer
                    isOpen={isMenuOpen}
                    onClose={() => setIsMenuOpen(false)}
                    role={userRole}
                    fullName={resignationUser.staffName}
                    subtitle={`${resignationUser.designation} · ${resignationUser.staffCode}`}
                    profilePhoto={isManager ? null : profilePhoto}
                    activeModuleId={
                      appTab === 'more' && moreModule
                        ? moreModule
                        : isProfileOpen && profileModule
                          ? profileModule
                          : appTab === 'attendance'
                            ? activeModuleTab
                            : null
                    }
                    version={APP_VERSION}
                    onSwitchRole={isPhone ? switchRole : undefined}
                    onOpenModule={openFromDrawer}
                    onOpenProfile={() => {
                      setIsMenuOpen(false);
                      setIsNotificationsOpen(false);
                      setProfileModule(null);
                      setIsProfileOpen(true);
                    }}
                    onLogout={() => {
                      setIsMenuOpen(false);
                      setIsProfileOpen(false);
                      setIsLoggedIn(false);
                    }}
                  />
              <ScreenTransition screenKey={screen.key} depth={screen.depth}>
              {isNotificationsOpen ? (
                <NotificationsView
                  notifications={myNotifications}
                  onBack={() => setIsNotificationsOpen(false)}
                  onOpen={openNotification}
                  onMarkAllRead={() => setMyNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
                />
              ) : isProfileOpen && profileModule === 'My Profile' ? (
                <MyProfileView
                  onDirtyChange={(d) => (profileDirtyRef.current = d)}
                  // Managers also see how many people report to them (Team Members)
                  profile={isManager ? { ...myProfile, values: { ...myProfile.values, teamMembers: String(myTeam.length) } } : myProfile}
                  photoUrl={profilePhoto}
                  startEditing={myProfileStartEditing}
                  onBack={() => setProfileModule(null)}
                  onNotify={showToast}
                  onSave={(next) => {
                    // Team Members is derived for managers, never stored
                    const { teamMembers: _derived, ...values } = next.values;
                    setMyProfile({ ...next, values });
                    showToast('Profile updated.');
                  }}
                />
              ) : isProfileOpen && profileModule === 'Staff Review' && isEvaluating ? (
                <AnnualReviewView
                  cycles={reviewCycles}
                  onBack={() => setIsEvaluating(false)}
                  onSaveDraft={(id, form) => {
                    setReviewCycles((prev) => prev.map((c) => (c.id === id ? { ...c, form } : c)));
                    showToast('Draft saved. You can finish it later.');
                  }}
                  onSubmit={(id, form) => {
                    setReviewCycles((prev) =>
                      prev.map((c) => (c.id === id ? { ...c, form, status: 'Submitted', submittedOn: toISODate(new Date()) } : c))
                    );
                    setIsEvaluating(false);
                    showToast('Annual review submitted.');
                  }}
                />
              ) : isProfileOpen && profileModule === 'Staff Review' ? (
                <StaffReviewView
                  onBack={closeProfileModule}
                  onStartEvaluation={() => setIsEvaluating(true)}
                  evaluationSubmitted={!reviewCycles.some((c) => c.status === 'Open')}
                />
              ) : isProfileOpen && profileModule === 'Relevant Contacts' ? (
                <RelevantContactsView onBack={closeProfileModule} onToast={showToast} />
              ) : isProfileOpen && profileModule === 'VOIP Directory' ? (
                <VoipDirectoryView
                  firstName={resignationUser.staffName.split(' ')[0]}
                  onBack={closeProfileModule}
                  onToast={showToast}
                />
              ) : isProfileOpen && profileModule === 'Asset' ? (
                <AssetsView
                  key={userRole}
                  firstName={resignationUser.staffName.split(' ')[0]}
                  assets={assets.filter((a) => a.staffName === resignationUser.staffName)}
                  onBack={closeProfileModule}
                  onRequestReturn={requestAssetReturn}
                  team={isManager ? { assets: assets.filter((a) => TEAM_ASSET_MEMBERS.includes(a.staffName)) } : undefined}
                />
              ) : isProfileOpen && profileModule === 'Cab Request' && cabFormFor ? (
                <CabRequestFormView
                  key={cabFormFor}
                  requests={cabRequests.filter((r) => r.staffName === resignationUser.staffName)}
                  initial={cabRequests.find((r) => r.id === cabFormFor)}
                  onBack={() => setCabFormFor(null)}
                  onSubmit={submitCabRequest}
                />
              ) : isProfileOpen && profileModule === 'Cab Request' ? (
                <CabRequestView
                  key={userRole}
                  firstName={resignationUser.staffName.split(' ')[0]}
                  requests={cabRequests.filter((r) => r.staffName === resignationUser.staffName)}
                  onBack={closeProfileModule}
                  onNew={() => setCabFormFor('new')}
                  onEdit={(id) => setCabFormFor(id)}
                  onCancel={(id) => closeCabRequest(id, 'cancel')}
                  onStop={(id) => closeCabRequest(id, 'stop')}
                  submitted={cabSubmitted}
                  onDismissSubmitted={() => setCabSubmitted(false)}
                  team={
                    isManager
                      ? { requests: cabRequests.filter((r) => CAB_TEAM.includes(r.staffName)), onReview: reviewCabRequest }
                      : undefined
                  }
                />
              ) : isProfileOpen && profileModule === 'Adv. Salary & EV Loan' && advanceFormFor ? (
                <AdvanceRequestView
                  key={advanceFormFor}
                  requests={myAdvanceRequests}
                  initial={advanceRequests.find((r) => r.id === advanceFormFor)}
                  onBack={() => setAdvanceFormFor(null)}
                  onOpenGuidelines={() => setAdvanceGuideOpen(true)}
                  onSubmit={submitAdvance}
                />
              ) : isProfileOpen && profileModule === 'Adv. Salary & EV Loan' ? (
                <AdvanceSalaryView
                  key={userRole}
                  firstName={resignationUser.staffName.split(' ')[0]}
                  currentUser={resignationUser.staffName}
                  requests={myAdvanceRequests}
                  onBack={closeProfileModule}
                  onOpenGuidelines={() => setAdvanceGuideOpen(true)}
                  onRaise={() => setAdvanceFormFor('new')}
                  onEdit={(id) => setAdvanceFormFor(id)}
                  onWithdraw={(id) => {
                    setAdvanceRequests((prev) =>
                      prev.map((r) =>
                        r.id === id
                          ? {
                              ...r,
                              status: 'Withdrawn',
                              comments: [
                                ...r.comments,
                                {
                                  id: `c-${Date.now()}`,
                                  author: 'System',
                                  role: 'System',
                                  text: `Request withdrawn by ${resignationUser.staffName}.`,
                                  createdAt: new Date().toISOString(),
                                },
                              ],
                            }
                          : r
                      )
                    );
                    showToast('Request withdrawn.');
                  }}
                  onComment={(id, text) =>
                    setAdvanceRequests((prev) =>
                      prev.map((r) =>
                        r.id === id
                          ? {
                              ...r,
                              comments: [
                                ...r.comments,
                                {
                                  id: `c-${Date.now()}`,
                                  author: resignationUser.staffName,
                                  // A manager commenting on a team member's request speaks as the manager
                                  role: isManager ? 'Manager' : 'Staff',
                                  text,
                                  createdAt: new Date().toISOString(),
                                },
                              ],
                            }
                          : r
                      )
                    )
                  }
                  submittedType={advanceSubmittedType}
                  onDismissSubmitted={() => setAdvanceSubmittedType(null)}
                  team={
                    isManager
                      ? { requests: advanceRequests.filter((r) => ADVANCE_TEAM.includes(r.staffName)), onReview: reviewAdvance }
                      : undefined
                  }
                />
              ) : isProfileOpen && profileModule === 'Tickets' && isCreatingTicket ? (
                <CreateTicketView onBack={() => setIsCreatingTicket(false)} onSubmit={createTicket} />
              ) : isProfileOpen && profileModule === 'Tickets' ? (
                <TicketsView
                  key={userRole}
                  firstName={resignationUser.staffName.split(' ')[0]}
                  currentUser={resignationUser.staffName}
                  tickets={myTickets}
                  teamTickets={isManager ? teamTicketList : undefined}
                  onBack={closeProfileModule}
                  onCreate={() => setIsCreatingTicket(true)}
                  onComment={commentOnTicket}
                  onReopen={reopenTicket}
                />
              ) : isProfileOpen && profileModule === 'Resignation' && isApplyingResignation ? (
                <ApplyResignationView
                  employeeName={resignationUser.staffName}
                  onBack={() => setIsApplyingResignation(false)}
                  onSubmit={submitResignation}
                />
              ) : isProfileOpen && profileModule === 'Resignation' ? (
                <ResignationView
                  key={userRole}
                  firstName={resignationUser.staffName.split(' ')[0]}
                  records={myResignations}
                  onBack={closeProfileModule}
                  onApply={() => setIsApplyingResignation(true)}
                  team={
                    isManager
                      ? {
                          // Staff member's own submissions + the rest of the team, newest first
                          records: [...resignations, ...teamResignations].sort((a, b) =>
                            b.resignationDate.localeCompare(a.resignationDate)
                          ),
                          onReview: reviewResignation,
                        }
                      : undefined
                  }
                  onWithdraw={(id, reason) => {
                    setMyResignations((prev) =>
                      prev.map((r) =>
                        r.id === id
                          ? { ...r, status: 'Withdrawn', withdrawReason: reason, withdrawnAt: toISODate(new Date()) }
                          : r
                      )
                    );
                    showToast('Resignation withdrawn.');
                  }}
                />
              ) : isProfileOpen ? (
                <ProfileView
                  name="John Smith"
                  email="john.smith@my-cpe.com"
                  role="Lead Designer"
                  branch="Ahmedabad - Gota Branch"
                  employeeId="A03780"
                  onBack={() => setIsProfileOpen(false)}
                  onLogout={() => {
                    setIsProfileOpen(false);
                    setProfileModule(null);
                    setIsLoggedIn(false);
                  }}
                  onOpenItem={(label) => {
                    setProfileModuleFromApp(false);
                    if (label === 'My Profile' || label === 'Edit Profile') {
                      setMyProfileStartEditing(label === 'Edit Profile');
                      setProfileModule('My Profile');
                    } else if (label === 'Staff Review') {
                      setIsEvaluating(false);
                      setProfileModule('Staff Review');
                    } else if (label === 'Adv. Salary & EV Loan') {
                      setAdvanceFormFor(null);
                      setProfileModule(label);
                    } else if (label === 'Cab Request') {
                      setCabFormFor(null);
                      setProfileModule(label);
                    } else if (
                      label === 'Resignation' ||
                      label === 'Tickets' ||
                      label === 'Relevant Contacts' ||
                      label === 'Asset' ||
                      label === 'VOIP Directory'
                    ) {
                      setIsApplyingResignation(false);
                      setIsCreatingTicket(false);
                      setProfileModule(label);
                    } else {
                      showToast(`${label} is coming soon.`);
                    }
                  }}
                  onPasswordChanged={() => showToast('Password updated successfully.')}
                  photoUrl={profilePhoto}
                  onPhotoChange={(url) => {
                    setProfilePhoto(url);
                    showToast(url ? 'Profile photo updated.' : 'Profile photo removed.');
                  }}
                />
              ) : celebrationsTab ? (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <CelebrationsView
                    key={celebrationsTab}
                    initialTab={celebrationsTab}
                    birthdays={BIRTHDAYS}
                    anniversaries={ANNIVERSARIES}
                    upcomingHolidays={upcomingHolidays}
                    holidaysNext30Days={holidaysNext30Days}
                    onBack={() => setCelebrationsTab(null)}
                  />
                </div>
              ) : appTab === 'home' ? (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <HomeDashboard
                    userName="John"
                    todaysBirthdays={BIRTHDAYS.filter((b) => b.inDays === 0)}
                    upcomingHolidayCount={holidaysNext30Days}
                    onOpenAttendance={() => handleAppTabChange('attendance')}
                    onOpenCelebrations={(tab) => setCelebrationsTab(tab)}
                    onViewLog={() => setSelectedPunchRecord(records[0] ?? null)}
                    onWish={(person) => setWishTarget({ person, kind: 'birthday' })}
                    onComingSoon={(feature) => {
                      // Dashboard tiles / Action Queue rows → their module (Back returns to Home)
                      const moduleById = (id: string) => MORE_GROUPS.flatMap((g) => g.modules).find((m) => m.id === id);
                      if (feature === 'Staff Review') {
                        setProfileModuleFromApp(true);
                        setIsEvaluating(false);
                        setProfileModule('Staff Review');
                        setIsProfileOpen(true);
                      } else if (feature === 'Open Tickets' || feature === 'IT Tickets') {
                        const tickets = moduleById('Tickets');
                        if (tickets) openFromDrawer(tickets);
                      } else if (feature === 'Pending Approval') {
                        setSelectedLeave(null);
                        setReviewingLeaveId(null);
                        setActiveModuleTab('Leaves');
                        setAppTab('attendance');
                      } else if (feature === 'Assets') {
                        const asset = moduleById('Asset');
                        if (asset) openFromDrawer(asset);
                      } else if (feature === 'Reimbursements') {
                        const reimbursement = moduleById('expense-reimbursement');
                        if (reimbursement) openFromDrawer(reimbursement);
                      } else if (feature === 'Policies Updated') {
                        const policies = moduleById('policies');
                        if (policies) openFromDrawer(policies);
                      } else {
                        showToast(`${feature} is coming soon.`);
                      }
                    }}
                  />
                  <AppBottomNav activeTab="home" onTabChange={handleAppTabChange} />
                </div>
              ) : appTab === 'more' && moreModule === 'work-timing' && (isRequestingFlex || editingFlex) ? (
                <RequestFlexibilityView
                  key={editingFlex?.id ?? 'new'}
                  signerName={resignationUser.staffName}
                  declarant={declarant}
                  initialRequest={editingFlex}
                  onExit={() => {
                    setIsRequestingFlex(false);
                    setEditingFlex(null);
                  }}
                  onSubmit={(req) => {
                    if (editingFlex) {
                      // Replace the whole request; it stays pending until the manager decides
                      const updated: FlexRequest = {
                        ...req,
                        id: editingFlex.id,
                        staffName: editingFlex.staffName,
                        staffCode: editingFlex.staffCode,
                        status: 'Pending',
                        submittedAt: editingFlex.submittedAt,
                        updatedAt: new Date().toISOString(),
                        comments: [
                          ...(editingFlex.comments ?? []),
                          threadNote('System', 'System', `Request updated by ${editingFlex.staffName}`),
                        ],
                      };
                      setMyFlexRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
                      setEditingFlex(null);
                      showToast('Request updated. Your manager will see the latest version.');
                    } else {
                      setMyFlexRequests((prev) => [
                        {
                          ...req,
                          id: `flex-${Date.now()}`,
                          staffName: resignationUser.staffName,
                          staffCode: resignationUser.staffCode,
                          status: 'Pending',
                          submittedAt: new Date().toISOString(),
                        },
                        ...prev,
                      ]);
                      setIsRequestingFlex(false);
                      showToast('Flexibility request sent to your reporting manager.');
                      if (!isManager) {
                        pushNotification('Manager', {
                          category: 'Work Timing',
                          title: `New flexibility request from ${resignationUser.staffName}`,
                          body: `${req.type}${req.duration ? ` · ${req.duration}` : ''}. Needs your approval.`,
                          link: 'work-timing',
                          actionRequired: true,
                        });
                      }
                    }
                  }}
                />
              ) : appTab === 'more' && moreModule === 'my-team' && isManager ? (
                editingMember ? (
                  <MyProfileView
                    onDirtyChange={(d) => (profileDirtyRef.current = d)}
                    key={editingMember.staffCode}
                    profile={memberProfile(editingMember)}
                    photoUrl={isSelf(editingMember) ? profilePhoto : null}
                    title="Staff Profile"
                    startEditing
                    onBack={() => setEditingMemberCode(null)}
                    onNotify={showToast}
                    onSave={(next) => {
                      if (isSelf(editingMember)) setMyProfile(next);
                      else setTeamProfiles((prev) => ({ ...prev, [editingMember.staffCode]: next }));
                      showToast(`${editingMember.staffName}'s details updated.`);
                    }}
                  />
                ) : (
                <MyTeamView
                  members={myTeam}
                  onBack={closeMoreModule}
                  onEditDetails={(member) => setEditingMemberCode(member.staffCode)}
                />
                )
              ) : appTab === 'more' && moreModule === 'company-feed' && openFeedPost ? (
                <FeedPostView
                  post={openFeedPost}
                  reaction={feedReactions[openFeedPost.id] ?? null}
                  onBack={() => setOpenFeedPostId(null)}
                  onReact={(r) => setFeedReactions((prev) => ({ ...prev, [openFeedPost.id]: r }))}
                  onOpenProfile={() => {
                    setProfileModuleFromApp(true);
                    setProfileModule('My Profile');
                    setIsProfileOpen(true);
                  }}
                />
              ) : appTab === 'more' && moreModule === 'training-need' && needForm ? (
                <AddTrainingNeedView
                  me={trainingMe}
                  people={isManager ? TRAINING_TEAM : undefined}
                  defaultStaffCode={needForm.scope === 'team' ? '' : trainingMe.staffCode}
                  initial={editingNeed}
                  onBack={() => setNeedForm(null)}
                  onSubmit={(draft) => {
                    if (editingNeed) {
                      setTrainingNeeds((prev) => prev.map((n) => (n.id === editingNeed.id ? { ...n, ...draft } : n)));
                      showToast('Training need updated.');
                    } else {
                      const person = [trainingMe, ...TRAINING_TEAM].find((p) => p.staffCode === draft.staffCode) ?? trainingMe;
                      const forSelf = person.staffCode === trainingMe.staffCode;
                      const created: TrainingNeed = {
                        id: `tn-${Date.now()}`,
                        ...person,
                        ...draft,
                        source: forSelf ? 'Self' : 'Manager Review',
                        status: 'Identified',
                        identifiedOn: toISODate(new Date()),
                        identifiedBy: trainingMe.staffName,
                      };
                      setTrainingNeeds((prev) => [created, ...prev]);
                      if (!isManager) {
                        pushNotification('Manager', {
                          category: 'Training',
                          title: `${person.staffName} noted a training need`,
                          body: `${draft.skill} · ${draft.mainProgramme}`,
                          link: 'training-need',
                        });
                      } else if (person.staffCode === CURRENT_STAFF.staffCode) {
                        pushNotification('Staff', {
                          category: 'Training',
                          title: `${trainingMe.staffName} identified a training need for you`,
                          body: `${draft.skill} · ${draft.mainProgramme}. You can request training for it.`,
                          link: 'training-need',
                          actionRequired: true,
                        });
                      }
                      setNeedScope(forSelf ? 'my' : 'team');
                      showToast(forSelf ? 'Training need saved.' : `Training need recorded for ${person.staffName}.`);
                    }
                    setNeedForm(null);
                  }}
                />
              ) : appTab === 'more' && moreModule === 'training-need' ? (
                <TrainingNeedView
                  key={userRole}
                  firstName={trainingMe.staffName.split(' ')[0]}
                  me={trainingMe}
                  needs={trainingNeeds}
                  isManager={isManager}
                  scope={needTab}
                  onScopeChange={setNeedScope}
                  onBack={closeMoreModule}
                  onAdd={(scope) => setNeedForm({ scope })}
                  onEdit={(n) => setNeedForm({ scope: needTab, editId: n.id })}
                  onRemove={(n) => {
                    setTrainingNeeds((prev) => prev.filter((x) => x.id !== n.id));
                    showToast('Training need removed.');
                  }}
                  onRequestTraining={(n) => {
                    const request: TrainingRequest = {
                      id: `tr-${Date.now()}`,
                      staffName: n.staffName,
                      staffCode: n.staffCode,
                      reportingManager: n.reportingManager,
                      branch: n.branch,
                      mainProgramme: n.mainProgramme,
                      subProgrammes: [n.skill],
                      software: [],
                      requestedOn: toISODate(new Date()),
                      remarks: `Raised from a training need: ${n.remarks}`,
                      learningStatus: 'Pending',
                      ldStatus: 'Pending',
                      raisedBy: trainingMe.staffName,
                    };
                    setTrainingRequests((prev) => [request, ...prev]);
                    setTrainingNeeds((prev) =>
                      prev.map((x) => (x.id === n.id ? { ...x, status: 'Training Requested', requestId: request.id } : x))
                    );
                    if (!isManager) {
                      pushNotification('Manager', {
                        category: 'Training',
                        title: `${n.staffName} requested training`,
                        body: `${n.mainProgramme} · ${n.skill}. Sent to the L&D team.`,
                        link: 'training-request',
                      });
                    } else if (n.staffCode === CURRENT_STAFF.staffCode) {
                      pushNotification('Staff', {
                        category: 'Training',
                        title: `${trainingMe.staffName} requested training for you`,
                        body: `${n.mainProgramme} · ${n.skill}. The L&D team will schedule it.`,
                        link: 'training-request',
                      });
                    }
                    showToast(n.staffCode === trainingMe.staffCode ? 'Training request sent to the L&D team.' : `Training requested for ${n.staffName}.`);
                  }}
                />
              ) : appTab === 'more' && moreModule === 'training-request' && trainingForm ? (
                <AddTrainingRequestView
                  me={trainingMe}
                  people={isManager ? TRAINING_TEAM : undefined}
                  defaultStaffCode={trainingForm.scope === 'team' ? '' : trainingMe.staffCode}
                  initial={editingTraining}
                  onBack={() => setTrainingForm(null)}
                  onSubmit={(draft) => {
                    if (editingTraining) {
                      setTrainingRequests((prev) => prev.map((r) => (r.id === editingTraining.id ? { ...r, ...draft } : r)));
                      showToast('Training request updated.');
                    } else {
                      const person = [trainingMe, ...TRAINING_TEAM].find((p) => p.staffCode === draft.staffCode) ?? trainingMe;
                      const forSelf = person.staffCode === trainingMe.staffCode;
                      const request: TrainingRequest = {
                        id: `tr-${Date.now()}`,
                        ...person,
                        ...draft,
                        learningStatus: 'Pending',
                        ldStatus: 'Pending',
                        raisedBy: trainingMe.staffName,
                      };
                      setTrainingRequests((prev) => [request, ...prev]);
                      const subCount = `${draft.subProgrammes.length} sub programme${draft.subProgrammes.length === 1 ? '' : 's'}`;
                      if (!isManager) {
                        pushNotification('Manager', {
                          category: 'Training',
                          title: `${person.staffName} requested training`,
                          body: `${draft.mainProgramme} · ${subCount}. Sent to the L&D team.`,
                          link: 'training-request',
                        });
                      } else if (person.staffCode === CURRENT_STAFF.staffCode) {
                        pushNotification('Staff', {
                          category: 'Training',
                          title: `${trainingMe.staffName} requested training for you`,
                          body: `${draft.mainProgramme} · ${subCount}. The L&D team will schedule it.`,
                          link: 'training-request',
                        });
                      }
                      setTrainingScope(forSelf ? 'my' : 'team');
                      showToast(forSelf ? 'Training request sent to the L&D team.' : `Training requested for ${person.staffName}.`);
                    }
                    setTrainingForm(null);
                  }}
                />
              ) : appTab === 'more' && moreModule === 'training-request' ? (
                <TrainingRequestView
                  key={userRole}
                  firstName={trainingMe.staffName.split(' ')[0]}
                  me={trainingMe}
                  requests={trainingRequests}
                  isManager={isManager}
                  scope={trainingTab}
                  onScopeChange={setTrainingScope}
                  onBack={closeMoreModule}
                  onAdd={(scope) => setTrainingForm({ scope })}
                  onEdit={(r) => setTrainingForm({ scope: trainingTab, editId: r.id })}
                  onWithdraw={(r) => {
                    setTrainingRequests((prev) => prev.filter((x) => x.id !== r.id));
                    showToast('Training request withdrawn.');
                  }}
                />
              ) : appTab === 'more' && moreModule === 'expense-reimbursement' ? (
                <ExpenseReimbursementView
                  key={userRole}
                  onBack={closeMoreModule}
                  myRequests={expenseRequests
                    .filter((r) => r.staffName === resignationUser.staffName)
                    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))}
                  onSubmit={(kind, items, total, meta) => {
                    if (meta.editId) {
                      // Edit a pending request in place: saved lines can be changed and new ones added (it stays pending)
                      setExpenseRequests((prev) => prev.map((r) => (r.id === meta.editId ? { ...r, items, total } : r)));
                      showToast('Request updated.');
                      return;
                    }
                    const now = new Date();
                    const todayKey = now.toISOString().slice(0, 10);
                    const seq = expenseRequests.filter((r) => r.staffName === resignationUser.staffName && r.submittedAt.slice(0, 10) === todayKey).length + 1;
                    // Each advance line is its own request with its own tracking number (BA/20102026/1, /2…)
                    const groups = kind === 'advance' ? items.map((it) => [it]) : [items];
                    const created: ExpenseRequest[] = groups.map((group, i) => ({
                      id: `exp-${Date.now()}-${i}`,
                      trackingNo: makeTrackingNo(STAFF_BRANCH, now, seq + i),
                      kind,
                      staffName: resignationUser.staffName,
                      staffCode: resignationUser.staffCode,
                      items: group,
                      total: group.reduce((n, it) => n + (parseFloat(it.amount) || 0), 0),
                      status: 'Pending',
                      // a millisecond apart so the newest-first list keeps /2 above /1
                      submittedAt: new Date(now.getTime() + i).toISOString(),
                      advanceId: meta.advanceId,
                    }));
                    setExpenseRequests((prev) => [...created.slice().reverse(), ...prev]);
                    showToast(
                      created.length === 1
                        ? `${EXPENSE_KIND_LABEL[kind]} request ${created[0].trackingNo} submitted.`
                        : `${created.length} ${EXPENSE_KIND_LABEL[kind].toLowerCase()} requests submitted.`
                    );
                  }}
                  onDelete={(id) => {
                    setExpenseRequests((prev) => prev.filter((r) => r.id !== id));
                    showToast('Request deleted.');
                  }}
                  currentUser={resignationUser.staffName}
                  onComment={(id, text) =>
                    setExpenseRequests((prev) =>
                      prev.map((r) =>
                        r.id === id
                          ? {
                              ...r,
                              comments: [
                                ...(r.comments ?? []),
                                {
                                  id: `c-${Date.now()}`,
                                  author: resignationUser.staffName,
                                  role: isManager ? 'Manager' : 'Staff',
                                  text,
                                  createdAt: new Date().toISOString(),
                                },
                              ],
                            }
                          : r
                      )
                    )
                  }
                />
              ) : appTab === 'more' && moreModule === 'salary-structure-declaration' ? (
                <SalaryStructureView
                  submissions={salarySubmissions}
                  onSubmitted={(declarationId, record) => setSalarySubmissions((prev) => [...prev, { declarationId, record }])}
                  declarations={[
                    {
                      id: 'ssd-2026-10',
                      staffName: resignationUser.staffName,
                      staffCode: resignationUser.staffCode,
                      effectiveMonth: 'Oct 2026',
                      reportingManager: isManager ? 'Priya Nair' : REPORTING_MANAGER,
                      ctm: 'Mithun Menon',
                      currentCtc: 100000,
                      revisedCtc: 2000000,
                      otherAllowanceBase: 251900,
                      statutoryDeduction: 48100,
                      flexiAnnualMax: 347202,
                      npsMonthlyMax: 6958,
                      joiningDate: '16 Jul, 2024',
                      familyMembers: [
                        { id: 'fm-1', name: 'Robert Smith', relationship: 'Father', dob: '1962-07-01' },
                        { id: 'fm-2', name: 'Emily Smith', relationship: 'Wife', dob: '1994-03-18' },
                      ],
                    },
                  ]}
                  onBack={closeMoreModule}
                  onToast={showToast}
                />
              ) : appTab === 'more' && moreModule === 'policies' ? (
                <PoliciesView onBack={closeMoreModule} />
              ) : appTab === 'more' && moreModule === 'recognitions' ? (
                <RecognitionsView
                  key={userRole}
                  firstName={resignationUser.staffName.split(' ')[0]}
                  recognitions={RECOGNITIONS_SEED}
                  myCode={resignationUser.staffCode}
                  isManager={isManager}
                  onBack={closeMoreModule}
                />
              ) : appTab === 'more' && moreModule === 'company-feed' ? (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <CompanyFeedView
                    posts={feedPosts}
                    reactions={feedReactions}
                    category={feedCategory}
                    onCategoryChange={setFeedCategory}
                    onBack={closeMoreModule}
                    onOpenPost={(post) => {
                      // Opening a post marks it read
                      setFeedPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, unread: false } : p)));
                      setOpenFeedPostId(post.id);
                    }}
                    onReact={(id, r) => setFeedReactions((prev) => ({ ...prev, [id]: r }))}
                  />
                </div>
              ) : appTab === 'more' && moreModule === 'work-timing' ? (
                <WorkTimingView
                  key={userRole}
                  firstName={resignationUser.staffName.split(' ')[0]}
                  requests={myFlexRequests}
                  onBack={closeMoreModule}
                  onRequestFlexibility={() => {
                    setEditingFlex(null);
                    setIsRequestingFlex(true);
                  }}
                  onEdit={(req) => setEditingFlex(req)}
                  currentUser={resignationUser.staffName}
                  onComment={commentOnFlex}
                  onDownloadAgreement={(req) =>
                    showToast(`Agreement for ${req.type} downloaded as WFA-${req.id.replace(/\D/g, '').slice(-6).padStart(6, '0')}.pdf`)
                  }
                  team={isManager ? { requests: teamFlexList, onReview: reviewFlex } : undefined}
                />
              ) : appTab === 'more' && moreModule === 'ot-request' && isAddingOT && myOTRequests.length === 0 ? (
                <AddOTRequestView
                  onBack={() => setIsAddingOT(false)}
                  onSubmit={(req) => {
                    // Only one OT request per person; it's approved as soon as it's submitted
                    (isManager ? setManagerOTRequests : setStaffOTRequests)((prev) =>
                      prev.length
                        ? prev
                        : [
                            {
                              ...req,
                              id: `ot-${Date.now()}`,
                              staffName: resignationUser.staffName,
                              staffCode: resignationUser.staffCode,
                              assignedHours: 0,
                              status: 'Approved',
                              submittedAt: new Date().toISOString(),
                            },
                          ]
                    );
                    setIsAddingOT(false);
                    showToast('OT availability submitted and approved.');
                    if (!isManager) {
                      // FYI only: managers can view it, there's nothing to approve
                      pushNotification('Manager', {
                        category: 'Work Timing',
                        title: `${resignationUser.staffName} shared their OT availability`,
                        body: `${req.domain} · ${req.country}${req.extraHours ? ` · ${req.extraHours} extra hrs` : ''}. View it in Team's Availability.`,
                        link: 'ot-request',
                      });
                    }
                  }}
                />
              ) : appTab === 'more' && moreModule === 'ot-request' ? (
                <OTRequestView
                  key={userRole}
                  firstName={resignationUser.staffName.split(' ')[0]}
                  requests={myOTRequests}
                  otHours={myLeaveBalance.otHours}
                  onBack={closeMoreModule}
                  onAddRequest={() => setIsAddingOT(true)}
                  onRaiseTicket={() => {
                    // Edits to a submitted OT request go through Tickets; Back returns here
                    setProfileModuleFromApp(true);
                    setProfileModule('Tickets');
                    setIsCreatingTicket(true);
                    setIsProfileOpen(true);
                  }}
                  team={isManager ? { requests: teamOTList } : undefined}
                />
              ) : appTab === 'more' ? (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <MoreView
                    role={userRole}
                    onOpenModule={openMoreModule}
                  />
                </div>
              ) : appTab !== 'attendance' ? (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <ComingSoonView
                    title={appTab === 'learning' ? 'Learning' : 'More'}
                    onGoHome={() => handleAppTabChange('home')}
                  />
                  <AppBottomNav activeTab={appTab} onTabChange={handleAppTabChange} />
                </div>
              ) : editingLeave ? (
                <LeavesApplyView
                  key={editingLeave.id}
                  initialRequest={editingLeave}
                  onBack={() => setEditingLeave(null)}
                  availableBalance={myLeaveBalance.ptoAvailable + editingLeave.daysCount}
                  totalBalance={myLeaveBalance.ptoTotal}
                  onSubmit={(data) => {
                    const updated: LeaveRequest = {
                      ...editingLeave,
                      dateRange: `${data.startDate} – ${data.endDate}`,
                      daysCount: data.daysCount,
                      reason: data.reason,
                      description: data.description,
                      dayItems: data.dayItems,
                      attachmentName: data.attachmentName,
                    };
                    setMyLeaveRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
                    setMyLeaveBalance((prev) => ({
                      ...prev,
                      ptoAvailable: Math.max(0, prev.ptoAvailable + editingLeave.daysCount - data.daysCount),
                    }));
                    setEditingLeave(null);
                    setSelectedLeave(updated);
                    showToast('Leave request updated successfully.');
                  }}
                />
              ) : isApplyingLeaveOpen ? (
                <LeavesApplyView
                  onBack={() => setIsApplyingLeaveOpen(false)}
                  availableBalance={myLeaveBalance.ptoAvailable}
                  totalBalance={myLeaveBalance.ptoTotal}
                  onSubmit={(data) => {
                    const now = new Date();
                    const appliedDate = now.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    });
                    const appliedTime = now.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    const newReq: LeaveRequest = {
                      id: `leave-${Date.now()}`,
                      staffName: resignationUser.staffName,
                      staffCode: resignationUser.staffCode,
                      type: 'PTO',
                      dateRange: `${data.startDate} – ${data.endDate}`,
                      startDate: '2026-10-20',
                      endDate: '2026-10-23',
                      daysCount: data.daysCount,
                      reason: data.reason,
                      description: data.description,
                      managerName: isManager ? 'Priya Nair' : ATTENDANCE_REVIEWER,
                      managerRole: 'Reporting Manager',
                      appliedOn: appliedDate,
                      status: 'Pending',
                      dayItems: data.dayItems,
                      attachmentName: data.attachmentName,
                    };
                    setMyLeaveRequests((prev) => [newReq, ...prev]);
                    setMyLeaveBalance((prev) => ({
                      ...prev,
                      ptoAvailable: Math.max(0, prev.ptoAvailable - data.daysCount),
                    }));
                    if (!isManager) {
                      pushNotification('Manager', {
                        category: 'Leaves',
                        title: `Leave request from ${resignationUser.staffName}`,
                        body: `${newReq.dateRange} (${newReq.daysCount} ${newReq.daysCount === 1 ? 'day' : 'days'})`,
                        link: 'leaves',
                        actionRequired: true,
                      });
                    }
                    setSubmittedLeave({
                      request: newReq,
                      code: `LV${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getTime()).slice(-4)}`,
                      appliedAt: `${appliedDate}, ${appliedTime}`,
                    });
                  }}
                />
              ) : reviewingLeave ? (
                <LeaveDetailsView
                  request={reviewingLeave}
                  onBack={() => setReviewingLeaveId(null)}
                  onReview={reviewLeaves}
                />
              ) : selectedLeave ? (
                <LeaveDetailsView
                  request={selectedLeave}
                  onBack={() => setSelectedLeave(null)}
                  onUploadDocument={handleUploadLeaveDocument}
                  onCancel={handleCancelLeave}
                />
              ) : applyingLeaveRecord ? (
                <ApplyLeaveView
                  record={applyingLeaveRecord}
                  onBack={() => setApplyingLeaveRecord(null)}
                  onSubmit={handleSubmitLeave}
                />
              ) : selectedWFORecord ? (
                <WFODetailsView
                  record={selectedWFORecord}
                  onBack={() => setSelectedWFORecord(null)}
                  onEdit={(rec) => {
                    setEditingWFORecordFromDetails(rec);
                  }}
                />
              ) : (
                /* Primary Attendance & Leaves Screen matching Screenshots */
                <div className="flex-1 flex flex-col bg-[#F8FAFC] text-[#1E293B] overflow-hidden select-none">
                  {/* 1. Persistent Top Header: Back Arrow + Attendance & Leaves */}
                  <header className="sticky top-0 z-20 bg-white border-b border-[#EBF0F7]">
                    <div className="relative flex items-center h-13 px-4">
                      <button
                        type="button"
                        onClick={() => handleAppTabChange('home')}
                        className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-[#1E293B] active:bg-slate-100 transition-colors cursor-pointer"
                        aria-label="Back"
                      >
                        <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
                      </button>
                      {isManager && activeModuleTab === 'Attendance' && attendanceTab === 'team' ? (
                        <div className="screen-title flex items-center gap-2">
                          <h1 className="text-base font-bold text-[#1E293B]">{activeModuleTab}</h1>
                          {/* Design versions (V1 single list, V2 member list) */}
                          <div className="pointer-events-auto flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/70" role="tablist" aria-label="Design version">
                            {(['V1', 'V2'] as const).map((v) => (
                              <button
                                key={v}
                                type="button"
                                role="tab"
                                aria-selected={teamAttendanceVersion === v}
                                onClick={() => setTeamAttendanceVersion(v)}
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                                  teamAttendanceVersion === v ? 'bg-white text-[#2F68FE] shadow-2xs' : 'text-slate-500'
                                }`}
                              >
                                {v}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <h1 className="text-base font-bold text-[#1E293B] screen-title">{activeModuleTab}</h1>
                      )}
                    </div>

                  </header>

                  {/* Sub-tab Content: Holidays | Leaves | WFO Days | Attendance */}
                  {activeModuleTab === 'Holidays' ? (
                    <PublicHolidaysView />
                  ) : activeModuleTab === 'Leaves' ? (
                    <div className="flex-1 min-h-0 flex flex-col">
                      {isManager && (
                        <div className="shrink-0 px-4 pt-3 pb-1 bg-[#F8FAFC]">
                          <SegmentedTabs
                            ariaLabel="Leaves view"
                            value={leavesTab}
                            onChange={setLeavesTab}
                            options={[
                              { id: 'mine', label: 'My Leaves' },
                              {
                                id: 'team',
                                label: "Team's Leaves",
                                badge: teamLeaveList.filter((r) => r.status === 'Pending').length,
                              },
                            ]}
                          />
                        </div>
                      )}
                      {isManager && leavesTab === 'team' ? (
                        <TeamLeavesView
                          requests={teamLeaveList}
                          onReview={reviewLeaves}
                          onViewDetails={(req) => setReviewingLeaveId(req.id)}
                        />
                      ) : (
                        <LeavesView
                          balance={myLeaveBalance}
                          requests={myLeaveRequests}
                          onApplyLeaveClick={() => setIsApplyingLeaveOpen(true)}
                          onCancelRequest={handleCancelLeave}
                          onViewDetails={(req) => setSelectedLeave(req)}
                          onUploadDocument={handleUploadLeaveDocument}
                        />
                      )}
                    </div>
                  ) : activeModuleTab === 'WFO Days' ? (
                    <div className="flex-1 min-h-0 flex flex-col">
                      {isManager && (
                        <div className="shrink-0 px-4 pt-3 pb-1 bg-[#F8FAFC]">
                          <SegmentedTabs
                            ariaLabel="WFO Days view"
                            value={wfoTab}
                            onChange={setWfoTab}
                            options={[
                              { id: 'mine', label: 'My WFO Days' },
                              {
                                id: 'team',
                                label: "Team's WFO Days",
                                badge: teamWFOList.filter((r) => r.status === 'Pending').length,
                              },
                            ]}
                          />
                        </div>
                      )}
                      {isManager && wfoTab === 'team' ? (
                        <TeamWFOView records={teamWFOList} onReview={reviewWFO} />
                      ) : (
                        <WFODaysView
                          key={userRole}
                          records={myWFORecords}
                          onViewDetails={(rec) => setSelectedWFORecord(rec)}
                          onSubmit={(month, year, days, idToEdit) => {
                            submitWFO(month, year, days, idToEdit);
                            showToast(idToEdit ? 'WFO request updated successfully.' : 'WFO days submitted for approval.');
                          }}
                        />
                      )}
                    </div>
                ) : (
                  <div className="flex-1 min-h-0 flex flex-col">
                  {/* Manager: My Attendance / Team's Attendance (segmented, so it reads as a view switch) */}
                  {isManager && !(attendanceTab === 'team' && teamMemberOpen) && (
                    <div className="shrink-0 px-4 pt-3 pb-1 bg-[#F8FAFC]">
                      <SegmentedTabs
                        ariaLabel="Attendance view"
                        value={attendanceTab}
                        onChange={setAttendanceTab}
                        options={[
                          { id: 'mine', label: 'My Attendance' },
                          {
                            id: 'team',
                            label: "Team's Attendance",
                            badge: teamAttendanceList.filter(
                              (r) => r.editStatus !== 'approved' && r.editStatus !== 'rejected'
                            ).length,
                          },
                        ]}
                      />
                    </div>
                  )}
                  {isManager && attendanceTab === 'team' ? (
                    <TeamAttendanceView
                      key={teamAttendanceVersion}
                      version={teamAttendanceVersion}
                      requests={teamAttendanceList}
                      dailyRecords={teamDailyAttendance}
                      onReview={reviewAttendance}
                      onBulkReview={reviewAttendanceMany}
                      onViewLogs={(rec) => setSelectedPunchRecord(rec)}
                      onInnerScreenChange={setTeamMemberOpen}
                    />
                  ) : (
                  /* 2. Scrollable Attendance Content */
                  <div className="flex-1 overflow-y-auto px-4 pt-3.5 pb-20 space-y-3.5 no-scrollbar">
                  {/* 3. Date Range & Filter Row (top) */}
                  <div className="flex items-center gap-2.5">
                    {/* Date Range Selector Button */}
                    <button
                      type="button"
                      onClick={() => setIsFilterSheetOpen(true)}
                      className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 flex items-center justify-between shadow-2xs active:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span>
                          {attendanceRange.from.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          {' - '}
                          {attendanceRange.to.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    {/* Filter Button */}
                    <FilterIconButton count={activeFilterStatus !== 'All' ? 1 : 0} onClick={() => setIsFilterSheetOpen(true)} label="Filter attendance" />
                  </div>

                  {/* 4. 3-KPI Card Container */}
                  <AttendanceKPIs
                    kpis={kpis}
                    onOpenSummarySheet={() => setIsKPISummaryOpen(true)}
                  />

                  {/* 5. Daily Attendance Cards (always open: no expand / collapse) */}
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#1E293B]">
                          Daily Records
                        </span>
                        <span className="px-2 py-0.5 text-[11px] font-bold bg-[#EFF6FF] text-[#2F68FE] rounded-full">
                          {filteredRecords.length}
                        </span>
                      </div>
                    </div>

                    {filteredRecords.map((record) => (
                      <AttendanceCard
                        key={record.id}
                        record={record}
                        onViewPunchLogs={(rec) => setSelectedPunchRecord(rec)}
                        onRequestEdit={(rec) => setSelectedEditRecord(rec)}
                        onApplyLeave={(rec) => setApplyingLeaveRecord(rec)}
                      />
                    ))}

                    {filteredRecords.length === 0 && (
                      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200/80 text-slate-500">
                        <p className="text-xs font-medium">
                          No attendance records match the selected filters.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            resetAttendanceRange();
                          }}
                          className="mt-2 text-xs font-semibold text-[#2F68FE]"
                        >
                          Clear Filter
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                  )}
                  </div>
                )}
                  {(activeModuleTab === 'Attendance' || activeModuleTab === 'Leaves') && (
                    <AppBottomNav activeTab={activeModuleTab === 'Leaves' ? 'leaves' : 'attendance'} onTabChange={handleAppTabChange} />
                  )}
              </div>
            )}
              </ScreenTransition>
                </div>
              )}

            {/* HRMS sheets */}
            {product === 'HRMS' && (
            <>
            <AdvanceGuidelineSheet isOpen={advanceGuideOpen} onClose={() => setAdvanceGuideOpen(false)} />

            {/* Bottom Sheet: Punch Logs (Screenshot 4) */}
            <PunchLogsSheet
              isOpen={Boolean(selectedPunchRecord)}
              onClose={() => setSelectedPunchRecord(null)}
              record={selectedPunchRecord}
            />

            {/* Bottom Sheet: Request Attendance Edit (Screenshot 3) */}
            <RequestEditSheet
              isOpen={Boolean(selectedEditRecord)}
              onClose={() => setSelectedEditRecord(null)}
              record={selectedEditRecord}
              onSubmit={handleSubmitEdit}
            />

            {/* Bottom Sheet: Filter Attendance (Screenshot 2) */}
            <FilterSheet
              isOpen={isFilterSheetOpen}
              onClose={() => setIsFilterSheetOpen(false)}
              currentStatus={activeFilterStatus}
              currentFrom={attendanceRange.from}
              currentTo={attendanceRange.to}
              defaultRange={currentAttendanceCycle()}
              onApply={(status, workMode, from, to) => {
                setActiveFilterStatus(status);
                setActiveWorkMode(workMode);
                setAttendanceRange({ from, to });
                showToast(`Filter applied: ${status}`);
              }}
            />

            {/* Bottom Sheet: Full KPI Summary */}
            <KPISummarySheet
              isOpen={isKPISummaryOpen}
              onClose={() => setIsKPISummaryOpen(false)}
              kpis={kpis}
              monthTitle={rangeLabel}
              onPick={(status) => {
                setActiveFilterStatus(status);
                setIsKPISummaryOpen(false);
              }}
            />

            {/* Bottom Sheet: Edit WFO Days from Details view */}
            <AddWFOSheet
              isOpen={Boolean(editingWFORecordFromDetails)}
              onClose={() => setEditingWFORecordFromDetails(null)}
              recordToEdit={editingWFORecordFromDetails}
              existingRecords={myWFORecords}
              onSubmit={(month, year, days, idToEdit) => {
                submitWFO(month, year, days, idToEdit);
                showToast('WFO request updated successfully.');
              }}
            />

            {/* Send birthday / anniversary wishes */}
            <WishSheet
              person={wishTarget?.person ?? null}
              kind={wishTarget?.kind ?? 'birthday'}
              onClose={() => setWishTarget(null)}
              onSend={(person) => {
                setWishTarget(null);
                showToast(`Wish sent to ${person.name} 🎉`);
              }}
            />

            {/* Leave Submitted Success Popup (auto-returns to Leaves listing) */}
            <LeaveSubmittedModal
              request={submittedLeave?.request ?? null}
              appliedAt={submittedLeave?.appliedAt ?? ''}
              onDone={handleLeaveSubmittedDone}
            />

            {/* Leaving the profile for another module with unsaved edits */}
            <BottomSheet isOpen={pendingLeave !== null} onClose={() => setPendingLeave(null)} maxHeight="max-h-[50%]">
              <div className="pt-3 pb-1 flex justify-center shrink-0">
                <div className="w-10 h-1 bg-slate-300 rounded-full" />
              </div>
              <div className="px-5 pt-2 pb-4">
                <h2 className="text-base font-bold text-[#1E293B]">Discard your changes?</h2>
                <p className="mt-1 text-xs text-slate-500">Your profile edits haven't been saved.</p>
              </div>
              <div className="grid grid-cols-2 gap-3 px-4 pb-6">
                <button
                  type="button"
                  onClick={() => setPendingLeave(null)}
                  className="h-12 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold bg-white active:bg-slate-50 cursor-pointer"
                >
                  Keep editing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const go = pendingLeave;
                    setPendingLeave(null);
                    profileDirtyRef.current = false;
                    go?.();
                  }}
                  className="h-12 rounded-xl bg-rose-600 text-white text-xs font-bold active:bg-rose-700 cursor-pointer"
                >
                  Discard
                </button>
              </div>
            </BottomSheet>
            </>
            )}
          </MobileDeviceFrame>
        </BottomSheetProvider>
        </ProductProvider>
      </div>
      {isPhone && product && <PhoneQuickFill />}
      </main>
    </div>
  );
}
