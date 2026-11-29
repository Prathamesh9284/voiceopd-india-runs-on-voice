export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Statuses that usually clear within seconds (rate limits, overloaded or restarting servers).
const TRANSIENT = new Set([429, 500, 502, 503, 504]);

// Runs `call` again after a short, growing pause when it fails with a transient status.
export async function withRetry(call, { retries, delayMs }) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await call();
    } catch (err) {
      if (attempt >= retries || !TRANSIENT.has(err.status)) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }
}

export async function fetchWithTimeout(url, init, timeoutMs) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new HttpError(res.status, `${res.status} from ${new URL(url).host}: ${body.slice(0, 200)}`);
  }
  return res;
}

export async function postJson(url, body, headers, timeoutMs) {
  const res = await fetchWithTimeout(
    url,
    { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) },
    timeoutMs,
  );
  return res.json();
}
