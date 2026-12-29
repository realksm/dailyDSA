// One small diagram per pattern, drawn from data: the pattern working on a tiny example, frame by frame.
// The same diagrams appear on the Tracks cards, at the top of a lesson (as a step-through), in the solve
// reveal and on the landing page, so each pattern has one picture people learn to recognise.
//
// "loop" plays by itself while on screen (never offscreen, in a hidden tab, or under reduced motion,
// where it shows the finished last frame). "steps" is driven by the reader: back, play/pause, next.
import { useEffect, useRef, useState, type ReactNode } from "react";

type Tone = "idle" | "dead" | "soft" | "on" | "found" | "blank";

interface Diagram<S> {
  /** What the whole animation shows, for screen readers. */
  summary: string;
  w: number;
  h: number;
  frames: S[];
  draw: (s: S, i: number) => ReactNode;
  caption: (s: S, i: number) => string;
}

function Cell({ x, y, w, h, v, tone = "idle" }: { x: number; y: number; w: number; h: number; v: ReactNode; tone?: Tone }) {
  return (
    <g className="pd-cell" data-tone={tone} transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx={6} />
      <text x={w / 2} y={h / 2} dy="0.35em">{v}</text>
    </g>
  );
}

/** A pointer tag above a cell; moves smoothly between frames (CSS transform transition). */
function Ptr({ cx, label }: { cx: number; label: string }) {
  const w = label.length > 1 ? 30 : 18;
  return (
    <g className="pd-ptr" style={{ transform: `translate(${cx}px, 0px)` }}>
      <rect x={-w / 2} y={2} width={w} height={16} rx={4} />
      <text x={0} y={10} dy="0.35em">{label}</text>
      <path d="M-4 18 L0 23 L4 18 Z" />
    </g>
  );
}

// ── two pointers: a pair with sum 10 in a sorted array ──
const TP_A = [1, 3, 4, 6, 8, 11];
const TP_T = 10;
const twoPointers: Diagram<{ l: number; r: number }> = {
  summary: `Two pointers on the sorted array ${TP_A.join(", ")}, looking for a pair that sums to ${TP_T}: each step drops the end that can't be part of any answer.`,
  w: 300, h: 70,
  frames: [{ l: 0, r: 5 }, { l: 0, r: 4 }, { l: 1, r: 4 }, { l: 1, r: 3 }, { l: 2, r: 3 }],
  draw: ({ l, r }) => {
    const x = (i: number) => 15 + i * 46;
    const sum = TP_A[l]! + TP_A[r]!;
    return (
      <>
        {TP_A.map((v, i) => (
          <Cell key={i} x={x(i)} y={26} w={40} h={40} v={v}
            tone={i < l || i > r ? "dead" : sum === TP_T && (i === l || i === r) ? "found" : i === l || i === r ? "on" : "idle"} />
        ))}
        <Ptr cx={x(l) + 20} label="L" />
        <Ptr cx={x(r) + 20} label="R" />
      </>
    );
  },
  caption: ({ l, r }) => {
    const a = TP_A[l]!, b = TP_A[r]!, s = a + b;
    if (s > TP_T) return `${a} + ${b} = ${s} > ${TP_T}: ${b} is too big for any pair. R moves in.`;
    if (s < TP_T) return `${a} + ${b} = ${s} < ${TP_T}: ${a} is too small for any pair. L moves in.`;
    return `${a} + ${b} = ${TP_T}. Found in 5 steps, not 15 pairs.`;
  },
};

// ── sliding window: the longest stretch with sum ≤ 6 ──
const SW_A = [2, 1, 3, 2, 4, 1, 1, 2];
const SW_MAX = 6;
const slidingWindow: Diagram<{ l: number; r: number; best: number; done?: boolean }> = {
  summary: `A sliding window over ${SW_A.join(", ")}, finding the longest stretch with sum at most ${SW_MAX}: the right edge grows, the left edge shrinks when the sum is too big.`,
  w: 320, h: 76,
  frames: [
    { l: 0, r: 0, best: 1 }, { l: 0, r: 1, best: 2 }, { l: 0, r: 2, best: 3 }, { l: 0, r: 3, best: 3 }, { l: 1, r: 3, best: 3 },
    { l: 1, r: 4, best: 3 }, { l: 3, r: 4, best: 3 }, { l: 3, r: 6, best: 3 }, { l: 4, r: 6, best: 3 }, { l: 5, r: 7, best: 3, done: true },
  ],
  draw: ({ l, r, done }) => {
    const x = (i: number) => 14 + i * 37;
    const sum = SW_A.slice(l, r + 1).reduce((a, b) => a + b, 0);
    const over = sum > SW_MAX;
    const showL = done ? 0 : l;
    const showR = done ? 2 : r;
    return (
      <>
        <rect className="pd-win" data-over={over || undefined} x={x(showL) - 4} y={26} width={(showR - showL) * 37 + 32 + 8} height={44} rx={9} />
        {SW_A.map((v, i) => (
          <Cell key={i} x={x(i)} y={32} w={32} h={32} v={v}
            tone={done ? (i <= 2 ? "found" : "idle") : i >= l && i <= r ? (over ? "dead" : "soft") : i < l ? "dead" : "idle"} />
        ))}
        <text className="pd-label" x={x(showL) - 2} y={14}>{done ? "longest: 3" : `sum ${sum}`}</text>
      </>
    );
  },
  caption: ({ l, r, done }, i) => {
    if (done) return "One pass, each number in and out once. Longest stretch: 3.";
    const sum = SW_A.slice(l, r + 1).reduce((a, b) => a + b, 0);
    if (sum > SW_MAX) return `Sum ${sum} > ${SW_MAX}: shrink from the left.`;
    return i === 0 ? `Grow the window to the right. Sum ${sum}.` : `Sum ${sum} ≤ ${SW_MAX}, length ${r - l + 1}.`;
  },
};

// ── prefix sums: build P once, then any range sum is one subtraction ──
const PS_A = [3, 1, 4, 1, 5, 2];
const PS_P = PS_A.reduce<number[]>((p, v) => [...p, p.at(-1)! + v], [0]);
const prefixSums: Diagram<{ k: number; query?: boolean }> = {
  summary: `Prefix sums of ${PS_A.join(", ")}: P is built once, then the sum of positions 2 to 4 is P[4] minus P[1].`,
  w: 320, h: 82,
  frames: [...Array.from({ length: PS_P.length }, (_, k) => ({ k })), { k: PS_P.length - 1, query: true }],
  draw: ({ k, query }) => {
    const x = (i: number) => 16 + i * 42;
    return (
      <>
        {PS_A.map((v, i) => (
          <Cell key={`a${i}`} x={x(i) + 21} y={4} w={36} h={28} v={v}
            tone={query ? (i >= 1 && i <= 3 ? "soft" : "idle") : i === k - 1 ? "soft" : i < k ? "idle" : "dead"} />
        ))}
        {PS_P.map((v, i) => (
          <Cell key={`p${i}`} x={x(i)} y={48} w={36} h={30} v={i <= k ? v : ""}
            tone={query ? (i === 1 || i === 4 ? "on" : "idle") : i === k ? "on" : i < k ? "idle" : "blank"} />
        ))}
      </>
    );
  },
  caption: ({ k, query }) => {
    if (query) return `Sum of positions 2..4 = P[4] − P[1] = ${PS_P[4]} − ${PS_P[1]} = ${PS_P[4]! - PS_P[1]!}. One subtraction.`;
    if (k === 0) return "P[0] = 0: the sum of nothing.";
    return `P[${k}] = P[${k - 1}] + ${PS_A[k - 1]} = ${PS_P[k]}`;
  },
};

// ── binary search on the answer: the smallest x that works, when "works" only flips once ──
const BS_N = 12;
const BS_OK = 8; // works(x) is x >= 8
interface BsFrame { lo: number; hi: number; mid?: number; tested: number[] }
const binarySearch: Diagram<BsFrame> = {
  summary: `Binary search on the answer over 1 to ${BS_N}: each check of the middle value rules out half the candidates; the smallest value that works is ${BS_OK}.`,
  w: 320, h: 76,
  frames: [
    { lo: 1, hi: 12, mid: 6, tested: [] },
    { lo: 7, hi: 12, mid: 9, tested: [6] },
    { lo: 7, hi: 9, mid: 8, tested: [6, 9] },
    { lo: 7, hi: 8, mid: 7, tested: [6, 9, 8] },
    { lo: 8, hi: 8, tested: [6, 9, 8, 7] },
  ],
  draw: ({ lo, hi, mid, tested }) => {
    const x = (v: number) => 6 + (v - 1) * 26;
    const done = mid === undefined;
    return (
      <>
        {Array.from({ length: BS_N }, (_, i) => i + 1).map((v) => (
          <Cell key={v} x={x(v)} y={28} w={22} h={28} v={v}
            tone={done && v === BS_OK ? "found" : v === mid ? "on" : v < lo || v > hi ? "dead" : tested.includes(v) ? (v >= BS_OK ? "soft" : "dead") : "idle"} />
        ))}
        <rect className="pd-range" x={x(lo)} width={x(hi) + 22 - x(lo)} y={63} height={3} rx={1.5} />
        {mid !== undefined && <Ptr cx={x(mid) + 11} label="mid" />}
      </>
    );
  },
  caption: ({ mid, tested }) => {
    if (mid === undefined) return `Smallest that works: ${BS_OK}, after ${tested.length} checks instead of ${BS_OK}.`;
    return mid >= BS_OK ? `${mid} works, so the answer is ${mid} or less.` : `${mid} doesn't work, so the answer is bigger than ${mid}.`;
  },
};

// ── monotonic stack: the next greater element, one pass ──
const MS_A = [4, 2, 1, 3, 6, 5];
/** i: the arriving index; stack: indices, bottom first; pop: indices this arrival answers (top first); ans: -1 = not known yet. */
interface MsFrame { i: number; stack: number[]; pop: number[]; ans: number[]; done?: boolean }
const MS_FRAMES: MsFrame[] = (() => {
  const out: MsFrame[] = [];
  const stack: number[] = [];
  const ans = MS_A.map(() => -1);
  MS_A.forEach((v, i) => {
    const pop: number[] = [];
    for (let k = stack.length - 1; k >= 0 && MS_A[stack[k]!]! < v; k--) pop.push(stack[k]!);
    if (pop.length) {
      for (const j of pop) ans[j] = v;
      out.push({ i, stack: [...stack], pop, ans: [...ans] });
      stack.length -= pop.length;
    }
    stack.push(i);
    out.push({ i, stack: [...stack], pop: [], ans: [...ans] });
  });
  out.push({ i: MS_A.length, stack: [...stack], pop: [], ans: [...ans], done: true });
  return out;
})();
const msList = (idx: number[]) => {
  const v = idx.map((j) => MS_A[j]!);
  return v.length > 1 ? `${v.slice(0, -1).join(", ")} and ${v.at(-1)}` : `${v[0]}`;
};
const monotonicStack: Diagram<MsFrame> = {
  summary: `A monotonic stack finding the next greater number for each of ${MS_A.join(", ")}: numbers wait on the stack until a bigger one arrives and pops them, so the stack always falls from bottom to top.`,
  w: 320, h: 84,
  frames: MS_FRAMES,
  draw: ({ i, stack, pop, ans, done }) => {
    const x = (j: number) => 6 + j * 40;
    const slot = (k: number) => 56 - k * 24;
    return (
      <>
        {MS_A.map((v, j) => (
          <Cell key={`a${j}`} x={x(j)} y={8} w={34} h={30} v={v}
            tone={done ? "idle" : j === i ? "on" : stack.includes(j) ? "soft" : j < i ? "dead" : "idle"} />
        ))}
        {MS_A.map((_, j) => (
          <Cell key={`n${j}`} x={x(j)} y={46} w={34} h={30} v={ans[j]! >= 0 ? ans[j] : done ? "–" : ""}
            tone={pop.includes(j) ? "found" : ans[j]! >= 0 ? "idle" : done ? "dead" : "blank"} />
        ))}
        <path className="pd-stack" d="M262 6 V80 H314 V6" />
        {stack.map((j, k) => (
          <Cell key={`s${k}`} x={267} y={slot(k)} w={42} h={20} v={MS_A[j]}
            tone={pop.includes(j) ? "dead" : !done && j === i ? "on" : "soft"} />
        ))}
      </>
    );
  },
  caption: ({ i, stack, pop, done }, f) => {
    if (done) return `${msList(stack)} never meet a bigger number: no answer. Each number was pushed once and popped at most once.`;
    const v = MS_A[i]!;
    if (pop.length) return `${v} is bigger than ${msList(pop)} on top: ${pop.length > 1 ? "their" : "its"} next greater is ${v}. Pop.`;
    const afterPop = (MS_FRAMES[f - 1]?.pop.length ?? 0) > 0;
    if (stack.length === 1) return i === 0 ? `${v} arrives. Nothing is waiting: push it.` : `Nothing left to beat. Push ${v}.`;
    const below = MS_A[stack.at(-2)!]!;
    return afterPop
      ? `${below} > ${v} stops the pops. Push ${v}: the stack still falls toward the top.`
      : `${v} < ${below}: it answers nothing yet. Push it and wait.`;
  },
};

// ── BFS: fewest steps on a small map, one distance at a time ──
const BF_MAP = ["S..#E", ".#...", "...#."];
const BF_COLS = BF_MAP[0]!.length;
interface BfFrame { step: number; path?: number[] }
/** Steps to every square (−1 = wall), and the squares of one shortest route. */
const BF = (() => {
  const flat = BF_MAP.join("");
  const start = flat.indexOf("S"), goal = flat.indexOf("E");
  const dist = [...flat].map(() => -1), from = [...dist];
  dist[start] = 0;
  const queue = [start];
  for (const at of queue) {
    const x = at % BF_COLS;
    for (const nb of [at - BF_COLS, x < BF_COLS - 1 ? at + 1 : -1, at + BF_COLS, x > 0 ? at - 1 : -1]) {
      if (nb < 0 || nb >= flat.length || flat[nb] === "#" || dist[nb] !== -1) continue;
      dist[nb] = dist[at]! + 1;
      from[nb] = at;
      queue.push(nb);
    }
  }
  const path = [];
  for (let at = goal; at !== -1; at = from[at]!) path.push(at);
  return { flat, dist, path, goal: dist[goal]!, open: queue.length };
})();
const breadthFirst: Diagram<BfFrame> = {
  summary: `Breadth-first search on a small map: from the start S, it numbers all squares 1 step away, then 2, and so on, until it reaches the exit E after ${BF.goal} steps.`,
  w: 300, h: 84,
  frames: [...Array.from({ length: BF.goal + 1 }, (_, step) => ({ step })), { step: BF.goal, path: BF.path }],
  draw: ({ step, path }) => (
    <>
      {[...BF.flat].map((ch, i) => {
        const d = BF.dist[i]!, reached = d >= 0 && d <= step;
        return (
          <Cell key={i} x={7 + (i % BF_COLS) * 58} y={3 + Math.floor(i / BF_COLS) * 27} w={54} h={24}
            v={ch === "#" ? "" : ch === "S" ? "S" : ch === "E" && !reached ? "E" : reached ? d : ""}
            tone={ch === "#" ? "dead" : path ? (path.includes(i) ? "found" : "soft") : ch === "E" && reached ? "found" : d === step ? "on" : reached ? "soft" : "idle"} />
        );
      })}
    </>
  ),
  caption: ({ step, path }) => {
    if (path) return `Following the numbers back gives a shortest route. ${BF.open} squares, each visited once.`;
    if (step === 0) return "S is 0 steps away. Put it in the queue.";
    if (step === BF.goal) return `E is reached at step ${step}. Nothing closer was skipped, so ${step} is the fewest.`;
    const n = BF.dist.filter((d) => d === step).length;
    return n === 1 ? `Step ${step}: one new square next to the ${step - 1}s.` : `Step ${step}: ${n} new squares next to the ${step === 1 ? "start" : `${step - 1}s`}, all at the same distance.`;
  },
};

// ── 1D DP: the fewest coins for every amount, from the smaller amounts ──
const DP_COINS = [1, 3, 4];
const DP_N = 6;
interface DpFrame { x: number; from: number[]; best: number[]; done?: boolean }
/** Fewest coins per amount, and the amounts passed through when the last amount is paid out again. */
const DP = (() => {
  const need = [0];
  const frames: DpFrame[] = [{ x: 0, from: [], best: [] }];
  for (let x = 1; x <= DP_N; x++) {
    const from = DP_COINS.filter((c) => c <= x).map((c) => x - c);
    const least = Math.min(...from.map((y) => need[y]!));
    need.push(least + 1);
    frames.push({ x, from, best: from.filter((y) => need[y] === least) });
  }
  const path = [DP_N], paid: number[] = [];
  while (path.at(-1)! > 0) {
    const at = path.at(-1)!;
    const coin = DP_COINS.find((c) => c <= at && need[at - c] === need[at]! - 1)!;
    paid.push(coin);
    path.push(at - coin);
  }
  frames.push({ x: DP_N, from: [], best: path, done: true });
  let greedy = 0;
  for (let left = DP_N; left > 0; greedy++) left -= Math.max(...DP_COINS.filter((c) => c <= left));
  return { need, frames, paid, greedy };
})();
const listAnd = (v: number[]) => (v.length > 1 ? `${v.slice(0, -1).join(", ")} and ${v.at(-1)}` : `${v[0]}`);
const dpCoins = (n: number) => `${n} coin${n === 1 ? "" : "s"}`;
const oneDimDp: Diagram<DpFrame> = {
  summary: `Dynamic programming with coins of ${listAnd(DP_COINS)}: the fewest coins for each amount from 0 to ${DP_N}, each found from the smaller amounts one coin away. ${DP_N} needs ${dpCoins(DP.need[DP_N]!)}.`,
  w: 310, h: 80,
  frames: DP.frames,
  draw: ({ x, from, best, done }) => (
    <>
      {DP.need.map((v, i) => (
        <g key={i}>
          <Cell x={5 + i * 43} y={26} w={40} h={34} v={i <= x ? v : ""}
            tone={best.includes(i) ? "found" : done ? "idle" : i === x ? "on" : from.includes(i) ? "soft" : i < x ? "idle" : "blank"} />
          <text className="pd-axis" x={25 + i * 43} y={74}>{i}</text>
        </g>
      ))}
      <Ptr cx={25 + x * 43} label="x" />
    </>
  ),
  caption: ({ x, from, done }) => {
    if (done) return `${DP_N} = ${DP.paid.join(" + ")}: ${dpCoins(DP.paid.length)}. Taking the biggest coin first would need ${DP.greedy}.`;
    if (x === 0) return `Coins of ${listAnd(DP_COINS)}. Amount 0 needs no coins.`;
    const need = DP.need[x]!;
    if (from.length === 1) return `The last coin for ${x} must be a ${x - from[0]!}: one more than amount ${from[0]} needs. That makes ${need}.`;
    return `One coin away from ${x} are the amounts ${listAnd([...from].reverse())}. The best of them needs ${need - 1}, so ${x} needs ${need}.`;
  },
};

// ── heap of size k: the 3 largest numbers of a stream ──
const HP_A = [5, 2, 8, 1, 6, 9, 4];
const HP_K = 3;
interface HpFrame { i: number; kept: number[]; out?: number; done?: boolean }
/** One frame per arrival: the kept numbers with the smallest (the top of the min-heap) first, and what went out. */
const HP_FRAMES: HpFrame[] = (() => {
  const frames: HpFrame[] = [];
  let kept: number[] = [];
  HP_A.forEach((v, i) => {
    kept = [...kept, v].sort((a, b) => a - b);
    const out = kept.length > HP_K ? kept[0] : undefined;
    if (out !== undefined) kept = kept.slice(1);
    frames.push({ i, kept, out });
  });
  frames.push({ i: HP_A.length, kept, done: true });
  return frames;
})();
const heapTopK: Diagram<HpFrame> = {
  summary: `A min-heap that keeps the ${HP_K} largest of the numbers ${HP_A.join(", ")}: each new number goes in, and when there are more than ${HP_K}, the smallest one, on top, goes out.`,
  w: 310, h: 84,
  frames: HP_FRAMES,
  draw: ({ i, kept, out, done }) => (
    <>
      {HP_A.map((v, j) => (
        <Cell key={`a${j}`} x={5 + j * 43} y={3} w={40} h={30} v={v}
          tone={done ? (kept.includes(v) ? "found" : "dead") : j === i ? "on" : j > i ? "idle" : kept.includes(v) ? "soft" : "dead"} />
      ))}
      <text className="pd-label" x={5} y={69}>top</text>
      {Array.from({ length: HP_K }, (_, j) => (
        <Cell key={`k${j}`} x={48 + j * 43} y={50} w={40} h={30} v={kept[j] ?? ""}
          tone={kept[j] === undefined ? "blank" : done ? "found" : kept[j] === HP_A[i] ? "on" : "soft"} />
      ))}
      {out !== undefined && (
        <>
          <text className="pd-label" x={225} y={69}>out</text>
          <Cell x={263} y={50} w={40} h={30} v={out} tone="dead" />
        </>
      )}
    </>
  ),
  caption: ({ i, kept, out, done }) => {
    if (done) return `The ${HP_K} largest are ${listAnd(kept)}. The heap never held more than ${HP_K + 1} numbers.`;
    const v = HP_A[i]!;
    if (out === undefined) return kept.length < HP_K ? `${v} comes in. There is still room.` : `${v} comes in. The heap is full, with its smallest number, ${kept[0]}, on top.`;
    if (out === v) return `${v} comes in and is the smallest of the ${HP_K + 1}: it goes straight out.`;
    return `${v} comes in. Now ${out} is the smallest of the ${HP_K + 1}: out it goes.`;
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const DIAGRAMS: Record<string, Diagram<any>> = {
  "two-pointers": twoPointers,
  "sliding-window": slidingWindow,
  "prefix-sums": prefixSums,
  "binary-search-answer": binarySearch,
  "monotonic-stack": monotonicStack,
  "bfs-dfs": breadthFirst,
  "dp-1d": oneDimDp,
  "heaps-top-k": heapTopK,
};

export const hasDiagram = (pattern: string) => pattern in DIAGRAMS;

const STEP_MS = 1500;
const HOLD_MS = 3200;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PatternDiagram({ pattern, mode = "loop", className }: { pattern: string; mode?: "loop" | "steps"; className?: string }) {
  const d = DIAGRAMS[pattern];
  const last = (d?.frames.length ?? 1) - 1;
  const [i, setI] = useState(() => (mode === "loop" && reduced() ? last : 0));
  const [playing, setPlaying] = useState(mode === "loop");
  const [visible, setVisible] = useState(false);
  const [tabShown, setTabShown] = useState(() => typeof document === "undefined" || !document.hidden);
  const ref = useRef<HTMLElement>(null);

  // Only animate on screen and in a visible tab.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setVisible(true);
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    const vis = () => setTabShown(!document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, []);

  useEffect(() => {
    if (!d || !playing || !visible || !tabShown) return;
    if (mode === "loop" && reduced()) return;
    // A loop rests on its last frame, then starts over; steps stop at the end.
    if (i === last && mode === "steps") { setPlaying(false); return; }
    const id = setTimeout(() => setI((n) => (n >= last ? 0 : n + 1)), i === last ? HOLD_MS : STEP_MS);
    return () => clearTimeout(id);
  }, [d, i, last, playing, visible, tabShown, mode]);

  if (!d) return null;
  const s = d.frames[i];
  const caption = d.caption(s, i);
  const go = (n: number) => { setPlaying(false); setI(Math.max(0, Math.min(last, n))); };
  // Steps mode: ← / → step (also from the buttons, which keep focus), Home / End jump, Space plays.
  const onKey = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: last }[e.key];
    if (to !== undefined) { e.preventDefault(); go(to); }
    else if (e.key === " " && e.target === e.currentTarget) { e.preventDefault(); togglePlay(); }
  };
  const togglePlay = () => { if (i === last) setI(0); setPlaying((p) => !p || i === last); };

  return (
    <figure
      ref={ref}
      className={`pd${className ? ` ${className}` : ""}`}
      data-mode={mode}
      {...(mode === "steps" ? { tabIndex: 0, onKeyDown: onKey, "aria-roledescription": "step-through", "aria-label": `${d.summary} Use the left and right arrow keys to step.` } : {})}
    >
      <svg viewBox={`0 0 ${d.w} ${d.h}`} role="img" aria-label={d.summary}>
        {d.draw(s, i)}
      </svg>
      {mode === "steps" ? (
        <figcaption className="pd-steps">
          <p className="pd-cap" aria-live="polite" aria-atomic="true">
            <span className="sr-only">Step {i + 1} of {last + 1}: </span>{caption}
          </p>
          <div className="pd-ctrl">
            <button type="button" className="pd-arrow" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous step" title="Previous step (←)">
              <svg viewBox="0 0 16 16" aria-hidden><path d="M10 3.5L5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" className="btn btn-sm pd-play" onClick={togglePlay}>
              {playing && i !== last ? "Pause" : i === last ? "Replay" : "Play"}
            </button>
            <button type="button" className="pd-arrow" onClick={() => go(i + 1)} disabled={i === last} aria-label="Next step" title="Next step (→)">
              <svg viewBox="0 0 16 16" aria-hidden><path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <span className="pd-keys" aria-hidden><kbd>←</kbd> <kbd>→</kbd> to step</span>
            <span className="pd-count num" aria-hidden>{i + 1}/{last + 1}</span>
          </div>
        </figcaption>
      ) : (
        <figcaption className="pd-cap" aria-hidden>{caption}</figcaption>
      )}
    </figure>
  );
}
