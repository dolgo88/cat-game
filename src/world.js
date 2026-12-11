import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);

// El escaneo de la habitación: se ve tal cual (luz ya "horneada" en la textura)
// y además es la geometría de colisión: el gato choca y salta sobre lo que realmente hay.
export class World {
  constructor() {
    this.group = new THREE.Group();
    this.meshes = [];
    this.ray = new THREE.Raycaster();
    this.ray.firstHitOnly = true;
    this._o = new THREE.Vector3();
  }

  async load(url, onProgress) {
    const gltf = await new GLTFLoader().loadAsync(url, (e) => onProgress?.(e.total ? e.loaded / e.total : 0));
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld); // geometría ya en coordenadas del mundo
      geo.computeBoundsTree();
      const map = o.material.map;
      if (map) { map.anisotropy = 8; map.colorSpace = THREE.SRGBColorSpace; }
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      this.meshes.push(mesh);
    });
    return this;
  }

  cast(origin, dir, far) {
    this.ray.set(origin, dir);
    this.ray.far = far;
    const hits = this.ray.intersectObjects(this.meshes, false);
    return hits[0] || null;
  }

  // Altura de la primera superficie debajo de (x, fromY, z), o null si no hay nada.
  ground(x, fromY, z, far = 3) {
    this._o.set(x, fromY, z);
    const h = this.cast(this._o, DOWN, far);
    return h ? h.point.y : null;
  }

  // Distancia libre hacia arriba desde un punto
  clearanceUp(x, y, z, far) {
    this._o.set(x, y, z);
    const h = this.cast(this._o, UP, far);
    return h ? h.distance : far;
  }

  // ¿Está libre el segmento a→b?
  segmentClear(a, b) {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    if (len < 1e-4) return true;
    return !this.cast(a, d.divideScalar(len), len);
  }

  // Movimiento horizontal con colisión: rayos a dos alturas del cuerpo + empuje radial
  moveHorizontal(pos, delta, radius, heights) {
    const len = Math.hypot(delta.x, delta.z);
    if (len > 1e-6) {
      const dir = new THREE.Vector3(delta.x / len, 0, delta.z / len);
      let free = Infinity;
      for (const h of heights) {
        const hit = this.cast(new THREE.Vector3(pos.x, pos.y + h, pos.z), dir, len + radius);
        if (hit) free = Math.min(free, hit.distance - radius);
      }
      const step = Math.max(0, Math.min(len, free));
      pos.x += dir.x * step;
      pos.z += dir.z * step;
    }
    // empuje para separarse de paredes cercanas (permite deslizar a lo largo de ellas)
    const push = new THREE.Vector3();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      for (const h of heights) {
        const hit = this.cast(new THREE.Vector3(pos.x, pos.y + h, pos.z), dir, radius);
        if (hit) push.addScaledVector(dir, -(radius - hit.distance) * 0.5);
      }
    }
    pos.x += THREE.MathUtils.clamp(push.x, -0.03, 0.03);
    pos.z += THREE.MathUtils.clamp(push.z, -0.03, 0.03);
  }
}
