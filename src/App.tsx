import React, { Suspense, lazy, useMemo, useState, useEffect, useRef } from 'react';
import { AdminShellSkeleton, AppSkeleton, StudentPageSkeleton, FormSkeleton, OfficeShellSkeleton, StudentShellSkeleton, forgetShell, rememberShell, rememberedAdminView, rememberedShell } from './components/Skeletons';
import { useUser, useAuth, useClerk } from '@clerk/react';
import { StudentProfile, Application, Scholarship, Announcement, ScholarshipOverride, ProfileChanges, ProfileSectionKey, SaveResult } from './types';
import { acceptsOnlineApplications, applicationWindow, applyScholarshipOverrides, mockScholarships, registerCustomScholarships, setServerApplyBlocks } from './data/scholarships';
import { isGrantFormType, toGrantDetails } from './utils/grantForms';
import { Holdings, applyBlock, holdingNotice, isCurrentScholarship, isSfagScholar, setSfagOpenAllYear } from './utils/eligibility';
import { DutyNotice } from './utils/notifications';
import { APPLY_CHECKS, ApplyCheckDialog } from './components/ApplyCheck';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import StudentLayout from './layouts/StudentLayout';

// Public Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';

// Student Portal Pages
import type { OfficeHeadInfo } from './pages/office/OfficePortal';
import { setOfficeNumbers } from './data/officeForms';
import { setPassingAverage } from './utils/renewals';
import { useRefreshTick } from './utils/useRefreshTick';

// Everything past the landing and sign-in pages loads only when it's
// opened, so a first visit downloads just what it shows (each portal and
// page is its own file). The skeletons below fill in while one loads.
const MyScholarship = lazy(() => import('./pages/student/MyScholarship'));
const MyApplications = lazy(() => import('./pages/student/MyApplications'));
const CompleteProfilePage = lazy(() => import('./pages/CompleteProfilePage'));
const PrivacyConsentPage = lazy(() => import('./pages/PrivacyConsentPage'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const Dashboard = lazy(() => import('./pages/student/Dashboard'));
const ExploreGrants = lazy(() => import('./pages/student/ExploreGrants'));
const ScholarshipDetails = lazy(() => import('./pages/student/ScholarshipDetails'));
const ApplyScholarship = lazy(() => import('./pages/student/ApplyScholarship'));
const Announcements = lazy(() => import('./pages/student/Announcements'));
const Profile = lazy(() => import('./pages/student/Profile'));
const NotificationsPage = lazy(() => import('./pages/student/Notifications'));
const AccountSecurity = lazy(() => import('./components/AccountSecurity'));
const GPACalculator = lazy(() => import('./pages/student/GPACalculator'));
const Renewals = lazy(() => import('./pages/student/Renewals'));
const DutyHours = lazy(() => import('./pages/student/DutyHours'));
const Messages = lazy(() => import('./pages/student/Messages'));
const OfficePortal = lazy(() => import('./pages/office/OfficePortal'));

// --- Persistence helpers -----------------------------------------------
// Only page/navigation state lives here now — WHO is logged in is entirely
// Clerk's responsibility (it persists its own session via cookies), so
// there's no more isLoggedIn flag or cached student profile to keep in sync.
const SESSION_STORAGE_KEY = 'aniskolar_session';
// "Apply" pressed while signed out: the scholarship to open after sign-in.
const PENDING_APPLY_KEY = 'aniskolar_pending_apply';
// A page to open after sign-in (e.g. Explore Grants from "View All
// Scholarships" on the landing page).
const PENDING_PAGE_KEY = 'aniskolar_pending_page';

// Reads from Vite's env at build time; falls back to localhost for local
// dev. Set VITE_API_BASE_URL in your .env (or your host's env config) once
// the backend isn't running on localhost anymore.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// Pages only scholars (an approved application) can open; Duty Hours is
// for SFAG scholars only.
const SCHOLAR_ONLY_PAGES = ['renewals', 'duty-hours', 'my-scholarship'];

interface PersistedSession {
  currentPage: string;
  selectedScholarshipId: string | null;
}

const defaultStudent: StudentProfile = {
  studentNumber: '',
  clerkId: '', 
  name: '',
  course: '',
  college: '',
  yearLevel: '',
  email: '',
  gpa: '',
  programCode: '',
  section: '',
  dateOfBirth: '',
  nationality: '',
  placeOfBirth: '',
  civilStatus: '',
  homeAddress: '',
  cityMunicipality: '',
  province: '',
  zipCode: '',
  country: '',
  telephoneNumber: '',
  mobileNumber: '',
  fatherName: '',
  motherName: '',
  guardianName: '',
  guardianRelationship: '',
  guardianAddress: '',
  guardianContactNo: ''
};

function loadPersistedSession(): PersistedSession {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) throw new Error('no active session');
    const parsed = JSON.parse(raw);
    return {
      currentPage: typeof parsed.currentPage === 'string' ? parsed.currentPage : 'landing',
      selectedScholarshipId: parsed.selectedScholarshipId ?? null
    };
  } catch {
    return {
      currentPage: 'landing',
      selectedScholarshipId: null
    };
  }
}

interface HistoryEntryState {
  page: string;
  scholarshipId: string | null;
  // The application form opened as a resubmission.
  resubmit?: boolean;
  // The page this entry was opened from, for in-page Back buttons.
  prev?: { page: string; scholarshipId: string | null } | null;
}

// authPhase drives which screen shows while Clerk resolves who's signed in
// and while we check whether that Clerk account has a linked Student record
// yet (a brand-new sign-up hasn't filled in studentNumber/course/etc).
// 'error' covers the case where the /api/students/me lookup itself failed
// (network error, 5xx, etc) — kept distinct from 'signed-out' so a backend
// hiccup can never silently render the student shell with empty data.
// 'office': the head of a duty office (OfficePortal), signed in with the
// school email the AdSO listed for the office.
type AuthPhase = 'loading' | 'signed-out' | 'needs-profile' | 'ready' | 'office' | 'error';

// The backend (models/Application.js) stores SFAG form sections as
// top-level fields on the document: personalInfo, contactSchool,
// parentsGuardian, siblings, assetsExpenses, agreement. The frontend
// (ApplyScholarship.tsx) reads them nested under `sfagDetails` instead —
// existingApplication?.sfagDetails?.personalInfo, etc. Those two shapes
// never matched, which is why resubmit always opened blank even when the
// full record (with all fields present) was successfully fetched. This
// is the single place that reconciles the two: every raw application
// document coming back from the API passes through here before it lands
// in `applications` state or gets handed to ApplyScholarship.
function toFrontendApplication(doc: any): Application {
  const base = {
    ...doc,
    id: doc.id ?? doc._id,
    // The API's documents have createdAt; the pages read submittedAt.
    submittedAt: doc.submittedAt ?? doc.createdAt,
  };

  if (doc.applicationFormType === 'sfag') {
    base.sfagDetails = {
      personalInfo: doc.personalInfo,
      contactSchool: doc.contactSchool,
      parentsGuardian: doc.parentsGuardian,
      siblings: doc.siblings ?? [],
      assetsExpenses: doc.assetsExpenses,
      agreement: doc.agreement,
      requestedGrant: doc.sfagPercentageRequested ?? null,
    };
  }

  // Grant-form applications (POLCA / Alumni) are read back into the
  // wizard's form shape, plus the raw stored documents so a resubmit can
  // show what's already on file per requirement slot.
  if (isGrantFormType(doc.applicationFormType)) {
    const scholarship = mockScholarships.find(s => s.id === doc.scholarshipId);
    if (scholarship) base.grantDetails = toGrantDetails(doc, scholarship);
    base.storedDocuments = doc.documents ?? [];
  }

  return base as Application;
}

export default function App() {
  const initialSession = loadPersistedSession();

  const { isLoaded: userLoaded, isSignedIn, user } = useUser();
  // For the Back/Forward handler, which is set up once.
  const signedInRef = useRef(isSignedIn);
  signedInRef.current = isSignedIn;
  const { getToken } = useAuth();
  const { signOut } = useClerk();

  const [currentPage, setCurrentPage] = useState<string>(initialSession.currentPage);
  const [selectedScholarshipId, setSelectedScholarshipId] = useState<string | null>(initialSession.selectedScholarshipId);
  // A members-only (or EBPSP) scholarship whose question is open.
  const [applyCheckId, setApplyCheckId] = useState<string | null>(null);

  // The application being edited when resubmitting after "Needs Revision".
  // Not persisted to sessionStorage on purpose — a refresh mid-resubmit
  // should land back on scholarship-details rather than resume editing.
  const [resubmitApplication, setResubmitApplication] = useState<Application | null>(null);
  // True while fetching the full application record (see
  // fetchFullApplication) between clicking "Resubmit Documents" and the
  // form actually opening pre-filled.
  const [isLoadingResubmit, setIsLoadingResubmit] = useState(false);

  const [student, setStudent] = useState<StudentProfile>(defaultStudent);
  // The new account that agreed to the privacy notice, until its profile is
  // saved with the agreement. By user, so another account signing in on the
  // same tab is asked too.
  const [consentedUserId, setConsentedUserId] = useState<string | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  // False until the signed-in student's applications have been fetched, so
  // scholar-only pages don't redirect a scholar away while they load.
  const [applicationsLoaded, setApplicationsLoaded] = useState(false);
  // Scholarships the student holds now (GET /api/students/me/holdings): an
  // SFAG grantee can't apply for others.
  const [holdings, setHoldings] = useState<Holdings | null>(null);
  // Bumped to re-fetch holdings (e.g. after choosing between two scholarships).
  const [holdingsVersion, setHoldingsVersion] = useState(0);
  // Published announcements from the API (GET /api/announcements/feed);
  // empty until they load (or if the feed can't be reached).
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementsLoaded, setAnnouncementsLoaded] = useState(false);
  // Scholarships with the AdSO's edits (status, deadline, details) from
  // GET /api/scholarships merged over the defaults in data/scholarships.ts.
  const [scholarships, setScholarships] = useState<Scholarship[]>(mockScholarships);
  const [authPhase, setAuthPhase] = useState<AuthPhase>('loading');
  // The profile section to open for editing (dashboard → "Complete it").
  const [profileEdit, setProfileEdit] = useState<ProfileSectionKey | null>(null);
  const editProfileSection = (section: ProfileSectionKey) => { handleNavigate('profile'); setProfileEdit(section); };
  const [officeHead, setOfficeHead] = useState<OfficeHeadInfo | null>(null);
  // Why the sign-in page was opened (shown on it); cleared on leaving it.
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  useEffect(() => {
    if (currentPage === 'login') return;
    setLoginNotice(null);
    // Left the sign-in page without signing in: forget "open Explore after".
    if (!isSignedIn) { try { sessionStorage.removeItem(PENDING_PAGE_KEY); } catch { /* no storage */ } }
  }, [currentPage, isSignedIn]);
  // Announcements and the scholarships' details (status, dates, slots…)
  // reload when the user comes back to the tab and every few minutes, so
  // changes show without refreshing the page.
  const liveTick = useRefreshTick();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/announcements/feed`);
        if (!res.ok) return;
        const body = await res.json();
        if (cancelled || !Array.isArray(body.announcements)) return;
        setAnnouncements(body.announcements.map((a: Announcement) => ({
          ...a,
          // The API returns image paths relative to the API server.
          imageUrls: (a.imageUrls ?? []).map(url => `${API_BASE_URL}${url}`)
        })));
      } catch {
        // Leave the list empty.
      } finally {
        if (!cancelled) setAnnouncementsLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, [liveTick]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/scholarships`);
        if (!res.ok) return;
        const body = await res.json();
        if (!cancelled && Array.isArray(body.scholarships)) {
          // The backend may lift the SFAG's June–July limit for demos.
          setSfagOpenAllYear(body.sfagOpenAllYear === true);
          // Why each one can't be applied for now: the backend's own rule.
          setServerApplyBlocks(body.applyBlocks);
          // The offices' amounts and the renewal pass mark, as saved.
          setOfficeNumbers(body.scholarships);
          setPassingAverage(body.passingAverage);
          const all = applyScholarshipOverrides(mockScholarships, body.scholarships as ScholarshipOverride[]);
          // Scholarships the AdSO created become known to every lookup by id.
          registerCustomScholarships(all);
          setScholarships(all);
        }
      } catch {
        // Keep the defaults.
      }
    })();
    return () => { cancelled = true; };
  }, [liveTick]);


  const role = (user?.publicMetadata as { role?: string } | undefined)?.role === 'admin'
    ? 'admin'
    : 'student';

  // A signed-in student's other pages load in the background once the
  // browser is idle, so moving between them doesn't wait.
  useEffect(() => {
    if (!isSignedIn || authPhase !== 'ready' || role !== 'student') return;
    const load = () => {
      for (const page of [
        () => import('./pages/student/MyApplications'), () => import('./pages/student/ExploreGrants'),
        () => import('./pages/student/MyScholarship'), () => import('./pages/student/Messages'),
        () => import('./pages/student/Announcements'), () => import('./pages/student/ScholarshipDetails'),
        () => import('./pages/student/Renewals'), () => import('./pages/student/DutyHours'),
        () => import('./pages/student/Profile'), () => import('./pages/student/ApplyScholarship'),
      ]) page().catch(() => { /* loads when opened instead */ });
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(load, { timeout: 4000 });
    else window.setTimeout(load, 2000);
  }, [isSignedIn, authPhase, role]);

  // Which portal this browser signed in to last, so the loading skeleton
  // on the next visit has its shape (components/Skeletons.tsx).
  useEffect(() => {
    if (!isSignedIn) return;
    if (authPhase === 'office') rememberShell('office');
    else if (authPhase === 'ready') rememberShell(role === 'admin' ? 'admin' : 'student');
  }, [isSignedIn, authPhase, role]);

  useEffect(() => {
    try {
      const toSave: PersistedSession = { currentPage, selectedScholarshipId };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // Storage can fail (private browsing, quota, etc) - fail silently
    }
  }, [currentPage, selectedScholarshipId]);

  // --- Browser history ------------------------------------------------------
  // Every page change becomes a history entry, so the browser's Back and
  // Forward buttons move between pages. Redirects (signing in, a page this
  // student can't open, an old form) replace the entry instead, so Back
  // doesn't bounce into them again. Admin pages keep their own history
  // (AdminDashboard); their entries have no `page`, and are ignored here.
  const replaceNextEntry = useRef(false);
  const applicationsRef = useRef(applications);
  applicationsRef.current = applications;

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as HistoryEntryState | null;
      if (!state || typeof state.page !== 'string') {
        // A landing page section (#about, #faqs…) from its menu links: Back
        // or Forward to one shows the landing page at that section, even
        // from the sign-in page (signed-out visitors only).
        const id = window.location.hash.slice(1);
        if (id && !signedInRef.current) {
          setResubmitApplication(null);
          setCurrentPage('landing');
          window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60);
        }
        return;
      }
      let page = state.page;
      // A form can't be restored from history: going back or forward to a
      // resubmission, or to an application already sent, shows the
      // scholarship's details instead (and the entry now says so).
      if (page === 'apply-scholarship' &&
          (state.resubmit || applicationsRef.current.some(app => app.scholarshipId === state.scholarshipId))) {
        page = 'scholarship-details';
        window.history.replaceState({ ...state, page, resubmit: false }, '');
      }
      setResubmitApplication(null);
      setCurrentPage(page);
      setSelectedScholarshipId(state.scholarshipId ?? null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const replace = replaceNextEntry.current;
    replaceNextEntry.current = false;
    if (role === 'admin') return;
    const current = window.history.state as HistoryEntryState | null;
    const entry: HistoryEntryState = {
      page: currentPage,
      scholarshipId: selectedScholarshipId,
      resubmit: currentPage === 'apply-scholarship' && !!resubmitApplication
    };
    // Already on this entry: the page loaded here, or Back / Forward was used.
    if (current?.page === entry.page && (current.scholarshipId ?? null) === entry.scholarshipId) return;
    if (replace || typeof current?.page !== 'string') {
      window.history.replaceState({ ...entry, prev: current?.prev ?? null }, '');
    } else {
      window.history.pushState({ ...entry, prev: { page: current.page, scholarshipId: current.scholarshipId ?? null } }, '');
    }
    // resubmitApplication is read for the new entry only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, selectedScholarshipId, role]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage, selectedScholarshipId]);

  // If an auth error is present in the URL (e.g. invalid_domain from the
  // SSO callback), force the signed-out view to the login page so LoginPage
  // can surface the user-facing error banner.
  useEffect(() => {
    if (!userLoaded || isSignedIn) return;
    const authErrorCode = new URLSearchParams(window.location.search).get('error');
    if (authErrorCode && currentPage !== 'login') {
      replaceNextEntry.current = true;
      setCurrentPage('login');
    }
  }, [userLoaded, isSignedIn]);

  // Fetches applications for a given student number from MongoDB. Needs a
  // Clerk session token now that /api/applications/student/:studentNumber
  // is auth-protected server-side. Runs each raw doc through
  // toFrontendApplication so sfagDetails is populated consistently
  // everywhere applications enter state.
  const fetchApplicationsForStudent = async (studentNumber: string, token: string | null): Promise<Application[]> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/applications/student/${studentNumber}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      });
      const data = await res.json();
      return res.ok ? (data.applications || []).map(toFrontendApplication) : [];
    } catch {
      return [];
    }
  };

  // Fetches ONE application in full via GET /api/applications/:id, mapped
  // through toFrontendApplication the same way. Falls back to whatever's
  // already in `applications` state (from the list fetch) if this call
  // fails, so resubmit still opens rather than breaking entirely.
  const fetchFullApplication = async (applicationId: string, token: string | null): Promise<Application | null> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/applications/${applicationId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.application ? toFrontendApplication(data.application) : null;
    } catch {
      return null;
    }
  };

  // Re-syncs applications from the server for the currently signed-in
  // student. This exists because application status can change server-side
  // at any time (an admin reviewing it in AdminDashboard) without this tab
  // knowing about it — nothing pushes that update to the client, so it has
  // to be pulled. Safe to call opportunistically; it's a no-op if there's
  // no student number on file yet.
  const refreshApplications = async () => {
    if (!isSignedIn || role !== 'student' || !student.studentNumber) return;
    const token = await getToken();
    const refreshed = await fetchApplicationsForStudent(student.studentNumber, token);
    setApplications(refreshed);
  };

  // Whenever Clerk's own signed-in state changes (sign-in, sign-up, sign-out,
  // or just Clerk finishing session restore on a fresh page load), sync the
  // rest of the app to match. This replaces the old handleLoginSuccess —
  // there's no callback from LoginPage anymore, this effect is the single
  // source of truth for "what does being signed in mean for this app".
  useEffect(() => {
    if (!userLoaded) {
      setAuthPhase('loading');
      return;
    }

    if (!isSignedIn) {
      setAuthPhase('signed-out');
      setStudent(defaultStudent);
      setOfficeHead(null);
      setApplications([]);
      setApplicationsLoaded(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        // Force-refresh the user object right after sign-in so
        // publicMetadata.role is guaranteed current before we branch on
        // it. Without this, a just-provisioned admin could theoretically
        // read as 'student' for one tick (if publicMetadata propagation
        // to the client lags session creation) and get sent through the
        // student profile-fetch path instead of straight to the admin
        // dashboard. Admin accounts are provisioned manually ahead of
        // time, so this should be rare in practice — this just removes
        // the possibility entirely.
        await user?.reload();
        const freshRole =
          (user?.publicMetadata as { role?: string } | undefined)?.role === 'admin'
            ? 'admin'
            : 'student';

        // Admins don't have a student record — nothing to fetch, nothing
        // to complete. Go straight to ready; AdminDashboard renders
        // unconditionally for this role regardless of currentPage.
        if (freshRole === 'admin') {
          if (!cancelled) setAuthPhase('ready');
          return;
        }

        // Right after a fresh sign-in, getToken() can hand back a token
        // before Clerk's server-side session is fully propagated — the
        // backend's clerkMiddleware() then can't verify it yet and 401s,
        // even though the token is fine and will work moments later.
        // Retry a few times with a short backoff instead of surfacing
        // that as a hard error (previously this required a manual page
        // refresh to recover from).
        let res: Response | null = null;
        let lastErr: unknown = null;
        for (let attempt = 0; attempt < 4; attempt++) {
          try {
            const token = await getToken({ skipCache: attempt > 0 });
            if (!token) throw new Error('No auth token available');

            res = await fetch(`${API_BASE_URL}/api/students/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });

            if (res.status !== 401) break; // success, 404, or a real error — stop retrying
            lastErr = new Error('Unauthorized (session not yet propagated)');
          } catch (err) {
            lastErr = err;
            res = null;
          }
          if (attempt < 3) await new Promise(r => setTimeout(r, 400 * (attempt + 1)));
        }

        if (cancelled) return;

        if (!res) throw lastErr instanceof Error ? lastErr : new Error('Failed to load profile');

        // An office head (an email the AdSO listed in Duty hours → Offices)
        // gets the office portal. Checked even when the account also has a
        // student record, so the team can test with their own accounts.
        if (res.status === 404 || res.ok) {
          const officeToken = await getToken();
          const officeRes = await fetch(`${API_BASE_URL}/api/office/me`, { headers: officeToken ? { Authorization: `Bearer ${officeToken}` } : undefined }).catch(() => null);
          if (cancelled) return;
          if (officeRes?.ok) {
            setOfficeHead(await officeRes.json());
            setAuthPhase('office');
            return;
          }
        }

        if (res.status === 404) {
          // Signed in with Clerk, but this is their first time — no
          // studentNumber/course/etc on file yet. Must complete profile
          // before reaching the portal.
          setAuthPhase('needs-profile');
          return;
        }
        if (!res.ok) throw new Error(`Failed to load profile (status ${res.status})`);

        const data = await res.json();
        setStudent(data.student);
        // A record missing part of the core (program, year level, GPA):
        // onboarding first. Applications still load below.
        setAuthPhase(data.student.completion?.coreComplete === false ? 'needs-profile' : 'ready');

        const token = await getToken();
        const apps = await fetchApplicationsForStudent(data.student.studentNumber, token);
        if (!cancelled) {
          setApplications(apps);
          setApplicationsLoaded(true);
        }

        if (currentPage === 'login' || currentPage === 'landing') {
          // Replaces the sign-in page, so Back doesn't return to it.
          replaceNextEntry.current = true;
          // Onboarding comes first; the pending Apply waits for it.
          if (data.student.completion?.coreComplete === false || !(openPendingApply() || openPendingPage())) setCurrentPage('dashboard');
        }
      } catch (err) {
        // A failed profile fetch (network error, 5xx, etc) is NOT the same
        // as being signed out — the Clerk session is still perfectly
        // valid. Route to a dedicated error state instead of 'signed-out',
        // so this can never fall through the top-level guards below and
        // silently render the student shell over empty/default data.
        console.error('Failed to resolve auth state:', err);
        if (!cancelled) setAuthPhase('error');
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userLoaded, isSignedIn]);

  // Keep application statuses current while the student's tab is open:
  // 1) Refetch whenever the tab regains focus or becomes visible again —
  //    covers the common case of "admin approved it while the student had
  //    this tab in the background".
  // 2) Poll on an interval as a backstop for long-lived idle tabs that
  //    never lose focus.
  // Neither of these touches the admin side — role check keeps this a
  // no-op there.
  useEffect(() => {
    if (!isSignedIn || role !== 'student' || authPhase !== 'ready' || !student.studentNumber) return;

    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshApplications();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refreshApplications);

    const intervalId = window.setInterval(refreshApplications, 60000);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refreshApplications);
      window.clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, role, authPhase, student.studentNumber]);

  // Also refetch whenever the student navigates to a page that actually
  // displays application status, so moving around inside the app (not just
  // switching browser tabs) picks up the latest review outcome too.
  useEffect(() => {
    if (!isSignedIn || role !== 'student' || authPhase !== 'ready') return;
    if (currentPage === 'dashboard' || currentPage === 'explore') {
      refreshApplications();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, isSignedIn, role, authPhase]);

  // Logout handler — Clerk tears down its own session; we just reset the
  // app-specific state that was derived from it.
  const handleLogout = async () => {
    forgetShell();
    await signOut();
    setCurrentPage('landing');
    setSelectedScholarshipId(null);
    setResubmitApplication(null);
    setApplications([]);
    setStudent(defaultStudent);
    setOfficeHead(null);

    // Drafts are keyed by studentNumber in localStorage (ApplyScholarship.tsx),
    // which persists across accounts/browsers regardless of Clerk/Mongo state.
    // Clear them on logout so a new account never inherits a previous
    // student's in-progress draft, and so personal details and grades don't
    // stay on a shared computer (GPA Calculator drafts too).
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith('aniskolar_draft_') || k.startsWith('aniskolar_gpa_calculator_draft_'))
        .forEach(k => localStorage.removeItem(k));
    } catch {
      // ignore
    }
  };

  const handleNavigate = (page: string) => {
    // Plain navigation (sidebar, menus) opens Profile without a dialog;
    // editProfileSection sets the section right after this.
    setProfileEdit(null);
    setCurrentPage(page);
    if (page !== 'scholarship-details' && page !== 'apply-scholarship') {
      setSelectedScholarshipId(null);
    }
    if (page !== 'apply-scholarship') {
      setResubmitApplication(null);
    }
  };

  // In-page "Back to …" buttons: when the page they name is the one this
  // page was opened from, step back in history (so Back and the browser's
  // Back agree and pages don't pile up); otherwise open it.
  const goBackTo = (page: string) => {
    const prev = (window.history.state as HistoryEntryState | null)?.prev;
    const samePlace = prev?.page === page &&
      (page !== 'scholarship-details' || prev.scholarshipId === selectedScholarshipId);
    if (samePlace) window.history.back();
    else handleNavigate(page);
  };

  const handleViewScholarship = (id: string) => {
    setSelectedScholarshipId(id);
    setResubmitApplication(null);
    setCurrentPage('scholarship-details');
  };

  // After sign-in: the page asked for before signing in, if any.
  function openPendingPage(): boolean {
    let page: string | null = null;
    try { page = sessionStorage.getItem(PENDING_PAGE_KEY); sessionStorage.removeItem(PENDING_PAGE_KEY); } catch { /* no storage */ }
    if (page !== 'explore') return false;
    setCurrentPage('explore');
    return true;
  }

  // Signed out: "View All Scholarships" asks to sign in, then opens Explore.
  const handleExploreAll = () => {
    if (isSignedIn) { handleNavigate('explore'); return; }
    try { sessionStorage.setItem(PENDING_PAGE_KEY, 'explore'); } catch { /* no storage */ }
    setLoginNotice('Log in with your DLSU-D account to see all the scholarships you can apply for.');
    setCurrentPage('login');
  };

  // After sign-in: open the scholarship "Apply" was pressed on, if any.
  function openPendingApply(): boolean {
    let id: string | null = null;
    try { id = sessionStorage.getItem(PENDING_APPLY_KEY); sessionStorage.removeItem(PENDING_APPLY_KEY); } catch { /* no storage */ }
    const target = id ? (scholarships.find(s => s.id === id) ?? mockScholarships.find(s => s.id === id)) : undefined;
    if (!target) return false;
    setSelectedScholarshipId(target.id);
    setResubmitApplication(null);
    if (APPLY_CHECKS[target.id]) { setCurrentPage('scholarship-details'); setApplyCheckId(target.id); return true; }
    setCurrentPage(acceptsOnlineApplications(target) ? 'apply-scholarship' : 'scholarship-details');
    return true;
  }

  const handleApplyScholarship = (id: string, checked = false) => {
    if (!isSignedIn) {
      try { sessionStorage.setItem(PENDING_APPLY_KEY, id); } catch { /* no storage */ }
      setLoginNotice('Log in with your DLSU-D account to apply.');
      setCurrentPage('login');
      return;
    }
    // Only for some students (EBPSP, members-only): ask first.
    if (!checked && APPLY_CHECKS[id]) { setApplyCheckId(id); return; }
    // Outside its window the SFAG can't be applied for, nor POLCA from a
    // full college (the server refuses both too).
    if (applyBlock(id, holdings)) return;
    setSelectedScholarshipId(id);
    setResubmitApplication(null);
    // Info-only scholarships have no application form; show their details.
    const target = scholarships.find(s => s.id === id);
    setCurrentPage(target && !acceptsOnlineApplications(target) ? 'scholarship-details' : 'apply-scholarship');
  };

  // Entry point for "Resubmit Documents" in ScholarshipDetails. Fetches the
  // FULL application record (see fetchFullApplication) rather than trusting
  // the summary version already sitting in `applications` state, so
  // ApplyScholarship actually pre-fills from what's on file instead of
  // opening blank. Falls back to the summary version if the full fetch
  // fails — the form still opens, just without the deep pre-fill.
  const handleResubmitApplication = async (applicationId: string) => {
    const summary = applications.find(app => app.id === applicationId);
    if (!summary) return;

    setIsLoadingResubmit(true);
    const token = await getToken();
    const full = await fetchFullApplication(applicationId, token);
    setIsLoadingResubmit(false);

    const application = full ?? summary;
    setSelectedScholarshipId(application.scholarshipId);
    setResubmitApplication(application);
    setCurrentPage('apply-scholarship');
  };

  // Submit handler — optimistically shows the new application immediately,
  // then re-syncs with MongoDB to pick up the authoritative version
  // (e.g. server-generated referenceCode, timestamps).
  const handleSubmitApplication = async (newApp: Application) => {
    setApplications(prev => [newApp, ...prev]);

    const token = await getToken();
    const refreshed = await fetchApplicationsForStudent(student.studentNumber, token);
    if (refreshed.length > 0) {
      setApplications(refreshed);
    }
    // if refetch fails or returns empty, the optimistic update above stays as-is
  };

  // Resubmit handler — replaces the existing entry in place (same
  // application id) instead of appending a new one, then re-syncs with
  // MongoDB the same way handleSubmitApplication does.
  const handleResubmitApplicationSaved = async (updatedApp: Application) => {
    setApplications(prev => prev.map(app => (app.id === updatedApp.id ? updatedApp : app)));
    setResubmitApplication(null);

    const token = await getToken();
    const refreshed = await fetchApplicationsForStudent(student.studentNumber, token);
    if (refreshed.length > 0) {
      setApplications(refreshed);
    }
  };

  // Persists profile edits to the backend (PATCH /api/students/me) instead
  // of only updating local state — previously an edit in Profile.tsx would
  // look saved (toast + updated UI) but vanish on refresh since nothing
  // was ever sent to MongoDB. Falls back to the previous local state if
  // the request fails, so a failed save doesn't silently look successful.
  // Sends only the changed fields; resolves to whether the server saved
  // them and, if not, its message (e.g. a field verified by the office).
  const handleUpdateProfile = async (changes: ProfileChanges): Promise<SaveResult> => {
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE_URL}/api/students/me`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(changes)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Your changes couldn’t be saved. Please try again.' };
      }
      setStudent(data.student);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Couldn’t reach the server. Check your connection and try again.' };
    }
  };

  const activeScholarship = scholarships.find(s => s.id === selectedScholarshipId) || scholarships[0];

  // Renewal and duty hours are for scholars only: a student with at least
  // one approved application (the backend refuses everyone else too).
  const isScholar = applications.some(isCurrentScholarship);
  const isSfag = isSfagScholar(applications);
  const onScholarOnlyPage = SCHOLAR_ONLY_PAGES.includes(currentPage);
  const allowedHere = currentPage === 'duty-hours' ? isSfag : isScholar;
  useEffect(() => {
    if (onScholarOnlyPage && applicationsLoaded && !allowedHere) {
      replaceNextEntry.current = true;
      setCurrentPage('dashboard');
    }
  }, [onScholarOnlyPage, applicationsLoaded, allowedHere]);

  // Re-checked whenever an application's status changes (e.g. the SFAG
  // Grant gets approved). Only an approved scholarship can be held.
  const approvedKey = applications.filter(app => app.status === 'Approved').map(app => app.id).sort().join(',');
  useEffect(() => {
    if (!isSignedIn || role !== 'student' || !student.studentNumber || !approvedKey) {
      setHoldings(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const res = await fetch(`${API_BASE_URL}/api/students/me/holdings`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setHoldings({ held: data.held ?? [], exclusive: data.exclusive ?? null, slotsFull: data.slotsFull ?? [], details: data.details ?? [] });
      } catch {
        // Leave it: the server still refuses a conflicting application.
      }
    })();
    return () => { cancelled = true; };
  }, [isSignedIn, role, student.studentNumber, approvedKey, getToken, holdingsVersion]);

  // SFAG scholars: what their duty office posted to its scholars (not in
  // the public feed), shown with the other announcements.
  const [dutyAnnouncements, setDutyAnnouncements] = useState<Announcement[]>([]);
  useEffect(() => {
    if (!isSignedIn || role !== 'student' || !isSfag) { setDutyAnnouncements([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const res = await fetch(`${API_BASE_URL}/api/announcements/feed/duty`, { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
        if (!res.ok) return;
        const body = await res.json();
        if (!cancelled && Array.isArray(body.announcements)) setDutyAnnouncements(body.announcements);
      } catch {
        // Leave them out.
      }
    })();
    return () => { cancelled = true; };
  }, [isSignedIn, role, isSfag, getToken, liveTick]);
  const studentAnnouncements = useMemo(() => [...dutyAnnouncements, ...announcements], [dutyAnnouncements, announcements]);

  // SFAG scholars: this semester's duty hours, for the bell's "hours
  // completed" / "evaluated" notices. Checked on load and when the page
  // changes (cheap; the duty page itself loads the full log).
  const [dutyNotice, setDutyNotice] = useState<DutyNotice | null>(null);
  useEffect(() => {
    if (!isSignedIn || role !== 'student' || !isSfag) { setDutyNotice(null); return; }
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const res = await fetch(`${API_BASE_URL}/api/duty-hours/mine`, { headers: token ? { Authorization: `Bearer ${token}` } : undefined });
        if (!res.ok) return;
        const body = await res.json();
        const s = body.summary;
        const t = body.log;
        if (cancelled || !t) return;
        setDutyNotice({
          termKey: `${t.academicYear}|${t.term}`,
          termLabel: `${t.term}, A.Y. ${t.academicYear}–${t.academicYear + 1}`,
          office: t.officeAssigned || null,
          complete: !!(s?.required && s.completed >= s.required),
          evaluated: !!body.evaluated,
        });
      } catch {
        // No notice; the duty page still shows it.
      }
    })();
    return () => { cancelled = true; };
  }, [isSignedIn, role, isSfag, getToken, currentPage]);

  // Fetching the full application record before opening the resubmit form
  // (see handleResubmitApplication) — brief, but avoids a flash of the
  // scholarship-details page re-rendering underneath before the form swaps in.
  if (isLoadingResubmit) {
    return (
      <div className="min-h-dvh bg-slate-50"><FormSkeleton label="Opening your application" /></div>
    );
  }

  // Clerk is still figuring out whether there's an existing session —
  // avoid flashing the landing page or dashboard before that's known.
  // Shaped like the portal and page being opened (the one this browser
  // used last); the generic one for a first visit or the landing page.
  if (!userLoaded || authPhase === 'loading') {
    const shell = rememberedShell();
    if (shell === 'admin') return <AdminShellSkeleton view={rememberedAdminView()} />;
    if (shell === 'office') return <OfficeShellSkeleton />;
    if (shell === 'student' && currentPage !== 'landing') return <StudentShellSkeleton page={currentPage} />;
    return <AppSkeleton />;
  }

  // The head of a duty office.
  if (isSignedIn && authPhase === 'office' && officeHead) {
    return <Suspense fallback={<OfficeShellSkeleton />}><OfficePortal head={officeHead} onLogout={handleLogout} /></Suspense>;
  }

  // The Data Privacy Act notice comes before anything else a student does.
  // Staff and office heads never get here with it needed.
  const isNewStudent = authPhase === 'needs-profile' && !student.studentNumber;
  const needsConsent = isNewStudent
    ? consentedUserId !== user?.id
    : (authPhase === 'needs-profile' || authPhase === 'ready') && role === 'student' && student.privacyConsentNeeded === true;
  if (isSignedIn && needsConsent) {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-slate-50"><FormSkeleton label="Loading" /></div>}>
        <PrivacyConsentPage
          existing={!isNewStudent}
          onLogout={handleLogout}
          onAgreed={updated => {
            if (updated) setStudent(updated);
            else setConsentedUserId(user?.id ?? null);
            window.scrollTo({ top: 0 });
          }}
        />
      </Suspense>
    );
  }

  // Signed in with Clerk, but no academic profile in MongoDB yet.
  // (Structurally unreachable for admins — they're set to 'ready'
  // directly in the effect above and never hit the 404 branch.)
  if (isSignedIn && authPhase === 'needs-profile') {
    return (
      <Suspense fallback={<div className="min-h-dvh bg-slate-50"><FormSkeleton label="Loading" /></div>}>
      <CompleteProfilePage
        existing={student.studentNumber ? student : undefined}
        onComplete={completedStudent => {
          setStudent(completedStudent);
          setAuthPhase('ready');
          replaceNextEntry.current = currentPage !== 'dashboard';
          if (!openPendingApply()) setCurrentPage('dashboard');
        }}
      />
      </Suspense>
    );
  }

  // Signed in with Clerk, but the /api/students/me lookup itself failed
  // (network error, backend 5xx, etc). Deliberately NOT the student
  // dashboard and NOT the landing page — surfacing this honestly instead
  // of silently rendering an empty portal is the whole point of this state.
  if (isSignedIn && authPhase === 'error') {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-slate-50 px-4">
        <div className="text-center space-y-4 max-w-sm">
          <p className="font-display font-bold text-slate-900">Couldn't load your profile</p>
          <p className="text-xs text-slate-500 leading-relaxed">
            Something went wrong reaching the server. Please check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center font-display font-bold uppercase text-xs tracking-wider text-white bg-brand-green hover:bg-brand-green-dark px-5 py-3 rounded-xl transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    if (!isSignedIn) {
      switch (currentPage) {
        case 'login':
          return <LoginPage onBackToLanding={() => goBackTo('landing')} notice={loginNotice} />;
        case 'scholarship-details':
          return (
            <PublicLayout onLoginClick={() => handleNavigate('login')} onLogoClick={() => handleNavigate('landing')}>
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <ScholarshipDetails
                  scholarship={activeScholarship}
                  applications={applications}
                  announcements={announcements}
                  onBack={() => goBackTo('landing')}
                  onApply={handleApplyScholarship}
                />
              </div>
            </PublicLayout>
          );
        case 'landing':
        default:
          return (
            <PublicLayout onLoginClick={() => handleNavigate('login')} onLogoClick={() => handleNavigate('landing')}>
              <LandingPage
                onLoginClick={() => handleNavigate('login')}
                onApplyClick={handleApplyScholarship}
                onExploreClick={handleExploreAll}
                onViewScholarship={handleViewScholarship}
                scholarships={scholarships}
                announcements={announcements}
                announcementsLoaded={announcementsLoaded}
              />
            </PublicLayout>
          );
      }
    } else {
      const pageTitleMap: Record<string, string> = {
        dashboard: 'Dashboard',
        explore: 'Explore Grants',
        'my-scholarship': 'My Scholarship',
        applications: 'My Applications',
        'gpa-calculator': 'GPA Calculator',
        renewals: 'Renewal',
        'duty-hours': 'Duty Hours',
        messages: 'Messages',
        'scholarship-details': 'Scholarship Details',
        'apply-scholarship': 'Scholarship Digital Application',
        announcements: 'Announcements',
        profile: 'Profile',
        notifications: 'Notifications',
        'account-security': 'Account Security'
      };

      const title = pageTitleMap[currentPage] || 'Student Portal';

      if (role === 'admin') {
        return <Suspense fallback={<AdminShellSkeleton view={rememberedAdminView()} />}><AdminDashboard onLogout={handleLogout} /></Suspense>;
      }

      return (
        <>
        {applyCheckId && APPLY_CHECKS[applyCheckId] && (
          <ApplyCheckDialog
            scholarshipName={scholarships.find(s => s.id === applyCheckId)?.name ?? ''}
            check={APPLY_CHECKS[applyCheckId]}
            onClose={() => setApplyCheckId(null)}
            onApply={() => { const id = applyCheckId; setApplyCheckId(null); handleApplyScholarship(id, true); }}
            onDetails={() => { const id = applyCheckId; setApplyCheckId(null); handleViewScholarship(id); }}
          />
        )}
        <StudentLayout
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onViewScholarship={handleViewScholarship}
          student={student}
          applications={applications}
          heldScholarships={holdings?.held ?? []}
          dutyNotice={dutyNotice}
          announcements={studentAnnouncements}
          onLogout={handleLogout}
          pageTitle={title}
        >
          <Suspense fallback={<StudentPageSkeleton page={currentPage} />}>
          {(() => {
            switch (currentPage) {
              case 'explore':
                return (
                  <ExploreGrants
                    scholarships={scholarships}
                    applications={applications}
                    student={student}
                    holdings={holdings}
                    onViewDetails={handleViewScholarship}
                    onApply={handleApplyScholarship}
                    onNavigate={handleNavigate}
                  />
                );
              case 'my-scholarship':
                return (
                  <MyScholarship
                    holdings={holdings}
                    scholarships={scholarships}
                    applications={applications}
                    onNavigate={handleNavigate}
                    onViewScholarship={handleViewScholarship}
                    onChosen={() => { setHoldingsVersion(v => v + 1); refreshApplications(); }}
                  />
                );
              case 'applications':
                return (
                  <MyApplications
                    applications={applications}
                    onViewScholarship={handleViewScholarship}
                    onResubmit={handleResubmitApplication}
                    onNavigate={handleNavigate}
                  />
                );
              case 'gpa-calculator':
                return (
                  <GPACalculator
                    student={student}
                    scholarships={scholarships}
                    applications={applications}
                    onUpdateProfile={handleUpdateProfile}
                    onViewScholarship={handleViewScholarship}
                  />
                );
              case 'renewals':
                return isScholar ? <Renewals /> : null;
              case 'duty-hours':
                // Former SFAG scholars keep a read-only view; logging needs the SFAG held now.
                return isSfag ? <DutyHours student={student} canLog={holdings ? holdings.held.some(h => h.scholarshipId === 's1') : true} /> : null;
              case 'messages':
                return <Messages applications={applications} />;
              case 'scholarship-details':
                return (
                  <ScholarshipDetails
                    scholarship={activeScholarship}
                    applications={applications}
                    announcements={studentAnnouncements}
                    onBack={() => goBackTo('explore')}
                    onApply={handleApplyScholarship}
                    onResubmit={handleResubmitApplication}
                    onViewApplications={() => handleNavigate('applications')}
                    blockedReason={applyBlock(activeScholarship.id, holdings) ?? applicationWindow(activeScholarship)}
                    notice={acceptsOnlineApplications(activeScholarship) ? holdingNotice(activeScholarship.id, holdings) : null}
                  />
                );
              case 'apply-scholarship':
                return (
                  <ApplyScholarship
                    scholarship={activeScholarship}
                    student={student}
                    onBack={() => goBackTo('scholarship-details')}
                    onSubmitApplication={handleSubmitApplication}
                    onResubmitApplication={handleResubmitApplicationSaved}
                    existingApplication={resubmitApplication ?? undefined}
                    onUpdateProfile={handleUpdateProfile}
                  />
                );
              case 'announcements':
                return <Announcements announcements={studentAnnouncements} scholarships={scholarships} />;
              case 'notifications':
                return (
                  <NotificationsPage
                    student={student}
                    applications={applications}
                    dutyNotice={dutyNotice}
                    announcements={studentAnnouncements}
                    onNavigate={handleNavigate}
                    onViewScholarship={handleViewScholarship}
                  />
                );
              case 'account-security':
                return <div className="mx-auto max-w-3xl"><AccountSecurity /></div>;
              case 'profile':
                return (
                  <Profile
                    key={profileEdit ?? 'profile'}
                    student={student}
                    onUpdateProfile={handleUpdateProfile}
                    onStudentUpdated={setStudent}
                    initialEdit={profileEdit}
                  />
                );
              case 'dashboard':
              default:
                return (
                  <Dashboard
                    scholarships={scholarships}
                    announcements={studentAnnouncements}
                    applications={applications}
                    student={student}
                    holdings={holdings}
                    onNavigate={handleNavigate}
                    onViewScholarship={handleViewScholarship}
                    onEditProfileSection={editProfileSection}
                  />
                );
            }
          })()}
          </Suspense>
        </StudentLayout>
        </>
      );
    }
  };

  return <div className="antialiased text-slate-800"><Suspense fallback={<AppSkeleton />}>{renderContent()}</Suspense></div>;
}