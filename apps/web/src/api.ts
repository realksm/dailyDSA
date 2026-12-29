// Thin client for the server's /api. Every non-2xx answer becomes an ApiErr carrying the
// server's { error: { code, message, details } } body (packages/shared/src/api.ts).
import type {
  AdminUser, DailyArchive, DailyEntry, DailyToday, History, InviteCode, Lang, LessonRead, Me, MeSettings, MeStreak, PasswordResetByAdmin, InviteRequest, InviteSent, LandingFeatures,
  CertificateView, CoachRequest, CoachView, Enrolment, EnrolRequest, ExplainEventName, FeatureFlags, ProblemView, ProgrammeView, ReviewDetail, ReviewItem, Role, Schedule, Solutions, ScheduleDay, StaffProblem, StaffTrack, SiteFeatures, SubmissionKind, SubmissionList,
  SubmissionQueued, SubmissionView, TrackLibrary, TrackView, TrackWeek, WeeklyRecap,
} from "@dailydsa/shared";

export class ApiErr extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: { path: string; message: string }[] = [],
  ) {
    super(message);
  }
  /** The message for one form field, from an `invalid_request` answer. */
  field(name: string): string | undefined {
    return this.details.find((d) => d.path === name)?.message;
  }
}

/** Set by the auth provider: a 401 on a signed-in request means the session ended. */
let onSessionLost: (() => void) | undefined;
export function setSessionLostHandler(fn: (() => void) | undefined) {
  onSessionLost = fn;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  // State-changing requests must be JSON (the server's CSRF guard), even with nothing to send.
  const json = method !== "GET" && method !== "DELETE";
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: json ? { "Content-Type": "application/json" } : {},
      ...(json && { body: JSON.stringify(body ?? {}) }),
    });
  } catch {
    throw new ApiErr(0, "network", "Can't reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const e = (data as { error?: { code?: string; message?: string; details?: { path: string; message: string }[] } } | null)?.error;
    const err = new ApiErr(res.status, e?.code ?? `http_${res.status}`, e?.message ?? `Request failed (${res.status}).`, e?.details);
    if (err.code === "unauthorized") onSessionLost?.();
    throw err;
  }
  return data as T;
}

/**
 * POST /api/submissions/:id/explain: reads the server-sent events as they come (EventSource can't
 * POST). A non-200 answer (the AI notice, 404, 503 …) throws an ApiErr like call() does.
 */
export const streamExplain = (id: number, body: { acceptNotice?: boolean }, onEvent: OnAiEvent, signal: AbortSignal) =>
  streamAi(`/submissions/${id}/explain`, body, onEvent, signal);
export const streamCoach = (slug: string, body: CoachRequest, onEvent: OnAiEvent, signal: AbortSignal) =>
  streamAi(`/problems/${encodeURIComponent(slug)}/coach`, body, onEvent, signal);

type OnAiEvent = (event: ExplainEventName, data: unknown) => void;
async function streamAi(
  url: string,
  body: object,
  onEvent: OnAiEvent,
  signal: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`/api${url}`, {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal,
    });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new ApiErr(0, "network", "Can't reach the server. Check your connection and try again.");
  }
  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    const err = new ApiErr(res.status, data?.error?.code ?? `http_${res.status}`, data?.error?.message ?? `Request failed (${res.status}).`);
    if (err.code === "unauthorized") onSessionLost?.();
    throw err;
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const block = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const ev = /^event: (.*)$/m.exec(block)?.[1];
      const data = /^data: (.*)$/m.exec(block)?.[1];
      if (ev && data !== undefined) onEvent(ev as ExplainEventName, JSON.parse(data));
    }
  }
}

const q = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : "";
};
const enc = encodeURIComponent;

export const api = {
  // auth
  me: () => call<Me>("GET", "/me"),
  /** 200 either way: the signed-in user, or null. */
  session: () => call<{ user: Me | null }>("GET", "/session"),
  login: (email: string, password: string) => call<Me>("POST", "/auth/login", { email, password }),
  signup: (b: { email: string; name: string; password: string; inviteCode: string }) => call<Me>("POST", "/auth/signup", b),
  logout: () => call<{ ok: true }>("POST", "/auth/logout"),
  forgotPassword: (email: string) => call<{ ok: true }>("POST", "/auth/forgot-password", { email }),
  resetPassword: (token: string, password: string) => call<{ ok: true }>("POST", "/auth/reset-password", { token, password }),
  changePassword: (currentPassword: string, newPassword: string) =>
    call<{ ok: true }>("POST", "/me/password", { currentPassword, newPassword }),
  settings: () => call<MeSettings>("GET", "/me/settings"),
  saveSettings: (s: Partial<MeSettings>) => call<MeSettings>("PUT", "/me/settings", s),
  streak: () => call<MeStreak>("GET", "/me/streak"),
  recap: (week?: string) => call<WeeklyRecap>("GET", `/me/recap${q({ week })}`),

  // daily
  today: () => call<DailyToday>("GET", "/daily/today"),
  archive: (before?: string, limit?: number) => call<DailyArchive>("GET", `/daily${q({ before, limit })}`),
  day: (day: string) => call<DailyEntry>("GET", `/daily/${enc(day)}`),

  // problems + judging
  problem: (slug: string) => call<ProblemView>("GET", `/problems/${enc(slug)}`),
  run: (slug: string, lang: Lang, code: string, customInput: string) =>
    call<SubmissionQueued>("POST", `/problems/${enc(slug)}/run`, { lang, code, customInput }),
  submit: (slug: string, lang: Lang, code: string) => call<SubmissionQueued>("POST", `/problems/${enc(slug)}/submit`, { lang, code }),
  unlockSolutions: (slug: string) => call<ProblemView>("POST", `/problems/${enc(slug)}/unlock-solutions`),
  saveNote: (slug: string, note: string) => call<ProblemView>("PUT", `/problems/${enc(slug)}/note`, { note }),
  solutions: (slug: string, p: { lang?: Lang | undefined; before?: number; limit?: number }) =>
    call<Solutions>("GET", `/problems/${enc(slug)}/solutions${q(p)}`),
  submission: (id: number) => call<SubmissionView>("GET", `/submissions/${id}`),
  submissions: (p: { problem?: string; kind?: SubmissionKind; before?: number; limit?: number }) =>
    call<SubmissionList>("GET", `/submissions${q(p)}`),
  history: () => call<History>("GET", "/history"),
  coach: (slug: string) => call<CoachView>("GET", `/problems/${enc(slug)}/coach`),
  takeHint: (slug: string, level: number) => call<ProblemView>("POST", `/problems/${enc(slug)}/hints`, { level }),

  // landing page (no account needed)
  landing: () => call<LandingFeatures>("GET", "/landing"),
  requestInvite: (b: { name: string; email: string; note: string; certificate: boolean; website: string }) => call<void>("POST", "/invite-requests", b),

  // certifications
  features: () => call<SiteFeatures>("GET", "/features"),
  programme: () => call<ProgrammeView>("GET", "/programme"),
  claimReferral: (code: string) => call<void>("POST", "/programme/referral", { code }),

  confirmCertificateName: (name: string) => call<ProgrammeView>("POST", "/programme/review/name", { name }),
  certificate: (id: string) => call<CertificateView>("GET", `/certificates/${enc(id)}`),
  askReviewAgain: () => call<ProgrammeView>("POST", "/programme/review/again", {}),
  startTest: () => call<ProgrammeView>("POST", "/programme/test/start", {}),
  finishTest: () => call<void>("POST", "/programme/test/finish", {}),

  // tracks
  tracks: () => call<TrackLibrary>("GET", "/tracks"),
  track: (pattern: string) => call<TrackView>("GET", `/tracks/${enc(pattern)}`),
  lessonRead: (pattern: string) => call<LessonRead>("POST", `/tracks/${enc(pattern)}/lesson-read`, {}),

  // admin
  admin: {
    users: () => call<AdminUser[]>("GET", "/admin/users"),
    updateUser: (id: number, patch: { role?: Role; disabled?: boolean }) => call<AdminUser>("PATCH", `/admin/users/${id}`, patch),
    resetPassword: (id: number) => call<PasswordResetByAdmin>("POST", `/admin/users/${id}/reset-password`),
    invites: () => call<InviteCode[]>("GET", "/admin/invites"),
    inviteRequests: () => call<InviteRequest[]>("GET", "/admin/invite-requests"),
    sendInvite: (id: number) => call<InviteSent>("POST", `/admin/invite-requests/${id}/send`, {}),
    deleteInviteRequest: (id: number) => call<void>("DELETE", `/admin/invite-requests/${id}`),
    createInvite: (b: { maxUses: number; role: Role; expiresAt?: string }) => call<InviteCode>("POST", "/admin/invites", b),
    updateInvite: (code: string, patch: { disabled?: boolean; maxUses?: number; expiresAt?: string | null }) =>
      call<InviteCode>("PATCH", `/admin/invites/${enc(code)}`, patch),
    deleteInvite: (code: string) => call<void>("DELETE", `/admin/invites/${enc(code)}`),
    enrolments: () => call<Enrolment[]>("GET", "/admin/enrolments"),
    enrol: (body: EnrolRequest) => call<Enrolment>("POST", "/admin/enrolments", body),
    cancelEnrolment: (id: number, reason: string) => call<Enrolment>("POST", `/admin/enrolments/${id}/cancel`, { reason }),
    payReferral: (id: number, reference: string) => call<Enrolment>("POST", `/admin/enrolments/${id}/referral-paid`, { reference }),
    reviews: () => call<ReviewItem[]>("GET", "/admin/reviews"),
    review: (id: number) => call<ReviewDetail>("GET", `/admin/reviews/${id}`),
    decideReview: (id: number, b: { decision: "approved" } | { decision: "returned"; reason: string }) => call<void>("POST", `/admin/reviews/${id}/decision`, b),
    revokeCertificate: (id: number, reason: string) => call<void>("POST", `/admin/reviews/${id}/revoke`, { reason }),
    correctCertificateName: (id: number, name: string) => call<void>("PATCH", `/admin/reviews/${id}/name`, { name }),
    features: () => call<FeatureFlags>("GET", "/admin/features"),
    setFeature: (key: string, enabled: boolean) => call<FeatureFlags>("PATCH", `/admin/features/${enc(key)}`, { enabled }),
    problems: () => call<StaffProblem[]>("GET", "/admin/problems"),
    tracks: () => call<StaffTrack[]>("GET", "/admin/tracks"),
    schedule: (from?: string, to?: string) => call<Schedule>("GET", `/admin/schedule${q({ from, to })}`),
    pin: (day: string, slug: string) => call<ScheduleDay>("PUT", `/admin/schedule/days/${enc(day)}`, { slug }),
    unpin: (day: string) => call<void>("DELETE", `/admin/schedule/days/${enc(day)}`),
    scheduleWeek: (monday: string, pattern: string) => call<TrackWeek>("PUT", `/admin/schedule/weeks/${enc(monday)}`, { pattern }),
    unscheduleWeek: (monday: string) => call<void>("DELETE", `/admin/schedule/weeks/${enc(monday)}`),
  },
};

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
