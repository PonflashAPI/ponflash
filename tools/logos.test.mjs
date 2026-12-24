// node --test tools/   (no network)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sources } from '../api/_logo.mjs';
const id = 'bafkreiepqrh6n2izvhrifhqhptg7f2iedhf4m62k4iit4ezygfhrvhmsre';
test('an IPFS id is only ever fetched from known gateways', () => {
  for (const t of [`ipfs://${id}`, id, `https://evil.example/ipfs/${id}`]) assert.ok(sources(t).length >= 2 && sources(t).every((u) => /^https:\/\/(ipfs\.filebase\.io|4everland\.io|gateway\.pinata\.cloud)\/ipfs\//.test(u)), t);
});
test('other links are refused unless the host is listed', () => {
  for (const t of ['http://127.0.0.1/a.png', 'http://169.254.169.254/latest', 'https://evil.example/a.png', 'https://j7m.io:8443/a', 'https://a@j7m.io/a', 'http://j7m.io/a', 'file:///etc/passwd', 'javascript:1', '', null]) assert.deepEqual(sources(t), [], String(t));
  assert.equal(sources('https://j7m.io/m/JlK4TdBCfr').length, 1);
});
