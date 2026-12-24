// What the flat shorts share: the canvas, small drawing helpers, a 5x7 face, the mascot and the pup.
const cv = document.querySelector('canvas'), W = 1920, H = 1080;
cv.width = W; cv.height = H; document.querySelector('#vig').style.display = 'none';
const X = cv.getContext('2d'), P = Math.PI, { sin, cos, floor, min, max, abs } = Math;
const cl = (v, a = 0, b = 1) => min(b, max(a, v)), sp = (t, a, b) => cl((t - a) / (b - a)), io = (k) => k * k * (3 - 2 * k), back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const rnd = (n) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s); };
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const text = (g, s, x, y, font, fill, align = 'center') => { g.font = font; g.fillStyle = fill; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); };
const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const line = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const bolt = (g, x, y, s, c) => poly(g, [[.15, -1], [-.55, .12], [-.08, .12], [-.2, 1], [.55, -.2], [.08, -.2]].map(([a, b]) => [x + a * s, y + b * s]), c);

// a 5x7 face, one byte a column
const F = { 0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E', A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', Z: '6151494543', '.': '0060600000', ',': '0050300000', '!': '00005F0000', '-': '0808080808', ':': '0036360000', '%': '2313086462', '#': '147F147F14', '$': '242A7F2A12' };
const dots = (s, put) => [...s].forEach((c, i) => { const f = F[c]; if (f) for (let x = 0; x < 5; x++) for (let y = 0; y < 7; y++) if (parseInt(f.substr(x * 2, 2), 16) >> y & 1) put(i * 6 + x, y); });

// the mascot as a drawing: a house in spectacles
function house(g, x, y, s, run, o = {}) {
  const c = { wall: '#9fe3bd', roof: '#23703f', ink: '#10261a', body: '#2f9a55', hat: '#d8262c', fur: '#fff', ...o };
  g.save(); g.translate(x, y); g.scale(s * (o.flip ? -1 : 1), s); g.rotate(o.tilt || 0);
  const b = abs(sin(run)) * 10; g.translate(0, -b);
  for (const k of [0, P]) { const a = sin(run + k); line(g, [[k ? 12 : -12, -62], [a * 26 + 4, -34 - max(0, cos(run + k)) * 14], [a * 44, -6 + b - max(0, cos(run + k)) * 26]], c.ink, 11); g.fillStyle = c.ink; g.beginPath(); g.ellipse(a * 44 + 9, -4 + b - max(0, cos(run + k)) * 26, 19, 10, 0, 0, 7); g.fill(); }
  box(g, -32, -116, 64, 60, c.body, 18);
  const arm = sin(run) * 24; line(g, [[-28, -100], [-54, -84 + arm * .4], [-46 - arm, -62]], c.ink, 10); disc(g, -46 - arm, -62, 11, c.fur);
  line(g, [[28, -100], [54, -86], [o.bag ? 62 : 48 + arm, o.bag ? -112 : -62]], c.ink, 10); disc(g, o.bag ? 62 : 48 + arm, o.bag ? -112 : -62, 11, c.fur);
  if (o.bag) { disc(g, 72, -150, 36, c.ink); disc(g, 72, -150, 31, c.fur); box(g, 60, -192, 24, 12, c.ink, 4); text(g, '$', 72, -148, '700 40px Georgia', c.ink); }
  box(g, 34, -268, 24, 50, c.ink); box(g, -68, -218, 136, 112, c.ink, 22); box(g, -62, -214, 124, 102, c.wall, 18);
  poly(g, [[-96, -204], [0, -288], [96, -204]], c.ink); poly(g, [[-80, -211], [0, -279], [80, -211]], c.roof);
  for (const e of [-30, 32]) { box(g, e - 27, -190, 54, 42, c.ink, 11); box(g, e - 20, -183, 40, 28, '#fff', 7); disc(g, e + 6, -169, 9, c.ink); }
  g.strokeStyle = c.ink; g.lineWidth = 6; g.beginPath(); g.arc(4, -138, 14, .15, P - .15); g.stroke();
  poly(g, [[-34, -272], [30, -276], [44, -350]], c.ink); poly(g, [[-27, -277], [24, -280], [38, -338]], c.hat); box(g, -40, -284, 78, 18, c.fur, 9); disc(g, 44, -348, 13, c.fur);
  g.restore();
}
const PUP = ['........RR......', '.......RRRR.....', '......RRRRRR....', '.....WWWWWWWW...', '.....BTTTTTTB...', '....BBTGKTGKB...', '....BBTTTTTTTT..', '....BBTTTTTTKK..', '.B...BTTTTTTT...', '.BB.TTTTTTTT....', '..BTTTTTTTTT....', '...TTTTTTTTT....'], CO = { R: '#e8303a', W: '#ffffff', B: '#8a4b22', T: '#f0c890', G: '#36d86a', K: '#1b1020' };
export { X, W, H, P, sin, cos, floor, min, max, abs, cl, sp, io, back, rnd, layer, text, box, poly, disc, line, bolt, dots, house, PUP, CO };
