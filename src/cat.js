import * as THREE from 'three';

// Gato low-poly atigrado con "esqueleto" simple para animar patas, cuerpo, cabeza y cola.
// Se modela a tamaño completo y se escala (SCALE) para el juego.
export const CAT_SCALE = 0.5;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const SPH = new THREE.SphereGeometry(1, 32, 20);

function blob(parent, material, pos, scale, geo = SPH) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos); m.scale.set(...scale); m.castShadow = true;
  parent.add(m); return m;
}

export function createCat() {
  const base = '#a7abb1';
  const furTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const sp = g.createLinearGradient(0, 0, w, 0);
    sp.addColorStop(0.55, 'rgba(60,62,68,0)'); sp.addColorStop(0.75, 'rgba(60,62,68,.55)'); sp.addColorStop(0.95, 'rgba(60,62,68,0)');
    g.fillStyle = sp; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 11; i++) {
      const y = 34 + i * (h - 68) / 10, th = 6 + (i % 3);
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
  const grey = mat(base);
  const white = mat('#f1ece3');
  const pink = mat('#e8a3a6', { roughness: 0.7 });

  const root = new THREE.Group();          // pies en y=0, mira hacia -z
  const body = new THREE.Group();          // todo lo que sube/baja con la respiración, al acostarse, etc.
  root.add(body);
  root.scale.setScalar(CAT_SCALE);

  const bodyGeo = new THREE.SphereGeometry(1, 40, 24).rotateX(Math.PI / 2);
  blob(body, fur, [0, 0.225, 0.02], [0.11, 0.1, 0.22], bodyGeo);
  for (const s of [-1, 1]) {
    blob(body, grey, [s * 0.048, 0.195, 0.11], [0.056, 0.09, 0.09]);
    blob(body, grey, [s * 0.045, 0.22, -0.12], [0.046, 0.075, 0.062]);
  }
  blob(body, white, [0, 0.215, -0.172], [0.066, 0.078, 0.058]);
  blob(body, grey, [0, 0.29, -0.18], [0.062, 0.072, 0.068]);

  const head = new THREE.Group(); head.position.set(0, 0.36, -0.25); body.add(head);
  blob(head, grey, [0, 0, 0], [0.086, 0.076, 0.08]);
  for (const s of [-1, 1]) blob(head, grey, [s * 0.036, -0.022, -0.028], [0.056, 0.046, 0.05]);
  blob(head, white, [0, -0.032, -0.07], [0.04, 0.03, 0.03]);
  blob(head, pink, [0, -0.013, -0.096], [0.011, 0.008, 0.008]);
  const eyes = [];
  for (const s of [-1, 1]) {
    eyes.push(blob(head, mat('#a6d65e', { roughness: 0.2, emissive: '#2c3d10' }), [s * 0.034, 0.008, -0.068], [0.014, 0.012, 0.008]));
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.075, 18), grey);
    ear.position.set(s * 0.047, 0.07, 0.004); ear.rotation.set(-0.12, 0, -s * 0.33); ear.castShadow = true; head.add(ear);
    const inn = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 18), pink);
    inn.position.set(s * 0.045, 0.064, -0.008); inn.rotation.set(-0.12, 0, -s * 0.33); head.add(inn);
    for (let k = 0; k < 3; k++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 0.09, 4), mat('#ffffff'));
      w.position.set(s * 0.06, -0.028 - k * 0.006, -0.075); w.rotation.z = Math.PI / 2 + s * (k - 1) * 0.12; w.rotation.y = s * 0.35;
      head.add(w);
    }
  }

  // patas: pivote arriba (hombro/cadera) para poder girarlas
  const legGeo = new THREE.CapsuleGeometry(0.027, 0.12, 6, 16);
  const legs = [];
  for (const [x, z, hind] of [[-0.046, -0.14, 0], [0.046, -0.135, 0], [-0.058, 0.15, 1], [0.058, 0.155, 1]]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.17, z); body.add(pivot);
    const leg = new THREE.Mesh(legGeo, grey); leg.position.y = -0.083; leg.castShadow = true; pivot.add(leg);
    if (hind) { leg.scale.set(1.08, 0.97, 1.08); blob(pivot, grey, [0, -0.04, 0.015], [0.03, 0.045, 0.036]); }
    blob(pivot, white, [0, -0.153, -0.014], [0.029, 0.019, 0.036]);
    pivot.userData.hind = !!hind;
    legs.push(pivot);
  }

  // cola: pivote en la base
  const tail = new THREE.Group(); tail.position.set(0, 0.25, 0.2); body.add(tail);
  const pts = [[0, 0, 0], [0, 0.03, 0.09], [0.012, 0.13, 0.17], [0.03, 0.26, 0.19], [0.055, 0.35, 0.15], [0.085, 0.375, 0.09]].map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.021, 14), new THREE.MeshStandardMaterial({ map: tailTex, roughness: 0.85 }));
  tailMesh.castShadow = true; tail.add(tailMesh);
  blob(tail, mat('#3e4046'), curve.getPoint(1).toArray(), [0.021, 0.021, 0.021]);

  // ---------- animación ----------
  let phase = 0, t = 0, lie = 0, blinkT = 2;
  const lerp = THREE.MathUtils.lerp;

  // estado: { speed (m/s), mode: 'ground'|'jump'|'fall'|'lie', jumpT (0..1), turn }
  function update(dt, s) {
    t += dt;
    const targetLie = s.mode === 'lie' ? 1 : 0;
    lie = lerp(lie, targetLie, 1 - Math.exp(-dt * 6));
    const gait = Math.min(s.speed / 1.2, 1);
    phase += dt * (4 + s.speed * 14);
    const amp = s.mode === 'ground' ? (0.15 + 0.55 * gait) * Math.min(s.speed * 6, 1) : 0;

    // patas
    legs.forEach((p, i) => {
      const off = (i === 0 || i === 3) ? 0 : Math.PI;
      let rx = Math.sin(phase + off) * amp;
      if (s.mode === 'jump' || s.mode === 'fall') {
        const k = s.mode === 'jump' ? Math.sin(Math.min(s.jumpT, 1) * Math.PI) : 0.6;
        rx = p.userData.hind ? -0.9 * k : 0.9 * k;
      }
      rx = lerp(rx, 1.45, lie);
      p.rotation.x = lerp(p.rotation.x, rx, 1 - Math.exp(-dt * 18));
    });

    // cuerpo: respiración, rebote al caminar, agacharse al acostarse
    const breathe = Math.sin(t * 2.2) * 0.004;
    const bob = s.mode === 'ground' ? Math.abs(Math.sin(phase)) * 0.012 * gait : 0;
    body.position.y = breathe + bob - lie * 0.12;
    let pitch = 0;
    if (s.mode === 'jump') pitch = (0.5 - s.jumpT) * 0.6 * s.jumpDir;
    body.rotation.x = lerp(body.rotation.x, pitch, 1 - Math.exp(-dt * 10));
    body.rotation.z = lerp(body.rotation.z, -s.turn * 0.08, 1 - Math.exp(-dt * 8));

    // cabeza: mira un poco hacia donde gira, baja al acostarse
    head.rotation.y = lerp(head.rotation.y, s.turn * 0.25, 1 - Math.exp(-dt * 6));
    head.rotation.x = lerp(head.rotation.x, 0.1 - lie * 0.15 + Math.sin(t * 0.7) * 0.04, 1 - Math.exp(-dt * 4));
    head.position.y = 0.36 - lie * 0.02;

    // cola: se balancea, más tensa al correr, enroscada al acostarse
    tail.rotation.y = Math.sin(t * (1.6 + gait * 2)) * (0.25 + 0.1 * gait) * (1 - lie * 0.6);
    tail.rotation.x = lerp(tail.rotation.x, gait * 0.5 + lie * 1.25 + (s.mode === 'jump' ? 0.9 : 0), 1 - Math.exp(-dt * 5));

    // parpadeo
    blinkT -= dt;
    const blink = blinkT < 0.12 ? 0.15 : 1;
    if (blinkT < 0) blinkT = 2 + Math.random() * 3;
    eyes.forEach((e) => (e.scale.y = 0.012 * (lie > 0.8 ? 0.15 : blink)));
  }

  return { root, update, head };
}
