#!/usr/bin/env node
// Makes og.png (1200x630) from the live hero mascot. Needs the dev server on 6077.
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
    const bg = g.createRadialGradient(930, 330, 20, 800, 330, 760); bg.addColorStop(0, '#1f7a2c'); bg.addColorStop(.5, '#0a2c15'); bg.addColorStop(1, '#030b06');
    g.fillStyle = bg; g.fillRect(0, 0, 1200, 630);
    g.drawImage(img, 640, 20, 590, 590); g.fillStyle = '#f1ffe0';
    const fam = getComputedStyle(document.querySelector('h1')).fontFamily;
    g.font = `700 74px ${fam}`; ['First flash', 'arbitrage', 'with Pons API'].forEach((t, i) => g.fillText(t, 60, 180 + i * 84));
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--lime'); g.font = `700 34px ${fam}`; g.fillText('ponflash', 128, 583);
    const logo = new Image(); logo.src = '/brand/logo.png'; await logo.decode(); g.drawImage(logo, 52, 538, 68, 68);
    return c.toDataURL('image/png');
  });
  writeFileSync(new URL('../og.png', import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
  console.log('og.png written');
} finally { await (chrome.close?.() ?? chrome.kill?.()); }
