// How to use it: three taps on the real screens, then the button itself.
import { T, RoundedBoxGeometry, lerp, clamp, span, io, out, back, scene, phys, type, enter, coin, pose, view, mix3, hop, air, play, boltGeo, silverPlate, liquid, glass, gold, r0 } from './world.js';
const HITS = [15.4], TAP = [4.7, 8.1, 11.9]; // when the pointer lands
const mesh = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const A = new T.Group(), B = new T.Group(); scene.add(A, B);
const t1 = type(A, 'Three taps.', 1.15, 'white', 0, 5.6, 0, 'center'), t2 = type(A, 'That is the manual.', 0.66, 'lime', 0, 4.3, 0, 'center');

const TW = 10.6, TH = TW * 0.625, tab = new T.Group(); A.add(tab);
mesh(tab, new RoundedBoxGeometry(TW + 0.5, TH + 0.5, 0.5, 6, 0.24), phys('#0a1510', { metalness: 0.6 })); mesh(tab, new RoundedBoxGeometry(TW + 0.62, TH + 0.62, 0.3, 6, 0.15), liquid);
const load = async (u) => { const x = await new T.TextureLoader().loadAsync(u); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 16; return new T.MeshBasicMaterial({ map: x, color: new T.Color(1.12, 1.12, 1.12) }); };
const shots = await Promise.all(['u-loops0.png', 'u-loops0.png', 'u-loops.png'].map(load));
const scr = mesh(tab, new T.PlaneGeometry(TW, TH), shots[0], 0, 0, 0.262); scr.castShadow = scr.receiveShadow = false;
const px = (x, y) => [(x / 1440 - 0.5) * TW, (0.5 - y / 900) * TH];
const SPOT = [px(1366, 33), px(365, 518), px(1291, 350)], SIZE = [[104, 42], [299, 63], [227, 44]];

// the pointer, a fat white arrow, and the frame that marks what to press
const arrow = new T.Shape(); [[0, 0], [0, -1.5], [0.36, -1.18], [0.6, -1.74], [0.86, -1.63], [0.62, -1.08], [1.08, -1.04]].forEach(([x, y], i) => (i ? arrow.lineTo(x, y) : arrow.moveTo(x, y))); arrow.closePath();
const hand = new T.Mesh(new T.ExtrudeGeometry(arrow, { depth: 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4 }), phys('#ffffff', { emissive: '#dfffd0', emissiveIntensity: 0.35 })); hand.castShadow = true; tab.add(hand);
const ringMat = new T.MeshBasicMaterial({ color: new T.Color('#e8ff70').multiplyScalar(2), transparent: true, depthWrite: false }), ring = new T.Mesh(new T.TorusGeometry(1, 0.05, 10, 80), ringMat); tab.add(ring);
const markMat = new T.MeshBasicMaterial({ color: new T.Color('#f4ff9a').multiplyScalar(1.6), transparent: true, depthWrite: false }), marks = SIZE.map(([w, h]) => { const W = (w / 1440) * TW + 0.16, H = (h / 900) * TH + 0.16, g = new T.Group(), b = 0.045; [[0, H / 2, W, b], [0, -H / 2, W, b], [-W / 2, 0, b, H], [W / 2, 0, b, H]].forEach(([x, y, a, c]) => { const m = new T.Mesh(new T.PlaneGeometry(a + b, c + b), markMat); m.position.set(x, y, 0); g.add(m); }); tab.add(g); return g; });
const STEP = [['1', 'Connect a wallet', 'on Robinhood Chain'], ['2', 'Pick a coin', 'under Coin loops'], ['3', 'Find a green route', 'quote before gas']], IN = [2.5, 6.1, 9.4, 13.3];
const caps = STEP.map(([n, a, b]) => { const g = new T.Group(); A.add(g); const c = mesh(g, new T.CylinderGeometry(0.62, 0.62, 0.26, 56), liquid, -8.3, 8.2); c.rotation.x = Math.PI / 2; g.n = type(g, n, 0.62, 'ink', -8.3, 7.9, 0.14, 'center'); g.c = c; g.a = type(g, a, 0.74, 'white', -7.3, 7.88); g.b = type(g, b, 0.34, 'lime', 8.7 - b.length * 0.274, 7.95); return g; });

// the button
const btn = new T.Group(); B.add(btn); mesh(btn, new T.CylinderGeometry(4.3, 4.6, 0.7, 96), glass, 0, 0.35); const rim = mesh(btn, new T.TorusGeometry(4.28, 0.17, 18, 120), gold, 0, 0.7); rim.rotation.x = Math.PI / 2;
const cap = new T.Group(); btn.add(cap); mesh(cap, new T.CylinderGeometry(3.75, 3.95, 0.9, 96), liquid, 0, 0.45);
const word = type(B, 'Flash it', 1.25, 'white', 0, 7.35, 0, 'center'), word2 = type(B, 'one signature, one transaction', 0.36, 'lime', 0, 6.6, 0, 'center');
const e1 = type(B, 'Profit? You keep 90%.', 0.6, 'white', -8.6, 7.4), e2 = type(B, 'None? Only gas is spent.', 0.6, 'lime', -8.6, 6.3), { plate, shine, tick } = silverPlate(B), url = type(B, 'ponflash.com', 0.8, 'white', -3.4, 1.05, 0.6, 'center');
const wave = new T.Mesh(new T.TorusGeometry(1, 0.03, 10, 140), ringMat.clone()); wave.rotation.x = Math.PI / 2; B.add(wave);
const rainC = Array.from({ length: 34 }, () => { const c = coin(B, 0.34); c.u = { a: r0() * 6.283, v: 2 + r0() * 6, up: 9 + r0() * 6, w: 4 + r0() * 8 }; return c; }), bits = Array.from({ length: 24 }, () => { const m = new T.Mesh(boltGeo, r0() > 0.5 ? gold : liquid); m.scale.setScalar(0.18); m.u = { a: r0() * 6.283, v: 4 + r0() * 7, up: 6 + r0() * 6, w: r0() * 9 }; B.add(m); return m; });

function draw(t) {
  const one = t < IN[3] + 0.35; A.visible = one; B.visible = t > IN[3] - 0.1; const strikeX = 0;
  enter(t1, t, 0.15, { gap: 0.035, leave: 2.1 }); enter(t2, t, 0.75, { gap: 0.016, leave: 2.15 });
  if (one) {
    const st = t < IN[1] ? 0 : t < IN[2] ? 1 : 2, w = t - IN[st];
    caps.forEach((g, k) => { const L = IN[k + 1] - 0.3; enter(g.a, t, IN[k] + 0.15, { gap: 0.02, d: 0.35, from: 'spin', leave: L }); enter(g.b, t, IN[k] + 0.55, { gap: 0.01, d: 0.3, leave: L }); enter(g.n, t, IN[k], { d: 0.4, leave: L }); g.c.visible = t > IN[k] && t < L + 0.15; g.c.scale.setScalar(Math.max(0.01, back(span(t, IN[k], IN[k] + 0.4)) * (1 - span(t, L, L + 0.15)))); });
    // the screen comes in, turns right round for the third step, and leaves
    const inn = out(span(t, 2.35, 3.2)), flip = io(span(t, IN[2] - 0.35, IN[2] + 0.35)), bye = io(span(t, IN[3] - 0.45, IN[3] + 0.2));
    scr.material = shots[flip > 0.5 ? 2 : 0];
    tab.visible = t > 2.3; const to = SPOT[st], hot = io(span(t, TAP[st] - 1.5, TAP[st] - 0.7)) * (1 - io(span(t, TAP[st] + 0.75, TAP[st] + 1.25)));
    tab.position.set(lerp(-2.1, st === 1 ? -1.2 : -1.2 - to[0] * 0.7, hot) + (1 - inn) * -16 - bye * 20, lerp(3.95, st === 1 ? 2.75 : 3.45 - to[1] * 0.6, hot) + Math.sin(t * 1.3) * 0.06, -0.6 + hot * (st === 1 ? 3.6 : 5.6)); tab.rotation.set(-0.02, 0.2 + (1 - inn) * 1 + flip * Math.PI * 2 - hot * 0.14 + Math.sin(t * 0.8) * 0.03, 0);
    // pointer: waits low on the right, glides to its target, presses
    const rest = [TW * 0.42, -TH * 0.38], came = st ? SPOT[st - 1] : rest, k = io(span(t, TAP[st] - 1.2, TAP[st] - 0.25)), hit = Math.sin(span(t, TAP[st] - 0.14, TAP[st] + 0.2) * Math.PI);
    hand.visible = t > 3 && !(flip > 0.2 && flip < 0.8); hand.position.set(lerp(came[0], to[0], k), lerp(came[1], to[1], k) + Math.sin(k * Math.PI) * 0.5, 0.95 - hit * 0.5); hand.rotation.set(-0.15, 0.1, 0.12 + hit * 0.1); hand.scale.setScalar(0.62 - hit * 0.08);
    const q = t - TAP[st]; ring.visible = q > 0 && q < 0.6; if (ring.visible) { ring.position.set(to[0], to[1], 0.4); ring.scale.setScalar(0.2 + out(q / 0.6) * 1.5); ringMat.opacity = 1 - q / 0.6; }
    marks.forEach((m, j) => { m.visible = j === st && t > TAP[st] - 1.3 && flip !== 0.5 && t < IN[st + 1] - 0.4; m.position.set(SPOT[j][0], SPOT[j][1], 0.3); }); markMat.opacity = 0.6 + 0.4 * Math.sin(t * 9);
    const come = out(span(t, 2.7, 3.4)), leave = io(span(t, IN[3] - 0.5, IN[3])), happy = io(span(t, TAP[st] + 0.05, TAP[st] + 0.2)) * (1 - io(span(t, TAP[st] + 0.7, TAP[st] + 0.9)));
    if (t < 2.7) pose(t, { x: 0, z: 1, s: 0.6, y: (1 - out(span(t, 0.9, 1.3))) * 9 + hop(t, 1.45, 1.8, 0.8), show: t > 0.9 && t < 2.35, turn: 0, cheer: io(span(t, 1.4, 1.55)) });
    else pose(t, { x: 6.7 + (1 - come) * 8 - leave * 6.7, z: 1.4, s: 0.86, dir: -1, run: Math.max(1 - span(t, 3.1, 3.4), Math.sin(leave * Math.PI)), turn: -0.65, lookX: st === 1 ? -0.8 : -0.4, lookY: st === 0 ? -0.6 : 0, cheer: happy, y: hop(t, TAP[st] + 0.08, TAP[st] + 0.5, 0.9), squash: w < 0 ? 0 : Math.sin(span(t, TAP[st] + 0.5, TAP[st] + 0.7) * Math.PI) });
    void w;
  }
  if (B.visible) {
    const HIT = HITS[0], q = t - HIT, up = back(span(t, IN[3], IN[3] + 0.5)), end = io(span(t, 17.2, 17.9));
    btn.position.set(end * 5.2, (up - 1) * 5, 0); btn.scale.setScalar(1 - end * 0.42);
    const press = q < 0 ? 0 : q < 0.1 ? q / 0.1 : 1 - 0.55 * back(clamp((q - 0.1) / 0.4, 0, 1)); cap.position.y = 0.62 - press * 0.55;
    enter(word, t, IN[3] + 0.3, { gap: 0.04, leave: 16.9 }); enter(word2, t, IN[3] + 0.75, { gap: 0.01, leave: 16.95 });
    // he climbs, hangs for a beat, and comes down on it
    const top = (cap.position.y + 0.9) * (1 - end * 0.42), rise = io(span(t, 13.9, 14.7)), drop = Math.pow(span(t, 15, HIT), 2);
    if (t > IN[3] + 0.35) pose(t, { x: end * 5.2, z: end * 0.2, s: 0.68, y: (t < HIT ? rise * (1 - drop) * 1.25 : hop(t, HIT + 0.02, HIT + 0.55, 1) + hop(t, 16.15, 16.55, 0.8) + hop(t, 18.7, 19.1, 0.9)) / 0.68 + (top * up) / 0.68, turn: end * -0.45, lookY: t < HIT ? rise * 0.9 : 0, cheer: t < HIT ? rise * (1 - drop * 0.4) : 1 - io(span(t, 16.9, 17.2)) + io(span(t, 18.6, 18.75)) * (1 - io(span(t, 19.6, 19.8))), squash: Math.sin(span(t, HIT, HIT + 0.2) * Math.PI) * 1.5, lookX: -end * 0.4 });
    wave.visible = q > 0 && q < 0.8; if (wave.visible) { wave.position.y = 0.4; wave.scale.setScalar(4 + out(q / 0.8) * 12); wave.material.opacity = 1 - q / 0.8; }
    [...rainC, ...bits].forEach((c) => { const u = c.u; c.visible = q > 0 && q < 2.6; if (!c.visible) return; c.position.set(Math.cos(u.a) * u.v * q, Math.max(0.3, 1.4 + u.up * q - 6.8 * q * q), Math.sin(u.a) * u.v * q * 0.5 + 0.3); c.rotation.set(u.w * q * 0.5, u.w * q, 0); });
    enter(e1, t, 17.3, { gap: 0.014 }); enter(e2, t, 17.75, { gap: 0.014 }); const k = span(t, 18, 18.45), land = 1 - Math.pow(1 - k, 3); plate.visible = k > 0; plate.position.set(-3.4, 3.85, (1 - land) * 12); plate.rotation.set((1 - land) * 0.9, Math.sin((t - 18.4) * 2) * 0.12, 0); plate.scale.setScalar(0.92);
    shine.uniforms.g.value = -7 + 14 * io(span((t - 18.4) % 1.3, 0, 0.8)); enter(tick, t, 18.05, { gap: 0.03, d: 0.3, from: 'slam' }); enter(url, t, 18.7, { gap: 0.025 });
  }
  const k1 = io(span(t, 2.3, 4)), k2 = io(span(t, 13, 14)), k3 = io(span(t, 14.4, 15.4)), k4 = io(span(t, 15.45, 17.6)); let p = mix3([0, 2.4, 19], [1.4, 4.4, 20.6], k1); p = mix3(p, [-2, 5.4, 19.6], k2); p = mix3(p, [1, 3.6, 18.2], k3); p = mix3(p, [0.4, 4, 20.4], k4);
  view(p, mix3([0, 4, 0], [0, 4.25, 0], k1)); air(t, strikeX, HITS);
}
play(draw, 21);
