// The Pons coin terminal: list, chart, trades, a swap box and flash loops. Data: api/market.js. Quotes: the chain.
import { toast, markMenu } from './shell.js';
import { CHAIN, USDG, UNI } from './config.js';
import * as W from './wallet.js';
import * as E from './engine.js';
import * as S from './swap.js';
import * as F from './format.js';
import { pic } from './pic.js';
import { quoteLoops, loopsFor, feeText } from './loops.js';
import { ethCall } from './rpc.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// a short cross-fade between views where the browser has one
const swapView = (fn) => { if (document.startViewTransition && !calm && !document.hidden) document.startViewTransition(fn); else fn(); };

const TAB = ['fresh', 'hot', 'loops'].find((t) => t === new URLSearchParams(location.search).get('tab')) || 'fresh';
const st = { tab: TAB, lists: {}, coin: null, addr: null, pool: null, w: '1d', tape: null, buy: true, quote: null, busy: false, eth: null, bal: null };

async function api(params) {
  const r = await fetch(`/api/market?${new URLSearchParams(params)}`);
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error((j && j.error) || 'The data source did not answer. Try again in a moment.');
  return j;
}

// ---- numbers
const SUB = '₀₁₂₃₄₅₆₇₈₉';
function price(n) {
  if (!(n > 0)) return F.EMPTY;
  if (n >= 0.001) return `$${n >= 1 ? n.toLocaleString('en-US', { maximumFractionDigits: 2 }) : n.toPrecision(4)}`;
  const zeros = Math.floor(-Math.log10(n)), digits = (n * 10 ** (zeros + 4)).toFixed(0).slice(0, 4);
  return `$0.0${String(zeros).split('').map((d) => SUB[d]).join('')}${digits}`;
}
const money = (n) => (n === null || n === undefined ? F.EMPTY : F.usd(n, { compact: n >= 1000 }));
const chg = (n) => (n === null || n === undefined ? `<span>${F.EMPTY}</span>` : `<span class="${n > 0 ? 'up' : n < 0 ? 'down' : ''}">${n > 0 ? '+' : ''}${Number(n).toFixed(Math.abs(n) >= 100 ? 0 : 1)}%</span>`);
const count = (n) => F.num(n, { compact: n >= 10000, digits: n >= 10000 ? undefined : n >= 100 ? 0 : 2 });
const age = (sec) => (sec ? F.ago(new Date(sec * 1000)) : F.EMPTY);

// ---- list
const NOTES = {
  fresh: 'Straight from the Pons factory, newest first.',
  hot: 'By volume in the last 24 hours.',
  loops: 'Coins with two or more ETH or USDG pools, where a flash loop is possible.',
};
function drawList() {
  const list = st.lists[st.tab];
  const q = $('#find').value.trim().toLowerCase();
  if (!list) { $('#list').innerHTML = ''; return; }
  const rows = q ? [...new Map([...(st.lists.fresh || []), ...(st.lists.hot || []), ...(st.lists.loops || [])].map((c) => [c.t, c])).values()].filter((c) => `${c.s} ${c.n} ${c.t}`.toLowerCase().includes(q)) : list;
  const top = $('#list').scrollTop;
  $('#list').innerHTML = rows.map((c) => `<li><button type="button" class="row" data-coin="${esc(c.t)}" aria-current="${c.t === st.addr}">
    <span class="pic">${pic(c)}</span><span><b>${esc(c.s)}</b><small>${esc(st.tab === 'fresh' && !q ? age(c.born) : st.tab === 'loops' && !q ? `${c.pools} pools` : c.n)}</small></span>
    <span class="r"><b>${money(c.mcap)}</b><small>${c.vol24 ? `vol ${money(c.vol24)}` : 'no trades yet'} ${c.price ? chg(c.chg1) : ''}</small></span></button></li>`).join('');
  $('#list').scrollTop = top;
  $('#list-note').textContent = q ? (rows.length ? `${rows.length} found.` : /^0x[0-9a-f]{40}$/.test(q) ? 'Press Enter to open that address.' : 'Nothing in the lists matches. Paste the token address to open any Pons coin.') : NOTES[st.tab];
}
async function loadList() {
  try {
    if (st.tab === 'loops') st.lists.loops = (await api({ r: 'loops' })).coins;
    else { const j = await api({ r: 'coins' }); st.lists.fresh = j.fresh; st.lists.hot = j.hot; }
    drawList();
  } catch (e) { if (!st.lists[st.tab]) $('#list-note').textContent = e.message; else $('#list-note').textContent = 'Could not refresh. These numbers are a little old.'; }
}
$('#list').addEventListener('click', (e) => { const b = e.target.closest('[data-coin]'); if (b) open(b.dataset.coin, true); });
for (const b of $$('[data-tab]')) b.addEventListener('click', () => {
  $('#find').value = '';
  st.tab = b.dataset.tab;
  $$('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  markMenu(`terminal:${st.tab}`);
  swapView(drawList);
  if (!st.lists[st.tab]) $('#list-note').textContent = st.tab === 'loops' ? 'Counting the pools of the busiest coins.' : 'Reading the Pons factory.';
  loadList();
});
$('#find').addEventListener('input', drawList);
$('#find').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const v = e.target.value.trim().toLowerCase();
  const first = $('#list [data-coin]');
  if (/^0x[0-9a-f]{40}$/.test(v)) open(v, true); else if (first) open(first.dataset.coin, true);
});

// ---- one coin
async function open(t, push) {
  t = t.toLowerCase();
  if (push && t !== st.addr) history.pushState(null, '', `/terminal?c=${t}${keep()}`);
  const changed = t !== st.addr;
  st.addr = t;
  if (changed) { Object.assign(st, { coin: null, pool: null, tape: null, quote: null, bal: null, loops: null }); $('#amount').value = ''; }
  const known = Object.values(st.lists).flat().find((c) => c && c.t === t);
  swapView(() => {
    $('.tm').dataset.view = 'coin';
    $('#coin').hidden = $('#side').hidden = false;
    $$('#list [data-coin]').forEach((x) => x.setAttribute('aria-current', x.dataset.coin === t));
    if (changed) { head(known || { t, s: '…', n: 'Reading the chain' }); $('#c-links').innerHTML = ''; $('#pool').innerHTML = ''; $('#trades').innerHTML = ''; $('#loops').innerHTML = ''; $('#loop-note').textContent = 'Looking for a second pool.'; draw(); drawTrade(); }
  });
  if (push && innerWidth <= 860) scrollTo(0, 0);
  await loadCoin();
}
const keep = () => { const q = new URLSearchParams(location.search); return ['rpc', 'engine'].filter((k) => q.get(k)).map((k) => `&${k}=${encodeURIComponent(q.get(k))}`).join(''); };

function head(c) {
  $('#c-pic').innerHTML = pic(c);
  $('#c-sym').textContent = c.s; $('#c-name').textContent = c.n;
  $('#c-price').textContent = price(c.price);
  $('#c-chg').innerHTML = c.price ? `${chg(c.chg1)} in 1h` : '';
  const cells = [['Market cap', money(c.mcap)], ['Liquidity', money(c.liq)], ['Volume 24h', money(c.vol24)], ['Trades 24h', c.tx24 === undefined ? F.EMPTY : count(c.tx24)], ['Buys, sells 1h', c.buys1 === undefined ? F.EMPTY : `${c.buys1}, ${c.sells1}`], ['Age', c.born ? age(c.born).replace(' ago', '') : F.EMPTY]];
  $('#c-stats').innerHTML = cells.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
}
const link = (url, text) => { try { return new URL(url).protocol === 'https:' ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${text}</a>` : ''; } catch { return ''; } };

async function loadCoin() {
  const t = st.addr;
  let c;
  try { c = await api({ r: 'coin', t }); } catch (e) {
    if (t !== st.addr || st.coin) return;
    $('#c-name').textContent = e.message; $('#chart-note').textContent = ''; $('#loop-note').textContent = ''; return;
  }
  if (t !== st.addr) return;
  const first = !st.coin;
  st.coin = c;
  const row = Object.values(st.lists).flat().find((x) => x && x.t === t) || {};
  head({ ...row, ...(c.info || {}), t, s: c.s, n: c.n, born: row.born || c.info?.born });
  document.title = `${c.s} · Ponflash terminal`;
  if (first) {
    st.pool = c.pools[0] || null;
    $('#c-links').innerHTML = `<button type="button" data-copy="${esc(c.t)}">Copy address</button>${link(`${CHAIN.explorer}/token/${c.t}`, 'Explorer')}${c.info?.web ? link(c.info.web, 'Website') : ''}${c.info?.x ? link(c.info.x, 'X') : ''}`;
    drawTrade(); loadTape(); balances(); loops();
  } else if (st.pool) st.pool = c.pools.find((p) => p.id === st.pool.id) || st.pool;
  $('#pool').innerHTML = c.pools.map((p) => `<option value="${p.id}">${esc(p.symbol)} pool, ${p.liq ? `${money(p.liq)} liquidity` : 'new'}, fee ${feeText(p)}</option>`).join('');
  if (st.pool) $('#pool').value = st.pool.id;
  if (!c.pools.length) $('#chart-note').textContent = 'No open Uniswap pool found for this coin yet.';
}
$('#pool').addEventListener('change', (e) => { st.pool = st.coin.pools.find((p) => p.id === e.target.value); st.tape = null; draw(); loadTape(); drawTrade(); balances(); requote(); });
$('#c-links').addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Address copied'), () => toast('Copy failed', { kind: 'error' })); });
$('#back').addEventListener('click', () => { history.pushState(null, '', `/terminal${keep().replace('&', '?')}`); swapView(() => { $('.tm').dataset.view = 'list'; }); });
addEventListener('popstate', route);
function route() { const c = new URLSearchParams(location.search).get('c'); if (c && /^0x[0-9a-fA-F]{40}$/.test(c)) open(c, false); else $('.tm').dataset.view = 'list'; }

// ---- chart and trades
const usdPer = () => (st.pool && st.pool.price && st.pool.native ? st.pool.price / st.pool.native : st.pool?.symbol === 'USDG' ? 1 : st.pool?.symbol === 'ETH' ? st.eth : null);
let tapeSeq = 0;
async function loadTape() {
  if (!st.pool) return;
  const seq = ++tapeSeq, pool = st.pool.id, w = st.w;
  if (!st.tape) $('#chart-note').textContent = 'Reading swaps from the chain.';
  try {
    const j = await api({ r: 'tape', id: pool, t: st.addr, w });
    if (seq !== tapeSeq || pool !== st.pool?.id) return;
    const seen = st.tape?.id === j.id && st.tape.trades[0]?.[5];
    st.tape = j;
    $('#chart-note').textContent = j.candles.length ? '' : `No trades in this pool in the last ${{ '1h': 'hour', '6h': '6 hours', '1d': 'day', '7d': '7 days' }[w]}.`;
    draw();
    const k = usdPer();
    $('#trades').innerHTML = j.trades.map(([at, buy, coins, q, p, tx], i) => `<tr class="${seen && i < j.trades.findIndex((x) => x[5] === seen) ? 'new' : ''}"><td>${esc(age(at))}</td><td class="${buy ? 'up">Buy' : 'down">Sell'}</td><td>${k ? F.usd(q * k) : `${count(q)} ${esc(st.pool.symbol)}`}</td><td>${count(coins)}</td><td>${k ? price(p * k) : F.EMPTY}</td><td>${link(`${CHAIN.explorer}/tx/${tx}`, 'View')}</td></tr>`).join('') || '<tr><td colspan="6">Nothing in this window.</td></tr>';
  } catch (e) { if (seq === tapeSeq && !st.tape) $('#chart-note').textContent = e.message; }
}
for (const b of $$('[data-w]')) b.addEventListener('click', () => { st.w = b.dataset.w; $$('[data-w]').forEach((x) => x.setAttribute('aria-pressed', x === b)); st.tape = null; draw(); loadTape(); });

const cv = $('#chart'), cx = cv.getContext('2d');
let hover = null;
function draw() {
  const { width: w, height: h } = cv.getBoundingClientRect();
  if (!w) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  cv.width = w * d; cv.height = h * d; cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h);
  $('#chart-tip').hidden = true;
  const t = st.tape;
  if (!t || !t.candles.length) return;
  const k = usdPer() || 1, right = 78, bottom = 24, volH = 46;
  let lo = Infinity, hi = 0, vm = 0;
  for (const c of t.candles) { lo = Math.min(lo, c[3]); hi = Math.max(hi, c[2]); vm = Math.max(vm, c[5]); }
  const pad = (hi - lo) * 0.08 || hi * 0.02; lo = Math.max(0, lo - pad); hi += pad;
  const n = Math.round((t.now - t.from) / t.step) + 1, first = t.from - (t.from % t.step);
  const cw = (w - right) / n, x = (at) => ((at - first) / t.step + 0.5) * cw, y = (p) => 14 + (1 - (p - lo) / (hi - lo)) * (h - bottom - volH - 22);
  cx.font = "11px 'DejaVu Mono', monospace"; cx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const p = lo + ((hi - lo) * i) / 4;
    cx.strokeStyle = 'rgba(204,255,0,.1)'; cx.beginPath(); cx.moveTo(0, y(p)); cx.lineTo(w - right, y(p)); cx.stroke();
    cx.fillStyle = 'rgba(241,255,214,.75)'; cx.fillText(price(p * k), w - right + 8, y(p));
  }
  const ticks = w > 520 ? 5 : 3;
  for (let i = 0; i < ticks; i++) {
    const at = new Date((t.from + ((t.now - t.from) * (i + 0.5)) / ticks) * 1000);
    cx.textAlign = 'center'; cx.fillText(st.w === '7d' ? at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), ((w - right) * (i + 0.5)) / ticks, h - 11);
  }
  cx.textAlign = 'left';
  const body = Math.max(1.5, Math.min(cw * 0.7, 14));
  t.candles.forEach((c, i) => {
    const up = c[4] >= c[1], X = x(c[0]);
    if (i) { cx.strokeStyle = 'rgba(204,255,0,.28)'; cx.setLineDash([2, 3]); cx.beginPath(); cx.moveTo(x(t.candles[i - 1][0]), y(c[1])); cx.lineTo(X, y(c[1])); cx.stroke(); cx.setLineDash([]); }
    cx.strokeStyle = cx.fillStyle = up ? '#5dff8f' : '#ff8a70';
    cx.beginPath(); cx.moveTo(X, y(c[2])); cx.lineTo(X, y(c[3])); cx.stroke();
    cx.fillRect(X - body / 2, Math.min(y(c[1]), y(c[4])), body, Math.max(1.5, Math.abs(y(c[1]) - y(c[4]))));
    cx.globalAlpha = 0.45; const v = (c[5] / (vm || 1)) * volH; cx.fillRect(X - body / 2, h - bottom - v, body, v); cx.globalAlpha = 1;
  });
  const last = t.candles.at(-1);
  cx.fillStyle = '#ccff00'; cx.fillRect(w - right + 2, y(last[4]) - 9, right - 2, 18); cx.fillStyle = '#000'; cx.fillText(price(last[4] * k), w - right + 8, y(last[4]));
  if (hover !== null) {
    const c = t.candles.reduce((a, b) => (Math.abs(x(b[0]) - hover) < Math.abs(x(a[0]) - hover) ? b : a));
    cx.strokeStyle = 'rgba(241,255,214,.5)'; cx.beginPath(); cx.moveTo(x(c[0]), 0); cx.lineTo(x(c[0]), h - bottom); cx.stroke();
    $('#chart-tip').hidden = false;
    $('#chart-tip').textContent = `${new Date(c[0] * 1000).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}  open ${price(c[1] * k)}  high ${price(c[2] * k)}  low ${price(c[3] * k)}  close ${price(c[4] * k)}`;
  }
}
cv.addEventListener('pointermove', (e) => { hover = e.offsetX; draw(); });
cv.addEventListener('pointerleave', () => { hover = null; draw(); });
new ResizeObserver(draw).observe(cv);

// ---- buy and sell
const unitIn = () => (st.buy ? st.pool?.symbol : st.coin?.s) || '';
const dec = new Map([[S.ETH, 18], [USDG.address.toLowerCase(), 6]]);
const decOf = (t) => dec.get(t.toLowerCase()) ?? 18; // Pons coins and approved assets use 18
function parse(text, d) {
  const m = String(text).trim().replace(',', '.').match(/^(\d*)(?:\.(\d*))?$/);
  if (!m || !(m[1] || m[2])) return null;
  const v = BigInt(m[1] || 0) * 10n ** BigInt(d) + BigInt((m[2] || '').slice(0, d).padEnd(d, '0') || 0);
  return v > 0n ? v : null;
}
const inDec = () => (st.buy && st.pool ? decOf(st.pool.quote) : 18), outDec = () => (st.buy || !st.pool ? 18 : decOf(st.pool.quote));
function drawTrade() {
  $$('[data-side]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.side === 'buy') === st.buy));
  $('#unit').textContent = unitIn();
  const quick = !st.pool ? [] : st.buy ? ({ ETH: ['0.001', '0.005', '0.01', '0.05'], USDG: ['5', '10', '25', '100'] }[st.pool.symbol] || []) : ['10%', '25%', '50%', '100%'];
  $('#quick').innerHTML = quick.map((q) => `<button type="button" data-q="${q}">${q}</button>`).join('');
  $('#have').textContent = st.bal ? `You have ${F.units(st.buy ? st.bal.quote : st.bal.coin, inDec(), 4)}` : '';
  button();
}
function button() {
  const b = $('#go'), v3 = st.pool && st.pool.kind !== 'v4';
  if (st.busy) return;
  const amount = parse($('#amount').value, inDec());
  const text = !st.pool ? 'Loading' : v3 ? 'Pick a v4 pool to trade here' : !W.account() ? 'Connect a wallet' : !amount ? 'Enter an amount' : !st.quote ? 'Getting a price' : `${st.buy ? 'Buy' : 'Sell'} ${st.coin.s}`;
  b.textContent = text;
  b.disabled = !st.pool || v3 || (!!W.account() && (!amount || !st.quote));
}
let qSeq = 0, qTimer = 0;
function requote(wait = 0) {
  clearTimeout(qTimer);
  const seq = ++qSeq;
  st.quote = null;
  const amount = st.pool ? parse($('#amount').value, inDec()) : null;
  if (!amount || st.pool.kind !== 'v4') { $('#out').textContent = $('#amount').value && !amount ? 'Enter a number above zero.' : ''; button(); return; }
  button();
  qTimer = setTimeout(async () => {
    try {
      const out = await S.quote({ pool: st.pool, coin: st.coin.t, buy: st.buy, amount });
      if (seq !== qSeq) return;
      st.quote = { amount, out };
      const minOut = (out * BigInt(100 - Number($('#slip').value))) / 100n, unit = st.buy ? st.coin.s : st.pool.symbol;
      $('#out').textContent = `You get about ${F.units(out, outDec(), 4)} ${unit}, all pool fees included. Under ${F.units(minOut, outDec(), 4)} it reverts.`;
    } catch (e) { if (seq !== qSeq) return; $('#out').textContent = e.message; }
    button();
  }, wait);
}
async function balances() {
  const a = W.account(), p = st.pool, c = st.coin;
  if (!a || !p || !c) { st.bal = null; drawTrade(); return; }
  try {
    const [quote, coin] = await Promise.all([S.balance(p.quote, a), S.balance(c.t, a)]);
    if (p === st.pool) { st.bal = { quote, coin }; drawTrade(); }
  } catch { /* the next refresh asks again */ }
}
$('#amount').addEventListener('input', () => requote(250));
$('#slip').addEventListener('change', () => requote());
for (const b of $$('[data-side]')) b.addEventListener('click', () => { st.buy = b.dataset.side === 'buy'; $('#amount').value = ''; drawTrade(); requote(); });
$('#quick').addEventListener('click', (e) => {
  const b = e.target.closest('[data-q]');
  if (!b) return;
  if (st.buy) $('#amount').value = b.dataset.q;
  else {
    if (!st.bal) { toast('Connect a wallet to sell a share of what you hold.'); return; }
    const v = (st.bal.coin * BigInt(parseInt(b.dataset.q, 10))) / 100n;
    $('#amount').value = `${v / 10n ** 18n}.${String(v % 10n ** 18n).padStart(18, '0')}`.replace(/\.?0+$/, '');
  }
  requote();
});
$('#trade').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!W.account()) { connect(); return; }
  if (st.busy || !st.quote) return;
  st.busy = true;
  const { pool, coin, buy } = st, b = $('#go'), note = $('#trade-note');
  b.disabled = true; b.textContent = 'Working';
  try {
    const { amount } = st.quote;
    const out = await S.quote({ pool, coin: coin.t, buy, amount });
    const minOut = (out * BigInt(100 - Number($('#slip').value))) / 100n;
    const r = await S.swap({ pool, coin: coin.t, buy, amount, minOut, account: W.account(), say: (t) => { note.textContent = t; } });
    note.innerHTML = `${buy ? 'Bought' : 'Sold'}. ${link(`${CHAIN.explorer}/tx/${r.hash}`, 'See the transaction')}`;
    toast(buy ? `Bought ${coin.s}` : `Sold ${coin.s}`);
    $('#amount').value = '';
    loadTape();
  } catch (err) { note.textContent = err.message; toast(err.message, { kind: 'error', ms: 5000 }); }
  st.busy = false;
  requote(); balances();
});

// ---- flash loops
async function ethPrice() {
  const raw = await ethCall({ to: UNI.wethUsdgPool, data: '0x3850c7bd' });
  const r = (Number(BigInt(raw.slice(0, 66))) / 2 ** 96) ** 2;
  st.eth = (UNI.weth.toLowerCase() < USDG.address.toLowerCase() ? r : 1 / r) * 1e12;
}
async function loops() {
  const c = st.coin;
  if (!c || st.flashing) return;
  if (!loopsFor(c, st.eth || 1).length) { st.loops = null; $('#loops').innerHTML = ''; $('#loop-note').textContent = 'This coin trades in one ETH or USDG pool, so there is no second price to trade against yet.'; return; }
  try {
    if (!st.eth) await ethPrice();
    const rows = await quoteLoops(c, st.eth);
    if (c.t !== st.coin?.t) return;
    st.loops = rows.slice(0, 5);
    const pays = rows.filter((r) => r.profit > 0n).length;
    $('#loop-note').textContent = rows.length ? `${pays ? `${pays} of ${rows.length} routes pay` : 'No route pays'} at the latest block. Each result is the full cycle, before gas.` : 'No route can be filled right now.';
    $('#loops').innerHTML = st.loops.map((r, i) => `<li><div class="top"><span class="${r.profit > 0n ? 'up' : 'down'}">${esc(F.usd(r.profitUsd, { sign: true }))}</span><span>on $${r.sizeUsd}</span></div><p class="hint">${esc(r.route.label)}</p>${r.profit > 0n ? `<button type="button" class="btn" data-flash="${i}">Flash it</button>` : ''}</li>`).join('');
  } catch (e) { if (!st.loops) $('#loop-note').textContent = e.message; }
}
$('#loops').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-flash]');
  if (!b) return;
  if (!W.account()) { connect(); return; }
  const r = st.loops[Number(b.dataset.flash)];
  st.flashing = true; b.disabled = true; b.textContent = 'Confirm in your wallet';
  try {
    const t = await W.sendFlash({ route: r.route, amountIn: r.amountIn, minProfit: E.minProfitFor(r.profit) });
    b.textContent = 'Landing';
    const done = await t.wait();
    if (done.status !== 'success') throw new Error(done.error);
    $('#loop-note').innerHTML = `Landed. You received ${esc(F.units(done.flash.toYou, r.route.startDecimals, 6))} ${esc(r.route.start)}. ${link(`${CHAIN.explorer}/tx/${t.hash}`, 'See the transaction')}`;
    toast('The loop landed');
    st.flashing = false; setTimeout(loops, 8000); $('#loops').innerHTML = '';
  } catch (err) { st.flashing = false; toast(err.message, { kind: 'error', ms: 5000 }); $('#loop-note').textContent = err.message; b.disabled = false; b.textContent = 'Flash it'; }
});

// ---- wallet
const btn = $('[data-shell="wallet"]'), dlg = $('#wallets');
function paint() { const a = W.account(); btn.textContent = a ? F.shortAddr(a) : 'Connect'; btn.setAttribute('aria-label', a ? 'Disconnect wallet' : 'Connect a wallet'); button(); }
function options() {
  const list = W.listWallets();
  $('#w-list').innerHTML = list.map((w) => `<button type="button" data-wallet="${esc(w.id)}">${w.icon ? `<img src="${esc(w.icon)}" alt="">` : ''}${esc(w.name)}</button>`).join('');
  $('#w-msg').textContent = list.length ? '' : 'No wallet found in this browser. Install one that can add Robinhood Chain, then reload.';
}
function connect() { options(); if (!dlg.open) dlg.showModal(); }
btn.addEventListener('click', () => { if (W.account()) { W.disconnect(); toast('Wallet disconnected'); } else connect(); });
W.onWallets(() => { if (dlg.open) options(); });
W.onChange(() => { paint(); balances(); });
$('#w-close').addEventListener('click', () => dlg.close());
$('#w-list').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-wallet]');
  if (!b) return;
  $('#w-msg').textContent = 'Waiting for your wallet.';
  try { await W.connect(b.dataset.wallet); dlg.close(); toast('Wallet connected'); } catch (err) { $('#w-msg').textContent = err.message; }
});

// ---- run
const every = (ms, fn) => setInterval(() => { if (!document.hidden) fn(); }, ms);
$$('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.tab === TAB));
ethPrice().catch(() => {});
loadList().then(() => {
  const c = new URLSearchParams(location.search).get('c');
  // wide screens open on a coin; phones start on the list
  if (!c && innerWidth > 860 && !st.addr) { const b = (st.lists[st.tab] || [])[0]; if (b) open(b.t, false).then(() => {}); }
});
route();
paint();
W.reconnect().catch(() => {});
every(12000, loadList);
every(12000, () => { if (st.addr) loadCoin(); });
every(5000, () => { if (st.pool) loadTape(); });
every(15000, () => { if (st.coin) loops(); });
every(30000, () => { ethPrice().catch(() => {}); if (st.quote && !st.busy) requote(); });
