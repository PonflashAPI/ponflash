// What the promo films share: the room, the type, the mascot, the coins, the weather. Nothing is simulated: every
// frame is drawn from its time alone, so any frame can be drawn on its own and several pages can share the work.
import * as T from 'three';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import ttf from 'dejavu-fonts-ttf/ttf/DejaVuSansMono-Bold.ttf';
import { buildMascot, boltShape } from '../../src/hero3d.js';

const { lerp, clamp } = T.MathUtils;
const span = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const io = (x) => x * x * (3 - 2 * x), out = (x) => 1 - Math.pow(1 - x, 4);
const back = (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const W = 1920, H = 1080;

// ---- renderer, room and light
const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H, false);
renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, 0.5, 200);
const studio = new T.Scene();
const card = (color, power, p, s) => { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) })); m.position.set(...p); m.scale.set(...s); m.lookAt(0, 0, 0); studio.add(m); };
studio.add(new T.Mesh(new T.SphereGeometry(20), new T.MeshBasicMaterial({ color: '#08150d', side: T.BackSide })));
card('#fff1cf', 9, [6, 7, 8], [6, 5, 0.1]); card('#ffffff', 3.4, [-9, 3, 7], [2.4, 9, 0.1]); card('#b8ff2a', 7, [-7, 4, -8], [2, 9, 0.1]); card('#2bff88', 4, [9, 1, -7], [2, 8, 0.1]); card('#e9ffd0', 1.2, [0, -7, 3], [10, 5, 0.1]);
scene.environment = new T.PMREMGenerator(renderer).fromScene(studio, 0.02).texture; scene.environmentIntensity = 0.7;
const key = new T.DirectionalLight('#fff0cf', 2.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
Object.assign(key.shadow.camera, { left: -11, right: 11, top: 10, bottom: -6, near: 1, far: 50 }); key.position.set(7, 14, 14);
const rim = new T.DirectionalLight('#c8ff3d', 3.4); rim.position.set(-8, 6, -8);
scene.add(key, key.target, rim, new T.HemisphereLight('#cfeedd', '#0a5c2e', 0.4));

const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const disc = (stops) => canvasTex(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
const HORIZON = '#04180c';
const dome = new T.Mesh(new T.SphereGeometry(90, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 p;void main(){float h=max(p.y,0.);vec3 c=mix(vec3(.006,.036,.017),vec3(.001,.006,.003),smoothstep(0.,.5,h));c+=vec3(.02,.07,.011)*exp(-dot(p.xy-vec2(.06,.05),p.xy-vec2(.06,.05))*16.)*step(p.z,0.);gl_FragColor=vec4(c,1.);}' })); scene.add(dome);
// two soft ridges far away, like the ones behind the site
for (const [z, c, a, s] of [[-60, '#072a14', 7, 3], [-46, '#04180a', 4.5, 8]]) {
  const r = seeded(s * 991), sh = new T.Shape(); sh.moveTo(-90, -2); let y = a * 0.6;
  for (let x = -90; x <= 90; x += 3) { y = clamp(y + (r() - 0.5) * 3.4, a * 0.25, a * 1.5); sh.lineTo(x, y); }
  sh.lineTo(90, -2); const m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: c })); m.position.z = z; scene.add(m);
}
const floor = new Reflector(new T.PlaneGeometry(160, 160), { textureWidth: W, textureHeight: H, clipBias: 0.003, multisample: 4, shader: {
  name: 'Floor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, cx: { value: 0 } },
  vertexShader: 'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;void main(){vUv=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float cx;varying vec4 vUv;varying vec3 vW;
    void main(){vec2 u=vUv.xy/vUv.w;vec3 s=vec3(0.);float n=0.;
    for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){float w=exp(-float(i*i+j*j)*.16);s+=texture2D(tDiffuse,u+vec2(float(i)*.0011,float(j)*.0024)).rgb*w;n+=w;}
    float d=length(vW.xz-vec2(cx,2.));vec3 base=vec3(.006,.026,.013)+vec3(.011,.045,.011)*exp(-d*d*.012);
    vec3 c=base+min(s/n,vec3(1.4))*.26;gl_FragColor=vec4(mix(c,vec3(.006,.036,.017),smoothstep(24.,62.,d)),1.);}` } });
floor.rotation.x = -Math.PI / 2; scene.add(floor);
const ridges = scene.children.filter((m) => m.geometry?.type === 'ShapeGeometry');

// ---- type: every letter its own block of glossy plastic, metal or light
const font = new Font(new TTFLoader().parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.byteLength)));
const phys = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, ...o });
const PAINT = {
  white: [phys('#f6ffe9', { emissive: '#b9d6b4', emissiveIntensity: 0.28 }), phys('#0f7a3c', { roughness: 0.35 })],
  lime: [phys('#c8f400', { emissive: '#a6d800', emissiveIntensity: 0.5 }), phys('#3f7d00', { roughness: 0.35 })],
  ink: [phys('#0c1410'), phys('#26302b', { metalness: 0.8 })],
  soft: [phys('#cfe8cf', { emissive: '#86a88a', emissiveIntensity: 0.4 }), phys('#0b4a25')],
};
const glyphs = new Map(), ADV = 0.602 / 0.729 * 1; // set by measuring below
function glyph(ch, size) {
  const k = ch + size;
  if (!glyphs.has(k)) { const g = new TextGeometry(ch, { font, size, depth: size * 0.22, curveSegments: 8, bevelEnabled: true, bevelSize: size * 0.016, bevelThickness: size * 0.03, bevelSegments: 4 }); glyphs.set(k, g); }
  return glyphs.get(k);
}
const step = font.data.glyphs.n.ha / font.data.resolution; void ADV;
function type(parent, str, size, paint, x, y, z = 0, align = 'left') {
  const g = new T.Group(), adv = step * size * 0.97, w = adv * str.length;
  g.position.set(align === 'center' ? x - w / 2 : x, y, z); g.letters = [];
  [...str].forEach((ch, i) => { if (ch === ' ') return; const m = new T.Mesh(glyph(ch, size), PAINT[paint]); m.position.x = i * adv; m.castShadow = true; m.userData = { x: i * adv, i }; g.add(m); g.letters.push(m); });
  g.size = size; g.width = w; parent.add(g); return g;
}
// letters drop in one after another and settle with a bounce; they leave by flying up
function enter(g, t, at, { gap = 0.028, d = 0.5, from = 'drop', leave = 1e9 } = {}) {
  let any = false;
  for (const m of g.letters) {
    const k = span(t, at + m.userData.i * gap, at + m.userData.i * gap + d), q = span(t, leave + m.userData.i * 0.008, leave + m.userData.i * 0.008 + 0.22);
    m.visible = k > 0 && q < 1; any ||= m.visible; if (!m.visible) continue;
    const e = 1 - back(k);
    if (from === 'drop') { m.position.set(m.userData.x, e * 3.2, e * 1.4); m.rotation.set(e * -1.5, e * 0.5, 0); }
    else if (from === 'spin') { m.position.set(m.userData.x + e * g.size * 0.3, 0, e * 2); m.rotation.set(0, e * 2.6, 0); }
    else { const s = Math.pow(1 - k, 3); m.position.set(m.userData.x, 0, s * 9); m.rotation.set(0, 0, 0); }
    if (q) { m.position.y += q * q * 5; m.rotation.x += q * 1.6; }
    m.scale.setScalar(Math.max(0.001, Math.min(1, k * 3)) * (1 - q * 0.6));
  }
  g.visible = any;
}

// ---- things
const boltGeo = new T.ExtrudeGeometry(boltShape(), { depth: 0.22, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 6 }); boltGeo.center();
const silver = new T.MeshPhysicalMaterial({ color: '#e8eeec', metalness: 1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5, emissive: '#b9c4c0', emissiveIntensity: 0.4 });
const coinEdge = phys('#9bd000', { metalness: 0.5, roughness: 0.25 }), coinFace = phys('#ccff00', { emissive: '#a8dc00', emissiveIntensity: 0.42 });
function coin(parent, r = 1) {
  const g = new T.Group(), c = new T.Mesh(new T.CylinderGeometry(1, 1, 0.2, 72), [coinEdge, coinFace, coinFace]); c.rotation.x = Math.PI / 2;
  const ring = new T.Mesh(new T.TorusGeometry(0.97, 0.075, 18, 90), coinEdge);
  g.add(c, ring);
  for (const s of [1, -1]) { const b = new T.Mesh(boltGeo, silver); b.scale.set(0.74, 0.84, 0.6); b.position.z = s * 0.15; b.rotation.set(0, s < 0 ? Math.PI : 0, -0.32 * s); g.add(b); }
  g.traverse((m) => { m.castShadow = true; }); g.scale.setScalar(r); parent.add(g); return g;
}
const glowPlane = (parent, w, h, stops, blend = T.AdditiveBlending) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: disc(stops), transparent: true, depthWrite: false, blending: blend })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; parent.add(m); return m; };

const hero = new T.Group(); scene.add(hero);
const M = buildMascot({}); hero.add(M.root);
const shade = glowPlane(hero, 3.6, 2.8, [[0, 'rgba(0,8,3,.95)'], [0.55, 'rgba(0,8,3,.5)'], [1, 'rgba(0,8,3,0)']], T.NormalBlending);
const spill = glowPlane(hero, 9, 6, [[0, 'rgba(150,255,50,.34)'], [0.5, 'rgba(40,160,60,.12)'], [1, 'rgba(0,40,10,0)']]); spill.position.y = 0.02;
const zap = new T.PointLight('#c8ff50', 0, 12, 1.4); zap.position.set(-1.6, 2.4, 1.6); M.root.add(zap);
const trails = Array.from({ length: 10 }, (_, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(8 * 18), 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(['#f7ffd8', '#c8ff2e', '#5dffa0'][i % 3]).multiplyScalar(1.5), transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.frustumCulled = false; scene.add(m); return m; });

/** Poses the mascot. run 0..1, dir +1 right / -1 left, phase in radians, carry: hands out in front, cheer: hands up, shake: says no. */
function pose(t, { x = 0, y = 0, z = 0, s = 1, run = 0, dir = 1, phase = t * 20, carry = 0, cheer = 0, shake = 0, turn = -0.3, lookX = 0, lookY = 0, squash = 0, show = true }) {
  hero.visible = show; if (!show) { trails.forEach((m) => { m.visible = false; }); return; }
  y = Math.max(0, y); hero.position.set(x, 0, z); hero.scale.setScalar(s); M.root.position.y = y; shade.material.opacity = 1 / (1 + y * 0.9);
  const breathe = Math.sin(t * 2.6);
  M.root.rotation.y = lerp(turn, dir * 1.12, run); M.root.scale.set(1 + squash * 0.12, 1 - squash * 0.16, 1 + squash * 0.12);
  M.hips.position.y = 1 + breathe * 0.012 * (1 - run) + run * (0.1 + Math.abs(Math.sin(phase)) * 0.16);
  M.torso.rotation.set(run * 0.36 - cheer * 0.08, 0, Math.sin(t * 1.4) * 0.02 * (1 - run));
  const no = Math.sin(t * 15) * 0.42 * shake;
  M.head.rotation.set(lerp(lookY * 0.13, -0.26, run) + Math.sin(phase * 2) * 0.03 * run, no + lookX * 0.24 * (1 - run) - dir * run * 0.35, Math.sin(t * 1.4 + 0.6) * 0.035 + cheer * Math.sin(t * 9) * 0.05);
  const sw = Math.sin(phase);
  [[M.armL, -1, sw], [M.armR, 1, -sw]].forEach(([A, sd, q]) => {
    let ax = lerp(0.12, -q * 1.25, run), az = lerp(sd * 0.85, sd * 0.18, run), bx = lerp(0.1, -1.55, run), bz = lerp(-sd * 1.75, 0, run);
    ax = lerp(ax, -1.25, carry); az = lerp(az, sd * 0.1, carry); bx = lerp(bx, -0.35, carry); bz = lerp(bz, -sd * 0.25, carry);
    ax = lerp(ax, -0.5, cheer); az = lerp(az, sd * (2.0 + Math.sin(t * 13 + sd) * 0.16), cheer); bx = lerp(bx, -0.2, cheer); bz = lerp(bz, sd * 0.35, cheer);
    A.a.rotation.set(ax, 0, az); A.b.rotation.set(bx, 0, bz);
  });
  [[M.legL, -1, -sw], [M.legR, 1, sw]].forEach(([L, sd, q]) => {
    const tuck = clamp(y * 0.7, 0, 1) * (1 - run);
    L.a.rotation.set(-q * 1.15 * run - 0.2 * run - tuck * 0.6, 0, lerp(sd * 0.16, 0, run) + sd * tuck * 0.35);
    L.b.rotation.set(run * (0.7 + Math.max(0, -Math.cos(phase + (sd > 0 ? Math.PI : 0))) * 1.1) + tuck * 1.1, 0, lerp(-sd * 0.16, 0, run));
  });
  const shut = (t * 0.41) % 1 > 0.955 ? 0.1 : 1;
  for (const { e, p, brow, s: sd } of M.eyes) { e.scale.y = shut; p.position.x = lookX * 0.12 * (1 - run); p.position.y = -lookY * 0.075; brow.position.y = 1.58 - run * 0.1 + cheer * 0.08; brow.rotation.z = Math.PI / 2 - sd * (0.16 - run * 0.45 - shake * 0.4); }
  zap.intensity = run * (2.5 + 4 * seeded(1 + Math.floor(t * 30) * 7919)());
  const pos = M.capeGeo.attributes.position, fly = Math.max(run, clamp(y * 0.4, 0, 0.8));
  for (let i = 0; i < pos.count; i++) {
    const u = (i % 15) / 14, v = Math.floor(i / 15) / 20, wide = lerp(0.62, 1.75, Math.pow(v, 0.75));
    const wave = Math.sin(v * 6 - t * 13 * Math.max(0.2, 0.2) + u * 2.4 - phase * 0.7 * run) * v * lerp(0.07, 0.2, fly), lift = lerp(0.2, 1.1, fly), len = 1.65 * v;
    pos.setXYZ(i, (u - 0.5) * wide, -Math.cos(lift) * len + wave * fly, -Math.sin(lift) * len - 0.05 + wave * (1 - fly * 0.5) + Math.cos((u - 0.5) * Math.PI) * 0.1 * v);
  }
  pos.needsUpdate = true; M.capeGeo.computeVertexNormals();
  M.pupHead.rotation.set(lookY * 0.2 - run * 0.15, lookX * 0.5 * (1 - run) - no, Math.sin(t * 2) * 0.08);
  M.ears.forEach((e, i) => { const sd = i ? 1 : -1; e.rotation.z = sd * (Math.sin(t * 2 + i) * 0.05 + fly * (0.9 + Math.sin(phase * 1.7 + i) * 0.25)); e.rotation.x = -run * 0.7; });
  M.tail.rotation.z = Math.sin(t * 13) * 0.55;
  M.puffs.forEach((m, i) => { const q = (t * 0.45 + i / 4) % 1; m.position.set(0.7 + Math.sin(q * 5 + i) * 0.08, 2.88 + q * (1 - run * 0.7), -0.35 - run * q * 2.2); m.scale.setScalar(0.07 + q * 0.19); m.material.opacity = 0.42 * (1 - q) * Math.min(1, q * 6); });
  // lightning trailing behind him
  trails.forEach((m, i) => {
    const r = seeded(1 + Math.floor(t * 20) * 131 + i * 9973); r(); r();
    m.visible = run > 0.2 && r() < run * 0.85; if (!m.visible) return;
    const y0 = (0.4 + r() * 3.8) * s, reach = (3 + r() * 5) * s * (0.4 + run), zz = z - (2.2 - r() * 0.9) * s, a = m.geometry.attributes.position; let k = 0, px = x - dir * 0.5 * s, py = y0, pw = 0.07 * s;
    for (let q = 1; q <= 8; q++) { const nx = x - dir * (0.5 * s + (q / 8) * reach), ny = y0 + (r() - 0.5) * 0.7 * s, nw = 0.07 * s * (1 - q / 8) + 0.006; for (const [vx, vy] of [[px, py + pw], [px, py - pw], [nx, ny + nw], [nx, ny + nw], [px, py - pw], [nx, ny - nw]]) a.setXYZ(k++, vx, vy, zz); px = nx; py = ny; pw = nw; }
    a.needsUpdate = true;
  });
}

// drifting code and sparks, so the air has depth
const WORDS = ['GET /v1/quote-assets', 'flash(route, amountIn)', 'quoteMany(routes)', 'poolManager.unlock()', 'isPons(token) = true', 'profit > 0', 'settle()', 'minProfit', 'take(ETH)'];
const codeTex = WORDS.map((w) => canvasTex(1024, 96, (g) => { g.font = '700 58px PF'; g.fillStyle = '#8dff7a'; g.textAlign = 'center'; g.fillText(w, 512, 66); }));
const r0 = seeded(4242);
const code = Array.from({ length: 46 }, (_, i) => { const m = new T.Mesh(new T.PlaneGeometry(8, 0.75), new T.MeshBasicMaterial({ map: codeTex[i % WORDS.length], transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.035 + r0() * 0.085 })); m.userData = { x: r0() * 70, y: 0.6 + r0() * 15, z: -7 - r0() * 20, v: 0.8 + r0() * 2.4 }; scene.add(m); return m; });
const sparks = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 420 }, (_, i) => (i % 3 === 1 ? r0() * 10 : (r0() - 0.5) * (i % 3 ? 18 : 26))), 3)), new T.PointsMaterial({ size: 0.17, map: disc([[0, 'rgba(240,255,180,1)'], [0.2, 'rgba(180,255,80,.6)'], [0.5, 'rgba(60,200,70,.08)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.8 }));
const sparkBase = sparks.geometry.attributes.position.array.slice(); sparks.frustumCulled = false; scene.add(sparks);

// a strike from the sky on every cut
const strikeMat = new T.MeshBasicMaterial({ color: new T.Color('#e4ff70').multiplyScalar(5), transparent: true }); let strikes = [];
function lightning(t, hx, HITS) {
  strikes.forEach((m) => { scene.remove(m); m.geometry.dispose(); }); strikes = [];
  const h = HITS.find((q) => t >= q - 0.1 && t < q + 0.36); if (h === undefined) return;
  const r = seeded(77 + Math.round(h * 100) * 31 + Math.floor((t - h + 0.1) * 16) * 4001); r();
  strikeMat.opacity = 1 - span(t, h + 0.14, h + 0.36);
  const arc = (p, dx, n, w) => { const pts = [p.clone()]; for (let i = 0; i < n; i++) { p = p.clone().add(new T.Vector3(dx + (r() - 0.5) * 2.6, -(12 / 9) * (0.7 + r() * 0.6), (r() - 0.5) * 0.8)); pts.push(p); if (n > 5 && r() > 0.62) arc(p, (r() - 0.5) * 2.4, 3, w * 0.45); } const path = new T.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new T.LineCurve3(pts[i - 1], pts[i])); const m = new T.Mesh(new T.TubeGeometry(path, n * 6, w, 6), strikeMat); scene.add(m); strikes.push(m); };
  arc(new T.Vector3(hx + (r() - 0.5) * 4, 12.5, -1.5), 0, 9, 0.085);
}

const liquid = new T.MeshPhysicalMaterial({ color: '#7be000', emissive: '#6ccc00', emissiveIntensity: 0.85, roughness: 0.12, clearcoat: 1 });
const glass = new T.MeshPhysicalMaterial({ color: '#0c6b38', roughness: 0.25, clearcoat: 1, metalness: 0.15 }), gold = new T.MeshPhysicalMaterial({ color: '#ffc91a', metalness: 0.9, roughness: 0.22, clearcoat: 1 });
const view = (p, l) => { cam.position.set(...p); look.set(...l); }, look = new T.Vector3();
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const hop = (t, a, b, h) => { const k = span(t, a, b); return 4 * h * k * (1 - k); };

function silverPlate(parent) {
const plate = new T.Group(); 
{ const base = new T.Mesh(new RoundedBoxGeometry(9.6, 2.5, 0.7, 8, 0.32), new T.MeshPhysicalMaterial({ color: '#39433f', metalness: 1, roughness: 0.28 })), p = new T.Mesh(new RoundedBoxGeometry(9.2, 2.1, 0.8, 8, 0.36), silver); p.position.z = 0.08; p.castShadow = base.castShadow = true; plate.add(base, p); }
const face = new T.Shape(); { const w = 4.35, h = 0.92, q = 0.3; face.moveTo(-w + q, -h); face.lineTo(w - q, -h); face.quadraticCurveTo(w, -h, w, -h + q); face.lineTo(w, h - q); face.quadraticCurveTo(w, h, w - q, h); face.lineTo(-w + q, h); face.quadraticCurveTo(-w, h, -w, h - q); face.lineTo(-w, -h + q); face.quadraticCurveTo(-w, -h, -w + q, -h); }
const shine = new T.ShaderMaterial({ uniforms: { g: { value: -2 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 p;uniform float g;void main(){float y=p.y/.92;float v=y>-.02?mix(.34,.9,smoothstep(-.02,1.,y)):mix(.24,.8,smoothstep(-1.,-.02,y));
    v+=.03*sin(p.y*190.)*sin(p.x*3.+p.y*40.);float d=p.x-p.y*.35-g;v+=exp(-d*d*2.6)*.75+exp(-pow(d+1.1,2.)*22.)*.4;gl_FragColor=vec4(v*vec3(.965,1.,.985),1.);}` });
{ const m = new T.Mesh(new T.ShapeGeometry(face, 12), shine); m.position.z = 0.49; plate.add(m); }
const tick = type(plate, '$PONFLASH', 1.06, 'ink', 0, -0.5, 0.5, 'center');
parent.add(plate); return { plate, shine, tick };
}

/** Everything that moves by itself, then the camera shake and the flash of a strike. cx: where along the floor the camera is. */
function air(t, strikeX, HITS, cx = 0) {
  floor.position.x = cx; floor.material.uniforms.cx.value = cx; dome.position.x = cx; ridges.forEach((m, i) => { m.position.x = cx * (i ? 0.8 : 0.88); });
  key.position.x = cx + 7; key.target.position.x = cx; rim.position.x = cx - 8; sparks.position.x = cx;
  const wrap = (v) => ((v % 70) + 70) % 70 - 35;
  code.forEach((m) => { const u = m.userData; m.position.set(cx + wrap(u.x - t * u.v - cx * 0.7), u.y, u.z); });
  const sp = sparks.geometry.attributes.position; for (let i = 0; i < sp.count; i++) { sp.setX(i, sparkBase[i * 3] + Math.sin(t * 0.7 + i) * 0.4); sp.setY(i, (sparkBase[i * 3 + 1] + t * (0.25 + (i % 7) * 0.08)) % 10); } sp.needsUpdate = true;
  lightning(t, strikeX, HITS);
  const last = HITS.filter((h) => h <= t).at(-1), sh = last === undefined ? 0 : Math.exp(-(t - last) * 7) * 0.32;
  cam.position.x += Math.sin(t * 91) * sh; cam.position.y += Math.cos(t * 77) * sh; cam.lookAt(look);
  const f = HITS.reduce((m, h) => Math.max(m, t >= h ? Math.pow(Math.max(0, 1 - (t - h) / 0.34), 2.2) : 0), 0);
  document.querySelector('#flash').style.opacity = f * 0.9;
}
function play(draw, length) {
  const comp = new EffectComposer(renderer, new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4 }));
  comp.addPass(new RenderPass(scene, cam)); comp.addPass(new UnrealBloomPass(new T.Vector2(W, H), 0.2, 0.5, 1.25)); comp.addPass(new OutputPass());
  window.seek = (t) => { draw(t); comp.render(); }; window.LENGTH = length; window.ready = true;
}

export { T, RoundedBoxGeometry, lerp, clamp, span, io, out, back, seeded, scene, phys, PAINT, type, enter, boltGeo, silver, coinEdge, coinFace, coin, glowPlane, M, pose, disc, canvasTex, view, look, mix3, hop, air, play, silverPlate, liquid, glass, gold, code, r0 };
