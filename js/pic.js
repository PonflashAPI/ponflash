// A coin's picture. When it has none, or it will not load, its first letter stands in on a colour taken from its address.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const letter = (t, s) => `<i class="mono" data-hue="${parseInt(String(t).slice(-2), 16) % 6 || 0}" aria-hidden="true">${esc([...(s || '?')][0].toUpperCase())}</i>`;
export const pic = (c, size = 40) => (c.img ? `<img src="/api/market?r=img&amp;t=${esc(String(c.t).toLowerCase())}" data-coin-pic="${esc(c.s || '?')}" alt="" loading="lazy" decoding="async" width="${size}" height="${size}">` : letter(c.t, c.s));
addEventListener('error', (e) => {
  const x = e.target;
  if (x instanceof HTMLImageElement && x.dataset.coinPic) x.outerHTML = letter(new URL(x.src).searchParams.get('t'), x.dataset.coinPic);
}, true);
