// node --test tools/   (no network)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hedge } from '../api/_hedge.mjs';
const later = (ms, v) => new Promise((r) => setTimeout(r, ms, v));
test('a stuck read is overtaken by the second one', async () => {
  let n = 0; const t = Date.now();
  const r = await hedge(() => (n++ ? later(5, { status: 200, who: 2 }) : later(400, { status: 200, who: 1 })), { after: [30] });
  assert.equal(r.who, 2); assert.ok(Date.now() - t < 200);
});
test('a quick answer is asked for once', async () => { let n = 0; await hedge(async () => { n++; return { status: 200 }; }, { after: [20] }); await later(50); assert.equal(n, 1); });
test('a refusal goes back to the caller, a failure throws', async () => {
  assert.equal((await hedge(async () => ({ status: 429 }), { after: [500] })).status, 429);
  await assert.rejects(hedge(async () => { throw new Error('down'); }, { after: [500] }), /down/);
});
