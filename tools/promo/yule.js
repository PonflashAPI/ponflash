// Six Christmas shorts of eight seconds, each in a medium of its own: a silent film, a pixel game, a jumper, a hearth, an advent calendar, karaoke.
// All drawn in 2D from the clock alone, so any frame can be drawn by itself.
import { X, W, H, P, sin, cos, floor, min, max, abs, cl, sp, io, back, rnd, layer, text, box, poly, disc, line, bolt, dots, house, PUP, CO } from './draw.js';
const D = 8;

// 0. The silent film -------------------------------------------------------------------------------------------------
const INK = '#141210', PAPER = '#e9e3d3';
function card(a, b, c) {
  box(X, 0, 0, W, H, '#1a1816'); X.strokeStyle = PAPER; X.lineWidth = 5; X.strokeRect(150, 90, W - 300, H - 180); X.lineWidth = 2; X.strokeRect(172, 112, W - 344, H - 224);
  for (const [x, y] of [[150, 90], [W - 150, 90], [150, H - 90], [W - 150, H - 90]]) { disc(X, x, y, 34, '#1a1816'); X.beginPath(); for (let i = 0; i <= 90; i++) { const q = i / 90 * 2 * P, r = 30 * abs(cos(2 * q)); X.lineTo(x + cos(q) * r, y + sin(q) * r); } X.lineWidth = 3; X.stroke(); }
  if (a) text(X, a, W / 2, b ? 390 : 500, `italic 700 ${a.length > 14 ? 120 : 230}px Didot, Georgia`, PAPER); if (b) text(X, b, W / 2, 590, `italic ${b.length > 26 ? 84 : 104}px Didot, Georgia`, PAPER);
  line(X, [[W / 2 - 150, 700], [W / 2 + 150, 700]], PAPER, 3); bolt(X, W / 2, 700, 38, '#1a1816'); bolt(X, W / 2, 700, 28, PAPER); if (c) text(X, c, W / 2, 810, '46px Didot, Georgia', PAPER);
}
function silent(t) {
  const f = floor(t * 18), j = (rnd(f) - .5) * 7;
  X.save(); X.translate(j * .4, j);
  if (t < 1.9) card('The Loan', 'a drama in one transaction', 'with a Very Merry Christmas');
  else if (t < 5) {
    const u = t - 1.9; box(X, -20, -20, W + 40, H + 40, '#cfc8b6');
    for (let i = 0; i < 6; i++) disc(X, i * 390 + 40, 870, 330, i % 2 ? '#bdb5a2' : '#b3ab98'); box(X, -20, 850, W + 40, 260, PAPER);
    const shop = (x, a, b, w = 330) => { box(X, x - w / 2 - 7, 473, w + 14, 384, INK); box(X, x - w / 2, 480, w, 370, '#8d8676'); for (let i = 0; i < 8; i++) poly(X, [[x - w / 2 + i * w / 8, 480], [x - w / 2 + (i + 1) * w / 8, 480], [x - w / 2 - 30 + (i + 1) * (w + 60) / 8, 560], [x - w / 2 - 30 + i * (w + 60) / 8, 560]], i % 2 ? INK : PAPER); box(X, x - 160, 375, 320, 90, INK, 8); text(X, a, x, 421, '700 48px Georgia', PAPER); box(X, x - 95, 620, 190, 130, INK, 8); text(X, b, x, 686, '700 48px Georgia', PAPER); };
    shop(300, 'THE BANK', 'LOANS'); shop(980, 'POOL A', '$1.00'); shop(1600, 'POOL B', '$1.04');
    const go = u < 1.65, k = go ? io(sp(u, .05, 1.6)) : 1 - io(sp(u, 1.7, 2.95)), x = 300 + k * 1330;
    house(X, x, 985, 1.18, u * 22, { flip: !go, bag: true, wall: '#e9e3d3', roof: '#4a453d', ink: INK, body: '#6f685b', hat: '#3a362f', fur: '#f6f1e4', tilt: .12 });
    for (let i = 0; i < 5; i++) { const q = (u * 3 + i * .2) % 1; X.globalAlpha = .5 * (1 - q); disc(X, x + (go ? -1 : 1) * (70 + q * 110), 980 - q * 40, 12 + q * 26, '#fffaf0'); X.globalAlpha = 1; }
    for (let i = 0; i < 90; i++) disc(X, (rnd(i) * W + sin(u + i) * 40), (rnd(i + 200) * H + u * (160 + rnd(i + 9) * 160)) % H, 4 + rnd(i + 5) * 5, '#fffdf5');
  } else if (t < 6.5) card('He gave it all back', 'before anyone noticed.', 'the bank did not even blink');
  else { card('The End', 'running time: one transaction', 'ponflash.com'); }
  X.restore();
  X.globalAlpha = 1;
  for (let i = 0; i < 4; i++) if (rnd(f * 3 + i) > .55) { const x = rnd(f * 7 + i) * W; X.globalAlpha = .3; line(X, [[x, 0], [x + 8, H]], rnd(i + f) > .5 ? '#fff' : '#000', 2); }
  for (let i = 0; i < 26; i++) { X.globalAlpha = .55; disc(X, rnd(f * 11 + i) * W, rnd(f * 13 + i) * H, 1 + rnd(f + i) * 5, i % 2 ? '#000' : '#f5efdf'); }
  X.globalAlpha = 1; X.fillStyle = `rgba(0,0,0,${.05 + .1 * rnd(f * 5)})`; X.fillRect(0, 0, W, H);
  const g = X.createRadialGradient(W / 2, H / 2, 480, W / 2, H / 2, 1120); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); X.fillStyle = g; X.fillRect(0, 0, W, H);
  if (t > 7.2) { const r = 1150 * (1 - io(sp(t, 7.2, 7.95))) + 2; X.fillStyle = '#000'; X.beginPath(); X.rect(0, 0, W, H); X.moveTo(W / 2 + r, 470); X.arc(W / 2, 470, r, 0, 2 * P); X.fill('evenodd'); }
}

// 1. The pixel game --------------------------------------------------------------------------------------------------
const [gc, G] = layer(320, 180);
const px = (x, y, w, h, c) => { G.fillStyle = c; G.fillRect(floor(x), floor(y), w, h); };
const say = (s, x, y, c, sh = '#140c2c') => { const o = floor(x - s.length * 3); if (sh) dots(s, (a, b) => px(o + a + 1, y + b + 1, 1, 1, sh)); dots(s, (a, b) => px(o + a, y + b, 1, 1, c)); };
function pup(x, y, leg) { PUP.forEach((r, j) => [...r].forEach((c, i) => CO[c] && px(x + i, y + j, 1, 1, CO[c]))); (leg ? [[4, 0], [10, 0]] : [[3, 0], [6, -1], [9, -1], [11, 0]]).forEach(([a, b]) => px(x + a, y + 12, 2, 3 + b, '#8a4b22')); }
const mini = (x, y) => { px(x + 4, y + 22, 44, 34, '#46c47a'); for (let i = 0; i < 14; i++) px(x + 26 - i * 2 - 2, y + 8 + i, i * 4 + 4, 1, i % 4 === 3 ? '#0f5a2e' : '#1d8a48'); px(x + 38, y, 6, 14, '#d8ddd8'); px(x + 11, y + 28, 13, 10, '#101820'); px(x + 29, y + 28, 13, 10, '#101820'); px(x + 13, y + 30, 9, 6, '#ffffff'); px(x + 31, y + 30, 9, 6, '#ffffff'); px(x + 18, y + 32, 3, 3, '#101820'); px(x + 36, y + 32, 3, 3, '#101820'); px(x + 24, y + 32, 5, 2, '#101820'); px(x + 21, y + 44, 11, 12, '#ffd24a'); };
function game(t) {
  const run = min(t, 5.1), wx = 34 + run * 76, cam = max(0, min(wx - 96, 236)), hop = (c) => (abs(t - c) < .36 ? 1 - ((t - c) / .36) ** 2 : 0);
  px(0, 0, 320, 180, '#2a1a6e'); for (let i = 0; i < 6; i++) px(0, 60 + i * 15, 320, 15, ['#33207e', '#41298f', '#56339c', '#7040a4', '#9150a8', '#b563a4'][i]);
  px(268, 26, 18, 18, '#fff3c4'); px(265, 29, 24, 12, '#fff3c4');
  for (let i = 0; i < 8; i++) { const x = ((i * 58 - cam * .3) % 464 + 464) % 464 - 60, h = 34 + rnd(i) * 26; for (let k = 0; k < h; k++) px(x + 40 - k * .8, 150 - h + k, floor(k * 1.6) + 1, 1, k < 9 ? '#fff' : '#3b2a86'); }
  for (let i = 0; i < 12; i++) { const x = i * 74 + 8 - cam; if (x > -30 && x < 330) { px(x + 9, 142, 4, 8, '#6b3a1c'); for (let k = 0; k < 26; k++) px(x + 11 - (k % 9 + k / 4) * .6, 116 + k, floor((k % 9 + k / 4) * 1.2) + 1, 1, k % 9 === 8 ? '#e9fff2' : '#1f8f4a'); if (floor(t * 4 + i) % 2) px(x + 8, 130, 2, 2, '#ffd24a'); else px(x + 13, 136, 2, 2, '#ff5a6a'); } }
  for (let i = 0; i < 34; i++) { const x = i * 16 - cam % 16 - 16; px(x, 150, 16, 5, '#f4fbff'); px(x, 155, 16, 25, '#8a4a34'); px(x, 162, 15, 1, '#5e2e22'); px(x + 7, 155, 1, 7, '#5e2e22'); px(x + 2, 163, 1, 9, '#5e2e22'); px(x, 171, 15, 1, '#5e2e22'); }
  const blk = (c, l, hit) => { const x = c - 9 - cam, y = 82 - (t > hit ? 5 * max(0, 1 - abs(t - hit - .08) / .08) : 0), on = t < hit; px(x, y, 18, 18, '#140c2c'); px(x + 1, y + 1, 16, 16, on ? '#ffb52e' : '#a5703a'); px(x + 2, y + 2, 1, 1, '#fff'); dots(l, (a, b) => px(x + 7 + a, y + 6 + b, 1, 1, '#140c2c')); if (t > hit && t < hit + .7) { const q = (t - hit) / .7, r = abs(cos(t * 18)) * 5 + 1; px(x + 9 - r, y - 14 - sin(q * P) * 26, r * 2, 11, '#d8ff2e'); px(x + 9 - r / 2, y - 12 - sin(q * P) * 26, r, 7, '#7bbf12'); } if (t > hit) say(l === 'A' ? 'BUY' : 'SELL', x + 9, 66, '#d8ff2e'); };
  blk(34 + 76 * 1.2 + 8, 'A', 1.2); blk(34 + 76 * 3.4 + 8, 'B', 3.4);
  const fx = 34 + 76 * 2.3 - cam; for (let i = 0; i < 7; i++) px(fx + i, 138 + i * 1.8 - 1, 14 - i * 2 > 0 ? 2 : 1, 14 - i * 1.8 + 1, '#ff5a3c'); px(fx - 2, 141, 18, 9, '#e8303a'); px(fx, 143, 14, 5, '#8c1020'); say('FEE', fx + 8, 142, '#fff', null);
  mini(442 - cam, 94);
  pup(wx - cam, 135 - 34 * (hop(1.2) + hop(2.3) + hop(3.4)) - (t > 5.3 ? abs(sin(t * 7)) * 5 : 0), floor(t * 10) % 2 && t < 5.1);
  for (let i = 0; i < 46; i++) px((rnd(i) * 330 + sin(t + i) * 8 - cam * .5 % 330 + 660) % 330, (rnd(i + 70) * 180 + t * (18 + rnd(i) * 22)) % 180, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#fff');
  px(0, 0, 320, 21, '#140c2c'); say('LOAN', 40, 3, '#9d8cff', null); say(t < .8 ? 'READY' : t < 5.1 ? 'OUT' : 'REPAID', 40, 12, t < 5.1 ? '#fff' : '#d8ff2e', null); say('GAS', 126, 3, '#9d8cff', null); say('PAID', 126, 12, '#fff', null); say('WORLD', 200, 3, '#9d8cff', null); say('4663-1', 200, 12, '#fff', null); say('BLOCK', 280, 3, '#9d8cff', null); say(`#${1000 + floor(t * 10)}`, 280, 12, '#fff', null);
  if (t < 1) { X.imageSmoothingEnabled = false; dots('FLASH PUP', (a, b) => { px(82 + a * 3, 38 + b * 3, 3, 3, '#140c2c'); }); dots('FLASH PUP', (a, b) => { px(80 + a * 3, 36 + b * 3, 3, 3, '#d8ff2e'); }); }
  if (t > 5.35) { px(24, 32, 272, 50, '#140c2c'); px(26, 34, 268, 46, '#fff'); px(27, 35, 266, 44, '#140c2c'); say('THANK YOU, PUP!', 160, 41, '#d8ff2e', null); const m = 'BUT OUR SANTA IS IN ANOTHER BLOCK.'; const n = floor((t - 5.8) * 32); if (n > 0) { const a = m.slice(0, 16), b = m.slice(17); say(a.slice(0, n).padEnd(16), 160, 53, '#fff', null); if (n > 16) say(b.slice(0, n - 16).padEnd(b.length), 160, 65, '#fff', null); } }
  X.imageSmoothingEnabled = false; X.drawImage(gc, 0, 0, W, H); X.imageSmoothingEnabled = true;
  X.fillStyle = 'rgba(0,0,0,.1)'; for (let y = 0; y < H; y += 6) X.fillRect(0, y, W, 2);
}

// 2. The jumper ------------------------------------------------------------------------------------------------------
const GW = 96, GH = 54, S = 20, WOOL = ['#b3161f', '#f6efdc', '#17713c', '#c8f02a', '#7d0d15', '#3b2316'], knit = Array.from({ length: GH }, () => new Uint8Array(GW));
{ const put = (x, y, c) => { if (knit[y]?.[x] !== undefined) knit[y][x] = c; }, word = (s, y, c) => { const o = floor((GW - s.length * 6 + 1) / 2); dots(s, (a, b) => put(o + a, y + b, c)); };
  for (let x = 0; x < GW; x++) { const z = abs(x % 8 - 4); put(x, z % 5, 1); put(x, (z % 5) + 1, 2); if (x % 4 === 0) { put(x, 22, 1); put(x + 2, 35, 1); } }
  word('UGLY SWEATER', 7, 1); word('PRETTY MATH', 15, 3); word('90% OF PROFIT', 38, 1); word('IS YOURS', 46, 3);
  const tree = (o) => { for (let k = 0; k < 9; k++) for (let a = -floor(k / 1.5 % 4 + k / 4); a <= floor(k / 1.5 % 4 + k / 4); a++) put(o + a, 24 + k, (a + k) % 4 ? 2 : 1); put(o, 33, 5); put(o, 34, 5); };
  const zap = (o) => [[2, 3], [1, 3], [1, 2], [0, 5], [0, 5], [3, 2], [2, 2], [2, 1], [1, 1]].forEach(([a, n], j) => { for (let k = 0; k < n; k++) put(o + a + k, 25 + j, 3); });
  for (const o of [7, 27, 68, 88]) tree(o); for (const o of [14, 35, 56, 76]) zap(o);
  for (let j = 0; j < 5; j++) for (let a = -j - 1; a <= j + 1; a++) put(48 + a, 24 + j, 2); for (let j = 29; j < 34; j++) for (let a = -4; a <= 4; a++) put(48 + a, j, 1); for (const a of [-3, -2, 1, 2]) { put(48 + a, 30, 5); put(48 + a, 31, 5); } put(48, 30, 5); put(48, 33, 0); put(48, 32, 0);
}
const wool = [...WOOL, '#ffffff'].map((c) => { const [k, g] = layer(S + 6, S + 10); g.translate(3, 3); for (const m of [-1, 1]) { g.save(); g.translate(S / 2 + m * S * .24, S * .55); g.rotate(-m * .5); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(1, 2, S * .27, S * .62, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, S * .25, S * .6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-2, -S * .4); g.lineTo(-1, S * .4); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.moveTo(2, -S * .4); g.lineTo(2.5, S * .4); g.stroke(); g.restore(); } return k; });
const [kc, K] = layer(W, H); let done = -1;
function jumper(t) {
  const n = floor((15 + 39 * sp(t, 0, 4.2)) * GW);
  if (n < done || done < 0) { K.fillStyle = '#4a070c'; K.fillRect(0, 0, W, H); done = 0; }
  for (let i = done; i < n; i++) { const y = floor(i / GW), x = i % GW; K.drawImage(wool[knit[y][x]], x * S - 3, y * S - 5); } done = n;
  box(X, 0, 0, W, H, '#e6cfa8'); for (let i = 0; i < 9; i++) box(X, 0, i * 124, W, 118, i % 2 ? '#c99a62' : '#c1905a');
  const row = min(GH, n / GW), z = 1 + .03 * sin(t * .8); X.save(); X.translate(W / 2, H / 2); X.scale(z, z); X.rotate(sin(t * 1.3) * .006); X.translate(-W / 2, -H / 2);
  X.drawImage(kc, 0, 0, W, floor(row) * S, 0, 0, W, floor(row) * S); if (row < GH) X.drawImage(kc, 0, floor(row) * S, (row % 1) * W, S, 0, floor(row) * S, (row % 1) * W, S);
  if (t > 4.3) for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (knit[y][x] === 3 && sin(t * 9 - x * .16) > .75) X.drawImage(wool[6], x * S - 3, y * S - 5);
  if (row < GH) { const y = floor(row) * S + 14, x = (row % 1) * W, w = sin(t * 40) * 14; X.shadowColor = 'rgba(0,0,0,.5)'; X.shadowBlur = 18; X.shadowOffsetY = 12; line(X, [[-40, y + 10], [W + 40, y + 10]], '#e9d9b4', 20); line(X, [[x, y + 6 + w], [x + 620, y + 330]], '#f3e6c6', 20); disc(X, x + 620, y + 330, 26, '#17713c'); X.shadowColor = 'transparent'; line(X, [[x, y], [x + 40, y + 120], [x - 60, y + 260], [x + 80, H + 40]], '#b3161f', 9); }
  X.restore(); const g = X.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,230,180,.16)'); g.addColorStop(1, 'rgba(0,0,0,.34)'); X.fillStyle = g; X.fillRect(0, 0, W, H);
}

// 3. The yule log ----------------------------------------------------------------------------------------------------
const [bc, B] = layer(W, H);
{ box(B, 0, 0, W, H, '#2a1712'); for (let y = 0; y < 18; y++) for (let x = -1; x < 14; x++) { const q = rnd(y * 31 + x); box(B, x * 150 + (y % 2) * 75, y * 62, 142, 54, `rgb(${112 + q * 46},${46 + q * 22},${34 + q * 14})`, 5); }
  B.shadowColor = '#000'; B.shadowBlur = 40; B.shadowOffsetY = 20; box(B, 60, 196, W - 120, 58, '#6a3d20', 8); box(B, 60, 196, W - 120, 14, '#8c5630', 6); B.shadowColor = 'transparent'; B.shadowOffsetY = 0;
  B.fillStyle = '#0c0504'; B.beginPath(); B.moveTo(430, H); B.lineTo(430, 520); B.quadraticCurveTo(W / 2, 340, W - 430, 520); B.lineTo(W - 430, H); B.fill(); B.strokeStyle = '#8d4632'; B.lineWidth = 34; B.stroke(); box(B, 0, 1010, W, 80, '#3d2418'); }
function hearth(t) {
  X.drawImage(bc, 0, 0); const fl = .82 + .1 * sin(t * 13) + .08 * sin(t * 23.7);
  X.save(); X.beginPath(); X.moveTo(447, H); X.lineTo(447, 532); X.quadraticCurveTo(W / 2, 362, W - 447, 532); X.lineTo(W - 447, H); X.clip();
  let g = X.createRadialGradient(W / 2, 900, 40, W / 2, 900, 620); g.addColorStop(0, `rgba(255,120,20,${.75 * fl})`); g.addColorStop(1, 'rgba(120,20,0,.05)'); X.fillStyle = g; X.fillRect(0, 0, W, H);
  X.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 230; i++) { const sd = rnd(i * 3), q = (t * (.55 + sd * .6) + rnd(i)) % 1, x = W / 2 + (rnd(i + 40) - .5) * 700 * (1 - q * .62) + sin(t * 5 + i + q * 6) * 26 * q, y = 985 - q * (330 + rnd(i + 80) * 300), r = (92 - q * 74) * (.6 + sd * .5); g = X.createRadialGradient(x, y, 0, x, y, r); const a = .34 * sin(P * min(1, q * 1.25)); g.addColorStop(0, `rgba(255,${190 - q * 130},${70 - q * 60},${max(0, a)})`); g.addColorStop(1, 'rgba(255,40,0,0)'); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }
  X.globalCompositeOperation = 'source-over';
  for (const [a, b] of [[640, 1010], [1280, 1010]]) line(X, [[a, b], [a, 930], [a - 26 * (a < 900 ? 1 : -1), 900]], '#1b1413', 20); line(X, [[600, 975], [1320, 975]], '#1b1413', 22);
  X.save(); X.translate(W / 2, 960); X.rotate(sin(t * 2) * .012); box(X, -150, -250, 300, 250, '#c41f22', 26); box(X, -150, -250, 60, 250, 'rgba(255,190,120,.25)', 26); box(X, -112, -302, 150, 34, '#c41f22', 14); box(X, -112, -280, 24, 44, '#c41f22'); box(X, 14, -280, 24, 44, '#c41f22'); poly(X, [[80, -250], [150, -330], [178, -308], [130, -236]], '#8f1418'); text(X, 'GAS', 0, -118, '700 104px PF', '#fff'); X.restore();
  for (let i = 0; i < 34; i++) { const q = (t * (.3 + rnd(i) * .5) + rnd(i + 6)) % 1; X.globalAlpha = 1 - q; disc(X, W / 2 + (rnd(i + 3) - .5) * 700 + sin(t * 3 + i) * 40, 960 - q * 560, 3.5, '#ffc05a'); } X.globalAlpha = 1; X.restore();
  g = X.createRadialGradient(W / 2, 880, 200, W / 2, 780, 1200); g.addColorStop(0, `rgba(255,140,40,${.24 * fl})`); g.addColorStop(1, 'rgba(10,0,10,.62)'); X.fillStyle = g; X.fillRect(0, 0, W, H);
  [['A', 200, '#c8242a'], ['B', 1500 + 220, '#1d7c42']].forEach(([s, x, c], i) => { X.save(); X.translate(x, 250); X.rotate(sin(t * 1.4 + i) * .05); poly(X, [[-62, 30], [62, 30], [62, 190], [130, 240], [112, 310], [-20, 310], [-62, 260]], c); box(X, -76, 0, 152, 58, '#fff6e4', 22); text(X, s, 0, 150, '700 84px PF', '#fff6e4'); X.restore(); });
  for (let i = 0; i < 33; i++) { const x = 70 + i * 56, y = 262 + sin(i * .9) * 14; disc(X, x, y, 9, ['#ffd24a', '#ff5a5a', '#8dff5a', '#7ac8ff'][i % 4]); if (floor(t * 2 + i) % 3 === 0) { X.globalAlpha = .4; disc(X, x, y, 20, '#ffe9a0'); X.globalAlpha = 1; } }
  X.shadowColor = 'rgba(0,0,0,.9)'; X.shadowBlur = 22;
  text(X, 'The Yule Log Channel', W / 2, 98, '700 92px Georgia', '#ffe9c4');
  const L = t < 2.8 ? 'tonight: gas' : t < 5.4 ? 'every transaction burns a little' : 'so bring some'; X.globalAlpha = t < 2.8 ? 1 : t < 5.4 ? sp(t, 2.8, 3.2) : sp(t, 5.4, 5.8); text(X, L, W / 2, 420, 'italic 700 72px Georgia', '#ffd98a'); X.globalAlpha = 1; X.shadowColor = 'transparent'; X.shadowBlur = 0;
  box(X, 1560, 960, 300, 62, 'rgba(0,0,0,.6)', 10); disc(X, 1596, 991, 11, floor(t * 1.5) % 2 ? '#ff4040' : '#702020'); text(X, 'ponflash.com', 1622, 992, '700 30px PF', '#ffe9c4', 'left');
}

// 4. The advent calendar ---------------------------------------------------------------------------------------------
const [ac, A] = layer(W, H), CX = 8, CY = 3, DX = 214, DY = 236, OX = (W - CX * DX) / 2, OY = 292;
{ const g = A.createLinearGradient(0, OY, 0, H); g.addColorStop(0, '#0d2f5e'); g.addColorStop(1, '#2f77a8'); A.fillStyle = g; A.fillRect(0, 0, W, H); for (let i = 0; i < 130; i++) disc(A, rnd(i) * W, OY + rnd(i + 500) * 760, 2 + rnd(i + 3) * 5, '#fff'); A.fillStyle = '#fff'; A.beginPath(); A.ellipse(500, 1080, 900, 190, 0, 0, 7); A.ellipse(1500, 1100, 900, 210, 0, 0, 7); A.fill();
  for (const [x, s] of [[210, 1], [1130, .8], [1760, 1.05]]) { box(A, x - 14, 890, 28, 60, '#6b3a1c'); for (let i = 0; i < 3; i++) poly(A, [[x, 560 + i * 90 + (1 - s) * 120], [x - (90 + i * 36) * s, 720 + i * 92], [x + (90 + i * 36) * s, 720 + i * 92]], ['#2ea05c', '#238a4c', '#19723d'][i]); }
  house(A, 640, 985, 1.85, .4); bolt(A, 1440, 610, 300, '#0b2447'); bolt(A, 1428, 598, 300, '#d8ff2e'); }
const ORD = [7, 18, 2, 23, 12, 5, 20, 9, 15, 1, 21, 10, 4, 17, 24, 6, 11, 22, 8, 14, 3, 19, 13, 16];
function advent(t) {
  box(X, 0, 0, W, H, '#c5202b'); for (let i = 0; i < 40; i++) { X.globalAlpha = .12; bolt(X, (i % 10) * 210 + (floor(i / 10) % 2) * 105, floor(i / 10) * 300 + 60, 46, '#fff'); } X.globalAlpha = 1;
  const wh = t > 3.3 ? 1 - sp(t, 3.3, 3.9) : 0, z = 1 + .02 * wh * sin(t * 60);
  X.save(); X.translate(W / 2, H / 2); X.scale(z, z); X.translate(-W / 2, -H / 2); box(X, OX - 22, OY - 22, CX * DX + 44, CY * DY + 44, '#fff3da', 18);
  ORD.forEach((n, i) => { const cx = i % CX, cy = floor(i / CX), x = OX + cx * DX + 6, y = OY + cy * DY + 6, w = DX - 12, h = DY - 12, at = n === 1 ? .7 : n === 2 ? 1.7 : 3.35 + (cx + cy) * .055, k = t < at ? 0 : back(sp(t, at, at + (n < 3 ? .55 : .4)));
    X.drawImage(ac, x, y, w, h, x, y, w, h); X.strokeStyle = 'rgba(0,0,0,.3)'; X.lineWidth = 4; X.strokeRect(x, y, w, h);
    const s = cos(k * P * .62); X.save(); X.translate(x, y); if (s >= 0) { X.transform(s, -.22 * sin(k * P * .62), 0, 1, 0, 0); box(X, 0, 0, w, h, ['#1f7a45', '#fff3da', '#e23a44', '#f2b632'][(cx + cy * 3 + floor(n / 7)) % 4]); X.strokeStyle = 'rgba(0,0,0,.25)'; X.setLineDash([10, 8]); X.strokeRect(6, 6, w - 12, h - 12); X.setLineDash([]); text(X, n, w / 2, h / 2 + 6, '700 104px Futura, PF', (cx + cy * 3 + floor(n / 7)) % 4 === 1 ? '#c5202b' : '#fff'); } else { X.globalAlpha = .96 * (1 - sp(k, .8, 1) * (n < 3 && t < 3.3 ? 0 : 1)); X.transform(s, -.2, 0, 1, 0, 0); box(X, 0, 0, w, h, '#e9d9b8'); } X.restore(); X.globalAlpha = 1; });
  X.restore();
  if (t < 3.3) { text(X, 'Their advent calendar: 24 days.', W / 2, 140, '700 96px Futura, PF', '#fff3da'); if (t > 1.7) text(X, t < 2.5 ? 'day 2 …' : 'day 2. still day 2.', W / 2, 232, 'italic 44px Futura, PF', '#ffd0a0'); }
  else { const s = back(sp(t, 3.3, 3.7)); X.save(); X.translate(W / 2, 140); X.scale(s, s); text(X, 'Ours: one transaction.', 0, 0, '700 118px Futura, PF', '#d8ff2e'); X.restore(); if (t > 4.6) { X.globalAlpha = sp(t, 4.6, 5); text(X, 'every step opens together, or none of them do', W / 2, 232, '44px Futura, PF', '#fff3da'); X.globalAlpha = 1; } }
  if (wh) { X.fillStyle = `rgba(255,255,230,${wh * .75})`; X.fillRect(0, 0, W, H); }
}

// 5. The karaoke night -----------------------------------------------------------------------------------------------
const SONG = [[['On ', .5], ['the ', .5], ['first ', 1], ['night ', .5], ['of ', .5], ['Christ', 1], ['mas', .5]], [['my ', .5], ['con', .5], ['tract ', .5], ['gave ', .5], ['to ', .5], ['me', 1.5]], [['a ', .5], ['loan ', .5], ['al', .5], ['read', .5], ['y ', 1], ['re', .5], ['paid', 2]]], BEAT = .42, T0 = .5;
let at = T0; const LY = SONG.map((l) => l.map(([s, b]) => { const o = { s, a: at, b: at + b * BEAT }; at += b * BEAT; return o; }));
function karaoke(t) {
  let g = X.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2b0a5e'); g.addColorStop(.5, '#a01878'); g.addColorStop(1, '#ff7a3c'); X.fillStyle = g; X.fillRect(0, 0, W, H);
  const bt = (t - T0) / BEAT, pulse = max(0, 1 - ((bt % 1) + 1) % 1);
  X.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = P / 2 + sin(t * .9 + i * 1.7) * .9; X.globalAlpha = .09 + .05 * pulse; poly(X, [[960, 150], [960 + cos(a - .07) * 1700, 150 + sin(a - .07) * 1700], [960 + cos(a + .07) * 1700, 150 + sin(a + .07) * 1700]], ['#5af', '#f5a', '#af5', '#fd5'][i % 4]); }
  for (let i = 0; i < 40; i++) { X.globalAlpha = .1 + .12 * abs(sin(t * 2 + i)); disc(X, rnd(i) * W, (rnd(i + 60) * H - t * 40 + H * 2) % H, 16 + rnd(i + 7) * 44, ['#ffd24a', '#ff6ad0', '#6af0ff'][i % 3]); } X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  line(X, [[960, 0], [960, 60]], '#ddd', 5); disc(X, 960, 150, 96, '#7c86a8'); X.save(); X.beginPath(); X.arc(960, 150, 96, 0, 7); X.clip(); for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) box(X, 864 + ((x * 22 + t * 40) % 286) - 24, 54 + y * 22, 19, 19, `hsl(${rnd(x * 7 + y + floor(t * 5)) * 360},80%,${60 + rnd(x + y * 9 + floor(t * 6)) * 35}%)`); X.restore();
  const F1 = '700 104px "Arial Rounded MT Bold", Futura, PF', end = t > 6.75;
  if (!end) LY.forEach((l, i) => { const y = 440 + i * 190, now = t >= l[0].a - .25; X.font = F1; X.textAlign = 'left'; X.textBaseline = 'middle'; const w = X.measureText(l.map((o) => o.s).join('')).width; let x = (W - w) / 2; X.globalAlpha = now || i === 0 ? 1 : .55;
    for (const o of l) { const ww = X.measureText(o.s).width, k = sp(t, o.a, o.b); X.lineJoin = 'round'; X.strokeStyle = '#1c0638'; X.lineWidth = 22; X.strokeText(o.s, x, y); X.fillStyle = '#fff'; X.fillText(o.s, x, y); if (k > 0) { X.save(); X.beginPath(); X.rect(x - 4, y - 90, (ww + 8) * k, 180); X.clip(); X.strokeStyle = '#0c5a2c'; X.strokeText(o.s, x, y); X.fillStyle = '#d8ff2e'; X.fillText(o.s, x, y); X.restore(); }
      if (t >= o.a && t < o.b || (o === LY[0][0] && t < o.a)) { const q = t < o.a ? 0 : k, bx = x + ww * (t < o.a ? .3 : .3 + q * .6), by = y - 112 - abs(sin(q * P)) * 46; X.save(); X.translate(bx, by); X.scale(5.4, 5.4); X.imageSmoothingEnabled = false; PUP.slice(0, 9).forEach((r, j) => [...r].forEach((c, a) => { if (CO[c] && a > 3) { X.fillStyle = CO[c]; X.fillRect(a - 9, j - 8, 1.05, 1.05); } })); X.restore(); }
      x += ww; } X.globalAlpha = 1; });
  else { const s = back(sp(t, 6.75, 7.1)); X.save(); X.translate(W / 2, 560); X.scale(s, s); X.lineJoin = 'round'; for (const [a, y, f, c] of [['SCORE: 90', -70, '700 210px "Arial Rounded MT Bold", Futura, PF', '#d8ff2e'], ['the other 10 is our cut of the profit', 120, '700 66px "Arial Rounded MT Bold", Futura, PF', '#fff']]) { X.font = f; X.textAlign = 'center'; X.textBaseline = 'middle'; X.strokeStyle = '#1c0638'; X.lineWidth = 26; X.strokeText(a, 0, y); X.fillStyle = c; X.fillText(a, 0, y); } X.restore(); for (let i = 0; i < 120; i++) { const q = t - 6.75; X.save(); X.translate(960 + (rnd(i) - .5) * 2600 * min(1, q * 1.6), 300 + rnd(i + 9) * 300 - 500 * q + 1100 * q * q); X.rotate(t * 6 + i); box(X, -12, -6, 24, 12, ['#d8ff2e', '#ff5a9a', '#6af0ff', '#fff'][i % 4]); X.restore(); } }
  text(X, '♪ PONFLASH KARAOKE', 60, 60, '700 38px PF', '#fff', 'left'); text(X, 'KEY: PRIVATE', W - 60, 60, '700 38px PF', '#ffd24a', 'right');
  house(X, 1770, 1070, .8, t * 7); house(X, 150, 1070, .8, t * 7 + 1, { flip: true });
}

const FILMS = [silent, game, jumper, hearth, advent, karaoke];
window.seek = (t) => { const k = min(5, floor(t / D)); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; FILMS[k](t - k * D); };
await document.fonts.load('700 40px PF'); seek(0); window.ready = true;
