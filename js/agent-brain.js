// What the agent does with a round of quotes. It reads the same board and coin loops as the rest of the site, counts
// what would be left after the fee and gas, and compares that with the rules its owner set. No DOM and no wallet here.
import * as E from './engine.js';
import { readUniverse } from './chain.js';
import { gate } from './pons.js';
import { quoteLoops } from './loops.js';
import { usd } from './format.js';

export const DEFAULTS = Object.freeze({ minNet: 1, maxSize: 1000, guard: 70, watch: 'both', limit: 3, ask: false });
const LADDER = [5, 25, 100, 250, 500, 1000, 2500, 5000, 10000];
const num = (v, lo, hi, d) => { const n = typeof v === 'string' && !v.trim() ? NaN : Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

/** Rules from a form or from storage, with anything odd put back in range. */
export function clean(r = {}) {
  const o = r && typeof r === 'object' ? r : {};
  return {
    minNet: num(o.minNet, 0.01, 10000, DEFAULTS.minNet), maxSize: num(o.maxSize, 5, 10000, DEFAULTS.maxSize),
    guard: Math.round(num(o.guard, 10, 95, DEFAULTS.guard)), limit: Math.round(num(o.limit, 1, 20, DEFAULTS.limit)),
    watch: ['both', 'board', 'coins'].includes(o.watch) ? o.watch : DEFAULTS.watch, ask: o.ask === true,
  };
}
export const sizesUpTo = (max) => [...new Set([...LADDER.filter((s) => s < max), max])];

/** What is left for the owner: their share of the profit, less gas. null when gas is unknown. */
export const netOf = (f) => (Number.isFinite(f.gasUsd) ? (f.profitUsd > 0 ? f.toYouUsd : f.profitUsd) - f.gasUsd : null);

export function judge(f, rules) {
  if (!f) return { go: false, why: 'Nothing on the list completes a cycle at this block.' };
  if (!(f.profitUsd > 0)) return { go: false, why: `Pool fees cost ${usd(-f.profitUsd)} more than the gap pays.` };
  const net = netOf(f);
  if (net === null) return { go: false, why: 'The gas price did not come back, so the result is unknown.' };
  if (net <= 0) return { go: false, why: `It makes ${usd(f.toYouUsd)} for you, and gas would cost ${usd(f.gasUsd)}.` };
  if (f.sizeUsd > rules.maxSize * 1.001) return { go: false, why: `It needs ${usd(f.sizeUsd)}, over your size limit.` };
  if (net < rules.minNet) return { go: false, why: `${usd(net)} after gas is under your ${usd(rules.minNet)} minimum.` };
  return { go: true, why: `${usd(net)} after the fee and gas, on ${usd(f.sizeUsd)} borrowed.` };
}

/** The least the contract may pay out: the owner's guard, and never less than the gas it costs to try. */
export function floorFor(f, rules, ethUsd) {
  const { toYou } = E.split(f.profit), guard = E.minProfitFor(f.profit, rules.guard);
  const gas = Number.isFinite(f.gasUsd) ? E.toStartUnits(f.gasUsd, f.route, ethUsd) : 0n;
  const least = gas > guard ? gas : guard;
  return least > toYou ? toYou : least;
}

const fill = (kind, name, href, route, r) => ({ id: route.id, kind, name, href, route, label: route.label, amountIn: r.amountIn, sizeUsd: r.sizeUsd, profit: r.profit, profitUsd: r.profitUsd, toYouUsd: E.split(r.profitUsd).toYou, gasUsd: null });

/** Quotes one find again, with a few sizes around it when asked, and prices its gas. null when it no longer completes. */
export async function again(f, rules, ethUsd, { account = null, around = false, signal } = {}) {
  const sizes = around ? [0.5, 0.75, 1, 1.4, 1.9].map((k) => Math.min(rules.maxSize, f.sizeUsd * k)) : [];
  const [same, ...rows] = await Promise.all([E.quote(f.route, f.amountIn, { signal }), sizes.length ? E.quoteGrid(f.route, [...new Set(sizes)], ethUsd, { signal }) : []]);
  if (!same.ok && /network|request failed/i.test(same.error || '')) throw new Error('The network did not answer.');
  const usdOf = (p) => E.fromStartUnits(p < 0n ? -p : p, f.route, ethUsd) * (p < 0n ? -1 : 1);
  const all = [...(same.ok ? [{ amountIn: f.amountIn, sizeUsd: f.sizeUsd, profit: same.profit, profitUsd: usdOf(same.profit) }] : []), ...rows.flat().filter((r) => r.ok)];
  if (!all.length) return null;
  const best = { ...f, ...pick(all) };
  best.toYouUsd = E.split(best.profitUsd).toYou;
  const gas = await E.estimateGas(f.route, best.amountIn, account, { minProfit: best.profit > 0n ? E.minProfitFor(best.profit, rules.guard) : 0n, ethUsd });
  best.gasUsd = gas.costUsd;
  return best;
}
const pick = (rows) => { const { amountIn, sizeUsd, profit, profitUsd } = rows.reduce((a, b) => (b.profit > a.profit ? b : a)); return { amountIn, sizeUsd, profit, profitUsd }; };

let list = { at: 0, coins: [] };
async function market(q, signal) { const r = await fetch(`/api/market?${q}`, { signal }); if (!r.ok) throw new Error('The coin data did not answer.'); return r.json(); }
async function coinFinds(rules, turn, ethUsd, signal) {
  if (Date.now() - list.at > 300e3) { const j = await market('r=loops', signal); list = { at: Date.now(), coins: j.coins || [] }; }
  const n = Math.min(3, list.coins.length), ask = Array.from({ length: n }, (_, i) => list.coins[(turn * 3 + i) % list.coins.length]);
  const got = await Promise.allSettled(ask.map(async (c) => {
    const [b] = await quoteLoops(await market(`r=coin&t=${encodeURIComponent(c.t)}`, signal), ethUsd, { routes: 5, maxUsd: rules.maxSize, signal });
    return b && fill('coin', c.s, `/terminal?c=${encodeURIComponent(c.t)}`, b.route, b);
  }));
  if (n && got.every((g) => g.status === 'rejected')) throw got[0].reason;
  return { names: ask.map((c) => c.s), finds: got.flatMap((g) => (g.status === 'fulfilled' && g.value ? [g.value] : [])) };
}
async function boardFinds(rules, u, signal) {
  const stocks = u.stocks.filter((s) => s.best).sort((a, b) => b.best.midEdgeBps - a.best.midEdgeBps).slice(0, 8);
  const routes = stocks.flatMap((s) => s.routes.slice(0, 2).map((route) => ({ s, route })));
  const grids = await E.quoteGrids(routes.map((r) => r.route), sizesUpTo(rules.maxSize), u.ethUsd, { signal });
  if (grids.length && grids.flat().every((r) => !r.ok && /network|request failed/i.test(r.error || ''))) throw new Error('The network did not answer.');
  const finds = routes.flatMap(({ s, route }, i) => { const ok = grids[i].filter((r) => r.ok); return ok.length ? [fill('board', s.symbol, `/app?stock=${encodeURIComponent(s.symbol)}`, route, pick(ok))] : []; });
  return { names: stocks.map((s) => s.symbol), finds };
}

/** One round: read, quote, rank, price the gas of the best one. skip: route ids to leave alone for now. */
export async function look(rules, { turn = 0, account = null, skip = new Set(), signal } = {}) {
  const raw = await readUniverse({ signal, maxAgeMs: 4000 });
  if (raw.stale || raw.source === 'snapshot') throw new Error('The network did not answer.');
  const u = await gate(raw), none = { names: [], finds: [] };
  const [b, c] = await Promise.allSettled([rules.watch === 'coins' ? none : boardFinds(rules, u, signal), rules.watch === 'board' ? none : coinFinds(rules, turn, u.ethUsd, signal)]);
  const ok = [b, c].filter((r) => r.status === 'fulfilled').map((r) => r.value), lost = [b, c].find((r) => r.status === 'rejected');
  if (lost && !ok.some((r) => r.names.length)) throw lost.reason;
  const finds = ok.flatMap((r) => r.finds).sort((x, y) => y.profitUsd - x.profitUsd);
  let best = finds.find((f) => !skip.has(f.id)) || null;
  if (best) best = (await again(best, rules, u.ethUsd, { account, around: best.profitUsd > 0, signal })) || best;
  return { block: u.block, ethUsd: u.ethUsd, names: ok.flatMap((r) => r.names), routes: finds.length, best, verdict: judge(best, rules) };
}
