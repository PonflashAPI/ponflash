// The agent as a present (0 to 13 s), then a thank-you to the people it stands on (13 to 24 s). Cut into two clips.
import { T, RoundedBoxGeometry, lerp, clamp, span, io, out, back, scene, phys, type, enter, pose, disc, view, mix3, hop, air, play, liquid, gold, r0 } from './world.js';
import { mesh, red, white, gift, tree, shineTree, snow, bot, set } from './cast.js';
const CUT = 13, HIT = 3.4, HITS = [HIT, CUT + 8];
const skyMat = new T.MeshBasicMaterial({ map: disc([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }), sky = new T.Mesh(new T.PlaneGeometry(120, 64), skyMat); sky.position.set(0, 10, -44); sky.renderOrder = -1; scene.add(sky);
const A = new T.Group(), B = new T.Group(); scene.add(A, B);
const line = (g, s, z, p, x, y, d = 0) => type(g, s, z, p, x, y, d, 'center');
// ---- the present
const a1 = line(A, 'One more gift', 0.95, 'white', 0, 7.9), a2 = line(A, 'under the tree.', 0.95, 'lime', 0, 6.65);
const STEPS = [[3.5, 6.4, 'Your gift:', 'an agent.'], [6.5, 8.3, 'You set', 'the rules.'], [8.4, 10.1, 'It does', 'the looking.'], [10.2, 99, 'You sign.', 'Live now.']].map(([at, leave, p, q]) => ({ at, leave, p: line(A, p, 0.95, 'white', 0, 7.9), q: line(A, q, 0.95, 'lime', 0, 6.65) }));
const url = line(A, 'ponflash.com/agent', 0.62, 'white', 0, 0.75, 5.2);
const box = gift(A, 3.3, 2.6, red, liquid, 2.9, 0), t1 = tree(A, 8.6, -3.6, 0.82), t2 = tree(A, -8.4, -4, 0.76), small = [gift(A, 1.2, 1, liquid, red, 6.4, 1.2), gift(A, 1, 1.3, white, gold, -7, 0.8)];
const bots = Array.from({ length: 9 }, () => { const g = bot(); g.ph = r0() * 6.3; return g; });
const END = [[-4.6, 2.3, 1], [-6.6, 4.4, -1.6], [-3.4, 4.9, -3], [5.9, 2.4, 0.8], [7.4, 4.5, -1.6], [3.7, 5.1, -3], [0, 5.5, -4.6], [-9, 2.6, -2.6], [9.6, 2.6, -2.6]];
const wave = new T.Mesh(new T.TorusGeometry(1, 0.03, 10, 140), new T.MeshBasicMaterial({ color: new T.Color('#e8ff70').multiplyScalar(2), transparent: true, depthWrite: false })); wave.rotation.x = Math.PI / 2; scene.add(wave);
// ---- the thank-you
const b1 = line(B, 'Huge thanks to', 1, 'white', 0, 8), b2 = line(B, 'Merry Christmas', 1.15, 'lime', 0, 7.95), b3 = line(B, 'from Ponflash, built independently on your work', 0.31, 'white', 0, 0.62, 5.2);
const plate = phys('#0e4f2c', { metalness: 0.2 }), WHO = [['Pons', 'for the API', 1.1], ['Vlad', 'for the chain', 2.9], ['MEADGod', 'for the spark', 4.7]].map(([n, w, at], i) => {
  const g = new T.Group(); B.add(g); mesh(g, new RoundedBoxGeometry(5, 2.1, 0.35, 6, 0.2), plate); for (const s of [-1, 1]) mesh(g, new RoundedBoxGeometry(0.16, 2.12, 0.4, 4, 0.05), i % 2 ? gold : red, s * 2.1);
  type(g, n, n.length > 5 ? 0.66 : 0.82, 'lime', 0, 0.02, 0.2, 'center'); type(g, w, 0.36, 'white', 0, -0.66, 0.2, 'center'); return { g, at, x: (i - 1) * 6 };
});
const t3 = tree(B, 10.6, -5, 0.8), t4 = tree(B, -10.6, -5, 0.8);

function first(t) {
  const h = HIT, q = t - h; skyMat.color.set('#8a1420').lerp(new T.Color('#0f7a44'), io(span(t, h - 0.1, h + 0.7))).multiplyScalar(1.15);
  enter(a1, t + 1.4, 0, { gap: 0.02, leave: h + 1.2 }); enter(a2, t + 1.4, 0, { gap: 0.02, leave: h + 1.2 });
  STEPS.forEach(({ at, leave, p, q: r }) => { enter(p, t, at, { gap: 0.018, d: 0.35, leave }); enter(r, t, at + 0.35, { gap: 0.018, d: 0.35, leave }); }); enter(url, t, 11, { gap: 0.02, d: 0.35 });
  const o = span(t, h, h + 0.4), sh = q < 0 ? Math.pow(span(t, 0.5, h), 1.6) : 0; box.rotation.z = Math.sin(t * 36) * 0.04 * sh; box.position.y = Math.abs(Math.sin(t * 18)) * 0.12 * sh;
  box.lid.position.set(o * 3.4, 2.6 + 4.6 * o * (1 - o) + (q < 0 ? Math.abs(Math.sin(t * 22)) * 0.16 * sh : -2.25 * o), o * 1.8); box.lid.rotation.z = -2.2 * o;
  shineTree(t1, t, 1); shineTree(t2, t + 1, 1); small.forEach((g, i) => { g.position.y = hop(t, h + 0.05 + i * 0.1, h + 0.5 + i * 0.1, 0.8); });
  bots.forEach((g, i) => { const at = h + 0.05 + i * 0.09, k = span(t, at, at + 0.9), e = out(k), [x, y, z] = END[i]; set(g, t, { on: span(t, at + 0.3, at + 0.5), s: 0.9 * Math.min(1, k * 4), x: lerp(2.9, x, e), y: lerp(1.6, y, e) + 3.2 * k * (1 - k), z: lerp(0, z, e), look: -x * 0.04, roll: (1 - e) * 4 + (t > 8.4 && t < 10.1 ? Math.sin(t * 7 + i) * 0.16 : 0), nod: t > 10.2 ? Math.max(0, Math.sin((t - 10.2) * 7)) * 0.35 * (1 - span(t, 11.4, 11.8)) : 0 }); });
  pose(t, { x: q < 0 ? -2.6 : lerp(-2.6, 0, io(span(t, h + 0.8, h + 1.5))), z: 2.1, s: 0.86, turn: q < 0 ? 0.35 : 0, lookX: q < 0 ? 0.9 : Math.sin(t * 1.3) * 0.7, lookY: q > 0 && q < 1.4 ? 0.8 : 0, cheer: io(span(t, h, h + 0.2)) * (1 - io(span(t, h + 2.2, h + 2.6))) + io(span(t, 10.5, 10.7)), y: hop(t, h, h + 0.55, 1.1) + hop(t, 10.5, 11, 0.9) + hop(t, 11.6, 12.1, 0.4) + 1.25 * io(span(t, 10.8, 11.3)) });
  box.visible = true; box.scale.setScalar(1 - io(span(t, h + 0.9, h + 1.3)) * 0.999); 
  wave.visible = q > 0 && q < 0.8; if (wave.visible) { wave.position.set(2.9, 0.1, 0); wave.scale.setScalar(1 + out(q / 0.8) * 13); wave.material.opacity = 1 - q / 0.8; }
  view(t < h ? mix3([3.4, 3, 16.6], [0, 4.1, 18.6], io(span(t, 0, h))) : mix3([0, 4.1, 18.6], [0, 4.2, 20], io(span(t, h, h + 1.5))), [0, 4.25, 0]); air(t, 2.9, HITS);
}
function thanks(T0) {
  const t = T0 - CUT, h = HITS[1] - CUT, q = t - h; skyMat.color.set('#5a1f86').lerp(new T.Color('#8a1420'), io(span(t, h - 0.2, h + 0.6))).multiplyScalar(1.15); shineTree(t3, t, 1); shineTree(t4, t + 1, 1);
  enter(b1, t + 1.4, 0, { gap: 0.02, leave: h - 0.3 }); enter(b2, t, h - 0.05, { gap: 0.025, d: 0.35, from: 'slam' }); enter(b3, t, h + 0.9, { gap: 0.008 });
  let near = 0, bow = 0; bots.forEach((g) => { g.visible = false; });
  WHO.forEach(({ g, at, x }, i) => { const k = back(span(t, at, at + 0.7)), y = lerp(13, 4.75, k) + Math.sin(t * 1.7 + i * 2) * 0.1; g.visible = t > at; g.position.set(x, y, -0.6); g.rotation.set(0, -x * 0.035, Math.sin(t * 1.7 + i * 2 + 0.6) * 0.02); if (t > at) near = x;
    bow += Math.sin(span(t, at + 0.6, at + 1.4) * Math.PI);
    for (const s of [0, 1]) set(bots[i * 2 + s], t * 0.6, { on: t > at ? 1 : 0, s: t > at ? 0.72 : 0, x: x + (s ? 1.55 : -1.55), y: y + 1.75, z: -0.5, look: x ? -x * 0.03 : 0 }); });
  pose(t, { x: 0, z: 1.2, s: 0.56, turn: near * 0.07 * (1 - io(span(t, h - 0.3, h))), lookX: clamp(near, -1, 1) * 0.6 * (q < 0 ? 1 : 0), lookY: q < 0 ? 0.6 - bow * 2 : 0.2, squash: bow * 0.6, cheer: io(span(t, h, h + 0.2)), y: hop(t, h, h + 0.55, 0.9) + hop(t, h + 1.2, h + 1.7, 0.7) + 0.7 * io(span(t, h + 0.5, h + 0.9)) });
  wave.visible = q > 0 && q < 0.8; if (wave.visible) { wave.position.set(0, 0.1, 1); wave.scale.setScalar(1 + out(q / 0.8) * 13); wave.material.opacity = 1 - q / 0.8; }
  view(mix3([-1.6, 3.6, 19.6], [0, 4.1, 20.2], io(span(t, 0, 4))), [0, 4.3, 0]); air(T0, 9, HITS);
}
play((t) => { const f = t < CUT - 1e-6; A.visible = f; B.visible = !f; (f ? first : thanks)(t); snow(t); }, 24);
