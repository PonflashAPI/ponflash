#!/usr/bin/env node
// Clicks through the real pages in headless Chrome and lands flashes from both of them, on an anvil fork of Robinhood
// Chain made after the deploy, against the PonFlash that is live on mainnet.
//   node tools/e2e-app.mjs board|terminal|dashboard [--shots dir]
// board and terminal use their own accounts and Chrome, so they can run at the same time; dashboard goes after them.
// Needs the dev server on 6077 and the fork on 8673.
import { readFileSync, mkdirSync } from 'node:fs';
import { configure, rpc, encodeCall, selector, getAddress } from '../js/rpc.js';
import { ENGINE, UNI, UNIVERSE, WETH } from '../js/config.js';
import * as C from '../js/chain.js';
import * as E from '../js/engine.js';
import * as F from '../js/format.js';
import * as S from '../js/swap.js';
import * as W from '../js/wallet.js';
import { quoteLoops } from '../js/loops.js';
import { launchChrome, openPage } from './lib/cdp.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:6077', FORK = process.env.FORK || 'http://127.0.0.1:8673';
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
configure({ base: BASE, rpc: FORK, href: `http://127.0.0.1/?rpc=${encodeURIComponent(FORK)}`, timeoutMs: 300000 });
const part = process.argv[2], PORT = { board: 9485, terminal: 9486, dashboard: 9487 }[part];
if (!PORT) { console.error('name a part: board, terminal or dashboard'); process.exit(2); }
const [pusher, user] = part === 'terminal' ? ['0x7FF8401aF5ffBfAb3BbE6B10b3BD570e8C04B6a4', '0x6F7F82300F2432bcD41A4Af5B44a028E1156A02e'] : ['0x3aC1b7D5E0F24896aB5c7d1E92f3B6048dC5A7E1', '0x91eD4c7B20aF3658bC1D9e07f5A2834B6c0E7d5F'].map((a) => getAddress(a.toLowerCase()));
let bad = 0, id = 0;
const check = (ok, what, note = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${note ? `: ${note}` : ''}`); if (!ok) bad++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const raw = async (method, params = []) => { const j = await (await fetch(FORK, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) })).json(); if (j.error) throw Object.assign(new Error(j.error.message), j.error); return j.result; };
const mined = async (h) => { for (;;) { const r = await raw('eth_getTransactionReceipt', [h]); if (r) return r; await sleep(200); } };
const send = async (tx) => { const r = await mined(await raw('eth_sendTransaction', [{ from: pusher, gas: '0x2dc6c0', ...tx }])); if (r.status !== '0x1') throw new Error('setup transaction reverted'); return r; };
const until = async (page, fn, args, label, ms = 25000) => { const t = Date.now(); for (;;) { const v = await page.eval(fn, ...args).catch(() => null); if (v) return v; if (Date.now() - t > ms) { await shot(page, `stuck-${part}`); const why = await page.eval(() => { const x = (s) => document.querySelector(s)?.textContent.replace(/\s+/g, ' ').trim().slice(0, 160); return JSON.stringify({ run: x('[data-app="run"]'), best: x('[data-app="best"]'), profit: x('[data-app="q-profit"]'), note: x('[data-app="q-note"]'), route: x('[data-route][aria-checked="true"]'), loop: x('#loop-note'), state: x('#d-state') }); }).catch(() => ''); throw new Error(`timed out waiting for ${label} ${why}`); }; await sleep(300); } };
const click = (page, sel) => page.eval((s) => { document.querySelector(s).click(); return true; }, sel);
const shot = (page, n) => (SHOTS ? page.screenshot(`${SHOTS}/${n}.png`, {}) : null);
const MOCK = readFileSync(new URL('./mock-wallet.js', import.meta.url), 'utf8');
const errors = (p) => p.errors.filter((e) => !/favicon|WebGL|GPU stall/i.test(`${e.url} ${e.text}`)).map((e) => e.text).join(' | ');
let chrome;
const open = async (path) => {
  const page = await openPage({ port: PORT, width: 1440, height: 900, timeout: 120000 });
  const cfg = { account: user, chainId: '0x1237', rpcUrl: FORK, dry: false, authorized: false, persist: false, latencyMs: 5, name: 'Test Wallet', rdns: 'com.ponflash.testwallet' };
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__MOCK_WALLET_CONFIG__ = ${JSON.stringify(cfg)};\n${MOCK}` });
  await page.goto(`${BASE}${path}`, { settle: 500 });
  return page;
};
const paid = async (hash, startDec) => {
  const rc = await mined(hash);
  const ev = rc.logs.filter((l) => l.address.toLowerCase() === ENGINE.address.toLowerCase()).map(E.decodeFlashLog).find(Boolean);
  return { ok: rc.status === '0x1' && ev && ev.profit > 0n && ev.toYou === ev.profit - ev.fee && ev.fee === ev.profit / 10n, ev, gas: BigInt(rc.gasUsed), rc, startDec };
};
try {
  for (const a of [pusher, user]) await raw('anvil_setBalance', [a, `0x${(10n ** 20n).toString(16)}`]);
  const counted = async () => BigInt(await rpc('eth_call', [{ to: ENGINE.address, data: selector('cycles()') }, 'latest']));
  chrome = await launchChrome({ port: PORT });

  let page; const q = `rpc=${encodeURIComponent(FORK)}`;
  if (part === 'board') {
  // ---- the flash board
  const nvda = UNIVERSE.find((s) => s.symbol === 'NVDA');
  await send({ to: WETH.address, data: selector('deposit()'), value: `0x${(40n * 10n ** 18n).toString(16)}` });
  await send({ to: WETH.address, data: encodeCall('function approve(address,uint256) returns (bool)', [UNI.swapRouter02, 1n << 255n]) });
  await send({ to: UNI.swapRouter02, data: encodeCall('function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96) params) payable returns (uint256 amountOut)', [[WETH.address, nvda.address, 3000, pusher, 15n * 10n ** 18n, 0n, 0n]]) });
  // a cold fork fetches every slot from mainnet: warm what the page will read, all at once
  const t0 = Date.now(), u = await C.readUniverse(), nv = u.stocks.find((x) => x.symbol === 'NVDA');
  await Promise.all(nv.routes.slice(0, 10).map((x) => E.quoteGrid(x, undefined, u.ethUsd).catch(() => null)));
  const top = (await Promise.all(nv.routes.slice(0, 10).map((x) => E.bestSize(x, u.ethUsd).then((b) => ({ x, b }), () => null)))).filter((x) => x?.b.ok).sort((a, b) => b.b.profitUsd - a.b.profitUsd)[0];
  console.log(`  warm in ${Date.now() - t0} ms, best NVDA route ${top?.x.label} ${top?.b.profitUsd}`);
  page = await open(`/app?${q}&stock=NVDA`);
  await until(page, () => document.querySelectorAll('[data-app="scan-body"] tr[data-sym]').length > 5, [], 'the scan', 45000);
  await click(page, '[data-shell="wallet"]');
  await until(page, () => document.querySelectorAll('[data-wallet]').length, [], 'the wallet list');
  await page.eval(() => [...document.querySelectorAll('[data-wallet]')].find((b) => /Test Wallet/.test(b.textContent)).click());
  const chip = await until(page, () => { const b = document.querySelector('[data-shell="wallet"]'); return b.hasAttribute('data-user-address') && b.textContent; }, [], 'the connected wallet');
  check(chip === F.shortAddr(user), 'board: wallet connects', chip);
  await page.eval(() => document.querySelector('[data-app="scan-body"] tr[data-sym="NVDA"] button').click());
  await until(page, () => document.querySelector('[data-route]'), [], 'the routes');
  await page.eval((id) => { if (!document.querySelector(`[data-route="${id}"]`)) document.querySelector('[data-app="routes-more"]').click(); document.querySelector(`[data-route="${id}"]`).click(); }, top.x.id);
  await click(page, '[data-app="best"]');
  await until(page, () => { const b = document.querySelector('[data-app="run"]'); return document.querySelector('[data-app="best"]').textContent === 'Best size' && !b.disabled && b.textContent === 'Run cycle'; }, [], 'an open route', 45000);
  const shown = await page.eval(() => ({ size: document.querySelector('[data-app="size"]').value, profit: document.querySelector('[data-app="q-profit"]').textContent }));
  await shot(page, 'board-route');
  await page.eval(() => { window.__mockWallet.config.dry = true; });
  await click(page, '[data-app="run"]');
  const said = await until(page, () => { const l = document.querySelector('[data-app="run-log"]'); return l.dataset.phase === 'error' && l.textContent; }, [], 'the refusal');
  check(/You rejected/.test(said), 'board: a refused signature is said plainly, nothing sent');
  await page.eval(() => { window.__mockWallet.config.dry = false; });
  await until(page, () => { const b = document.querySelector('[data-app="run"]'); return !b.disabled && b.textContent === 'Run cycle'; }, [], 'Run cycle again');
  await click(page, '[data-app="run"]');
  const res = await until(page, () => { const e = document.querySelector('[data-app="run-result"]'), l = document.querySelector('[data-app="run-log"]'); return e ? { hash: e.dataset.hash, you: e.dataset.toYou, text: e.textContent } : l.dataset.phase === 'error' ? { error: l.textContent } : null; }, [], 'the cycle', 45000);
  if (res.error) throw new Error(res.error);
  const p1 = await paid(res.hash);
  check(p1.ok && String(p1.ev.toYou) === res.you, 'board: Run cycle lands on PonFlash', `size $${shown.size}, shown ${shown.profit}, page "${res.text}", ${p1.gas} gas`);
  const listed = await until(page, (h) => !!document.querySelector(`[data-app="mine"] [data-hash="${h}"]`) && !!document.querySelector(`[data-app="tape"] [data-hash="${h}"]`), [res.hash], 'Your Cycles and Tape');
  check(listed, 'board: Your Cycles and Tape show it');
  await shot(page, 'board-landed');
  check(!errors(page), 'board: no console errors', errors(page));
  await page.close();

  } else if (part === 'terminal') {
  // ---- the coin terminal
  const TIDE = '0x5dd89189769deb28e1e24fb8623e28856b6b5300';
  const tide = await (await fetch(`${BASE}/api/market?r=coin&t=${TIDE}`)).json();
  let on = 0;
  await W.connect(W.useProvider({ on() {}, removeListener() {}, request: ({ method, params }) => (/accounts/i.test(method) ? [pusher] : method === 'eth_chainId' ? '0x1237' : (on++, raw(method, params))) }, { name: 'fork', id: 'fork' }));
  await S.swap({ pool: tide.pools.find((p) => p.quote === S.ETH && p.fee === 10000), coin: tide.t, buy: true, amount: 3n * 10n ** 17n, minOut: 0n, account: pusher });
  await quoteLoops(tide, 1530); // warm the fork
  page = await open(`/terminal?${q}&c=${TIDE}`);
  await until(page, () => document.querySelector('[data-flash]'), [], 'a paying loop', 45000);
  await shot(page, 'terminal-loop');
  await click(page, '[data-shell="wallet"]');
  await sleep(800);
  await page.eval(() => { const b = [...document.querySelectorAll('#wallets button')].find((x) => /Test Wallet/.test(x.textContent)); if (b) b.click(); });
  await until(page, (c) => document.querySelector('[data-shell="wallet"]').textContent === c, [F.shortAddr(user)], 'the wallet');
  await until(page, () => { const b = document.querySelector('[data-flash]'); if (b && !b.disabled) b.click(); return /Landed/.test(document.querySelector('#loop-note').textContent); }, [], 'the loop to land', 45000);
  const hash = await page.eval(() => document.querySelector('#loop-note a').href.split('/').pop());
  const p2 = await paid(hash);
  check(p2.ok, 'terminal: Flash it lands on PonFlash', `${await page.eval(() => document.querySelector('#loop-note').textContent)} ${p2.gas} gas`);
  // the swap box
  await page.eval(() => { const i = document.querySelector('#amount'); i.value = '0.001'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  const label = await until(page, () => { const b = [...document.querySelectorAll('button.btn')].find((x) => /^Buy /.test(x.textContent.trim()) && !x.disabled); return b && (b.click(), b.textContent); }, [], 'the Buy button');
  const had = await S.balance(tide.t, user);
  let got = had; for (let i = 0; i < 60 && got === had; i++) { await sleep(500); got = await S.balance(tide.t, user); }
  check(got > had, 'terminal: the buy button buys', `${label.trim()}, ${F.units(got - had, 18, 2)} coins`);
  await sleep(1500); await shot(page, 'terminal-bought');
  check(!errors(page), 'terminal: no console errors', errors(page));
  await page.close();

  } else {
  // ---- the dashboard counts them
  const c1 = await counted();
  page = await open(`/dashboard?${q}`);
  const n = await until(page, (want) => { const t = document.querySelector('[data-d="cycles"]').textContent; return t === want && t; }, [String(c1)], 'the cycle count');
  await until(page, () => document.querySelectorAll('#cycles a').length >= 2, [], 'the cycle list');
  check(c1 >= 2n, 'dashboard: cycles counted from the contract', `${n} landed on the fork`);
  await sleep(6000); await shot(page, 'dashboard');
  check(!errors(page), 'dashboard: no console errors', errors(page));
  }
} catch (e) { check(false, 'run', e.stack || e.message); }
try { await (chrome?.close?.() ?? chrome?.kill?.()); } catch { /* gone */ }
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
