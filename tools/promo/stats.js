// Pons numbers as 3D stills: one scene per ?s= name. Rendered by stats.mjs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const LIME = 0xd6ff3a, days = [112, 178, 180, 199, 88, 81, 165, 230, 293, 193, 279, 241, 282, 568, 705, 546, 648, 614, 501, 379, 487, 512, 682, 769];
const which = new URLSearchParams(location.search).get('s') || 'days';
const LOOK = { days: ['#0b0c0a', '#f3f4ec'], api: ['#e9e8e1', '#11130d'], pairs: ['#0d2018', '#eef4ea'], food: ['#f0e4d3', '#2a1408'], volume: ['#08090b', '#f2f4f7'] }[which];
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(2); r.setSize(1600, 900); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NeutralToneMapping;
document.body.prepend(r.domElement); document.body.style.cssText = `background:${LOOK[0]};color:${LOOK[1]}`;
const s = new THREE.Scene(), bg = new THREE.Color(LOOK[0]); s.background = bg; s.fog = new THREE.Fog(bg, 26, 62);
s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; s.environmentIntensity = which === 'api' || which === 'food' ? 0.75 : 0.42;
const cam = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 200);
const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-9, 16, 9); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 7;
Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 70 }); s.add(key);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: bg, roughness: which === 'volume' || which === 'days' ? 0.35 : 0.9, metalness: 0 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
const metal = (c, rough = 0.28) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.92, roughness: rough, clearcoat: 0.4 });
const lime = new THREE.MeshPhysicalMaterial({ color: LIME, emissive: LIME, emissiveIntensity: 0.18, metalness: 0.1, roughness: 0.25, clearcoat: 1 });
const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; s.add(o); return o; };
const pins = []; // labels that follow a point in the scene
const pin = (x, y, z, html, size = 26) => pins.push([new THREE.Vector3(x, y, z), html, size]);
const discs = (list, rad, h, mat) => { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(rad, rad, h, 40), mat, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, a = 0, b = 0], i) => { o.position.set(x, y, z); o.rotation.set(a, 0, b); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; s.add(m); };
const rnd = ((n) => () => ((n = (n * 16807) % 2147483647) / 2147483647))(77);

if (which === 'days') {
  days.forEach((n, i) => { const h = n / 118, last = i === 23, x = (i - 11.5) * 0.86; add(new RoundedBoxGeometry(0.62, h, 0.62, 4, 0.09), last ? lime : metal(0x8f958a), x, h / 2, 0); if (last) pin(x, h + 0.55, 0, '769', 44); if ([0, 13].includes(i) || last) pin(x, -0.1, 1.1, 'Dec ' + (i + 1), 22); });
  const p = new THREE.PointLight(LIME, 26, 9); p.position.set(12.4, 4, -1.5); s.add(p);
  cam.position.set(3.4, 7.2, 30.5); cam.lookAt(0, 4.9, 0);
} else if (which === 'api') {
  const a = [], b = []; for (let i = 0; i < 1078; i++) { const c = i % 49, q = (i / 49) | 0; (i % 49 < 0 ? a : i < 564 ? a : b).push([(c - 24) * 0.62, 0.12 + rnd() * 0.05, (q - 11) * 0.62]); }
  discs(a, 0.26, 0.2, new THREE.MeshPhysicalMaterial({ color: 0x9fd600, metalness: 0.15, roughness: 0.3, clearcoat: 1 })); discs(b, 0.26, 0.2, metal(0x33362f, 0.35));
  cam.position.set(0, 21, 35); cam.lookAt(0, 0, -3.9);
} else if (which === 'pairs') {
  [['NVIDIA', 147], ['SpaceX', 84], ['DJT', 29], ['S&amp;P 500', 26], ['QQQ', 19], ['AMC', 16], ['DraftKings', 14]].forEach(([n, v], i) => { const h = v / 21, x = (i - 3) * 2.6; add(new RoundedBoxGeometry(1.9, h, 1.9, 5, 0.16), i ? metal([0, 0xc9d2c6, 0xb9a06a, 0xc9d2c6, 0xb9a06a, 0xc9d2c6, 0xb9a06a][i]) : lime, x, h / 2, 0); pin(x, h + 0.75, 0, `<b>${v}</b>`, 40); pin(x, -0.1, 1.9, n, 23); });
  cam.position.set(7, 7.5, 27); cam.lookAt(-0.2, 4, 0);
} else if (which === 'food') {
  [['Coca-Cola', 7, 0xd0201c], ['Domino&rsquo;s', 6, 0x1c5fae], ['Pepsi', 5, 0x2346b8], ['Monster', 3, 0x63b81e], ['Starbucks', 3, 0x0b6b46]].forEach(([n, v, c], i) => { const x = (i - 2) * 3.5, m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, metalness: 0.25, clearcoat: 1 }); for (let k = 0; k < v; k++) add(new THREE.CylinderGeometry(1.2, 1.2, 0.56, 72), k % 2 ? m : metal(0xe9e4da, 0.25), x + (rnd() - 0.5) * 0.16, 0.29 + k * 0.62, (rnd() - 0.5) * 0.16); pin(x, v * 0.62 + 0.9, 0, `<b>${v}</b>`, 48); pin(x, -0.1, 1.9, n, 25); });
  cam.position.set(-4, 7.5, 25); cam.lookAt(0, 3.3, 0);
} else {
  const a = [], b = []; for (let i = 0; i < 3049; i++) { const R = 6.6, d = R * Math.sqrt(rnd()) * (0.55 + rnd() * 0.45), ang = rnd() * 6.283, top = 7.4 * (1 - d / R) ** 1.25, y = 0.06 + top * (0.72 + rnd() * 0.28); (i % 11 ? a : b).push([Math.cos(ang) * d + 6.1, y, Math.sin(ang) * d - 0.5, (rnd() - 0.5) * 1.5, (rnd() - 0.5) * 1.5]); }
  discs(a, 0.3, 0.07, metal(0xd5d9de, 0.18)); discs(b, 0.3, 0.07, lime);
  const p = new THREE.PointLight(LIME, 40, 20); p.position.set(4, 7, 7); s.add(p);
  cam.position.set(0, 6.4, 27); cam.lookAt(0.4, 4.4, 0);
}
r.render(s, cam); cam.updateMatrixWorld();
for (const [v, html, size] of pins) { const p = v.project(cam), e = document.createElement('div'); e.className = 'pin'; e.innerHTML = html; e.style.cssText = `left:${(p.x + 1) * 800}px;top:${(1 - p.y) * 450}px;font-size:${size}px`; document.body.append(e); }
document.getElementById(which).style.display = 'block'; window.ready = true;
