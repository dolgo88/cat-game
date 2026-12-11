# Gato en casa

Juego en tercera persona para el navegador: eres un gato haciendo travesuras en un departamento real,
escaneado en 3D con el celular.

El primer nivel es el **estudio**: el humano está en una reunión y el escritorio es tuyo.

## Cómo se juega

| | Escritorio | Celular (en horizontal) |
|---|---|---|
| Moverse | WASD o flechas | Arrastrar en la mitad izquierda |
| Correr | Shift | Llevar el joystick hasta el borde |
| Saltar | Espacio | Botón **Saltar** |
| Acción (empujar, acostarse) | E | Botón **Acción** |
| Maullar | Q | Botón **Miau** |
| Girar la cámara | Arrastrar con el ratón | Arrastrar en la mitad derecha |

Los saltos son contextuales, como en *Stray*: cuando hay una superficie alcanzable delante del gato
aparece un aro y un arco de puntos. El gato puede subirse a cualquier superficie real del escaneo
(escritorio, radiador, mueble, silla...).

### Misiones del estudio

1. **Teclado calentito**: sube al escritorio y acuéstate sobre el teclado.
2. **El vaso rebelde**: tira el vaso de agua del escritorio.
3. **Botín escondido**: encuentra los 3 pescaditos.

El medidor de **ruido** sube al correr, aterrizar, maullar o romper cosas, y baja solo.

## Desarrollo

```bash
npm install
npm run dev     # compila al guardar y sirve en http://localhost:8000
npm run build   # genera game.js minificado
```

El juego es estático (`index.html` + `game.js` + `assets/`), así que se puede publicar tal cual en
GitHub Pages (Settings → Pages → rama `main`, carpeta raíz).

### Estructura

```
src/
  main.js            bucle de juego, movimiento del gato, saltos e interacciones
  world.js           carga el escaneo y lo usa como colisión (raycasts con three-mesh-bvh)
  cat.js             modelo del gato y su animación (caminar, saltar, acostarse, cola, parpadeo)
  camera.js          cámara en tercera persona que esquiva paredes
  input.js           teclado, ratón y controles táctiles
  missions.js        misiones del nivel
  hud.js             interfaz (misión, avisos, ruido, pescaditos)
  sketch.js          minimapa en estilo croquis
  props.js           pescaditos y el vaso
  audio.js           sonidos sintetizados (maullido, vaso roto...)
  level-estudio.js   medidas y objetos del estudio
assets/estudio.glb   escaneo del estudio (KIRI Engine), alineado y a escala real
tools/
  alinear_escaneo.py nivela, alinea y escala un escaneo nuevo
  planta.html        renderiza la planta cenital de un escaneo para medir muebles
prototipos/          primeras pruebas visuales
```

## Agregar una habitación nueva

1. Graba un video lento de la habitación (4K si se puede, a tres alturas: pecho, cintura y ~30 cm del piso).
2. Sácale ~150 fotos nítidas y procésalas en KIRI Engine (Photo Scan, sin recorte automático del objeto). Exporta en GLB.
3. Alinea y escala el escaneo con la altura real de una mesa:
   `python tools/alinear_escaneo.py escaneo.glb assets/cocina.glb --altura-referencia 0.75`
4. Crea `src/level-cocina.js` con las superficies, objetos y misiones (usa `tools/planta.html` para medir).
