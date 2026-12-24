// Six New Year shorts of eight seconds: a departures board, a notebook, a setup wizard, a newspaper, a poster and fireworks.
import { X, W, H, P, sin, cos, floor, min, max, abs, cl, sp, io, back, rnd, layer, text, box, poly, disc, line, bolt, dots, house, PUP, CO } from './draw.js';
const D = 8, LIME = '#d8ff2e'; CO.R = '#ff5a9a'; // a party hat now
const pup = (g, x, y, s, legs = true) => { PUP.forEach((r, j) => [...r].forEach((c, i) => { if (CO[c]) { g.fillStyle = CO[c]; g.fillRect(x + i * s, y + j * s, s + .6, s + .6); } })); if (legs) for (const a of [3, 6, 9, 11]) { g.fillStyle = '#8a4b22'; g.fillRect(x + a * s, y + 12 * s, s * 1.6, s * 2.4); } };

// 0. The departures board --------------------------------------------------------------------------------------------
const CO_ = 28, RW = 6, CWd = 64, CHt = 118, BX = (W - CO_ * CWd) / 2, BY = 262, ABC = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-,.';
const pad = (s) => s.padEnd(CO_).slice(0, CO_), mid = (s) => pad(' '.repeat(floor((CO_ - s.length) / 2)) + s);
const BOARD = [[0, ['23:56 THE GYM       CANCELED', '23:57 EARLY NIGHTS   DELAYED', '23:58 INBOX ZERO     NO CREW', '23:59 2026          DEPARTED', '00:00 2027   G4663  BOARDING', '']], [2.5, ['23:56 THE GYM       CANCELED', '23:57 EARLY NIGHTS  CANCELED', '23:58 INBOX ZERO     NO CREW', '23:59 2026          DEPARTED', '00:00 2027   G4663 LAST CALL', '']], [4.7, ['', 'HAPPY NEW YEAR', '2027', 'ALL STOPS', 'IN ONE TRANSACTION', '']]].map(([t, r], i) => [t, r.map(i === 2 ? mid : pad)]);
function flap(ch, x, y, c) { box(X, x + 2, y, CWd - 4, CHt - 10, '#17191d', 7); if (ch !== ' ') text(X, ch, x + CWd / 2, y + CHt / 2 - 2, '700 78px PF', c); }
function board(t) {
  box(X, 0, 0, W, H, '#2b2e34'); let g = X.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a3e46'); g.addColorStop(1, '#16181c'); X.fillStyle = g; X.fillRect(0, 0, W, H);
  box(X, 40, 56, W - 80, 960, '#0b0c0e', 22); box(X, 40, 56, W - 80, 150, '#ffd21f', 22); text(X, 'Departures', 100, 134, '700 92px Helvetica Neue, Arial', '#111', 'left'); text(X, '出发', 640, 136, '700 74px PingFang SC, Arial', '#111', 'left');
  const s = 57 + t * .375; text(X, `23:59:${String(floor(min(59.9, s))).padStart(2, '0')}`, W - 100, 134, '700 84px PF', '#111', 'right');
  if (t > 4.7) { box(X, W - 520, 70, 460, 122, '#ffd21f'); text(X, '00:00:00', W - 100, 134, '700 84px PF', '#111', 'right'); }
  const k = t < 2.5 ? 0 : t < 4.7 ? 1 : 2, now = BOARD[k], was = BOARD[max(0, k - 1)];
  for (let r = 0; r < RW; r++) for (let c = 0; c < CO_; c++) {
    const a = was[1][r][c], b = now[1][r][c], x = BX + c * CWd, y = BY + r * CHt, st = now[0] + (k === 2 ? (c * .022 + r * .09 + rnd(c * 7 + r) * .15) : rnd(c) * .2), dur = .35 + rnd(r * 31 + c) * (k === 2 ? .7 : .35);
    const col = (ch) => (k === 2 ? (r === 2 ? LIME : r > 2 ? '#fff' : '#ffd21f') : r === 4 ? LIME : c > 18 ? (r === 3 ? '#8a8f98' : '#ff7a5a') : '#f4f1e6');
    if (k === 0 || a === b || t > st + dur) flap(b, x, y, col(b)); else if (t < st) flap(a, x, y, k === 2 ? (r === 4 ? LIME : '#f4f1e6') : col(a));
    else { const q = (t - st) * 16, n = floor(q), f = q - n, ch = ABC[floor(rnd(n + c * 9 + r * 77) * ABC.length)], nx = ABC[floor(rnd(n + 1 + c * 9 + r * 77) * ABC.length)]; flap(nx, x, y, col(b)); X.save(); X.beginPath(); X.rect(x, y + CHt / 2 - 5, CWd, CHt / 2); X.clip(); flap(ch, x, y, col(b)); X.restore(); X.save(); X.translate(0, y + CHt / 2 - 5); X.scale(1, abs(1 - 2 * f)); X.translate(0, -(y + CHt / 2 - 5)); X.beginPath(); X.rect(x, f < .5 ? y : y + CHt / 2 - 5, CWd, CHt / 2 - 5); X.clip(); flap(f < .5 ? ch : nx, x, y, col(b)); X.restore(); }
    box(X, x + 2, y + CHt / 2 - 6, CWd - 4, 3, '#000');
  }
  text(X, k === 2 ? 'ponflash.com' : 'Passengers without gas will not be boarded', W / 2, 990, '700 34px Helvetica Neue, Arial', '#c9ccd2');
}

// 1. The notebook ----------------------------------------------------------------------------------------------------
const HAND = '"Bradley Hand", "Noteworthy", cursive';
function notebook(t) {
  const f = floor(t * 9), jx = (rnd(f) - .5) * 4, jy = (rnd(f + 50) - .5) * 4; box(X, 0, 0, W, H, '#3f6f8f'); for (let i = 0; i < 30; i++) box(X, 0, i * 40, W, 2, 'rgba(255,255,255,.05)');
  X.save(); X.translate(W / 2 + jx, H / 2 + jy); X.rotate(-.018 + (rnd(f + 9) - .5) * .004); X.translate(-W / 2, -H / 2); X.shadowColor = 'rgba(0,0,0,.45)'; X.shadowBlur = 40; X.shadowOffsetY = 20; box(X, 130, -60, 1660, 1220, '#fdf8e8', 14); X.shadowColor = 'transparent';
  for (let y = 150; y < 1150; y += 92) box(X, 130, y, 1660, 3, '#b8d4e6'); box(X, 330, -60, 4, 1220, '#f0a0a0'); for (let i = 0; i < 6; i++) disc(X, 215, 90 + i * 190, 24, '#3f6f8f');
  const pen = (s, x, y, size, c, a, b) => { const k = a < 0 ? 1 : sp(t, a, b); if (k <= 0) return; X.save(); X.font = `700 ${size}px ${HAND}`; const w = X.measureText(s).width; X.beginPath(); X.rect(x - 20, y - size, (w + 40) * k, size * 2); X.clip(); text(X, s, x, y, `700 ${size}px ${HAND}`, c, 'left'); X.restore(); return w; };
  const scr = (x, y, w, a) => { const k = sp(t, a, a + .3); if (k > 0) line(X, Array.from({ length: 14 }, (_, i) => [x - 16 + (w + 32) * k * i / 13, y + sin(i * 2.3 + f) * 9]), '#d23b3b', 9); };
  pen('2027 resolutions', 400, 108, 124, '#1d3a8a', -1);
  const w1 = pen('go to the gym', 460, 282, 84, '#33384a', .3, .8), w2 = pen('wake up at 5 am', 460, 374, 84, '#33384a', 1, 1.5);
  if (w1) scr(460, 286, w1, 1.75); if (w2) scr(460, 378, w2, 2.15);
  [['borrow', 3.1], ['buy where it is cheap', 3.5], ['sell where it is not', 3.9], ['pay it all back', 4.3]].forEach(([s, a], i) => { const y = 484 + i * 92; pen(s, 540, y, 86, '#1f7a3d', a, a + .4); if (t > a) X.strokeStyle = '#1f7a3d', X.lineWidth = 7, X.strokeRect(450, y - 34 + (rnd(f + i) * 3), 54, 54); const k = sp(t, 4.8 + i * .16, 4.95 + i * .16); if (k > 0) line(X, k < .5 ? [[458, y - 8], [458 + 40 * k, y - 8 + 48 * k]] : [[458, y - 8], [478, y + 16], [478 + 104 * (k - .5), y + 16 - 144 * (k - .5)]], '#e0457b', 13); });
  if (t > 5.6) { pen('done. all in one transaction.', 440, 912, 104, '#1d3a8a', 5.6, 6.3); const k = sp(t, 6.3, 6.7); if (k > 0) line(X, Array.from({ length: 20 }, (_, i) => [440 + 1200 * k * i / 19, 990 + sin(i * 1.1) * 8]), '#e0457b', 8); }
  house(X, 1590, 480 + (t > 4.8 ? -abs(sin(t * 9)) * 40 : 0), 1.02, t > 4.8 ? t * 14 : 0, { ink: '#1d3a8a', wall: '#dff3e4', roof: '#7cc795', body: '#7cc795', hat: '#ff7aa8' });
  if (t > 5.1) pup(X, 1480, 600 - abs(sin(t * 8)) * 36, 12);
  X.restore();
}

// 2. The setup wizard ------------------------------------------------------------------------------------------------
const UI = 'Tahoma, Geneva, sans-serif', bev = (x, y, w, h, up = true, c = '#c3c3c3') => { box(X, x, y, w, h, up ? '#fff' : '#6d6d6d'); box(X, x + 4, y + 4, w - 4, h - 4, up ? '#5a5a5a' : '#fff'); box(X, x + 4, y + 4, w - 8, h - 8, c); };
const win = (x, y, w, h, title) => { box(X, x + 14, y + 14, w, h, 'rgba(0,0,0,.35)'); bev(x, y, w, h); const g = X.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#0a5c2c'); g.addColorStop(1, '#7fd03a'); X.fillStyle = g; X.fillRect(x + 8, y + 8, w - 16, 56); text(X, title, x + 26, y + 37, `700 34px ${UI}`, '#fff', 'left'); bev(x + w - 60, y + 15, 44, 42); text(X, '×', x + w - 38, y + 35, `700 40px ${UI}`, '#000'); };
const btn = (x, y, s, down) => { bev(x, y, 220, 68, !down); text(X, s, x + 110 + (down ? 3 : 0), y + 35 + (down ? 3 : 0), `34px ${UI}`, '#000'); };
function setup(t) {
  box(X, 0, 0, W, H, '#1c7f7a');
  [['2026', '#ffd24a'], ['gas.sys', '#ff7a5a'], ['pons.api', LIME], ['nap.exe', '#9ad0ff']].forEach(([s, c], i) => { const y = 60 + i * 210; box(X, 74, y, 92, 104, '#000'); box(X, 78, y + 4, 84, 96, '#fff'); poly(X, [[134, y + 4], [162, y + 32], [134, y + 32]], '#aaa'); bolt(X, 118, y + 62, 32, c); text(X, s, 120, y + 134, `30px ${UI}`, '#fff'); });
  pup(X, 1690, 800 - abs(sin(t * 6)) * (t > 5.9 ? 60 : 0), 11);
  bev(0, 1008, W, 72); bev(12, 1016, 190, 56); bolt(X, 46, 1044, 20, '#0a5c2c'); text(X, 'Start', 124, 1045, `700 34px ${UI}`, '#000'); bev(W - 220, 1016, 208, 56, false); text(X, t < 5.9 ? '11:59 PM' : '12:00 AM', W - 116, 1045, `32px ${UI}`, '#000');
  const p = t < 2.6 ? .08 + .62 * io(sp(t, 0, 2.5)) : t < 4.25 ? .7 : .7 + .3 * io(sp(t, 4.25, 5.8)), x = 360, y = 130;
  win(x, y, 1240, 640, '2027 Setup'); box(X, x + 40, y + 100, 330, 400, '#0a5c2c'); house(X, x + 205, y + 478, 1.02, t < 5.9 ? 0 : t * 12, { hat: '#ff5a9a' });
  if (t < 5.9) {
    text(X, 'Installing 2027', x + 420, y + 150, `700 66px ${UI}`, '#000', 'left'); const L = ['fireworks.dll', 'calendar_new.sys', 'hope.dat (optional)', 'pons.api ... found!']; text(X, t < 4.25 ? 'Copying ' + L[min(3, floor(t / .65))] : 'Removing 2026 ...', x + 420, y + 250, `42px ${UI}`, '#222', 'left');
    bev(x + 420, y + 320, 770, 84, false, '#fff'); for (let i = 0; i < floor(p * 24); i++) box(X, x + 432 + i * 31.2, y + 332, 25, 60, '#1f9a4c'); text(X, `${floor(p * 100)}%`, x + 420, y + 455, `42px ${UI}`, '#000', 'left'); text(X, 'All steps finish, or none of them do.', x + 420, y + 505, `italic 34px ${UI}`, '#444', 'left'); btn(x + 970, y + 540, 'Cancel');
  } else { text(X, 'Happy New Year!', x + 420, y + 150, `700 80px ${UI}`, '#0a5c2c', 'left'); ['2027 was installed', 'in one transaction.', 'Gas not included.'].forEach((s, i) => text(X, s, x + 420, y + 270 + i * 76, `52px ${UI}`, '#000', 'left')); btn(x + 970, y + 540, 'Finish'); }
  const cx = t < 2.9 ? 1240 : 1240 - 172 * io(sp(t, 2.9, 3.9)), cy = t < 2.9 ? 560 : 560 + 142 * io(sp(t, 2.9, 3.9));
  if (t > 2.6 && t < 4.25) { const q = 560, r = 400; win(q, r, 860, 380, 'Setup'); disc(X, q + 105, r + 165, 52, '#e02020'); line(X, [[q + 84, r + 144], [q + 126, r + 186]], '#fff', 13); line(X, [[q + 126, r + 144], [q + 84, r + 186]], '#fff', 13); text(X, '2026 is still in use', q + 190, r + 140, `44px ${UI}`, '#000', 'left'); text(X, 'by another transaction.', q + 190, r + 196, `44px ${UI}`, '#000', 'left'); btn(q + 180, r + 278, 'Revert'); btn(q + 440, r + 278, 'Wait', t > 4.02); }
  X.save(); X.translate(t < 5.9 ? cx : 1068, t < 5.9 ? cy : 702); X.scale(2.4, 2.4); poly(X, [[0, 0], [0, 25], [6, 19], [10, 28], [15, 26], [11, 17], [19, 17]], '#000'); poly(X, [[2, 5], [2, 20], [6.5, 15.5], [11, 25], [12.6, 24.2], [8.4, 15], [14.5, 15]], '#fff'); X.restore();
  if (t > 5.9) for (let i = 0; i < 90; i++) { const q = t - 5.9; box(X, 960 + (rnd(i) - .5) * 2300 * min(1, q * 1.3 + .1), 500 - (rnd(i + 5) * 900) * q + 700 * q * q, 20, 20, [LIME, '#ff5a9a', '#ffd24a', '#fff'][i % 4]); }
}

// 3. The newspaper ---------------------------------------------------------------------------------------------------
const NW = 1500, NH = 1980, [nc, N] = layer(NW, NH), SER = 'Georgia, serif';
{ box(N, 0, 0, NW, NH, '#efe6d0'); for (let i = 0; i < 9000; i++) box(N, rnd(i) * NW, rnd(i + 9999) * NH, 2, 2, i % 2 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.3)');
  const T = (s, x, y, f, a = 'center') => text(N, s, x, y, f, '#1b1712', a), rule = (y, h) => box(N, 60, y, NW - 120, h, '#1b1712');
  T('The Daily Block', NW / 2, 130, `700 168px "Old English Text MT", "Luminari", ${SER}`); rule(236, 6); T('Thursday, 31 December 2026', 70, 268, `32px ${SER}`, 'left'); T('Price: a little gas', NW - 70, 268, `32px ${SER}`, 'right'); rule(296, 3);
  T('OLD YEAR', NW / 2, 410, `900 206px ${SER}`); T('REPAID IN FULL', NW / 2, 590, `900 162px ${SER}`); T('Lender unharmed. Fireworks to follow at midnight.', NW / 2, 716, `italic 50px ${SER}`); rule(764, 3);
  const greek = (x, y, w, n) => { for (let i = 0; i < n; i++) box(N, x, y + i * 24, w * (i % 7 === 6 ? .5 + rnd(i + x) * .3 : .95 + rnd(i + x) * .05), 9, 'rgba(27,23,18,.5)'); };
  const [pc, Q] = layer(840, 620); let g = Q.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, '#666'); g.addColorStop(1, '#ddd'); Q.fillStyle = g; Q.fillRect(0, 0, 840, 620); for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * P, r = 60 + (i % 2) * 40; line(Q, [[90 + k * 170 + cos(a) * 20, 110 + (k % 2) * 80 + sin(a) * 20], [90 + k * 170 + cos(a) * r, 110 + (k % 2) * 80 + sin(a) * r]], '#fff', 4); } house(Q, 360, 600, 1.7, .5, { wall: '#eee', roof: '#555', body: '#777', hat: '#333', ink: '#111' }); Q.filter = 'grayscale(1)'; pup(Q, 560, 400, 14);
  const im = Q.getImageData(0, 0, 840, 620).data; box(N, 60, 800, 840, 620, '#f4edda'); for (let y = 0; y < 620; y += 7) for (let x = 0; x < 840; x += 7) { const i = (y * 840 + x) * 4, d = 1 - (im[i] * .3 + im[i + 1] * .6 + im[i + 2] * .1) / 255; disc(N, 63 + x, 803 + y, 5 * Math.sqrt(d), '#1b1712'); } N.strokeStyle = '#1b1712'; N.lineWidth = 4; N.strokeRect(60, 800, 840, 620);
  T('The house and its dog, shortly after nobody lost the loan.', 480, 1450, `italic 31px ${SER}`); greek(60, 1490, 400, 19); greek(500, 1490, 400, 19);
  T('WEATHER', 1190, 830, `700 48px ${SER}`); T('Gas, light, all night', 1190, 884, `italic 40px ${SER}`); box(N, 950, 920, 480, 3, '#1b1712'); T('SPORT', 1190, 964, `700 48px ${SER}`); T('Dog 1, Ball 0', 1190, 1018, `italic 40px ${SER}`); box(N, 950, 1054, 480, 3, '#1b1712'); greek(950, 1080, 480, 14);
  N.lineWidth = 7; N.strokeRect(950, 1440, 480, 470); T('CORRECTION', 1190, 1500, `900 60px ${SER}`); ['We reported there', 'was free money.', 'There is not.', 'There is gas, a fee', 'on profit, and a', 'very good dog.'].forEach((s, i) => T(s, 1190, 1570 + i * 56, `42px ${SER}`)); }
function paper(t) {
  box(X, 0, 0, W, H, '#7a1f2b'); X.save(); X.translate(W / 2, H / 2); for (let i = 0; i < 24; i++) { X.rotate(P / 12); poly(X, [[0, 0], [1500, -98], [1500, 98]], i % 2 ? '#8d2836' : '#7a1f2b'); } X.rotate(t * .1); X.restore();
  const k = sp(t, 0, 1.3), z0 = .46 + .24 * io(k), rot = (1 - io(k)) * -P * 4 + .03; let cx = 750, cy = 640, z = z0, r = rot;
  if (t > 3) { const q = io(sp(t, 3, 3.8)) - io(sp(t, 5.4, 6)); cx += (1190 - 750) * q; cy += (1680 - 640) * q; z = .7 + 1.05 * q; r = .03 - .05 * q; }
  X.save(); X.translate(W / 2, H / 2); X.scale(z, z); X.rotate(r); X.shadowColor = 'rgba(0,0,0,.6)'; X.shadowBlur = 50; X.shadowOffsetY = 26; X.drawImage(nc, -cx, -cy); X.restore();
  if (t > 6.05) { const s = 1 + 2.2 * (1 - sp(t, 6.05, 6.2)); X.save(); X.translate(W / 2, H / 2 + 20); X.rotate(-.12); X.scale(s, s); X.globalAlpha = sp(t, 6.05, 6.15); X.shadowColor = 'rgba(0,0,0,.4)'; X.shadowBlur = 30; box(X, -640, -170, 1280, 340, '#17713c', 24); X.shadowColor = 'transparent'; X.strokeStyle = '#fff'; X.lineWidth = 10; X.strokeRect(-610, -142, 1220, 284); text(X, 'HAPPY 2027', 0, -34, `900 176px ${SER}`, '#fff'); text(X, 'ponflash.com', 0, 88, '700 58px PF', LIME); X.restore(); }
}

// 4. The poster ------------------------------------------------------------------------------------------------------
const FU = 'Futura, "Avenir Next", sans-serif';
function poster(t) {
  const S = [[0, '#ff4f2e', '#fff3da'], [1.5, '#17713c', LIME], [2.75, '#ffc72e', '#3b1f12'], [4, '#2a2ad8', '#ffd9f0'], [5.25, '#f7a8c8', '#7a1230'], [6.5, '#0d0d0d', LIME]], i = S.findLastIndex((s) => t >= s[0]), [a, bg, fg] = S[i], u = t - a, pb = i ? S[i - 1][1] : bg, w = io(sp(u, 0, .28)), b = max(0, 1 - ((t * 2) % 1) * 3);
  box(X, 0, 0, W, H, pb); X.save(); X.beginPath(); if (i % 2) X.rect(0, 0, W * w, H); else if (i) X.arc(W / 2, H / 2, 1150 * w, 0, 7); else X.rect(0, 0, W, H); X.clip(); box(X, 0, 0, W, H, bg);
  const e = back(sp(u, .1, .5));
  if (i === 0) { const m = 1 - sp(u, 1.2, 1.5) * .0; for (let k = 0; k < 7; k++) { X.strokeStyle = k % 2 ? '#ffb08a' : fg; X.lineWidth = 26; X.beginPath(); X.arc(1650, 800, 90 + k * 78 + b * 20, P * .9 + t * (k % 2 ? 1 : -1), P * 2.1 + t * (k % 2 ? 1 : -1)); X.stroke(); } text(X, 'Our 2026', 110, 330, `700 ${225 * m}px ${FU}`, fg, 'left'); text(X, 'in very small', 118, 560, `700 130px ${FU}`, '#3b0f06', 'left'); text(X, 'numbers', 118, 720, `700 130px ${FU}`, '#3b0f06', 'left'); }
  else if (i < 5) { const [n, s] = [, ['1', 'house'], ['1', 'dog'], ['1', 'API to build on'], ['0', 'naps']][i]; X.save(); X.translate(430, 540); X.scale(e, e); X.rotate((1 - e) * -.6); text(X, n, 0, 30, `700 ${1050 + b * 40}px ${FU}`, fg); X.restore(); text(X, s, 800, i === 3 ? 860 : 880, `700 ${s.length > 8 ? 130 : 210}px ${FU}`, fg, 'left');
    if (i === 1) house(X, 1330, 720, 1.95, u * 12, { hat: '#ff5a9a' }); if (i === 2) pup(X, 1050, 160 - abs(sin(u * 9)) * 50, 38); if (i === 3) for (let k = 0; k < 5; k++) { const q = sp(u, .15 + k * .09, .4 + k * .09); box(X, 800, 150 + k * 122, (900 - k * 120) * io(q), 88, k % 2 ? '#ffd9f0' : LIME, 44); disc(X, 800 + (900 - k * 120) * io(q) - 44, 194 + k * 122, 30, bg); } if (i === 4) { for (let k = 0; k < 4; k++) text(X, 'z', 900 + k * 220, 600 - k * 120 - ((u * 120) % 60), `700 ${180 + k * 70}px ${FU}`, '#fff'); line(X, [[840, 680], [840 + 960 * sp(u, .45, .7), 680 - 560 * sp(u, .45, .7)]], fg, 34); } }
  else { X.save(); X.translate(W / 2, 430); X.scale(e, e); text(X, '2027', 0, 0, `700 ${640 + b * 26}px ${FU}`, fg); X.restore(); text(X, 'same house, faster dog', W / 2, 850, `700 ${120 * min(1, sp(u, .3, .5) + .001)}px ${FU}`, '#fff'); text(X, 'ponflash.com', W / 2, 985, '700 48px PF', '#8a8a8a'); }
  X.restore();
}

// 5. The fireworks ---------------------------------------------------------------------------------------------------
const shape = (paint, step) => { const [c, g] = layer(900, 420); paint(g); const d = g.getImageData(0, 0, 900, 420).data, o = []; for (let y = 0; y < 420; y += step) for (let x = 0; x < 900; x += step) { const i = (y * 900 + x) * 4; if (d[i + 3] > 128) o.push([x - 450, y - 210, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`]); } return o; };
const word = (s, c) => shape((g) => text(g, s, 450, 225, `700 400px ${FU}`, c), 13), BOOM = [[.15, 960, 380, .95, word('3', '#ff6a5a')], [1.2, 960, 380, .95, word('2', '#ffd24a')], [2.25, 960, 380, .95, word('1', '#6af0ff')], [3.5, 960, 330, 1.34, word('2027', LIME)], [4.95, 170, 520, .8, shape((g) => bolt(g, 450, 210, 190, '#ffe95a'), 16)], [5.4, 1735, 540, .62, shape((g) => pup(g, 240, 10, 27), 15)]];
const RING = [[-.35, 330, 300, '#ff5a9a'], [-.2, 1580, 260, '#7affa0'], [4.5, 1560, 640, '#ff8a3c'], [5.2, 960, 660, '#ff5a9a'], [5.85, 420, 230, '#6af0ff'], [6.3, 1460, 210, '#ffd24a'], [6.7, 760, 640, '#b08aff']];
const [sc, C] = layer(W, 300); { for (let i = 0; i < 46; i++) { const h = 60 + rnd(i * 3) * 190, x = i * 43 - 20; box(C, x, 300 - h, 52, h, '#070a16'); for (let y = 300 - h + 14; y < 290; y += 20) for (let k = 0; k < 3; k++) if (rnd(i * 91 + y + k) > .55) box(C, x + 8 + k * 14, y, 7, 10, rnd(i + y + k * 3) > .5 ? '#ffd98a' : '#8a7a5a'); } }
function fireworks(t) {
  const HZ = 840; let g = X.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, '#04061a'); g.addColorStop(1, '#2a1a5a'); box(X, 0, 0, W, H, '#04061a'); X.fillStyle = g; X.fillRect(0, 0, W, HZ); for (let i = 0; i < 160; i++) { X.globalAlpha = .3 + .5 * abs(sin(t * 2 + i)); disc(X, rnd(i) * W, rnd(i + 300) * 640, 1.6, '#fff'); } X.globalAlpha = 1;
  X.globalCompositeOperation = 'lighter';
  for (const [a, x, y, s, pts] of BOOM) { const u = t - a, big = s > 1.2; if (u > -.5 && u < 0) { const q = 1 + u * 2; line(X, [[x, HZ - (HZ - y) * q + 60], [x, HZ - (HZ - y) * q]], '#ffe0a0', 6); } if (u < 0 || u > (big ? 9 : 1.35)) continue; const k = 1 - (1 - cl(u / .45)) ** 3, fade = big ? 1 : 1 - sp(u, .75, 1.35); if (u < .3) { g = X.createRadialGradient(x, y, 0, x, y, 900); g.addColorStop(0, `rgba(255,255,230,${.8 * (1 - u / .3)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g; X.fillRect(0, 0, W, H); }
    pts.forEach(([dx, dy, c], i) => { const tw = (big ? .86 : .7) + (big ? .14 : .3) * sin(t * 14 + i * 2.4), px = x + dx * s * k, py = y + dy * s * k + (big ? 0 : 60 * max(0, u - .7) ** 2 * 4); X.globalAlpha = fade * tw * .28; disc(X, px, py, (big ? 13 : 9), c); X.globalAlpha = fade * tw; disc(X, px, py, big ? 7 : 5, c); }); X.globalAlpha = 1; }
  for (const [a, x, y, c] of RING) { const u = t - a; if (u < 0 || u > 1.6) continue; for (let i = 0; i < 110; i++) { const an = rnd(i) * 7, v = (.35 + .65 * rnd(i + 200)) * 330 * (1 - Math.exp(-u * 3.2)); X.globalAlpha = (1 - u / 1.6) * (.6 + .4 * sin(t * 30 + i)); const px = x + cos(an) * v, py = y + sin(an) * v + 90 * u * u; line(X, [[px, py], [px - cos(an) * 16, py - sin(an) * 16 - 6 * u]], c, 5); } X.globalAlpha = 1; }
  X.globalCompositeOperation = 'source-over'; X.drawImage(sc, 0, HZ - 300);
  X.save(); X.translate(0, HZ * 2 - 0); X.scale(1, -1); X.globalAlpha = .33; X.drawImage(X.canvas, 0, HZ - 240, W, 240, 0, HZ - 240, W, 240); X.restore(); X.globalAlpha = 1; X.fillStyle = 'rgba(6,10,40,.45)'; X.fillRect(0, HZ, W, H - HZ); for (let i = 0; i < 40; i++) box(X, (rnd(i) * W + sin(t + i) * 30), HZ + 8 + rnd(i + 77) * 220, 60 + rnd(i + 3) * 160, 2, 'rgba(190,200,255,.16)');
  box(X, 700, HZ - 12, 520, 20, '#1a1024'); house(X, 880, HZ - 10 - (t > 3.5 ? abs(sin(t * 8)) * 20 : 0), .62, t > 3.5 ? t * 9 : 0, { hat: '#ffd24a' }); pup(X, 985, HZ - 96 - (t > 3.5 ? abs(sin(t * 9 + 1)) * 24 : 0), 6);
  if (t > 4.4) { X.globalAlpha = sp(t, 4.4, 4.8); X.shadowColor = '#000'; X.shadowBlur = 24; text(X, 'Happy New Year', W / 2, 925, `700 116px ${FU}`, '#fff'); text(X, 'from the house with the dog', W / 2, 1018, `46px ${FU}`, '#d6dcff'); X.shadowColor = 'transparent'; X.shadowBlur = 0; X.globalAlpha = 1; } else text(X, 'midnight, block by block', W / 2, 960, `700 64px ${FU}`, '#fff');
}

const FILMS = [board, notebook, setup, paper, poster, fireworks];
window.seek = (t) => { const k = min(5, floor(t / D)); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; FILMS[k](t - k * D); };
await document.fonts.load('700 40px PF'); seek(0); window.ready = true;
