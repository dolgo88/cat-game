// Minimapa en estilo croquis: líneas de lápiz algo temblorosas sobre papel, generadas a partir del nivel.
const NS = 'http://www.w3.org/2000/svg';

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const j = (a) => (rnd() - 0.5) * a;

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.appendChild(e);
  return e;
}

// línea a mano alzada entre dos puntos (con leve curvatura y repaso)
function wobblyLine(p1, p2, jitter = 1.2) {
  const [x1, y1] = p1, [x2, y2] = p2;
  const mx = (x1 + x2) / 2 + j(jitter * 1.5), my = (y1 + y2) / 2 + j(jitter * 1.5);
  return `M${(x1 + j(jitter)).toFixed(1)},${(y1 + j(jitter)).toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${(x2 + j(jitter)).toFixed(1)},${(y2 + j(jitter)).toFixed(1)}`;
}
function wobblyPoly(pts, closed, jitter) {
  let d = '';
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) d += wobblyLine(pts[i], pts[(i + 1) % pts.length], jitter) + ' ';
  return d;
}
function wobblyCircle(cx, cy, r, jitter = 0.8) {
  let d = '';
  const steps = 14, a0 = rnd() * Math.PI * 2;
  for (let i = 0; i <= steps + 1; i++) {
    const a = a0 + (i / steps) * Math.PI * 2, rr = r + j(jitter);
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ',' + (cy + Math.sin(a) * rr).toFixed(1);
  }
  return d;
}

export function buildSketch(svg, level, W, H) {
  seed = 7;
  const c = level.croquis, pad = 10;
  const sx = (W - pad * 2) / (c.limites.x[1] - c.limites.x[0]);
  const sz = (H - pad * 2) / (c.limites.z[1] - c.limites.z[0]);
  const s = Math.min(sx, sz);
  const ox = (W - (c.limites.x[1] - c.limites.x[0]) * s) / 2, oz = (H - (c.limites.z[1] - c.limites.z[0]) * s) / 2;
  const P = (x, z) => [ox + (x - c.limites.x[0]) * s, oz + (z - c.limites.z[0]) * s];

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const defs = el('defs', {}, svg);
  const pat = el('pattern', { id: 'hatch', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(35)' }, defs);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 5, stroke: '#8c7b63', 'stroke-width': 0.7, opacity: 0.45 }, pat);
  const rg = el('radialGradient', { id: 'pulse' }, defs);
  el('stop', { offset: 0, 'stop-color': '#e0662f', 'stop-opacity': 0.55 }, rg);
  el('stop', { offset: 1, 'stop-color': '#e0662f', 'stop-opacity': 0 }, rg);

  const pencil = { fill: 'none', stroke: '#4a3f33', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const g = el('g', {}, svg);

  for (const o of c.objetos) {
    if (o.tipo === 'rect') {
      const pts = [P(o.x[0], o.z[0]), P(o.x[1], o.z[0]), P(o.x[1], o.z[1]), P(o.x[0], o.z[1])];
      if (o.estilo === 'alfombra') {
        const [a, b] = [pts[0], pts[2]];
        el('rect', { x: a[0], y: a[1], width: b[0] - a[0], height: b[1] - a[1], fill: 'url(#hatch)' }, g);
        el('path', { d: wobblyPoly(pts, true, 1), ...pencil, 'stroke-width': 0.8, 'stroke-dasharray': '3 3', opacity: 0.6 }, g);
        continue;
      }
      const w = o.estilo === 'detalle' ? 0.8 : 1.4;
      el('path', { d: wobblyPoly(pts, true, 1.1), ...pencil, 'stroke-width': w, fill: o.estilo === 'detalle' ? 'none' : 'rgba(120,100,70,.08)' }, g);
      if (o.aletas) for (let k = 1; k < 5; k++) { const z = o.z[0] + (o.z[1] - o.z[0]) * k / 5; el('path', { d: wobblyLine(P(o.x[0] + 0.03, z), P(o.x[1] - 0.03, z), 0.5), ...pencil, 'stroke-width': 0.7 }, g); }
      if (o.maceta) { const [cx, cy] = P((o.x[0] + o.x[1]) / 2 + 0.05, (o.z[0] + o.z[1]) / 2); el('path', { d: wobblyCircle(cx, cy, 6), ...pencil, 'stroke-width': 1 }, g); for (let k = 0; k < 5; k++) { const a = k * 1.25; el('path', { d: wobblyLine([cx, cy], [cx + Math.cos(a) * 11, cy + Math.sin(a) * 11], 0.6), ...pencil, 'stroke-width': 0.8 }, g); } }
    } else if (o.tipo === 'circulo') {
      const [cx, cy] = P(...o.c); el('path', { d: wobblyCircle(cx, cy, o.r * s), ...pencil, 'stroke-width': 1.2 }, g);
    } else if (o.tipo === 'blob') {
      const [cx, cy] = P(...o.c); el('path', { d: wobblyCircle(cx, cy, o.r * s, 3), ...pencil, 'stroke-width': 1, 'stroke-dasharray': '2 2' }, g);
    }
  }
  // paredes (trazo grueso, repasado dos veces)
  for (const w of c.paredes) {
    const pts = w.map(([x, z]) => P(x, z));
    el('path', { d: wobblyPoly(pts, false, 1.2), ...pencil, 'stroke-width': 2.6 }, g);
    el('path', { d: wobblyPoly(pts, false, 1.6), ...pencil, 'stroke-width': 1, opacity: 0.6 }, g);
  }
  // ventana: doble línea
  { const a = P(c.ventana.x, c.ventana.z[0]), b = P(c.ventana.x, c.ventana.z[1]);
    el('path', { d: wobblyLine([a[0] - 2, a[1]], [b[0] - 2, b[1]], 0.6) + wobblyLine([a[0] + 2, a[1]], [b[0] + 2, b[1]], 0.6), ...pencil, 'stroke-width': 1.1 }, g); }
  // puerta: hoja + arco de apertura
  { const [hx, hz] = P(c.puerta.x, c.puerta.z[1]), r = (c.puerta.z[1] - c.puerta.z[0]) * s;
    el('path', { d: wobblyLine([hx, hz], [hx - r * 0.95, hz + 1], 0.6), ...pencil, 'stroke-width': 1.6 }, g);
    el('path', { d: `M${hx - r},${hz} A${r},${r} 0 0 1 ${hx},${hz - r}`, ...pencil, 'stroke-width': 0.8, 'stroke-dasharray': '2 3' }, g); }

  // etiquetas a mano
  const lab = el('g', { 'font-family': 'Caveat, cursive', 'font-size': 13, 'font-weight': 700, fill: '#5a4b3a' }, svg);
  const label = (t, x, z, size) => { const [px, py] = P(x, z); const e = el('text', { x: px, y: py, transform: `rotate(${j(5).toFixed(1)} ${px} ${py})` }, lab); if (size) e.setAttribute('font-size', size); e.textContent = t; };
  for (const o of c.objetos) if (o.etiqueta) label(o.etiqueta, o.lx, o.lz);
  label('ventana', c.ventana.x + 0.06, 0.05, 11);
  label('puerta', c.puerta.x - 0.36, 0.42, 11);

  // capa dinámica: objetivo y gato
  const target = el('g', { visibility: 'hidden' }, svg);
  el('circle', { r: 12, fill: 'url(#pulse)' }, target);
  el('path', { d: wobblyCircle(0, 0, 5, 0.6), fill: 'none', stroke: '#d4532a', 'stroke-width': 1.8 }, target);
  el('path', { d: 'M-3,-3 L3,3 M3,-3 L-3,3', stroke: '#d4532a', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, target);
  const cat = el('g', {}, svg);
  el('path', { d: 'M0,-8 L6,6 L0,2.5 L-6,6 Z', fill: '#2f2a24', stroke: '#f6efe0', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }, cat);

  return {
    setCat(x, z, heading) { const [px, py] = P(x, z); cat.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${(-heading * 180 / Math.PI).toFixed(1)})`); },
    setTarget(p) { if (!p) { target.setAttribute('visibility', 'hidden'); return; } const [px, py] = P(p.x, p.z); target.setAttribute('visibility', 'visible'); target.setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)})`); },
  };
}
