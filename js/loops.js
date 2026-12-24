// Pons coin loops: buy in one pool, sell in another, home through WETH/USDG when the two pools are priced differently.
// Every number shown comes from the engine's own quote, a full cycle simulated on live pools. No DOM here.
import { UNI, USDG, WETH } from './config.js';
import * as E from './engine.js';

const ZERO = '0x0000000000000000000000000000000000000000';
const low = (a) => String(a).toLowerCase();
const SIZES = [2, 10, 50, 200, 1000, 5000];
const baseOf = (p) => (p.quote === ZERO || low(p.quote) === low(WETH.address) ? 'ETH' : low(p.quote) === low(USDG.address) ? 'USDG' : null);
const feeOf = (p) => (p.fee === 0 || p.fee === 0x800000 ? 0.01 : p.fee / 1e6); // Pons pools charge 1% or more in the hook
export const feeText = (p) => (p.fee === 0 ? '1%+' : p.fee === 0x800000 ? 'varies' : `${+(p.fee / 1e4).toFixed(2)}%`);
const leg = (p, a, b) => (p.kind === 'v3' ? [p.id, a, b, 0, 0, ZERO] : [ZERO, a, b, p.fee, p.ts, p.hooks]);

export function loopsFor(coin, ethUsd) {
  const pools = coin.pools.filter((p) => baseOf(p) && p.price > 0 && p.liq >= 100);
  const out = [];
  for (const a of pools) {
    for (const b of pools) {
      if (a === b) continue;
      const [x, y] = [baseOf(a), baseOf(b)];
      const legs = [leg(a, a.quote, coin.t), leg(b, coin.t, b.quote)];
      if (x !== y) legs.push([UNI.wethUsdgPool, y === 'ETH' ? WETH.address : USDG.address, x === 'ETH' ? WETH.address : USDG.address, 0, 0, ZERO]);
      out.push({
        id: `${a.id}>${b.id}`, legs, start: x, startAddress: x === 'ETH' ? ZERO : USDG.address, startDecimals: x === 'ETH' ? 18 : 6, hops: legs.length,
        buy: a, sell: b, ethUsd, capacityUsd: Math.min(a.liq, b.liq) / 2,
        label: `Buy ${a.symbol} ${feeText(a)}, sell ${b.symbol} ${feeText(b)}`,
        edge: (b.price / a.price) * (1 - feeOf(a)) * (1 - feeOf(b)) - 1,
      });
    }
  }
  return out.sort((p, q) => q.edge - p.edge);
}

/** The best exact result for each of the likeliest loops, best first. */
export async function quoteLoops(coin, ethUsd, { routes = 10, maxUsd = Infinity, signal } = {}) {
  const list = loopsFor(coin, ethUsd).slice(0, routes);
  const entries = list.flatMap((route) => SIZES.filter((s) => s <= maxUsd && s <= route.capacityUsd * 0.9).map((usd) => ({ route, usd, amountIn: E.toStartUnits(usd, route, ethUsd) })));
  if (!entries.length) return [];
  const res = await E.quoteMany(entries, { signal });
  const best = new Map();
  entries.forEach((e, i) => {
    const q = res[i];
    if (!q.ok) return;
    const usd = E.fromStartUnits(q.profit < 0n ? -q.profit : q.profit, e.route, ethUsd) * (q.profit < 0n ? -1 : 1);
    const old = best.get(e.route.id);
    if (!old || usd > old.profitUsd) best.set(e.route.id, { route: e.route, sizeUsd: e.usd, amountIn: e.amountIn, profit: q.profit, profitUsd: usd });
  });
  if (!best.size && res.every((q) => !q.ok) && res.some((q) => /network|not answer/i.test(q.error || ''))) throw new Error('The network did not answer.');
  return [...best.values()].sort((a, b) => b.profitUsd - a.profitUsd);
}
