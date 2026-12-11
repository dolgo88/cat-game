// Entrada unificada: teclado + ratón en escritorio, joystick y botones táctiles en el celular.
export class Input {
  constructor(root) {
    this.move = { x: 0, y: 0 };
    this.run = false;
    this.look = { x: 0, y: 0 };
    this.pressed = new Set();   // acciones de un solo toque: 'jump', 'action', 'meow'
    this.keys = new Set();
    this.touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.lastLookTime = -10;
    this.anyInput = false;
    this._joy = { id: null, cx: 0, cy: 0, x: 0, y: 0 };
    this._drag = { id: null, x: 0, y: 0 };
    this._bindKeyboard();
    this._bindPointer(root);
    if (this.touch) document.body.classList.add('touch');
  }

  _bindKeyboard() {
    const map = { Space: 'jump', KeyE: 'action', KeyQ: 'meow', Enter: 'action' };
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code); this.anyInput = true;
      if (map[e.code]) { this.pressed.add(map[e.code]); e.preventDefault(); }
      if (e.code.startsWith('Arrow')) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  _bindPointer(root) {
    const joy = document.getElementById('joy');
    const knob = document.getElementById('joyknob');
    root.addEventListener('pointerdown', (e) => {
      this.anyInput = true;
      if (e.target.closest('.btn')) return;
      if (this.touch && e.clientX < innerWidth * 0.45 && this._joy.id === null) {
        this._joy = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x: 0, y: 0 };
        joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.classList.add('on');
      } else if (this._drag.id === null) {
        this._drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
      root.setPointerCapture?.(e.pointerId);
    });
    root.addEventListener('pointermove', (e) => {
      if (e.pointerId === this._joy.id) {
        const R = 56; let dx = e.clientX - this._joy.cx, dy = e.clientY - this._joy.cy;
        const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; }
        this._joy.x = dx / R; this._joy.y = -dy / R;
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
      } else if (e.pointerId === this._drag.id) {
        this.look.x += e.clientX - this._drag.x; this.look.y += e.clientY - this._drag.y;
        this._drag.x = e.clientX; this._drag.y = e.clientY;
        this.lastLookTime = performance.now() / 1000;
      }
    });
    const end = (e) => {
      if (e.pointerId === this._joy.id) { this._joy = { id: null, x: 0, y: 0 }; knob.style.transform = ''; joy.classList.remove('on'); }
      if (e.pointerId === this._drag.id) this._drag.id = null;
    };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    for (const b of document.querySelectorAll('.btn[data-act]')) {
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.anyInput = true; this.pressed.add(b.dataset.act); b.classList.add('down'); });
      b.addEventListener('pointerup', () => b.classList.remove('down'));
      b.addEventListener('pointerleave', () => b.classList.remove('down'));
    }
  }

  // se llama una vez por cuadro
  poll() {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const kl = Math.hypot(x, y); if (kl > 1) { x /= kl; y /= kl; }
    if (this._joy.id !== null) { x = this._joy.x; y = this._joy.y; }
    this.move.x = x; this.move.y = y;
    const mag = Math.hypot(x, y);
    this.run = k.has('ShiftLeft') || k.has('ShiftRight') || (this._joy.id !== null && mag > 0.92);
  }

  take(name) { const had = this.pressed.has(name); this.pressed.delete(name); return had; }
  consumeLook() { const l = { ...this.look }; this.look.x = 0; this.look.y = 0; return l; }
}
