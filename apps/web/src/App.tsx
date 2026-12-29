import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { isStaff, useAuth, useMe, wasSignedOut } from "./auth";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { BrandMark, Spinner, useTitle } from "./components/ui";
import { Icon } from "./components/Icon";
import type { ThemePref } from "./theme";
import { StreakChip, StreakProvider } from "./streak";
import { PrefsProvider, usePrefs } from "./prefs";
import { usePhone } from "./phone";
import { Link, match, NavLink, useRouter } from "./router";
import { Account } from "./pages/Account";
import { Admin } from "./pages/admin/Admin";
import { CertificationsPage, useSiteFeatures } from "./pages/Certifications";
import { Archive } from "./pages/Archive";
import { ForgotPassword, Login, ResetPassword, Signup } from "./pages/AuthPages";
import { HistoryPage } from "./pages/History";
import { CertificatePage } from "./pages/Certificate";
import { LaptopOnly, PhoneToday } from "./pages/PhoneHome";
import { ProblemPage } from "./pages/Problem";
import { SubmissionPage } from "./pages/Submission";
import { Today } from "./pages/Today";
import { TrackPage, TracksPage } from "./pages/Tracks";
import { LANDING_ONLY } from "./site";

/** Pages reachable without an account. "/" is the landing page while signed out. */
const PUBLIC = ["/welcome", "/login", "/signup", "/forgot-password", "/reset-password"];

// Its own chunk: GSAP and Lenis are only downloaded by people who see the landing page.
const Landing = lazy(() => import("./landing/Landing"));

export function App() {
  const { user, bootError } = useAuth();
  const { path, search, navigate } = useRouter();
  const isPublic = PUBLIC.includes(path);
  // While /api/me is in flight, a browser that was signed out last time gets the landing page straight away.
  const [hintOut] = useState(wasSignedOut);
  const isLanding = LANDING_ONLY || path === "/welcome" || (path === "/" && (user === null || (user === undefined && hintOut)));

  // Signed out on a private page: go to login and come back afterwards.
  useEffect(() => {
    if (LANDING_ONLY) return;
    if (user === null && !isPublic && path !== "/" && !path.startsWith("/certificates/")) {
      // A referral link: its code is also an invite. The landing says what the programme is; signing up or logging
      // in from there comes back here with the code.
      const ref = path === "/certifications" && search.get("ref");
      if (ref) return navigate(`/welcome?code=${encodeURIComponent(ref)}&next=${encodeURIComponent(path + window.location.search)}`, { replace: true });
      navigate(`/login?next=${encodeURIComponent(path + window.location.search)}`, { replace: true });
    }
    // Signed in on login/signup: nothing to do there.
    if (user && (path === "/login" || path === "/signup")) navigate(safeNext(search.get("next")), { replace: true });
  }, [user, isPublic, path, search, navigate]);

  if (isLanding) {
    return (
      <Suspense fallback={<div className="auth-wrap"><Spinner label="Loading…" /></div>}>
        <Landing />
      </Suspense>
    );
  }

  const cert = match("/certificates/:id", path);
  if (cert) return <CertificatePage key={cert.id} id={cert.id!} />;

  if (user === undefined) {
    return (
      <div className="auth-wrap">
        <Spinner label="Loading…" />
      </div>
    );
  }

  if (isPublic || !user) {
    return (
      <>
        {bootError && <div className="notice notice-bad" style={{ borderRadius: 0 }}>{bootError}</div>}
        {path === "/signup" ? <Signup /> : path === "/forgot-password" ? <ForgotPassword /> : path === "/reset-password" ? <ResetPassword /> : <Login />}
      </>
    );
  }

  return (
    <PrefsProvider>
      <StreakProvider>
        <TopBar />
        <ErrorBoundary resetKey={path}>
          <Routes />
        </ErrorBoundary>
      </StreakProvider>
    </PrefsProvider>
  );
}

/** Only same-site paths, so ?next= can't send anyone off-site. */
export function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function Routes(): ReactNode {
  const { path } = useRouter();
  const me = useMe();
  const phone = usePhone();
  let m: Record<string, string> | null;
  // Phones: this week's progress, the lessons and the account. Everything else needs a laptop.
  if (phone) {
    if (match("/", path) || match("/tracks", path)) return <PhoneToday />;
    if ((m = match("/tracks/:pattern", path))) return <TrackPage key={m.pattern} pattern={m.pattern!} phone />;
    if (match("/certifications", path)) return <CertificationsPage />;
    if (match("/account", path)) return <Account />;
    if (path.startsWith("/p/") || ["/archive", "/history", "/admin"].some((p) => path === p || path.startsWith(`${p}/`)) || path.startsWith("/submissions/")) return <LaptopOnly />;
    return <NotFound />;
  }
  if (match("/", path)) return <Today />;
  if (match("/archive", path)) return <Archive />;
  if ((m = match("/p/:slug", path))) return <ProblemPage key={m.slug} slug={m.slug!} />;
  if (match("/certifications", path)) return <CertificationsPage />;
  if (match("/tracks", path)) return <TracksPage />;
  if ((m = match("/tracks/:pattern", path))) return <TrackPage key={m.pattern} pattern={m.pattern!} />;
  if (match("/history", path)) return <HistoryPage />;
  if ((m = match("/submissions/:id", path)) && /^\d+$/.test(m.id!)) return <SubmissionPage id={Number(m.id)} />;
  if (match("/account", path)) return <Account />;
  if (isStaff(me) && (path === "/admin" || path.startsWith("/admin/"))) return <Admin />;
  return <NotFound />;
}

function NotFound() {
  useTitle("Page not found");
  return (
    <main className="page fluid">
      <div className="page-head">
        <div>
          <h1>Page not found</h1>
          <p>There's nothing at this address. It may have been a typo, or a link to a page that moved.</p>
        </div>
      </div>
      <Link to="/" className="btn btn-primary">Go to Today</Link>
    </main>
  );
}

function TopBar() {
  const me = useMe();
  const features = useSiteFeatures();
  const { logout } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const phone = usePhone();
  if (phone) {
    // Phones: no nav (Today holds the lessons); the account icon leads to settings and Log out.
    return (
      <header className="topbar topbar-phone">
        <Link to="/" className="brand" aria-label="dailyDSA home">
          <BrandMark />
          <span>daily<b>DSA</b></span>
        </Link>
        <div className="spacer" />
        <div className="who">
          <StreakChip />
          <ThemeButton />
          <NavLink to="/account" className="icon-btn" aria-label={`Your account (${me.name})`} title="Your account">
            <Icon name="user" />
          </NavLink>
        </div>
      </header>
    );
  }
  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="dailyDSA home">
        <BrandMark />
        <span>daily<b>DSA</b></span>
      </Link>
      <nav className="nav" aria-label="Main">
        <NavLink to="/" exact>Today</NavLink>
        <NavLink to="/archive">Archive</NavLink>
        <NavLink to="/tracks">Tracks</NavLink>
        {features?.certifications && <NavLink to="/certifications">Certifications</NavLink>}
        <NavLink to="/history">History</NavLink>
        {isStaff(me) && <NavLink to="/admin">Admin</NavLink>}
      </nav>
      <div className="spacer" />
      <div className="who">
        <StreakChip />
        <ThemeButton />
        <Link to="/account" className="who-me" title={`${me.email}: your account and preferences`}>
          <Icon name="user" />
          <span className="who-name">{me.name}</span>
          <Icon name="chevron" className="icon who-chev" />
        </Link>
        <button
          className="logout"
          disabled={leaving}
          onClick={() => {
            setLeaving(true);
            void logout().finally(() => setLeaving(false));
          }}
        >
          {leaving ? "Logging out…" : "Log out"}
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M6 2.75H3.75a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1H6M10 5l3 3-3 3M13 8H6.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </header>
  );
}

const NEXT_THEME: Record<ThemePref, ThemePref> = { auto: "light", light: "dark", dark: "auto" };
const THEME_LABEL: Record<ThemePref, string> = { auto: "Theme follows your system", light: "Light theme", dark: "Dark theme" };

/** Cycles system → light → dark. The icon shows the current choice; it's saved with the account. */
function ThemeButton() {
  const { prefs, save } = usePrefs();
  const t: ThemePref = prefs.theme;
  const next = NEXT_THEME[t];
  return (
    <button
      type="button"
      className="icon-btn theme-btn"
      onClick={() => void save({ theme: next }).catch(() => {})}
      aria-label={`${THEME_LABEL[t]}. Switch to ${next === "auto" ? "the system theme" : `the ${next} theme`}`}
      title={THEME_LABEL[t]}
    >
      <Icon name={t === "auto" ? "auto" : t === "light" ? "sun" : "moon"} />
    </button>
  );
}
