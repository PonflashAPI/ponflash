// The official Pons Launch API, server side. Public GETs are cached in memory; keyed calls are passed through and
// never stored or logged. Only the routes in api/pons.js can be reached from the browser.
import { PONS } from '../js/config.js';

const UA = 'ponflash/0.1';
const cache = new Map(); // path -> { at, value }

export class PonsError extends Error {
  constructor(status, code, message, retryAfter) { super(message); this.status = status; this.code = code; this.retryAfter = retryAfter; }
}

export async function ponsFetch(path, { method = 'GET', key, body, idempotencyKey, timeoutMs = 10000 } = {}) {
  let res;
  try {
    res = await fetch(PONS.api + path, {
      method,
      headers: {
        'user-agent': UA,
        accept: 'application/json',
        ...(key ? { authorization: `Bearer ${key}` } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'error',
    });
  } catch {
    throw new PonsError(503, 'unavailable', 'The Pons API did not answer. Try again in a moment.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    const e = (json && json.error) || {};
    throw new PonsError(res.ok ? 502 : res.status, e.code || 'unavailable', e.message || `The Pons API answered ${res.status}.`, e.retry_after);
  }
  return json;
}

// cached public read; a failed refresh serves the last good answer for up to ten minutes, marked stale
export async function ponsGet(path, ttlMs = 30000) {
  const hit = cache.get(path);
  const age = hit ? Date.now() - hit.at : Infinity;
  if (age < ttlMs) return hit.value;
  try {
    const value = await ponsFetch(path);
    if (cache.size > 200) cache.clear();
    cache.set(path, { at: Date.now(), value });
    return value;
  } catch (e) {
    if (age < 600000) return { ...hit.value, stale: true };
    throw e;
  }
}
