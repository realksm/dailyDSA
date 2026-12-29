import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { editorTemplate, REVIEW_ALIKE } from "@dailydsa/shared";
import { listProblems, loadProblem } from "../../../packages/cli/src/problem.js";
import { compare, fingerprint } from "../src/similarity.js";

const root = path.resolve(import.meta.dirname, "../../../problems");
const ref = (slug: string, file: string) => readFileSync(path.join(root, slug, file), "utf8");
const T = editorTemplate("cpp");
const alike = (a: string, b: string, t = T) => compare(fingerprint("cpp", a, t), fingerprint("cpp", b, t));

describe("similarity", () => {
  const code = ref("steady-readings", "ref.cpp");

  it("sees through comments, spacing and new names", () => {
    expect(alike(code, `// mine\n${code.replace(/\n/g, "\n\n  ")}/* end */`)).toEqual({ score: 100, identical: true });
    const names = [...new Set(code.match(/\b(?:l|r|lo|hi|i|j|total|best|mx|mn|ans)\b/g))];
    expect(names.length).toBeGreaterThan(0);
    const renamed = names.reduce((s, n) => s.replace(new RegExp(`\\b${n}\\b`, "g"), `my_${n}`), code);
    expect(alike(code, renamed)).toEqual({ score: 100, identical: false });
  });

  it("ignores what the template gives everyone", () => {
    expect(alike(T, T)).toBeNull();
    expect(alike(T, `${T}\nint x = 1;`)).toBeNull();
  });

  it("says nothing about very short programs unless they are the same", () => {
    expect(alike("int f(int a) { return a + 1; }", "int g(int b) { return b + 1; }", "")).toBeNull();
    expect(alike("int f(int a) { return a * a + 2 * a + 1; }", "int f(int a) { return a*a+2*a+1; } // x", "")).toEqual({ score: 100, identical: true });
  });

  it("python: // divides, # comments", () => {
    const t = editorTemplate("py");
    const f = (s: string) => fingerprint("py", s, t);
    expect(f("a = b // 2 + c * 3 # half").text).toBe("a = b / / 2 + c * 3");
  });

  it("different problems' solutions don't reach the reviewer's threshold", async () => {
    const all = await Promise.all((await listProblems()).map(loadProblem));
    for (const [lang, file] of [["cpp", "ref.cpp"], ["java", "ref.java"], ["py", "ref.py"]] as const) {
      const f = all.map((p) => ({ s: p.slug, f: fingerprint(lang, ref(p.slug, file), editorTemplate(lang, p.meta.input)) }));
      const close: string[] = [];
      f.forEach((a, i) => f.slice(i + 1).forEach((b) => { const c = compare(a.f, b.f); if (c && c.score >= REVIEW_ALIKE) close.push(`${lang} ${a.s} ${b.s} ${c.score}`); }));
      expect(close).toEqual([]);
    }
  });
});
