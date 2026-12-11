import * as THREE from 'three';
import { World } from './world.js';
import { createCat } from './cat.js';
import { Input } from './input.js';
import { CameraRig } from './camera.js';
import { Sfx } from './audio.js';
import { Fish, Glass, GLOW_AMBER, GLOW_BLACK } from './props.js';
import { buildSketch } from './sketch.js';
import { Hud } from './hud.js';
import { Misiones } from './missions.js';
import { ESTUDIO as LEVEL } from './level-estudio.js';

const TEST = new URLSearchParams(location.search).has('test');
const $ = (id) => document.getElementById(id);

// ---------- parámetros del gato (metros, segundos) ----------
const R = 0.07;              // radio de colisión
const BODY_H = [0.05, 0.12]; // alturas de los rayos de colisión sobre las patas
const STEP = 0.06;           // escalón que sube caminando
const WALK = 0.55, RUN = 1.25;
const MAX_UP = 0.95;         // salto vertical máximo
const MAX_JUMP_DIST = 1.05;

// ---------- render ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9e4dc');
const camera = new THREE.PerspectiveCamera(64, innerWidth / innerHeight, 0.02, 30);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// luz solo para el gato y los objetos (el escaneo ya trae su iluminación)
scene.add(new THREE.HemisphereLight('#f4f6ff', '#9a8a78', 1.3));
const sun = new THREE.DirectionalLight('#fff3e0', 1.5); sun.position.set(-3.5, 2.6, 0.4); scene.add(sun);

// ---------- carga ----------
const world = new World();
scene.add(world.group);
await world.load(LEVEL.glb, (p) => { $('loadbar').style.width = Math.round(p * 100) + '%'; });
$('loading').classList.add('done'); setTimeout(() => ($('loading').style.display = 'none'), 450);
$('intro').classList.remove('done');

const input = new Input($('game'));
const sfx = new Sfx();
const hud = new Hud();
const rig = new CameraRig(camera, world);
const sketch = buildSketch($('sketch'), LEVEL, 256, 140);

// ---------- gato ----------
const cat = createCat();
scene.add(cat.root);
const blobShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.36), new THREE.MeshBasicMaterial({ map: GLOW_BLACK, transparent: true, opacity: 0.45, depthWrite: false }));
blobShadow.rotation.x = -Math.PI / 2; scene.add(blobShadow);

const P = {
  pos: new THREE.Vector3(), heading: 0, speed: 0, vy: 0, turn: 0,
  mode: 'ground', jump: null, superficie: null,
};
function spawn() {
  const s = LEVEL.spawn;
  P.pos.set(s.x, world.ground(s.x, 0.4, s.z) ?? 0, s.z);
  P.heading = s.heading; P.mode = 'ground'; P.speed = 0; P.vy = 0;
  rig.first = true;
}
spawn();

// ---------- objetos ----------
const fishes = LEVEL.pescaditos.map((f) => {
  const y = world.ground(f.x, f.desde, f.z) ?? 0;
  const fish = new Fish(new THREE.Vector3(f.x, y, f.z)); scene.add(fish.group); return fish;
});
const glass = new Glass(world, LEVEL.vaso.x, LEVEL.vaso.z); scene.add(glass.group);

// indicador de salto: aro en el punto de aterrizaje + puntos del arco
const ringMat = new THREE.MeshBasicMaterial({ color: '#ffc861', transparent: true, opacity: 0.95, depthWrite: false, depthTest: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.064, 40), ringMat); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 5;
const ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_AMBER, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); ringGlow.scale.set(0.26, 0.26, 1);
const dots = Array.from({ length: 14 }, (_, i) => new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.3 + 0.7 * (i + 1) / 15, depthTest: false })));
const jumpUI = new THREE.Group(); jumpUI.add(ring, ringGlow, ...dots); jumpUI.visible = false; scene.add(jumpUI);

// ---------- estado de juego ----------
const G = { pescaditos: 0, ruido: 0, travesuras: 0, t: 0, done: false, lastNoiseWarn: -10 };
const misiones = new Misiones(hud, () => terminar());
hud.pescaditos(0, fishes.length);

function surfaceName(x, z, y) {
  if (y < 0.12) return null;
  const s = LEVEL.superficies.find((s) => x >= s.x[0] && x <= s.x[1] && z >= s.z[0] && z <= s.z[1]);
  return s || null;
}
function facing(h = P.heading) { return new THREE.Vector3(-Math.sin(h), 0, -Math.cos(h)); }
function noise(v) { G.ruido = Math.min(100, G.ruido + v); }
function travesura(texto) { G.travesuras++; hud.toast(`+1 travesura: <b>${texto}</b>`); }

// ¿Es buen lugar para aterrizar? plano y con espacio arriba
function flatSpot(x, y, z) {
  for (const [dx, dz] of [[0.045, 0], [-0.045, 0], [0, 0.045], [0, -0.045]]) {
    const g = world.ground(x + dx, y + 0.08, z + dz, 0.2);
    if (g === null || Math.abs(g - y) > 0.035) return false;
  }
  return world.clearanceUp(x, y + 0.01, z, 0.2) >= 0.19;
}

function arcFor(from, to) {
  const top = Math.max(from.y, to.y) + 0.1 + 0.12 * from.distanceTo(to);
  const mid = from.clone().lerp(to, 0.5); mid.y = top + (top - (from.y + to.y) / 2) * 0.6;
  return new THREE.QuadraticBezierCurve3(from.clone(), mid, to.clone());
}
function arcClear(curve) {
  const head = new THREE.Vector3(0, 0.1, 0);
  let prev = curve.getPoint(0.06).add(head);
  for (let i = 2; i <= 8; i++) {
    const p = curve.getPoint(Math.min(i / 8, 0.94)).add(head);
    if (!world.segmentClear(prev, p)) return false;
    prev = p;
  }
  return true;
}

// Busca hacia dónde saltar en la dirección en que mira el gato
function findJump() {
  const dir = facing();
  const p = P.pos;
  // subir
  for (let d = 0.14; d <= MAX_JUMP_DIST; d += 0.035) {
    const x = p.x + dir.x * d, z = p.z + dir.z * d;
    const g = world.ground(x, p.y + MAX_UP + 0.04, z, MAX_UP + 0.5);
    if (g === null) continue;
    const dh = g - p.y;
    if (dh > MAX_UP) break;              // pared o algo demasiado alto
    if (dh < 0.12) continue;
    for (const extra of [0.1, 0.06, 0.14]) {
      const lx = p.x + dir.x * (d + extra), lz = p.z + dir.z * (d + extra);
      const gl = world.ground(lx, g + 0.15, lz, 0.4);
      if (gl === null || gl - p.y < 0.12 || gl - p.y > MAX_UP) continue;
      if (!flatSpot(lx, gl, lz)) continue;
      const to = new THREE.Vector3(lx, gl, lz);
      const curve = arcFor(p, to);
      if (!arcClear(curve)) continue;
      const s = surfaceName(lx, lz, gl);
      return { type: 'up', to, curve, label: s ? `Saltar ${s.texto}` : 'Saltar' };
    }
    break;
  }
  // bajar (si está en altura)
  const below = world.ground(p.x, p.y - 0.02, p.z, 2);
  if (p.y > 0.14 && below !== null) {
    for (let d = 0.12; d <= 0.8; d += 0.04) {
      const x = p.x + dir.x * d, z = p.z + dir.z * d;
      const g = world.ground(x, p.y + 0.05, z, 2);
      if (g === null || p.y - g < 0.12) continue;
      const lx = p.x + dir.x * (d + 0.14), lz = p.z + dir.z * (d + 0.14);
      const gl = world.ground(lx, p.y + 0.05, lz, 2);
      if (gl === null || p.y - gl < 0.12 || !flatSpot(lx, gl, lz)) continue;
      const to = new THREE.Vector3(lx, gl, lz);
      const curve = arcFor(p, to);
      if (!arcClear(curve)) continue;
      const s = surfaceName(lx, lz, gl);
      return { type: 'down', to, curve, label: s ? `Saltar ${s.texto}` : 'Bajar al suelo' };
    }
  }
  return null;
}

// acción contextual (tecla E / botón)
function findAction() {
  const p = P.pos;
  if (glass.state === 'mesa') {
    const dx = glass.pos.x - p.x, dz = glass.pos.z - p.z;
    if (Math.hypot(dx, dz) < 0.2 && Math.abs(glass.pos.y - p.y) < 0.08) return { id: 'vaso', label: 'Empujar el vaso', at: glass.pos };
  }
  const k = LEVEL.teclado;
  if (P.superficie === 'escritorio' && p.x > k.x[0] && p.x < k.x[1] && p.z > k.z[0] && p.z < k.z[1]) return { id: 'teclado', label: 'Acostarse en el teclado', at: p };
  if (P.speed < 0.05) return { id: 'acostarse', label: 'Acostarse', at: p, quiet: true };
  return null;
}

let jumpCand = null, actionCand = null;

function startJump(c) {
  P.mode = 'jump';
  const dist = P.pos.distanceTo(c.to);
  P.jump = { curve: c.curve, t: 0, dur: 0.36 + 0.22 * dist, dir: c.type === 'up' ? 1 : -1 };
  jumpUI.visible = false;
}

function updatePlayer(dt) {
  const mv = input.move, mag = Math.min(1, Math.hypot(mv.x, mv.y));

  if (P.mode === 'lie') {
    if (mag > 0.25) P.mode = 'ground';
    P.speed = 0;
  }

  if (P.mode === 'jump') {
    const j = P.jump; j.t += dt / j.dur;
    const t = Math.min(j.t, 1);
    P.pos.copy(j.curve.getPoint(t));
    const tan = j.curve.getTangent(Math.min(t, 0.98));
    if (Math.hypot(tan.x, tan.z) > 0.05) P.heading = Math.atan2(-tan.x, -tan.z);
    if (j.t >= 1) { P.mode = 'ground'; P.speed = 0; noise(5); sfx.thump(); }
    return;
  }

  if (P.mode === 'ground' || P.mode === 'fall') {
    // dirección deseada relativa a la cámara
    const want = new THREE.Vector3().addScaledVector(rig.forward(), mv.y).addScaledVector(rig.right(), mv.x);
    const targetSpeed = (input.run ? RUN : WALK) * mag;
    P.speed += (targetSpeed - P.speed) * (1 - Math.exp(-dt * (targetSpeed > P.speed ? 8 : 12)));
    let turn = 0;
    if (mag > 0.05) {
      const h = Math.atan2(-want.x, -want.z);
      let d = ((h - P.heading + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2;
      const maxTurn = dt * 9;
      turn = THREE.MathUtils.clamp(d, -maxTurn, maxTurn);
      P.heading += turn;
      P.turn = THREE.MathUtils.lerp(P.turn, THREE.MathUtils.clamp(d, -1, 1), 1 - Math.exp(-dt * 8));
    } else P.turn *= Math.exp(-dt * 6);
    // moverse hacia donde mira (más natural para un gato) cuando ya está casi alineado
    const dir = facing();
    const align = mag > 0.05 ? Math.max(0, dir.dot(want.clone().normalize())) : 0;
    const delta = dir.multiplyScalar(P.speed * dt * (0.35 + 0.65 * align));
    const before = P.pos.clone();
    world.moveHorizontal(P.pos, delta, R, BODY_H);

    if (P.mode === 'ground') {
      const g = world.ground(P.pos.x, P.pos.y + STEP, P.pos.z, 3);
      if (g === null) { P.pos.copy(before); P.speed = 0; }
      else if (g >= P.pos.y - 0.025) P.pos.y = g;
      else { P.mode = 'fall'; P.vy = 0; }
    }
    if (P.mode === 'fall') {
      P.vy -= 9.8 * dt; P.pos.y += P.vy * dt;
      const g = world.ground(P.pos.x, P.pos.y + STEP + 0.3, P.pos.z, 3) ?? 0;
      if (P.pos.y <= g) { P.pos.y = g; P.mode = 'ground'; if (P.vy < -1.5) { noise(6); sfx.thump(); } P.vy = 0; }
    }
    if (input.run && P.speed > 0.8) noise(dt * 7);
  }

  const s = surfaceName(P.pos.x, P.pos.z, P.pos.y);
  P.superficie = s ? s.id : (P.pos.y > 0.12 ? 'alto' : 'suelo');

  // salto / acción disponibles
  jumpCand = P.mode === 'ground' || P.mode === 'lie' ? findJump() : null;
  actionCand = P.mode === 'ground' ? findAction() : null;
  if (input.take('jump') && jumpCand && P.mode !== 'jump') { if (P.mode === 'lie') P.mode = 'ground'; startJump(jumpCand); }
  if (input.take('action') && actionCand) doAction(actionCand);
  if (input.take('meow')) { sfx.meow(); noise(14); }
}

function doAction(a) {
  if (a.id === 'vaso') {
    const d = new THREE.Vector3(glass.pos.x - P.pos.x, 0, glass.pos.z - P.pos.z);
    if (glass.push(d)) { noise(3); }
  } else if (a.id === 'teclado') {
    P.mode = 'lie';
    if (!G.teclado) { G.teclado = true; noise(10); travesura('siesta sobre el teclado'); }
  } else if (a.id === 'acostarse') {
    P.mode = P.mode === 'lie' ? 'ground' : 'lie';
  }
}

// ---------- bucle ----------
const tmp = new THREE.Vector3();
function screenOf(v) { tmp.copy(v).project(camera); return { x: (tmp.x + 1) / 2 * innerWidth, y: (1 - tmp.y) / 2 * innerHeight, behind: tmp.z > 1 }; }

function frame(dt) {
  dt = Math.min(dt, 1 / 20);
  G.t += dt;
  input.poll();
  if (!G.done) updatePlayer(dt);

  // gato visual
  cat.root.position.copy(P.pos);
  cat.root.rotation.y = P.heading;
  cat.update(dt, { speed: P.speed, mode: P.mode, jumpT: P.jump?.t ?? 0, jumpDir: P.jump?.dir ?? 1, turn: P.turn });
  const gy = P.mode === 'ground' || P.mode === 'lie' ? P.pos.y : (world.ground(P.pos.x, P.pos.y + 0.02, P.pos.z, 3) ?? 0);
  blobShadow.position.set(P.pos.x, gy + 0.004, P.pos.z);
  blobShadow.rotation.z = P.heading;
  const hAbove = Math.max(0, P.pos.y - gy);
  blobShadow.material.opacity = 0.45 * Math.max(0.2, 1 - hAbove * 2);

  // cámara
  const look = input.consumeLook();
  const manual = performance.now() / 1000 - input.lastLookTime < 1.4;
  // la cámara se acomoda sola detrás del gato solo al avanzar (no al girar de costado, si no el gato daría vueltas)
  const forwardish = input.move.y > 0.3 && Math.abs(input.move.x) < 0.35 && P.speed > 0.08;
  rig.update(dt, P.pos, P.heading, look, forwardish || P.mode === 'jump', manual);

  // indicador de salto
  if (jumpCand && P.mode !== 'jump') {
    jumpUI.visible = true;
    ring.position.copy(jumpCand.to).y += 0.006;
    ringGlow.position.copy(jumpCand.to).y += 0.02;
    const pulse = 1 + Math.sin(G.t * 6) * 0.08; ring.scale.setScalar(pulse);
    dots.forEach((d, i) => d.position.copy(jumpCand.curve.getPoint((i + 1) / (dots.length + 1))));
  } else jumpUI.visible = false;

  // aviso contextual
  const quietOk = actionCand && actionCand.quiet && P.superficie !== 'suelo' && P.mode !== 'lie';
  const prio = actionCand && !actionCand.quiet ? actionCand : jumpCand ? { label: jumpCand.label, key: 'jump', at: jumpCand.curve.getPoint(0.5) } : quietOk ? actionCand : null;
  if (prio && !G.done && P.mode !== 'jump') {
    const key = prio.key || 'action';
    const at = (prio.at || P.pos).clone(); at.y += 0.09;
    const sp = screenOf(at);
    hud.aviso(prio.label, key, sp.behind ? screenOf(P.pos.clone().setY(P.pos.y + 0.25)) : sp);
  } else hud.aviso(null);

  // objetos
  for (const f of fishes) {
    f.update(dt);
    if (!f.taken && f.group.position.distanceTo(tmp.copy(P.pos).setY(P.pos.y + 0.06)) < 0.13) {
      f.taken = true; G.pescaditos++; sfx.chime(); hud.pescaditos(G.pescaditos, fishes.length);
      hud.toast(`¡Pescadito! <b>${G.pescaditos}/${fishes.length}</b>`, 1.6);
    }
  }
  if (glass.update(dt) === 'roto') { G.vasoRoto = true; sfx.crash(); noise(35); travesura('el vaso al suelo'); }

  // ruido
  G.ruido = Math.max(0, G.ruido - dt * 5);
  if (G.ruido >= 99 && G.t - G.lastNoiseWarn > 6) { G.lastNoiseWarn = G.t; hud.toast('El humano te miró fijo… <b>disimula</b>', 2.4); G.ruido = 70; }
  hud.ruido(G.ruido);

  // misiones
  misiones.update(dt, {
    superficie: P.superficie,
    distVaso: Math.hypot(glass.pos.x - P.pos.x, glass.pos.z - P.pos.z) + Math.abs(glass.pos.y - P.pos.y),
    pescaditos: G.pescaditos, pescaditosTotal: fishes.length,
    teclado: !!G.teclado, vasoRoto: !!G.vasoRoto,
  });
  hud.update(dt);

  // croquis
  sketch.setCat(P.pos.x, P.pos.z, P.heading);
  sketch.setTarget(objetivo());

  renderer.render(scene, camera);
}

function objetivo() {
  const m = misiones.actual; if (!m) return null;
  if (misiones.i === 0) return misiones.paso === 0 ? { x: -0.4, z: -0.5 } : { x: -0.4, z: -0.5 };
  if (misiones.i === 1) return glass.state === 'volcado' ? null : glass.pos;
  const f = fishes.find((f) => !f.taken); return f ? f.base : null;
}

function terminar() {
  G.done = true;
  $('endfish').textContent = `${G.pescaditos}/${fishes.length}`;
  $('endtrav').textContent = G.travesuras;
  $('end').classList.add('show');
}
$('again').addEventListener('click', () => location.reload());

// pantalla de inicio
$('start').addEventListener('click', () => { sfx.unlock(); $('intro').classList.add('done'); });
addEventListener('pointerdown', () => sfx.unlock());
addEventListener('keydown', () => sfx.unlock());

if (!TEST) {
  let last = performance.now();
  renderer.setAnimationLoop(() => { const now = performance.now(); frame((now - last) / 1000); last = now; });
} else {
  frame(1 / 60);
}

// ganchos para pruebas automáticas
window.__game = {
  step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) frame(dt); },
  input, P, G, glass, fishes, misiones, world,
  teleport(x, z, h, y) { P.pos.set(x, y ?? (world.ground(x, 1.5, z) ?? 0), z); if (h !== undefined) P.heading = h; P.mode = 'ground'; rig.first = true; },
  get jump() { return jumpCand; }, get action() { return actionCand; },
  flatSpot, arcFor, arcClear, findJump,
};
window.__ready = true;
