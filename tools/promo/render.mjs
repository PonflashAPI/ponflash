#!/usr/bin/env node
// Renders a promo film: node tools/promo/render.mjs <out dir> [film|works|use|xmas|yule|year|agent|gift|show] [--still 1,4,9]
// The folder needs <film>.wav (sound.py), and board.png u-loops0.png and u-loops.png: 1440x900 shots of the site.
// Several pages draw their own stretch of frames at once; ffmpeg joins them with the soundtrack (sound.py).
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { launchChrome, openPage } from '../lib/cdp.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url)), HERE = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.argv[2], FILM = /^(film|works|use|xmas|yule|year|agent|gift|show)$/.test(process.argv[3]) ? process.argv[3] : 'film', LEN = { film: 20, works: 24, use: 21, xmas: 56, yule: 48, year: 48, agent: 14, gift: 24, show: 39 }[FILM], stills = process.argv.includes('--still') ? process.argv.at(-1).split(',').map(Number) : null;
if (!OUT) { console.error('name an output folder'); process.exit(2); }
await mkdir(join(OUT, FILM), { recursive: true });
await build({ entryPoints: [join(HERE, FILM + '.js')], bundle: true, format: 'esm', target: 'es2022', loader: { '.ttf': 'binary' }, outfile: join(OUT, 'film.js') });
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer(async (q, r) => {
  const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
  const file = p.startsWith('/promo/') ? join(/(board\.png|u-loops0?\.png|film\.js)$/.test(p) ? OUT : HERE, p.slice(7) || 'index.html') : /^\/(js|fonts|brand)\//.test(p) ? join(ROOT, p) : null;
  try { const b = await readFile(file); r.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const URL_ = `http://127.0.0.1:${server.address().port}/promo/`;
const FPS = 60, port = 9510, chrome = await launchChrome({ port });
async function open() {
  const page = await openPage({ port, width: 1920, height: 1080, timeout: 60000 });
  await page.goto(URL_, { settle: 0 });
  while (!(await page.eval(() => window.ready === true))) await new Promise((r) => setTimeout(r, 100));
  return page;
}
const t0 = Date.now();
if (stills) {
  const page = await open();
  for (const t of stills) { await page.eval((x) => { window.seek(x); }, t); await page.screenshot(join(OUT, `still-${t}.jpg`), { quality: 88 }); }
  console.log('stills in', Date.now() - t0, 'ms', page.errors.map((e) => e.text).slice(0, 3));
} else {
  const total = LEN * FPS, N = 5, cuts = Array.from({ length: N }, (_, i) => [Math.round((i * total) / N), Math.round(((i + 1) * total) / N)]);
  await Promise.all(cuts.map(async ([a, b]) => {
    const page = await open();
    for (let f = a; f < b; f++) {
      await page.eval((x) => { window.seek(x); }, f / FPS);
      await page.screenshot(join(OUT, FILM, `${String(f).padStart(4, '0')}.jpg`), { quality: 93 });
    }
  }));
  console.log('frames in', Date.now() - t0, 'ms');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', FPS, '-i', join(OUT, FILM, '%04d.jpg'), '-i', join(OUT, `${FILM}.wav`), '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', join(OUT, `ponflash-${FILM}.mp4`)].map(String), { encoding: 'utf8' });
  if (r.status) { console.error(r.stderr); process.exitCode = 1; }
}
await chrome.close?.(); server.close(); process.exit();
