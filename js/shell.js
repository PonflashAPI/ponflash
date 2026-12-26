// Shared chrome: backdrop, menus, footer, toast. Pages import { toast }.
import { TOKEN, SOCIAL, PONS, ENGINE, CHAIN } from './config.js';
import { mountBackdrop } from './backdrop.js';

const page = document.body.dataset.page;
const MARK = '<img src="/brand/logo.png" alt="" width="40" height="40">';
const X = (cls) => `<a class="${cls}" href="${SOCIAL.x}" target="_blank" rel="noopener noreferrer" aria-label="Ponflash on X"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.2 2.5h3.3l-7.2 8.2 8.5 11.3h-6.7l-5.2-6.8-6 6.8H1.6l7.7-8.8L1.2 2.5H8l4.7 6.3Zm-1.2 17.5h1.8L7 4.3H5.1Z"/></svg></a>`;
const GH = `<a class="nav__x nav__gh" href="${SOCIAL.github}" target="_blank" rel="noopener noreferrer" aria-label="Ponflash on GitHub"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .2a8 8 0 0 0-2.5 15.6c.4.1.5-.2.5-.4v-1.5c-2.2.5-2.7-.9-2.7-.9-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.2 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.6 7.6 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.8-3.7 4 .3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 .2Z"/></svg></a>`;
// The ticker on a silver plate. It is the buy link when config.js has the coin's address.
const PLATE = TOKEN.ca && TOKEN.buyUrl
  ? `<a class="plate" href="${TOKEN.buyUrl}" target="_blank" rel="noopener noreferrer" aria-label="Buy $${TOKEN.symbol}"><b>$${TOKEN.symbol}</b></a>`
  : `<span class="plate"><b>$${TOKEN.symbol}</b></span>`;
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  home: icon('M4 11 12 4l8 7v9h-5v-6H9v6H4Z'), dash: icon('M4 13h6V4H4Zm10 7h6V4h-6ZM4 20h6v-4H4Z'), coin: icon('M4 18l5-6 4 3 7-9M15 6h5v5'),
  bot: icon('M5 8h14v11H5ZM12 8V4M9 12v2M15 12v2M2 12v3M22 12v3'), bolt: icon('M13 3 5 14h6l-1 7 8-11h-6Z'), loop: icon('M4 9h13l-3-3M20 15H7l3 3'), hot: icon('M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 2-10Z'),
  doc: icon('M6 3h9l4 4v14H6ZM9 11h7M9 15h7'), code: icon('m8 7-5 5 5 5M16 7l5 5-5 5'), fee: icon('M5 19 19 5M7 7h.01M17 17h.01'), link: icon('M9 5H5v14h14v-4M13 4h7v7M20 4l-9 9'),
};
const ext = (href, t) => [href, t, null, I.link, true];
const MENU = [
  ['Overview', [['/', 'Home', 'home', I.home], ['/dashboard', 'Dashboard', 'dashboard', I.dash]]],
  ['Arbitrage', [['/agent', 'Agent', 'agent', I.bot], ['/app', 'Flash board', 'app', I.bolt], ['/terminal?tab=loops', 'Coin loops', 'terminal:loops', I.loop]]],
  ['Pons coins', [['/terminal', 'New coins', 'terminal:fresh', I.coin], ['/terminal?tab=hot', 'Busy coins', 'terminal:hot', I.hot]]],
  ['Learn', [['/docs', 'Docs', 'docs', I.doc], ['/docs#contract', 'Contract', null, I.code], ['/docs#fees', 'Fees and risks', null, I.fee]]],
  ['Links', [...(ENGINE.address ? [ext(`${CHAIN.explorer}/address/${ENGINE.address}`, 'View on chain')] : []), ext(PONS.docs, 'Pons API docs'), ext(SOCIAL.github, 'Code on GitHub'), ext(SOCIAL.x, 'Ponflash on X')]],
];
const here = page === 'terminal' ? `terminal:${new URLSearchParams(location.search).get('tab') || 'fresh'}` : page;
const item = ([href, t, id, svg, out]) => `<a href="${href}"${id && id === here ? ' aria-current="page"' : ''}${out ? ' target="_blank" rel="noopener noreferrer"' : ''}>${svg}<span>${t}</span></a>`;

let el = null, timer = 0;
export function toast(message, { kind = 'info', ms = 2600 } = {}) {
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.dataset.kind = kind; el.textContent = message;
  requestAnimationFrame(() => el.classList.add('is-on'));
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('is-on'), ms);
}
/** The coin terminal switches tabs without a page load, so it moves the marker itself. */
export function markMenu(id) { document.querySelectorAll('.side-menu a').forEach((a) => a.removeAttribute('aria-current')); const i = MENU.flatMap((g) => g[1]).findIndex((m) => m[2] === id); if (i >= 0) document.querySelectorAll('.side-menu a')[i].setAttribute('aria-current', 'page'); }

const nav = document.querySelector('[data-shell="nav"]');
const wallet = page === 'app' || page === 'terminal' || page === 'agent';
nav.className = 'nav';
nav.innerHTML = `<a class="nav__brand" href="/" aria-label="Ponflash home">${MARK}<span>ponflash</span></a>${PLATE}
  ${page === 'home' ? `<nav class="nav__links" aria-label="Main"><a href="/dashboard">Dashboard</a><a href="/app">Flash board</a><a href="/agent">Agent</a><a href="/terminal">Terminal</a><a href="/docs">Docs</a></nav><span class="nav__social">${GH}${X('nav__x')}</span><a class="pill pill--sm" href="/app">Open app</a>` : `<div class="nav__right"><span class="chainline" id="chainline">Robinhood Chain</span><span class="nav__social">${GH}${X('nav__x')}</span>${wallet ? '<button class="pill pill--sm" type="button" data-shell="wallet">Connect</button>' : ''}</div>`}`;
if (page !== 'home' && page !== '404') {
  const side = document.createElement('nav');
  side.className = 'side-menu'; side.setAttribute('aria-label', 'Main');
  side.innerHTML = MENU.map(([h, items]) => `<div><p>${h}</p>${items.map(item).join('')}</div>`).join('');
  nav.after(side);
  document.body.classList.add('has-side');
}
const tabs = document.createElement('nav');
tabs.className = 'tabbar'; tabs.setAttribute('aria-label', 'Pages');
tabs.innerHTML = [['/dashboard', 'Dashboard', 'dashboard', I.dash], ['/app', 'Board', 'app', I.bolt], ['/agent', 'Agent', 'agent', I.bot], ['/terminal', 'Terminal', 'terminal', I.coin], ['/docs', 'Docs', 'docs', I.doc]].map(([h, t, id, svg]) => `<a href="${h}"${id === page ? ' aria-current="page"' : ''}>${svg}<span>${t}</span></a>`).join('');
document.body.append(tabs);

const foot = document.querySelector('[data-shell="footer"]');
if (foot) {
  foot.className = 'foot';
  foot.innerHTML = `<div class="foot__in"><b>ponflash</b>
    ${TOKEN.ca && TOKEN.buyUrl ? `<a href="${TOKEN.buyUrl}" target="_blank" rel="noopener noreferrer">Buy $${TOKEN.symbol}</a><button type="button" data-copy-ca>Copy CA</button>` : ''}
    <a href="/dashboard">Dashboard</a><a href="/app">Flash board</a><a href="/agent">Agent</a><a href="/terminal">Terminal</a><a href="/docs">Docs</a>${ENGINE.address ? `<a href="${CHAIN.explorer}/address/${ENGINE.address}" target="_blank" rel="noopener noreferrer">Contract</a>` : ''}
    <a href="${SOCIAL.github}" target="_blank" rel="noopener noreferrer">GitHub</a><a href="${SOCIAL.x}" target="_blank" rel="noopener noreferrer">X</a><a class="foot__pons" href="${PONS.docs}" target="_blank" rel="noopener noreferrer">Powered by Pons API</a></div>`;
  const copy = foot.querySelector('[data-copy-ca]');
  if (copy) copy.addEventListener('click', () => navigator.clipboard.writeText(TOKEN.ca).then(() => toast('CA copied'), () => toast('Copy failed', { kind: 'error' })));
}
addEventListener('scroll', () => nav.classList.toggle('is-stuck', scrollY > 24), { passive: true });

// sections rise into place the first time they come into view
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('will-rise'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-rise]').forEach((x) => { if (x.getBoundingClientRect().top > innerHeight) { x.classList.add('will-rise'); io.observe(x); } });
}
mountBackdrop({ dim: page === 'home' || page === '404' ? 0 : page === 'docs' ? 0.55 : 0.42, fps: page === 'home' ? 30 : 20 });
export const shellReady = Promise.resolve();
