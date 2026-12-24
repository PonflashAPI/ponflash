// /api/pons: the browser's door to the public half of the Pons API. A closed list of routes, not an open proxy.
//   GET ?r=status | ?r=assets
import { ponsGet, PonsError } from './_pons.mjs';

export default async function handler(req, res) {
  const r = String((req.query || {}).r || '');
  try {
    if (req.method !== 'GET') { res.setHeader('allow', 'GET'); throw new PonsError(405, 'method', 'Method not allowed.'); }
    if (r === 'status') { res.setHeader('cache-control', 'public, max-age=5, s-maxage=10'); return res.status(200).json(await ponsGet('/status', 10000)); }
    if (r === 'assets') { res.setHeader('cache-control', 'public, max-age=30, s-maxage=60'); return res.status(200).json(await ponsGet('/quote-assets', 60000)); }
    throw new PonsError(404, 'not_found', 'No such route.');
  } catch (e) {
    const known = e instanceof PonsError;
    if (!known) console.error('api/pons failed:', e && e.name);
    res.setHeader('cache-control', 'no-store');
    return res.status(known ? e.status : 500).json({ error: { code: known ? e.code : 'internal', message: known ? e.message : 'Something broke here. Try again.' } });
  }
}
