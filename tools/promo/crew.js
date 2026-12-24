// The agents and the materials props are made of. Importing this adds nothing to the scene.
import { T, RoundedBoxGeometry, scene, phys, boltGeo, gold } from './world.js';
const mesh = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const red = phys('#d3202b', { emissive: '#7a0a10', emissiveIntensity: 0.35 }), white = phys('#ffffff', { roughness: 0.9, clearcoat: 0, emissive: '#cfe0d6', emissiveIntensity: 0.12 }), pine = phys('#0c6a34', { roughness: 0.6 }), wood = phys('#6b3d1c', { roughness: 0.7, clearcoat: 0.2 }), dark = phys('#0b1a12', { metalness: 0.5 });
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
export { mesh, red, white, pine, wood, dark, bot, set };
