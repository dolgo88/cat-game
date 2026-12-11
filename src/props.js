import * as THREE from 'three';

function glowTexture(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const GLOW_AMBER = glowTexture('255,200,97');
export const GLOW_BLACK = glowTexture('0,0,0');

// Pescadito coleccionable: flota, gira y brilla
export class Fish {
  constructor(pos) {
    this.base = pos.clone();
    this.group = new THREE.Group();
    this.group.position.copy(pos);
    const orange = new THREE.MeshStandardMaterial({ color: '#ff9f43', roughness: 0.4, emissive: '#7a3a00', emissiveIntensity: 0.5 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), orange);
    body.scale.set(0.035, 0.022, 0.012); this.group.add(body);
    const tailShape = new THREE.Shape(); tailShape.moveTo(0, 0); tailShape.lineTo(0.03, 0.02); tailShape.lineTo(0.03, -0.02); tailShape.closePath();
    const tail = new THREE.Mesh(new THREE.ShapeGeometry(tailShape), new THREE.MeshStandardMaterial({ color: '#ff8a1f', side: THREE.DoubleSide, emissive: '#7a3a00', emissiveIntensity: 0.5 }));
    tail.position.x = 0.028; this.group.add(tail);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: '#1d1b22' }));
    eye.position.set(-0.02, 0.006, 0.011); this.group.add(eye);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_AMBER, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(0.2, 0.2, 1); this.group.add(glow);
    this.taken = false; this.t = Math.random() * 6; this.fade = 1;
  }
  update(dt) {
    this.t += dt;
    if (this.taken) {
      this.fade = Math.max(0, this.fade - dt * 3);
      this.group.position.y += dt * 0.4;
      this.group.scale.setScalar(this.fade);
      this.group.visible = this.fade > 0;
      return;
    }
    this.group.position.y = this.base.y + 0.06 + Math.sin(this.t * 2.4) * 0.012;
    this.group.rotation.y = this.t * 1.8;
  }
}

// Vaso con agua sobre el escritorio: se puede empujar y, si sale del borde, cae y se vuelca.
export class Glass {
  constructor(world, x, z) {
    this.world = world;
    const y = world.ground(x, 1.2, z) ?? 0.75;
    this.pos = new THREE.Vector3(x, y, z);
    this.group = new THREE.Group(); this.group.position.copy(this.pos);
    const glassMat = new THREE.MeshStandardMaterial({ color: '#eaf6ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.11, 24, 1, true), glassMat); cup.position.y = 0.055;
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.028, 24), glassMat); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.002;
    this.water = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.027, 0.07, 24), new THREE.MeshStandardMaterial({ color: '#8fcbea', transparent: true, opacity: 0.6, roughness: 0.1 }));
    this.water.position.y = 0.037;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0018, 6, 32), new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.1 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.11;
    this.inner = new THREE.Group(); this.inner.add(cup, bottom, this.water, rim);
    this.group.add(this.inner);
    this.state = 'mesa'; // 'mesa' | 'empujado' | 'cayendo' | 'volcado'
    this.vel = new THREE.Vector3(); this.slide = 0; this.tip = 0; this.tipAxis = new THREE.Vector3(1, 0, 0);
    this.puddle = null;
  }

  push(dir) {
    if (this.state !== 'mesa') return false;
    this.state = 'empujado'; this.slide = 0.12; this.vel.set(dir.x, 0, dir.z).normalize();
    this.tipAxis.set(this.vel.z, 0, -this.vel.x);
    return true;
  }

  // devuelve 'roto' en el cuadro en que toca el piso
  update(dt) {
    if (this.state === 'empujado') {
      const s = Math.min(this.slide, dt * 0.5);
      this.pos.addScaledVector(this.vel, s); this.slide -= s;
      const g = this.world.ground(this.pos.x, this.pos.y + 0.05, this.pos.z);
      if (g === null || g < this.pos.y - 0.05) { this.state = 'cayendo'; this.vy = 0; this.vel.multiplyScalar(0.45); }
      else if (this.slide <= 0) this.state = 'mesa';
    } else if (this.state === 'cayendo') {
      this.vy -= 9.8 * dt;
      this.pos.y += this.vy * dt; this.pos.addScaledVector(this.vel, dt);
      this.tip = Math.min(Math.PI / 2, this.tip + dt * 5);
      const g = this.world.ground(this.pos.x, this.pos.y + 0.2, this.pos.z) ?? 0;
      if (this.pos.y <= g) {
        this.pos.y = g; this.state = 'volcado'; this.tip = Math.PI / 2;
        this.water.visible = false;
        const p = new THREE.Mesh(new THREE.CircleGeometry(0.11, 28), new THREE.MeshBasicMaterial({ color: '#9fd3ef', transparent: true, opacity: 0.45, depthWrite: false }));
        p.rotation.x = -Math.PI / 2; p.scale.set(1.4, 1, 1); p.position.set(this.pos.x + this.vel.x * 0.15, g + 0.004, this.pos.z + this.vel.z * 0.15);
        this.puddle = p; this.group.parent.add(p);
        this.group.position.copy(this.pos); this.applyTip();
        return 'roto';
      }
    }
    this.group.position.copy(this.pos);
    this.applyTip();
    return null;
  }
  applyTip() {
    this.inner.quaternion.setFromAxisAngle(this.tipAxis, this.tip);
    if (this.tip > 0) this.inner.position.y = Math.sin(this.tip) * 0.034;
  }
}
