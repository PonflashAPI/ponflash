// A coin's own logo. Pons tokens carry it on chain in logo(), as an IPFS id or a link, written by whoever launched the
// coin. So it is untrusted: an IPFS id is fetched from gateways named here, a plain link only from hosts named here, and
// whatever comes back is decoded and drawn again as a small WebP before anyone sees it.
import sharp from 'sharp';
import { multicall } from './_chain.mjs';

const ABI = ['function logo() view returns (string)'];
const HOSTS = new Set(['j7m.io', 'cdn.dexscreener.com', 'axiom-rh-v2.axiom-cdn.io', 'thumbnails.padre.gg']);
const CID = /(?:^ipfs:\/\/(?:ipfs\/)?|\/ipfs\/|^)(Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[a-z2-7]{50,70})(\/[\w.\-%]{1,120})?(?:$|[?#])/;
const PINATA = /^[a-z0-9-]+\.mypinata\.cloud$/;
const SMALL = '?img-width=128&img-height=128&img-fit=cover&img-format=webp';
const logos = new Map();

/** token -> the logo text it carries ('' when it has none). Asked once per token. */
export async function logosOf(tokens) {
  const ask = tokens.filter((t) => !logos.has(t));
  if (ask.length) {
    const rows = await multicall(ask.map((t) => ({ target: t, abi: ABI, fn: 'logo' })));
    if (logos.size > 5000) logos.clear();
    ask.forEach((t, i) => { if (rows[i].ok) logos.set(t, String(rows[i].value).trim().slice(0, 400)); });
  }
  return logos;
}

/** Addresses to try, quickest first. */
export function sources(text) {
  const t = String(text || '');
  let u = null;
  try { u = new URL(t); } catch { /* a bare id */ }
  const m = CID.exec(t);
  if (m) {
    const path = m[1] + (m[2] || '');
    const own = u && u.protocol === 'https:' && PINATA.test(u.hostname) ? [`https://${u.hostname}/ipfs/${path}${SMALL}`] : [];
    return [...own, `https://ipfs.filebase.io/ipfs/${path}`, `https://4everland.io/ipfs/${path}`, `https://gateway.pinata.cloud/ipfs/${path}`];
  }
  if (u && u.hostname === 'cdn.dexscreener.com') u.search = '?width=128&height=128&fit=crop&quality=95&format=auto';
  return u && u.protocol === 'https:' && !u.port && !u.username && HOSTS.has(u.hostname) ? [u.href] : [];
}
export const hasLogo = (t) => sources(logos.get(t)).length > 0;

async function load(url, signal) {
  const r = await fetch(url, { signal, redirect: 'error', headers: { accept: 'image/*' } });
  const type = String(r.headers.get('content-type') || '').split(';')[0];
  if (!r.ok || !/^image\/(png|jpeg|webp|gif|avif)$/.test(type) || Number(r.headers.get('content-length') || 0) > 8e6) throw new Error('no picture');
  const parts = []; let n = 0;
  for await (const c of r.body) { n += c.length; if (n > 8e6) throw new Error('too large'); parts.push(c); }
  return sharp(Buffer.concat(parts), { limitInputPixels: 40e6 }).resize(128, 128, { fit: 'cover' }).webp({ quality: 82 }).toBuffer();
}

/** The first source that yields a picture. The next one starts when the last failed or has had 1.2 s. */
export async function thumb(...texts) {
  const list = [...new Set(texts.flatMap(sources))].slice(0, 5);
  if (!list.length) return null;
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 9000);
  try {
    return await new Promise((done) => {
      let next = 0, open = 0;
      const start = () => {
        if (next >= list.length) { if (!open) done(null); return; }
        const url = list[next++]; open++;
        const later = setTimeout(start, 1200);
        load(url, stop.signal).then(done, () => { open--; clearTimeout(later); start(); });
      };
      start();
    });
  } finally { clearTimeout(timer); stop.abort(); }
}
