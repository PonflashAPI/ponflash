// Christmas: eight short scenes, one set. Every scene is D seconds long and is cut into its own clip afterwards.
import { T, RoundedBoxGeometry, lerp, clamp, span, io, out, back, scene, phys, type, enter, boltGeo, silver, coin, M, pose, disc, view, mix3, hop, air, play, silverPlate, liquid, gold, r0 } from './world.js';
import { mesh, red, white, pine, wood, dark, glassy, gift, tree, shineTree, snow } from './cast.js';
const D = 7, N = 8, HIT = [2.6, 99, 4.1, 3.1, 99, 3.3, 3.6, 1.6], HITS = HIT.map((h, i) => i * D + h).filter((h, i) => HIT[i] < 9);
const S = Array.from({ length: N }, () => { const g = new T.Group(); scene.add(g); return g; });

// every scene has its own sky
const SKY = ['#0f5a2c', '#123a7a', '#5a1f86', '#8a1420', '#a3541a', '#0b6a5e', '#1a2f8a', '#c27a1c'], skyMat = new T.MeshBasicMaterial({ map: disc([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), sky = new T.Mesh(new T.PlaneGeometry(110, 60), skyMat); sky.position.set(0, 10, -44); sky.renderOrder = -1; scene.add(sky);
// his costume: the hat is for the dog
const hat = new T.Group(); M.pupHead.add(hat); { mesh(hat, new T.ConeGeometry(0.2, 0.42, 28), red, 0, 0.21); const b = mesh(hat, new T.TorusGeometry(0.2, 0.06, 12, 32), white); b.rotation.x = Math.PI / 2; mesh(hat, new T.SphereGeometry(0.075, 16, 12), white, 0, 0.45); }
hat.position.set(0, 0.2, 0); hat.rotation.z = -0.2;

const W = (k, s, z, p, x, y, al = 'center', d = 0) => type(S[k], s, z, p, x, y, d, al);
// 0 the tree lights up
const a1 = W(0, 'Merry Flashmas', 1.1, 'white', 0, 7.35), a2 = W(0, 'lit in one transaction', 0.5, 'lime', 0, 6.35), a3 = tree(S[0], 4.6, -1.4, 0.83, 44), a4 = [gift(S[0], 1.5, 1.2, red, gold, 2.4, 1), gift(S[0], 1.1, 1.5, liquid, red, 6.9, 0.8)];
// 1 the list
const b1 = W(1, 'Santa checks it twice.', 0.74, 'white', 0, 7.7), b2 = W(1, 'We check it every time.', 0.74, 'lime', 0, 6.6), sign = new T.Group(); S[1].add(sign); sign.position.set(4.9, 0, 0);
mesh(sign, new T.CylinderGeometry(0.14, 0.14, 3.4, 16), red, 0, 1.7); mesh(sign, new RoundedBoxGeometry(6, 1.9, 0.35, 6, 0.16), glassy, 0, 3.6); const b3 = type(sign, 'isPons()', 0.72, 'lime', 0, 3.75, 0.2, 'center'), b4 = type(sign, 'nice', 0.52, 'white', 0, 2.95, 0.2, 'center'), b5 = type(sign, 'naughty', 0.52, 'white', 0, 2.95, 0.2, 'center'), good = [coin(S[1], 0.75), coin(S[1], 0.75)], coal = mesh(S[1], new T.IcosahedronGeometry(0.85, 0), phys('#1a1c1b', { roughness: 0.8, flatShading: true }));
// 2 the sleigh
const c1 = W(2, 'Santa: one night.', 0.82, 'white', 0, 7.6), c2 = W(2, 'Us: one transaction.', 0.82, 'lime', 0, 6.4), sled = new T.Group(); S[2].add(sled); mesh(sled, new RoundedBoxGeometry(4.2, 1.1, 2, 6, 0.3), red, 0, 1.15); mesh(sled, new RoundedBoxGeometry(0.5, 2.1, 2, 6, 0.22), red, -2, 1.75); for (const z of [-0.8, 0.8]) { const r = mesh(sled, new T.TubeGeometry(new T.CatmullRomCurve3([[-2.6, 0.2], [0, 0.16], [2.4, 0.18], [3.2, 0.6], [2.9, 1.2]].map(([x, y]) => new T.Vector3(x, y, z))), 60, 0.09, 10), gold); r.castShadow = true; }
[[-1, 0, 1.3, 1.2, liquid, red], [0.4, 0.2, 1.2, 1, white, liquid], [1.4, -0.2, 0.9, 0.8, gold, red]].forEach(([x, z, w, h, a, b]) => { gift(sled, w, h, a, b, x, z).position.y = 1.6; }); const c3 = coin(sled, 0.55); c3.position.set(-0.3, 3.3, 0.2); const rope = mesh(S[2], new T.CylinderGeometry(0.045, 0.045, 1, 8), gold);
// 3 the present: paid, or never opened
const d1 = W(3, "What's inside?", 0.95, 'white', 0, 7.4), d2 = W(3, 'Profit: 90% is yours.', 0.7, 'lime', 0, 7.75), d3 = W(3, 'None? It stays wrapped.', 0.56, 'white', 0, 6.75), big = gift(S[3], 3.4, 2.7, red, liquid, 2.6, 0), pop = Array.from({ length: 26 }, () => { const c = coin(S[3], 0.32); c.u = [r0() * 6.283, 1 + r0() * 3.4, 8 + r0() * 5, 3 + r0() * 8]; return c; });
// 4 a letter to Vlad
const e0 = W(4, 'Dear Vlad,', 1, 'white', -7.9, 7.5, 'left'), e1 = W(4, 'for Christmas we want', 0.56, 'soft', -7.9, 6.5, 'left'), e2 = W(4, 'a really fast chain.', 0.56, 'soft', -7.9, 5.65, 'left'), e3 = W(4, 'Wait.', 1, 'lime', -7.9, 4.1, 'left'), e4 = W(4, 'We live on it.', 0.82, 'lime', -7.9, 2.9, 'left'), e5 = W(4, 'Robinhood Chain', 0.42, 'white', -7.9, 2, 'left'), post = new T.Group(); S[4].add(post); post.position.set(7.3, 0, -1.2); mesh(post, new T.CylinderGeometry(0.16, 0.16, 2, 16), wood, 0, 1); mesh(post, new RoundedBoxGeometry(1.7, 1.3, 2, 6, 0.3), red, 0, 2.5); const flag = mesh(post, new T.BoxGeometry(0.1, 0.9, 0.35), gold, -0.95, 3, 0.4); const e6 = tree(S[4], 9, -6, 0.8);
// 5 the API with a bow on it
const f1 = W(5, 'Pons shipped an API.', 0.78, 'white', 0, 7.6), f2 = W(5, 'We put a bow on it.', 0.78, 'lime', 0, 6.5), api = new T.Group(); S[5].add(api); mesh(api, new RoundedBoxGeometry(6.4, 2.9, 1.9, 8, 0.3), phys('#f6ffe9', { emissive: '#b9d6b4', emissiveIntensity: 0.15 }), 0, 1.5); type(api, 'API', 1.75, 'ink', -0.95, 0.75, 0.96, 'center'); const bow = new T.Group(); api.add(bow); mesh(bow, new T.BoxGeometry(0.55, 3, 2.02), red, 2.2, 1.5); for (const s of [1, -1]) { const l = mesh(bow, new T.TorusGeometry(0.72, 0.2, 14, 40), red, 2.2 + s * 0.72, 3.6); l.rotation.z = s * 0.45; l.scale.y = 0.72; } const knot = new T.Mesh(boltGeo, gold); knot.scale.setScalar(0.42); knot.position.set(2.2, 3.4, 0.35); bow.add(knot);
// 6 the chimney
const g1 = W(6, 'Santa needs a chimney.', 0.74, 'white', 0, 7.75), g2 = W(6, 'Ours came with one.', 0.74, 'lime', 0, 6.7), drops = [coin(S[6], 0.34), coin(S[6], 0.34), coin(S[6], 0.34)], g3 = tree(S[6], 6.6, -3, 0.72), g4 = tree(S[6], -6.8, -3.6, 0.66);
// 7 good morning
const h1 = W(7, 'Merry Christmas', 1.12, 'white', 0, 7.35), h2 = W(7, 'from the engine room', 0.48, 'lime', 0, 6.4), { plate, shine, tick } = silverPlate(S[7]), h3 = W(7, 'ponflash.com', 0.62, 'white', -3.7, 1.25, 'center', 0.5), h4 = tree(S[7], 8, -3.4, 0.74), h5 = tree(S[7], -8.6, -4.6, 0.7), h6 = gift(S[7], 1.2, 1, red, gold, 6.6, 1.3);
const wave = new T.Mesh(new T.TorusGeometry(1, 0.03, 10, 140), new T.MeshBasicMaterial({ color: new T.Color('#e8ff70').multiplyScalar(2), transparent: true, depthWrite: false })); wave.rotation.x = Math.PI / 2; scene.add(wave);

function draw(T0) {
  const k = Math.min(N - 1, Math.floor(T0 / D + 1e-6)), t = T0 - k * D, h = HIT[k], q = t - h, on = q > 0 ? 1 : 0; S.forEach((g, i) => { g.visible = i === k; });
  const say = (g, at, gap = 0.025) => enter(g, t, at, { gap }), first = (g) => enter(g, t + 1.4, 0, { gap: 0.02 }); let sx = 0, cam = [0, 4.1, 18.6], to = [0, 4.3, 0];
  if (k === 0) { first(a1); say(a2, h + 0.15); shineTree(a3, t, on); a3.scale.setScalar(0.83 * (1 + 0.05 * Math.sin(clamp(q, 0, 0.5) * 12) * on)); sx = 4.6; a4.forEach((g, i) => { g.position.y = hop(t, h + 0.05 + i * 0.12, h + 0.5 + i * 0.12, 0.7); });
    pose(t, { x: -2.9, z: 1, s: 0.82, turn: 0.25, lookX: 0.9, lookY: q < 0 ? 0.8 : 0.2, cheer: io(span(t, 1.9, 2.4)) * (1 - io(span(t, 6, 6.4))), y: hop(t, h + 0.05, h + 0.55, 1) + hop(t, h + 1.1, h + 1.6, 0.8) }); cam = mix3([0, 3.6, 17.4], [0, 4.2, 18.8], io(span(t, 0, 5))); }
  if (k === 1) { first(b1); say(b2, 1.2); const roll = (c, at, ok) => { const u = span(t, at, at + 1.3), a = span(t, at + 1.3, at + 2.1); c.visible = u > 0 && a < 1; c.position.set(lerp(12, 5.4, u) + (ok ? -a * 9 : a * 8), 0.76 + (ok ? hop(t, at + 1.3, at + 2.1, 3.1) : hop(t, at + 1.3, at + 2.1, 2.4)), 2); c.rotation.set(0, 0, u * 6 + (ok ? a * 8 : -a * 9)); return at + 1.3; };
    const n = [roll(good[0], -0.5, 1), roll(coal, 1.9, 0), roll(good[1], 4, 1)], near = (x) => t > x - 0.15 && t < x + 0.9; b4.visible = near(n[0]) || near(n[2]); b5.visible = near(n[1]); for (const [g, v] of [[b4, b4.visible], [b5, b5.visible]]) enter(g, v ? 9 : -9, 0); enter(b3, 9, 0); sign.rotation.z = near(n[1]) ? Math.sin(t * 34) * 0.03 : 0;
    pose(t, { x: -3.4, z: 1, s: 0.84, turn: 0.35, lookX: 0.9, shake: near(n[1]) ? 1 : 0, cheer: Math.max(...[n[0], n[2]].map((x) => io(span(t, x, x + 0.2)) * (1 - io(span(t, x + 0.8, x + 1))))), y: hop(t, n[0] + 0.1, n[0] + 0.55, 0.7) + hop(t, n[2] + 0.1, n[2] + 0.55, 0.7) }); }
  if (k === 2) { first(c1); say(c2, h - 0.9); const x = lerp(-3.2, 1.1, io(span(t, 0, 4))) + Math.pow(span(t, 5.1, 6.8), 2) * 19, hs = x + 4.1; sled.position.set(x - 2.2, Math.abs(Math.sin(t * 9)) * 0.08, 0.6); sled.rotation.z = Math.sin(t * 9) * 0.018; c3.rotation.y = t * 3; rope.position.set(x + 2.4, 1.6, 0.8); rope.scale.y = 2.6; rope.rotation.z = Math.PI / 2 + 0.16; sx = hs; pose(t, { x: hs, z: 0.7, s: 0.74, run: 1, dir: 1 }); cam = [0.6, 3.9, 18.6]; }
  if (k === 3) { const o = span(t, h, h + 0.35), sh = q < 0 ? Math.pow(span(t, 0.6, h), 2) : 0; enter(d1, t + 1.4, 0, { gap: 0.02, leave: h + 1.1 }); say(d2, h + 0.35); say(d3, h + 1.5); big.rotation.z = Math.sin(t * 38) * 0.035 * sh; big.lid.position.set(o * 3.2, 2.7 + 4.4 * o * (1 - o) + o * -2.35, o * 1.6); big.lid.rotation.z = o * -2.2; sx = 2.6; pop.forEach((c) => { const [a, v, u, w] = c.u; c.visible = q > 0 && q < 3.2; if (!c.visible) return; c.position.set(2.6 + Math.cos(a) * v * q, Math.max(0.34, 2.4 + u * q - 6.4 * q * q), Math.sin(a) * v * q * 0.6 + 0.6); c.rotation.set(w * q * 0.5, w * q, 0); });
    pose(t, { x: -3.5, z: 1, s: 0.86, turn: 0.35, lookX: 0.9, squash: Math.sin(span(t, h - 0.5, h) * Math.PI), cheer: io(span(t, h + 0.05, h + 0.25)) * (1 - io(span(t, 6, 6.4))), y: hop(t, h, h + 0.55, 1.1) + hop(t, h + 1.2, h + 1.7, 0.8) }); }
  if (k === 4) { first(e0); say(e1, 0.25); say(e2, 1.1); say(e3, 2.9); say(e4, 3.7); say(e5, 4.6); flag.rotation.x = -io(span(t, 4.4, 4.7)) * 1.4; shineTree(e6, t, 1); pose(t, { x: 4.3, z: 1, s: 0.95, turn: -0.4, lookX: t < 2.9 ? -0.7 : 0, lookY: t > 2.6 && t < 3.6 ? 0.9 : 0, cheer: io(span(t, 3.8, 4)) * (1 - io(span(t, 5.8, 6.2))), y: hop(t, 2.95, 3.25, 0.5) + hop(t, 4, 4.5, 0.9) }); }
  if (k === 5) { first(f1); say(f2, h + 0.1); api.position.set(2.7, 0, 0); api.rotation.y = -0.16 + Math.sin(t * 1.2) * 0.05; const b = span(t, h - 0.55, h); bow.visible = b > 0; bow.position.y = Math.pow(1 - b, 1) * 9; bow.scale.setScalar(1); api.scale.set(1 + 0.05 * Math.sin(span(t, h, h + 0.35) * Math.PI), 1 - 0.09 * Math.sin(span(t, h, h + 0.35) * Math.PI), 1); knot.rotation.y = t * 1.5; sx = 5;
    pose(t, { x: -4, z: 1, s: 0.86, turn: 0.35, lookX: 0.9, lookY: q < 0 ? 0.6 : 0, cheer: io(span(t, h, h + 0.2)) * (1 - io(span(t, 6, 6.4))), y: hop(t, h + 0.05, h + 0.55, 0.9) + hop(t, h + 1.2, h + 1.65, 0.7) }); }
  if (k === 6) { first(g1); say(g2, 1.5); shineTree(g3, t, 1); shineTree(g4, t + 2, 1); let sq = 0; const land = [1.2, 2.4, h]; const p = new T.Vector3(); pose(t, { x: 0, z: 1, s: 1.12, turn: 0, lookY: 0 }); land.forEach((a) => { sq += Math.sin(span(t, a, a + 0.3) * Math.PI); }); const up = on && t < 5.8;
    pose(t, { x: 0, z: 1, s: 1.12, turn: -0.1, lookY: t < h && !sq ? 0.9 : 0, squash: sq, cheer: up ? io(span(t, h + 0.2, h + 0.4)) : 0, y: hop(t, h + 0.35, h + 0.85, 0.6) }); M.root.updateWorldMatrix(true, true); p.set(0.7, 3.1, -0.35); M.root.localToWorld(p); drops.forEach((c, i) => { const u = span(t, land[i] - 0.9, land[i]); c.visible = u > 0 && u < 1; c.position.set(p.x, lerp(12, p.y, u * u), p.z); c.rotation.y = t * 9; }); cam = [0, 4.1, 18.2]; }
  if (k === 7) { first(h1); say(h2, 0.5); shineTree(h4, t, 1); shineTree(h5, t + 1, 1); const u = span(t, h - 0.5, h), l = 1 - Math.pow(1 - u, 3); plate.visible = u > 0; plate.position.set(-3.2, 3.9, (1 - l) * 12); plate.scale.setScalar(0.86); plate.rotation.set((1 - l) * 0.9, Math.sin((t - h) * 2) * 0.1, 0); shine.uniforms.g.value = -7 + 14 * io(span(((t - h) % 1.6 + 1.6) % 1.6, 0, 0.9)); enter(tick, t, h - 0.4, { gap: 0.03, d: 0.3, from: 'slam' }); say(h3, h + 0.6); sx = -3.2; h6.position.y = hop(t, h, h + 0.5, 0.8);
    pose(t, { x: 3.9, z: 1, s: 0.92, turn: -0.35, lookX: -0.4, cheer: io(span(t, h, h + 0.2)) * (1 - io(span(t, 3.6, 4))) + io(span(t, 5, 5.2)) * (1 - io(span(t, 6.3, 6.6))), y: hop(t, h + 0.05, h + 0.55, 0.9) + hop(t, 5.1, 5.6, 0.8) }); }
  wave.visible = q > 0 && q < 0.8; if (wave.visible) { wave.position.set(sx, 0.1, 0); wave.scale.setScalar(1 + out(q / 0.8) * 11); wave.material.opacity = 1 - q / 0.8; }
  snow(T0);
  skyMat.color.set(SKY[k]).multiplyScalar(k === 7 ? 0.7 + 0.8 * io(span(t, 0, 5)) : 1); sky.position.x = Math.sin(t * 0.3 + k) * 4;
  // and its own camera
  if (k === 1) cam = mix3([-2.6, 3.4, 18], [2, 4.4, 18.6], io(span(t, 0, 6)));
  if (k === 2) { cam = mix3([4, 2, 17.6], [0, 4.2, 19.2], io(span(t, 0, 3.6))); }
  if (k === 3) cam = mix3([4.5, 3, 17.2], [-0.8, 4.4, 19], io(span(t, 0, h)));
  if (k === 4) cam = mix3([1.6, 3.4, 19.4], [0, 4.2, 18.6], io(span(t, 0, 6)));
  if (k === 5) cam = mix3([-4.5, 3.8, 17.8], [1.2, 4.2, 18.8], io(span(t, 0, 5.5)));
  if (k === 6) { cam = mix3([0, 6.6, 17.4], [0, 3.7, 18.4], io(span(t, 0, 3))); }
  if (k === 7) cam = mix3([0, 5.4, 21], [0, 4, 18.7], out(span(t, 0, 4)));
  view(cam, to); air(T0, sx, HITS);
}
play(draw, D * N);
