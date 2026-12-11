// Interfaz sobre el juego: misión, toasts, pescaditos, ruido, aviso contextual y botones.
const $ = (id) => document.getElementById(id);

export class Hud {
  constructor() {
    this.toasts = []; this.toastT = 0;
    this.prompt = $('prompt'); this.promptText = $('prompttext'); this.promptKey = $('promptkey');
    this.touch = document.body.classList.contains('touch');
  }

  mision(m, paso, s) {
    $('mkicker').textContent = m.kicker;
    $('mtitle').textContent = m.titulo;
    const ul = $('msteps'); ul.innerHTML = '';
    m.pasos.forEach((p, i) => {
      const li = document.createElement('li');
      li.className = i < paso ? 'done' : i === paso ? 'active' : '';
      const extra = p.progreso && s ? ` <span class="prog">${p.progreso(s)}</span>` : '';
      li.innerHTML = `<span class="box">${i < paso ? '<svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 6.5l2.6 2.6L10 3.5" fill="none" stroke="#173d22" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</span><span>${p.texto}${extra}</span>`;
      ul.appendChild(li);
    });
  }

  toast(html, secs = 2.6) { this.toasts.push({ html, secs }); }

  pescaditos(n, total) { $('fishn').textContent = n; $('fisht').textContent = `/ ${total}`; }

  ruido(v) {
    const bar = $('noisebar'); bar.style.width = Math.round(v) + '%';
    bar.style.background = v > 75 ? 'linear-gradient(90deg,#ffb45c,#ff6b5c)' : v > 45 ? 'linear-gradient(90deg,#c9e27a,#ffc861)' : 'linear-gradient(90deg,#7fd893,#c9e27a)';
    $('noiselabel').textContent = v > 75 ? '¡Te va a oír!' : v > 45 ? 'Humano sospecha' : 'Humano en reunión';
    $('noiselabel').style.color = v > 75 ? '#ff9b8a' : v > 45 ? '#ffd27a' : '#9fe3b0';
  }

  // aviso contextual: texto + posición en pantalla (o null para ocultar)
  aviso(texto, key, screen) {
    if (!texto) { this.prompt.classList.remove('show'); $('btnjump').classList.remove('hot'); $('btnact').classList.remove('hot'); return; }
    this.promptText.textContent = texto;
    this.promptKey.textContent = this.touch ? (key === 'jump' ? 'Saltar' : 'Acción') : (key === 'jump' ? 'Espacio' : 'E');
    this.prompt.classList.add('show');
    if (screen) {
      // siempre dentro de la pantalla, aunque el destino quede fuera de cuadro
      const w = this.prompt.offsetWidth || 220;
      const x = Math.min(Math.max(screen.x, 16), innerWidth - w - 40);
      const y = Math.min(Math.max(screen.y, 110), innerHeight - 140);
      this.prompt.style.left = x + 'px'; this.prompt.style.top = y + 'px';
    }
    $('btnjump').classList.toggle('hot', key === 'jump');
    $('btnact').classList.toggle('hot', key === 'action');
  }

  update(dt) {
    const el = $('toast');
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) el.classList.remove('show'); return; }
    if (this.toasts.length && !el.classList.contains('show')) {
      const t = this.toasts.shift();
      el.innerHTML = t.html; el.classList.add('show'); this.toastT = t.secs;
    }
  }
}
