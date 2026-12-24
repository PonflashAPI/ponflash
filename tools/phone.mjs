// The home page on phones, plus the coin lists: node tools/phone.mjs <dir>
import { mkdirSync } from 'node:fs';
import { launchChrome, openPage } from './lib/cdp.mjs';
const dir = process.argv[2], BASE = process.argv[3] || 'http://127.0.0.1:6077'; mkdirSync(dir, { recursive: true });
const chrome = await launchChrome({ port: 9491 }); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const one = async ([n, path, w, h, sel]) => {
  const p = await openPage({ port: 9491, width: w, height: h, timeout: 40000 });
  await p.goto(BASE + path, { settle: 300 }); await wait(6000);
  if (sel) { await p.eval((s) => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector(s).scrollIntoView({ block: 'start' }); }, sel); await wait(5000); }
  const r = await p.eval(() => { const pics = [...document.querySelectorAll('[data-coin-pic]')].filter((i) => { const b = i.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight && b.left < innerWidth && b.right > 0; }); const h1 = document.querySelector('h1')?.getBoundingClientRect(); return { wide: document.documentElement.scrollWidth - innerWidth, shown: pics.length, loaded: pics.filter((i) => i.naturalWidth).length, h1: h1 && [Math.round(h1.left), Math.round(h1.right)] }; });
  await p.screenshot(`${dir}/${n}.png`, {}); console.log(n, JSON.stringify(r), p.errors.filter((e) => !/WebGL|GPU/.test(e.text)).map((e) => e.text).slice(0, 2).join('|')); await p.close();
};
const jobs = [['a', '/', 412, 752], ['b', '/', 390, 664], ['c', '/', 360, 616], ['d', '/', 430, 932], ['fresh', '/', 412, 752, '#fresh'], ['term', '/terminal', 412, 752], ['dash', '/dashboard', 412, 752, '#new'], ['desk', '/', 1440, 860]];
for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(one));
try { await (chrome.close?.() ?? chrome.kill?.()); } catch { /* gone */ } process.exit();
