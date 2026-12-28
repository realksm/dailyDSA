// A scripted provider for tests: each call takes the next step. Honors the abort signal like fetch does.
import { ProviderError, type Adapter, type AdapterRequest, type AdapterResult, type Usage } from "./types.js";

export type FakeStep =
  | { text: string; usage?: Partial<Usage>; chunks?: number; delayMs?: number; firstTokenDelayMs?: number }
  | { status: number; message?: string; retryAfterMs?: number }
  | { network: true }
  /** Never answers until aborted. */
  | { hang: true }
  /** Sends some text, then fails with this status. */
  | { partial: string; status: number };

export class FakeAdapter implements Adapter {
  readonly provider = "fake";
  readonly requests: AdapterRequest[] = [];
  constructor(private readonly steps: FakeStep[]) {}

  get calls(): number {
    return this.requests.length;
  }

  async call(req: AdapterRequest, signal: AbortSignal, onText: (delta: string) => void): Promise<AdapterResult> {
    this.requests.push(req);
    const step = this.steps.shift() ?? { text: "ok" };
    const wait = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        if (signal.aborted) return reject(signal.reason);
        const t = setTimeout(resolve, ms);
        signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
      });
    if ("hang" in step) return wait(2 ** 30).then(() => ({ text: "", usage: usage() }));
    if ("network" in step) throw new TypeError("fetch failed");
    if ("partial" in step) {
      onText(step.partial);
      throw new ProviderError(step.status, "broke mid-answer");
    }
    if ("status" in step) throw new ProviderError(step.status, step.message ?? `HTTP ${step.status}`, step.retryAfterMs);
    if (step.firstTokenDelayMs) await wait(step.firstTokenDelayMs);
    const n = Math.max(1, step.chunks ?? 1);
    const size = Math.ceil(step.text.length / n);
    for (let i = 0; i < step.text.length; i += size) {
      if (signal.aborted) throw signal.reason;
      onText(step.text.slice(i, i + size));
      if (signal.aborted) throw signal.reason; // aborted from inside onText (a guardrail), as fetch would
      if (step.delayMs) await wait(step.delayMs);
    }
    return { text: step.text, usage: usage(step.usage) };
  }
}

function usage(u: Partial<Usage> = {}): Usage {
  return { inputTokens: 100, cachedInputTokens: 0, outputTokens: 20, thinkingTokens: 0, ...u };
}
