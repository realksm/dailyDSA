// The landing page's API: which features it may mention, invite requests, and an admin sending the code.
import session from "express-session";
import request from "supertest";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { createPool } from "@dailydsa/db";
import type { InviteRequest, InviteSent, Role } from "@dailydsa/shared";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { memoryMailer, type Mailer } from "../src/mailer.js";
import { createUser } from "../src/users.js";

const config = loadConfig({ NODE_ENV: "test" });
const pool = createPool(config.databaseUrl);
const dbUp = await pool.query("SELECT 1 FROM invite_requests LIMIT 1").then(() => true, () => false);
const DOMAIN = "landing-test.local";
let seq = 0;
const email = () => `l${Date.now()}-${++seq}@${DOMAIN}`;

afterEach(async () => {
  if (!dbUp) return;
  const codes = await pool.query<{ code: string }>("DELETE FROM invite_requests WHERE email LIKE $1 RETURNING invite_code AS code", [`%@${DOMAIN}`]);
  await pool.query("DELETE FROM users WHERE email LIKE $1 AND role = 'solver'", [`%@${DOMAIN}`]);
  await pool.query("DELETE FROM invite_codes WHERE code = ANY($1)", [codes.rows.map((r) => r.code).filter(Boolean)]);
  await pool.query("DELETE FROM invite_codes WHERE created_by IN (SELECT id FROM users WHERE email LIKE $1)", [`%@${DOMAIN}`]);
  await pool.query("DELETE FROM users WHERE email LIKE $1", [`%@${DOMAIN}`]);
});
afterAll(() => pool.end());

function app(mailer: Mailer = memoryMailer()) {
  return createApp({ config, pool, sessionStore: new session.MemoryStore(), mailer, logError: () => {} });
}
async function signIn(a: ReturnType<typeof app>, role: Role) {
  const u = { email: email(), password: "whatever123" };
  await createUser(pool, { ...u, name: role, role });
  const agent = request.agent(a);
  expect((await agent.post("/api/auth/login").send(u)).status).toBe(200);
  return agent;
}
const mine = (rows: InviteRequest[], e: string) => rows.filter((r) => r.email === e.toLowerCase());

describe.skipIf(!dbUp)("landing API", () => {
  it("the sample certificate has a public page, a PDF and a QR code, and never says valid", async () => {
    const a = app();
    const page = await request(a).get("/api/certificates/sample-0000");
    expect(page.status).toBe(200);
    expect(page.body).toMatchObject({ id: "SAMPLE-0000", status: "sample", name: "Sample Student" });
    expect(page.headers["x-robots-tag"]).toContain("noindex");
    expect((await request(a).get("/api/certificates/SAMPLE-0000/pdf")).headers["content-type"]).toContain("pdf");
    expect((await request(a).get("/api/certificates/SAMPLE-0000/qr.svg")).headers["content-type"]).toContain("svg");
  });

  it("says which features are on without an account; no AI provider means no explainer", async () => {
    const r = await request(app()).get("/api/landing");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ certifications: expect.any(Boolean), explainer: false });
  });

  it("keeps one request per email, checks the fields and drops bots", async () => {
    const a = app();
    const admin = await signIn(a, "admin");
    const e = email();
    const ask = (b: object) => request(a).post("/api/invite-requests").send(b);
    expect((await ask({ name: "Asha", email: e.toUpperCase(), note: "hi" })).status).toBe(204);
    expect((await ask({ name: "Asha R", email: e, certificate: true })).status).toBe(204);
    const bot = email();
    expect((await ask({ name: "Bot", email: bot, website: "http://spam" })).status).toBe(204);
    const bad = await ask({ name: " ", email: "nope" });
    expect(bad.body.error.details.map((d: { path: string }) => d.path).sort()).toEqual(["email", "name"]);

    const rows = (await admin.get("/api/admin/invite-requests")).body as InviteRequest[];
    expect(mine(rows, e)).toMatchObject([{ name: "Asha R", note: "", certificate: true, code: null, invitedAt: null, joined: false }]);
    expect(mine(rows, bot)).toEqual([]);
  });

  it("limits requests per address", async () => {
    const a = app();
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await request(a).post("/api/invite-requests").send({ name: "A", email: email(), website: "x" })).status);
    expect(codes).toEqual([204, 204, 204, 204, 204, 429]);
  });

  it("emails a one-use code that signs up; sending again reuses it", async () => {
    const mailer = memoryMailer();
    const a = app(mailer);
    const admin = await signIn(a, "admin");
    const e = email();
    await request(a).post("/api/invite-requests").send({ name: "Ravi <b>", email: e });
    const id = mine((await admin.get("/api/admin/invite-requests")).body, e)[0]!.id;

    const sent = (await admin.post(`/api/admin/invite-requests/${id}/send`).send({})).body as InviteSent;
    expect(sent.emailed).toBe(true);
    expect(sent.link).toBe(`${config.appUrl}/welcome?code=${sent.request.code}`);
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]).toMatchObject({ to: e });
    expect(mailer.sent[0]!.text).toContain(sent.link);
    expect(mailer.sent[0]!.html).not.toContain("<b>,");
    const again = (await admin.post(`/api/admin/invite-requests/${id}/send`).send({})).body as InviteSent;
    expect(again.request.code).toBe(sent.request.code);

    const signup = (to: string) => request(a).post("/api/auth/signup").send({ name: "Ravi", email: to, password: "whatever123", inviteCode: sent.request.code });
    expect((await signup(e)).body.role).toBe("solver");
    expect((await signup(email())).body.error.code).toBe("invalid_invite");
    expect(mine((await admin.get("/api/admin/invite-requests")).body, e)[0]!.joined).toBe(true);

    expect((await admin.delete(`/api/admin/invite-requests/${id}`)).status).toBe(204);
    expect((await admin.delete(`/api/admin/invite-requests/${id}`)).status).toBe(404);
    expect((await admin.post(`/api/admin/invite-requests/${id}/send`).send({})).status).toBe(404);
    await pool.query("UPDATE users SET invite_code = NULL WHERE email = $1", [e]);
    await pool.query("DELETE FROM invite_codes WHERE code = $1", [sent.request.code]);
  });

  it("keeps the code when the email fails, for the admin to pass on", async () => {
    const a = app({ send: () => Promise.reject(new Error("smtp down")) });
    const admin = await signIn(a, "admin");
    const e = email();
    await request(a).post("/api/invite-requests").send({ name: "A", email: e });
    const id = mine((await admin.get("/api/admin/invite-requests")).body, e)[0]!.id;
    const sent = (await admin.post(`/api/admin/invite-requests/${id}/send`).send({})).body as InviteSent;
    expect(sent).toMatchObject({ emailed: false, request: { code: expect.stringMatching(/^DSA-/) } });
  });

  it("is for admins only beyond the form", async () => {
    const a = app();
    expect((await request(a).get("/api/admin/invite-requests")).status).toBe(401);
    for (const role of ["solver", "setter"] as const) {
      const u = await signIn(a, role);
      expect((await u.get("/api/admin/invite-requests")).status).toBe(403);
      expect((await u.post("/api/admin/invite-requests/1/send").send({})).status).toBe(403);
      expect((await u.delete("/api/admin/invite-requests/1")).status).toBe(403);
    }
  });
});
