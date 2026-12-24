// node --test tools/   (no network: fetch is faked)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/pons.js';

let calls = [];
function fake(status, json) {
  calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return new Response(JSON.stringify(json), { status }); };
}
async function run(req) {
  const out = { headers: {} };
  const res = { setHeader: (k, v) => { out.headers[k] = v; }, status(c) { out.status = c; return res; }, json(b) { out.body = b; return res; } };
  await handler({ method: 'GET', headers: {}, query: {}, ...req }, res);
  return out;
}

test('assets are public and need no key', async () => {
  fake(200, { count: 1, quote_assets: [] });
  const o = await run({ query: { r: 'assets' } });
  assert.equal(o.status, 200);
  assert.equal(calls[0].url, 'https://launchapi.ponsfamily.com/v1/quote-assets');
  assert.equal(calls[0].init.headers.authorization, undefined);
});
test('unknown routes and writes never reach Pons', async () => {
  fake(200, {});
  for (const r of ['../x', 'launch', 'wallet', 'preview']) assert.equal((await run({ query: { r } })).status, 404);
  assert.equal((await run({ method: 'POST', query: { r: 'assets' } })).status, 405);
  assert.equal(calls.length, 0);
});
