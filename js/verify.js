// A gap at mid can be a stale pool nobody can sell into. Before calling a market open, ask the engine for a real
// quote at a few small sizes. No size pays: the market is marked phantom and never shown as open.
import * as E from './engine.js';

const SIZES = [5, 25, 100, 500];
const memo = new Map(); // route id -> { at, best }

// A quote the network lost says nothing about the route: it must not read as "no size pays".
const LOST = /network did not answer|request failed|did not decode|not built|no quote/i;

// best exact result over a few small sizes, or null when no size completes the cycle; throws when nothing was learned
export async function bestSmall(route, ethUsd, maxAgeMs = 20000) {
  const q = (await bestSmalls([route], ethUsd, maxAgeMs)).get(route.id);
  if (q === undefined) throw new Error('no quote');
  return q;
}

/** The same for many routes in one request: Map of route id -> best row or null. A route whose quotes were lost is absent. */
export async function bestSmalls(routes, ethUsd, maxAgeMs = 20000) {
  const out = new Map(), ask = [];
  for (const r of routes) {
    const hit = memo.get(r.id);
    if (hit && Date.now() - hit.at < maxAgeMs) out.set(r.id, hit.best); else ask.push(r);
  }
  const grids = await E.quoteGrids(ask, SIZES, ethUsd);
  ask.forEach((r, i) => {
    const rows = grids[i].filter((x) => x.ok && Number.isFinite(x.profitUsd));
    if (!rows.length && grids[i].some((x) => LOST.test(x.error || ''))) return;
    const best = rows.length ? rows.reduce((a, b) => (b.profitUsd > a.profitUsd ? b : a)) : null;
    memo.set(r.id, { at: Date.now(), best });
    out.set(r.id, best);
  });
  return out;
}

/** Quotes the site already made for this board (see api/board.js), so the page need not ask for them again. */
export function prime(quotes) {
  for (const [id, q] of Object.entries(quotes || {})) memo.set(id, { at: Date.now(), best: q && { ok: true, sizeUsd: q[0], profitUsd: q[1] } });
}

export async function verifyOpen(u) {
  const open = u.stocks.filter((s) => s.open && s.best);
  const got = open.length ? await bestSmalls(open.map((s) => s.best), u.ethUsd).catch(() => new Map()) : new Map();
  const stocks = u.stocks.map((s) => {
    const b = s.open && s.best ? got.get(s.best.id) : undefined;
    return b === undefined || (b && b.profitUsd > 0) ? s : { ...s, open: false, phantom: true };
  });
  return { ...u, stocks };
}
