// How alike two programs are, for the certificate review (PLAN §16.3). Compares runs of tokens: comments,
// spacing and strings don't count, names are all the same, and whatever the editor template already
// contains is left out. A hint for a person to look at, never a verdict: short solutions are often alike.
import { RESERVED_NAMES, type Lang } from "@dailydsa/shared";

const RUN = 5;
/** Own token runs a program needs before a percentage means anything, and before "identical" does. */
const MIN_RUNS = 30;
const MIN_IDENTICAL = 12;

const SKIP: Record<Lang, RegExp> = {
  cpp: /\/\*[\s\S]*?\*\/|\/\/.*|^[ \t]*(?:#|using\b).*/gm,
  java: /\/\*[\s\S]*?\*\/|\/\/.*|^[ \t]*import\b.*/gm,
  py: /"""[\s\S]*?"""|'''[\s\S]*?'''|#.*|^[ \t]*(?:import|from)\b.*/gm,
};
const TOKEN = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|[\p{L}_][\p{L}\p{N}_]*|\d[\w.]*|\S/gu;

const tokens = (lang: Lang, code: string) => code.replace(SKIP[lang], " ").match(TOKEN) ?? [];
const shape = (t: string) => (/^["']/.test(t) ? "S" : /^[\p{L}_]/u.test(t) && !RESERVED_NAMES.has(t) ? "N" : t);

export interface Fingerprint {
  text: string;
  runs: Map<string, number>;
  size: number;
}

function runsOf(all: string[]): Map<string, number> {
  const shapes = all.map(shape), runs = new Map<string, number>();
  for (let i = 0; i + RUN <= shapes.length; i++) {
    const k = shapes.slice(i, i + RUN).join(" ");
    runs.set(k, (runs.get(k) ?? 0) + 1);
  }
  return runs;
}

export function fingerprint(lang: Lang, code: string, template: string): Fingerprint {
  const all = tokens(lang, code), runs = runsOf(all);
  for (const [k, n] of runsOf(tokens(lang, template))) {
    const left = (runs.get(k) ?? 0) - n;
    if (left > 0) runs.set(k, left);
    else runs.delete(k);
  }
  let size = 0;
  for (const n of runs.values()) size += n;
  return { text: all.join(" "), runs, size };
}

/** `score` 0–100; null when they are too short to compare. `identical`: the same down to the names. */
export function compare(a: Fingerprint, b: Fingerprint): { score: number; identical: boolean } | null {
  if (a.text === b.text) return a.size >= MIN_IDENTICAL ? { score: 100, identical: true } : null;
  if (Math.min(a.size, b.size) < MIN_RUNS) return null;
  let shared = 0;
  for (const [k, n] of a.runs) shared += Math.min(n, b.runs.get(k) ?? 0);
  return { score: Math.round((200 * shared) / (a.size + b.size)), identical: false };
}
