// The teaser for the agents: a tired house, and a night shift waking up behind it. 14 seconds; past 20 the clock picks backdrops for the banners.
import { T, RoundedBoxGeometry, lerp, clamp, span, io, out, back, scene, phys, type, enter, boltGeo, gold, M, pose, disc, view, mix3, hop, air, play, r0 } from './world.js';
const HITS = [8.6], mesh = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const skyMat = new T.MeshBasicMaterial({ map: disc([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), sky = new T.Mesh(new T.PlaneGeometry(120, 64), skyMat); sky.position.set(0, 10, -44); sky.renderOrder = -1; scene.add(sky);
const moon = mesh(scene, new T.SphereGeometry(1.7, 48, 32), new T.MeshBasicMaterial({ color: '#dfe9ff' }), 19.5, 13, -30); moon.castShadow = false;

const shell = phys('#eef6ef', { roughness: 0.22 }), glass = phys('#05100b', { roughness: 0.08, metalness: 0.4 }), trim = phys('#16a34a', { roughness: 0.3 });
function bot() {
  const g = new T.Group(), b = new T.Group(); g.add(b); scene.add(g);
  mesh(b, new RoundedBoxGeometry(1.5, 1.2, 1.2, 10, 0.5), shell); mesh(b, new RoundedBoxGeometry(1.18, 0.7, 0.3, 8, 0.15), glass, 0, 0.04, 0.52);
  g.mat = new T.MeshBasicMaterial({ color: '#000' }); g.eyes = [-0.26, 0.26].map((x) => { const e = mesh(b, new RoundedBoxGeometry(0.17, 0.36, 0.08, 6, 0.04), g.mat, x, 0.05, 0.67); e.castShadow = false; return e; });
  for (const s of [-1, 1]) { const e = mesh(b, new T.CylinderGeometry(0.24, 0.24, 0.18, 28), trim, s * 0.78, 0, 0); e.rotation.z = Math.PI / 2; mesh(b, new RoundedBoxGeometry(0.2, 0.46, 0.24, 6, 0.09), shell, s * 0.86, -0.52, 0.1).rotation.z = s * 0.5; }
  mesh(b, new T.CylinderGeometry(0.035, 0.035, 0.36, 10), trim, 0, 0.74); g.top = new T.Mesh(boltGeo, gold); g.top.scale.setScalar(0.25); g.top.position.y = 1.08; b.add(g.top);
  g.glow = mesh(b, new T.TorusGeometry(0.34, 0.06, 10, 40), new T.MeshBasicMaterial({ color: '#9dff3c' }), 0, -0.68); g.glow.rotation.x = Math.PI / 2; g.glow.castShadow = false; g.b = b; return g;
}
const N = 17, bots = Array.from({ length: N }, (_, i) => { const g = bot(); g.i = i; g.ph = r0() * 6.3; return g; });
// rows behind the house: near ones first
const SPOT = [[-4.1, 2.1, -0.6], [4.1, 2.3, -0.6], [-6.7, 3.5, -2.4], [6.7, 3.4, -2.4], [-2.6, 4.9, -3], [2.7, 4.9, -3], [-9, 2, -3.6], [9, 2.1, -3.6], [-5.2, 5.9, -5], [5.2, 5.9, -5], [0, 6.9, -6], [-10.4, 5.2, -6.6], [10.4, 5.1, -6.6], [-7.8, 7.8, -8], [7.8, 7.8, -8], [-13.4, 2.8, -8.6], [13.4, 2.8, -8.6]];
function set(g, t, o) { // on: eyes, x y z, s, look
  g.visible = o.s > 0.01; const f = Math.sin(t * 1.9 + g.ph) * 0.13; g.position.set(o.x, o.y + f, o.z); g.scale.setScalar(o.s); g.b.rotation.set(o.nod || 0, o.look || 0, Math.sin(t * 1.3 + g.ph) * 0.07 + (o.roll || 0));
  const bl = Math.abs(((t * 0.7 + g.ph) % 2.6) - 1.3) < 0.05 ? 0.12 : 1; g.eyes.forEach((e) => { e.scale.y = Math.max(0.05, bl * Math.min(1, o.on)); }); g.mat.color.set('#c8ff2e').multiplyScalar(0.02 + 1.5 * Math.min(1, o.on)); g.glow.material.color.set('#9dff3c').multiplyScalar(0.03 + 1.1 * Math.min(1, o.on)); g.top.rotation.y = t * 2 + g.ph;
}
const a1 = type(scene, "Price gaps don't", 0.92, 'white', 0, 7.9, 0, 'center'), a2 = type(scene, 'keep office hours.', 0.92, 'white', 0, 6.65, 0, 'center');
const b1 = type(scene, "So we're hiring", 0.92, 'white', 0, 7.9, 0, 'center'), b2 = type(scene, 'a night shift.', 0.92, 'lime', 0, 6.65, 0, 'center');
const c1 = type(scene, 'Agentic', 1.35, 'lime', 0, 7.55, 1, 'center'), c2 = type(scene, 'flash arbitrage', 0.9, 'white', 0, 6.35, 1, 'center'), c3 = type(scene, 'coming soon to ponflash.com', 0.44, 'lime', 0, 0.95, 5.2, 'center');
const wave = new T.Mesh(new T.TorusGeometry(1, 0.03, 10, 140), new T.MeshBasicMaterial({ color: new T.Color('#e8ff70').multiplyScalar(2), transparent: true, depthWrite: false })); wave.rotation.x = Math.PI / 2; scene.add(wave);

function film(t) { moon.visible = true;
  const h = HITS[0], q = t - h; enter(a1, t + 1.4, 0, { gap: 0.02, leave: 5 }); enter(a2, t + 1.4, 0, { gap: 0.02, leave: 5 }); enter(b1, t, 4, { leave: h - 0.25 }); enter(b2, t, 4.9, { leave: h - 0.25 }); enter(c1, t, h - 0.05, { gap: 0.03, d: 0.35, from: 'slam' }); enter(c2, t, h + 0.35, { gap: 0.02 }); enter(c3, t, h + 1.5, { gap: 0.02 });
  const doze = t < 3.3 ? Math.sin(t * 1.5) * 0.5 + 0.5 : 0, wake = io(span(t, 3.3, 3.6));
  pose(t, { x: 0, z: 1.6, s: 0.9, turn: Math.sin(span(t, 5.4, 6.6) * Math.PI) * 1.1, lookY: lerp(-1.6 * doze - 0.6, 0.3, wake), lookX: Math.sin(span(t, 4.4, 5.6) * Math.PI) * -1 + Math.sin(span(t, 6.4, 7.8) * Math.PI), squash: t < 3.3 ? doze * 0.5 : 0, cheer: io(span(t, h, h + 0.2)) * (1 - io(span(t, 12.4, 12.8))), y: hop(t, 3.3, 3.7, 0.6) + hop(t, h + 0.05, h + 0.6, 1.1) + hop(t, h + 1.6, h + 2.1, 0.8) });
  bots.forEach((g, i) => { const on = span(t, 4 + i * 0.22, 4.15 + i * 0.22), [x, y, z] = SPOT[i], k = back(span(t, h - 0.1 + i * 0.02, h + 0.5 + i * 0.02)), w = z - 5; set(g, t, { on, x: lerp(x * 1.25, x, k), y: lerp(y - 0.6, y > 4.5 ? y * 0.8 : y, k) + (q > 0 ? Math.sin(t * 5 + i) * 0.18 : 0), z: lerp(w, z, k), s: on > 0 ? 0.95 : 0.95, look: -x * 0.045 + (q > 0 ? 0 : Math.sin(t * 1.6 + g.ph) * 0.35) }); g.visible = on > 0; g.b.children.forEach((c) => { c.visible = q > 0 || g.eyes.includes(c); }); });
  wave.visible = q > 0 && q < 0.8; if (wave.visible) { wave.position.set(0, 0.1, 1); wave.scale.setScalar(1 + out(q / 0.8) * 14); wave.material.opacity = 1 - q / 0.8; }
  const lit = 0.55 + 0.75 * io(span(t, h - 0.1, h + 0.3)); skyMat.color.set('#1c2f8f').lerp(new T.Color('#0c7a4a'), io(span(t, h - 0.1, h + 0.6))).multiplyScalar(lit);
  view(t < 4 ? mix3([1.8, 3.6, 17], [0, 4.1, 18.6], io(span(t, 0, 4))) : mix3([0, 4.1, 18.6], [0, 4.2, 20.4], io(span(t, 4, h))), [0, 4.35, 0]); air(t, 0, HITS);
}
// backdrops for the banners; the words are set later
function still(n) {
  [a1, a2, b1, b2, c1, c2, c3].forEach((g) => { g.visible = false; }); wave.visible = false; const t = 3.05 + n; moon.visible = false;
  const put = (i, x, y, z, s, on = 1, look = 0, roll = 0) => set(bots[i], t, { x, y, z, s, on, look, roll }); bots.forEach((g) => { g.visible = false; });
  if (n === 0) { skyMat.color.set('#0c7a4a').multiplyScalar(1.2); moon.position.set(-3, 12, -30); pose(t, { x: 5.4, z: 1.8, s: 1.18, turn: -0.35, cheer: 1 }); [[2.2, 2, 1.4, 1.1], [8.3, 4.9, -1, 1], [2.3, 5.2, -2, 0.95], [5.6, 7.1, -3, 0.9], [9.6, 1.7, -1.6, 0.95], [0.4, 3.4, -4, 0.8], [8.9, 7.7, -6, 0.8], [2.6, 8.2, -7, 0.75], [11.6, 5, -6, 0.8]].forEach(([x, y, z, s], i) => put(i, x, y, z, s, 1, -0.25)); view([0, 4.1, 18.6], [0, 4.4, 0]); }
  if (n === 1) { skyMat.color.set('#1c2f8f').multiplyScalar(1.25); pose(t, { x: 4.6, z: 1, s: 0.78, turn: -0.2, cheer: 1, y: 0.4 }); [[2.2, 2.4, 0.4, 0.8], [7, 2.3, 0.2, 0.8], [8.9, 3.6, -1.6, 0.8], [10.6, 2.2, -2, 0.75], [6.8, 4.9, -2.4, 0.75], [2.6, 5, -3, 0.7]].forEach(([x, y, z, s], i) => put(i, x, y, z, s, 1, -0.15)); moon.position.set(3, 9.5, -34); view([0, 3.4, 18.6], [0, 3.2, 0]); }
  if (n === 2) { skyMat.color.set('#7a4a0a').multiplyScalar(1.1); pose(t, { show: false }); put(0, 5.3, 3.9, 6, 2.6, 1, -0.4, 0.06); put(1, 9.6, 7.2, -3, 1, 1, -0.5); put(2, 1.8, 7.6, -5, 0.8, 1, -0.2); view([0, 4.1, 18.6], [0, 4.2, 0]); }
  if (n === 3) { skyMat.color.set('#8a1450').multiplyScalar(1.15); moon.position.set(-9, 14, -30); pose(t, { x: 6.4, z: 1.5, s: 0.95, turn: -0.5, run: 1, dir: -1, phase: 1.1 }); [[2.6, 2.6, 1, 0.95], [1.6, 0.9, 0, 0.8], [9.6, 4.4, -1, 0.9], [4.2, 5.6, -2, 0.85], [1.9, 7.4, -4, 0.8]].forEach(([x, y, z, s], i) => put(i, x, y, z, s, 1, -0.7, 0.2)); view([0, 4.1, 18.6], [0, 4.3, 0]); }
  if (n === 4) { skyMat.color.set('#050a24'); pose(t, { show: false }); bots.forEach((g, i) => { const [x, y, z] = SPOT[i]; put(i, x * 1.05, y * 0.62 + 0.6, z - 2, 0.95, 1, -x * 0.03); g.b.children.forEach((c) => { c.visible = g.eyes.includes(c); }); }); moon.visible = false; view([0, 4.1, 18.6], [0, 4.6, 0]); }
  else bots.forEach((g) => g.b.children.forEach((c) => { c.visible = true; }));
  air(t, 0, []);
}
play((t) => (t < 19.9 ? film(t) : still(Math.round(t - 20))), 14);
