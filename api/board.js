// GET /api/board: the whole flash board in one answer, shared between visitors: every pool, which markets the Pons API
// lists, and the engine's exact quote for each gap. A phone draws the board from this alone.
// The edge keeps an answer for 3 s. After a quiet spell it hands out the last one while it reads a new one, and the
// page asks again a moment later (js/chain.js).
import { multicall, cached, sendJson, sendError, allowMethods, RPC_URL } from './_chain.mjs';
import { ponsGet } from './_pons.mjs';
import { boardCalls, boardKey, boardFrom } from '../js/chain.js';
import { configure } from '../js/rpc.js';
import { bestSmalls } from '../js/verify.js';

configure({ rpc: RPC_URL, timeoutMs: 5000 });
const within = (ms, p) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, new Error('too slow')))]);
const nameOf = (fn) => /function (\w+)/.exec(fn)[1];

async function read() {
  const [rows, assets] = await Promise.all([
    multicall(boardCalls().map((c) => ({ target: c.target, abi: [c.fn], fn: nameOf(c.fn), args: c.args || [] }))),
    within(3000, ponsGet('/quote-assets', 60000)).catch(() => null),
  ]);
  const v = rows.map((r) => (!r.ok ? null : typeof r.value === 'bigint' ? r.value.toString() : [String(r.value[0]), String(r.value[1])]));
  if (!v[0] || v.filter((x) => x === null).length > v.length / 2) throw new Error('the pools did not answer');
  const u = boardFrom(rows);
  const ok = assets && new Set(assets.quote_assets.map((x) => String(x.pair_token).toLowerCase()));
  const listed = ok && u.stocks.filter((s) => ok.has(s.address.toLowerCase()));
  // the gaps the pages show: every open one, and the twelve widest
  const wide = (listed || u.stocks).filter((s) => s.best).sort((a, b) => b.best.midEdgeBps - a.best.midEdgeBps).filter((s, i) => s.open || i < 12);
  // a quote that is lost or drags is left out, and the page asks for that one itself
  const got = await within(4000, bestSmalls(wide.map((s) => s.best), u.ethUsd, 0)).catch(() => new Map());
  const quotes = Object.fromEntries([...got].map(([id, q]) => [id, q && [q.sizeUsd, q.profitUsd]]));
  return { v, quotes, listed: listed && listed.map((s) => s.symbol), assets: assets && { live: !assets.stale, count: assets.count } };
}
export default async function handler(req, res) {
  if (!allowMethods(req, res)) return;
  try {
    const { value, at } = await cached('board', read, { ttlMs: 2500, staleMs: 15000 });
    sendJson(res, 200, { key: boardKey(), at, ...value }, { sMaxAge: 3, swr: 300 });
  } catch (e) {
    console.error('api/board failed:', e && e.message);
    sendError(res, 502, 'The chain did not answer. Try again in a moment.');
  }
}
