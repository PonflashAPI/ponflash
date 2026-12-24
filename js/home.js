import './shell.js';
import { readUniverse } from './chain.js';
import { gate, assets, status } from './pons.js';
import { bestSmalls } from './verify.js';
import { pic } from './pic.js';
import * as F from './format.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---- hero: scroll drives the sprint
const runway = $('.runway'), hero = $('.hero');
const clamp = (v) => Math.min(1, Math.max(0, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const progress = () => { const len = runway.offsetHeight - innerHeight; return len > 40 ? clamp((scrollY - runway.offsetTop) / len) : 0; };
const rise = () => { const p = clamp((progress() - 0.45) / 0.4); hero.style.setProperty('--rise', (p * p * (3 - 2 * p)).toFixed(4)); };
if (!still) { addEventListener('scroll', rise, { passive: true }); addEventListener('resize', rise); rise(); }
// the 3D hero is the heaviest file here: it starts once the board is on screen, or after a second
const hero3d = () => import('./hero3d.js').then(({ mountMascot }) => {
  const m = mountMascot($('#mascot'), { spot: $('.hero__spot'), progress });
  if (!m) throw new Error('no webgl');
  $('.hero__poke').addEventListener('click', () => m.dash());
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__mascot = m;
}).catch(() => { document.documentElement.classList.add('no-gl'); $('#mascot').hidden = true; $('.hero__poke').hidden = true; });

// ---- live numbers
const set = (k, v) => { const el = $(`[data-n="${k}"]`); if (el) el.textContent = v; };
async function board() {
  if (document.hidden) return;
  const u = await gate(await readUniverse({ maxAgeMs: 4000 }));
  set('markets', u.stocks.length);
  set('pools', u.livePoolCount);
  if (u.block) set('block', Number(u.block).toLocaleString('en-US'));
  const paid = (n) => (n > 0 ? '+$' : '-$') + Math.abs(n).toFixed(Math.abs(n) >= 1 ? 2 : 4);
  const cand = u.stocks.filter((s) => s.best).sort((a, b) => b.best.midEdgeBps - a.best.midEdgeBps).slice(0, 12);
  const got = await bestSmalls(cand.map((s) => s.best), u.ethUsd);
  const quoted = cand.map((s) => ({ s, q: got.get(s.best.id) }));
  const rows = quoted.filter((r) => r.q).sort((a, b) => b.q.profitUsd - a.q.profitUsd);
  const pays = rows.filter((r) => r.q.profitUsd > 0).length;
  set('when', u.source === 'live' ? (pays ? pays + ' paying' : 'None paying') + ' at block ' + F.block(u.block) : 'Chain not answering. Prices from ' + F.date(u.snapshotDate));
  $('.board__rows').innerHTML = rows.slice(0, 7).map(({ s, q }) => `<a class="gap" href="/app?stock=${encodeURIComponent(s.symbol)}">
    ${s.logo ? `<img src="${esc(s.logo)}" alt="" width="40" height="40">` : `<i aria-hidden="true">${esc(s.symbol[0])}</i>`}
    <b>${esc(s.symbol)}</b><span class="route">${esc(s.best.label)}</span><span class="r spread">on $${esc(q.sizeUsd)}</span>
    <span class="r edge${q.profitUsd > 0 ? ' up' : ''}">${esc(paid(q.profitUsd))}</span></a>`).join('') || '<p class="board__note">The engine did not return a quote. Trying again shortly.</p>';
}
Promise.race([board().catch(() => {}), new Promise((r) => setTimeout(r, 1000))]).then(hero3d);
addEventListener('board-old', () => board().catch(() => {}));
setInterval(() => board().catch(() => {}), 12000);

const cap = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${Math.round(n)}`);
async function fresh() {
  if (document.hidden) return;
  const j = await (await fetch('/api/market?r=coins')).json();
  if (!j.fresh) return;
  $('#fresh').innerHTML = j.fresh.slice(0, 12).map((c) => `<a href="/terminal?c=${esc(c.t)}">${pic(c, 48)}<span><b>${esc(c.s)}</b><small>${esc(F.ago(new Date(c.born * 1000)))}</small></span><span class="r"><b>${c.mcap ? cap(c.mcap) : 'New'}</b><small>${c.mcap ? 'market cap' : 'no price yet'}</small></span></a>`).join('');
  // the ribbon under the phone hero: filled once, so it never jumps mid-scroll
  const rib = $('#ribbon');
  if (!rib.childElementCount) {
    const items = [...j.fresh.slice(0, 6), ...j.hot.slice(0, 8)].map((c) => `<a href="/terminal?c=${esc(c.t)}">${pic(c, 28)}<b>${esc(c.s)}</b><span>${c.mcap ? cap(c.mcap) : 'New'}</span></a>`).join('');
    rib.innerHTML = `<div>${items}</div><div aria-hidden="true" inert>${items}</div>`;
  }
}
fresh().catch(() => { $('#fresh').textContent = 'The coin list is not answering right now.'; });
setInterval(() => fresh().catch(() => {}), 15000);

assets().then((a) => {
  set('assets', a.count);
  const pick = a.quote_assets.find((x) => x.symbol === 'NVDA') || a.quote_assets[1];
  $('#term-assets').innerHTML = `{\n  "count": <span class="v">${a.count}</span>,\n  "quote_assets": [\n    { "symbol": <span class="v">"${esc(pick.symbol)}"</span>,\n      "pair_token": <span class="v">"${esc(pick.pair_token.slice(0, 10))}…"</span> },\n    … ${a.count - 1} more\n  ]\n}`;
}).catch(() => { $('#term-assets').textContent = 'The Pons API is not answering right now.'; });
status().then((s) => {
  $('#term-status').innerHTML = `{\n  "accepting_launches": <span class="v">${esc(s.accepting_launches)}</span>,\n  "gas_price_gwei": <span class="v">"${esc(s.gas_price_gwei)}"</span>,\n  "queue_length": <span class="v">${esc(s.queue_length)}</span>\n}`;
}).catch(() => { $('#term-status').textContent = 'The Pons API is not answering right now.'; });
