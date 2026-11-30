import React, { useRef, useState } from 'react';
import { McBottomNav, McTab } from './McBottomNav';
import { McHome } from './McHome';
import { McPageHeader, McPending } from '../common/McPage';
import { McProfile } from '../profile/McProfile';
import { McCreditCertificates } from '../profile/McCreditCertificates';
import { McAiUpload } from '../certificates/McAiUpload';
import { SubmittedCertificate } from '../certificates/certModel';
import { CreditCertificate, EARNED_CERTIFICATES, fromSubmitted, importedSeed, resubmit } from '../profile/creditData';
import { McToastData } from '../profile/CertificateSheets';
import { McEvaluation, SessionEditor } from '../profile/SessionEditor';
import { McSubscribe } from '../subscription/McSubscribe';
import { McSuccessPopup } from '../common/McSuccessPopup';
import { LICENSE_STATES, McAccount, McHomeState } from '../data/mycpeHomeData';
import { MyCpePlanId } from '../data/mycpeAuthData';

/** Screens opened over the tabs; the last one is showing */
type McPageId =
  | { kind: 'profile' }
  | { kind: 'certificates' }
  | { kind: 'ai-upload'; edit?: string; manual?: boolean }
  | { kind: 'edit-session'; id: string; sessionId: string }
  | { kind: 'evaluation'; id: string }
  | { kind: 'plans'; plan?: MyCpePlanId }
  | { kind: 'pending'; title: string };

interface McMainProps {
  account: McAccount;
  home: McHomeState;
  onHomeChange: (patch: Partial<McHomeState>) => void;
  onSubscribed: (plan: MyCpePlanId) => void;
  onLogout: () => void;
  /** ?screen=profile / certificates / ai-upload opens there */
  initialPage?: 'profile' | 'certificates' | 'ai-upload';
  /** Real phone: prototype switches */
  switches?: React.ReactNode;
}

/** Signed-in Non Subscriber: bottom tabs, Home, Profile and the screens they open */
export const McMain: React.FC<McMainProps> = ({ account, home, onHomeChange, onSubscribed, onLogout, initialPage, switches }) => {
  const [tab, setTab] = useState<McTab>('Home');
  const [pages, setPages] = useState<McPageId[]>(
    initialPage === 'ai-upload'
      ? [{ kind: 'profile' }, { kind: 'certificates' }, { kind: 'ai-upload' }]
      : initialPage === 'certificates'
        ? [{ kind: 'profile' }, { kind: 'certificates' }]
        : initialPage
          ? [{ kind: initialPage }]
          : []
  );
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  // Imported (Upload & Autofill with AI or manually). A new sign-up starts with none at all; signing in shows the learner's certificates.
  const [submitted, setSubmitted] = useState<SubmittedCertificate[]>(() => (home.newAccount ? [] : importedSeed()));
  // Earned through MYCPE ONE or issued by the firm
  const [earned, setEarned] = useState<CreditCertificate[]>(() => (home.newAccount ? [] : EARNED_CERTIFICATES));
  const [notice, setNotice] = useState<McToastData | null>(null);
  const noticeSeq = useRef(0);
  const notify = (text: string) => setNotice({ id: ++noticeSeq.current, text, tone: 'success' });
  const licenses = home.complianceAdded ? LICENSE_STATES.map((l) => `${l.state} - ${l.qualification}`) : [];
  const replaceSubmitted = (next: SubmittedCertificate) => setSubmitted((prev) => prev.map((x) => (x.id === next.id ? next : x)));
  // All of a submission went through: a short celebration over the list
  const [celebrate, setCelebrate] = useState<{ count: number; edited: boolean } | null>(null);

  const push = (p: McPageId) => setPages((prev) => [...prev, p]);
  const back = () => setPages((prev) => prev.slice(0, -1));
  const open = (title: string) => {
    if (title === 'Credit Certificates') push({ kind: 'certificates' });
    else if (title === 'Upload & Auto-Fill with AI') push({ kind: 'ai-upload' });
    else if (title === 'Add Certificate Manually') push({ kind: 'ai-upload', manual: true });
    else if (title === 'Subscription Plan') push({ kind: 'plans' });
    else push({ kind: 'pending', title });
  };

  const renderPage = (p: McPageId) => {
    switch (p.kind) {
      case 'profile':
        return <McProfile account={account} showLicenses={home.complianceAdded} onClose={back} onOpen={open} onLogout={onLogout} footer={switches} />;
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
    <div className="relative flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 flex flex-col">
        {tab === 'Home' ? (
          <McHome
            firstName={account.firstName}
            home={home}
            bookmarks={bookmarks}
            onBookmark={(id) => setBookmarks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
            onHomeChange={onHomeChange}
            onSubscribe={() => push({ kind: 'plans', plan: 'Silver' })}
            onOpenProfile={() => push({ kind: 'profile' })}
            onOpen={open}
          />
        ) : (
          <McPending title={tab} />
        )}
      </div>
      <McBottomNav active={tab} onChange={(t) => (t === 'Plan' ? push({ kind: 'plans' }) : setTab(t))} />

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
    </div>
  );
};
