import type { Pool, ProblemKind, Role, TimeLimits } from "./problem.js";
import type { Lang } from "./lang.js";
import type { JudgeResult, Verdict } from "./verdict.js";

/** Error body of every non-2xx /api response. `details` lists per-field problems for `invalid_request`. */
export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: { path: string; message: string }[];
  };
}

/** GET /api/me, and the body of a successful signup/login. */
export interface Me {
  id: number;
  email: string;
  name: string;
  role: Role;
}

/** How far the signed-in user got with a problem. */
export type SolveStatus = "solved" | "attempted" | "new";

/** One day of the daily problem as the signed-in user sees it. Days are IST dates, YYYY-MM-DD. */
export interface DailyEntry {
  day: string;
  weekend: boolean;
  problem: { slug: string; title: string };
  status: SolveStatus;
  /** ISO timestamp of the user's first accepted submit. */
  solvedAt: string | null;
  /** Only once the user solved the problem or unlocked its solutions; otherwise hidden. */
  pattern: { slug: string; name: string } | null;
  /** Set when the problem was already the daily on an earlier day: show it as review. */
  review: { lastShownOn: string } | null;
}

/** GET / PUT /api/me/settings (PUT takes any subset of the fields). Saved on the server, so they follow the member. */
export interface MeSettings {
  /** The streak-saver email at 21:00 IST when today's daily is still open. */
  remindStreak: boolean;
  /** The weekly recap email, Monday 08:00 IST. */
  weeklyRecap: boolean;
  /** The language the editor opens in; null = the last one used in this browser. */
  defaultLang: Lang | null;
  /** Editor font size in px (11–22); null = the default, 14. */
  editorFontSize: number | null;
  /** "auto" follows the OS; null = never chosen on the server (the browser's own choice stands). */
  theme: "auto" | "light" | "dark" | null;
}

/** GET /api/me/streak: the streak chip in the top bar. Same rule as Today's streak card. */
export interface MeStreak {
  /** Days in a row whose daily was solved by the end of that IST day, ending today (or yesterday while today's is open). */
  days: number;
  /** Today's daily is solved (today's square is filled). */
  todayDone: boolean;
  /** ISO timestamp of the next IST midnight, when the streak may change without a solve. */
  nextRolloverAt: string;
}

/** GET /api/me/recap?week= — a week in review (default: last week). Today shows it on Mondays. */
export interface WeeklyRecap {
  /** Monday of the week looked back on. */
  week: string;
  /** The track that ran that week and how many of its ladder problems the member has solved. */
  track: { slug: string; title: string; solved: number; ladder: number } | null;
  /** The member's daily problems that week, and how many were solved on their own day. */
  daily: { days: number; solvedOnTime: number };
  /** The group: (member, daily) pairs of that week, and how many of them are solved. */
  group: { members: number; solved: number; possible: number };
  /**
   * Best and weakest pattern so far, by solved / tried, where a solve after hints or the solutions
   * (`helped`) counts half. Both null below 2 patterns, or when every pattern scores the same.
   */
  strongest: { slug: string; name: string; solved: number; tried: number; helped: number } | null;
  weakest: { slug: string; name: string; solved: number; tried: number; helped: number } | null;
}

/** GET /api/daily/today */
export interface DailyToday extends DailyEntry {
  /** ISO timestamp of the next IST midnight, for a countdown. */
  nextRolloverAt: string;
  /**
   * The group today: how many active members have solved today's problem, out of how many, and
   * who (earliest first; `you` = the caller). `solvers` is missing from servers before 2026-11-12.
   */
  pulse: { solved: number; members: number; solvers?: { name: string; solvedAt: string; you: boolean }[] };
  /** The statement's first sentence (Markdown, may hold $maths$), for a one-line hook. */
  hook: string | null;
  /** IST day the caller's account was made: the 30-day grid starts there. */
  joinedOn: string;
  /**
   * Saturday and Sunday only: whether today's problem has the pattern of this week's track (the
   * usual pick), or is a review of another one (no weekend problem of it left, or a pin). Missing on
   * weekdays, which mix every pattern, so it never gives a weekday pattern away.
   */
  weekTrack?: boolean;
}

/** POST /api/tracks/:pattern/lesson-read */
export interface LessonRead {
  lessonReadAt: string;
}

/** GET /api/daily?before=&limit= — newest first; pass `nextBefore` as `before` for the next page. */
export interface DailyArchive {
  days: DailyEntry[];
  nextBefore: string | null;
}

/** GET /api/problems/:slug — everything the problem page and editor need. */
export interface ProblemView {
  slug: string;
  title: string;
  kind: ProblemKind;
  statementMd: string;
  /** The first tests, shown on the page and used by Run. `output` is the reference answer. */
  samples: { input: string; output: string }[];
  /** A checker grades the output, so any valid answer is accepted, not only the one shown. */
  anyValidAnswer: boolean;
  /** Editor start code per language (input already read, solver writes solve()). */
  templates: Record<Lang, string>;
  limits: { timeMs: TimeLimits; memoryMb: number; outputMb: number };
  status: SolveStatus;
  solvedAt: string | null;
  /** Submits judged so far (IE excluded, so CE counts). Right after the first Accepted: the submits it took. */
  submits: number;
  /** Solved, but only after opening the solutions. */
  solvedAfterSolutions: boolean;
  solutionsUnlocked: boolean;
  /** "Show solutions" button: after a real (non-CE) attempt, until unlocked. */
  canUnlockSolutions: boolean;
  /**
   * Track problems: always (the track is the pattern). Daily: only after solve/unlock.
   * `trackOpen`: the pattern's track has started running (its first week has begun), so the page
   * links to it; otherwise "a track for this pattern is coming".
   */
  pattern: { slug: string; name: string; trackOpen: boolean } | null;
  /**
   * Track problems only: the ladder position, how many hints exist / were taken, and the bodies
   * (Markdown) of the hints taken so far, level 1 first.
   */
  track: { position: number; hints: number; hintsUsed: number; revealed: string[] } | null;
  /** IST days this problem was the daily (oldest first, never after today). */
  dailyDays: string[];
  /** The user's latest code per language (Run or Submit), so the editor reopens where they left off. */
  lastCode: Partial<Record<Lang, string>>;
  /** The user's private note ("what gave it away"); only they see it. Written once solved. */
  note: string | null;
  /** In the member's running final test: the time left when this was sent, and the test's problems in order. */
  test: { leftMs: number; problems: TestProblem[] } | null;
}

/** PUT /api/problems/:slug/note — once solved (else 403 `not_solved`); empty or blank clears it. Max 2000 characters. */
export interface NoteRequest {
  note: string;
}

export type SubmissionKind = "run" | "submit";
export type SubmissionStatus = "queued" | "running" | "done";

/** POST /api/problems/:slug/run — the samples, plus `customInput` as an extra test if non-empty. */
export interface RunRequest {
  lang: Lang;
  code: string;
  customInput?: string;
}

/** POST /api/problems/:slug/submit — every test, stopping at the first failure. */
export interface SubmitRequest {
  lang: Lang;
  code: string;
}

/** 202 answer to Run/Submit; poll GET /api/submissions/:id about once a second. */
export interface SubmissionQueued {
  id: number;
  status: "queued";
}

/** GET /api/submissions/:id */
export interface SubmissionView {
  id: number;
  /** anyValidAnswer: a checker grades the output, so a diff against Expected would mislead. */
  problem: { slug: string; title: string; anyValidAnswer: boolean };
  kind: SubmissionKind;
  lang: Lang;
  code: string;
  status: SubmissionStatus;
  /** While queued/running: 1 = being judged or next. */
  queuePosition: number | null;
  verdict: Verdict | null;
  /** Hidden tests only carry input/output when they are the first failure. */
  result: JudgeResult | null;
  createdAt: string;
  finishedAt: string | null;
  /** The viewer may ask the AI to explain this failure (their own, failing, AI on). */
  explainable: boolean;
}

/**
 * POST /api/submissions/:id/explain (body: { acceptNotice?: true }) answers with server-sent events:
 * `text` (a JSON string to append), `reset` (clear what was shown: a regeneration follows), `done`
 * ({ cached, fallback }) or `error` ({ code, message }). Before the member's first use it answers
 * 409 `ai_notice` with AI_NOTICE as the message; send again with acceptNotice: true.
 */
export type ExplainEventName = "text" | "reset" | "done" | "error";

/** PLAN §14 rules, "Disclosed": shown once before the first AI use, and on the Account page. */
export const AI_NOTICE =
  "AI help sends your code, the failing test, the problem statement and what you write to the coach to an outside AI provider to write the answer. " +
  "The request and answer are kept for 30 days to fix problems, then deleted; the token counts are kept. " +
  "Asking the coach, or using AI help on a wrong answer, a time or memory limit or a runtime error, marks the problem \"solved with AI help\" in your history, like hints (a compile error doesn't count).";

export interface CoachMessage {
  role: "user" | "assistant";
  text: string;
  at: string;
}

/**
 * GET /api/problems/:slug/coach (PLAN §14.3). "off": no AI provider, or switched off by an admin.
 * "locked": opens after the first real attempt (a Submit that compiles), like Show solutions.
 */
export interface CoachView {
  state: "off" | "locked" | "open";
  /** The conversation so far, oldest first (kept 30 days). */
  messages: CoachMessage[];
  /** Questions left today on this problem, of `perDay`. */
  left: number;
  perDay: number;
}

/**
 * POST /api/problems/:slug/coach, answered with the same events as Explain; `done` carries
 * CoachDone. The first use needs acceptNotice: true (409 `ai_notice`, like Explain).
 */
export interface CoachRequest {
  message: string;
  lang: Lang;
  /** What is in the editor now. */
  code: string;
  acceptNotice?: boolean;
}
export interface CoachDone {
  fallback: boolean;
  left: number;
}
export const COACH_MAX_MESSAGE = 1000;

/** What a certificate needs (PLAN §16.3). `againDays`: a problem whose solution was opened first counts once it is solved this much later. */
export const PROGRAMME = { weeks: 12, trackWeeks: 8, ladderSize: 5, ladder: 40, practice: 15, activeWeeks: 10, againDays: 7 };

/** The final test (PLAN §16.3): opens in week `week`; a second attempt waits `gapDays` and gets other problems. */
export const FINAL_TEST = { week: 12, problems: 4, toPass: 3, hours: 3, attempts: 2, gapDays: 7 };

export interface TestProblem {
  slug: string;
  title: string;
  solved: boolean;
  /** Submits so far, judged or not. */
  submits: number;
}

export interface TestAttempt {
  id: number;
  startedAt: string;
  /** When it ended or will end. */
  endsAt: string;
  running: boolean;
  /** Over, but the judge still has something from it: the result can change. */
  judging: boolean;
  problems: TestProblem[];
  solved: number;
  passed: boolean;
}

/** An enrolled member's final test. Oldest attempt first. */
export interface TestView {
  /**
   * locked: opens on `opensOn` (week 12, or the wait before a second attempt). preparing: not enough
   * unseen problems yet. ready: can start now. running. passed. failed: no attempts left.
   */
  state: "locked" | "preparing" | "ready" | "running" | "passed" | "failed";
  opensOn: string | null;
  attemptsLeft: number;
  /** While running: ms left when this was sent, so a wrong clock in the browser doesn't matter. */
  leftMs: number | null;
  attempts: TestAttempt[];
}

/** Admin review (PLAN §16.3), open once every other requirement is met. */
export interface ReviewStatus {
  /** not_ready: something is still missing. returned: sent back with `reason`, until the member asks again. */
  state: "not_ready" | "waiting" | "returned" | "approved";
  /** Name for the certificate, once the member has confirmed it. Only an admin can change it after that. */
  name: string | null;
  reason: string | null;
  decidedAt: string | null;
  /** Made on approval. `sample`: no business and signer were configured yet. */
  certificate: { id: string; sample: boolean; revoked: { at: string; reason: string } | null } | null;
}

export const CERTIFICATE_TITLE = "Certificate of Internship";
export const CERTIFICATE_TEXT = `completed a ${PROGRAMME.weeks}-week internship in data structures and algorithms: training and assessment.`;

/** GET /api/certificates/:id, open to anyone with the ID (PLAN §16.7); /pdf has the same as a file. */
export interface CertificateView {
  id: string;
  name: string;
  /** IST days: the start of the programme, and the approval. */
  startedOn: string;
  completedOn: string;
  status: "valid" | "revoked" | "sample";
  issuer: string;
  signer: { name: string; title: string };
}

/** The made-up certificate shown before anyone has one. It has a public page, a PDF and a QR code like a real one. */
export const SAMPLE_CERTIFICATE: CertificateView = {
  id: "SAMPLE-0000", name: "Sample Student", startedOn: "2026-01-05", completedOn: "2026-03-30", status: "sample",
  issuer: "dailyDSA", signer: { name: "Sample Signatory", title: "Programme Director" },
};

/** GET /api/admin/reviews (admin): waiting ones first, then sent back, then approved. */
export interface ReviewItem extends ReviewStatus {
  enrolmentId: number;
  user: { id: number; name: string; email: string };
  startsOn: string;
}

export interface ReviewSolve {
  slug: string;
  title: string;
  kind: "track" | "daily";
  solvedAt: string;
  lang: Lang;
  submits: number;
  /** Hints taken and AI used before it was solved. */
  hints: number;
  ai: boolean;
  /** The solution was open: `solvedAt` is the solve that counts, PROGRAMME.againDays or more later. */
  again: boolean;
}

export interface ReviewCode {
  submissionId: number;
  at: string;
  lang: Lang;
  verdict: Verdict | null;
  code: string;
}

/** An accepted submission much like another member's on the same problem. */
export interface ReviewCopy {
  problem: { slug: string; title: string };
  /** 0–100. `identical`: the same down to the names; only comments and spacing may differ. */
  score: number;
  identical: boolean;
  mine: ReviewCode;
  other: ReviewCode & { user: { id: number; name: string; email: string } };
}

/** GET /api/admin/reviews/:enrolmentId (admin): everything the decision rests on. */
export interface ReviewDetail extends ReviewItem {
  endsOn: string;
  progress: ProgrammeView["progress"];
  /** Problems solved in each week since the start, the last one being the current week. */
  weeks: number[];
  /** Oldest first. The code is the first accepted submission, or the last one when none was. */
  tests: { startedAt: string; endsAt: string; solved: number; passed: boolean; problems: { title: string; submits: number; solved: boolean; code: ReviewCode | null }[] }[];
  /** Those that count, newest first. */
  solves: ReviewSolve[];
  /** Most alike first, at most REVIEW_COPIES per problem; `moreCopies` were left out. */
  copies: ReviewCopy[];
  moreCopies: number;
  /** Oldest first. */
  decisions: { decision: "approved" | "returned"; reason: string | null; at: string; by: { id: number; name: string } | null; askedAgainAt: string | null }[];
}
/** Pairs of submissions this alike (percent) are shown to the reviewer. */
export const REVIEW_ALIKE = 80;
export const REVIEW_COPIES = 3;

/** GET /api/landing (public): what the landing page may mention. */
export interface LandingFeatures {
  /** The certification programme and its price are shown. */
  certifications: boolean;
  /** "Explain this failure" works. */
  explainer: boolean;
}

/** An invite request from the landing page (admins). */
export interface InviteRequest {
  id: number;
  email: string;
  name: string;
  note: string;
  /** Asked about the certification programme. */
  certificate: boolean;
  requestedAt: string;
  /** The code sent; null before that, or once the code was deleted. */
  code: string | null;
  invitedAt: string | null;
  /** An account with this email exists. */
  joined: boolean;
}

/** POST /api/admin/invite-requests/:id/send */
export interface InviteSent {
  request: InviteRequest;
  link: string;
  /** false = the mail couldn't be sent; pass the link on by hand. */
  emailed: boolean;
}

/** GET /api/features: optional tabs that are switched on. */
export interface SiteFeatures {
  certifications: boolean;
}

/** GET /api/programme (404 while the Certifications switch is off). */
export interface ProgrammeView {
  price: { list: number; now: number };
  /** How to pay (PROGRAMME_CONTACT); null = enrolment isn't open yet. */
  contact: string | null;
  /** `endsOn`: the first day the 12 weeks are over. */
  enrolment: { startsOn: string; endsOn: string } | null;
  weeks: {
    week: number;
    pattern: { slug: string; name: string };
    /** Its track is written. */
    ready: boolean;
    open: boolean;
    /** Enrolled members only, while it isn't open. */
    opensOn: string | null;
    /** Solved without opening the solution first, or again PROGRAMME.againDays after opening it. */
    solved: number;
    /** Solution opened, so it doesn't count yet: a solve on `from` or later does. */
    again: { slug: string; title: string; from: string }[];
    total: number;
  }[];
  /** Out of PROGRAMME.*; practice and active weeks count from the start day. */
  progress: { ladder: number; practice: number; activeWeeks: number };
  /** Null for members who aren't enrolled. */
  test: TestView | null;
  /** Null for members who aren't enrolled. */
  review: ReviewStatus | null;
  referral: {
    /** Also an invite code: friends can sign up with it. */
    code: string;
    /** Accounts made with it. */
    joined: number;
    rewards: { id: number; enrolledOn: string; amountInr: number; state: NonNullable<Enrolment["referral"]>["state"] }[];
  };
}

/** Price of the certification programme in whole rupees (PLAN §16.6). */
export const PROGRAMME_PRICE_INR = { list: 4999, now: 2999 };
/** Sign-ups one member's referral code allows; an admin can change it per code (Admin → Invite codes). */
export const REFERRAL_SIGNUPS = 50;
/** Share of the amount paid, without tax, that goes to the member who referred the buyer. */
export const REFERRAL_PERCENT = 20;
/** Days the reward waits after the payment or the start, whichever is later. 0 while there is no refund rule. */
export const REFERRAL_HOLD_DAYS = 0;
/** Whole rupees, rounded down. */
export const referralReward = (amountInr: number, taxInr: number) => Math.floor(((amountInr - taxInr) * REFERRAL_PERCENT) / 100);

/** GET /api/admin/enrolments (admin): running ones first, then cancelled ones. */
export interface Enrolment {
  id: number;
  user: { id: number; name: string; email: string };
  /** IST day week 1 opens. */
  startsOn: string;
  amountInr: number;
  /** Tax included in amountInr. */
  taxInr: number;
  paidOn: string;
  reference: string;
  createdAt: string;
  createdBy: { id: number; name: string } | null;
  cancelled: { at: string; reason: string } | null;
  /** Final test: attempts used, most problems solved in one, and whether that passed. */
  test: { attempts: number; best: number; passed: boolean };
  referral: {
    by: { id: number; name: string; email: string };
    amountInr: number;
    /** First IST day it can be paid. */
    payableFrom: string;
    /** "void": the enrolment was cancelled before the reward was paid. */
    state: "waiting" | "due" | "paid" | "void";
    paid: { at: string; reference: string } | null;
  } | null;
}

/** POST /api/admin/enrolments: a member has paid (outside the site). */
export interface EnrolRequest {
  email: string;
  startsOn: string;
  amountInr: number;
  taxInr: number;
  paidOn: string;
  reference: string;
  /** Email of the member who brought them in; without it, whoever's referral link they opened first. */
  referredBy?: string;
}

/** One switch on GET /api/admin/features (admin); PATCH /api/admin/features/:key {enabled} flips it. */
export interface FeatureFlag {
  key: string;
  name: string;
  /** What solvers lose when it is off. */
  description: string;
  enabled: boolean;
  updatedAt: string;
  updatedBy: { id: number; name: string } | null;
}
export interface FeatureFlags {
  /** False when the server has no AI provider: AI features stay off whatever their switch says. */
  aiConfigured: boolean;
  features: FeatureFlag[];
}

/** One row of GET /api/submissions (no code; open GET /api/submissions/:id for that). */
export interface SubmissionSummary {
  id: number;
  problem: { slug: string; title: string };
  kind: SubmissionKind;
  lang: Lang;
  status: SubmissionStatus;
  verdict: Verdict | null;
  maxCpuMs: number | null;
  maxMemoryKb: number | null;
  createdAt: string;
  finishedAt: string | null;
}

/** GET /api/submissions?problem=&kind=&before=&limit= — the caller's own, newest first; pass `nextBefore` as `before`. */
export interface SubmissionList {
  submissions: SubmissionSummary[];
  nextBefore: number | null;
}

// ───────────── solutions (PLAN §4) ─────────────

/** The setter's reference solution, pinned at the top of the Solutions tab. */
export interface OfficialSolution {
  lang: Lang;
  code: string;
}

/** Someone's accepted code: their latest accepted Submit in that language. */
export interface AcceptedSolution {
  /** The submission id (also the paging key). */
  id: number;
  author: string;
  /** The caller's own. */
  mine: boolean;
  lang: Lang;
  code: string;
  maxCpuMs: number | null;
  maxMemoryKb: number | null;
  createdAt: string;
}

/**
 * GET /api/problems/:slug/solutions?lang=&before=&limit= — once solved or unlocked (else 403
 * `solutions_locked`). Newest first; pass `nextBefore` as `before` for more. `official` is the same
 * on every page.
 */
export interface Solutions {
  official: OfficialSolution[];
  accepted: AcceptedSolution[];
  nextBefore: number | null;
}

// ───────────── history ─────────────

/** A problem the signed-in user has touched: any Run/Submit, an unlock or a hint. */
export interface HistoryEntry {
  problem: { slug: string; title: string; kind: ProblemKind };
  status: SolveStatus;
  /** Judged submits (IE doesn't count). */
  submitCount: number;
  runCount: number;
  /** First real (non-CE) submit. */
  firstAttemptAt: string | null;
  solvedAt: string | null;
  /** Language of the first accepted submit. */
  solvedLang: Lang | null;
  /** When the Solutions tab was opened with the button (before solving). */
  solutionsUnlockedAt: string | null;
  /** "Solved after viewing solutions" (PLAN §4). */
  solvedAfterSolutions: boolean;
  hintsUsed: number;
  /** Solved, and the first hint was taken before that (PLAN §2). */
  solvedWithHints: boolean;
  /** Solved, and AI help (an explanation of a WA/TLE/MLE/OLE/RE) came before that (PLAN §14). */
  solvedWithAi: boolean;
  /** Track problems: always. Daily: only after solve/unlock. */
  pattern: { slug: string; name: string } | null;
  /** Track problems: the ladder position. */
  track: { position: number } | null;
  /** IST days this problem was the daily (oldest first, never after today). */
  dailyDays: string[];
  /** Latest Run/Submit, unlock or hint. */
  lastActivityAt: string | null;
  /** The user's private note on the problem, if any. */
  note: string | null;
}

/** GET /api/history — most recent activity first. */
export interface History {
  problems: HistoryEntry[];
}

// ───────────── admin (/api/admin) ─────────────

/** GET /api/admin/users (admin). */
export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: Role;
  disabled: boolean;
  inviteCode: string | null;
  createdAt: string;
  solved: number;
  lastSubmissionAt: string | null;
}

/** POST /api/admin/users/:id/reset-password (admin): shown once, pass it on to the user. */
export interface PasswordResetByAdmin {
  password: string;
}

export type InviteState = "active" | "expired" | "used_up" | "disabled";

/** GET /api/admin/invites (admin). */
export interface InviteCode {
  code: string;
  role: Role;
  maxUses: number;
  uses: number;
  expiresAt: string | null;
  disabled: boolean;
  state: InviteState;
  createdBy: { id: number; name: string } | null;
  createdAt: string;
  /** A member's referral code (createdBy is that member). */
  referral: boolean;
}

/** GET /api/admin/problems (admin, setter): the whole bank, for pinning and overview. */
export interface StaffProblem {
  slug: string;
  title: string;
  kind: ProblemKind;
  pool: Pool | null;
  pattern: { slug: string; name: string } | null;
  active: boolean;
  track: { position: number } | null;
  /** Daily: days shown up to today, the latest of them, and the next future pin. */
  timesShown: number;
  lastShownOn: string | null;
  nextPinnedOn: string | null;
  solvedBy: number;
  validatedAt: string;
}

/** A day of the daily schedule as staff see it (future pins included). */
export interface ScheduleDay {
  day: string;
  weekend: boolean;
  problem: { slug: string; title: string; pool: Pool | null; pattern: { slug: string; name: string } | null };
  /** Set by PUT /api/admin/schedule/days/:day; null = automatic pick. */
  pinnedBy: { id: number; name: string } | null;
}

/** A track as the admin schedules it. `ladder` = how many of its 5 problems exist. */
export interface StaffTrack {
  id: number;
  pattern: { slug: string; name: string };
  title: string;
  ladder: number;
  hasLesson: boolean;
  /** Last import that changed the title or lesson (ISO). Lessons live in git: problems/_tracks/<pattern>.md. */
  updatedAt: string;
}

export interface TrackWeek {
  /** Monday (IST). */
  weekStart: string;
  track: StaffTrack;
}

/** GET /api/admin/schedule?from=&to= (admin, setter). */
export interface Schedule {
  from: string;
  to: string;
  today: string;
  days: ScheduleDay[];
  /** Weeks overlapping [from, to]. */
  weeks: TrackWeek[];
  /**
   * Today and future days without a pick or pin: what the automatic pick would likely choose (the
   * real rule, simulated day by day; random tie-breaks can still change it). `pinnedBy` is null.
   */
  preview: ScheduleDay[];
  /** How deep the daily bank is: active problems per pool, and how many were never scheduled. */
  bank: BankDepth;
}

export interface BankDepth {
  weekday: { total: number; unseen: number };
  weekend: { total: number; unseen: number };
}

// ───────────── tracks (PLAN §2) ─────────────

/** One problem of a track's ladder as the signed-in user sees it. */
export interface LadderStep {
  /** 1..5: opens on Monday + position − 1 of a week the track runs. */
  position: number;
  /** Open to solvers: its ladder day of some run of the track has come. Once open, never closes. */
  open: boolean;
  /** While locked: the next IST day it opens, or null if no run is scheduled. */
  opensOn: string | null;
  /** Null while locked (setters and admins always get it). */
  problem: { slug: string; title: string } | null;
  status: SolveStatus;
  hints: number;
  hintsUsed: number;
}

/** A track in the Tracks library. */
export interface TrackSummary {
  pattern: { slug: string; name: string };
  title: string;
  /** Mondays of every week it runs, past and scheduled, oldest first. */
  weeks: string[];
  /** The Monday of the week it is running now, if it is. */
  runningWeek: string | null;
  /** One of its weeks has started. Solvers only ever see released tracks. */
  released: boolean;
  hasLesson: boolean;
  /** When the caller first opened the lesson page (ISO), else null. */
  lessonReadAt: string | null;
  /** The bold leads of the lesson's first "How to spot it" bullets (Markdown, may hold $maths$). */
  spotIt: string[];
  ladder: LadderStep[];
  /** Ladder problems the user solved ("4/5 solved" with ladder.length). */
  solved: number;
}

/** GET /api/tracks — running track first, then by first week; unscheduled ones (staff only) last. */
export interface TrackLibrary {
  today: string;
  tracks: TrackSummary[];
}

/** GET /api/tracks/:pattern — the lesson page. 404 for solvers until its first week starts. */
export interface TrackView extends TrackSummary {
  lessonMd: string;
  lessonUpdatedAt: string;
  today: string;
}

/** POST /api/problems/:slug/hints — take hint `level` (the next one; taking one already taken is a no-op). */
export interface HintRequest {
  level: number;
}
