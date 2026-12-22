// The output check (PLAN §14.9) and the stream filter that applies it before text is shown.
import { describe, expect, it } from "vitest";
import { GuardedStream, outputCheck } from "../src/index.js";

const hide = { hidePatterns: true };

describe("outputCheck", () => {
  it("stops pattern names and aliases on a locked daily, in any spelling", () => {
    expect(outputCheck("This calls for a sliding window.", hide)).toMatch(/sliding window/);
    expect(outputCheck("Try a Two-Pointer sweep", hide)).toMatch(/two pointer/);
    expect(outputCheck("a priority_queue would help", hide)).toMatch(/priority queue/);
    expect(outputCheck("use DP here", hide)).toMatch(/"dp"/);
    expect(outputCheck("BFS from the start", hide)).toMatch(/bfs/);
    expect(outputCheck("keep a monotonic-stack", hide)).toMatch(/monotonic stack/);
  });

  it("lets ordinary words through: Java heap space, stack overflow, a window, dps", () => {
    for (const t of [
      "java.lang.OutOfMemoryError: Java heap space: the 2D array needs 4 GB.",
      "The recursion goes 100000 deep: a stack overflow.",
      "Line 12 reads past the end of the array.",
      "Your loop over the window of k days is O(n·k), and this needs O(n log n) or better.",
      "the dps variable", "a binary representation", "searching every pair",
    ]) expect(outputCheck(t, hide)).toBeNull();
  });

  it("allows a term the solver already uses in their own code", () => {
    expect(outputCheck("Your priority queue holds every element.", { hidePatterns: true, solverCode: "PriorityQueue<Integer> pq = new PriorityQueue<>();" })).toBeNull();
    expect(outputCheck("Your dp array is one short.", { hidePatterns: true, solverCode: "vector<long long> dp(n);" })).toBeNull();
  });

  it("allows pattern names once the pattern is known", () => {
    expect(outputCheck("The sliding window never shrinks.", { hidePatterns: false })).toBeNull();
  });

  it("never allows code blocks or several code-like lines", () => {
    expect(outputCheck("Fix:\n```cpp\nlong long s = 0;\n```", { hidePatterns: false })).toBe("code block");
    expect(outputCheck("Like this:\nlong long s = 0;\nfor (int x : a) {\ns += x;\n}", { hidePatterns: false })).toBe("code-like lines");
    expect(outputCheck("Line 4 `int s = 0;` overflows; make the sum 64-bit.", { hidePatterns: false })).toBeNull();
  });
});

describe("GuardedStream", () => {
  it("releases whole sentences and lines only, then the rest at the end", () => {
    const shown: string[] = [];
    const g = new GuardedStream(() => null, (t) => shown.push(t));
    expect(g.push("Test 7 has n = 2")).toBeNull();
    expect(shown).toEqual([]);
    g.push("00000. Your loop is O(n²")
    expect(shown).toEqual(["Test 7 has n = 200000. "]);
    g.push(").\nNext");
    expect(shown.join("")).toBe("Test 7 has n = 200000. Your loop is O(n²).\n");
    expect(g.end()).toBeNull();
    expect(shown.join("")).toBe("Test 7 has n = 200000. Your loop is O(n²).\nNext");
  });

  it("never shows a sentence that fails the check, even when the name is split across pieces", () => {
    const shown: string[] = [];
    const g = new GuardedStream((t) => outputCheck(t, hide), (t) => shown.push(t));
    expect(g.push("The sum overflows. A sliding ")).toBeNull();
    expect(g.push("window fixes it.")).toMatch(/sliding window/);
    expect(shown.join("")).toBe("The sum overflows. ");
  });
});
