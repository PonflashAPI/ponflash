// node tools/promo/stats.mjs <work dir> <out dir>: renders the five Pons number banners, 1600x900 at 2x.
import { build } from 'esbuild';
import { cp } from 'node:fs/promises';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, openPage } from '../lib/cdp.mjs';
const HERE = fileURLToPath(new URL('.', import.meta.url)), [, , W, OUT] = process.argv;
await build({ entryPoints: [join(HERE, 'stats.js')], bundle: true, format: 'esm', outfile: join(W, 'stats.bundle.js') }); await cp(join(HERE, 'stats.html'), join(W, 'stats.html'));
const srv = http.createServer(async (q, r) => { try { const f = q.url.split('?')[0]; const b = await readFile(join(W, f)); r.writeHead(200, { 'content-type': f.endsWith('js') ? 'text/javascript' : 'text/html' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0, '127.0.0.1');
await new Promise((ok) => srv.once('listening', ok)); await launchChrome({ port: 9512 });
for (const n of ['days', 'api', 'pairs', 'food', 'volume']) {
  const p = await openPage({ port: 9512, width: 1600, height: 900, timeout: 40000 }); await p.goto(`http://127.0.0.1:${srv.address().port}/stats.html?s=${n}`, { settle: 300 });
  for (let i = 0; i < 100 && !(await p.eval(() => window.ready === true)); i++) await new Promise((r) => setTimeout(r, 100));
  await p.screenshot(join(OUT, n + '.png'), {}); console.log(n, p.errors.map((e) => e.text).slice(0, 2));
}
process.exit();
