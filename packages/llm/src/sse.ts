// Server-sent events from a fetch body: yields each event's data (joined `data:` lines), skipping
// comments and the OpenAI-style "[DONE]" marker. Both providers stream this way.

export async function* sseData(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let buf = "";
  let data: string[] = [];
  const reader = body.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buf += done ? decoder.decode() : decoder.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).replace(/\r$/, "");
        buf = buf.slice(nl + 1);
        if (line === "") {
          if (data.length) {
            const d = data.join("\n");
            data = [];
            if (d !== "[DONE]") yield d;
          }
        } else if (line.startsWith("data:")) {
          data.push(line.slice(5).replace(/^ /, ""));
        }
        // event:, id:, retry: and ":" comments are not needed
      }
      if (done) break;
    }
    if (data.length) {
      const d = data.join("\n");
      if (d !== "[DONE]") yield d;
    }
  } finally {
    reader.releaseLock();
  }
}

/** Reads an HTTP error body as a short message. */
export async function errorText(res: Response): Promise<string> {
  const body = await res.text().catch(() => "");
  try {
    const j = JSON.parse(body) as { error?: { message?: string } } | { error?: { message?: string } }[];
    const e = Array.isArray(j) ? j[0]?.error : j.error;
    if (e?.message) return e.message.slice(0, 500);
  } catch {
    /* not JSON */
  }
  return (body || res.statusText).slice(0, 500);
}

/** Retry-After in ms (seconds or an HTTP date), if present. */
export function retryAfterMs(res: Response): number | undefined {
  const h = res.headers.get("retry-after");
  if (!h) return undefined;
  const s = Number(h);
  if (Number.isFinite(s)) return Math.max(0, s * 1000);
  const t = Date.parse(h);
  return Number.isNaN(t) ? undefined : Math.max(0, t - Date.now());
}
