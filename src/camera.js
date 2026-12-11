import * as THREE from 'three';

const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

// Cámara en tercera persona que sigue al gato, se puede girar arrastrando
// y se acerca sola cuando una pared o un mueble se interpone.
export class CameraRig {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.yaw = 0;
    this.pitch = 0.5;
    this.dist = 0.9;
    this.curDist = 0.9;
    this.curPitch = null;
    this.target = new THREE.Vector3();
    this.first = true;
  }

  forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  right() { return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }

  update(dt, catPos, catHeading, look, moving, manualRecently) {
    this.yaw -= look.x * 0.006;
    this.pitch = THREE.MathUtils.clamp(this.pitch + look.y * 0.004, -0.05, 1.15);
    if (moving && !manualRecently) this.yaw = lerpAngle(this.yaw, catHeading, 1 - Math.exp(-dt * 1.6));

    const want = catPos.clone().add(new THREE.Vector3(0, 0.12, 0));
    if (this.first) { this.target.copy(want); this.yaw = catHeading; this.curPitch = this.pitch; this.curDist = this.dist; this.first = false; }
    else this.target.lerp(want, 1 - Math.exp(-dt * 10));

    // si algo tapa la cámara, prueba subirla antes de acercarla
    const probe = (pitch) => {
      const d = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch));
      const hit = this.world.cast(this.target, d, this.dist + 0.06);
      return { d, allowed: hit ? Math.max(0.14, hit.distance - 0.06) : this.dist, pitch };
    };
    let best = probe(this.pitch);
    if (best.allowed < this.dist * 0.75) {
      for (const extra of [0.3, 0.6, 0.9]) {
        const c = probe(Math.min(1.35, this.pitch + extra));
        if (c.allowed > best.allowed + 0.08) best = c;
        if (c.allowed >= this.dist * 0.75) break;
      }
    }
    this.curPitch = this.curPitch ?? this.pitch;
    this.curPitch += (best.pitch - this.curPitch) * (1 - Math.exp(-dt * 6));
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.curPitch), Math.sin(this.curPitch), Math.cos(this.yaw) * Math.cos(this.curPitch));
    const allowed = best.allowed;
    // se acerca rápido si algo tapa, se aleja despacio
    const k = allowed < this.curDist ? 1 - Math.exp(-dt * 25) : 1 - Math.exp(-dt * 3);
    this.curDist += (allowed - this.curDist) * k;

    this.camera.position.copy(this.target).addScaledVector(dir, this.curDist);
    this.camera.lookAt(this.target.x, this.target.y + 0.02, this.target.z);
  }
}
