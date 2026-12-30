import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { McBottomNav, McTab } from './McBottomNav';
import { McHome } from './McHome';
import { McPageHeader, McPending } from '../common/McPage';
import { McProfile } from '../profile/McProfile';
import { McCreditCertificates } from '../profile/McCreditCertificates';
import { McAiUpload } from '../certificates/McAiUpload';
import { SubmittedCertificate } from '../certificates/certModel';
import { CreditCertificate, EARNED_CERTIFICATES, fromSubmitted, importedSeed, resubmit } from '../profile/creditData';
import { McToast, McToastData } from '../profile/CertificateSheets';
import { McEvaluation, SessionEditor } from '../profile/SessionEditor';
import { McCompliance, McComplianceDetails } from '../profile/McCompliance';
import { McQualifications } from '../profile/McQualifications';
import { McBasicDetailsPage } from '../profile/McBasicDetails';
import { McAbout } from '../profile/McAbout';
import { McLearningPreferences } from '../profile/McLearningPreferences';
import { McAccountSettings, McChangePassword, McNotificationPrefs } from '../profile/McAccountSettings';
import { defaultPrefs, NotifPrefs } from '../profile/notificationData';
import { McHelpTopics, McNewTicket, McSupportHome, McTicketList, McTicketThread } from '../support/McSupport';
import { seedTickets, Ticket } from '../support/supportData';
import { DEFAULT_DETAILS, McBasicDetails } from '../data/mycpeProfileData';
import { InsightAccountGate, McInsights } from '../insights/McInsights';
import { InsightPage } from '../insights/InsightViewers';
import { FullArticle, InsightReader } from '../insights/InsightReader';
import { InsightReels } from '../insights/InsightReels';
import { Insight, isArticle, SEED_SAVED, setInsightsOnScreen } from '../insights/insightsData';
import { McAppHeader } from './McAppHeader';
import { McAppTour } from './McAppTour';
import { McLibraryCourses, McMyCourses } from './McMyCourses';
import { McFreeCourses } from './McFreeCourses';
import { BottomSheet } from '../../common/BottomSheet';
import { McSheetHandle } from '../certificates/McFormControls';
import { McCourseDetails } from './McCourseDetails';
import { CourseInfo } from './courseInfo';
import { MyFilters } from './myCourseFilters';
import { ComplianceReport, complianceSeed, fromSetup, isActive, splitTitle } from '../profile/complianceData';
import { McSubscribe } from '../subscription/McSubscribe';
import { McSuccessPopup } from '../common/McSuccessPopup';
import { AskAiIcon } from '../common/McIcons';
import { McAssistant } from '../assistant/McAssistant';
import { AiChat, contextFor, seedChats } from '../assistant/assistantData';
import { McAccount, McHomeState } from '../data/mycpeHomeData';
import { MyCpePlanId } from '../data/mycpeAuthData';

/** Screens opened over the tabs; the last one is showing */
export type McPageId =
  | { kind: 'profile' }
  | { kind: 'certificates' }
  | { kind: 'ai-upload'; edit?: string; manual?: boolean }
  | { kind: 'edit-session'; id: string; sessionId: string }
  | { kind: 'evaluation'; id: string }
  | { kind: 'plans'; plan?: MyCpePlanId }
  | { kind: 'assistant' }
  | { kind: 'compliance'; add?: boolean }
  | { kind: 'compliance-report'; id: string }
  | { kind: 'qualifications'; edit?: string }
  | { kind: 'basic-details' }
  | { kind: 'support' }
  | { kind: 'support-tickets' }
  | { kind: 'support-new' }
  | { kind: 'support-ticket'; id: string; created?: boolean }
  | { kind: 'support-help' }
  | { kind: 'about' }
  | { kind: 'account-settings' }
  | { kind: 'change-password' }
  | { kind: 'notification-prefs' }
  | { kind: 'learning-prefs' }
  | { kind: 'insight'; id: string }
  | { kind: 'insight-reader'; id: string; ids: string[] }
  | { kind: 'insight-full'; id: string }
  | { kind: 'insight-reel'; id: string; ids: string[] }
  | { kind: 'course'; course: CourseInfo }
  | { kind: 'pending'; title: string };

export interface McView {
  tab: McTab;
  pages: McPageId[];
}

/**
 * Switching account keeps the open screens, except one about a single item (a certificate, a session, a report),
 * which the other account doesn't have: the stack is kept up to the list it was opened from.
 */
const keepable = (pages: McPageId[]) => {
  const cut = pages.findIndex((p) => p.kind === 'edit-session' || p.kind === 'evaluation' || p.kind === 'compliance-report' || (p.kind === 'ai-upload' && p.edit));
  return cut === -1 ? pages : pages.slice(0, cut);
};

interface McMainProps {
  account: McAccount;
  home: McHomeState;
  onHomeChange: (patch: Partial<McHomeState>) => void;
  onSubscribed: (plan: MyCpePlanId) => void;
  /** Subscriber's plan; null for a Non Subscriber */
  plan?: MyCpePlanId | null;
  onLogout: () => void;
  /** Name changed from Basic Details */
  onAccountChange?: (a: McAccount) => void;
  /** ?screen=profile / certificates / ai-upload opens there */
  initialPage?: 'profile' | 'certificates' | 'ai-upload';
  /** Where to open (the tab and the screens over it): kept when the New Sign Up / Existing User switch reopens Home */
  initialView?: McView;
  onViewChange?: (view: McView) => void;
  /** Real phone: prototype switches */
  switches?: React.ReactNode;
  /** Guest: Create Account (from the subscribe card, Add Compliance and any course) */
  onCreateAccount?: () => void;
  /** Guest: Sign In from Profile */
  onSignIn?: () => void;
}

/** Signed-in Non Subscriber: bottom tabs, Home, Profile and the screens they open */
export const McMain: React.FC<McMainProps> = ({ account, home, onHomeChange, onSubscribed, onLogout, onAccountChange, initialPage, initialView, onViewChange, switches, onCreateAccount, onSignIn, plan = null }) => {
  const subscriber = plan !== null;
  const guest = Boolean(home.guest);
  // A guest has Free Courses where an account has My Course
  const [tab, setTab] = useState<McTab>(() => {
    const t = initialView?.tab ?? 'Home';
    return guest && t === 'My Courses' ? 'Free Courses' : !guest && t === 'Free Courses' ? 'My Courses' : t;
  });
  // Guest: Add Compliance asks to create an account first
  const [askAccount, setAskAccount] = useState<{ title: string; text: string } | null>(null);
  // Kept while the sheet slides away
  const lastAsk = useRef(askAccount);
  if (askAccount) lastAsk.current = askAccount;
  const askBookmark = () => setAskAccount({ title: 'Create an account to bookmark', text: 'To bookmark, you first need to create an account.' });
  const [pages, setPages] = useState<McPageId[]>(() =>
    initialView ? keepable(initialView.pages) : initialPage === 'ai-upload'
      ? [{ kind: 'profile' }, { kind: 'certificates' }, { kind: 'ai-upload' }]
      : initialPage === 'certificates'
        ? [{ kind: 'profile' }, { kind: 'certificates' }]
        : initialPage
          ? [{ kind: initialPage }]
          : []
  );
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  // Course Details: courses started from it (0 = registered, then % watched); My Course's own progress until then
  const [courseProgress, setCourseProgress] = useState<Record<string, number>>({});
  // Learning Preferences: the topics followed (Home's Personalized section shows them)
  const [topics, setTopics] = useState<string[]>(() => home.setup?.topics ?? (home.newAccount ? [] : ['Excel', 'Quickbooks', 'Taxes']));
  // Library: the filters picked (kept when switching tabs)
  const [libraryFilters, setLibraryFilters] = useState<MyFilters | null>(null);
  // My Course: its own filters, kept the same way
  // null until changed: My Course then starts on the learner's own qualifications
  const [myCourseFilters, setMyCourseFilters] = useState<MyFilters | null>(null);
  // ...only while the session lasts: switching Subscriber / Non Subscriber or New Sign Up / Existing User counts as
  // logging out and back in, so Library starts fresh (a reload starts fresh anyway: nothing here is stored)
  const session = `${subscriber}|${Boolean(home.newAccount)}`;
  const [librarySession, setLibrarySession] = useState({ id: session, n: 0 });
  if (librarySession.id !== session) {
    setLibrarySession((p) => ({ id: session, n: p.n + 1 }));
    setLibraryFilters(null);
    setMyCourseFilters(null);
    setCourseProgress({});
  }
  // AI Assistant: kept here, so closing and reopening it keeps the conversation. A new account has no chats;
  // a returning one has its earlier chats (&aichats=0 in the URL: a returning account with none).
  const [aiEnrolled, setAiEnrolled] = useState<string[]>(() => (home.newAccount ? [] : ['irs-liens']));
  const aiContext = { ...contextFor({ ...account, complianceAdded: home.complianceAdded, hasStartedCourses: home.hasStartedCourses, enrolled: aiEnrolled }), subscribed: plan };
  const [aiChats, setAiChats] = useState<AiChat[]>(() =>
    home.newAccount || new URLSearchParams(window.location.search).get('aichats') === '0' ? [] : seedChats({ ...aiContext, recent: [] })
  );
  const [aiActive, setAiActive] = useState<string | null>(null);
  // Imported (Upload & Autofill with AI or manually). A new sign-up starts with none at all; signing in shows the learner's certificates.
  const [submitted, setSubmitted] = useState<SubmittedCertificate[]>(() => (home.newAccount ? [] : importedSeed()));
  // Earned through MYCPE ONE or issued by the firm
  const [earned, setEarned] = useState<CreditCertificate[]>(() => (home.newAccount ? [] : EARNED_CERTIFICATES));
  // Compliance Report: one per qualification on the profile; a new account has none yet
  // Signed up just now: the qualifications from profile setup, each waiting for its license details
  // Signup always picks qualifications; opened without signup (Studio), stand-ins whose licence details are still to add
  const [reports, setReports] = useState<ComplianceReport[]>(() =>
    home.complianceAdded
      ? complianceSeed()
      : home.setup?.qualifications.length
        ? fromSetup(home.setup.qualifications, home.setup.regions, home.setup.licenses)
        : fromSetup(['Certified Public Accountants (CPA-US)', 'Enrolled Agents (EA)'], { 'Certified Public Accountants (CPA-US)': ['Massachusetts'] }),
  );
  // Insights: bookmarks (shared by the feed, Bookmarks and each item's page); the screen mounts on first visit and then stays
  const [insightSaved, setInsightSaved] = useState<string[]>(() => (home.newAccount ? [] : SEED_SAVED));
  const [insightsSeen, setInsightsSeen] = useState(false);
  // Library stays mounted once opened, so its filters, search, sort and scroll are there on coming back
  const [librarySeen, setLibrarySeen] = useState(false);
  if (tab === 'Library' && !librarySeen) setLibrarySeen(true);
  useEffect(() => {
    if (tab === 'Insights') setInsightsSeen(true);
  }, [tab]);
  // An article opens in the reader with the articles around it in the feed; videos and infographics open on their own
  const openInsight = useCallback(
    (x: Insight, list: Insight[]) =>
      setPages((prev) => [
        ...prev,
        x.removed
          ? { kind: 'insight', id: x.id }
          : isArticle(x)
            ? { kind: 'insight-reader', id: x.id, ids: list.filter((y) => isArticle(y) && !y.removed).map((y) => y.id) }
            : x.type === 'video'
              ? // Shorts and Videos play full screen, one after another (the same format as the one opened)
                { kind: 'insight-reel', id: x.id, ids: list.filter((y) => y.type === 'video' && y.format === x.format && !y.removed).map((y) => y.id) }
              : // Infographics open as a full article
                { kind: 'insight-full', id: x.id },
      ]),
    []
  );
  // Basic Details (photo, contact, work, address)
  const [details, setDetails] = useState<McBasicDetails>(() => (home.setup ? { ...DEFAULT_DETAILS, ...home.setup.address } : DEFAULT_DETAILS));
  // Account Settings: notification choices, and a confirmation to show when coming back to it
  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>(defaultPrefs);
  const [settingsMsg, setSettingsMsg] = useState<{ id: number; text: string } | null>(null);
  // Support tickets: a new account has none
  const [tickets, setTickets] = useState<Ticket[]>(() => (home.newAccount ? [] : seedTickets(account.firstName)));
  const saveTicket = (t: Ticket) => setTickets((prev) => (prev.some((x) => x.id === t.id) ? prev.map((x) => (x.id === t.id ? t : x)) : [t, ...prev]));
  // App tour: started from Profile, runs on Home
  const rootRef = useRef<HTMLDivElement>(null);
  const [touring, setTouring] = useState(false);
  const [tourToast, setTourToast] = useState<McToastData | null>(null);
  const [notice, setNotice] = useState<McToastData | null>(null);
  const noticeSeq = useRef(0);
  const notify = (text: string) => setNotice({ id: ++noticeSeq.current, text, tone: 'success' });
  // License Selection on certificates: the qualifications that are Active on Qualification Details (cycle covers today)
  const licenses = useMemo(() => reports.filter(isActive).map((r) => r.title), [reports]);
  const replaceSubmitted = (next: SubmittedCertificate) => setSubmitted((prev) => prev.map((x) => (x.id === next.id ? next : x)));
  // All of a submission went through: a short celebration over the list
  const [celebrate, setCelebrate] = useState<{ count: number; edited: boolean } | null>(null);

  useEffect(() => {
    onViewChange?.({ tab, pages });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, pages]);
  // Studio's Insights picker shows only on an Insights screen: the tab, or an article / reel opened from anywhere
  const top = pages[pages.length - 1];
  const onInsights = top ? top.kind.startsWith('insight') : tab === 'Insights';
  useEffect(() => setInsightsOnScreen(onInsights), [onInsights]);
  useEffect(() => () => setInsightsOnScreen(false), []);

  const push = (p: McPageId) => setPages((prev) => [...prev, p]);
  const back = () => setPages((prev) => prev.slice(0, -1));
  const toggleBookmark = (id: string) => (guest ? askBookmark() : setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])));
  const openCourse = (course: CourseInfo) => push({ kind: 'course', course });
  const open = (title: string) => {
    if (guest && title === 'Add Compliance') return setAskAccount({ title: 'Create an account to add compliance', text: 'To add compliance, you first need to create an account.' });
    if (title === 'Credit Certificates') push({ kind: 'certificates' });
    else if (title === 'Upload & Auto-Fill with AI') push({ kind: 'ai-upload' });
    else if (title === 'Add Certificate Manually') push({ kind: 'ai-upload', manual: true });
    else if (title === 'Subscription Plan') push({ kind: 'plans' });
    else if (title === 'Compliance') push({ kind: 'compliance' });
    else if (title === 'Qualification Details') push({ kind: 'qualifications' });
    else if (title === 'My Profile') push({ kind: 'basic-details' });
    else if (title === 'Support') push({ kind: 'support' });
    else if (title === 'About us') push({ kind: 'about' });
    else if (title === 'Account Settings') push({ kind: 'account-settings' });
    else if (title === 'Learning Preference') push({ kind: 'learning-prefs' });
    else if (title === 'Take App Tour') {
      // Back to Home first, then start
      setPages([]);
      setTab('Home');
      window.setTimeout(() => setTouring(true), 250);
    }
    else if (title === 'Add Compliance') push({ kind: 'compliance', add: true });
    else if (title === 'Ask AI') push({ kind: 'assistant' });
    else push({ kind: 'pending', title });
  };

  const renderPage = (p: McPageId) => {
    switch (p.kind) {
      case 'profile':
        return <McProfile account={account} photo={details.photo} qualifications={reports} onAddLicense={(id) => push({ kind: 'qualifications', edit: id })} onClose={back} onOpen={open} onLogout={onLogout} footer={switches} onSubscribe={subscriber ? undefined : () => push({ kind: 'plans', plan: 'Silver' })} guest={guest && onCreateAccount && onSignIn ? { onCreateAccount, onSignIn, onLocked: (label) => setAskAccount({ title: 'Create an account to continue', text: `To open ${label}, you first need to create an account.` }) } : undefined} />;
      case 'compliance':
        return (
          <McCompliance
            reports={reports}
            startAdding={p.add}
            onBack={back}
            onOpenReport={(id) => push({ kind: 'compliance-report', id })}
            onAddLicense={(id) => push({ kind: 'qualifications', edit: id })}
            onAdd={(r) => setReports((prev) => [...prev, r])}
          />
        );
      case 'support':
        return (
          <McSupportHome
            tickets={tickets}
            onBack={back}
            onCreate={() => push({ kind: 'support-new' })}
            onTickets={() => push({ kind: 'support-tickets' })}
            onTopics={() => push({ kind: 'support-help' })}
          />
        );
      case 'support-tickets':
        return <McTicketList tickets={tickets} onBack={back} onCreate={() => push({ kind: 'support-new' })} onOpen={(id) => push({ kind: 'support-ticket', id })} />;
      case 'support-new':
        return (
          <McNewTicket
            onBack={back}
            onSubmit={(t) => {
              saveTicket(t);
              // The new ticket's thread takes the form's place
              setPages((prev) => [...prev.slice(0, -1), { kind: 'support-ticket', id: t.id, created: true }]);
            }}
          />
        );
      case 'support-ticket': {
        const t = tickets.find((x) => x.id === p.id);
        return t ? <McTicketThread ticket={t} firstName={account.firstName} created={p.created} onBack={back} onChange={saveTicket} /> : null;
      }
      case 'account-settings':
        return (
          <McAccountSettings
            personalized={home.personalization === 'on'}
            onPersonalized={(v) => onHomeChange({ personalization: v ? 'on' : 'off' })}
            onBack={back}
            onChangePassword={() => push({ kind: 'change-password' })}
            onNotifications={() => push({ kind: 'notification-prefs' })}
            onDeleteAccount={onLogout}
            message={settingsMsg}
          />
        );
      case 'change-password':
        return (
          <McChangePassword
            onBack={back}
            onDone={() => {
              back();
              setSettingsMsg({ id: Date.now(), text: 'Password updated.' });
            }}
          />
        );
      case 'learning-prefs':
        return <McLearningPreferences saved={topics} onBack={back} onSave={setTopics} />;
      case 'notification-prefs':
        return <McNotificationPrefs saved={notifPrefs} onBack={back} onSave={setNotifPrefs} />;
      case 'about':
        return <McAbout onBack={back} />;
      case 'support-help':
        return <McHelpTopics onBack={back} onCreate={() => push({ kind: 'support-new' })} />;
      case 'basic-details':
        return <McBasicDetailsPage account={account} details={details} onBack={back} onSave={setDetails} onAccountChange={(a) => onAccountChange?.(a)} />;
      case 'qualifications':
        // Same list as Compliance Report, so a qualification added or edited here shows there too
        return (
          <McQualifications
            reports={reports}
            startEditing={p.edit}
            onBack={back}
            onAdd={(r) => setReports((prev) => [...prev, r])}
            onSave={(r) => setReports((prev) => prev.map((x) => (x.id === r.id ? r : x)))}
            onDelete={(id) => setReports((prev) => prev.filter((x) => x.id !== id))}
            onRestore={(r, at) => setReports((prev) => [...prev.slice(0, at), r, ...prev.slice(at)])}
          />
        );
      case 'insight':
        return <InsightPage id={p.id} saved={insightSaved} setSaved={setInsightSaved} onBack={back} />;
      case 'insight-reader':
        return <InsightReader ids={p.ids} startId={p.id} saved={insightSaved} setSaved={setInsightSaved} onBack={back} onReadFull={(id) => push({ kind: 'insight-full', id })} />;
      case 'insight-reel':
        return <InsightReels ids={p.ids} startId={p.id} saved={insightSaved} setSaved={setInsightSaved} onBack={back} />;
      case 'insight-full':
        return <FullArticle id={p.id} saved={insightSaved} setSaved={setInsightSaved} onBack={back} onOpenRelated={(id) => push({ kind: 'insight-full', id })} />;
      case 'course': {
        const c = p.course;
        const progress = courseProgress[c.id] ?? c.progress;
        return (
          <McCourseDetails
            key={c.id}
            course={c}
            progress={progress}
            subscriber={subscriber}
            bookmarks={bookmarks}
            onBookmark={toggleBookmark}
            onBack={back}
            onRegister={() => setCourseProgress((prev) => ({ ...prev, [c.id]: 0 }))}
            // Demo: the player isn't designed yet; coming back from it, some more has been watched
            onWatch={() => {
              setCourseProgress((prev) => {
                const now = prev[c.id] ?? c.progress ?? 0;
                // Finished stays finished; otherwise it never quite reaches the end in the demo
                return { ...prev, [c.id]: now >= 100 ? 100 : Math.min(95, now + 15 + Math.round(Math.random() * 15)) };
              });
              push({ kind: 'pending', title: 'Course Player' });
            }}
            onCreateAccount={guest ? onCreateAccount : undefined}
            onSubscribe={() => push({ kind: 'plans', plan: 'Silver' })}
            onOpenCourse={openCourse}
            onEditTopics={() => push({ kind: 'learning-prefs' })}
            onSeeAll={() => {
              setPages([]);
              setTab('Library');
            }}
          />
        );
      }
      case 'compliance-report': {
        const r = reports.find((x) => x.id === p.id);
        return r ? <McComplianceDetails report={r} onBack={back} onEarnCredits={() => push({ kind: 'pending', title: 'Earn Credits' })} /> : null;
      }
      case 'certificates':
        return (
          <McCreditCertificates
            certificates={[...earned, ...submitted.map(fromSubmitted)]}
            active={pages[pages.length - 1] === p}
            account={account}
            notice={notice}
            onBack={back}
            onOpen={open}
            onEdit={(id) => push({ kind: 'ai-upload', edit: id })}
            onDelete={(id) => setSubmitted((prev) => prev.filter((x) => x.id !== id))}
            onEditSession={(id, sessionId) => push({ kind: 'edit-session', id, sessionId })}
            onDeleteSession={(id, sessionId) => {
              const s = submitted.find((x) => x.id === id);
              if (!s) return;
              const c = s.source.certificate;
              const sessions = c.sessions.filter((x) => x.id !== sessionId);
              // The last session goes with its certificate
              if (!sessions.length) return setSubmitted((prev) => prev.filter((x) => x.id !== id));
              replaceSubmitted(resubmit(s, { ...c, sessions }));
            }}
            onComplete={(id) => push({ kind: 'evaluation', id })}
            onResubmitIrs={async (id, d) => {
              await new Promise((done) => setTimeout(done, 1400));
              // Demo: an all-zero PTIN shows the request failing
              if (d.ptin === '00000000') return "Your details couldn't be sent. Please try again.";
              setEarned((prev) => prev.map((x) => (x.id === id ? { ...x, reporting: { state: 'resubmitted', body: 'IRS', ptin: d.ptin } } : x)));
              return null;
            }}
          />
        );
      case 'edit-session': {
        const s = submitted.find((x) => x.id === p.id);
        return s ? (
          <SessionEditor
            certificate={s}
            sessionId={p.sessionId}
            licenses={licenses}
            onClose={back}
            onSave={async (c) => {
              await new Promise((done) => setTimeout(done, 900));
              replaceSubmitted(resubmit(s, c));
              back();
              notify('Session updated.');
            }}
          />
        ) : null;
      }
      case 'evaluation': {
        const c = earned.find((x) => x.id === p.id);
        return (
          <McEvaluation
            title={c?.title ?? ''}
            onBack={back}
            onSubmit={async () => {
              await new Promise((done) => setTimeout(done, 1200));
              setEarned((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: 'completed' } : x)));
              back();
              notify('Evaluation submitted. Your certificate is ready to download.');
            }}
          />
        );
      }
      case 'ai-upload': {
        const editing = p.edit ? submitted.find((x) => x.id === p.edit) : undefined;
        return (
          <McAiUpload
            account={account.email}
            licenses={licenses}
            history={editing ? submitted.filter((x) => x.id !== editing.id) : submitted}
            edit={editing?.source}
            manual={p.manual || editing?.source.certificate.source === 'manual'}
            onClose={back}
            onSubmitted={(list, complete) => {
              // An edited certificate replaces the one it came from
              setSubmitted((prev) => [...list, ...prev.filter((x) => !list.some((y) => y.id === x.id))]);
              // A saved edit gets short feedback on the list; a new submission is celebrated
              if (complete && editing) notify('Certificate updated.');
              else if (complete) setCelebrate({ count: list.length, edited: false });
            }}
          />
        );
      }
      case 'assistant':
        return (
          <McAssistant
            context={aiContext}
            newAccount={home.newAccount}
            chats={aiChats}
            setChats={setAiChats}
            activeId={aiActive}
            setActiveId={setAiActive}
            onEnrolled={(id) => setAiEnrolled((prev) => (prev.includes(id) ? prev : [...prev, id]))}
            onBack={back}
            onTarget={(t) => {
              if (t.kind === 'course') push({ kind: 'pending', title: 'Course Details' });
              else if (t.kind === 'plans') push({ kind: 'plans', plan: t.plan });
              else if (t.kind === 'compliance') push({ kind: 'compliance' });
              else if (t.kind === 'add-compliance') push({ kind: 'compliance', add: true });
              else push({ kind: 'pending', title: 'Sign In' });
            }}
          />
        );
      case 'plans':
        return <McSubscribe initialPlan={p.plan} onClose={back} onSubscribe={onSubscribed} />;
      default:
        return (
          <>
            <McPageHeader title={p.title} onBack={back} />
            <McPending title={p.title} />
          </>
        );
    }
  };

  return (
    // Guest: bookmarking in News asks to create an account
    <InsightAccountGate.Provider value={guest ? askBookmark : null}>
    <div ref={rootRef} className="relative flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 flex flex-col">
        {tab === 'Home' ? (
          <McHome
            firstName={account.firstName}
            home={subscriber ? { ...home, subscribeCardDismissed: true } : home}
            bookmarks={bookmarks}
            onBookmark={toggleBookmark}
            onHomeChange={onHomeChange}
            onSubscribe={() =>
              guest
                ? setAskAccount({ title: 'Create an account to subscribe', text: 'To subscribe, you first need to create an account.' })
                : push({ kind: 'plans', plan: 'Silver' })
            }
            onOpenProfile={() => push({ kind: 'profile' })}
            floatingSpace={!subscriber && !guest}
            topics={topics}
            onCreateAccount={onCreateAccount}
            onOpen={open}
            onOpenCourse={openCourse}
          />
        ) : tab === 'Library' || tab === 'Insights' ? null : tab === 'Free Courses' ? (
          <McFreeCourses
            header={<McAppHeader guest={guest} complianceAdded={home.complianceAdded} unread={3} onOpen={open} onOpenProfile={() => push({ kind: 'profile' })} />}
            bookmarks={bookmarks}
            onBookmark={toggleBookmark}
            onOpenCourse={openCourse}
          />
        ) : (
          // My Course: same app header as the other tabs
          <>
            <McMyCourses
              key={librarySession.n}
              header={<McAppHeader guest={guest} complianceAdded={home.complianceAdded} unread={3} onOpen={open} onOpenProfile={() => push({ kind: 'profile' })} />}
              filters={myCourseFilters}
              onFilters={setMyCourseFilters}
              qualifications={reports.map((r) => splitTitle(r.title).code)}
              newAccount={Boolean(home.newAccount)}
              bookmarks={bookmarks}
              onBookmark={toggleBookmark}
              onBrowse={() => setTab('Library')}
              onOpenCourse={openCourse}
              onOpen={open}
            />
          </>
        )}
        {(librarySeen || tab === 'Library') && (
          <div className={tab === 'Library' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'}>
            <McLibraryCourses
              key={librarySession.n}
              header={<McAppHeader guest={guest} complianceAdded={home.complianceAdded} unread={3} onOpen={open} onOpenProfile={() => push({ kind: 'profile' })} />}
              filters={libraryFilters}
              onFilters={setLibraryFilters}
              qualifications={reports.map((r) => splitTitle(r.title).code)}
              bookmarks={bookmarks}
              onBookmark={toggleBookmark}
              onOpen={open}
              onOpenCourse={openCourse}
            />
          </div>
        )}
        {(insightsSeen || tab === 'Insights') && (
          <div className={tab === 'Insights' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'}>
            <McInsights
              header={<McAppHeader guest={guest} complianceAdded={home.complianceAdded} unread={3} onOpen={open} onOpenProfile={() => push({ kind: 'profile' })} />}
              active={tab === 'Insights' && !pages.length}
              saved={insightSaved}
              setSaved={setInsightSaved}
              onOpenItem={openInsight}
            />
          </div>
        )}
      </div>
      {/* Ask AI: on every tab (Home, Library, My Course, Insights), just above the bottom navigation. Subscribers have it in the nav instead */}
      {/* A guest has no Ask AI */}
      {!pages.length && !subscriber && !guest && (
        <button
          type="button"
          data-tour="ask-ai"
          onClick={() => push({ kind: 'assistant' })}
          className="absolute right-4 z-[6] h-11 p-[2px] rounded-full overflow-hidden shadow-[0_8px_20px_-6px_rgba(113,98,234,0.65)] cursor-pointer active:scale-[0.97] transition-transform"
          // Clears the active tab's raised circle (26px above the nav) on every tab
          style={{ bottom: 'calc(var(--safe-bottom) + 98px)' }}
        >
          {/* Same as the Ask AI tab: a slowly turning colour ring around a purple gradient */}
          <span
            className="absolute left-1/2 top-1/2 w-40 h-40 -ml-20 -mt-20 mc-ai-ring"
            style={{ background: 'conic-gradient(from 0deg, #C4BBFB, #7162EA, #F0ABFC, #7162EA, #C4BBFB)' }}
            aria-hidden="true"
          />
          <span className="relative h-full pl-3 pr-4 rounded-full bg-linear-to-r from-[#8B7CF6] via-mc-primary to-[#5B3FD0] text-white text-sm font-semibold flex items-center gap-1.5">
            <AskAiIcon className="w-5 h-5 text-white" accent="#6A5AE0" />
            Ask AI
          </span>
        </button>
      )}
      <McBottomNav active={tab} surface={tab === 'Insights' ? '#F7F7FB' : '#F2F4F7'} onChange={(t) =>
          t !== 'Plan'
            ? setTab(t)
            : guest
              ? setAskAccount({ title: 'Create an account to continue', text: 'To view plans, you first need to create an account.' })
              : push({ kind: 'plans' })
        } onAskAi={subscriber ? () => push({ kind: 'assistant' }) : undefined} guest={guest} />

      {/* Take App Tour: on Home, over everything */}
      {touring && !pages.length && (
        <McAppTour
          root={rootRef}
          onDone={(finished) => {
            setTouring(false);
            if (finished) setTourToast({ id: Date.now(), text: "You're all set! Enjoy MYCPE ONE.", tone: 'success' });
          }}
        />
      )}
      <McToast toast={tourToast} onDone={() => setTourToast(null)} aboveNav />

      {/* Everything under the top page stays mounted, so going back keeps the scroll position */}
      {pages.map((p, i) => (
        <div key={i} className="absolute inset-0 z-10 flex flex-col bg-white animate-in fade-in duration-150">
          {renderPage(p)}
        </div>
      ))}
      {celebrate && (
        <McSuccessPopup
          title={celebrate.edited ? 'Certificate updated' : celebrate.count === 1 ? 'Certificate submitted' : 'Certificates submitted'}
          text={
            celebrate.edited
              ? 'Your changes have been saved.'
              : `${celebrate.count === 1 ? 'Your certificate has' : `All ${celebrate.count} certificates have`} been added to your Credit Certificates.`
          }
          onClose={() => setCelebrate(null)}
        />
      )}

      {/* Guest: Add Compliance, bookmarks and the profile's own pages need an account */}
      <BottomSheet isOpen={askAccount !== null} onClose={() => setAskAccount(null)} className="font-mc text-mc-ink">
        <McSheetHandle />
        <div className="px-4 pt-3 pb-6">
          <h2 className="text-lg leading-7 font-semibold text-mc-ink">{lastAsk.current?.title}</h2>
          <p className="mt-1 text-sm leading-[22px] text-mc-text">{lastAsk.current?.text}</p>
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => setAskAccount(null)}
              className="flex-1 h-12 rounded-xl border border-mc-line-strong text-base font-semibold text-mc-ink-2 cursor-pointer active:bg-mc-page"
            >
              Maybe Later
            </button>
            <button
              type="button"
              onClick={() => {
                setAskAccount(null);
                onCreateAccount?.();
              }}
              className="flex-1 h-12 rounded-xl bg-mc-primary text-white text-base font-semibold cursor-pointer active:bg-mc-primary-pressed"
            >
              Create Account
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
    </InsightAccountGate.Provider>
  );
};
