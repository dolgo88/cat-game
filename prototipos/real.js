import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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
renderer.toneMapping = THREE.NoToneMapping;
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

function glowTex(rgb) {
  return canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
}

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

// ---------- tu estudio escaneado ----------
const Q = new URLSearchParams(location.search);
const qn = (k, d) => Q.has(k) ? Q.get(k).split(',').map(Number) : d;
const gltf = await new GLTFLoader().loadAsync('./assets/estudio.glb');
const room = gltf.scene;
room.traverse(o => {
  if (o.isMesh) {
    const m = o.material;
    if (m.map) m.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    o.material = new THREE.MeshBasicMaterial({ map: m.map, side: THREE.DoubleSide });
  }
});
scene.add(room);
room.updateMatrixWorld(true);
const ray = new THREE.Raycaster();
function floorAt(x, z) {
  ray.set(new THREE.Vector3(x, 0.6, z), new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObject(room, true).find(h => h.point.y < 0.3);
  return hit ? hit.point.y : 0;
}
function surfaceAt(x, z, fromY) {
  ray.set(new THREE.Vector3(x, fromY, z), new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObject(room, true)[0];
  return hit ? hit.point.y : fromY;
}

// sombra del gato sobre el piso escaneado
const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), new THREE.ShadowMaterial({ opacity: 0.32 }));
shadowCatcher.rotation.x = -Math.PI / 2; shadowCatcher.receiveShadow = true; scene.add(shadowCatcher);

// ---------- gato ----------
const [catX, catZ, catRot] = qn('cat', [0.55, 0.12, 0.55]);
const CAT = new THREE.Vector3(catX, floorAt(catX, catZ), catZ);
shadowCatcher.position.y = CAT.y + 0.004;
const cat = makeCat(); cat.position.copy(CAT); cat.rotation.y = catRot; scene.add(cat);
const blobSh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.7), new THREE.MeshBasicMaterial({ map: glowTex('0,0,0'), transparent: true, opacity: 0.4, depthWrite: false }));
blobSh.rotation.x = -Math.PI / 2; blobSh.rotation.z = catRot; blobSh.position.set(CAT.x, CAT.y + 0.006, CAT.z); scene.add(blobSh);

// ---------- salto al escritorio ----------
const [lx, lz] = qn('land', [-0.2, -0.42]);
const LAND = new THREE.Vector3(lx, surfaceAt(lx, lz, 1.2) + 0.006, lz);
const amber = (o = 0.95) => new THREE.MeshBasicMaterial({ color: '#ffc861', transparent: true, opacity: o, depthWrite: false, depthTest: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.108, 48), amber()); ring.rotation.x = -Math.PI / 2; ring.position.copy(LAND); ring.renderOrder = 5; scene.add(ring);
const disc = new THREE.Mesh(new THREE.CircleGeometry(0.085, 48), amber(0.25)); disc.rotation.x = -Math.PI / 2; disc.position.copy(LAND); disc.renderOrder = 5; scene.add(disc);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex('255,200,97'), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
glow.position.copy(LAND).add(new THREE.Vector3(0, 0.03, 0)); glow.scale.set(0.45, 0.45, 1); scene.add(glow);
const dir = new THREE.Vector3(-Math.sin(catRot), 0, -Math.cos(catRot));
const start = CAT.clone().add(new THREE.Vector3(0, 0.32, 0)).addScaledVector(dir, 0.36);
const ctrl = start.clone().lerp(LAND, 0.5).add(new THREE.Vector3(0, 0.5, 0));
const arc = new THREE.QuadraticBezierCurve3(start, ctrl, LAND.clone().add(new THREE.Vector3(0, 0.03, 0)));
for (let i = 1; i < 20; i++) {
  const t = i / 20;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.35 + 0.65 * t }));
  dot.position.copy(arc.getPoint(t)); scene.add(dot);
}

// ---------- luces (solo afectan al gato: el escaneo ya trae su luz) ----------
scene.add(new THREE.HemisphereLight('#f2f5ff', '#9a8a78', 1.25));
const key = new THREE.DirectionalLight('#fff4e4', 1.6);
key.position.set(-3.5, 2.6, 0.6); key.target.position.copy(CAT); scene.add(key.target);
key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.5, far: 8 });
key.shadow.camera.position.copy(key.position); key.shadow.radius = 4; key.shadow.bias = -0.0005;
scene.add(key);
room.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
cat.traverse(o => { if (o.isMesh) o.receiveShadow = false; });

// ---------- cámara ----------
camera.fov = 62; camera.near = Number(Q.get('near') || 0.05); camera.updateProjectionMatrix();
const [cx, cy, cz, tx, ty, tz] = qn('cam', [1.45, 1.2, 0.55, -0.6, 0.45, -0.25]);
camera.position.set(cx, cy, cz); camera.lookAt(tx, ty, tz);

if (Q.has('debug')) {
  for (const [p, c] of [[CAT, '#f00'], [LAND, '#0f0']]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.04), new THREE.MeshBasicMaterial({ color: c, depthTest: false })); s.position.copy(p); s.renderOrder = 9; scene.add(s); }
  scene.add(new THREE.AxesHelper(0.5));
}

// ---------- minimapa: vista cenital real del escaneo ----------
const mapCanvas = document.getElementById('mapgl');
const mapR = new THREE.WebGLRenderer({ canvas: mapCanvas, antialias: true, alpha: true });
mapR.setPixelRatio(window.devicePixelRatio); mapR.setSize(mapCanvas.clientWidth, mapCanvas.clientHeight, false);
mapR.outputColorSpace = THREE.SRGBColorSpace;
const mw = 3.7, mh = mw * mapCanvas.clientHeight / mapCanvas.clientWidth;
const mapCam = new THREE.OrthographicCamera(-mw / 2, mw / 2, mh / 2, -mh / 2, 0.1, 20);
mapCam.position.set(0, 1.9, 0); mapCam.up.set(0, 0, -1); mapCam.lookAt(0, 0, 0);
const mapScene = new THREE.Scene(); mapScene.add(room.clone());
mapR.render(mapScene, mapCam);
function toMap(p) { const v = p.clone().project(mapCam); return [(v.x + 1) / 2 * mapCanvas.clientWidth, (1 - v.y) / 2 * mapCanvas.clientHeight]; }
const [mcx, mcy] = toMap(CAT), [mlx, mly] = toMap(LAND);
document.getElementById('mapcat').setAttribute('transform', `translate(${mcx} ${mcy}) rotate(${-catRot * 180 / Math.PI})`);
document.getElementById('maptarget').setAttribute('transform', `translate(${mlx} ${mly})`);

function placePrompt() {
  const p = arc.getPoint(0.3).project(camera);
  const el = document.getElementById('prompt');
  el.style.left = ((p.x + 1) / 2 * innerWidth) + 'px';
  el.style.top = ((1 - p.y) / 2 * innerHeight) + 'px';
}
await document.fonts.ready;
renderer.render(scene, camera);
placePrompt();
console.log('cat y', CAT.y.toFixed(3), 'land y', LAND.y.toFixed(3));
requestAnimationFrame(() => { window.__ready = true; });
