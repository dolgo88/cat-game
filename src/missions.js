// Misiones del estudio. Cada paso se cumple cuando su condición es verdadera (se evalúa cada cuadro)
// Son condiciones de estado: si ya hiciste algo antes de tiempo, el paso se cumple al llegar a él.
export const MISIONES = [
  {
    kicker: 'Misión 1 · Hora de trabajar',
    titulo: 'Teclado calentito',
    pasos: [
      { texto: 'Sube al escritorio', cumple: (s) => s.superficie === 'escritorio' },
      { texto: 'Acuéstate sobre el teclado', cumple: (s) => s.teclado },
    ],
    fin: 'Humano: «¡Que estoy en una reunión!»',
  },
  {
    kicker: 'Misión 2 · Física felina',
    titulo: 'El vaso rebelde',
    pasos: [
      { texto: 'Encuentra el vaso de agua', cumple: (s) => s.distVaso < 0.35 || s.vasoRoto },
      { texto: 'Empújalo hasta que caiga', cumple: (s) => s.vasoRoto },
    ],
    fin: 'Gravedad: confirmada.',
  },
  {
    kicker: 'Misión 3 · Explorador',
    titulo: 'Botín escondido',
    pasos: [
      { texto: 'Encuentra los 3 pescaditos', cumple: (s) => s.pescaditos >= s.pescaditosTotal, progreso: (s) => `${s.pescaditos}/${s.pescaditosTotal}` },
    ],
    fin: 'Estudio conquistado.',
  },
];

export class Misiones {
  constructor(hud, onDone) {
    this.hud = hud; this.onDone = onDone;
    this.i = 0; this.paso = 0; this.espera = 0; this.terminado = false;
    this.render();
  }
  get actual() { return MISIONES[this.i]; }
  render(s) { if (this.actual) this.hud.mision(this.actual, this.paso, s); }

  update(dt, s) {
    if (this.terminado) return;
    if (this.espera > 0) {
      this.espera -= dt;
      if (this.espera <= 0) {
        this.i++; this.paso = 0;
        if (!this.actual) { this.terminado = true; this.onDone(); return; }
        this.hud.toast(`Nueva misión: <b>${this.actual.titulo}</b>`);
        this.render(s);
      }
      return;
    }
    const p = this.actual.pasos[this.paso];
    const ok = p.cumple(s);
    if (p.progreso) this.render(s);
    if (ok) {
      this.paso++;
      if (this.paso >= this.actual.pasos.length) {
        this.hud.mision(this.actual, this.paso, s);
        this.hud.toast(`<b>¡Misión completada!</b> ${this.actual.fin}`, 3.2);
        this.espera = 3.4;
      } else this.render(s);
    }
  }
}
