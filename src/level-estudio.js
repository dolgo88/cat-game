// Datos del nivel "Estudio", medidos sobre el escaneo alineado.
// Coordenadas en metros: x crece hacia la puerta, z negativo = pared del escritorio, y = altura (piso = 0).

export const ESTUDIO = {
  id: 'estudio',
  nombre: 'Estudio',
  glb: 'assets/estudio.glb',

  spawn: { x: 1.32, z: 0.18, heading: Math.PI / 2 }, // junto a la puerta, mirando hacia la ventana

  // Superficies con nombre (para el texto de los saltos y el croquis)
  superficies: [
    { id: 'escritorio', texto: 'al escritorio', x: [-1.0, 0.2], z: [-0.95, -0.35] },
    { id: 'silla', texto: 'a la silla', x: [-0.62, -0.06], z: [-0.4, 0.05] },
    { id: 'radiador', texto: 'al radiador', x: [0.56, 0.8], z: [-1.0, -0.6] },
    { id: 'mueble-blanco', texto: 'al mueble blanco', x: [0.8, 1.26], z: [-1.0, -0.6] },
    { id: 'mueble-planta', texto: 'al mueble de la planta', x: [0.12, 0.64], z: [0.58, 0.98] },
    { id: 'arenero', texto: 'al arenero', x: [-1.82, -1.38], z: [-0.9, -0.46] },
    { id: 'mochila', texto: 'a la mochila', x: [0.86, 1.34], z: [-0.5, -0.06] },
  ],

  teclado: { x: [-0.63, -0.15], z: [-0.6, -0.4] },
  vaso: { x: 0.13, z: -0.41 },

  pescaditos: [
    { x: -0.42, z: -0.72, desde: 0.5 },  // debajo del escritorio
    { x: 0.95, z: -0.8, desde: 1.5 },    // arriba del mueble blanco (se llega por el radiador)
    { x: -0.76, z: 0.64, desde: 0.4 },   // junto a los cuencos de comida
  ],

  // Croquis: paredes y muebles dibujados a mano alzada
  croquis: {
    limites: { x: [-1.82, 1.82], z: [-0.98, 0.98] },
    paredes: [
      [[-1.8, -0.96], [1.8, -0.96], [1.8, -0.32]],
      [[1.8, 0.58], [1.8, 0.96], [-1.8, 0.96], [-1.8, 0.36]],
      [[-1.8, -0.36], [-1.8, -0.96]],
    ],
    ventana: { x: -1.8, z: [-0.36, 0.36] },
    puerta: { x: 1.8, z: [-0.32, 0.58] },
    objetos: [
      { tipo: 'rect', x: [-1.2, 0.8], z: [-0.9, 0.38], estilo: 'alfombra' },
      { tipo: 'rect', x: [-1.0, 0.2], z: [-0.95, -0.35], etiqueta: 'escritorio', lx: -0.95, lz: -0.6 },
      { tipo: 'rect', x: [-0.6, -0.18], z: [-0.56, -0.44], estilo: 'detalle' },
      { tipo: 'rect', x: [-0.6, -0.2], z: [-0.93, -0.82], estilo: 'detalle' },
      { tipo: 'circulo', c: [-0.33, -0.16], r: 0.24, etiqueta: 'silla', lx: -0.15, lz: 0.2 },
      { tipo: 'rect', x: [-1.8, -1.42], z: [-0.88, -0.5], etiqueta: 'arenero', lx: -1.76, lz: -0.36, redondo: true },
      { tipo: 'rect', x: [0.58, 0.8], z: [-0.98, -0.62], etiqueta: 'radiador', lx: 0.5, lz: -0.48, aletas: true },
      { tipo: 'rect', x: [0.8, 1.25], z: [-0.98, -0.62], etiqueta: 'mueble', lx: 0.88, lz: -0.7 },
      { tipo: 'blob', c: [1.1, -0.28], r: 0.18, etiqueta: 'mochila', lx: 0.9, lz: 0.02 },
      { tipo: 'rect', x: [0.15, 0.6], z: [0.62, 0.95], etiqueta: 'planta', lx: 0.2, lz: 0.56, maceta: true },
      { tipo: 'circulo', c: [-0.25, 0.8], r: 0.07, etiqueta: 'agua', lx: -0.16, lz: 0.6 },
      { tipo: 'circulo', c: [-0.88, 0.86], r: 0.06 },
      { tipo: 'circulo', c: [-0.68, 0.86], r: 0.06, etiqueta: 'comida', lx: -1.02, lz: 0.62 },
    ],
  },
};
