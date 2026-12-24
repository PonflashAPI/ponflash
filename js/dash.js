// The dashboard: contract state and Flash events from the chain, gaps and loops from the engine's own quotes.
import './shell.js';
import { ENGINE, USDG, CHAIN } from './config.js';
import { ENGINE_ABI } from './abi.js';
import { rpc, multicall, fragment } from './rpc.js';
import { readUniverse, flashLogs } from './chain.js';
import { gate, assets, status } from './pons.js';
import { bestSmalls } from './verify.js';
import { quoteLoops } from './loops.js';
import { pic } from './pic.js';
import * as F from './format.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const set = (k, v) => { const el = $(`[data-d="${k}"]`); if (el) el.textContent = v; };
const signed = (n) => `<span class="${n > 0 ? 'up' : 'down'}">${esc(F.usd(n, { sign: true }))}</span>`;
const api = async (q) => { const r = await fetch(`/api/market?${q}`); if (!r.ok) throw new Error('no answer'); return r.json(); };
let eth = null;

async function contract() {
  const a = ENGINE.address;
  const call = (fn, args = []) => ({ target: a, fn: fragment(ENGINE_ABI, fn), args });
  const [rows, gas, block] = await Promise.all([
    multicall([call('cycles'), call('profitOf', ['0x0000000000000000000000000000000000000000']), call('profitOf', [USDG.address]), call('feeBps'), call('paused')]),
    rpc('eth_gasPrice', []), rpc('eth_blockNumber', []),
  ]);
  const v = rows.map((r) => (r.ok ? (Array.isArray(r.value) ? r.value[0] : r.value) : null));
  if (v[0] === null) throw new Error('no contract answer');
  set('cycles', F.num(Number(v[0]))); set('eth', F.units(v[1], 18, 5)); set('usdg', F.units(v[2], 6, 2)); set('fee', `${Number(v[3]) / 100}%`); set('gas', `${+(Number(BigInt(gas)) / 1e9).toFixed(3)} gwei`);
  $('#d-state').textContent = `PonFlash is ${v[4] ? 'paused' : 'live'} on Robinhood Chain. Read at block ${Number(BigInt(block)).toLocaleString('en-US')}.`;
}
async function gaps() {
  const u = await gate(await readUniverse({ maxAgeMs: 4000 }));
  eth = u.ethUsd;
  const cand = u.stocks.filter((s) => s.best).sort((a, b) => b.best.midEdgeBps - a.best.midEdgeBps).slice(0, 10);
  const got = await bestSmalls(cand.map((s) => s.best), u.ethUsd);
  const rows = cand.map((s) => ({ s, q: got.get(s.best.id) })).filter((r) => r.q).sort((a, b) => b.q.profitUsd - a.q.profitUsd);
  const pays = rows.filter((r) => r.q.profitUsd > 0).length;
  $('#n-gaps').textContent = rows.length ? `${pays ? `${pays} paying` : 'None paying'} at the latest block. Exact results, before gas.` : 'The chain did not return a quote. Trying again shortly.';
  $('#gaps').innerHTML = rows.slice(0, 6).map(({ s, q }) => `<a href="/app?stock=${encodeURIComponent(s.symbol)}">${s.logo ? `<img src="${esc(s.logo)}" alt="" width="32" height="32">` : `<i>${esc(s.symbol[0])}</i>`}<b>${esc(s.symbol)}</b><small>${esc(s.best.label)}, $${esc(q.sizeUsd)}</small>${signed(q.profitUsd)}</a>`).join('');
}
async function loops() {
  const { coins } = await api('r=loops');
  while (!eth) await new Promise((r) => setTimeout(r, 300));
  const out = [], queue = coins.slice(0, 12);
  const work = async () => { for (let c = queue.shift(); c; c = queue.shift()) { try { const [best] = await quoteLoops(await api(`r=coin&t=${c.t}`), eth, { routes: 5 }); if (best) out.push({ c, best }); } catch { /* the next round asks again */ } } };
  await Promise.all([work(), work(), work()]);
  out.sort((a, b) => b.best.profitUsd - a.best.profitUsd);
  const pays = out.filter((x) => x.best.profitUsd > 0).length;
  $('#n-loops').textContent = `${coins.length} busy coins trade in two or more pools. ${pays ? `${pays} paying` : 'None paying'} right now, before gas.`;
  $('#loops').innerHTML = out.slice(0, 6).map(({ c, best }) => `<a href="/terminal?c=${esc(c.t)}">${pic(c)}<b>${esc(c.s)}</b><small>${esc(best.route.label)}, $${best.sizeUsd}</small>${signed(best.profitUsd)}</a>`).join('');
}
async function coins() {
  const j = await api('r=coins');
  const top = j.hot.slice(0, 6), max = top[0]?.vol24 || 1;
  $('#busy').innerHTML = top.map((c) => `<a href="/terminal?c=${esc(c.t)}">${pic(c)}<b>${esc(c.s)}</b><meter min="0" max="${max}" value="${c.vol24}" aria-label="Volume"></meter><span>${esc(F.usd(c.vol24, { compact: true }))}</span></a>`).join('');
  $('#new').innerHTML = j.fresh.slice(0, 6).map((c) => `<li><a href="/terminal?c=${esc(c.t)}">${pic(c)}<b>${esc(c.s)}</b><small>${esc(F.ago(new Date(c.born * 1000)))}</small></a></li>`).join('');
}
async function pons() {
  const [s, a] = await Promise.all([status(), assets()]);
  set('open', s.accepting_launches ? 'Yes' : 'No'); set('queue', String(s.queue_length)); set('assets', String(a.count));
}
async function cycles() {
  const list = await flashLogs({ limit: 6 });
  $('#cycles').innerHTML = list.length ? list.map((l) => `<li><a href="${CHAIN.explorer}/tx/${l.hash}" target="_blank" rel="noopener noreferrer"><i aria-hidden="true">+</i><b>${F.units(l.profit, l.startDecimals, 6)} ${l.start}${l.symbol ? ` on ${esc(l.symbol)}` : ''}</b><small>${l.at ? F.ago(l.at) : F.block(l.block)}</small></a></li>`).join('') : '<li class="note">No cycle has landed on this contract so far. The first one shows here with its transaction.</li>';
}
const run = (fn, ms, fail) => { const go = () => { if (!document.hidden) fn().catch(fail || (() => {})); }; go(); setInterval(go, ms); };
// the contract's own numbers go first; the gaps come ready from /api/board, the heavier loops wait
const first = contract().catch(() => { $('#d-state').textContent = 'The chain is not answering right now. Trying again.'; });
setInterval(() => { if (!document.hidden) contract().catch(() => {}); }, 12000);
run(coins, 15000); run(pons, 30000);
run(gaps, 15000, () => { $('#n-gaps').textContent = 'The chain is not answering right now. Trying again.'; });
addEventListener('board-old', () => gaps().catch(() => {}));
first.then(() => {
  run(cycles, 30000);
  run(loops, 60000, () => { $('#n-loops').textContent = 'The coin data is not answering right now. Trying again.'; });
});
import('./hero3d.js').then(({ mountMascot }) => { if (!mountMascot($('#mascot'), { spot: $('#pal-spot') })) $('.dash__pal').hidden = true; }).catch(() => { $('.dash__pal').hidden = true; });
