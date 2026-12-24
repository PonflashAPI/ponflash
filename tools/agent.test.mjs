// node --test tools/agent.test.mjs   (no network)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean, judge, netOf, floorFor, sizesUpTo, DEFAULTS } from '../js/agent-brain.js';
import { USDG } from '../js/config.js';

const eth = { startAddress: '0x0000000000000000000000000000000000000000', legs: [1, 2], ethUsd: 2000 }, usdg = { startAddress: USDG.address, legs: [1, 2], ethUsd: 2000 };
const find = (o = {}) => ({ route: usdg, sizeUsd: 500, profit: 10_000000n, profitUsd: 10, toYouUsd: 9, gasUsd: 0.5, ...o });
const R = clean({ minNet: 2, maxSize: 1000, guard: 50 });

test('odd rules go back in range', () => {
  assert.deepEqual(clean(null), { ...DEFAULTS });
  assert.deepEqual(clean({ minNet: -4, maxSize: 1e9, guard: 400, limit: 0, watch: 'x', ask: 'yes' }), { minNet: 0.01, maxSize: 10000, guard: 95, limit: 1, watch: 'both', ask: false });
  assert.equal(clean({ minNet: '' }).minNet, DEFAULTS.minNet);
  assert.equal(clean({ minNet: 'abc' }).minNet, DEFAULTS.minNet);
});
test('sizes stop at the limit', () => {
  assert.deepEqual(sizesUpTo(300), [5, 25, 100, 250, 300]);
  assert.deepEqual(sizesUpTo(5), [5]);
});
test('it says yes only when every rule holds', () => {
  assert.equal(judge(find(), R).go, true);
  assert.equal(netOf(find()), 8.5);
  for (const f of [null, find({ profitUsd: -0.4, profit: -400000n }), find({ profitUsd: 0 }), find({ gasUsd: null }), find({ gasUsd: 9.5 }), find({ sizeUsd: 1200 }), find({ toYouUsd: 2.4 })]) {
    const v = judge(f, R); assert.equal(v.go, false); assert.ok(v.why.length > 10); assert.doesNotMatch(v.why, /NaN|undefined|--/);
  }
});
test('a loss counts gas as well', () => assert.equal(netOf(find({ profitUsd: -1, toYouUsd: 0, gasUsd: 0.5 })), -1.5));
test('the contract floor is the guard, or gas when gas is more, never more than the share', () => {
  assert.equal(floorFor(find(), R, 2000), 4_500000n);
  assert.equal(floorFor(find({ gasUsd: 6 }), R, 2000), 6_000000n);
  assert.equal(floorFor(find({ gasUsd: 60 }), R, 2000), 9_000000n);
  assert.equal(floorFor({ ...find({ gasUsd: 4 }), route: eth, profit: 5n * 10n ** 15n }, clean({ guard: 10 }), 2000), 2n * 10n ** 15n);
});
