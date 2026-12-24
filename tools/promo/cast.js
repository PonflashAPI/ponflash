// Who and what the holiday films share: the agents, presents, trees, snow and lights.
import { T, RoundedBoxGeometry, scene, phys, boltGeo, gold, disc, r0 } from './world.js';
const mesh = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const red = phys('#d3202b', { emissive: '#7a0a10', emissiveIntensity: 0.35 }), white = phys('#ffffff', { roughness: 0.9, clearcoat: 0, emissive: '#cfe0d6', emissiveIntensity: 0.12 }), pine = phys('#0c6a34', { roughness: 0.6 }), wood = phys('#6b3d1c', { roughness: 0.7, clearcoat: 0.2 }), dark = phys('#0b1a12', { metalness: 0.5 });
const drift = new T.MeshStandardMaterial({ color: '#5f7d74', roughness: 1, envMapIntensity: 0.25 }), glassy = phys('#0e4f2c', { metalness: 0.2 });
// snow in the air, snow on the ground, a string of lights
const FL = 1500, flakes = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(FL * 3), 3)), new T.PointsMaterial({ size: 0.2, map: disc([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(240,255,245,.8)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, opacity: 0.9 })); flakes.frustumCulled = false; scene.add(flakes);
const fb = Array.from({ length: FL }, () => [(r0() - 0.5) * 34, r0() * 13, 9 - r0() * 24, 0.7 + r0() * 1.3, r0() * 6.3]);
for (let i = 0; i < 9; i++) { const m = mesh(scene, new T.SphereGeometry(1, 40, 20), drift, -16 + i * 4 + r0() * 2, -0.25, -9 - r0() * 5); m.scale.set(3.4 + r0() * 2, 0.8 + r0() * 0.9, 2); m.castShadow = false; }
const HUE = ['#ff3b3b', '#ffd23b', '#46ff6a', '#4bc3ff', '#ff7bd5'], bulbs = Array.from({ length: 27 }, (_, i) => { const x = -13 + i, m = new T.Mesh(new T.SphereGeometry(0.15, 16, 12), new T.MeshBasicMaterial()); m.position.set(x, 10.45 - 0.55 * Math.sin((((i % 9) + 0.5) / 9) * Math.PI), -3.2); m.c = new T.Color(HUE[i % 5]); scene.add(m); return m; });
mesh(scene, new T.TubeGeometry(new T.CatmullRomCurve3(bulbs.map((b) => b.position.clone().add(new T.Vector3(0, 0.14, 0)))), 200, 0.03, 6), dark);

function gift(p, w, h, a, b, x = 0, z = 0) {
  const g = new T.Group(); g.position.set(x, 0, z); p.add(g); mesh(g, new RoundedBoxGeometry(w, h, w, 5, 0.08), a, 0, h / 2);
  const lid = new T.Group(); lid.position.y = h; g.add(lid); mesh(lid, new RoundedBoxGeometry(w * 1.1, h * 0.2, w * 1.1, 5, 0.06), a, 0, h * 0.06);
  for (const [sx, sz] of [[0.16, 1.02], [1.02, 0.16]]) mesh(g, new T.BoxGeometry(w * sx, h, w * sz), b, 0, h / 2);
  for (const [sx, sz] of [[0.16, 1.13], [1.13, 0.16]]) mesh(lid, new T.BoxGeometry(w * sx, h * 0.21, w * sz), b, 0, h * 0.065);
  for (const s of [1, -1]) { const l = mesh(lid, new T.TorusGeometry(w * 0.19, w * 0.055, 12, 36), b, s * w * 0.18, h * 0.16 + w * 0.15); l.rotation.z = s * 0.5; l.scale.y = 0.75; }
  g.lid = lid; return g;
}
function tree(p, x, z, s, n = 34) {
  const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g); mesh(g, new T.CylinderGeometry(0.3, 0.38, 1, 20), wood, 0, 0.5);
  for (let i = 0; i < 4; i++) { const r = 2.2 - i * 0.48; mesh(g, new T.ConeGeometry(r, 2, 48), pine, 0, 1.75 + i * 1.12); const w = mesh(g, new T.TorusGeometry(r * 0.985, 0.075, 10, 60), white, 0, 0.78 + i * 1.12); w.rotation.x = Math.PI / 2; }
  g.balls = Array.from({ length: n }, (_, i) => { const l = i % 4, r = 2.2 - l * 0.48, u = 0.2 + r0() * 0.45, a = i * 2.4, m = mesh(g, new T.SphereGeometry(0.13, 18, 12), new T.MeshStandardMaterial({ roughness: 0.25 }), Math.cos(a) * (r * (1 - u) + 0.05), 0.75 + l * 1.12 + u * 2, Math.sin(a) * (r * (1 - u) + 0.05)); m.c = new T.Color(HUE[i % 5]); return m; });
  g.star = new T.Mesh(boltGeo, gold); g.star.position.y = 6.75; g.star.scale.setScalar(0.62); g.add(g.star); return g;
}
const shineTree = (g, t, on) => { g.balls.forEach((m, i) => { const k = on * (0.55 + 0.45 * Math.sin(t * 6 + i * 1.7)); m.material.color.copy(m.c).multiplyScalar(0.5); m.material.emissive.copy(m.c); m.material.emissiveIntensity = k * 1.7; }); g.star.rotation.y = t * 1.6; };

/** Falling snow and the string of lights at time t. */
function snow(t) {
  bulbs.forEach((b, i) => { b.material.color.copy(b.c).multiplyScalar((Math.floor(t * 2.5) + i) % 3 ? 1.9 : 0.35); });
  const a = flakes.geometry.attributes.position; fb.forEach(([x, y, z, v, p], i) => { a.setXYZ(i, x + Math.sin(t * 0.8 + p) * 0.6, (((y - t * v) % 13) + 13) % 13, z); }); a.needsUpdate = true;
}
const shell = phys('#eef6ef', { roughness: 0.22 }), glass = phys('#05100b', { roughness: 0.08, metalness: 0.4 }), trim = phys('#16a34a', { roughness: 0.3 });
function bot() {
  const g = new T.Group(), b = new T.Group(); g.add(b); scene.add(g);
  mesh(b, new RoundedBoxGeometry(1.5, 1.2, 1.2, 10, 0.5), shell); mesh(b, new RoundedBoxGeometry(1.18, 0.7, 0.3, 8, 0.15), glass, 0, 0.04, 0.52);
  g.mat = new T.MeshBasicMaterial({ color: '#000' }); g.eyes = [-0.26, 0.26].map((x) => { const e = mesh(b, new RoundedBoxGeometry(0.17, 0.36, 0.08, 6, 0.04), g.mat, x, 0.05, 0.67); e.castShadow = false; return e; });
  for (const s of [-1, 1]) { const e = mesh(b, new T.CylinderGeometry(0.24, 0.24, 0.18, 28), trim, s * 0.78, 0, 0); e.rotation.z = Math.PI / 2; mesh(b, new RoundedBoxGeometry(0.2, 0.46, 0.24, 6, 0.09), shell, s * 0.86, -0.52, 0.1).rotation.z = s * 0.5; }
  mesh(b, new T.CylinderGeometry(0.035, 0.035, 0.36, 10), trim, 0, 0.74); g.top = new T.Mesh(boltGeo, gold); g.top.scale.setScalar(0.25); g.top.position.y = 1.08; b.add(g.top);
  g.glow = mesh(b, new T.TorusGeometry(0.34, 0.06, 10, 40), new T.MeshBasicMaterial({ color: '#9dff3c' }), 0, -0.68); g.glow.rotation.x = Math.PI / 2; g.glow.castShadow = false; g.b = b; return g;
}
function set(g, t, o) { // on: eyes, x y z, s, look
  g.visible = o.s > 0.01; const f = Math.sin(t * 1.9 + g.ph) * 0.13; g.position.set(o.x, o.y + f, o.z); g.scale.setScalar(o.s); g.b.rotation.set(o.nod || 0, o.look || 0, Math.sin(t * 1.3 + g.ph) * 0.07 + (o.roll || 0));
  const bl = Math.abs(((t * 0.7 + g.ph) % 2.6) - 1.3) < 0.05 ? 0.12 : 1; g.eyes.forEach((e) => { e.scale.y = Math.max(0.05, bl * Math.min(1, o.on)); }); g.mat.color.set('#c8ff2e').multiplyScalar(0.02 + 1.5 * Math.min(1, o.on)); g.glow.material.color.set('#9dff3c').multiplyScalar(0.03 + 1.1 * Math.min(1, o.on)); g.top.rotation.y = t * 2 + g.ph;
}
export { mesh, red, white, pine, wood, dark, glassy, gift, tree, shineTree, snow, bot, set };
