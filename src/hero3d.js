// The Ponflash mascot: a little house in glasses who moonlights as a speedster, with a puppy on the roof.
// Everything is built from code (no model file). Bundled to js/hero3d.js by `npm run build`.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial,
  SphereGeometry, CapsuleGeometry, CylinderGeometry, TorusGeometry, ExtrudeGeometry, PlaneGeometry, BufferGeometry,
  Float32BufferAttribute, Shape, Path, Color, DirectionalLight, HemisphereLight, PMREMGenerator, CanvasTexture,
  RepeatWrapping, DoubleSide, SRGBColorSpace, NeutralToneMapping, PCFShadowMap, MathUtils, InstancedMesh, InstancedBufferAttribute,
  Object3D, AdditiveBlending, Points, PointsMaterial, PointLight, BackSide, BoxGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = { wall: '#8fdcc0', roof: '#0a7a40', suit: '#00903f', dark: '#07130b', gold: '#ffc91a', white: '#fbfff2', nose: '#19b563', pup: '#e2ae6a', pupDark: '#b57a3b', cape: '#0b5e33' };
const { lerp, clamp, damp } = MathUtils;
const ease = (t) => t * t * (3 - 2 * t);
const span = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

function paint(size, fn, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  fn(c.getContext('2d'), size);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  return t;
}
const feltTexture = () => paint(512, (g, n) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 16000; i++) {
    const v = 60 + Math.random() * 150, x = Math.random() * n, y = Math.random() * n, a = Math.random() * 6.3, l = 4 + Math.random() * 11;
    g.strokeStyle = `rgba(${v},${v},${v},.35)`;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.7) * l * 1.5, y + Math.sin(a + 0.7) * l * 1.5); g.stroke();
  }
});
// a performance knit: small chevrons, the way a real costume is woven
const knitTexture = () => paint(256, (g, n) => {
  g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, n, n); g.lineWidth = 5; g.lineCap = 'round';
  for (let y = 0; y < n; y += 16) for (let x = 0; x < n; x += 16) for (const s of [-1, 1]) {
    const v = 150 + Math.random() * 70; g.strokeStyle = `rgb(${v},${v},${v})`;
    g.beginPath(); g.moveTo(x + 8, y + 13); g.lineTo(x + 8 + s * 6, y + 3); g.stroke();
  }
}, 5);
const irisTexture = () => paint(512, (g, n) => {
  const c = n / 2;
  g.fillStyle = '#020604'; g.fillRect(0, 0, n, n);
  const base = g.createRadialGradient(c, c, 40, c, c, 230);
  base.addColorStop(0, '#d9ff4a'); base.addColorStop(0.4, '#43c94f'); base.addColorStop(0.8, '#06602f'); base.addColorStop(1, '#011008');
  g.fillStyle = base; g.beginPath(); g.arc(c, c, 232, 0, 7); g.fill();
  for (let i = 0; i < 520; i++) {
    const a = Math.random() * 6.3, r0 = 92 + Math.random() * 30, r1 = 140 + Math.random() * 84;
    g.strokeStyle = Math.random() < 0.55 ? `rgba(226,255,120,${0.1 + Math.random() * 0.25})` : `rgba(0,30,14,${0.15 + Math.random() * 0.3})`;
    g.lineWidth = 1 + Math.random() * 2.4; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a + 0.05) * r1, c + Math.sin(a + 0.05) * r1); g.stroke();
  }
  g.fillStyle = '#010302'; g.beginPath(); g.arc(c, c, 104, 0, 7); g.fill();
});

// Film-style skin for any lit material: light creeping round the terminator, and a coloured rim against the night.
function film(mat, { rim = '#c9ff52', power = 2.6, k = 0.85, sss = null } = {}) {
  const uRim = { value: new Color(rim).multiplyScalar(k) }, uS = { value: new Color(sss || mat.color).multiplyScalar(sss ? 0.5 : 0.16) };
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, rd) => {
    before?.call(mat, sh, rd);
    sh.uniforms.uRim = uRim; sh.uniforms.uSss = uS;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;uniform vec3 uSss;')
      .replace('#include <opaque_fragment>', `
        vec3 fv = normalize(vViewPosition);
        float fr = 1.0 - saturate(dot(normalize(normal), fv));
        float side = saturate(dot(normalize(normal), normalize(vec3(-.75, .35, -.45))) + .35);
        outgoingLight += uRim * pow(fr, ${power.toFixed(2)}) * side;
        outgoingLight += uSss * pow(fr, 1.4) * .55;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `film${power}${mat.userData.fur || ''}`;
  return mat;
}

// Fur: the surface drawn again in thin shells, each keeping fewer strands than the one below.
function fur(geo, color, { shells = 12, len = 0.05, density = 34, droop = 0.4, tip = '#fff3d6', root = 0.42 } = {}) {
  const g = geo.clone();
  g.setAttribute('aShell', new InstancedBufferAttribute(new Float32Array(Array.from({ length: shells }, (_, i) => (i + 1) / shells)), 1));
  const mat = new MeshStandardMaterial({ color, roughness: 1 });
  mat.userData.fur = `fur${density}r${root}`;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uLen: { value: len }, uDroop: { value: droop }, uTip: { value: new Color(tip) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShell;uniform float uLen;uniform float uDroop;varying float vShell;varying vec3 vBase;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShell=aShell;vBase=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz))/length(modelMatrix[1].xyz);transformed+=objectNormal*uLen*aShell;transformed.y-=uLen*uDroop*aShell*aShell;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vShell;varying vec3 vBase;uniform vec3 uTip;
      float fh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 fp=vBase*${density.toFixed(1)};vec3 fi=floor(fp);float hh=fh(fi);
        if(length(fract(fp)-.5-.18*(vec3(hh,fh(fi+3.),fh(fi+7.))-.5))>.62*(1.-vShell*.72)||hh<vShell*.86)discard;
        diffuseColor.rgb*=mix(${root.toFixed(2)},1.1,vShell);diffuseColor.rgb=mix(diffuseColor.rgb,uTip,vShell*vShell*.32*hh);`);
  };
  film(mat, { power: 2, k: 0.7 });
  const m = new InstancedMesh(g, mat, shells), o = new Object3D();
  for (let i = 0; i < shells; i++) m.setMatrixAt(i, o.matrix);
  m.frustumCulled = false; m.receiveShadow = true;
  return m;
}

export const boltShape = () => {
  const s = new Shape();
  [[0.12, 1], [-0.42, -0.08], [-0.06, -0.08], [-0.2, -1], [0.44, 0.2], [0.07, 0.2], [0.4, 1]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
function roundRect(s, x, y, w, h, r) {
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function buildMascot({ lite = false } = {}) {
  const bump = feltTexture(), knit = knitTexture();
  const felt = (color, o = {}) => film(new MeshPhysicalMaterial({ color, roughness: 0.95, bumpMap: bump, bumpScale: 2.4, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new Color(color).lerp(new Color('#ffffff'), 0.55), ...o }));
  const cloth = (color, o = {}) => film(new MeshPhysicalMaterial({ color, roughness: 0.55, bumpMap: knit, bumpScale: 1.1, sheen: 0.7, sheenRoughness: 0.35, sheenColor: '#9dffb4', clearcoat: 0.18, clearcoatRoughness: 0.45, ...o }));
  const gloss = (color, o = {}) => film(new MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, ...o }), { k: 0.5, power: 3.2 });
  const M = {
    wall: felt(C.wall), roof: felt(C.roof, { roughness: 0.8 }), suit: cloth(C.suit), suitDark: cloth('#005a2a'), cape: cloth('#0b6a3a', { side: DoubleSide, roughness: 0.42, sheen: 1 }), white: cloth(C.white, { sheenColor: '#ffffff' }), pup: felt(C.pup), pupDark: felt(C.pupDark),
    brick: felt('#c9f0dc'), dark: gloss(C.dark), gold: gloss(C.gold, { metalness: 0.85, roughness: 0.26 }), nose: gloss(C.nose, { roughness: 0.3 }), eye: gloss('#050805', { roughness: 0.05 }), glint: new MeshBasicMaterial({ color: '#ffffff' }),
    sclera: gloss('#f4fbef', { roughness: 0.18 }), iris: new MeshPhysicalMaterial({ map: irisTexture(), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, emissive: '#1c5a1e', emissiveIntensity: 0.5 }),
    lens: new MeshPhysicalMaterial({ color: '#e9fff2', transparent: true, opacity: 0.1, roughness: 0.02, clearcoat: 1, envMapIntensity: 2.2 }),
    lamp: new MeshStandardMaterial({ color: '#ffe9a0', emissive: '#ffb52e', emissiveIntensity: 2.4, roughness: 0.4 }),
    sole: gloss('#e9ffb0', { emissive: '#aaff00', emissiveIntensity: 0.9 }),
  };
  const add = (parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
    const m = new Mesh(geo, mat);
    m.position.set(...p); m.rotation.set(...r); m.scale.set(...s);
    m.castShadow = mat !== M.lens && mat !== M.glint && mat !== M.lamp; m.receiveShadow = m.castShadow;
    parent.add(m);
    return m;
  };
  const group = (parent, p = [0, 0, 0]) => { const g = new Group(); g.position.set(...p); parent.add(g); return g; };
  const ball = new SphereGeometry(1, 56, 40);
  const boltGeo = new ExtrudeGeometry(boltShape(), { depth: 0.22, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 6 });
  boltGeo.center();

  const root = new Group();
  const hips = group(root, [0, 1.0, 0]);

  // ---- body
  const torso = group(hips);
  add(torso, new CapsuleGeometry(0.5, 0.42, 12, 32), M.suit, [0, 0.45, 0], [0, 0, 0], [1.05, 1, 0.86]);
  add(torso, new TorusGeometry(0.5, 0.075, 14, 48), M.gold, [0, 0.13, 0], [Math.PI / 2, 0, 0], [1.04, 0.87, 1]);
  add(torso, new CylinderGeometry(0.27, 0.27, 0.08, 40), M.dark, [0, 0.55, 0.43], [Math.PI / 2 - 0.06, 0, 0]);
  add(torso, boltGeo, M.gold, [0, 0.55, 0.49], [-0.06, 0, -0.12], [0.2, 0.2, 0.2]);

  add(torso, new TorusGeometry(0.29, 0.035, 14, 56), M.gold, [0, 0.55, 0.455], [-0.06, 0, 0]);
  add(torso, new RoundedBoxGeometry(0.24, 0.2, 0.1, 4, 0.04), M.gold, [0, 0.13, 0.45]);
  add(torso, boltGeo, M.dark, [0, 0.13, 0.51], [0, 0, -0.12], [0.08, 0.08, 0.08]);
  for (const s of [-1, 1]) { // costume panels and piping down each side
    add(torso, new CapsuleGeometry(0.1, 0.5, 8, 20), M.suitDark, [s * 0.44, 0.42, 0.02], [0, 0, s * 0.03], [0.9, 1, 2.4]);
    add(torso, new TorusGeometry(0.62, 0.018, 8, 48, 1.3), M.gold, [s * 0.02, 0.5, 0.0], [0, s * 0.85, Math.PI / 2 - 0.65], [1.05, 0.85, 0.74]);
  }

  // ---- limbs: each has a shoulder/hip pivot and an elbow/knee pivot
  const limb = (x, y, len, r, mat, endMat, foot) => {
    const a = group(foot ? hips : torso, [x, y, 0]);
    add(a, new CapsuleGeometry(r, len, 8, 20), mat, [0, -len / 2, 0]);
    const b = group(a, [0, -len, 0]);
    add(b, new CapsuleGeometry(r * 0.96, len * 0.8, 8, 20), foot ? endMat : mat, [0, -len * 0.45, 0]);
    if (foot) {
      add(b, ball, endMat, [0, -len * 0.98, 0.1], [0, 0, 0], [0.23, 0.17, 0.34]);
      add(b, new TorusGeometry(r * 1.05, 0.05, 14, 40), M.dark, [0, -len * 0.18, 0], [Math.PI / 2, 0, 0]);
      add(b, new TorusGeometry(r * 1.0, 0.03, 12, 40), M.white, [0, -len * 0.34, 0], [Math.PI / 2, 0, 0]);
      add(b, new RoundedBoxGeometry(0.4, 0.09, 0.66, 5, 0.045), M.sole, [0, -len * 0.98 - 0.13, 0.1]);
      for (let i = 0; i < 3; i++) add(b, new CapsuleGeometry(0.022, 0.16, 4, 10), M.white, [0, -len * 0.98 + 0.15 - i * 0.035, 0.18 + i * 0.075], [0, 0, Math.PI / 2]);
      add(b, boltGeo, M.white, [Math.sign(x) * 0.22, -len * 0.62, -0.1], [0.3, Math.PI / 2, 0.5], [0.2, 0.26, 0.2]);
    } else {
      add(b, ball, endMat, [0, -len * 1.02, 0], [0, 0, 0], [0.2, 0.2, 0.2]);
      add(b, ball, endMat, [-Math.sign(x) * 0.12, -len * 0.9, 0.1], [0, 0, 0], [0.09, 0.11, 0.09]);
      for (let i = -1; i <= 1; i++) add(b, ball, endMat, [i * 0.085, -len * 1.02 - 0.12, 0.07], [0.3, 0, 0], [0.058, 0.12, 0.07]);
      add(b, new TorusGeometry(r * 1.02, 0.03, 12, 36), M.dark, [0, -len * 0.6, 0], [Math.PI / 2, 0, 0]);
      add(b, new TorusGeometry(r * 1.1, 0.045, 14, 40), M.gold, [0, -len * 0.72, 0], [Math.PI / 2, 0, 0]);
    }
    return { a, b };
  };
  const armL = limb(-0.55, 0.78, 0.4, 0.14, M.suit, M.white, false), armR = limb(0.55, 0.78, 0.4, 0.14, M.suit, M.white, false);
  const legL = limb(-0.24, 0.02, 0.42, 0.18, M.suit, M.gold, true), legR = limb(0.24, 0.02, 0.42, 0.18, M.suit, M.gold, true);

  // ---- the house head
  const head = group(torso, [0, 1.12, 0]);
  const W = 1.12, H = 1.5, PEAK = 2.3, D = 1.5;
  const face = new Shape();
  face.moveTo(-W + 0.35, 0); face.lineTo(W - 0.35, 0); face.quadraticCurveTo(W, 0, W, 0.35); face.lineTo(W, H); face.lineTo(0, PEAK); face.lineTo(-W, H); face.lineTo(-W, 0.35); face.quadraticCurveTo(-W, 0, -W + 0.35, 0);
  const headGeo = new ExtrudeGeometry(face, { depth: D - 0.3, bevelEnabled: true, bevelSize: 0.13, bevelThickness: 0.15, bevelSegments: 8, curveSegments: 16 });
  headGeo.translate(0, 0.12, -(D - 0.3) / 2);
  add(head, headGeo, M.wall);
  head.add(fur(headGeo, C.wall, { shells: lite ? 5 : 10, len: 0.034, density: 74, droop: 0.2, tip: '#c8ffe6', root: 0.74 }));
  const slope = Math.atan2(PEAK - H, W), roofLen = Math.hypot(PEAK - H, W) + 0.52;
  for (const s of [-1, 1]) add(head, new RoundedBoxGeometry(roofLen, 0.24, D + 0.5, 5, 0.1), M.roof, [s * (W / 2 + 0.16), (H + PEAK) / 2 + 0.24, 0], [0, 0, -s * slope]);
  // shingles, laid in rows that overlap like a real roof
  {
    const rows = 7, cols = 7, tile = new RoundedBoxGeometry(roofLen / rows + 0.09, 0.075, (D + 0.5) / cols - 0.018, 3, 0.03), o = new Object3D(), tint = new Color();
    for (const s of [-1, 1]) {
      const side = group(head, [s * (W / 2 + 0.16), (H + PEAK) / 2 + 0.24, 0]); side.rotation.z = -s * slope;
      const im = new InstancedMesh(tile, M.roof.clone(), rows * cols + rows); im.material.color.set('#ffffff'); film(im.material); im.castShadow = im.receiveShadow = true;
      let n = 0;
      for (let i = 0; i < rows; i++) for (let j = 0; j <= cols; j++) {
        const half = i % 2, zz = -(D + 0.5) / 2 + ((j + (half ? 0 : 0.5)) * (D + 0.5)) / cols;
        if (!half && j === cols) continue;
        o.position.set(s * (-roofLen / 2 + ((i + 0.5) * roofLen) / rows), 0.13 + Math.random() * 0.012, clamp(zz, -0.93, 0.93)); o.rotation.set((Math.random() - 0.5) * 0.05, 0, -s * 0.13 + (Math.random() - 0.5) * 0.04); o.updateMatrix();
        im.setMatrixAt(n, o.matrix); im.setColorAt(n++, tint.set(C.roof).offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.07));
      }
      im.count = n; side.add(im);
    }
    add(head, new CapsuleGeometry(0.1, D + 0.36, 8, 24), M.roof, [0, PEAK + 0.45, 0], [Math.PI / 2, 0, 0]);
  }
  // an attic window with the light on
  add(head, new CylinderGeometry(0.2, 0.2, 0.05, 48), M.lamp, [0, 1.88, D / 2 + 0.03], [Math.PI / 2, 0, 0]);
  add(head, new TorusGeometry(0.21, 0.042, 14, 56), M.white, [0, 1.88, D / 2 + 0.06]);
  add(head, new CapsuleGeometry(0.018, 0.36, 4, 10), M.white, [0, 1.88, D / 2 + 0.07]); add(head, new CapsuleGeometry(0.018, 0.36, 4, 10), M.white, [0, 1.88, D / 2 + 0.07], [0, 0, Math.PI / 2]);
  const glow = new PointLight('#ffb84a', 1.4, 2.2, 1.6); glow.position.set(0, 1.86, D / 2 + 0.45); head.add(glow);
  // a brick chimney
  for (let y = 0; y < 5; y++) for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, off = y % 2 ? 0.045 : -0.045; add(head, new RoundedBoxGeometry(0.2, 0.105, 0.1, 2, 0.022), M.brick, [0.7 + Math.sin(a) * 0.13 + Math.cos(a) * off, 2.2 + y * 0.115, -0.35 + Math.cos(a) * 0.13 - Math.sin(a) * off], [0, a, 0]); }
  add(head, new RoundedBoxGeometry(0.26, 0.62, 0.26, 4, 0.05), M.dark, [0.7, 2.4, -0.35]);
  add(head, new RoundedBoxGeometry(0.44, 0.15, 0.44, 4, 0.05), M.roof, [0.7, 2.74, -0.35]);

  // the mask, wrapped round the front and the sides
  const mask = new Shape();
  roundRect(mask, -1.3, 0.56, 2.6, 0.78, 0.2);
  const maskGeo = new ExtrudeGeometry(mask, { depth: D + 0.02, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 });
  maskGeo.translate(0, 0.12, -(D + 0.02) / 2);
  add(head, maskGeo, M.suit);
  // speedster bolts on the sides of the mask
  for (const s of [-1, 1]) add(head, boltGeo, M.gold, [s * 1.42, 1.34, -0.1], [0.55, s * 1.25, s * -0.34], [0.55, 0.62, 0.62]);

  const Z = D / 2 + 0.03;
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = group(head, [s * 0.52, 1.07, Z]);
    add(e, ball, M.sclera, [0, 0, 0], [0, 0, 0], [0.31, 0.29, 0.09]);
    const p = group(e, [0, 0, 0.055]);
    add(p, ball, M.eye, [0, 0, -0.012], [0, 0, 0], [0.185, 0.205, 0.05]);
    const ir = add(p, new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.iris, [0, 0, 0.012], [Math.PI / 2, 0, 0], [0.172, 0.05, 0.19]);
    { const q = ir.geometry.attributes.position, uv = ir.geometry.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, 0.5 + q.getX(i) * 0.47, 0.5 - q.getZ(i) * 0.47); }
    add(p, ball, M.glint, [0.055, 0.085, 0.055], [0, 0, 0], [0.036, 0.042, 0.016]); add(p, ball, M.glint, [-0.06, -0.07, 0.05], [0, 0, 0], [0.016, 0.018, 0.01]);
    const brow = add(head, new CapsuleGeometry(0.052, 0.36, 8, 20), M.suitDark, [s * 0.52, 1.58, Z + 0.16], [0, 0, Math.PI / 2 - s * 0.16], [1, 1, 0.8]);
    eyes.push({ e, p, brow, s });
    const fr = new Shape(); roundRect(fr, -0.47, -0.36, 0.94, 0.72, 0.16);
    const hole = new Path(); roundRect(hole, -0.365, -0.255, 0.73, 0.51, 0.1); fr.holes.push(hole);
    add(head, new ExtrudeGeometry(fr, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 10 }), M.dark, [s * 0.52, 1.07, Z + 0.13]);
    const ln = new Shape(); roundRect(ln, -0.38, -0.27, 0.76, 0.54, 0.1);
    add(head, new ExtrudeGeometry(ln, { depth: 0.01, bevelEnabled: false }), M.lens, [s * 0.52, 1.07, Z + 0.18]);
    add(head, new RoundedBoxGeometry(0.09, 0.12, 0.95, 3, 0.03), M.dark, [s * 1.34, 1.15, Z - 0.28]);
    add(head, new RoundedBoxGeometry(0.42, 0.12, 0.1, 3, 0.03), M.dark, [s * 1.16, 1.15, Z + 0.17]);
    add(head, ball, new MeshStandardMaterial({ color: '#7fe0b4', roughness: 1 }), [s * 0.84, 0.44, Z - 0.02], [0, 0, 0], [0.16, 0.09, 0.03]);
  }
  add(head, ball, M.nose, [0, 0.67, Z + 0.08], [0, 0, 0], [0.14, 0.1, 0.1]);
  add(head, new TorusGeometry(0.21, 0.034, 14, 40, Math.PI * 0.74), M.dark, [0.06, 0.5, Z + 0.01], [0, 0, Math.PI * 1.1]);
  add(head, ball, M.wall, [0.29, 0.5, Z - 0.02], [0, 0, 0], [0.06, 0.05, 0.05]);

  // chimney smoke
  const puffs = [];
  for (let i = 0; i < 4; i++) { const m = add(head, ball, new MeshStandardMaterial({ color: '#cfeedd', transparent: true, opacity: 0.8, roughness: 1, depthWrite: false }), [0.7, 2.9, -0.35]); m.castShadow = false; puffs.push(m); }

  // ---- sidekick
  const pup = group(head, [-0.2, 2.62, 0.38]);
  pup.scale.setScalar(0.92);
  const furry = (parent, color, p, r3, s, o = {}) => { add(parent, ball, color === C.pupDark ? M.pupDark : color === C.pup ? M.pup : M.white, p, r3, s); const f = fur(ball, color, { shells: lite ? 7 : 16, len: 0.26, density: 9, ...o }); f.position.set(...p); f.rotation.set(...r3); f.scale.set(...s); parent.add(f); return f; };
  furry(pup, C.pup, [0, 0.02, -0.24], [0, 0, 0], [0.31, 0.25, 0.39]);
  const pupHead = group(pup, [0, 0.36, 0.05]);
  furry(pupHead, C.pup, [0, 0, 0], [0, 0, 0], [0.3, 0.28, 0.27]);
  furry(pupHead, C.white, [0, -0.08, 0.22], [0, 0, 0], [0.145, 0.105, 0.13], { len: 0.2, density: 6 });
  add(pupHead, ball, M.nose, [0, -0.17, 0.32], [0.5, 0, 0], [0.045, 0.02, 0.05]);
  add(pupHead, ball, M.eye, [0, -0.03, 0.36], [0, 0, 0], [0.06, 0.045, 0.04]);
  const ears = [];
  for (const s of [-1, 1]) {
    add(pupHead, ball, M.suit, [s * 0.12, 0.07, 0.22], [0, s * 0.35, 0], [0.13, 0.1, 0.07]);
    add(pupHead, ball, M.eye, [s * 0.12, 0.07, 0.29], [0, 0, 0], [0.045, 0.055, 0.03]);
    const ear = group(pupHead, [s * 0.26, 0.14, 0]);
    furry(ear, C.pupDark, [s * 0.05, -0.16, 0.02], [0, 0, s * 0.25], [0.085, 0.19, 0.12], { len: 0.34, density: 7, tip: '#e8b070' });
    ears.push(ear);
    furry(pup, C.pup, [s * 0.24, -0.04, 0.2], [0, 0, 0], [0.105, 0.085, 0.145], { len: 0.3, density: 6 });
    add(pupHead, ball, M.glint, [s * 0.12 + 0.016, 0.092, 0.318], [0, 0, 0], [0.013, 0.013, 0.008]);
  }
  const tail = group(pup, [0, 0.12, -0.58]);
  add(tail, new CapsuleGeometry(0.06, 0.26, 6, 12), M.pup, [0, 0.16, 0]);

  // ---- cape: a sheet pinned at the neck, waved on the CPU
  const capeGeo = new PlaneGeometry(1, 1, 14, 20);
  const cape = new Mesh(capeGeo, M.cape);
  cape.castShadow = true;
  cape.position.set(0, 1.02, -0.36);
  torso.add(cape);
  add(torso, new TorusGeometry(0.36, 0.09, 12, 36), M.cape, [0, 1.0, 0], [Math.PI / 2, 0, 0], [1.1, 1, 1]);

  return { root, hips, torso, head, eyes, armL, armR, legL, legR, cape, capeGeo, puffs, pup, pupHead, ears, tail };
}

// jagged comic lightning: a flat ribbon through random points, rebuilt a few times a second while running
function makeBolts(n) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(8 * 6 * 3), 3));
    const m = new Mesh(geo, new MeshBasicMaterial({ color: ['#f7ffd8', '#c8ff2e', '#5dffa0'][i % 3], transparent: true, side: DoubleSide, depthWrite: false, blending: AdditiveBlending, toneMapped: false }));
    m.frustumCulled = false; m.visible = false;
    list.push(m);
  }
  return list;
}
function strike(m, reach) {
  const y0 = 0.3 + Math.random() * 3.6, z = -0.9 + Math.random() * 0.7, seg = 8;
  const pts = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg; pts.push([-0.5 - t * reach, y0 + (Math.random() - 0.5) * 0.75 * Math.sin(Math.PI * Math.min(1, t + 0.15)), 0.075 * (1 - t) + 0.006]); }
  const a = m.geometry.attributes.position; let k = 0;
  for (let i = 0; i < seg; i++) {
    const [x0, ya, w0] = pts[i], [x1, yb, w1] = pts[i + 1];
    for (const [x, y] of [[x0, ya + w0], [x0, ya - w0], [x1, yb + w1], [x1, yb + w1], [x0, ya - w0], [x1, yb - w1]]) a.setXYZ(k++, x, y, z);
  }
  a.needsUpdate = true;
}

/**
 * mountMascot(canvas, { spot, progress }) -> { dash(), destroy() } | null when WebGL is missing.
 * spot: the element whose box the mascot stands in (feet on its bottom edge). progress(): 0..1 through the hero's
 * scroll runway, or null when there is none.
 */
export function mountMascot(canvas, { spot, progress = () => 0, onReady } = {}) {
  let renderer;
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  // the studio he is lit in: one big warm softbox, a cool fill, lime strips behind
  const studio = new Scene();
  const card = (color, power, p, s) => { const m = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) })); m.position.set(...p); m.scale.set(...s); m.lookAt(0, 0, 0); studio.add(m); };
  studio.add(new Mesh(new SphereGeometry(20), new MeshBasicMaterial({ color: '#08150d', side: BackSide })));
  card('#fff1cf', 9, [6, 7, 8], [6, 5, 0.1]); card('#bfffe0', 2.2, [-9, 2, 6], [3, 8, 0.1]); card('#b8ff2a', 7, [-7, 4, -8], [2, 9, 0.1]); card('#2bff88', 4, [9, 1, -7], [2, 8, 0.1]); card('#e9ffd0', 1.2, [0, -7, 3], [10, 5, 0.1]);
  scene.environment = pm.fromScene(studio, 0.02).texture;
  scene.environmentIntensity = 0.62;
  const cam = new PerspectiveCamera(24, 1, 1, 100);
  cam.position.z = 24;
  const key = new DirectionalLight('#fff0cf', 2.5);
  key.position.set(5, 9, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -4, near: 1, far: 30 });
  scene.add(key, key.target, new HemisphereLight('#cfeedd', '#0a5c2e', 0.42));
  const rim = new DirectionalLight('#c8ff3d', 3.4);
  rim.position.set(-6, 4, -6);
  scene.add(rim);

  const lite = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) < 5;
  const M = buildMascot({ lite });
  const stage = new Group();
  stage.add(M.root);
  const bolts = makeBolts(still ? 0 : 9);
  bolts.forEach((b) => stage.add(b));
  scene.add(stage);
  // a pool of light under his boots, and dust in the beam
  const disc = (stops) => paint(256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
  const pool = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: disc([[0, 'rgba(200,255,70,.85)'], [0.35, 'rgba(60,220,90,.32)'], [1, 'rgba(0,60,20,0)']]), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.55 }));
  pool.position.set(0, 0.02, -0.4); pool.scale.set(6.4, 1.15, 1); stage.add(pool);
  const shade = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: disc([[0, 'rgba(0,8,3,.9)'], [0.6, 'rgba(0,8,3,.45)'], [1, 'rgba(0,8,3,0)']]), transparent: true, depthWrite: false }));
  shade.position.set(0, 0.06, -0.3); shade.scale.set(2.2, 0.36, 1); stage.add(shade);
  const N = still ? 0 : lite ? 30 : 80, dust = new Points(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(Array.from({ length: N * 3 }, (_, i) => (i % 3 === 1 ? Math.random() * 6 : (Math.random() - 0.5) * (i % 3 ? 5 : 8))), 3)),
    new PointsMaterial({ size: 0.34, map: disc([[0, 'rgba(240,255,180,1)'], [0.18, 'rgba(180,255,80,.6)'], [0.5, 'rgba(60,200,70,.08)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.75 }));
  dust.frustumCulled = false; stage.add(dust);
  const zap = new PointLight('#c8ff50', 0, 9, 1.4); zap.position.set(-1.6, 2.4, 1.6); stage.add(zap);
  const TALL = 5.75; // character height in its own units, feet to puppy

  let w = 0, h = 0, k = 1, baseX = 0, baseY = 0, size = 1;
  function layout() {
    const c = canvas.getBoundingClientRect(), s = spot.getBoundingClientRect();
    if (!c.width || !c.height) return;
    if (c.width !== w || c.height !== h) {
      w = c.width; h = c.height;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 800 ? 2 : 1.75));
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
    }
    k = (2 * cam.position.z * Math.tan(MathUtils.degToRad(cam.fov / 2))) / h;
    baseX = (s.left - c.left + s.width / 2 - w / 2) * k;
    baseY = (h / 2 - (s.bottom - c.top)) * k;
    size = (s.height * k) / TALL;
    if (still) draw(0);
  }

  const mouse = { x: 0, y: 0 };
  const onMove = (e) => { const c = canvas.getBoundingClientRect(); mouse.x = clamp(((e.clientX - c.left) / c.width) * 2 - 1, -1, 1); mouse.y = clamp(((e.clientY - c.top) / c.height) * 2 - 1, -1, 1); };
  addEventListener('pointermove', onMove, { passive: true });

  let run = 0, phase = 0, t = 0, look = { x: 0, y: 0 }, dashAt = -9, nextStrike = 0, blinkAt = 2, intro = 0;

  function pose(dt, real = dt) {
    const p = still ? 0 : progress();
    // where he is: standing, sprinting on the spot, then gone
    let off = ease(span(p, 0.34, 0.8)) * (w * k * 0.75 + 6 * size);
    let want = span(p, 0.02, 0.22);
    const d = t - dashAt; // a click: out on the right, back in from the left
    if (d < 1.9) {
      const far = w * k * 0.62 + 5 * size;
      want = 1;
      if (d < 0.35) off += 0;
      else if (d < 0.95) off += Math.pow((d - 0.35) / 0.6, 2) * (far - baseX);
      else off += -(far + baseX) * Math.pow(1 - (d - 0.95) / 0.95, 2);
    }
    if (!still) intro = Math.min(1, intro + real / 1.1);
    const enter = still ? 1 : 1 - Math.pow(1 - intro, 3);
    if (enter < 1) { off -= (1 - enter) * (w * k * 0.7 + 5 * size); want = Math.max(want, 1 - enter); }
    run = still ? 0 : damp(run, want, 7, dt);
    phase += dt * (3 + run * 19);

    stage.position.set(baseX + off, baseY, 0);
    stage.scale.setScalar(size);
    key.target.position.copy(stage.position);
    key.position.set(stage.position.x + 5, stage.position.y + 11, 9);

    look.x = damp(look.x, mouse.x, 5, dt); look.y = damp(look.y, mouse.y, 5, dt);
    const breathe = Math.sin(t * 2.1);
    const turn = lerp(-0.34 + look.x * 0.28, 0.95, run);
    M.root.rotation.y = still ? -0.3 : turn;
    M.hips.position.y = 1.0 + breathe * 0.012 * (1 - run) + run * (0.1 + Math.abs(Math.sin(phase)) * 0.16);
    M.torso.rotation.x = run * 0.42;
    M.torso.rotation.z = Math.sin(t * 1.05) * 0.018 * (1 - run);
    M.torso.scale.y = 1 + breathe * 0.012 * (1 - run);
    M.head.rotation.set(lerp(look.y * 0.13, -0.3, run) + Math.sin(phase * 2) * 0.03 * run, look.x * 0.2 * (1 - run) - run * 0.35, Math.sin(t * 1.05 + 0.6) * 0.03);
    // hands on hips at rest, pumping at speed
    const sw = Math.sin(phase);
    const arm = (A, s, q) => {
      A.a.rotation.set(lerp(0.12, -q * 1.25, run), 0, lerp(s * 0.85, s * 0.18, run));
      A.b.rotation.set(lerp(0.1, -1.55, run), 0, lerp(-s * 1.75, 0, run));
    };
    arm(M.armL, -1, sw); arm(M.armR, 1, -sw);
    const leg = (L, s, q) => {
      L.a.rotation.set(-q * 1.15 * run - 0.2 * run, 0, lerp(s * 0.16, 0, run));
      L.b.rotation.x = run * (0.7 + Math.max(0, -Math.cos(phase + (s > 0 ? Math.PI : 0))) * 1.1);
    };
    leg(M.legL, -1, -sw); leg(M.legR, 1, sw);
    M.legL.b.rotation.z = lerp(0.16, 0, run); M.legR.b.rotation.z = lerp(-0.16, 0, run);

    if (t > blinkAt) blinkAt = t + 2 + Math.random() * 3.5;
    const shut = blinkAt - t > 0 && t - (blinkAt - 0.13) > 0 ? 0.1 : 1;
    for (const { e, p: pu } of M.eyes) { e.scale.y = still ? 1 : shut; pu.position.x = look.x * 0.12 * (1 - run); pu.position.y = -look.y * 0.075 * (1 - run); }

    M.eyes.forEach(({ brow, s }) => { brow.position.y = 1.58 - run * 0.1 + Math.sin(t * 0.7) * 0.012 - look.y * 0.04; brow.rotation.z = Math.PI / 2 - s * (0.16 - run * 0.45); });
    zap.intensity = run > 0.25 ? run * (6 + Math.random() * 16) : 0;
    pool.material.opacity = 0.5 + Math.sin(t * 1.7) * 0.05 + run * 0.3;
    const dp = dust.geometry.attributes.position;
    for (let i = 0; i < dp.count; i++) { let y = dp.getY(i) + dt * (0.1 + (i % 7) * 0.03), x = dp.getX(i) - dt * run * (4 + (i % 5)); if (y > 6.2) y = 0; if (x < -5) x += 10; dp.setXY(i, x + Math.sin(t * 0.6 + i) * dt * 0.06, y); }
    dp.needsUpdate = true;
    const pos = M.capeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % 15) / 14, v = Math.floor(i / 15) / 20; // u across, v from the neck down
      const wide = lerp(0.62, 1.75, Math.pow(v, 0.75));
      const wave = Math.sin(v * 6 - t * (2 + run * 13) + u * 2.4) * v * lerp(0.07, 0.2, run);
      const lift = lerp(0.2, 1.1, run);
      const len = 1.65 * v;
      pos.setXYZ(i, (u - 0.5) * wide, -Math.cos(lift) * len + wave * run, -Math.sin(lift) * len - 0.05 + wave * (1 - run * 0.5) + Math.cos((u - 0.5) * Math.PI) * 0.1 * v);
    }
    pos.needsUpdate = true;
    M.capeGeo.computeVertexNormals();

    M.pupHead.rotation.set(look.y * 0.2 - run * 0.15, look.x * 0.5 * (1 - run), Math.sin(t * 1.6) * 0.07);
    M.ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = s * (Math.sin(t * 2 + i) * 0.05 + run * (0.9 + Math.sin(phase * 1.7 + i) * 0.25)); e.rotation.x = -run * 0.7; });
    M.tail.rotation.z = Math.sin(t * 11) * 0.5;
    M.puffs.forEach((m, i) => {
      const q = (t * 0.28 + i / 4) % 1, sc = 0.07 + q * 0.19;
      m.position.set(0.7 + Math.sin(q * 5 + i) * 0.08, 2.88 + q * 1.0 * (1 - run * 0.7), -0.35 - run * q * 2.2);
      m.scale.setScalar(sc); m.material.opacity = 0.42 * (1 - q) * Math.min(1, q * 6);
    });

    if (t > nextStrike) { nextStrike = t + 0.055; bolts.forEach((b) => { b.visible = run > 0.25 && Math.random() < run * 0.75; if (b.visible) { strike(b, 2.5 + run * 5 * Math.random() + run * 1.5); b.material.opacity = 0.6 + Math.random() * 0.4; } }); }
  }

  function draw(dt, real) { pose(dt, real); renderer.render(scene, cam); }

  let raf = 0, last = 0, seen = true;
  function frame(now) {
    raf = 0;
    const real = Math.min(0.5, (now - last) / 1000 || 0.016), dt = Math.min(0.05, real);
    last = now; t += real; // clocks follow the wall, springs take small steps
    draw(dt, real);
    loop();
  }
  function loop() { if (!raf && seen && !document.hidden && !still) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(layout); ro.observe(canvas); ro.observe(spot);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { last = performance.now(); loop(); } }); io.observe(canvas);
  const vis = () => { last = performance.now(); loop(); };
  document.addEventListener('visibilitychange', vis);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; seen = false; });
  canvas.addEventListener('webglcontextrestored', () => { seen = true; layout(); loop(); });

  layout();
  draw(0);
  loop();
  onReady && onReady();
  return {
    dash() { if (!still && t - dashAt > 1.9) dashAt = t; },
    // a still of the mascot alone on a transparent ground, for icons and share images
    snapshot(px = 1024) {
      const keep = { w, h };
      renderer.setPixelRatio(1); renderer.setSize(px, px, false); cam.aspect = 1; cam.updateProjectionMatrix();
      bolts.forEach((b) => { b.visible = false; }); pool.visible = shade.visible = dust.visible = false;
      const H = 2 * cam.position.z * Math.tan(MathUtils.degToRad(cam.fov / 2));
      stage.scale.setScalar((H * 0.92) / TALL); stage.position.set(0, -H * 0.46, 0); key.target.position.copy(stage.position); key.position.set(5, 11 - H * 0.46, 9);
      renderer.render(scene, cam);
      const url = canvas.toDataURL('image/png');
      pool.visible = shade.visible = dust.visible = true; w = 0; h = 0; layout(); void keep;
      return url;
    },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', vis); renderer.dispose(); },
  };
}
