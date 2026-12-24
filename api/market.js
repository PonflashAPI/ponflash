// /api/market: live data for the terminal. Read-only, no keys.
//   ?r=coins                              newest Pons launches and the busiest Pons coins
//   ?r=loops                             busy coins that trade in two or more pools the engine can pair up
//   ?r=coin&t=0x..                        one coin: its pools, with everything a swap needs to name them
//   ?r=tape&id=<pool>&t=0x..&w=1h|6h|1d|7d   candles and trades, read from swap events on chain
//   ?r=img&t=0x..                         the coin's picture
// Which coins exist and which are Pons coins comes from the Pons factories on chain. Volume, market cap and pictures
// come from DexScreener, discovery of busy coins also from GeckoTerminal. Candles and trades come from chain logs only.
import { AbiCoder, Interface, getAddress, keccak256 } from 'ethers';
import { rpc, rpcBatch, multicall, cached, sendJson, sendError, query, allowMethods } from './_chain.mjs';
import { PONS, V4, USDG, WETH } from '../js/config.js';
import { SEED } from './_seed.mjs';
import { logosOf, hasLogo, thumb } from './_logo.mjs';

const ZERO = '0x0000000000000000000000000000000000000000';
const coder = AbiCoder.defaultAbiCoder();
const low = (a) => String(a).toLowerCase();
const hex = (n) => `0x${Math.max(0, Math.floor(n)).toString(16)}`;
const ADDR = /^0x[0-9a-f]{40}$/;
const PONS_TOKEN = low(PONS.token);

const EV = new Interface([
  'event TokenLaunchedInstant(address indexed token,address indexed deployer,address indexed pairToken,uint256 launchConfigId,uint256 positionId,int24 startTick)',
]);
const V4_SWAP = '0x40e9cecb9f5f1f1c5b9c97dec2917b7ee92e57ba5563708daca94dd84ad7112f';
const V3_SWAP = '0xc42079f94a6350d7e6235f29174924f928cc2ac818eb64fed8004e115fbcca67';
const F_LAUNCH = 'function getLaunchedToken(address) view returns (address token)';
const F_HOOK = 'function memeHook() view returns (address)';
const F_KEYS = 'function poolKeys(bytes25) view returns (address c0,address c1,uint24 fee,int24 ts,address hooks)';
const F_STR = ['function name() view returns (string)', 'function symbol() view returns (string)'];

class Bad extends Error { constructor(status, m) { super(m); this.status = status; } }

async function getJson(url) {
  const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${new URL(url).hostname} answered ${r.status}`);
  return r.json();
}

// ---- which tokens are Pons coins: asked once per token, the answer never changes from yes
const known = new Map([[PONS_TOKEN, 'PONS']]);
async function classify(tokens) {
  const ask = tokens.filter((t) => !known.has(t));
  if (ask.length) {
    const rows = await multicall(ask.flatMap((t) => [PONS.factory, PONS.factoryV2].map((target) => ({ target, abi: [F_LAUNCH], fn: 'getLaunchedToken', args: [t] }))));
    ask.forEach((t, i) => {
      const [a, b] = [rows[2 * i], rows[2 * i + 1]];
      if (a.ok && low(a.value) === t) known.set(t, 'v3');
      else if (b.ok && low(b.value) === t) known.set(t, 'v2');
    });
  }
  return tokens.filter((t) => known.has(t));
}

const memeHook = () => cached('hook', async () => { const [r] = await multicall([{ target: PONS.factory, abi: [F_HOOK], fn: 'memeHook' }]); if (!r.ok) throw r.error; return r.value; }, { ttlMs: 3600e3 }).then((x) => x.value);

const poolId = (k) => keccak256(coder.encode(['address', 'address', 'uint24', 'int24', 'address'], [k.c0, k.c1, k.fee, k.ts, k.hooks]));
function launchKey(token, pair, hook) {
  const [c0, c1] = low(pair) < low(token) ? [pair, token] : [token, pair];
  return { c0: low(c0), c1: low(c1), fee: 0, ts: 200, hooks: hook };
}

// ---- block clock: a straight line between two real block times
async function clock(back) {
  const { value } = await cached(`clock:${back}`, async () => {
    const n = Number(await rpc('eth_blockNumber', []));
    const [a, b] = await rpcBatch([n, Math.max(1, n - back)].map((x) => ({ method: 'eth_getBlockByNumber', params: [hex(x), false] })));
    if (!a.ok || !b.ok) throw new Error('block times unavailable');
    const [t1, t0] = [Number(a.result.timestamp), Number(b.result.timestamp)];
    return { n, t1, per: (t1 - t0) / Math.max(1, Math.min(back, n - 1)) };
  }, { ttlMs: 4000 });
  return { ...value, at: (block) => Math.round(value.t1 - (value.n - block) * value.per) };
}

// ---- pairs from DexScreener
const quoteOf = (p, t) => (low(p.baseToken.address) === t ? p.quoteToken : null);
const isUni = (p) => p.dexId === 'uniswap' && (p.labels || []).some((l) => l === 'v3' || l === 'v4');
async function pairsFor(tokens) {
  const groups = [];
  for (let i = 0; i < tokens.length; i += 30) groups.push(tokens.slice(i, i + 30));
  const lists = await Promise.all(groups.map((g) => getJson(`https://api.dexscreener.com/tokens/v1/robinhood/${g.join(',')}`).catch(() => null)));
  if (lists.length && lists.every((l) => !l)) throw new Error('DexScreener did not answer');
  const by = new Map();
  for (const p of lists.flatMap((l) => l || [])) {
    const t = low(p.baseToken?.address || '');
    if (!by.has(t)) by.set(t, []);
    by.get(t).push(p);
  }
  return by;
}

const imgs = new Map(); // token -> picture url on DexScreener's CDN
const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : null);
function summary(t, all) {
  const pairs = all.filter(isUni).length ? all.filter(isUni) : all;
  const live = pairs.filter((p) => quoteOf(p, t));
  const main = live.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
  if (!main) return null;
  const sum = (f) => live.reduce((n, p) => n + (Number(f(p)) || 0), 0);
  const url = live.map((p) => p.info?.imageUrl).find(Boolean);
  if (url) imgs.set(t, url);
  return {
    t, s: main.baseToken.symbol, n: main.baseToken.name, img: !!url || hasLogo(t), v: known.get(t),
    price: num(main.priceUsd), mcap: num(main.marketCap ?? main.fdv), liq: sum((p) => p.liquidity?.usd), quote: main.quoteToken.symbol,
    vol24: sum((p) => p.volume?.h24), vol1: sum((p) => p.volume?.h1), chg5: num(main.priceChange?.m5 ?? 0), chg1: num(main.priceChange?.h1 ?? 0), chg24: num(main.priceChange?.h24 ?? 0),
    buys1: sum((p) => p.txns?.h1?.buys), sells1: sum((p) => p.txns?.h1?.sells), tx24: sum((p) => (p.txns?.h24?.buys || 0) + (p.txns?.h24?.sells || 0)),
    pools: live.filter((p) => isUni(p) && (p.liquidity?.usd || 0) >= 100).length,
    born: Math.min(...live.map((p) => p.pairCreatedAt || Infinity)) / 1000 || null,
    web: main.info?.websites?.[0]?.url || null, x: main.info?.socials?.find((s) => s.type === 'twitter')?.url || null,
  };
}

async function newest(limit = 60) {
  const c = await clock(300_000);
  for (const back of [60_000, 500_000, 4_000_000]) {
    const logs = await rpc('eth_getLogs', [{ address: PONS.factory, topics: [EV.getEvent('TokenLaunchedInstant').topicHash], fromBlock: hex(c.n - back), toBlock: hex(c.n) }]);
    if (logs.length >= limit || back === 4_000_000) {
      return logs.slice(-limit).reverse().map((l) => ({ t: low(`0x${l.topics[1].slice(26)}`), pair: low(`0x${l.topics[3].slice(26)}`), born: c.at(Number(l.blockNumber)) }));
    }
  }
  return [];
}

const busy = () => cached('busy', async () => {
  const urls = ['trending_pools?page=1', 'pools?page=1&sort=h24_volume_usd_desc', 'pools?page=2&sort=h24_volume_usd_desc', 'pools?page=3&sort=h24_volume_usd_desc'];
  const lists = await Promise.all(urls.map((u) => getJson(`https://api.geckoterminal.com/api/v2/networks/robinhood/${u}`).catch(() => null)));
  return [...new Set(lists.flatMap((l) => l?.data || []).map((p) => low(String(p.relationships?.base_token?.data?.id || '').split('_')[1])).filter((t) => ADDR.test(t)))];
}, { ttlMs: 120e3 }).then((x) => x.value).catch(() => []);

async function coins() {
  const [fresh, hot] = await Promise.all([newest(), busy()]);
  for (const f of fresh) known.set(f.t, 'v3');
  const pool = [...new Set([PONS_TOKEN, ...SEED, ...(await classify(hot))])];
  const all = [...new Set([...fresh.map((f) => f.t), ...pool])];
  const [by] = await Promise.all([pairsFor(all), logosOf(all).catch(() => {})]);
  const bare = fresh.filter((f) => !by.has(f.t));
  const text = await multicall(bare.flatMap((f) => ['name', 'symbol'].map((fn) => ({ target: f.t, abi: F_STR, fn }))));
  const names = new Map(bare.map((f, i) => [f.t, [text[2 * i], text[2 * i + 1]].map((r) => (r.ok ? String(r.value) : null))]));
  const rows = new Map(all.map((t) => [t, by.has(t) ? summary(t, by.get(t)) : null]));
  return {
    fresh: fresh.map((f) => {
      const r = rows.get(f.t);
      if (r) return { ...r, born: f.born };
      const [n, s] = names.get(f.t) || [];
      return { t: f.t, s: s || '?', n: n || 'Unnamed', img: hasLogo(f.t), v: 'v3', price: null, mcap: null, liq: null, vol24: 0, vol1: 0, buys1: 0, sells1: 0, tx24: 0, pools: 1, born: f.born };
    }),
    hot: all.map((t) => rows.get(t)).filter((r) => r && r.vol24 > 0).sort((a, b) => b.vol24 - a.vol24).slice(0, 100),
  };
}

// Every pair of one coin. A burst of coins would run into DexScreener's limit, so answers are shared between routes
// and an older one (at most ten minutes) stands in when a call fails. Quotes never use these prices, only the pool list.
const pairs1 = new Map();
async function pairsOne(t, maxAge) {
  const old = pairs1.get(t);
  if (old && Date.now() - old.at < maxAge) return old.ps;
  try {
    const ps = await getJson(`https://api.dexscreener.com/token-pairs/v1/robinhood/${t}`);
    if (!Array.isArray(ps)) throw new Error('DexScreener sent something else');
    if (pairs1.size > 600) pairs1.delete(pairs1.keys().next().value);
    pairs1.set(t, { ps, at: Date.now() });
    return ps;
  } catch (e) {
    if (old && Date.now() - old.at < 600e3) return old.ps;
    throw e;
  }
}

// a gap needs two pools priced in ETH or USDG
const BASES = new Set([ZERO, low(WETH.address), low(USDG.address)]);
async function loops() {
  const { value } = await cached('coins', coins, { ttlMs: 10e3 });
  const top = [...new Set([PONS_TOKEN, ...value.hot.map((c) => c.t)])].slice(0, 40);
  const rows = await Promise.all(top.map((t) => pairsOne(t, 240e3).then((ps) => {
    const own = ps.filter((p) => quoteOf(p, t) && isUni(p));
    const n = own.filter((p) => BASES.has(low(p.quoteToken.address)) && (p.liquidity?.usd || 0) >= 100).length;
    return n > 1 ? { ...summary(t, own), pools: n } : null;
  }, () => undefined)));
  if (rows.every((r) => r === undefined)) throw new Error('DexScreener did not answer');
  return { coins: rows.filter(Boolean).sort((a, b) => b.vol24 - a.vol24) };
}

async function coin(t) {
  const [ok] = await classify([t]);
  if (!ok) throw new Bad(404, 'That token was not launched by Pons.');
  const pairs = (await pairsOne(t, 20e3)).filter((p) => quoteOf(p, t) && isUni(p));
  await logosOf([t]).catch(() => {});
  const info = summary(t, pairs.slice());
  const list = pairs.map((p) => ({ id: low(p.pairAddress), quote: low(p.quoteToken.address), symbol: p.quoteToken.symbol, price: num(p.priceUsd), native: num(p.priceNative), liq: p.liquidity?.usd || 0, vol24: p.volume?.h24 || 0 }))
    .sort((a, b) => b.liq - a.liq).slice(0, 24);
  if (!list.length && t !== PONS_TOKEN) {
    // too new for the indexers: the launch record names its pool
    const logs = await rpc('eth_getLogs', [{ address: PONS.factory, topics: [EV.getEvent('TokenLaunchedInstant').topicHash, `0x${t.slice(2).padStart(64, '0')}`], fromBlock: hex(Number(await rpc('eth_blockNumber', [])) - 9_000_000), toBlock: 'latest' }]);
    if (logs.length) {
      const k = launchKey(t, `0x${logs[0].topics[3].slice(26)}`, await memeHook());
      const quote = k.c0 === t ? k.c1 : k.c0;
      list.push({ id: poolId(k), quote, symbol: quote === ZERO ? 'ETH' : quote === low(USDG.address) ? 'USDG' : 'asset', price: null, native: null, liq: 0, vol24: 0, key: k });
    }
  }
  const v3 = ['function token0() view returns (address)', 'function fee() view returns (uint24)'];
  const [n, s, ...rows] = await multicall([
    { target: t, abi: F_STR, fn: 'name' }, { target: t, abi: F_STR, fn: 'symbol' },
    ...list.flatMap((p) => (p.id.length === 66 ? [{ target: V4.positions, abi: [F_KEYS], fn: 'poolKeys', args: [p.id.slice(0, 52)] }] : [{ target: p.id, abi: v3, fn: 'fee' }])),
  ]);
  const pools = list.map((p, i) => {
    const r = rows[i];
    if (p.key) { const { key, ...rest } = p; return { ...rest, kind: 'v4', fee: key.fee, ts: key.ts, hooks: key.hooks }; }
    if (!r.ok) return null;
    if (p.id.length !== 66) return { ...p, kind: 'v3', fee: Number(r.value), ts: 0, hooks: ZERO };
    const k = r.value;
    const key = { c0: low(k.c0), c1: low(k.c1), fee: Number(k.fee), ts: Number(k.ts), hooks: k.hooks };
    if (poolId(key) !== p.id) return null; // never hand out a key that does not hash back to its pool
    return { ...p, quote: key.c0 === t ? key.c1 : key.c0, kind: 'v4', fee: key.fee, ts: key.ts, hooks: key.hooks };
  }).filter(Boolean);
  return { t: getAddress(t), n: n.ok ? n.value : info?.n || '', s: s.ok ? s.value : info?.s || '', v: known.get(t), info, pools };
}

// ---- candles and trades from swap events
const WINDOWS = { '1h': [3600, 60], '6h': [21600, 300], '1d': [86400, 900], '7d': [604800, 7200] };
async function swaps(filter, from, to, depth = 0) {
  try {
    return await rpc('eth_getLogs', [{ ...filter, fromBlock: hex(from), toBlock: hex(to) }]);
  } catch (e) {
    if (depth >= 5 || !/10,?000|limit|exceed|too many|range/i.test(e.message)) throw e;
    const mid = Math.floor((from + to) / 2);
    const [a, b] = await Promise.all([swaps(filter, from, mid, depth + 1), swaps(filter, mid + 1, to, depth + 1)]);
    return a.concat(b);
  }
}

async function tape(id, t, w) {
  const [span, step] = WINDOWS[w];
  const v4 = id.length === 66;
  // which side of the pool the coin is on, and the decimals of the other side
  const key = v4 ? await multicall([{ target: V4.positions, abi: [F_KEYS], fn: 'poolKeys', args: [id.slice(0, 52)] }]).then(([r]) => (r.ok && Number(r.value.ts) ? r.value : null)) : null;
  let quote, coinIs0;
  if (v4 && !key) {
    const c = await coin(t);
    const p = c.pools.find((x) => x.id === id);
    if (!p) throw new Bad(404, 'No such pool for this coin.');
    quote = p.quote; coinIs0 = t < quote;
  } else {
    const [a, b] = v4 ? [low(key.c0), low(key.c1)] : (await multicall(['token0', 'token1'].map((fn) => ({ target: id, abi: [`function ${fn}() view returns (address)`], fn })))).map((r) => low(r.ok ? r.value : ''));
    if (a !== t && b !== t) throw new Bad(404, 'No such pool for this coin.');
    coinIs0 = a === t; quote = coinIs0 ? b : a;
  }
  const qd = quote === low(USDG.address) ? 6 : 18;
  const c = await clock(300_000);
  const from = Math.max(1, c.n - Math.ceil(span / c.per));
  const filter = v4 ? { address: V4.manager, topics: [V4_SWAP, id] } : { address: id, topics: [V3_SWAP] };
  const logs = await swaps(filter, from, c.n);
  const scale = 10 ** (coinIs0 ? 18 - qd : qd - 18);
  const candles = new Map(), trades = [];
  for (const l of logs) {
    const word = (i) => BigInt(`0x${l.data.slice(2 + 64 * i, 66 + 64 * i)}`);
    const s = (x) => Number(BigInt.asIntN(256, x));
    const r = (Number(word(2)) / 2 ** 96) ** 2;
    const price = coinIs0 ? r * scale : 1 / (r * scale);
    if (!(price > 0) || !Number.isFinite(price)) continue;
    const sign = v4 ? 1 : -1; // v4 events count from the trader's side, v3 events from the pool's
    const coinAmt = sign * s(word(coinIs0 ? 0 : 1)) / 1e18, quoteAmt = Math.abs(s(word(coinIs0 ? 1 : 0))) / 10 ** qd;
    const at = c.at(Number(l.blockNumber)), k = at - (at % step);
    const last = candles.get(k);
    if (last) { last[2] = Math.max(last[2], price); last[3] = Math.min(last[3], price); last[4] = price; last[5] += quoteAmt; } else candles.set(k, [k, price, price, price, price, quoteAmt]);
    trades.push([at, coinAmt > 0 ? 1 : 0, Math.abs(coinAmt), quoteAmt, price, l.transactionHash]);
  }
  const out = [...candles.values()].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < out.length; i++) { // each candle opens where the last one closed
    out[i][1] = out[i - 1][4]; out[i][2] = Math.max(out[i][2], out[i][1]); out[i][3] = Math.min(out[i][3], out[i][1]);
  }
  return { id, step, block: c.n, now: c.t1, from: c.t1 - span, count: trades.length, candles: out, trades: trades.slice(-60).reverse() };
}

async function picture(t, res) {
  const [ok] = await classify([t]);
  if (!ok) throw new Bad(404, 'That token was not launched by Pons.');
  if (!imgs.has(t)) { const by = await pairsFor([t]).catch(() => new Map()); if (by.has(t)) summary(t, by.get(t)); }
  // the logo set at launch lives in the token itself; DexScreener's copy is the second source
  const buf = await thumb((await logosOf([t])).get(t), imgs.get(t));
  if (!buf) { res.statusCode = 404; res.setHeader('cache-control', 'public, max-age=30, s-maxage=60'); return res.end(); }
  res.statusCode = 200;
  res.setHeader('content-type', 'image/webp');
  res.setHeader('cache-control', 'public, max-age=86400, s-maxage=604800');
  res.end(buf);
}

export default async function handler(req, res) {
  if (!allowMethods(req, res)) return;
  const q = query(req);
  const t = low(q.t || '');
  try {
    if (q.r === 'coins') {
      const { value, at, stale } = await cached('coins', coins, { ttlMs: 10e3 });
      return sendJson(res, 200, { ...value, at, stale }, { sMaxAge: 8, swr: 20 });
    }
    if (q.r === 'loops') { const { value, at } = await cached('loops', loops, { ttlMs: 240e3, staleMs: 1800e3 }); return sendJson(res, 200, { ...value, at }, { sMaxAge: 120, swr: 600 }); }
    if (!ADDR.test(t)) throw new Bad(400, 'That is not a token address.');
    if (q.r === 'coin') { const { value, at } = await cached(`coin:${t}`, () => coin(t), { ttlMs: 8e3, staleMs: 60e3 }); return sendJson(res, 200, { ...value, at }, { sMaxAge: 6, swr: 10 }); }
    if (q.r === 'tape') {
      const id = low(q.id || '');
      const w = String(q.w || '6h');
      if (!/^0x([0-9a-f]{40}|[0-9a-f]{64})$/.test(id) || !Object.hasOwn(WINDOWS, w)) throw new Bad(400, 'Unknown pool or window.');
      const slow = w === '7d';
      const { value } = await cached(`tape:${id}:${t}:${w}`, () => tape(id, t, w), { ttlMs: slow ? 30e3 : 3e3, staleMs: 60e3 });
      return sendJson(res, 200, value, { sMaxAge: slow ? 30 : 3, swr: 5 });
    }
    if (q.r === 'img') return await picture(t, res);
    throw new Bad(404, 'No such route.');
  } catch (e) {
    if (!(e instanceof Bad)) console.error('api/market failed:', q.r, e && e.message);
    return sendError(res, e instanceof Bad ? e.status : 502, e instanceof Bad ? e.message : 'The data source did not answer. Try again in a moment.');
  }
}
