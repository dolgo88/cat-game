// Sonidos sintetizados con Web Audio (sin archivos): maullido, pescadito, vaso roto, aterrizaje.
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; }

  unlock() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  _ok() { return this.ctx && !this.muted && this.ctx.state === 'running'; }

  meow() {
    if (!this._ok()) return;
    const c = this.ctx, t = c.currentTime, p = 0.9 + Math.random() * 0.25;
    const o = c.createOscillator(), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(480 * p, t);
    o.frequency.linearRampToValueAtTime(760 * p, t + 0.16);
    o.frequency.linearRampToValueAtTime(820 * p, t + 0.3);
    o.frequency.linearRampToValueAtTime(520 * p, t + 0.62);
    f.type = 'bandpass'; f.Q.value = 5;
    f.frequency.setValueAtTime(800, t); f.frequency.linearRampToValueAtTime(1900, t + 0.22); f.frequency.linearRampToValueAtTime(1100, t + 0.62);
    f2.type = 'lowpass'; f2.frequency.value = 3500;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.06);
    g.gain.linearRampToValueAtTime(0.35, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
    o.connect(f).connect(f2).connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.7);
  }

  chime() {
    if (!this._ok()) return;
    const c = this.ctx, t = c.currentTime;
    [880, 1320].forEach((fr, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.35);
      o.connect(g).connect(c.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.4);
    });
  }

  crash() {
    if (!this._ok()) return;
    const c = this.ctx, t = c.currentTime;
    const len = c.sampleRate * 0.5, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 2500; g.gain.value = 0.6;
    src.connect(hp).connect(g).connect(c.destination); src.start(t);
    [2600, 3400, 4100].forEach((fr, i) => {
      const o = c.createOscillator(), og = c.createGain();
      o.frequency.value = fr; og.gain.setValueAtTime(0.08, t + i * 0.03); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3 + i * 0.05);
      o.connect(og).connect(c.destination); o.start(t + i * 0.03); o.stop(t + 0.45);
    });
  }

  thump() {
    if (!this._ok()) return;
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.08);
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.14);
  }
}
