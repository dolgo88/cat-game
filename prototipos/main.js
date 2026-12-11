import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------- utilidades ----------
let seed = 11;
function rand() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const R = (a, b) => a + (b - a) * rand();
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#201a16');

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 40);

function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
function add(mesh, parent = scene, cast = true) { mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh; }
function box(w, h, d, m, x, y, z, { parent = scene, r = 0, ry = 0, cast = true } = {}) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 4, r) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.rotation.y = ry;
  return add(mesh, parent, cast);
}
function cyl(rt, rb, h, m, x, y, z, { parent = scene, seg = 32, open = false } = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), m);
  mesh.position.set(x, y, z); return add(mesh, parent);
}
const SPH = new THREE.SphereGeometry(1, 40, 24);
function blob(m, [x, y, z], [sx, sy, sz], parent = scene, geo = SPH) {
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
  return add(mesh, parent);
}

// ---------- texturas ----------
const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  const strips = 8, sw = w / strips;
  for (let i = 0; i < strips; i++) {
    const off = R(0, h), l1 = R(0.38, 0.62) * h, lens = [l1, h - l1];
    let y = off;
    for (const len of lens) {
      const L = R(50, 60), hue = R(27, 33), sat = R(28, 38);
      for (const yy of [y % h, (y % h) - h]) {
        g.fillStyle = `hsl(${hue},${sat}%,${L}%)`; g.fillRect(i * sw, yy, sw, len);
        for (let k = 0; k < 30; k++) {
          g.strokeStyle = `hsla(${hue - 5},${sat + 4}%,${L - R(9, 18)}%,${R(0.07, 0.2)})`;
          g.lineWidth = R(0.6, 1.8); g.beginPath();
          const x0 = i * sw + R(3, sw - 3), f = R(0.3, 0.8), a = R(1, 3.5);
          for (let s = 0; s <= 12; s++) g.lineTo(x0 + Math.sin(s * f + k) * a, yy + len * s / 12);
          g.stroke();
        }
        g.fillStyle = 'rgba(45,28,16,.6)'; g.fillRect(i * sw, yy, sw, 2.5);
      }
      y += len;
    }
    g.fillStyle = 'rgba(45,28,16,.65)'; g.fillRect(i * sw, 0, 2.5, h);
  }
}, { repeat: [3.5, 3.5] });

const rugTex = canvasTex(512, 768, (g, w, h) => {
  g.fillStyle = '#ece0c8'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#a65a40'; g.fillRect(22, 22, w - 44, h - 44);
  g.fillStyle = '#ece0c8'; g.fillRect(40, 40, w - 80, h - 80);
  g.fillStyle = '#b8714f'; g.fillRect(52, 52, w - 104, h - 104);
  const cols = 5, rows = 8, cw = (w - 104) / cols, rh = (h - 104) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cx = 52 + cw * (c + 0.5), cy = 52 + rh * (r + 0.5);
    g.fillStyle = '#ece0c8'; g.beginPath(); g.moveTo(cx, cy - rh * 0.42); g.lineTo(cx + cw * 0.42, cy); g.lineTo(cx, cy + rh * 0.42); g.lineTo(cx - cw * 0.42, cy); g.fill();
    g.fillStyle = '#2f4256'; g.beginPath(); g.moveTo(cx, cy - rh * 0.28); g.lineTo(cx + cw * 0.28, cy); g.lineTo(cx, cy + rh * 0.28); g.lineTo(cx - cw * 0.28, cy); g.fill();
    g.fillStyle = '#d9a04e'; g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rand() < .5 ? '0,0,0' : '255,255,255'},${R(0.02, 0.07)})`; g.fillRect(R(0, w), R(0, h), 2, 1); }
});

const skyTex = canvasTex(1024, 768, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#78b2e6'); gr.addColorStop(0.55, '#c9e1f3'); gr.addColorStop(1, '#f7e4c6');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.filter = 'blur(18px)'; g.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(R(0, w), R(40, 260), R(80, 180), R(20, 40), 0, 0, Math.PI * 2); g.fill(); }
  g.filter = 'none';
  let x = -20;
  while (x < w) {
    const bw = R(110, 200), bh = R(220, 430), L = R(74, 86);
    g.fillStyle = `hsl(${R(22, 38)},${R(18, 32)}%,${L}%)`; g.fillRect(x, h - bh, bw, bh);
    g.fillStyle = `hsla(30,20%,${L - 22}%,.55)`;
    for (let yy = h - bh + 26; yy < h - 20; yy += 46) for (let xx = x + 16; xx < x + bw - 26; xx += 34) g.fillRect(xx, yy, 16, 24);
    g.fillStyle = `hsla(30,10%,${L - 35}%,.5)`;
    for (let yy = h - bh + 52; yy < h - 20; yy += 46) g.fillRect(x + 8, yy, bw - 16, 3);
    x += bw + R(0, 14);
  }
});

function artTex(palette, s) {
  seed = s;
  return canvasTex(256, 340, (g, w, h) => {
    g.fillStyle = '#f2ebdd'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = pick(palette); g.globalAlpha = R(0.75, 1);
      const t = rand();
      g.beginPath();
      if (t < 0.4) g.arc(R(40, w - 40), R(40, h - 40), R(25, 80), 0, Math.PI * (rand() < .5 ? 1 : 2));
      else if (t < 0.7) g.rect(R(10, w - 120), R(10, h - 120), R(50, 120), R(30, 140));
      else { g.moveTo(R(0, w), R(0, h)); g.quadraticCurveTo(R(0, w), R(0, h), R(0, w), R(0, h)); g.lineWidth = R(10, 22); g.strokeStyle = g.fillStyle; g.stroke(); continue; }
      g.fill();
    }
    g.globalAlpha = 1;
  });
}

const tileTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#cfc8bc'; g.fillRect(0, 0, w, h);
  const tw = 64, th = 32;
  for (let r = 0; r < h / th; r++) for (let c = -1; c < w / tw + 1; c++) {
    const x = c * tw + (r % 2 ? tw / 2 : 0), y = r * th;
    g.fillStyle = `hsl(40,20%,${R(92, 96)}%)`; g.fillRect(x + 2, y + 2, tw - 4, th - 4);
  }
}, { repeat: [3, 1] });

const ropeTex = canvasTex(64, 256, (g, w, h) => {
  g.fillStyle = '#c4ab7d'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(90,65,35,.35)'; g.fillRect(0, y, w, 2); }
}, { repeat: [1, 6] });

function glowTex(rgb) {
  return canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
}

// ---------- habitación ----------
const wallMat = mat('#efe7da', { roughness: 0.95 });
const accentMat = mat('#a2b296', { roughness: 0.95 });
const trimMat = mat('#f6f3ec', { roughness: 0.55 });

const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.5); floor.receiveShadow = true; scene.add(floor);

box(7.4, 0.1, 7.4, mat('#f3efe8', { roughness: 1 }), 0, 2.65, -0.5);
const T = 0.15, zb = -4 - T / 2;
box(1.8 + T, 2.6, T, wallMat, -2.6 - T / 2, 1.3, zb);
box(3.2 + T, 2.6, T, wallMat, 1.9 + T / 2, 1.3, zb);
box(2.0, 0.85, T, wallMat, -0.7, 0.425, zb);
box(2.0, 0.35, T, wallMat, -0.7, 2.425, zb);
box(T, 2.6, 7.3, accentMat, -3.5 - T / 2, 1.3, -0.5);
box(T, 2.6, 7.3, wallMat, 3.5 + T / 2, 1.3, -0.5);
box(7.3, 2.6, T, wallMat, 0, 1.3, 3 + T / 2);
// zócalos
box(0.015, 0.08, 7, trimMat, -3.49, 0.04, -0.5);
box(0.015, 0.08, 7, trimMat, 3.49, 0.04, -0.5);
box(7, 0.08, 0.015, trimMat, 0, 0.04, -3.99);

// ventana
box(2.2, 0.05, 0.3, trimMat, -0.7, 0.85, -3.93);
box(0.07, 1.42, 0.17, trimMat, -1.665, 1.56, -4.02);
box(0.07, 1.42, 0.17, trimMat, 0.265, 1.56, -4.02);
box(2.0, 0.07, 0.17, trimMat, -0.7, 2.215, -4.02);
box(0.05, 1.38, 0.08, trimMat, -0.7, 1.55, -4.05);
box(1.9, 0.045, 0.08, trimMat, -0.7, 1.92, -4.05);
const sky = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.2), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }));
sky.position.set(-0.7, 1.5, -5.6); scene.add(sky);
// barandilla del balcón
const iron = mat('#2a2a2c', { roughness: 0.5, metalness: 0.4 });
box(2.6, 0.03, 0.03, iron, -0.7, 1.05, -4.45);
for (let x = -1.95; x <= 0.56; x += 0.1) box(0.012, 1.05, 0.012, iron, x, 0.52, -4.45);
// cortinas
const curtainMat = new THREE.MeshStandardMaterial({ color: '#f1e8d8', roughness: 1, side: THREE.DoubleSide });
function curtain(x, w) {
  const g = new THREE.PlaneGeometry(w, 2.38, 48, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.028);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, curtainMat); m.position.set(x, 1.36, -3.84); add(m);
}
curtain(-2.0, 0.5); curtain(0.6, 0.5);
cyl(0.012, 0.012, 2.9, iron, -0.7, 2.47, -3.84).rotation.z = Math.PI / 2;

// ---------- mesa del comedor ----------
const wood = mat('#9a6a46', { roughness: 0.5 });
const TX = 0.45, TZ = -1.85, TOP = 0.76;
box(1.5, 0.045, 0.9, wood, TX, TOP - 0.0225, TZ, { r: 0.012 });
for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, TOP - 0.045, 0.05, wood, TX + sx * 0.66, (TOP - 0.045) / 2, TZ + sz * 0.36);
function chair(x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const cm = mat('#2c2c30', { roughness: 0.6 });
  box(0.44, 0.04, 0.42, mat('#c9b79a', { roughness: 0.9 }), 0, 0.46, 0, { parent: g, r: 0.012 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.025, 0.46, 0.025, cm, sx * 0.19, 0.23, sz * 0.18, { parent: g });
  for (const sx of [-1, 1]) box(0.025, 0.42, 0.025, cm, sx * 0.19, 0.69, 0.19, { parent: g });
  box(0.42, 0.16, 0.025, cm, 0, 0.82, 0.19, { parent: g, r: 0.008 });
}
chair(TX - 0.35, TZ - 0.6, 0); chair(TX + 0.35, TZ - 0.62, 0.06); chair(TX + 1.05, TZ, Math.PI / 2 + 0.1);

// cosas sobre la mesa
const glassMat = new THREE.MeshStandardMaterial({ color: '#eaf6ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
const GLASS = new THREE.Vector3(TX - 0.34, TOP, TZ + 0.33);
cyl(0.036, 0.03, 0.12, glassMat, GLASS.x, TOP + 0.06, GLASS.z, { open: true }).castShadow = false;
cyl(0.033, 0.029, 0.075, new THREE.MeshStandardMaterial({ color: '#9fd3ef', transparent: true, opacity: 0.6, roughness: 0.1 }), GLASS.x, TOP + 0.04, GLASS.z);
const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.002, 6, 32), mat('#ffffff', { roughness: 0.1 }));
rim.rotation.x = Math.PI / 2; rim.position.set(GLASS.x, TOP + 0.12, GLASS.z); scene.add(rim);
cyl(0.04, 0.038, 0.09, mat('#3d6d8c', { roughness: 0.4 }), TX + 0.38, TOP + 0.045, TZ + 0.1);
const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 20), mat('#3d6d8c', { roughness: 0.4 }));
handle.position.set(TX + 0.42, TOP + 0.05, TZ + 0.1); add(handle);
const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#efe6d6', { roughness: 0.5, side: THREE.DoubleSide }));
bowl.position.set(TX + 0.05, TOP + 0.13, TZ - 0.15); add(bowl);
for (const [dx, dz, c] of [[-0.04, 0.02, '#f08a24'], [0.05, -0.03, '#f39a2e'], [0.0, 0.06, '#8fbf3a'], [0.02, -0.01, '#f08a24']]) blob(mat(c, { roughness: 0.6 }), [TX + 0.05 + dx, TOP + 0.06 + (c === '#8fbf3a' ? 0.01 : 0) + (dx === 0.02 ? 0.06 : 0), TZ - 0.15 + dz], [0.045, 0.045, 0.045]);
box(0.22, 0.03, 0.16, mat('#c8553d'), TX + 0.5, TOP + 0.015, TZ - 0.25, { ry: 0.3 });
box(0.2, 0.025, 0.15, mat('#2f4a63'), TX + 0.5, TOP + 0.042, TZ - 0.25, { ry: 0.15 });

// lámpara colgante
cyl(0.004, 0.004, 1.0, iron, TX, 2.1, TZ);
const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.18, 40, 1, true), mat('#24252a', { roughness: 0.45, metalness: 0.3, side: THREE.DoubleSide }));
shade.position.set(TX, 1.55, TZ); add(shade);
const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.195, 0.17, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffcf8a', emissiveIntensity: 0.9, side: THREE.BackSide }));
inner.position.copy(shade.position); scene.add(inner);
blob(new THREE.MeshBasicMaterial({ color: '#fff1d6', toneMapped: false }), [TX, 1.5, TZ], [0.045, 0.045, 0.045]).castShadow = false;
const pend = new THREE.PointLight('#ffc98a', 2.2, 6, 2); pend.position.set(TX, 1.42, TZ); scene.add(pend);

// ---------- sofá ----------
const sofaMat = mat('#c0913f', { roughness: 0.95 });
const SX = -2.86, SZ = -0.85;
box(0.86, 0.3, 2.0, sofaMat, SX, 0.27, SZ, { r: 0.05 });
box(0.24, 0.52, 2.0, sofaMat, SX - 0.31, 0.62, SZ, { r: 0.08 });
for (const s of [-1, 1]) box(0.86, 0.56, 0.2, sofaMat, SX, 0.4, SZ + s * 0.98, { r: 0.07 });
for (const s of [-1, 1]) box(0.64, 0.13, 0.86, sofaMat, SX + 0.08, 0.485, SZ + s * 0.44, { r: 0.05 });
for (const s of [-1, 1]) { const b = box(0.17, 0.42, 0.86, sofaMat, SX - 0.15, 0.75, SZ + s * 0.44, { r: 0.07 }); b.rotation.z = -0.16; }
box(0.13, 0.33, 0.33, mat('#efe6d4', { roughness: 1 }), SX - 0.02, 0.7, SZ - 0.62, { r: 0.06, ry: 0.25 });
box(0.13, 0.3, 0.3, mat('#a94f35', { roughness: 1 }), SX - 0.02, 0.69, SZ + 0.6, { r: 0.06, ry: -0.2 });
for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.02, 0.015, 0.12, mat('#3a2a1e'), SX + sx * 0.36, 0.06, SZ + sz * 0.9);
// cuadros
[[-1.35, ['#c8553d', '#2f4a63', '#e0a24a', '#7f9c7a'], 3], [-0.55, ['#2f4a63', '#e0a24a', '#c8553d'], 9]].forEach(([z, pal, s]) => {
  box(0.03, 0.62, 0.47, mat('#1e1e20', { roughness: 0.5 }), -3.485, 1.6, z);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: artTex(pal, s), roughness: 0.9 }));
  p.rotation.y = Math.PI / 2; p.position.set(-3.468, 1.6, z); scene.add(p);
});
seed = 42;

// lámpara de pie
cyl(0.13, 0.13, 0.02, iron, -3.05, 0.01, 0.55);
cyl(0.01, 0.01, 1.5, iron, -3.05, 0.76, 0.55);
cyl(0.15, 0.19, 0.27, new THREE.MeshStandardMaterial({ color: '#f3e9d6', emissive: '#ffdca8', emissiveIntensity: 0.55, roughness: 1, side: THREE.DoubleSide }), -3.05, 1.55, 0.55, { open: true });
const fl = new THREE.PointLight('#ffc78a', 1.6, 5, 2); fl.position.set(-3.0, 1.45, 0.5); scene.add(fl);

// ---------- estantería ----------
const shelfMat = mat('#f2eee6', { roughness: 0.7 });
const BX = -2.6, BZ = -3.83, BW = 1.1, BH = 1.95;
for (const s of [-1, 1]) box(0.03, BH, 0.32, shelfMat, BX + s * (BW / 2 - 0.015), BH / 2, BZ);
box(BW, BH, 0.015, shelfMat, BX, BH / 2, BZ - 0.15);
const bookCols = ['#c8553d', '#2f4a63', '#e0a24a', '#7f9c7a', '#d9cbb0', '#5b4a6b', '#a33b3b', '#3e6e6a', '#e7d9bf', '#262a33'];
for (let i = 0; i < 5; i++) {
  const y = 0.08 + i * 0.44; box(BW - 0.04, 0.025, 0.3, shelfMat, BX, y, BZ);
  if (i === 4) break;
  let x = BX - BW / 2 + 0.05;
  while (x < BX + BW / 2 - 0.08) {
    if (rand() < 0.08) { x += R(0.1, 0.2); continue; }
    if (rand() < 0.1) { for (let k = 0; k < 4; k++) box(0.2, 0.035, 0.16, mat(pick(bookCols)), x + 0.1, y + 0.03 + k * 0.035, BZ + 0.02, { ry: R(-0.1, 0.1) }); x += 0.24; continue; }
    const bw = R(0.025, 0.05), bh = R(0.18, 0.3);
    box(bw, bh, R(0.17, 0.22), mat(pick(bookCols), { roughness: 0.8 }), x + bw / 2, y + 0.0125 + bh / 2, BZ + 0.02);
    x += bw + 0.003;
  }
}

// ---------- plantas ----------
function plant(x, z, s = 1, potColor = '#c06a45') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  cyl(0.2, 0.15, 0.38, mat(potColor, { roughness: 0.9 }), 0, 0.19, 0, { parent: g });
  cyl(0.19, 0.19, 0.01, mat('#3b2a1e'), 0, 0.37, 0, { parent: g });
  const shape = new THREE.Shape(); shape.moveTo(0, -0.15); shape.bezierCurveTo(0.13, -0.08, 0.14, 0.1, 0.02, 0.15); shape.lineTo(0, 0.11); shape.lineTo(-0.02, 0.15); shape.bezierCurveTo(-0.14, 0.1, -0.13, -0.08, 0, -0.15);
  const leafGeo = new THREE.ShapeGeometry(shape, 18);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setZ(i, -Math.pow(lp.getX(i) / 0.11, 2) * 0.03);
  leafGeo.computeVertexNormals();
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996, r = R(0.12, 0.42), h = R(0.62, 1.35);
    const end = new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.36, 0), new THREE.Vector3(end.x * 0.3, h * 0.8, end.z * 0.3), end);
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.006, 5), mat('#4d7a3c')), g);
    const leaf = new THREE.Mesh(leafGeo, mat(`hsl(${R(108, 128)},${R(38, 50)}%,${R(30, 42)}%)`, { roughness: 0.6, side: THREE.DoubleSide }));
    leaf.position.copy(end).add(new THREE.Vector3(Math.cos(a) * 0.1, 0.04, Math.sin(a) * 0.1));
    leaf.lookAt(g.localToWorld(end.clone().add(new THREE.Vector3(Math.cos(a) * 1.4, 1.1, Math.sin(a) * 1.4))));
    add(leaf, g);
  }
}
plant(1.25, -3.5, 1.05);
plant(-2.65, -3.8, 0.4, '#e8e2d6');

// ---------- cocina ----------
const cab = mat('#5d7c82', { roughness: 0.65 });
const metal = mat('#b9b9b6', { roughness: 0.3, metalness: 0.8 });
const KZ = -2.05, KL = 2.3;
box(0.6, 0.84, KL, cab, 3.2, 0.42, KZ);
for (let k = 0; k <= 4; k++) box(0.004, 0.78, 0.006, mat('#3c5155'), 2.898, 0.45, KZ - KL / 2 + k * KL / 4);
for (let k = 0; k < 4; k++) box(0.02, 0.015, 0.16, metal, 2.885, 0.76, KZ - KL / 2 + KL / 8 + k * KL / 4);
box(0.64, 0.04, KL + 0.04, mat('#ebe6de', { roughness: 0.3 }), 3.18, 0.86, KZ);
const tiles = new THREE.Mesh(new THREE.PlaneGeometry(KL, 0.62), new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.35 }));
tiles.rotation.y = -Math.PI / 2; tiles.position.set(3.494, 1.19, KZ); tiles.receiveShadow = true; scene.add(tiles);
box(0.36, 0.72, KL, mat('#f1ede6', { roughness: 0.6 }), 3.32, 1.86, KZ);
for (let k = 0; k <= 4; k++) box(0.004, 0.7, 0.006, mat('#d6d0c6'), 3.138, 1.86, KZ - KL / 2 + k * KL / 4);
box(0.68, 1.9, 0.66, mat('#dedcd6', { roughness: 0.35, metalness: 0.25 }), 3.16, 0.95, -3.6);
box(0.02, 0.5, 0.02, metal, 2.81, 1.25, -3.35);
box(0.2, 0.3, 0.24, mat('#2a2b2f', { roughness: 0.4 }), 3.33, 1.03, -1.65);
cyl(0.07, 0.085, 0.2, mat('#c8553d', { roughness: 0.4 }), 3.2, 0.98, -1.2);
for (let k = 0; k < 3; k++) {
  cyl(0.05, 0.04, 0.1, mat('#e9e2d4'), 3.36, 0.93, -2.55 - k * 0.15);
  blob(mat(`hsl(${R(100, 125)},40%,${R(30, 38)}%)`, { roughness: 0.7 }), [3.36, 1.02, -2.55 - k * 0.15], [0.06, 0.07, 0.06]);
}
// cuencos del gato
for (const [z, c] of [[-0.35, '#7f9c7a'], [-0.08, '#e0a24a']]) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.045, 32), mat(c, { roughness: 0.4 })); b.position.set(2.62, 0.0225, z); add(b);
}

// ---------- alfombra, rascador, cama ----------
const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.3), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }));
rug.rotation.x = -Math.PI / 2; rug.rotation.z = Math.PI / 2; rug.position.set(-0.35, 0.004, 0.35); rug.receiveShadow = true; scene.add(rug);

const carpet = mat('#d8c9ae', { roughness: 1 });
const PX = 2.1, PZ = -0.45;
box(0.46, 0.05, 0.46, carpet, PX, 0.025, PZ, { r: 0.015 });
cyl(0.055, 0.055, 0.62, new THREE.MeshStandardMaterial({ map: ropeTex, roughness: 1 }), PX, 0.36, PZ);
box(0.4, 0.05, 0.4, carpet, PX, 0.695, PZ, { r: 0.015 });
cyl(0.002, 0.002, 0.2, mat('#222'), PX - 0.15, 0.62, PZ + 0.14);
blob(mat('#d94f6a', { roughness: 0.8 }), [PX - 0.15, 0.51, PZ + 0.14], [0.03, 0.03, 0.03]);

const bed = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 16, 40), mat('#d77a58', { roughness: 1 }));
bed.rotation.x = -Math.PI / 2; bed.position.set(-1.45, 0.07, 1.25); add(bed);
cyl(0.2, 0.2, 0.05, mat('#efe3cf', { roughness: 1 }), -1.45, 0.04, 1.25);
// ratón de juguete
blob(mat('#9a9aa0', { roughness: 0.9 }), [-0.75, 0.025, -0.15], [0.03, 0.025, 0.05]);
blob(mat('#e7a1a4'), [-0.765, 0.045, -0.19], [0.012, 0.012, 0.006]);
blob(mat('#e7a1a4'), [-0.735, 0.045, -0.19], [0.012, 0.012, 0.006]);

// ---------- gato ----------
function makeCat() {
  const cat = new THREE.Group();
  const base = '#a7abb1';
  const furTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const sp = g.createLinearGradient(0, 0, w, 0);
    sp.addColorStop(0.55, 'rgba(60,62,68,0)'); sp.addColorStop(0.75, 'rgba(60,62,68,.55)'); sp.addColorStop(0.95, 'rgba(60,62,68,0)');
    g.fillStyle = sp; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 11; i++) {
      const y = 34 + i * (h - 68) / 10, th = R(5, 9);
      g.fillStyle = 'rgba(70,72,78,.8)'; g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.045 + i * 1.7) * 5);
      for (let x = w; x >= 0; x -= 8) g.lineTo(x, y + th * (0.5 + 0.5 * Math.cos((x / w - 0.75) * Math.PI * 2)) + Math.sin(x * 0.045 + i * 1.7) * 5);
      g.fill();
    }
    const belly = g.createLinearGradient(0, 0, w, 0);
    belly.addColorStop(0.02, 'rgba(240,235,226,0)'); belly.addColorStop(0.25, 'rgba(240,235,226,1)'); belly.addColorStop(0.45, 'rgba(240,235,226,0)');
    g.fillStyle = belly; g.fillRect(0, 0, w, h);
  });
  furTex.wrapT = THREE.ClampToEdgeWrapping;
  const tailTex = canvasTex(256, 32, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let x = 30; x < w; x += 26) { g.fillStyle = 'rgba(58,60,66,.85)'; g.fillRect(x, 0, 10, h); }
    g.fillStyle = '#3e4046'; g.fillRect(w - 26, 0, 26, h);
  });
  const fur = new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.85 });
  const grey = mat(base, { roughness: 0.85 });
  const white = mat('#f1ece3', { roughness: 0.85 });
  const pink = mat('#e8a3a6', { roughness: 0.7 });
  const bodyGeo = new THREE.SphereGeometry(1, 48, 28).rotateX(Math.PI / 2);
  blob(fur, [0, 0.225, 0.02], [0.11, 0.1, 0.22], cat, bodyGeo);
  for (const s of [-1, 1]) {
    blob(grey, [s * 0.048, 0.195, 0.11], [0.056, 0.09, 0.09], cat);
    blob(grey, [s * 0.045, 0.22, -0.12], [0.046, 0.075, 0.062], cat);
  }
  blob(white, [0, 0.215, -0.172], [0.066, 0.078, 0.058], cat);
  blob(grey, [0, 0.29, -0.18], [0.062, 0.072, 0.068], cat);
  const head = new THREE.Group(); head.position.set(0, 0.36, -0.25); head.rotation.set(0.32, 0.05, -0.03); cat.add(head);
  blob(grey, [0, 0, 0], [0.086, 0.076, 0.08], head);
  for (const s of [-1, 1]) blob(grey, [s * 0.036, -0.022, -0.028], [0.056, 0.046, 0.05], head);
  blob(white, [0, -0.032, -0.07], [0.04, 0.03, 0.03], head);
  blob(pink, [0, -0.013, -0.096], [0.011, 0.008, 0.008], head);
  for (const s of [-1, 1]) {
    blob(mat('#a6d65e', { roughness: 0.2, emissive: '#2c3d10' }), [s * 0.034, 0.008, -0.068], [0.014, 0.012, 0.008], head);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.075, 18), grey);
    ear.position.set(s * 0.047, 0.07, 0.004); ear.rotation.set(-0.12, 0, -s * 0.33); add(ear, head);
    const inn = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 18), pink);
    inn.position.set(s * 0.045, 0.064, -0.008); inn.rotation.set(-0.12, 0, -s * 0.33); add(inn, head);
    // bigotes
    for (let k = 0; k < 3; k++) {
      const wsk = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.09, 4), mat('#ffffff'));
      wsk.position.set(s * 0.06, -0.028 - k * 0.006, -0.075); wsk.rotation.z = Math.PI / 2 + s * (k - 1) * 0.12; wsk.rotation.y = s * 0.35;
      head.add(wsk);
    }
  }
  const legGeo = new THREE.CapsuleGeometry(0.027, 0.12, 6, 16);
  for (const [x, z, hind] of [[-0.046, -0.14, 0], [0.046, -0.135, 0], [-0.058, 0.15, 1], [0.058, 0.155, 1]]) {
    const leg = new THREE.Mesh(legGeo, grey);
    if (hind) { leg.position.set(x, 0.083, z + 0.012); leg.rotation.x = 0.26; leg.scale.set(1.08, 0.97, 1.08); blob(grey, [x, 0.13, z + 0.03], [0.03, 0.045, 0.036], cat); }
    else { leg.position.set(x, 0.087, z); leg.rotation.x = -0.06; }
    add(leg, cat);
    blob(white, [x, 0.017, z - 0.014], [0.029, 0.019, 0.036], cat);
  }
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.25, 0.2), new THREE.Vector3(0, 0.28, 0.29), new THREE.Vector3(0.012, 0.38, 0.37),
    new THREE.Vector3(0.03, 0.51, 0.39), new THREE.Vector3(0.055, 0.6, 0.35), new THREE.Vector3(0.085, 0.625, 0.29)]);
  add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.021, 14), new THREE.MeshStandardMaterial({ map: tailTex, roughness: 0.85 })), cat);
  blob(mat('#3e4046', { roughness: 0.85 }), curve.getPoint(1).toArray(), [0.021, 0.021, 0.021], cat);
  return cat;
}
const CAT = new THREE.Vector3(0.36, 0, -0.42);
const cat = makeCat(); cat.position.copy(CAT); cat.rotation.y = -0.05; scene.add(cat);
const shadowBlob = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.7), new THREE.MeshBasicMaterial({ map: glowTex('0,0,0'), transparent: true, opacity: 0.35, depthWrite: false }));
shadowBlob.rotation.x = -Math.PI / 2; shadowBlob.position.set(CAT.x, 0.006, CAT.z); scene.add(shadowBlob);

// ---------- indicador de salto ----------
const LAND = new THREE.Vector3(TX - 0.08, TOP + 0.004, TZ + 0.3);
const amber = new THREE.MeshBasicMaterial({ color: '#ffc861', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.108, 48), amber);
ring.rotation.x = -Math.PI / 2; ring.position.copy(LAND); scene.add(ring);
const disc = new THREE.Mesh(new THREE.CircleGeometry(0.085, 48), new THREE.MeshBasicMaterial({ color: '#ffc861', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }));
disc.rotation.x = -Math.PI / 2; disc.position.copy(LAND); scene.add(disc);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('255,200,97'), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
glow.position.copy(LAND).add(new THREE.Vector3(0, 0.03, 0)); glow.scale.set(0.45, 0.45, 1); scene.add(glow);
const start = CAT.clone().add(new THREE.Vector3(0.0, 0.32, -0.36));
const ctrl = start.clone().lerp(LAND, 0.5).add(new THREE.Vector3(0, 0.5, 0));
const arc = new THREE.QuadraticBezierCurve3(start, ctrl, LAND.clone().add(new THREE.Vector3(0, 0.03, 0)));
const N = 20;
for (let i = 1; i < N; i++) {
  const t = i / N;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.35 + 0.65 * t, toneMapped: false }));
  dot.position.copy(arc.getPoint(t)); scene.add(dot);
}
// marcador del objetivo (el vaso)
const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.028), new THREE.MeshBasicMaterial({ color: '#ffc861', toneMapped: false }));
marker.scale.set(1, 1.5, 1); marker.position.set(GLASS.x, TOP + 0.24, GLASS.z); marker.rotation.y = 0.6; scene.add(marker);
const mglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('255,200,97'), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
mglow.position.copy(marker.position); mglow.scale.set(0.22, 0.22, 1); scene.add(mglow);

// ---------- luces ----------
scene.add(new THREE.HemisphereLight('#e6eeff', '#8a6a52', 0.85));
const sun = new THREE.DirectionalLight('#ffe3b8', 3.2);
sun.position.set(-2.4, 4.6, -10.5); sun.target.position.set(-0.2, 0, -1.2); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 22 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
scene.add(sun);
const bounce = new THREE.PointLight('#ffe9cc', 1.2, 7, 2); bounce.position.set(-0.4, 0.4, -1.0); scene.add(bounce);
const fill = new THREE.DirectionalLight('#fff0dc', 0.55); fill.position.set(2.5, 2.0, 3.0); scene.add(fill);

// ---------- cámara ----------
const view = new URLSearchParams(location.search);
camera.position.set(1.2, 1.1, 1.05);
camera.lookAt(new THREE.Vector3(0.05, 0.5, -1.4));
if (view.get('cam')) { const [x, y, z, lx, ly, lz] = view.get('cam').split(',').map(Number); camera.position.set(x, y, z); camera.lookAt(lx, ly, lz); }

function placePrompt() {
  const p = arc.getPoint(0.3).project(camera);
  const el = document.getElementById('prompt');
  el.style.left = ((p.x + 1) / 2 * innerWidth) + 'px';
  el.style.top = ((1 - p.y) / 2 * innerHeight) + 'px';
}

await document.fonts.ready;
renderer.render(scene, camera);
placePrompt();
requestAnimationFrame(() => { window.__ready = true; });
