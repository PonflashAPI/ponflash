#!/usr/bin/env node
// Makes og.jpg (1200x630), the picture shown when a link is shared: the live hero mascot on the glacier lake. Needs the dev server on 6077.
import { writeFileSync } from 'node:fs';
import { launchChrome, openPage, sleep } from './lib/cdp.mjs';
const port = 9497, chrome = await launchChrome({ port });
try {
  const page = await openPage({ port, width: 1440, height: 820, timeout: 40000 });
  await page.goto('http://127.0.0.1:6077/', { settle: 500 });
  for (let i = 0; i < 40 && !(await page.eval(() => !!window.__mascot)); i++) await sleep(500);
  await sleep(4000);
  const url = await page.eval(async () => {
    await document.fonts.ready;
    const img = new Image(); img.src = window.__mascot.snapshot(1200); await img.decode();
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
    const g = c.getContext('2d');
    const art = new Image(); art.src = '/img/bg/range.webp'; await art.decode();
    const k = 1200 / art.naturalWidth; g.imageSmoothingQuality = 'high';
    g.drawImage(art, 0, -92, 1200, art.naturalHeight * k);
    // shade behind the words
    const bg = g.createLinearGradient(0, 0, 760, 0); bg.addColorStop(0, 'rgba(3,13,33,.78)'); bg.addColorStop(.6, 'rgba(3,13,33,.5)'); bg.addColorStop(1, 'rgba(3,13,33,0)');
    g.fillStyle = bg; g.fillRect(0, 0, 1200, 630);
    // his reflection on the ice, then him
    const r = document.createElement('canvas'); r.width = r.height = 600; const q = r.getContext('2d');
    q.translate(0, 600); q.scale(1, -1); q.drawImage(img, 0, 0, 600, 600); q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = 'destination-in'; const f = q.createLinearGradient(0, 20, 0, 130); f.addColorStop(0, 'rgba(0,0,0,.5)'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(0, 0, 600, 600);
    g.filter = 'blur(2px)'; g.drawImage(r, 625, 529); g.filter = 'none';
    g.drawImage(img, 625, -28, 600, 600);
    g.shadowColor = 'rgba(3,13,33,.8)'; g.shadowBlur = 26; g.fillStyle = '#f1ffe0';
    const fam = getComputedStyle(document.querySelector('h1')).fontFamily;
    g.font = `700 74px ${fam}`; ['First flash', 'arbitrage', 'with '].forEach((t, i) => g.fillText(t, 60, 180 + i * 84));
    const at = 60 + g.measureText('with ').width; g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--lime'); g.fillText('Pons API', at, 348); g.font = `700 34px ${fam}`; g.fillText('ponflash', 128, 583);
    const logo = new Image(); logo.src = '/brand/logo.png'; await logo.decode(); g.drawImage(logo, 52, 538, 68, 68);
    return c.toDataURL('image/jpeg', 0.9);
  });
  writeFileSync(new URL('../og.jpg', import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
  console.log('og.jpg written');
} finally { await (chrome.close?.() ?? chrome.kill?.()); }
