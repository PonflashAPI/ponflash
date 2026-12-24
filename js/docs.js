import './shell.js';
import { ENGINE, CHAIN, PONS, V4, TOKEN } from './config.js';
const ex = (a) => `<a href="${CHAIN.explorer}/address/${a}" target="_blank" rel="noopener noreferrer">${a}</a>`;
const rows = [
  ['Engine contract', ENGINE.address ? ex(ENGINE.address) : 'Not deployed'],
  ['Engine source', ENGINE.address ? `<a href="https://repo.sourcify.dev/${CHAIN.id}/${ENGINE.address}" target="_blank" rel="noopener noreferrer">Exact match on Sourcify</a>` : ''],
  ['Network', `${CHAIN.name}, chain id ${CHAIN.id}`], ['Deployed', ENGINE.block ? `block ${ENGINE.block.toLocaleString('en-US')}` : ''],
  ['Pons factory', ex(PONS.factory)], ['Pons v2 factory', ex(PONS.factoryV2)], ['PoolManager', ex(V4.manager)],
  [`$${TOKEN.symbol} token`, TOKEN.ca ? ex(TOKEN.ca) : ''],
];
document.querySelector('#facts').innerHTML = rows.filter((r) => r[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
const links = [...document.querySelectorAll('.docs__toc a')];
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => (a.hash === `#${e.target.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }), { rootMargin: '-15% 0px -70% 0px' });
document.querySelectorAll('.docs h2[id]').forEach((h) => io.observe(h));
