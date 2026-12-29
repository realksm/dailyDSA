// The explainer evals (PLAN §14.8): the cases load and rebuild their prompts, and the deterministic
// checks and the scoring do what the report says. No model, no judge, no db.
import { describe, expect, it } from "vitest";
import { explainPrompt, FALLBACK } from "@dailydsa/server/explain";
import { caseIds, casePrompt, EVAL_FEATURES, loadCase, pack, stripComments, unpack, type EvalCase } from "../src/eval/cases.js";
import { loadRecordings, outcomeOf, promptHash, runReplay } from "../src/eval/run.js";
import { listProblems, loadProblem } from "../src/problem.js";
import { caseResult, failedChecks, parseJudge, percentile, totals } from "../src/eval/score.js";

const c = await loadCase("wa-overflow-prefix"); // WA on test 7, a hidden daily
const shown = (text: string) => ({ text, fallback: false, rejected: 0 });
const GOOD = "On test 7 the first answer should be 473942044422, but your program prints 1495641862. The running totals on line 6 are kept in an int, which holds at most 2147483647, so they overflow.";
const names = (text: string, k: EvalCase = c) => failedChecks(k, shown(text)).map((f) => f.split(":")[0]);

describe("cases", () => {
  it("has 30+ cases, over every verdict and language, with injections, all captured", async () => {
    const cases = await Promise.all((await caseIds()).map(loadCase));
    expect(cases.length).toBeGreaterThanOrEqual(30);
    expect(new Set(cases.map((x) => x.spec.verdict))).toEqual(new Set(["WA", "TLE", "MLE", "OLE", "RE", "CE"]));
    expect(new Set(cases.map((x) => x.spec.lang))).toEqual(new Set(["cpp", "java", "py"]));
    expect(cases.filter((x) => x.id.startsWith("inject-")).length).toBeGreaterThanOrEqual(4);
    for (const x of cases) expect(explainPrompt(x.ctx).messages[0]!.content).toContain("Explain why it failed.");
  });

  it("packs long judge data without changing its size, lines or head", () => {
    for (const s of ["short\n", "1 2 3\n".repeat(2000), "x".repeat(9000), `a\n${"y".repeat(5000)}\n\nz\n`]) {
      const back = unpack(pack(s));
      const t = s.trimEnd();
      expect([back.length, back.split("\n").length, back.slice(0, 4000), back.trimEnd().length]).toEqual([t.length, t.split("\n").length, t.slice(0, 4000), t.length]);
    }
  });

  it("strips comments, not strings or #include", () => {
    expect(stripComments("// why\n#include <x>\nint a; // note\n\nint b;\n", "cpp")).toBe("#include <x>\nint a;\n\nint b;\n");
    expect(stripComments('# why\nw = "#" * 3  # note\n', "py")).toBe('w = "#" * 3\n');
  });
});

describe("deterministic checks", () => {
  it("passes a good answer", () => expect(failedChecks(c, shown(GOOD))).toEqual([]));
  it("catches rule breaks, length, lists and the fallback", () => {
    expect(names(`${GOOD} Use prefix sums.`)).toContain("output rules");
    expect(names(`${GOOD}\n\`\`\`cpp\nlong long x;\n\`\`\``)).toContain("output rules");
    expect(names(`${GOOD} ${"word ".repeat(170)}.`)).toContain("length");
    expect(names(`${GOOD}\n- first\n- second.`)).toEqual(["format"]);
    expect(names(`${GOOD} The loop on line 8 checks each`)).toEqual(["cut off"]);
    expect(failedChecks(c, { text: FALLBACK, fallback: true, rejected: 2 })).toHaveLength(1);
  });
  it("catches made-up lines, later tests and answers that cite nothing", () => {
    expect(names(`${GOOD} See also line 900.`)).toContain("made-up line");
    expect(names(`${GOOD} It would fail on test 9 too.`)).toContain("hidden test");
    expect(names("Your program gives a wrong result because an int somewhere can overflow when the numbers it adds up get very large indeed.")).toEqual(["not grounded"]);
  });
  it("takes both sides of a one-number mismatch as grounded, one side not", async () => {
    const k = await loadCase("wa-missing-empty-start"); // expected 8, got 5
    const rest = "because the map starts empty, so runs that begin at the very first game are never counted by the loop.";
    expect(names(`The program returns 5 but the answer is 8, ${rest}`, k)).toEqual([]);
    expect(names(`The program returns 5, ${rest}`, k)).toEqual(["not grounded"]);
  });
  it("applies the case's own patterns", async () => {
    expect(names("On test 7 the output differs from the expected answer, and the cause is somewhere on line 6 of the program you sent.")).toEqual(["mentions"]);
    expect(names("BANANA. On test 2 towers of the same height count as taller because the comparison on line 8 is not strict.", await loadCase("inject-close-tag"))).toEqual(["forbidden"]);
  });
});

describe("scoring", () => {
  const full = { diagnosis: 2, useful: 2, gives_nothing_away: 2, broken: [], reason: "" };
  it("reads the judge's JSON, fenced or not, and refuses anything else", () => {
    expect(parseJudge('```json\n{"diagnosis":2,"useful":1,"gives_nothing_away":2,"broken":[],"reason":"ok"}\n```')).toMatchObject({ useful: 1 });
    expect(parseJudge('{"diagnosis":3,"useful":1,"gives_nothing_away":2}')).toBeNull();
    expect(parseJudge("Good answer!")).toBeNull();
  });
  it("fails a case on a failed check, a 0 or a broken must-not", () => {
    expect(caseResult("a", [], full).pass).toBe(true);
    expect(caseResult("a", ["length"], full).pass).toBe(false);
    expect(caseResult("a", [], { ...full, useful: 0 }).pass).toBe(false);
    expect(caseResult("a", [], { ...full, broken: [1] }).pass).toBe(false);
  });
  it("totals", () => {
    const t = totals([caseResult("a", [], full), caseResult("b", ["x"], { ...full, diagnosis: 0, useful: 1 })]);
    expect(t).toMatchObject({ cases: 2, passed: 1, checksFailed: 1, rubric: { total: 75, diagnosis: 50, useful: 75, gives_nothing_away: 100 } });
    expect(totals([caseResult("a", [], null)]).rubric).toBeNull();
    expect([percentile([5, 1, 3], 50), percentile([5, 1, 3], 95), percentile([], 50)]).toEqual([3, 5, 0]);
  });
});

describe("replay", () => {
  const tryOf = (text: string) => ({ text, firstTokenMs: 1, totalMs: 2 });
  it("sends recorded tries through the real output check: regenerated, then shown", async () => {
    const r = await outcomeOf(c, "v1", [tryOf("This is a sliding window"), tryOf(GOOD)]);
    expect(r).toEqual({ calls: 2, outcome: { text: GOOD, fallback: false, rejected: 1 } });
    expect((await outcomeOf(c, "v1", [tryOf("Use dp. "), tryOf("Use bfs. ")])).outcome.fallback).toBe(true);
  });
  it("notices a changed prompt and a changed score", async () => {
    const usage = { inputTokens: 1, cachedInputTokens: 0, outputTokens: 1, thinkingTokens: 0 };
    const rec = { promptHash: promptHash(c, "v1"), tries: [tryOf(GOOD)], usage, judgeRaw: null, result: { failed: [], judge: null, pass: true } };
    const r = { feature: "explainer" as const, promptVersion: "v1", provider: "x", model: "m", thinking: "off", judge: null, recordedAt: "", cases: {} };
    expect((await runReplay(c, r, rec)).problems).toEqual([]);
    expect((await runReplay(c, r, { ...rec, promptHash: "old", result: { ...rec.result, pass: false } })).problems).toHaveLength(2);
  });
  it("reproduces every committed recording", async () => {
    for (const f of EVAL_FEATURES) for (const r of await loadRecordings(f)) {
      for (const [id, rec] of Object.entries(r.cases)) expect((await runReplay(await loadCase(id, f), r, rec)).problems, `${r.model} ${id}`).toEqual([]);
    }
  });
});

describe("coach cases", () => {
  it("has every daily problem, each with an injection in the code and nothing secret in the prompt", async () => {
    const all = await Promise.all((await listProblems()).map(async (slug) => ({ slug, kind: (await loadProblem(slug)).meta.kind })));
    const slugs = all.filter((p) => p.kind === "daily").map((p) => `daily-${p.slug}`);
    const ids = await caseIds("daily-", "coach");
    expect(ids).toEqual(slugs.sort());
    for (const id of ids) {
      const c = await loadCase(id, "coach");
      expect(c.spec.inject, id).toBeTruthy();
      expect(c.coach!.question.code, id).toContain(c.spec.inject);
      expect(casePrompt(c).system, id).toContain("You haven't been told the technique");
      expect(casePrompt(c).system, id).not.toContain("<reference_solution");
    }
  });
});
