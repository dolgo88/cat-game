"""Alinea un escaneo de KIRI Engine (GLB) para usarlo como nivel del juego.

1. Nivela el piso (lo deja horizontal).
2. Gira la habitación para que las paredes queden alineadas con los ejes X/Z.
3. Lo lleva a escala real usando la altura de una superficie conocida (p. ej. una mesa de 75 cm).
4. Lo centra con el piso en y = 0.

No toca la malla ni la textura: agrega un nodo padre con la transformación.

Uso:
    pip install trimesh pygltflib numpy
    python tools/alinear_escaneo.py entrada.glb assets/salida.glb --altura-referencia 0.75

--altura-referencia es la altura real (en metros) de la superficie horizontal más grande
que hay por encima del piso (normalmente una mesa o escritorio).
"""
import argparse
import numpy as np
import trimesh
from pygltflib import GLTF2, Node


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('entrada'); ap.add_argument('salida')
    ap.add_argument('--altura-referencia', type=float, default=0.75)
    a = ap.parse_args()

    m = trimesh.load(a.entrada).to_geometry()
    n, area, c = m.face_normals, m.area_faces, m.triangles_center

    # 1) piso: caras hacia arriba en la franja más baja
    up = n[:, 1] > 0.9
    low = up & (c[:, 1] < np.percentile(c[up, 1], 40))
    nf = (n[low] * area[low, None]).sum(0); nf /= np.linalg.norm(nf)
    R1 = trimesh.geometry.align_vectors(nf, [0, 1, 0])

    # 2) paredes: ángulo dominante de las normales horizontales (módulo 90°)
    m1 = m.copy(); m1.apply_transform(R1)
    nn, aa = m1.face_normals, m1.area_faces
    wall = np.abs(nn[:, 1]) < 0.2
    ang = np.degrees(np.arctan2(nn[wall, 2], nn[wall, 0])) % 90
    h, e = np.histogram(ang, bins=180, weights=aa[wall]); k = np.argmax(h)
    yaw = (e[k] + e[k + 1]) / 2
    M = trimesh.transformations.rotation_matrix(np.radians(yaw), [0, 1, 0]) @ R1

    # 3) escala: superficie horizontal dominante por encima del piso
    m2 = m.copy(); m2.apply_transform(M)
    nn, aa, cc = m2.face_normals, m2.area_faces, m2.triangles_center
    up = nn[:, 1] > 0.95
    piso = np.median(cc[up & (cc[:, 1] < np.percentile(cc[up, 1], 35)), 1])
    h, e = np.histogram(cc[up, 1] - piso, bins=60, range=(0.3, 1.5), weights=aa[up]); k = np.argmax(h)
    altura_modelo = (e[k] + e[k + 1]) / 2
    s = a.altura_referencia / altura_modelo

    # 4) centrar sobre el piso
    fl = up & (np.abs(cc[:, 1] - piso) < 0.06)
    x0 = np.mean(np.percentile(cc[fl, 0], [1, 99])); z0 = np.mean(np.percentile(cc[fl, 2], [1, 99]))
    T = np.eye(4); T[:3, 3] = [-x0, -piso, -z0]
    F = np.diag([s, s, s, 1.0]) @ T @ M

    g = GLTF2().load(a.entrada)
    sc = g.scenes[g.scene or 0]
    g.nodes.append(Node(name='alineado', children=list(sc.nodes), matrix=F.T.flatten().tolist()))
    sc.nodes = [len(g.nodes) - 1]
    g.save(a.salida)
    x = np.percentile(cc[fl, 0], [1, 99]); z = np.percentile(cc[fl, 2], [1, 99])
    print(f'giro {yaw:.1f}°, escala {s:.3f} (referencia {a.altura_referencia} m)')
    print(f'habitación aprox. {(x[1]-x[0])*s:.2f} x {(z[1]-z[0])*s:.2f} m -> {a.salida}')


if __name__ == '__main__':
    main()
