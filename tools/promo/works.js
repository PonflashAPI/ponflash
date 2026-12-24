// How it works: one long run past every station of the engine, without a cut.
import { T, RoundedBoxGeometry, lerp, clamp, span, io, out, back, scene, phys, PAINT, type, enter, silver, coin, glowPlane, M, pose, disc, view, look, mix3, hop, air, play, liquid, glass, gold } from './world.js';
void PAINT; void silver; void disc; void look;
const GAP = 24, AT = [0, 2.6, 6, 9.5, 12.9, 16.1, 20], HOME = [0, 4.9, -5.6, 0, -5.8, -6.6, 0]; // when he arrives, and where he stops
const HITS = [19.3], X = (i) => i * GAP, S = AT.map((_, i) => { const g = new T.Group(); g.position.x = X(i); scene.add(g); return g; });
const HEAD = [['How it works', 1.15], ['Pons picks the coins', 0.74], ['107 pools, read live', 0.74], ['First, a dry run', 0.86], ['Not on Pons? Not today', 0.7], ['Four moves, one block', 0.74]];
const CODE = ['one run through the engine', 'GET /v1/quote-assets', 'GET /api/board', 'quoteMany(routes) by eth_call, no gas', 'isPons(token), checked on chain', 'flash(route, start, amountIn, minProfit)'];
const heads = HEAD.map(([w, s], i) => type(S[i], w, s, 'white', 0, i ? 7.5 : 5.9, 0, 'center')), codes = CODE.map((w, i) => type(S[i], w, i ? 0.34 : 0.42, 'lime', 0, i ? 6.75 : 4.95, 0, 'center'));
const grey = phys('#59645d', { roughness: 0.6 }), ruby = new T.MeshBasicMaterial({ color: new T.Color('#ff4a36').multiplyScalar(1.7), transparent: true, opacity: 0.85 }), leaf = new T.MeshBasicMaterial({ color: new T.Color('#b6ff2e').multiplyScalar(1.5), transparent: true, opacity: 0.85 });
const mesh = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

// a glowing line along the floor ties the stations together
const rail = mesh(scene, new RoundedBoxGeometry(GAP * 6, 0.06, 0.16, 2, 0.03), liquid, GAP * 3, 0.03, -0.9); rail.castShadow = false;

// 1: a press that stamps approved coins
const belt = mesh(S[1], new RoundedBoxGeometry(11.5, 0.7, 2, 5, 0.3), glass, -3, 0.95, -0.6); mesh(S[1], new RoundedBoxGeometry(11.7, 0.16, 2.2, 3, 0.07), gold, -3, 1.36, -0.6); void belt;
const press = new T.Group(); S[1].add(press); mesh(press, new T.CylinderGeometry(0.24, 0.24, 2.2, 24), gold, 0, 1.85); mesh(press, new T.CylinderGeometry(0.95, 1.1, 0.6, 48), liquid, 0, 0.55); press.position.set(-3, 0, -0.6);
const raw = Array.from({ length: 6 }, () => { const g = new T.Group(), c = mesh(g, new T.CylinderGeometry(0.8, 0.8, 0.18, 56), grey), k = coin(g, 0.8); k.rotation.x = -Math.PI / 2; g.c = c; g.k = k; S[1].add(g); return g; });
const puff = glowPlane(S[1], 5, 5, [[0, 'rgba(230,255,120,.9)'], [0.4, 'rgba(120,255,60,.3)'], [1, 'rgba(0,0,0,0)']]); puff.position.set(-3, 1.5, -0.6);

// 2: the whole field of pools, and the two that disagree
const N = 107, field = new T.InstancedMesh(new T.CylinderGeometry(0.42, 0.48, 1, 28), new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.25, clearcoat: 1 }), N), o3 = new T.Object3D(), tint = new T.Color(); field.castShadow = true; field.frustumCulled = false; S[2].add(field);
const spot = Array.from({ length: N }, (_, i) => [((i % 18) - 8.5) * 1.12 + (Math.floor(i / 18) % 2) * 0.56, -1.4 - Math.floor(i / 18) * 1.25]), LOW = 24, HIGH = 30;
const tLow = type(S[2], 'low', 0.42, 'white', spot[LOW][0], 2.3, spot[LOW][1] + 0.3, 'center'), tHigh = type(S[2], 'high', 0.42, 'lime', spot[HIGH][0], 5, spot[HIGH][1] + 0.3, 'center');

// 3: the same loop as a hologram
const holo = new T.MeshPhysicalMaterial({ color: '#8dffb0', emissive: '#3dff8a', emissiveIntensity: 0.5, transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });
const wire = new T.MeshBasicMaterial({ color: new T.Color('#7dffb0').multiplyScalar(1.1), wireframe: true, transparent: true, opacity: 0.28 });
const ghosts = [-5.6, 5.6].map((x, i) => { const g = new T.Group(), h = i ? 2.6 : 1.4; g.position.set(x, 0, -0.8); mesh(g, new T.CylinderGeometry(1.5, 1.65, h, 40), holo, 0, h / 2).castShadow = false; mesh(g, new T.CylinderGeometry(1.52, 1.67, h, 24, 3), wire, 0, h / 2).castShadow = false; S[3].add(g); return g; });
const orbit = mesh(S[3], new T.TorusGeometry(1, 0.012, 10, 120), wire, 0, 3.4, -0.8); orbit.scale.set(5.6, 1.75, 1); const dry = coin(S[3], 0.55); dry.traverse((m) => { if (m.isMesh) { m.material = holo; m.castShadow = false; } });
const okT = type(S[3], 'pays', 0.6, 'lime', 5.6, 4.6, -0.8, 'center');

// 4: the gate
const gate = new T.Group(); S[4].add(gate); gate.position.set(0.4, 0, -0.2); gate.rotation.y = 0.55;
for (const s of [-1, 1]) mesh(gate, new RoundedBoxGeometry(0.6, 5.6, 0.9, 5, 0.22), glass, s * 2.3, 2.8); mesh(gate, new RoundedBoxGeometry(5.6, 0.8, 1, 5, 0.3), gold, 0, 5.75);
const beams = Array.from({ length: 9 }, (_, i) => { const m = mesh(gate, new T.CylinderGeometry(0.045, 0.045, 4.1, 10), ruby, 0, 0.6 + i * 0.58); m.rotation.z = Math.PI / 2; m.castShadow = false; return m; }), lampG = mesh(gate, new T.SphereGeometry(0.34, 32, 24), ruby, 0, 6.45);
const fake = new T.Group(); S[4].add(fake); mesh(fake, new T.CylinderGeometry(0.75, 0.75, 0.2, 56), grey).rotation.x = Math.PI / 2; type(fake, '?', 0.75, 'white', 0, -0.36, 0.1, 'center'); const real = coin(S[4], 0.75);

// 5: four blocks to punch from below, and one line that ties them into a single transaction
const box = ['Borrow', 'Buy', 'Sell', 'Repay'].map((w, i) => { const g = new T.Group(); g.position.set(-5.1 + i * 3.4, 5.05, 0); S[5].add(g); g.b = mesh(g, new RoundedBoxGeometry(2.9, 1.25, 1.2, 6, 0.28), glass); g.l = mesh(g, new RoundedBoxGeometry(2.9, 1.25, 1.2, 6, 0.28), liquid); type(g, w, 0.44, 'white', 0, -0.2, 0.63, 'center'); g.w = type(g, w, 0.44, 'ink', 0, -0.2, 0.63, 'center'); g.pop = coin(g, 0.4); return g; });
const link = mesh(S[5], new RoundedBoxGeometry(10.4, 0.16, 0.16, 2, 0.07), gold, 0, 5.05, -0.2), PUNCH = [16.75, 17.4, 18.05, 18.7];

// 6: the two ways it can end
const win = type(S[6], 'Profit?', 0.8, 'white', -8.4, 6.6), win2 = type(S[6], '90% is yours', 0.6, 'lime', -8.4, 5.55), lose = type(S[6], 'No profit?', 0.8, 'white', 1.9, 6.6), lose2 = type(S[6], 'Undone. Gas only.', 0.5, 'soft', 1.9, 5.6);
const stand = mesh(S[6], new T.CylinderGeometry(1.9, 2.1, 0.9, 72), glass, -5.4, 0.45, -0.4), rimS = mesh(S[6], new T.TorusGeometry(1.88, 0.12, 16, 90), gold, -5.4, 0.9, -0.4); rimS.rotation.x = Math.PI / 2; void stand;
const pile = Array.from({ length: 10 }, (_, i) => { const c = coin(S[6], 0.55); c.home = i < 9 ? [i % 3, Math.floor(i / 3)] : [1, 3]; return c; });
const undo = Array.from({ length: 9 }, () => coin(S[6], 0.5)), swirl = mesh(S[6], new T.TorusGeometry(1.75, 0.05, 12, 100, 5.2), ruby, 5.4, 2.7, -0.6); swirl.castShadow = false;
const url = type(S[6], 'ponflash.com/docs', 0.6, 'white', 0, 8, 0, 'center');

function draw(t) {
  const i = AT.findLastIndex((a) => t >= a - 0.02), n = Math.min(i, 6), next = AT[n + 1];
  S.forEach((g, k) => { g.visible = Math.abs(k - n) <= 1; });
  // the run between two stops takes 0.75 s; the camera leaves with him and lands a touch later
  const go = next ? io(span(t, next - 0.75, next)) : 0, cg = next ? io(span(t, next - 0.7, next + 0.14)) : 0, prev = n && t < AT[n] + 0.14 ? io(span(t, AT[n] - 0.7, AT[n] + 0.14)) : 1;
  let x = lerp(X(n) + HOME[n], next ? X(n + 1) + HOME[n + 1] : 0, go), cx = next && cg ? lerp(X(n), X(n + 1), cg) : lerp(X(n - 1 < 0 ? 0 : n - 1), X(n), prev);
  let run = next ? Math.min(1, span(t, next - 0.85, next - 0.6)) : 0; if (t < AT[n] + 0.2 && n) run = Math.max(run, 1 - span(t, AT[n], AT[n] + 0.2));
  const P = { x, z: 1, s: 0.86, run, turn: -0.25, lookX: 0, y: 0, cheer: 0, squash: n ? Math.sin(span(t, AT[n] + 0.12, AT[n] + 0.36) * Math.PI) * 0.7 : 0 };
  heads.forEach((h, k) => enter(h, t, k ? AT[k] - 0.1 : 0.15, { gap: 0.018, from: k % 2 ? 'spin' : 'drop', d: 0.4 })); codes.forEach((h, k) => enter(h, t, (k ? AT[k] : 0.7) + 0.25, { gap: 0.008, d: 0.3 }));
  let strikeX = X(5);

  if (S[0].visible) { P.y += hop(t, 0.9, 1.35, 1.2); P.cheer += io(span(t, 0.85, 1.05)) * (1 - io(span(t, 1.5, 1.7))); if (n === 0) { P.s = 0.8; P.y = Math.max(P.y, (1 - out(span(t, 0, 0.5))) * 8); } }
  if (S[1].visible) {
    const beat = 0.62, q = (t - AT[1]) / beat, f = q - Math.floor(q), down = f < 0.24 ? Math.sin((f / 0.24) * Math.PI) : 0;
    press.position.y = 2.75 - down * 1.55; puff.material.opacity = down;
    raw.forEach((g, k) => { const s = ((q + k) % 6 + 6) % 6, st = Math.floor(s) + io(span(s % 1, 0.3, 0.95)); g.position.set(-3 + (st - 3) * 2.1, 1.72, -0.5); g.rotation.x = 0.62; const done = st > 3 || (st === 3 && f > 0.12); g.c.visible = !done; g.k.visible = done; if (done) { const j = Math.max(0, st - 3); g.k.position.y = Math.sin(clamp(j, 0, 1) * Math.PI) * 0.8; g.k.rotation.x = -Math.PI / 2 + j * Math.PI * 2; } g.visible = s > 0.3 && s < 5.7; });
    if (n === 1) { P.turn = -0.7; P.lookX = -0.6; P.y += hop(t, 4.4, 4.75, 0.7); P.cheer = io(span(t, 4.3, 4.45)) * (1 - io(span(t, 5, 5.15))); }
  }
  if (S[2].visible) {
    const w = t - AT[2];
    for (let k = 0; k < N; k++) {
      const [px, pz] = spot[k], up = clamp((w + 0.55) * 2.4 - (px + 10) * 0.09 + pz * 0.05, 0, 1), scan = Math.exp(-Math.pow(px - lerp(-14, 24, span(w, 0.5, 1.7)), 2) * 0.9), pick = io(span(w, 1.45, 1.85));
      let h = (0.75 + 0.2 * Math.sin(k * 7.3) + 0.12 * Math.sin(t * 3 + k)) * Math.max(0.01, back(up)) + scan * 0.55; if (k === LOW) h = lerp(h, 0.9, pick); if (k === HIGH) h = lerp(h, 3.6, pick);
      const hot = k === LOW || k === HIGH; o3.position.set(px, h / 2, pz); o3.scale.set(1 + (hot ? pick * 0.5 : 0), Math.max(h, 0.01), 1 + (hot ? pick * 0.5 : 0)); o3.updateMatrix(); field.setMatrixAt(k, o3.matrix);
      tint.set('#0b6a36').lerp(new T.Color('#9be82a'), clamp(scan, 0, 1)); if (hot) tint.lerp(new T.Color(k === LOW ? '#f2ffe0' : '#c8f400'), pick); field.setColorAt(k, tint);
    }
    field.instanceMatrix.needsUpdate = field.instanceColor.needsUpdate = true;
    enter(tLow, t, AT[2] + 1.6, { gap: 0.02 }); enter(tHigh, t, AT[2] + 1.75, { gap: 0.02 });
    if (n === 2) { P.turn = 0.35; P.s = 0.66; P.z = 2.4; P.lookX = Math.sin((w - 0.4) * 1.6) * 0.9; P.y += hop(t, AT[2] + 1.8, AT[2] + 2.2, 0.9); }
  }
  if (S[3].visible) {
    const w = t - AT[3], a = Math.PI - w * 3.6; dry.position.set(Math.cos(a) * 5.6, 3.4 + Math.sin(a) * 1.75, -0.6); dry.rotation.y = t * 6; dry.visible = w > 0.1;
    holo.opacity = 0.3 + 0.06 * Math.sin(t * 26); ghosts.forEach((g, k) => { g.scale.y = Math.max(0.01, back(span(w, -0.35 + k * 0.15, 0.2 + k * 0.15))); }); enter(okT, t, AT[3] + 1.75, { gap: 0.04 });
    if (n === 3) { P.turn = 0; P.lookX = Math.cos(a) * 0.95; P.lookY = -Math.sin(a) * 0.7; P.cheer = io(span(w, 1.75, 1.95)) * (1 - io(span(w, 2.4, 2.55))); P.y += hop(t, AT[3] + 1.8, AT[3] + 2.15, 0.7); }
  }
  if (S[4].visible) {
    const w = t - AT[4], open = io(span(w, 1.35, 1.6)), col = open > 0.5 ? leaf : ruby; beams.forEach((b, k) => { b.scale.y = Math.max(0.001, 1 - open); b.material = col; b.position.z = Math.sin(t * 9 + k) * 0.02; b.visible = open < 0.98; }); lampG.material = col;
    // a coin Pons never launched bounces off; a Pons coin goes through
    const f = span(w, 0.1, 0.55), b = Math.max(0, w - 0.55); fake.visible = w > 0.1 && w < 1.7; fake.position.set(b ? 0 - b * 7 : lerp(-9, 0, f), b ? Math.max(0.8, 2.4 + 6 * b - 12 * b * b) : 2.4, 0.8 + b * 2.4); fake.rotation.set(b * 7, 0, b * 9);
    const g = span(w, 1.55, 2.25); real.visible = g > 0 && g < 1; real.position.set(lerp(-8, 11, g), 2.6 + Math.sin(g * Math.PI) * 0.6, 0.2); real.rotation.y = g * 14;
    if (n === 4) { P.turn = 0.5; P.lookX = 0.7; P.y += hop(t, AT[4] + 0.62, AT[4] + 0.95, 0.5); P.shake = io(span(w, 0.55, 0.7)) * (1 - io(span(w, 1.15, 1.3))); }
  }
  if (S[5].visible) {
    box.forEach((g, k) => { const q = t - PUNCH[k], hit = q > 0, b = hit ? Math.sin(clamp(q / 0.22, 0, 1) * Math.PI) : 0; g.position.y = 5.05 + b * 0.55; g.b.visible = !hit; g.l.visible = hit; g.w.visible = hit; g.children[2].visible = !hit; g.pop.visible = q > 0 && q < 0.75; g.pop.position.y = 0.6 + Math.sin(clamp(q / 0.75, 0, 1) * Math.PI) * 1.5; g.pop.rotation.y = q * 16; });
    const l = io(span(t, PUNCH[0], PUNCH[3] + 0.2)); link.scale.x = Math.max(0.001, l); link.position.x = -5.2 * (1 - l);
    if (n === 5) {
      const stops = [HOME[5], -5.1, -1.7, 1.7, 5.1], k = PUNCH.findIndex((p) => t < p), j = k < 0 ? 4 : k, from = j ? (k < 0 ? 5.1 : stops[j]) : HOME[5], a = k < 0 ? 0 : io(span(t, PUNCH[j] - 0.5, PUNCH[j] - 0.12));
      if (go === 0) P.x = X(5) + lerp(k < 0 ? 5.1 : from, k < 0 ? 5.1 : stops[j + 1], a); else P.x = lerp(X(5) + 5.1, X(6) + HOME[6], go);
      PUNCH.forEach((p) => { P.y += hop(t, p - 0.24, p + 0.24, 1.35); P.cheer = Math.max(P.cheer, io(span(t, p - 0.2, p - 0.08)) * (1 - io(span(t, p + 0.1, p + 0.22)))); }); P.s = 0.68; P.turn = 0.3; P.run = Math.max(run, 0.55 * Math.sin(a * Math.PI)); P.squash = 0;
    }
  }
  if (S[6].visible) {
    const w = t - AT[6]; enter(win, t, 20.05, { gap: 0.03 }); enter(win2, t, 20.4, { gap: 0.02 }); enter(lose, t, 21.1, { gap: 0.03 }); enter(lose2, t, 21.45, { gap: 0.015 }); enter(url, t, 22.35, { gap: 0.02, from: 'spin' });
    pile.forEach((c, k) => { const q = back(span(w, 0.3 + k * 0.05, 0.75 + k * 0.05)); c.visible = w > 0.3 + k * 0.05; c.position.set(-5.4 + (c.home[0] - 1) * 1.05, 1.2 + c.home[1] * 0.32 + (1 - q) * 6, -0.3 + ((c.home[0] + c.home[1]) % 2) * 0.2); c.rotation.x = -Math.PI / 2; });
    // the coins fly out, then the film runs backwards
    const q = w - 1.3, p = q < 0.6 ? out(clamp(q / 0.6, 0, 1)) : 1 - io(clamp((q - 0.75) / 0.75, 0, 1)); undo.forEach((c, k) => { const a = (k / 9) * 6.283 + q * 1.2; c.visible = q > 0 && p > 0.03; c.position.set(5.4 + Math.cos(a) * p * 2.3, 2.7 + Math.sin(a) * p * 1.9, -0.4); c.rotation.y = p * 9 + k; c.scale.setScalar(0.5 * Math.min(1, p * 3)); });
    swirl.visible = w > 1.9; swirl.rotation.z = -w * 5; swirl.scale.setScalar(0.4 + 0.6 * back(span(w, 1.9, 2.3)));
    P.s = 0.74; P.turn = w < 1.2 ? -0.5 : w < 2.4 ? 0.5 : 0; P.lookX = w < 1.2 ? -0.7 : w < 2.4 ? 0.7 : 0; P.cheer = io(span(w, 0.45, 0.6)) * (1 - io(span(w, 1.1, 1.3))) + io(span(w, 2.6, 2.75)) * (1 - io(span(w, 3.5, 3.7))); P.y += hop(t, 20.5, 20.95, 1) + hop(t, 22.65, 23.05, 1);
  }
  pose(t, P);
  const mv = Math.sin(clamp(go, 0, 1) * Math.PI), sway = Math.sin(t * 0.55) * 1.4; void mix3;
  view([cx + sway, 3.3 - mv * 1, 20.4 - mv * 2.2], [cx, 4.25 - mv * 0.5, 0]);
  void M; air(t, strikeX, HITS, cx);
}
play(draw, 24);
