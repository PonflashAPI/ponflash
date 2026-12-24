// Browser client for the Pons API, through /api/pons (see api/pons.js).
import { prime } from './verify.js';

async function call(r, params = {}, init) {
  const res = await fetch(`/api/pons?${new URLSearchParams({ r, ...params })}`, init);
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    const e = (json && json.error) || {};
    throw Object.assign(new Error(e.message || 'The Pons API did not answer.'), { code: e.code || 'unavailable', status: res.status, retryAfter: e.retry_after });
  }
  return json;
}
export const status = () => call('status');

let assetsP = null, assetsAt = 0;
export function assets() {
  if (!assetsP || Date.now() - assetsAt > 60000) {
    assetsAt = Date.now();
    assetsP = call('assets').catch((e) => { assetsP = null; throw e; });
  }
  return assetsP;
}

// Keep only the markets the Pons API lists right now. When it does not answer, the list from the last scan stands
// (that list came from the same route) and u.pons says so.
export async function gate(u) {
  if (u.shared?.quotes) prime(u.shared.quotes);
  if (u.shared?.listed) return only(u, new Set(u.shared.listed), u.shared.assets);
  try {
    const a = await assets();
    const ok = new Set(a.quote_assets.map((x) => String(x.pair_token).toLowerCase()));
    return only(u, new Set(u.stocks.filter((s) => ok.has(s.address.toLowerCase())).map((s) => s.symbol)), { live: !a.stale, count: a.count });
  } catch { return { ...u, pons: { live: false, count: null } }; }
}
export function only(u, symbols, pons) {
  const stocks = u.stocks.filter((s) => symbols.has(s.symbol));
  return { ...u, stocks, poolCount: stocks.reduce((n, s) => n + s.pools.length, 0), livePoolCount: stocks.reduce((n, s) => n + s.livePools, 0), pons };
}
