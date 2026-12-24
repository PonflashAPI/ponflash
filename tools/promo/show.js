// Three short films about one habit, doing nothing: a nature documentary, an airport, a prize fight. 13 seconds each, cut apart afterwards.
import { T, RoundedBoxGeometry, lerp, clamp, span, io, out, back, scene, phys, type, enter, coin, pose, disc, canvasTex, view, mix3, hop, air, play, liquid, gold, code, r0 } from './world.js';
import { mesh, red, white, dark, bot, set } from './crew.js';
const L = 13, HITS = [L * 2 + 0.35];
const groups = [0, 1, 2].map(() => { const g = new T.Group(); scene.add(g); return g; }), [A, B, C] = groups;
const own = (g, b) => { g.add(b); b.ph = r0() * 6.3; return b; };
const backdrop = (p, stops) => { const m = new T.Mesh(new T.PlaneGeometry(130, 60), new T.MeshBasicMaterial({ map: canvasTex(8, 512, (g) => { const q = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, 8, 512); }), toneMapped: false })); m.position.set(0, 8, -42); p.add(m); return m; };
const mid = (g, s, z, p, x, y, d = 0) => type(g, s, z, p, x, y, d, 'center');
const D = new T.Object3D();

// ---- 1. the wild. The narrator speaks in subtitles, between two black bars.
const page = document.createElement('div'); page.innerHTML = '<style>.bar{position:fixed;left:0;right:0;height:118px;background:#000}.sub{position:fixed;left:0;right:0;bottom:142px;text-align:center;font:italic 62px Georgia,serif;color:#fff8e6;text-shadow:0 3px 14px #000c,0 0 3px #000}.tag{position:fixed;left:90px;top:152px;font:700 26px PF;letter-spacing:.14em;color:#fff8e6;text-shadow:0 2px 8px #000a}</style><i class="bar" style="top:0"></i><i class="bar" style="bottom:0"></i><p class="tag"></p><p class="sub"></p>'; document.body.append(page);
const sub = page.querySelector('.sub'), tag = page.querySelector('.tag');
const SAID = [[0.5, 3, 'Here, in the tall grass, the agent waits.'], [3.3, 5.8, 'A price gap wanders past.'], [6, 8.5, 'It could pounce. But the gas costs more than the gap.'], [8.8, 10.5, 'So it does nothing.'], [10.9, 99, 'Magnificent.']];
backdrop(A, [[0, '#2a1140'], [0.42, '#a8352c'], [0.6, '#f08a2c'], [0.72, '#ffd06a'], [1, '#ffd98a']]);
const sun = new T.Mesh(new T.CircleGeometry(4.6, 64), new T.MeshBasicMaterial({ color: new T.Color('#fff0b0').multiplyScalar(1.6) })); sun.position.set(8, 4.4, -40); A.add(sun);
const soil = new T.Mesh(new T.PlaneGeometry(130, 80), new T.MeshStandardMaterial({ color: '#4a2f12', roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.04; soil.receiveShadow = true; A.add(soil);
for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.SphereGeometry(1, 40, 20), new T.MeshBasicMaterial({ color: ['#7a2f22', '#5e231c'][i % 2] })); m.scale.set(9 + r0() * 6, 1.6 + r0() * 1.8, 1); m.position.set(-32 + i * 11, 0, -36 + (i % 2) * 3); A.add(m); }
{ // one flat-topped tree, because there is always one
  const bark = new T.MeshBasicMaterial({ color: '#31130d' }), t = new T.Group(); t.position.set(-9.5, 0, -20); A.add(t); const k = new T.Mesh(new T.CylinderGeometry(0.18, 0.4, 6, 10), bark); k.position.y = 3; k.rotation.z = 0.1; t.add(k);
  for (const [x, y, s] of [[-0.4, 6.1, 3.4], [1.8, 5.5, 2.3], [-2.6, 5.4, 2.1]]) { const c = new T.Mesh(new T.SphereGeometry(1, 28, 14), bark); c.scale.set(s, 0.55, 1.4); c.position.set(x, y, 0); t.add(c); }
}
const NG = 3400, blade = new T.ConeGeometry(0.055, 1, 4); blade.translate(0, 0.5, 0); const grass = new T.InstancedMesh(blade, new T.MeshStandardMaterial({ roughness: 0.85 }), NG); grass.castShadow = true; grass.frustumCulled = false; A.add(grass);
const gb = Array.from({ length: NG }, (_, i) => { const z = -14 + Math.pow(r0(), 0.8) * 20, x = (r0() - 0.5) * (30 - z * 0.7); grass.setColorAt(i, new T.Color().setHSL(0.105 + r0() * 0.055, 0.72, 0.3 + r0() * 0.2)); const near = Math.abs(x) < 1.7 && z > 0.4 ? 0.62 : 1; return [x, z, (1.25 + r0() * 1.5) * near * (z > 3 ? 0.72 : 1), r0() * 6.3, (r0() - 0.5) * 0.3]; });
const lion = own(A, bot()), pride = [[-6.4, -5, 1], [5.4, -6.5, 0.95], [-2.8, -9, 0.9], [9, -4, 1]].map((p) => Object.assign(own(A, bot()), { p }));
const prey = new T.Group(); A.add(prey); const pc = coin(prey, 0.5); mid(prey, '+$0.02', 0.36, 'ink', 0, 0.75);
const birds = Array.from({ length: 7 }, (_, i) => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#31130d', side: T.DoubleSide }); g.w = [-1, 1].map((s) => { const w = new T.Mesh(new T.PlaneGeometry(0.8, 0.16), m), h = new T.Group(); w.position.x = s * 0.4; h.add(w); g.add(h); return h; }); g.o = [i * 1.5 + r0(), 8.4 - Math.abs(i - 3) * 0.45]; A.add(g); return g; });
function wild(t) {
  const now = SAID.find(([a, b]) => t >= a && t < b); sub.textContent = now ? now[2] : ''; sub.style.opacity = now ? io(span(t, now[0], now[0] + 0.35)) * (1 - span(t, now[1] - 0.25, now[1])) : 0; sub.style.fontSize = now?.[0] > 10 ? '96px' : '62px'; tag.style.fontSize = t < 10.9 ? '26px' : '38px';
  tag.textContent = t < 10.9 ? 'WILD AGENTS · EPISODE 54' : 'PONFLASH.COM/AGENT'; tag.style.opacity = t < 10.9 ? io(span(t, 0.2, 0.7)) * (1 - span(t, 3, 3.4)) : io(span(t, 11.2, 11.6));
  gb.forEach(([x, z, h, p, l], i) => { const w = Math.sin(t * 1.7 + x * 0.5 + p * 0.3) * 0.13 + l; D.position.set(x, 0, z); D.rotation.set(Math.cos(t * 1.1 + p) * 0.06, p, w); D.scale.set(1, h, 1); D.updateMatrix(); grass.setMatrixAt(i, D.matrix); }); grass.instanceMatrix.needsUpdate = true;
  const walk = t < 5.6 ? lerp(9.5, 2.05, io(span(t, 2.8, 5.6))) : lerp(2.05, -10, io(span(t, 7.4, 10.6))), going = (t > 2.8 && t < 5.6) || (t > 7.4 && t < 10.6); prey.visible = t > 2.7 && t < 10.7;
  prey.position.set(walk, 1.35 + (going ? Math.abs(Math.sin(t * 7)) * 0.7 : Math.sin(t * 2.4) * 0.05), 2.3); pc.rotation.set(0, going ? Math.sin(t * 7) * 0.5 : Math.sin(t * 5) * 0.8, going ? -t * 0.0 : 0);
  const crouch = io(span(t, 5.7, 6.4)) * (1 - io(span(t, 8.6, 9.1)));
  set(lion, t, { on: 1, s: 1.15, x: 0, y: lerp(1.62, 1.28, crouch), z: 0.3, look: prey.visible ? clamp(walk * 0.13, -0.9, 0.9) : 0, nod: crouch * 0.16, roll: crouch * Math.sin(t * 16) * 0.05 });
  pride.forEach((g, i) => set(g, t + i, { on: 1, s: g.p[2], x: g.p[0], y: 1.75, z: g.p[1], look: prey.visible ? clamp((walk - g.p[0]) * 0.08, -0.8, 0.8) : 0.2 * Math.sin(t + i) }));
  birds.forEach((g, i) => { g.position.set(-15 + g.o[0] + t * 1.3, g.o[1], -22); g.w.forEach((w, s) => { w.rotation.z = (s ? 1 : -1) * Math.sin(t * 8 + i) * 0.55; }); });
  pose(t, { show: false });
  view(t < 5.7 ? mix3([-3.4, 2.5, 14.5], [-0.8, 2.3, 12.5], io(span(t, 0, 5.7))) : t < 8.7 ? mix3([0.7, 1.95, 8.6], [0.5, 1.9, 7.9], span(t, 5.7, 8.7)) : mix3([0, 2.3, 9.5], [0, 2.7, 13.5], out(span(t, 8.7, 13))), t < 5.7 ? [mix3([-2, 0, 0], [0.5, 0, 0], io(span(t, 0, 5.7)))[0], 2.3, 0] : t < 8.7 ? [0.75, 1.55, 0] : [0, lerp(1.9, 1.55, span(t, 8.7, 12)), 0]);
}

// ---- 2. the airport. Every loop puts its bag on the belt; the screen does the sum.
backdrop(B, [[0, '#1c4a94'], [0.5, '#4f97dc'], [0.66, '#cfeaf8'], [1, '#e9f6fb']]);
const steel = phys('#9fb0ba', { metalness: 0.85, roughness: 0.3 }), navy = phys('#152a55'), tile = new T.Mesh(new T.PlaneGeometry(120, 60), phys('#9db8c8', { roughness: 0.45, emissive: '#3d5a6e', emissiveIntensity: 0.35 })); tile.rotation.x = -Math.PI / 2; tile.position.y = 0.04; tile.receiveShadow = true; B.add(tile);
for (let i = -6; i <= 6; i++) mesh(B, new T.BoxGeometry(0.22, 16, 0.3), steel, i * 5.6, 7, -22).castShadow = false;
mesh(B, new RoundedBoxGeometry(30, 0.4, 2.6, 4, 0.15), navy, 0, 1.35); mesh(B, new T.BoxGeometry(30, 0.5, 0.12), steel, 0, 1.3, 1.36); for (let i = -4; i <= 4; i++) mesh(B, new T.BoxGeometry(0.24, 1.3, 1.8), steel, i * 3.4, 0.6);
const slats = Array.from({ length: 40 }, (_, i) => { const m = mesh(B, new T.BoxGeometry(0.06, 0.03, 2.3), steel, 0, 1.57); m.i = i; return m; });
mesh(B, new RoundedBoxGeometry(3.5, 0.6, 3, 6, 0.2), white, 0, 4.7); for (const s of [-1, 1]) mesh(B, new RoundedBoxGeometry(0.5, 4.4, 3, 6, 0.16), white, s * 1.75, 2.5); const lampMat = new T.MeshBasicMaterial(), lamp = mesh(B, new T.SphereGeometry(0.28, 24, 16), lampMat, 1.75, 5.2, 0.9);
const beam = new T.Mesh(new T.PlaneGeometry(3, 2.6), new T.MeshBasicMaterial({ color: '#7dff5a', transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false })); beam.position.set(0, 3, 1.4); B.add(beam);
const BAGS = [
  { at: 2.7, col: red, sum: [['GAP', '+$0.02'], ['GAS', '-$0.03']], end: 'NOPE.', bad: 1 }, { at: 5.5, col: phys('#f0a020'), sum: [['GAP', '+$0.50'], ['POOL FEES', '-$0.61']], end: 'NOPE.', bad: 1 }, { at: 8.4, col: liquid, sum: [['AFTER FEES', '+$2.10'], ['YOUR MINIMUM', '$1.00']], end: 'YOU SIGN.' }];
BAGS.forEach((b, i) => {
  const g = new T.Group(); B.add(g); b.g = g; mesh(g, new RoundedBoxGeometry(2.1, 1.5, 0.95, 8, 0.24), b.col, 0, 0.78); for (const x of [-0.6, 0.6]) mesh(g, new RoundedBoxGeometry(0.16, 1.54, 1, 4, 0.05), dark, x, 0.78); const h = mesh(g, new T.TorusGeometry(0.34, 0.075, 10, 28, Math.PI), dark, 0, 1.52); h.scale.y = 0.9; for (const s of [-0.24, 0.24]) { const e = mesh(g, new T.SphereGeometry(0.13, 20, 14), white, s, 0.95, 0.5); mesh(g, new T.SphereGeometry(0.065, 14, 10), dark, s, 0.95, 0.61); e.castShadow = false; }
  [b.sumTex, b.tex] = [0, 1].map((full) => canvasTex(1200, 560, (c) => { c.fillStyle = '#04120a'; c.fillRect(0, 0, 1200, 560); c.font = '700 84px PF'; b.sum.forEach(([l, r], k) => { c.fillStyle = '#e9ffe0'; c.textAlign = 'left'; c.fillText(l, 60, 122 + k * 116); c.textAlign = 'right'; c.fillStyle = r[0] === '-' ? '#ff7d6b' : '#c8ff2e'; c.fillText(r, 1140, 122 + k * 116); }); c.fillStyle = '#2f5a3c'; c.fillRect(60, 285, 1080, 6); c.font = '700 190px PF'; c.textAlign = 'center'; c.fillStyle = b.bad ? '#ff5a47' : '#ccff00'; c.fillText(full ? b.end : '...', 600, 465); c.font = '700 38px PF'; c.fillStyle = '#9fc4a8'; c.fillText('EXAMPLE NUMBERS', 600, 537); }));
  b.i = i;
});
const idle = canvasTex(1200, 560, (c) => { c.fillStyle = '#04120a'; c.fillRect(0, 0, 1200, 560); c.fillStyle = '#c8ff2e'; c.font = '700 116px PF'; c.textAlign = 'center'; c.fillText('ANYTHING', 600, 250); c.fillText('TO DECLARE?', 600, 390); });
const screenMat = new T.MeshBasicMaterial({ map: idle, toneMapped: false }), board = new T.Group(); board.position.set(0, 7.45, 0.2); B.add(board); mesh(board, new RoundedBoxGeometry(8.8, 4.25, 0.4, 6, 0.2), dark); const scr = new T.Mesh(new T.PlaneGeometry(8.4, 3.92), screenMat); scr.position.z = 0.22; board.add(scr);
const officer = own(B, bot()); mesh(officer.b, new T.CylinderGeometry(0.62, 0.54, 0.34, 32), navy, 0, 0.72, 0); mesh(officer.b, new T.CylinderGeometry(0.5, 0.5, 0.06, 32), dark, 0, 0.6, 0.36); officer.top.visible = false;
const queue = [0, 1].map(() => own(B, bot())), pen = new T.Group(); B.add(pen); mesh(pen, new T.CylinderGeometry(0.13, 0.13, 1.7, 20), gold, 0, 1.15); mesh(pen, new T.ConeGeometry(0.13, 0.36, 20), dark, 0, 0.12).rotation.x = Math.PI;
const bUrl = mid(B, 'ponflash.com/agent', 0.5, 'ink', 0, 1, 4.6);
function airport(t) {
  const stop = BAGS.map((b) => [b.at - 0.35, b.at + 1.2]), moving = !stop.some(([a, b]) => t > a && t < b), roll = t - stop.reduce((s, [a, b]) => s + clamp(t - a, 0, b - a), 0);
  slats.forEach((m) => { m.position.x = ((m.i * 0.75 + roll * 3.2) % 30) - 15; });
  let show = idle, light = '#ffd24a';
  BAGS.forEach((b) => {
    const a = b.at, x = t < a - 0.35 ? (t - (a - 0.35)) * 4.6 : t < a + 1.2 ? 0 : b.bad ? (t - a - 1.2) * 1.5 : lerp(0, 4.2, io(span(t, a + 1.2, a + 2.1))), q = b.bad ? span(t, a + 1.2, a + 2) : 0;
    b.g.visible = x > -14 && q < 1; b.g.position.set(x + q * 5, 1.58 + 5.5 * q * (1 - q) - q * q * 3 + (moving && !q ? Math.abs(Math.sin(t * 11 + b.i)) * 0.04 : 0), q * 5); b.g.rotation.set(q * 3, 0, -q * 7 + (t > a + 0.45 && t < a + 1.2 && b.bad ? Math.sin(t * 40) * 0.05 : 0));
    if (t > a - 0.2 && t < a + (b.bad ? 2.2 : 99)) show = t > a + 0.4 ? b.tex : b.sumTex; if (t > a + 0.35 && t < a + (b.bad ? 1.9 : 99)) light = b.bad ? '#ff3a2a' : '#8dff3a';
  });
  screenMat.map = show; lampMat.color.set(light).multiplyScalar(1.4 + Math.sin(t * 16) * 0.5); beam.visible = !moving; beam.position.y = 2.9 + Math.sin(t * 9) * 0.9; beam.scale.y = 0.12;
  board.rotation.x = 0.06; board.position.y = 7.45 + Math.sin(t * 1.6) * 0.04;
  const no = BAGS.slice(0, 2).some((b) => t > b.at + 0.45 && t < b.at + 1.3), yes = t > 8.8 && t < 9.8;
  set(officer, t, { on: 1, s: 1.25, x: -3.6, y: 3.3, z: 1.3, look: 0.5 + (no ? Math.sin(t * 18) * 0.45 : 0), nod: yes ? Math.max(0, Math.sin((t - 8.8) * 12)) * 0.4 : 0.05 });
  queue.forEach((g, i) => set(g, t + i * 2, { on: 1, s: 0.85, x: -7 - i * 1.9, y: 3.1 + i * 0.35, z: -1.6, look: 0.6 }));
  const p = span(t, 9.7, 10.1), w = span(t, 10.1, 11); pen.visible = p > 0; pen.position.set(lerp(3.4, 5, w) + Math.sin(t * 24) * 0.09 * (w > 0 && w < 1), lerp(7, 2.4, io(p)) + Math.sin(t * 30) * 0.1 * (w > 0 && w < 1), 0.75); pen.rotation.z = -0.5;
  pose(t, { x: 6.7, z: 2, s: 0.82, turn: -0.35, lookX: -0.7, lookY: 0.25, shake: no ? 0.5 : 0, cheer: io(span(t, 11, 11.2)), y: hop(t, 9.2, 9.7, 0.8) + hop(t, 11, 11.5, 0.9) + hop(t, 11.9, 12.4, 0.7) });
  enter(bUrl, t, 11.1, { gap: 0.015, d: 0.35 });
  view(mix3([-1.8, 4.2, 21.5], [0.6, 4.9, 20.6], io(span(t, 0, 9))), [0, 4.8, 0]);
}

// ---- 3. the fight. Nobody throws a punch.
backdrop(C, [[0, '#0a0512'], [0.6, '#2a0a30'], [0.75, '#5c1238'], [1, '#170818']]);
const mat = phys('#e9efe6', { roughness: 0.7, clearcoat: 0 }), apron = phys('#0e4f2c', { roughness: 0.5 }), rope = [red, white, phys('#2fae4a')];
mesh(C, new T.BoxGeometry(15, 1.1, 10), apron, 0, 0.55, -1); mesh(C, new T.BoxGeometry(15.1, 0.12, 10.1), mat, 0, 1.12, -1);
for (const x of [-7, 7]) for (const z of [-5.4, 3.4]) { mesh(C, new T.CylinderGeometry(0.17, 0.17, 3.4, 20), steel, x, 2.8, z); mesh(C, new RoundedBoxGeometry(0.5, 2.1, 0.5, 5, 0.12), x < 0 ? liquid : red, x * 0.985, 2.9, z); }
rope.forEach((m, i) => { const y = 2.1 + i * 0.75; const r = mesh(C, new T.CylinderGeometry(0.06, 0.06, 14, 10), m, 0, y, -5.4); r.rotation.z = Math.PI / 2; for (const x of [-7, 7]) { const s = mesh(C, new T.CylinderGeometry(0.06, 0.06, 8.8, 10), m, x, y, -1); s.rotation.x = Math.PI / 2; } });
const cone = [-1, 1].map((s) => { const m = new T.Mesh(new T.ConeGeometry(3.4, 13, 48, 1, true), new T.MeshBasicMaterial({ color: s < 0 ? '#b8ff4a' : '#ff6a5a', transparent: true, opacity: 0.09, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.position.set(s * 3.1, 7.4, -0.6); C.add(m); return m; });
const crowd = Array.from({ length: 12 }, (_, i) => Object.assign(own(C, bot()), { p: [-11 + i * 2, 3.6 + (i % 2) * 1.5, -9 - (i % 2) * 2.5] }));
const champ = own(C, bot()), bad = new T.Group(); C.add(bad); mesh(champ.b, new T.TorusGeometry(0.64, 0.1, 12, 40), gold, 0, -0.42).rotation.x = Math.PI / 2;
const skin = phys('#d3202b', { emissive: '#7a0a10', emissiveIntensity: 0.4, roughness: 0.35 }), body = mesh(bad, new T.SphereGeometry(1.15, 48, 32), skin); for (const s of [-1, 1]) { const h = mesh(bad, new T.ConeGeometry(0.2, 0.7, 20), gold, s * 0.62, 1.12); h.rotation.z = -s * 0.45; const e = mesh(bad, new T.SphereGeometry(0.27, 24, 16), white, s * 0.36, 0.26, 0.95); e.castShadow = false; const b = mesh(bad, new RoundedBoxGeometry(0.62, 0.14, 0.2, 4, 0.05), dark, s * 0.38, 0.6, 1.06); b.rotation.z = s * 0.45; mesh(bad, new T.SphereGeometry(0.3, 24, 18), gold, s * 1.25, -0.25, 0.5); }
const iris = [-1, 1].map((s) => mesh(bad, new T.SphereGeometry(0.12, 16, 12), dark, s * 0.36, 0.26, 1.17)), mouth = mesh(bad, new T.TorusGeometry(0.28, 0.06, 10, 24, Math.PI), dark, 0, -0.5, 1.02);
const sweat = Array.from({ length: 9 }, () => mesh(C, new T.SphereGeometry(0.1, 14, 10), phys('#8fd8ff', { emissive: '#3a9fe0', emissiveIntensity: 0.5 }))), bits = Array.from({ length: 26 }, () => { const m = mesh(C, new T.SphereGeometry(0.12 + r0() * 0.14, 12, 10), skin); m.d = [(r0() - 0.5) * 9, 2 + r0() * 6, (r0() - 0.3) * 6]; return m; });
const c1 = mid(C, 'Agent', 0.9, 'lime', -4.2, 7.9), c2 = mid(C, 'vs', 0.55, 'white', 0, 8), c3 = mid(C, 'Bad trade', 0.9, 'white', 4.2, 7.9), r1 = mid(C, 'Round 1', 0.95, 'white', 0, 7.1), r54 = mid(C, 'Round 54', 1.05, 'lime', 0, 7.25), win = mid(C, 'Winner:', 0.85, 'white', 0, 8.3), win2 = mid(C, 'your gas money.', 1, 'lime', 0, 6.95), cUrl = mid(C, 'ponflash.com/agent', 0.55, 'white', 0, 0.35, 4.6);
const POP = 8.7;
function fight(t) {
  enter(c1, t, 0.35, { gap: 0.03, d: 0.35, from: 'slam', leave: 2.4 }); enter(c2, t, 0.8, { d: 0.3, leave: 2.4 }); enter(c3, t, 1, { gap: 0.03, d: 0.35, from: 'slam', leave: 2.4 }); enter(r1, t, 2.75, { d: 0.35, leave: 4.6 }); enter(r54, t, 5.6, { d: 0.35, from: 'spin', leave: 8.2 }); enter(win, t, 9.5, { d: 0.35 }); enter(win2, t, 9.9, { gap: 0.022, d: 0.35 }); enter(cUrl, t, 11, { gap: 0.015, d: 0.35 });
  const face = io(span(t, 2.4, 3.1)), near = io(span(t, 3.1, 5.4)), fear = span(t, 5.9, POP), x = lerp(4.4, lerp(2.7, 1.75, near), face);
  set(champ, t, { on: 1, s: 1.45, x: -x + 0.0, y: 2.75, z: 0, look: lerp(0.15, 1.1, face) * (1 - io(span(t, 9.4, 9.9))), nod: 0.04 });
  if (t > 2.4 && t < 9.3) champ.eyes.forEach((e) => { e.scale.y = t > 8.95 ? 0.1 : 0.55; });
  bad.visible = t < POP; const puff = fear * fear * 0.42; bad.position.set(x + Math.sin(t * 46) * 0.07 * fear, 2.75 + Math.sin(t * 2.2) * 0.08, 0); bad.scale.setScalar(1.2 * (1 + puff + Math.sin(t * 24) * 0.02 * fear)); bad.rotation.set(0, lerp(-0.15, -1.1, face) + Math.sin(t * 34) * 0.06 * fear, 0);
  iris.forEach((e, i) => { e.position.x = (i ? 1 : -1) * 0.36 + Math.sin(t * 21) * 0.09 * span(t, 6.6, 7.2); e.scale.setScalar(1 - fear * 0.45); }); mouth.scale.set(1, 1, 1); mouth.rotation.z = Math.sin(t * 28) * 0.15 * fear;
  sweat.forEach((m, i) => { const u = (t * 0.9 + i / 9) % 1; m.visible = fear > 0.08 && t < POP; m.position.set(x + Math.cos(i * 2.4) * (1.3 + u * 1.1), 4 + 1.5 * u - 4.2 * u * u, 0.6 + Math.sin(i * 2.4) * 0.8); });
  const e = t - POP; bits.forEach((m) => { const k = Math.max(0, e); m.visible = e > 0 && k < 2.2; m.position.set(1.75 + m.d[0] * k, Math.max(1.3, 2.9 + m.d[1] * k - 7 * k * k), m.d[2] * k); });
  crowd.forEach((g, i) => set(g, t + i, { on: t > POP ? 1 : 0.75, s: 0.95, x: g.p[0], y: g.p[1] + (e > 0.25 ? Math.abs(Math.sin(t * 8 + i)) * 0.7 : 0), z: g.p[2], look: -g.p[0] * 0.05 }));
  cone.forEach((m, i) => { m.position.x = (i ? 1 : -1) * x; m.material.opacity = i && e > 0 ? 0 : 0.09; });
  pose(t, { x: lerp(-9, 1.9, io(span(t, 9.2, 9.8))), y: 1.17 + hop(t, 9.2, 9.8, 1) + hop(t, 10.4, 10.9, 0.7), z: 0.4, s: 0.72, turn: 0, cheer: io(span(t, 9.7, 9.9)), show: t > 9.15 });
  view(t < 2.4 ? mix3([0, 4.8, 21], [0, 4.7, 19.6], span(t, 0, 2.4)) : t < 5.5 ? mix3([0, 4.6, 19.6], [0, 4.15, 15], io(span(t, 2.7, 5.4))) : t < POP ? mix3([0, 4.4, 17.4], [0, 4.4, 15.6], span(t, 5.5, POP)) : mix3([0, 4.4, 15.6], [0, 4.5, 20.6], out(span(t, POP, POP + 1.4))), [0, t < 2.4 ? 4.7 : t < 5.5 ? lerp(4.7, 4.55, io(span(t, 2.7, 5.4))) : t < POP ? 4.9 : lerp(4.9, 4.35, span(t, POP, POP + 1)), 0]);
}
const FILMS = [wild, airport, fight];
play((T0) => {
  const i = Math.min(2, Math.floor(T0 / L + 1e-6)), t = T0 - i * L; groups.forEach((g, k) => { g.visible = k === i; }); page.style.display = i ? 'none' : ''; code.forEach((m) => { m.visible = i === 2; });
  FILMS[i](t); air(T0, 3, HITS);
}, L * 3);
