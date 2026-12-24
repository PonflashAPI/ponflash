// Opens every page at desktop and phone size, all at once, and reports console errors, sideways scrolling and small print.
//   node tools/shots.mjs <dir> [base]
import { mkdirSync } from 'node:fs';
import { launchChrome, openPage } from './lib/cdp.mjs';
const dir = process.argv[2], BASE = process.argv[3] || 'http://127.0.0.1:6077';
mkdirSync(dir, { recursive: true });
const chrome = await launchChrome({ port: 9490 });
let bad = 0;
const jobs = ['/', '/dashboard', '/app', '/terminal?tab=hot', '/docs', '/nothing-here'].flatMap((p) => [[p, 1440, 900], [p, 390, 844]]);
const one = async ([p, width, height]) => {
  const name = `${p.replace(/\W+/g, '') || 'home'}-${width}`;
  try {
    const page = await openPage({ port: 9490, width, height, timeout: 45000 });
    await page.goto(BASE + p, { settle: 500 });
    await new Promise((r) => setTimeout(r, 9000));
    const wide = await page.eval(() => document.documentElement.scrollWidth - innerWidth);
    const junk = await page.eval(() => (document.body.innerText.match(/\b(NaN|undefined|Infinity)\b|\[object/g) || []).length);
    await page.screenshot(`${dir}/${name}.png`, {});
    const errs = page.errors.filter((e) => !/WebGL|GPU|favicon/i.test(e.text) && !(p === '/nothing-here' && /404/.test(e.text))).map((e) => e.text);
    const ok = wide <= 0 && !junk && !errs.length; if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name} wide=${wide} junk=${junk} ${errs.slice(0, 2).join(' | ')}`);
    await page.close();
  } catch (e) { bad++; console.log(`FAIL ${name} ${e.message}`); }
};
for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(one));
try { await (chrome.close?.() ?? chrome.kill?.()); } catch { /* gone */ }
process.exit(bad ? 1 : 0);
