/* =====================================================================
   INSIGNIAS · medallas de archivo (SVG propio, sin imágenes externas) y
   festejo con fuegos artificiales cuando se gana una.
   Con «movimiento reducido» en el sistema, no hay animación.
   ===================================================================== */
(function (G) {
'use strict';
const { h, btn } = UI;
/* Medallas de archivo: tres formas (disco, sello de lacre, escudo), cinco tintas
   y un motivo propio para cada logro. [forma, tinta, motivo, leyenda] */
const TINTA = { rojo: ['#9C2F24', '#C4503F', '#F8E9E3'], azul: ['#1F4E6B', '#3C7599', '#E6EFF4'], ocre: ['#8A5A0B', '#BD8420', '#FAF0DA'], verde: ['#2F5D45', '#4E8566', '#E7F1EA'], negro: ['#2A2F3A', '#535B6B', '#ECEEF2'] };
const D = {
  inicio: ['disco', 'rojo', 'compass', 'INICIO'],
  m1: ['sello', 'rojo', 'search', 'OFICIO'],
  m2: ['disco', 'ocre', 'newspaper', '1900'],
  m3: ['escudo', 'azul', 'scroll-text', 'LEYES'],
  m4: ['sello', 'verde', 'megaphone', 'VOCES'],
  m5: ['disco', 'rojo', 'drama', '1930'],
  m6: ['escudo', 'negro', 'shield', '1933'],
  m7: ['sello', 'azul', 'handshake', '1948'],
  m8: ['disco', 'verde', 'factory', 'OBRA'],
  m9: ['sello', 'ocre', 'newspaper', 'CRISIS'],
  m10: ['escudo', 'rojo', 'globe', '1968'],
  m11: ['disco', 'negro', 'flame', 'MEMORIA'],
  m12: ['sello', 'verde', 'vote', '1980'],
  m13: ['escudo', 'azul', 'globe', 'FRONTERA'],
  fuentes: ['sello', 'negro', 'file-search', 'FUENTES'],
  mapas: ['disco', 'azul', 'map', 'MAPAS'],
  crono: ['sello', 'ocre', 'hourglass', 'TIEMPO'],
  investigador: ['escudo', 'verde', 'library', 'ARCHIVO'],
  critico: ['escudo', 'ocre', 'scale', 'CRÍTICA'],
  voz: ['disco', 'verde', 'feather', 'VOZ'],
  perfecto: ['sello', 'rojo', 'target', '100 %'],
  persistente: ['disco', 'negro', 'footprints', 'HUELLA'],
  constancia: ['disco', 'rojo', 'calendar', 'CLASES'],
  racha: ['sello', 'azul', 'star', 'RACHA'],
  enfoque: ['escudo', 'negro', 'eye', 'ATENCIÓN'],
  mitad: ['disco', 'ocre', 'signpost', 'MITAD'],
  final: ['sello', 'rojo', 'landmark', '2027'] };
const otra = ['sello', 'ocre', 'award', 'LOGRO'], pt = (n, f) => Array.from({ length: n }, (_, i) => f(i, Math.PI * 2 * i / n));
const lacre = 'M' + pt(48, (i, a) => { const r = 46 + (i % 2 ? 2.2 : -1.2) + Math.sin(a * 3 + 1) * 1.1; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; }).join('L') + 'Z';
const FORMA = { disco: c => `<g class="aro"><circle cx="50" cy="50" r="47" fill="${c[0]}"/><circle cx="50" cy="50" r="44" fill="none" stroke="${c[2]}" stroke-width="1.6" stroke-dasharray=".1 4.5" stroke-linecap="round"/></g><circle cx="50" cy="50" r="39.5" fill="${c[2]}"/><circle cx="50" cy="50" r="36.5" fill="none" stroke="${c[0]}" stroke-width="1"/>`,
  sello: c => `<path class="aro" d="${lacre}" fill="${c[0]}"/><circle cx="50" cy="50" r="38.5" fill="${c[1]}"/><circle cx="50" cy="50" r="38.5" fill="none" stroke="${c[2]}" stroke-width="1.2"/><circle cx="50" cy="50" r="35" fill="${c[2]}"/>`,
  escudo: c => `<path d="M50 2c14 7 28 9 43 9v34c0 26-19 43-43 53C26 88 7 71 7 45V11c15 0 29-2 43-9z" fill="${c[0]}"/><path d="M50 9c12 5 24 7 36 8v28c0 22-16 36-36 45-20-9-36-23-36-45V17c12-1 24-3 36-8z" fill="${c[2]}"/><path d="M50 13c11 4 21 6 32 7v25c0 19-14 32-32 40-18-8-32-21-32-40V20c11-1 21-3 32-7z" fill="none" stroke="${c[1]}" stroke-width="1"/>` };
const svg = id => { const [f, t, m, l] = D[id] || otra, c = TINTA[t]; return `<svg class="medalla m-${f}" viewBox="-2 -2 104 104" aria-hidden="true">${FORMA[f](c)}<g class="motivo" transform="translate(30.8 ${f === 'escudo' ? 22 : 24}) scale(1.6)" fill="none" stroke="${c[0]}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONOS[m] || ICONOS.award}</g><text x="50" y="${f === 'escudo' ? 70 : 75}" text-anchor="middle" font-family="Newsreader,Georgia,serif" font-weight="700" font-size="${l.length > 7 ? 7.6 : 9}" letter-spacing=".9" fill="${c[0]}">${l}</text></svg>`; };

/* ---------- Fuegos artificiales ---------- */
const COL = ['#9C2F24', '#BD8420', '#3C7599', '#4E8566', '#C4503F', '#E3B75B', '#F8E9E3'];
const fuegos = (cv, seg = 5) => { if (UI.calmo()) return () => {}; const x = cv.getContext('2d'); let vivo = true, W, H, ps = [], co = []; const medir = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }; medir(); addEventListener('resize', medir);
  const az = (a, b) => a + Math.random() * (b - a), lanzar = () => co.push({ x: az(W * .1, W * .9), y: H + 10, vy: -az(H * .011, H * .0165), c: COL[Math.floor(az(0, COL.length))], hasta: az(H * .12, H * .42) });
  const estallar = c => { const n = Math.min(70, Math.round(W / 14) + 26), es = Math.random() < .45; for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, v = es ? (i % 2 ? 2.4 : 5.2) : az(1.2, 5.6); ps.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v: 1, k: az(.011, .02), c: Math.random() < .75 ? c.c : '#E3B75B', r: az(1.6, 3.6), f: Math.random() < .3 }); } };
  const t0 = performance.now(); let prox = 0; const paso = t => { if (!vivo) return; const s = (t - t0) / 1000; if (s < seg && t > prox) { lanzar(); if (Math.random() < .4) lanzar(); prox = t + az(260, 520); } x.clearRect(0, 0, W, H);
    co = co.filter(c => { c.y += c.vy; c.vy += .06; x.fillStyle = c.c; x.beginPath(); x.arc(c.x, c.y, 2.6, 0, 7); x.fill(); if (c.y <= c.hasta || c.vy > -1) { estallar(c); return false; } return true; });
    ps = ps.filter(p => { p.x += p.vx; p.y += p.vy; p.vx *= .982; p.vy = p.vy * .982 + .045; p.v -= p.k; if (p.v <= 0) return false; x.globalAlpha = p.v; x.fillStyle = p.c; if (p.f) { x.save(); x.translate(p.x, p.y); x.rotate(p.v * 9); x.fillRect(-p.r, -p.r / 2, p.r * 2.4, p.r); x.restore(); } else { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); } return true; }); x.globalAlpha = 1;
    if (s < seg || co.length || ps.length) requestAnimationFrame(paso); }; requestAnimationFrame(paso); return () => { vivo = false; removeEventListener('resize', medir); }; };

/* ---------- Festejo: una insignia por vez ---------- */
const cola = []; let abierto = false;
const mostrar = () => { if (abierto || !cola.length) return; abierto = true; const total = cola.length; let n = 0; const cv = h('canvas.fuegos', { 'aria-hidden': 'true' }), c = h('div.festin-c'), d = h('dialog.festin', { 'aria-label': 'Nueva insignia' }, cv, c); let parar = () => {};
  const fin = () => { parar(); if (d.open) d.close(); d.remove(); abierto = false; if (cola.length) setTimeout(mostrar, 200); };
  const pinta = () => { const b = cola.shift(); n++; const s = h('button.btn.pri', { type: 'button', onclick: () => cola.length && n < total ? pinta() : fin() }, h('span', n < total ? 'Ver la siguiente' : 'Seguir')); parar(); parar = fuegos(cv); c.replaceChildren(h('p.ceja', total > 1 ? `Nueva insignia · ${n} de ${total}` : '¡Nueva insignia!'), h('div.festin-b', { html: svg(b.id) }), h('h2', b.t), h('p', b.d), s); s.focus({ preventScroll: true }); };
  d.addEventListener('cancel', e => { e.preventDefault(); cola.length = 0; fin(); }); document.body.append(d); d.showModal(); pinta(); };
G.INSIGNIA = { svg, tiene: id => !!D[id], festejar: l => { cola.push(...l); if (l.length) setTimeout(mostrar, 350); } };
})(globalThis);
