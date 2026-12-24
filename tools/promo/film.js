// The promo film: six scenes, cut on the lightning.
import { T, RoundedBoxGeometry, lerp, clamp, span, io, out, back, seeded, scene, phys, PAINT, type, enter, boltGeo, silver, coinEdge, coinFace, coin, glowPlane, M, pose, disc, canvasTex, view, look, mix3, hop, air, play, silverPlate, liquid, glass, gold, r0 } from './world.js';
const HITS = [2.5, 6.5, 12, 14, 17];

// ---- the six scenes
const S = Array.from({ length: 6 }, () => { const g = new T.Group(); scene.add(g); return g; });
const a1 = type(S[0], 'The Pons API', 1.62, 'white', 0, 4.35, 0, 'center'), a2 = type(S[0], 'is live.', 1.62, 'lime', 0, 1.9, 0, 'center');
const b1 = type(S[1], 'The first', 0.92, 'white', -8.2, 5.75), b2 = type(S[1], 'flash arbitrage', 0.92, 'lime', -8.2, 4.05), b3 = type(S[1], 'with Pons API', 0.92, 'white', -8.2, 2.35);
// two pools, one price higher than the other
const PX = 6.1, title = [type(S[2], 'One coin.', 0.86, 'white', -7.3, 7.5), type(S[2], 'Two prices.', 0.86, 'lime', -0.2, 7.5)];
const steps = ['Borrow', 'Buy', 'Sell', 'Repay', 'Keep the rest'].map((w, i) => type(S[2], w, 1.12, i === 4 ? 'lime' : 'white', 0, 7.35, 0, 'center')), AT = [8, 8.7, 9.4, 10.1, 10.8];
const one = type(S[2], 'One transaction', 0.5, 'soft', 0, 6.45, 0, 'center');
const pools = [[-PX, 1.3, 'Pool A', 'Lower price'], [PX, 2.7, 'Pool B', 'Higher price']].map(([x, h, n, l], i) => {
  const g = new T.Group(); g.position.set(x, 0, -1); S[2].add(g);
  const body = new T.Mesh(new T.CylinderGeometry(1.85, 2.05, h, 72), glass); body.position.y = h / 2;
  const top = new T.Mesh(new T.TorusGeometry(1.82, 0.13, 18, 96), gold); top.rotation.x = Math.PI / 2; top.position.y = h;
  const liq = new T.Mesh(new T.CylinderGeometry(1.74, 1.74, 0.1, 72), liquid); liq.position.y = h + 0.02;
  const band = new T.Mesh(new T.TorusGeometry(2.0, 0.07, 14, 96), liquid); band.rotation.x = Math.PI / 2; band.position.y = 0.25;
  g.add(body, top, liq, band); [body, top, band].forEach((m) => { m.castShadow = m.receiveShadow = true; });
  const c = coin(g, 0.72); c.position.y = h + 1.15; g.h = h; g.coin = c; g.liq = liq;
  g.t1 = type(g, n, 0.38, 'soft', 0, h + 2.95, 0, 'center'); g.t2 = type(g, l, 0.42, i ? 'lime' : 'white', 0, h + 2.2, 0, 'center'); return g;
});
const load = coin(scene, 0.62), extra = Array.from({ length: 14 }, () => coin(S[2], 0.26));
const d1 = type(S[3], 'No profit?', 1.15, 'white', -2.6, 4.9), d2 = type(S[3], 'It reverts.', 1.15, 'lime', -2.6, 2.7);
const tablet = new T.Group(); S[4].add(tablet);
{ const f = new T.Mesh(new RoundedBoxGeometry(13.3, 8.45, 0.5, 6, 0.22), phys('#0a1510', { metalness: 0.6 })); f.castShadow = true;
  const edge = new T.Mesh(new RoundedBoxGeometry(13.42, 8.57, 0.3, 6, 0.15), liquid);
  const tex = await new T.TextureLoader().loadAsync('board.png'); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16;
  const scr = new T.Mesh(new T.PlaneGeometry(12.8, 8), new T.MeshBasicMaterial({ map: tex, color: new T.Color(1.15, 1.15, 1.15) })); scr.position.z = 0.262; tablet.add(edge, f, scr); }
const stats = [[98, 'Pons-approved assets'], [40, 'markets'], [107, 'pools read live']].map(([n, l], i) => ({ n, y: 6.85 - i * 2.75, g: new Map(), l: type(S[4], l, 0.32, 'soft', -8.7, 6.05 - i * 2.75) }));
const number = (s, v) => { if (!s.g.has(v)) s.g.set(v, type(S[4], String(v), 1.35, 'lime', -8.7, s.y)); return s.g.get(v); };
const { plate, shine, tick } = silverPlate(S[5]); plate.position.set(-2.3, 3.75, 0);
const logo = coin(S[5], 1.15), url = type(S[5], 'ponflash.com', 0.72, 'white', -2.3, 1.3, 0.6, 'center'), pow = type(S[5], 'Powered by Pons API', 0.36, 'lime', -2.3, 0.42, 0.9, 'center');
const confetti = Array.from({ length: 26 }, () => { const m = new T.Mesh(boltGeo, r0() > 0.5 ? gold : liquid); m.scale.setScalar(0.17); S[5].add(m); m.userData = { a: r0() * 6.28, v: 3 + r0() * 6, u: 6 + r0() * 5, w: r0() * 9 }; return m; });

function draw(t) {
  const n = t < 2.5 ? 0 : t < 6.5 ? 1 : t < 12 ? 2 : t < 14 ? 3 : t < 17 ? 4 : 5;
  S.forEach((g, i) => { g.visible = i === n; }); load.visible = false;
  let strikeX = 0;
  scene.environmentRotation.y = Math.sin(t * 0.8) * 0.25;
  if (n === 0) {
    enter(a1, t, 0.15, { gap: 0.05 }); enter(a2, t, 0.95, { gap: 0.05 });
    const k = io(span(t, 0, 2.5)); view(mix3([-4, 1.6, 19], [1.5, 3.4, 19.5], k), [0, 3.7, 0]);
    pose(t, { show: false });
  } else if (n === 1) {
    enter(b1, t, 2.75, { from: 'slam', gap: 0.012, d: 0.35, leave: 6.1 }); enter(b2, t, 3.15, { from: 'slam', gap: 0.012, d: 0.35, leave: 6.14 }); enter(b3, t, 3.6, { from: 'slam', gap: 0.012, d: 0.35, leave: 6.18 });
    // in from the left at full speed, a skid, hands on hips; then gone
    const inn = out(span(t, 2.5, 3.35)), go = span(t, 5.75, 6.4), x = lerp(-17, 6.1, inn) + go * go * 18;
    const run = Math.max(1 - span(t, 2.95, 3.35), io(span(t, 5.5, 5.75)));
    pose(t, { x, z: 0.6, s: 1, run, turn: -0.38, lookX: Math.sin(t * 1.6) * 0.5 - 0.25, y: hop(t, 3.4, 3.85, 0.7) + hop(t, 4.55, 4.95, 0.9), cheer: io(span(t, 4.4, 4.65)) * (1 - io(span(t, 5.15, 5.4))), squash: Math.sin(span(t, 3.85, 4.05) * Math.PI) + Math.sin(span(t, 4.95, 5.15) * Math.PI) });
    const k = io(span(t, 2.5, 6.4)); view(mix3([3, 1.6, 19.4], [-1.6, 3.6, 20.4], k), mix3([0.5, 3.7, 0], [0, 3.9, 0], k)); strikeX = 5.4;
  } else if (n === 2) {
    enter(title[0], t, 6.6, { gap: 0.02, leave: 7.8 }); enter(title[1], t, 7.0, { gap: 0.02, leave: 7.8 });
    steps.forEach((s, i) => enter(s, t, AT[i], { from: 'spin', gap: 0.02, d: 0.3, leave: i < 4 ? AT[i + 1] - 0.12 : 1e9 })); enter(one, t, 11.05, { gap: 0.015, d: 0.3 });
    pools.forEach((p, i) => {
      const k = back(span(t, 6.65 + i * 0.25, 7.25 + i * 0.25)); p.position.y = (k - 1) * 5; p.coin.rotation.y = t * 2.4 + i; p.coin.position.y = p.h + 1.15 + Math.sin(t * 3 + i) * 0.1;
      enter(p.t1, t, 7.05 + i * 0.25, { gap: 0.015 }); enter(p.t2, t, 7.15 + i * 0.25, { gap: 0.015 });
      const hit = i ? 9.4 : 8.7, b = Math.sin(span(t, hit, hit + 0.45) * Math.PI); p.scale.set(1 + b * 0.08, 1 - b * 0.12, 1 + b * 0.08);
    });
    // over with the coin, back with the change
    const A = -3.1, B = 3.1, go = io(span(t, 8.82, 9.38)), home = io(span(t, 10.05, 10.62));
    const x = lerp(lerp(A, B, go), -0.2, home), run = Math.sin(span(t, 8.75, 9.45) * Math.PI) ** 0.5 + Math.sin(span(t, 10, 10.68) * Math.PI) ** 0.5, r = Math.min(1, run || 0), dir = t < 9.7 ? 1 : -1;
    const party = io(span(t, 10.8, 10.95)), here = back(span(t, 7.3, 7.75));
    const s = 0.74, y = (1 - here) * 9 + hop(t, 10.82, 11.22, 1.5) + hop(t, 11.32, 11.7, 1.1), hold = span(t, 8.2, 8.35) * (1 - party);
    pose(t, { show: t > 7.3, x, z: 1.6, s, y, run: r, dir, carry: hold, cheer: party, turn: t < 9.4 ? -0.15 : t < 10.1 ? 0.25 : 0, lookX: t < 8.7 ? -0.6 : t < 10 ? 0.6 : 0, lookY: t < 8.3 ? -0.8 : 0, squash: Math.sin(span(t, 7.72, 7.95) * Math.PI) + Math.sin(span(t, 11.22, 11.34) * Math.PI) });
    // the borrowed coin: falls into his hands, dips in A, sold into B, goes back up to where it came from
    if (t > 7.95) {
      load.visible = true; const ang = M.root.rotation.y, hx = x + Math.sin(ang) * 1.35 * s, hz = 1.6 + Math.cos(ang) * 1.35 * s, hy = 1.72 * s + r * 0.12;
      const fall = out(span(t, 8, 8.35)), dA = span(t, 8.45, 8.85), dB = span(t, 9.36, 9.85), up = span(t, 10.55, 10.95);
      const arc = (k, px, ph) => { const q = Math.sin(k * Math.PI); load.position.lerp(new T.Vector3(px, ph + 1.3, 0.9), q); load.position.y += Math.sin(k * Math.PI * 2) ** 2 * 1.2; };
      load.position.set(hx, hy + (1 - fall) * 10, hz); if (dA > 0 && dA < 1) arc(dA, -PX, pools[0].h); if (dB > 0 && dB < 1) arc(dB, PX, pools[1].h);
      load.position.y += up * up * 14; load.rotation.y = ang + (dA + dB) * Math.PI * 4 + up * 9; load.scale.setScalar(0.62 * (1 + 0.22 * span(t, 9.6, 9.8) * (1 - up)));
      if (t > 10.98) load.visible = false;
    }
    extra.forEach((c, i) => { const q = t - 10.82, a = (i / 14) * 6.283 + 0.3; c.visible = q > 0; if (q > 0) { const e = out(Math.min(1, q / 0.7)); c.position.set(x + Math.cos(a + q * 0.7) * e * 2.9, 2.9 + Math.sin(a + q * 0.7) * e * 2.1, 1.4 + Math.sin(a * 2) * 0.5); c.rotation.y = t * 5 + i; c.scale.setScalar(0.27 * e); } });
    const k = io(span(t, 6.5, 8)), k2 = io(span(t, 8.7, 10)), k3 = io(span(t, 10.1, 11.2)); view(mix3(mix3(mix3([-6, 2.2, 20], [-2.5, 5.2, 21], k), [3, 4.6, 20.6], k2), [0, 3.6, 19.8], k3), mix3([0, 4.3, 0], [0, 4.35, 0], k3)); strikeX = 0;
  } else if (n === 3) {
    enter(d1, t, 12.02, { from: 'slam', gap: 0.008, d: 0.28 }); enter(d2, t, 12.78, { from: 'slam', gap: 0.008, d: 0.28 });
    const land = out(span(t, 12, 12.35));
    pose(t, { x: -6, z: 1, s: 1.02, y: (1 - land) * 5, turn: 0.34, shake: io(span(t, 12.3, 12.5)) * (1 - io(span(t, 12.95, 13.15))), lookX: 0.4, cheer: io(span(t, 13.15, 13.35)), squash: Math.sin(span(t, 12.3, 12.55) * Math.PI) });
    const k = io(span(t, 12, 14)); view(mix3([-4, 1.6, 18], [1.6, 3.2, 19.4], k), [0, 3.8, 0]); strikeX = 1;
  } else if (n === 4) {
    const k = out(span(t, 14, 14.9)), d = t - 14; tablet.position.set(3.9 + (1 - k) * 14, 4.75, -1.5); tablet.rotation.set(-0.03, -0.42 + d * 0.07 - (1 - k) * 1.2, 0);
    stats.forEach((s, i) => { const at = 14.2 + i * 0.32, v = Math.round(s.n * out(span(t, at, at + 1))); s.g.forEach((g) => { g.visible = false; }); const g = number(s, v); enter(g, Math.max(t, 0), at, { gap: 0.02, d: 0.35 }); enter(s.l, t, at + 0.1, { gap: 0.01 }); });
    pose(t, { x: 6.5 + (1 - out(span(t, 14.4, 15))) * 9, z: 3, s: 0.62, dir: -1, run: 1 - span(t, 14.75, 15.05), turn: -0.75, lookX: -0.7, lookY: -0.4, y: hop(t, 15.9, 16.3, 0.8), cheer: io(span(t, 15.75, 15.95)) });
    const q = io(span(t, 14, 17)); view(mix3([-1.2, 2.8, 20], [0.6, 4.6, 20.2], q), [0, 4.3, 0]); strikeX = 0;
  } else {
    const k = span(t, 17, 17.5), land = 1 - Math.pow(1 - k, 3), sw = Math.sin((t - 17.5) * 2.2) * 0.13 * span(t, 17.5, 18);
    plate.position.z = (1 - land) * 12; plate.rotation.set((1 - land) * 0.9, sw, 0); scene.environmentRotation.y = (t - 17) * 1.5 - 1.2;
    shine.uniforms.g.value = -7 + 14 * io(span((t - 17.55) % 1.25, 0, 0.8)); enter(tick, t, 17.05, { gap: 0.03, d: 0.3, from: 'slam' });
    const c = back(span(t, 17.35, 17.85)); logo.position.set(-2.3, 6.55 + (1 - c) * 6, 0); logo.rotation.y = t < 18.6 ? (1 - out(span(t, 17.35, 18.6))) * 14 : Math.sin((t - 18.6) * 2) * 0.35;
    enter(url, t, 17.8, { gap: 0.025 }); enter(pow, t, 18.25, { gap: 0.012 });
    pose(t, { x: 5.6 + (1 - out(span(t, 17.05, 17.75))) * 9, z: 1.2, s: 1.02, dir: -1, run: 1 - span(t, 17.45, 17.8), turn: -0.42, lookX: -0.4, y: hop(t, 17.95, 18.4, 1.3) + hop(t, 18.5, 18.85, 0.7), cheer: io(span(t, 17.85, 18)) * (1 - io(span(t, 19, 19.3))), squash: Math.sin(span(t, 18.4, 18.55) * Math.PI) });
    confetti.forEach((m) => { const q = t - 17.95, u = m.userData; m.visible = q > 0 && q < 2; if (!m.visible) return; m.position.set(5.6 + Math.cos(u.a) * u.v * q * 0.7, Math.max(0.15, 3 + u.u * q - 6.5 * q * q), 1 + Math.sin(u.a) * u.v * q * 0.35); m.rotation.set(u.w * q, u.w * q * 1.4, u.w); });
    const q = io(span(t, 17, 20)); view(mix3([-5, 2, 18.5], [0.4, 3.9, 19.6], q), [0, 4, 0]); strikeX = -2.3;
  }
  air(t, strikeX, HITS);
}
play(draw, 20);
