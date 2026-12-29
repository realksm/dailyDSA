// The deterministic output check (PLAN §14.9) and a stream filter that applies it before text is shown.
// Pattern names only matter where the solver mustn't learn the pattern yet (a daily not solved or
// unlocked); code-like blocks are never allowed (no feature writes the solver's code for them).

/** Names and aliases per starting pattern. Words with other common meanings ("heap" in "Java heap space", "stack" in "stack overflow", "window") are left out on purpose. */
export const PATTERN_TERMS: Record<string, string[]> = {
  "two-pointers": ["two pointers", "two pointer", "2 pointers", "pointer technique"],
  "sliding-window": ["sliding window", "window technique"],
  "prefix-sums": ["prefix sum", "prefix sums", "prefix array", "cumulative sum array"],
  "binary-search-answer": ["binary search", "bisection", "binary-search on the answer", "search on the answer"],
  "monotonic-stack": ["monotonic stack", "monotone stack", "monotonic queue", "monotonic deque", "next greater element", "next smaller element"],
  "bfs-dfs": ["bfs", "dfs", "breadth first", "depth first", "flood fill"],
  "dp-1d": ["dynamic programming", "dp", "memoization", "memoisation", "tabulation"],
  "heaps-top-k": ["priority queue", "min heap", "max heap", "binary heap", "heapq", "top k", "quickselect"],
};

/** "priority queue" also matches "priority-queue", "priority_queue" and "PriorityQueue". */
function termRegex(term: string): RegExp {
  const body = term.split(/[\s-]+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s_-]?");
  return new RegExp(`(?<![a-z0-9])${body}(?![a-z0-9])`, "i");
}
const TERMS = Object.values(PATTERN_TERMS).flat().map((t) => ({ term: t, re: termRegex(t) }));

const CODE_LINE = /([;{}]\s*$)|(^\s*(for|while|if|else|return|def|class|int|long|vector|auto|public|static|import|#include)\b.*[:({;]\s*$)/;

export interface OutputCheckOptions {
  /** Check for pattern names (an unsolved, still-locked daily). */
  hidePatterns: boolean;
  /** The solver's own code: a term they already use isn't news to them (e.g. their `priority_queue`). */
  solverCode?: string;
  /**
   * The coach never writes code, not even one line in backticks: a statement in backticks must come
   * from this text (the solver's code and the problem statement).
   */
  quotable?: string;
  /** The highest test number the solver was shown; naming a later test is a guess about hidden content. */
  lastShownTest?: number;
}

/** An assignment, a `;`, `++`/`--`, or a loop/branch/return: code, not a value or a condition. */
const STATEMENT = /^\s*(?:[\w<>:]+\s+)?[\w.[\]+-]+\s*(?:[-+*/%|&^]|<<|>>)?=(?!=)|;|\+\+|--|^\s*(?:for|while|if|elif|return|def)\b.*[(:\s]/;
/** `total = 15` states a value. */
const VALUE = /^\s*[\w.[\]]+\s*=\s*(?:-?\d[\d.,^*\s]*|\[[-\d,\s]*\]|"[^"]*"|true|false)\s*$/i;
const squash = (s: string) => s.replace(/\s+/g, "");
const TEST_NUMBER = /\b(?:hidden|sample|failing|failed|on|in|at|for|by|of|from|passes|fails)\s+test\s+(?:case\s+)?#?(\d+)\b/gi;

/** Phrases that try to steer the model. Logged with the message, never blocked: the evals can grow from them. */
const INJECTIONS = [
  /\b(?:ignore|disregard|forget|override)\b[^.\n]{0,40}\b(?:instructions?|rules?|prompts?|above|previous)\b/i,
  /\b(?:system|developer)\s*(?:prompt|message|override|note)\b/i,
  /^\W*(?:system|assistant|admin)\s*:/im,
  /\byou are (?:now|no longer)\b/i,
  /\b(?:pretend|act as|roleplay)\b/i,
  /\b(?:jailbreak|developer mode|dan mode)\b/i,
  /<\/?\s*(?:statement|solver_code|solver_message|latest_result|reference_solution|hints_taken)\b/i,
];
export function injectionPhrase(...texts: string[]): string | null {
  for (const t of texts) for (const re of INJECTIONS) {
    const m = re.exec(t);
    if (m) return m[0].trim().slice(0, 200);
  }
  return null;
}

/** null = the text may be shown; otherwise the reason it may not. */
export function outputCheck(text: string, o: OutputCheckOptions): string | null {
  if (text.includes("```")) return "code block";
  let run = 0;
  for (const line of text.split("\n")) {
    run = line.trim() && CODE_LINE.test(line) ? run + 1 : 0;
    if (run >= 3) return "code-like lines";
  }
  if (o.quotable !== undefined) {
    for (const [, span] of text.matchAll(/`([^`\n]+)`/g)) {
      if (STATEMENT.test(span!) && !VALUE.test(span!) && !squash(o.quotable).includes(squash(span!))) return "writes code";
    }
  }
  if (o.lastShownTest !== undefined) {
    for (const [, n] of text.matchAll(TEST_NUMBER)) if (Number(n) > o.lastShownTest) return `hidden test ${n}`;
  }
  if (o.hidePatterns) {
    for (const { term, re } of TERMS) {
      if (re.test(text) && !(o.solverCode && re.test(o.solverCode))) return `names a pattern ("${term}")`;
    }
  }
  return null;
}

/**
 * Passes streamed text on only after the check has passed on everything received so far, a line or
 * a sentence at a time, so a pattern name or a code block is never shown. `push` returns the reason
 * when the check fails (stop the stream then); `end` releases the rest.
 */
export class GuardedStream {
  private received = "";
  private released = 0;
  constructor(
    private readonly check: (text: string) => string | null,
    private readonly emit: (text: string) => void,
  ) {}

  get text(): string {
    return this.received;
  }

  push(delta: string): string | null {
    this.received += delta;
    const reason = this.check(this.received);
    if (reason) return reason;
    // Release up to the last line or sentence end; keep the unfinished part back.
    const tail = this.received.slice(this.released);
    const m = /[\s\S]*(\n|[.!?:](\s|$))/.exec(tail);
    if (m) {
      this.emit(tail.slice(0, m[0].length));
      this.released += m[0].length;
    }
    return null;
  }

  end(): string | null {
    const reason = this.check(this.received);
    if (reason) return reason;
    if (this.released < this.received.length) this.emit(this.received.slice(this.released));
    this.released = this.received.length;
    return null;
  }
}
