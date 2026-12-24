#!/usr/bin/env node
// Buys and sells Pons coins through js/swap.js, then lands a flash loop through js/loops.js and the deployed PonFlash,
// all as signed transactions on an anvil fork of Robinhood Chain.
//   node tools/e2e-coins.mjs          needs the dev server on 6077 and a fork made after the deploy on 8673
const BASE = process.env.BASE || 'http://127.0.0.1:6077', FORK = process.env.FORK || 'http://127.0.0.1:8673';
import { configure, rpc } from '../js/rpc.js';
import { ENGINE } from '../js/config.js';
import * as W from '../js/wallet.js';
import * as S from '../js/swap.js';
import * as E from '../js/engine.js';
import { quoteLoops } from '../js/loops.js';
configure({ base: BASE, rpc: FORK, href: `http://127.0.0.1/?rpc=${encodeURIComponent(FORK)}` });
const me = '0x7FF8401aF5ffBfAb3BbE6B10b3BD570e8C04B6a4'; // a fresh address: anvil's public test keys carry sweeper code on this chain
let bad = 0;
const check = (ok, what, note = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${note ? `: ${note}` : ''}`); if (!ok) bad++; };
let id = 0;
const raw = async (method, params = []) => { const r = await (await fetch(FORK, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) })).json(); if (r.error) throw Object.assign(new Error(r.error.message), r.error); return r.result; };
let sent = 0; const hashes = [];
const gasPaid = async (list) => (await Promise.all(list.map((h) => raw('eth_getTransactionReceipt', [h])))).reduce((n, x) => n + BigInt(x.gasUsed) * BigInt(x.effectiveGasPrice), 0n);
const provider = { on() {}, removeListener() {}, request: async ({ method, params }) => {
  if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [me];
  if (method === 'eth_chainId') return '0x1237';
  const out = await raw(method, params);
  if (method === 'eth_sendTransaction') { sent++; hashes.push(out); }
  return out;
} };
await raw('anvil_setBalance', [me, `0x${(10n ** 20n).toString(16)}`]);
await W.connect(W.useProvider(provider, { name: 'fork', id: 'fork' }));
const coinOf = async (t) => (await fetch(`${BASE}/api/market?r=coin&t=${t}`)).json();
const fmt = (x) => (Number(x) / 1e18).toPrecision(6);
const now = async () => { const b = await raw('eth_getBlockByNumber', ['latest', false]); return Number(b.timestamp); };

async function round(coin, pool, amount, label) {
  const out = await S.quote({ pool, coin: coin.t, buy: true, amount });
  const had = await S.balance(coin.t, me);
  const r = await S.swap({ pool, coin: coin.t, buy: true, amount, minOut: out * 97n / 100n, account: me });
  const got = (await S.balance(coin.t, me)) - had;
  check(r.status === 'success' && got === out, `buy ${coin.s} ${label}`, `${fmt(got)} coins, exactly the quote`);
  const half = got / 2n, back = await S.quote({ pool, coin: coin.t, buy: false, amount: half });
  const before = await S.balance(pool.quote, me); sent = 0; hashes.length = 0;
  const s = await S.swap({ pool, coin: coin.t, buy: false, amount: half, minOut: back * 97n / 100n, account: me });
  const gain = (await S.balance(pool.quote, me)) - before + (pool.quote === S.ETH ? await gasPaid(hashes) : 0n);
  check(s.status === 'success' && sent === 3 && gain === back, `sell half of ${coin.s} ${label}`, `exactly the quoted ${pool.symbol} came back, ${sent} signatures`);
  await S.quote({ pool, coin: coin.t, buy: true, amount }).then(async (q) => {
    try { await S.swap({ pool, coin: coin.t, buy: true, amount, minOut: q * 2n, account: me }); check(false, 'minimum received is enforced'); } catch (e) { check(/revert/i.test(e.message), 'minimum received is enforced', e.message); }
  });
}
try {
  const tide = await coinOf('0x5dd89189769deb28e1e24fb8623e28856b6b5300');
  const part = process.argv[2] || 'all';
  const fresh = part === 'flash' ? null : (await (await fetch(`${BASE}/api/market?r=coins`)).json()).fresh.find((c) => c.quote === 'ETH' && Date.now() / 1000 - c.born > 900);
  if (part !== 'flash') await round(tide, tide.pools.find((p) => p.quote === S.ETH && p.fee === 0), 10n ** 15n, '(v2 factory, ETH)');
  const mirai = await coinOf('0xafe7689888198383ede618603b4a828ee7283e89');
  if (part !== 'flash') await round(mirai, mirai.pools.find((p) => p.quote === S.ETH), 10n ** 15n, '(current factory, ETH)');
  if (fresh) { const c = await coinOf(fresh.t); await round(c, c.pools[0], 10n ** 15n, '(launched minutes ago)').catch((e) => check(false, `new coin ${fresh.s}`, e.message)); }

  if (part === 'trade') { console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0); }
  // open a gap with a real buy in TIDE's second pool, then flash it
  const eth = 1530, second = tide.pools.find((p) => p.quote === S.ETH && p.fee === 10000);
  const calm = await quoteLoops(tide, eth);
  check(calm.length > 0, 'loops quote before the push', `best ${calm[0].profitUsd.toFixed(4)} USD`);
  await S.swap({ pool: second, coin: tide.t, buy: true, amount: 3n * 10n ** 17n, minOut: 0n, account: me });
  const best = (await quoteLoops(tide, eth))[0];
  check(best.profit > 0n, 'the push opens a loop', `${best.route.label}, +${best.profitUsd.toFixed(2)} USD on $${best.sizeUsd}`);
  const eoa = '0x6F7F82300F2432bcD41A4Af5B44a028E1156A02e', had = await S.balance(S.ETH, eoa);
  const t = await W.sendFlash({ route: best.route, amountIn: best.amountIn, minProfit: E.minProfitFor(best.profit), to: eoa });
  const r = await t.wait();
  const got = (await S.balance(S.ETH, eoa)) - had;
  check(r.status === 'success' && r.flash && r.flash.profit === best.profit && got === r.flash.toYou, `flash lands on the deployed contract ${ENGINE.address}`, `profit ${fmt(best.profit)} ETH, 90% paid out, ${r.gasUsed} gas`);
  const code = await rpc('eth_getCode', [ENGINE.address, 'latest']);
  check(code.length > 10000, 'the contract on the fork is the mainnet one');
} catch (e) { check(false, 'run', e.stack || e.message); }
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
