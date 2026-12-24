// The agent's page: it runs rounds while the tab is open, writes down what it decided and why, and brings one
// transaction to the wallet when every rule holds. It cannot sign: that is always the wallet's own window.
import { toast } from './shell.js';
import { CHAIN } from './config.js';
import * as W from './wallet.js';
import * as F from './format.js';
import { split } from './engine.js';
import * as A from './agent-brain.js';

const $ = (s) => document.querySelector(s), KEY = 'ponflash.agent';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const ROUND = 9000, HOLD = 3500, TITLE = document.title;
let rules = A.clean(load());
// phase: off | watch | ready | sign | wait
const st = { phase: 'off', run: 0, turn: 0, ethUsd: 0, find: null, asked: 0, skip: new Map(), ctrl: null, rounds: 0, routes: 0, landed: 0, made: 0, fails: 0 };

// ---- rules
const form = $('#rules');
function paintRules() {
  for (const k of ['minNet', 'maxSize', 'guard', 'limit']) form.elements[k].value = rules[k];
  form.elements.watch.value = rules.watch; form.elements.ask.checked = rules.ask; $('#guard-out').textContent = `${rules.guard}%`;
}
form.addEventListener('input', () => { $('#guard-out').textContent = `${form.elements.guard.value}%`; });
form.addEventListener('change', () => {
  const e = form.elements;
  rules = A.clean({ minNet: e.minNet.value, maxSize: e.maxSize.value, guard: e.guard.value, limit: e.limit.value, watch: e.watch.value, ask: e.ask.checked });
  try { localStorage.setItem(KEY, JSON.stringify(rules)); } catch { /* private window */ }
  paintRules();
  // a find was judged by the old rules: look again
  if (st.phase === 'ready') { st.find = null; say('note', 'Rules changed. Looking again with the new ones.'); start(true); }
});
form.addEventListener('submit', (e) => e.preventDefault());

// ---- log
const time = () => new Date().toLocaleTimeString('en-GB');
function say(kind, text, html = '') {
  const li = document.createElement('li'); li.dataset.kind = kind;
  li.innerHTML = `<time>${time()}</time><p>${esc(text)}${html}</p>`;
  const log = $('#log'); log.querySelector('.empty')?.remove(); log.prepend(li);
  while (log.children.length > 60) log.lastChild.remove();
}
const link = (hash) => ` <a href="${CHAIN.explorer}/tx/${esc(hash)}" target="_blank" rel="noopener noreferrer">${esc(F.shortHash(hash))}</a>`;

// ---- picture of the state
const HEAD = { off: 'Off duty', watch: 'Watching', ready: 'Found one', sign: 'Over to your wallet', wait: 'Waiting for the block' };
function paint(note) {
  const p = st.phase, f = st.find;
  document.body.dataset.agent = p;
  $('#state').textContent = HEAD[p]; if (note !== undefined) $('#why').textContent = note;
  const b = $('#power'); b.textContent = p === 'off' ? 'Start watching' : 'Stop'; b.classList.toggle('pill--line', p !== 'off'); b.disabled = p === 'sign' || p === 'wait';
  $('#t-rounds').textContent = F.num(st.rounds); $('#t-routes').textContent = F.num(st.routes); $('#t-landed').textContent = F.num(st.landed);
  $('#t-made').textContent = F.usd(st.made, { sign: st.made !== 0 }); $('#t-asked').textContent = `${st.asked} of ${rules.limit}`;
  const s = $('#sign'), live = p === 'ready' || p === 'sign' || p === 'wait'; $('#find').hidden = !f;
  s.hidden = !live; s.disabled = p !== 'ready'; s.textContent = p === 'sign' ? 'Confirm in your wallet' : p === 'wait' ? 'Waiting for the block' : W.account() ? 'Sign it' : 'Connect a wallet to sign';
  document.title = p === 'ready' ? `Found one: ${f.name} · Ponflash` : TITLE;
  if (!f) return;
  const net = A.netOf(f), row = (k, v, cls = '') => `<div><dt>${k}</dt><dd class="${cls}">${esc(v)}</dd></div>`;
  $('#find-name').innerHTML = `<a href="${esc(f.href)}">${esc(f.name)}</a> <small>${esc(f.label)}</small>`;
  $('#find-kind').textContent = live ? 'Meets your rules' : 'Closest this round';
  $('#find-rows').innerHTML = row('Borrowed', F.usd(f.sizeUsd)) + row('Cycle result', F.usd(f.profitUsd, { sign: true }), f.profitUsd > 0 ? 'up' : 'down') + row('Our fee, 10% of profit', F.usd(f.profitUsd > 0 ? f.profitUsd - f.toYouUsd : 0)) + row('Gas, estimated', Number.isFinite(f.gasUsd) ? F.usd(f.gasUsd) : 'unknown') + row('Left for you', net === null ? 'unknown' : F.usd(net, { sign: true }), net > 0 ? 'up' : 'down');
}

// ---- the watch
const nap = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); signal.addEventListener('abort', () => { clearTimeout(t); no(new DOMException('stopped', 'AbortError')); }, { once: true }); });
const mute = (f, ms) => st.skip.set(f.id, Date.now() + ms);
function stop(why) { st.run++; st.ctrl?.abort(); st.phase = 'off'; st.find = null; say('note', why); paint(why); }
async function start(quiet = false) {
  const run = ++st.run; st.ctrl?.abort(); const { signal } = (st.ctrl = new AbortController());
  if (!quiet) { st.asked = 0; st.fails = 0; st.skip.clear(); say('note', `On watch. I speak up when ${F.usd(rules.minNet)} or more is left for you after the fee and gas.`); }
  st.phase = 'watch'; paint(quiet ? undefined : 'Reading the board.');
  while (run === st.run) {
    try {
      for (const [id, until] of st.skip) if (until < Date.now()) st.skip.delete(id);
      const r = await A.look(rules, { turn: st.turn++, account: W.account(), skip: new Set(st.skip.keys()), signal });
      if (run !== st.run) return;
      st.fails = 0; st.rounds++; st.routes += r.routes; st.ethUsd = r.ethUsd; st.find = r.best;
      const at = r.block ? `Block ${F.block(r.block)}. ` : '';
      if (r.verdict.go) { say('yes', `${r.best.name}: ${r.verdict.why}`); if (await hold(run, signal)) return; continue; }
      say('no', `${r.routes} ${r.routes === 1 ? 'loop' : 'loops'} quoted. ${r.best ? `Closest is ${r.best.name}. ` : ''}${r.verdict.why}`);
      paint(`${at}${r.verdict.why} Passing.`);
    } catch (e) {
      if (run !== st.run || e?.name === 'AbortError') return;
      st.fails++;
      if (st.fails === 1) say('note', 'The network did not answer. Nothing is decided on old numbers, so I am trying again.');
      paint('The network is not answering. Trying again.');
    }
    try { await nap(Math.min(60000, ROUND * 2 ** Math.min(3, st.fails)), signal); } catch { return; }
  }
}
// keeps a find fresh until it is signed or gone; true when the watch should end here
async function hold(run, signal) {
  st.phase = 'ready'; paint('Every rule holds. I quote it again every few seconds until you sign.');
  if (rules.ask && W.account() && st.asked < rules.limit) { await sign(); return true; }
  while (run === st.run) {
    try { await nap(HOLD, signal); } catch { return true; }
    if (run !== st.run || st.phase !== 'ready') return true;
    let f;
    try { f = await A.again(st.find, rules, st.ethUsd, { account: W.account(), signal }); } catch { if (run !== st.run) return true; continue; }
    if (run !== st.run || st.phase !== 'ready') return true;
    const v = A.judge(f, rules);
    if (!v.go) { say('no', `${st.find.name} moved before you signed. ${f ? v.why : 'It no longer completes.'}`); st.find = f; st.phase = 'watch'; paint('That one is gone. Back to watching.'); return false; }
    st.find = f; paint();
  }
  return true;
}

async function sign() {
  if (st.phase !== 'ready') return;
  if (!W.account()) { connect(); return; }
  if (st.asked >= rules.limit) { stop(`That was ${rules.limit} signature ${rules.limit === 1 ? 'request' : 'requests'}, your limit for one watch. Start again when you want more.`); return; }
  const f = st.find; st.run++; st.ctrl?.abort(); st.asked++; st.phase = 'sign'; paint('Checking the quote once more, then your wallet opens.');
  let sent;
  try {
    const now = await A.again(f, rules, st.ethUsd, { account: W.account() }), v = A.judge(now, rules);
    if (!v.go) { st.asked--; say('no', `${f.name} moved before your wallet opened. Nothing was sent.`); return start(true); }
    st.find = now;
    const floor = A.floorFor(now, rules, st.ethUsd); paint('Your wallet has the transaction. It reverts if you would get less than the floor.');
    sent = await W.sendFlash({ route: now.route, amountIn: now.amountIn, minProfit: floor });
  } catch (e) {
    mute(f, 120000); const no = e?.code === 'rejected';
    say('note', no ? `You declined ${f.name}. I leave it alone for two minutes.` : `${f.name} was not sent. ${e?.message || 'The request failed.'}`);
    return start(true);
  }
  say('note', `${f.name} sent.`, link(sent.hash)); st.phase = 'wait'; paint('Sent. Reading the result from the chain.');
  try {
    const r = await sent.wait({ timeoutMs: 180000, pollMs: 700 });
    if (r.status === 'success') {
      st.landed++; const a = r.flash;
      if (a) { const got = Number(split(a.profit).toYou) / 10 ** a.startDecimals * (a.start === 'USDG' ? 1 : st.ethUsd); st.made += got; say('yes', `${f.name} landed: ${F.units(a.toYou, a.startDecimals, 6)} ${a.start} to you, ${F.usd(got)} before gas.`, link(r.hash)); toast('Cycle landed'); } else say('yes', `${f.name} landed. The transaction shows the profit.`, link(r.hash));
    } else say('note', `${f.name} reverted. ${r.error || ''} Nothing moved; it cost only gas.`, link(r.hash));
  } catch (e) { say('note', e?.message || 'No receipt yet. Check it on the explorer.', link(sent.hash)); }
  mute(f, 15000); start(true);
}

// ---- wallet
const btn = $('[data-shell="wallet"]'), dlg = $('#wallets');
function options() {
  const list = W.listWallets();
  $('#w-list').innerHTML = list.map((w) => `<button type="button" data-wallet="${esc(w.id)}">${w.icon ? `<img src="${esc(w.icon)}" alt="">` : ''}${esc(w.name)}</button>`).join('');
  $('#w-msg').textContent = list.length ? '' : 'No wallet found in this browser. Install one that can add Robinhood Chain, then reload.';
}
function connect() { options(); if (!dlg.open) dlg.showModal(); }
const face = () => { const a = W.account(); btn.textContent = a ? F.shortAddr(a) : 'Connect'; btn.setAttribute('aria-label', a ? 'Disconnect wallet' : 'Connect a wallet'); paint(); };
btn.addEventListener('click', () => { if (W.account()) { W.disconnect(); toast('Wallet disconnected'); } else connect(); });
W.onWallets(() => { if (dlg.open) options(); });
W.onChange(face);
$('#w-close').addEventListener('click', () => dlg.close());
$('#w-list').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-wallet]'); if (!b) return;
  $('#w-msg').textContent = 'Waiting for your wallet.';
  try { await W.connect(b.dataset.wallet); dlg.close(); toast('Wallet connected'); } catch (err) { $('#w-msg').textContent = err.message; }
});

$('#power').addEventListener('click', () => { if (st.phase === 'off') start(); else stop('Off duty. Nothing is watched until you start me again.'); });
$('#sign').addEventListener('click', sign);
addEventListener('beforeunload', (e) => { if (st.phase === 'sign' || st.phase === 'wait') e.preventDefault(); });
paintRules(); face(); W.reconnect().catch(() => {});
import('./hero3d.js').then(({ mountMascot }) => { if (!mountMascot($('#mascot'), { spot: $('#pal-spot') })) $('.dash__pal').hidden = true; }).catch(() => { $('.dash__pal').hidden = true; });
