/* =====================================================================
   CERTIFICADO · arma un PDF de verdad (texto seleccionable, A4 apaisado)
   sin bibliotecas ni Internet. Página 1: certificado. Página 2 en
   adelante: contenidos trabajados y carga horaria.
   ===================================================================== */
(function (G) {
'use strict';
const W = 842, H = 595, F = () => G.FUENTES_PDF, TIN = [.09, .094, .106], GRI = [.38, .36, .33], NAR = [.61, .184, .141], LIN = [.87, .84, .8];
/* ---------- Texto: WinAnsi (cubre español y portugués) ---------- */
const ESP = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
const cod = c => { const u = c.codePointAt(0), n = ESP[c] || (u >= 32 && u < 127 || u >= 160 && u < 256 ? u : 0); return n && F().R.a[n - 32] ? n : 0; };
const bytes = t => Array.from(String(t).normalize('NFC')).flatMap(c => { const n = cod(c); if (n) return [n]; const s = Array.from(c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).map(cod).filter(Boolean); return s.length ? s : [63]; });
const lit = t => '(' + bytes(t).map(n => n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : String.fromCharCode(n)).join('') + ')';
const ancho = (t, f, s, e = 0) => bytes(t).reduce((a, n) => a + F()[f].a[n - 32] * s / 1000 + e, 0);
const cortar = (t, f, s, max) => { const L = []; let l = ''; for (let p of String(t).split(/\s+/)) { while (ancho(p, f, s) > max) { let i = p.length; while (i > 1 && ancho(p.slice(0, i), f, s) > max) i--; if (l) { L.push(l); l = ''; } L.push(p.slice(0, i)); p = p.slice(i); } const q = l ? l + ' ' + p : p; if (ancho(q, f, s) > max && l) { L.push(l); l = p; } else l = q; } if (l) L.push(l); return L; };
const n2 = x => String(Math.round(x * 100) / 100);
/* ---------- Dibujo: y se mide desde arriba ---------- */
const hoja = () => { const o = []; const p = {
  o, caja: (x, y, w, h, c) => o.push(`${c.join(' ')} rg ${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re f`),
  linea: (x, y, x2, c = LIN, g = .8) => o.push(`${c.join(' ')} RG ${g} w ${n2(x)} ${n2(H - y)} m ${n2(x2)} ${n2(H - y)} l S`),
  marco: (x, y, w, h, r, c, g = 1, fondo) => { const b = H - y - h, k = r * .4477, X = x + w, Y = b + h; o.push(`${fondo ? fondo.join(' ') + ' rg ' : ''}${c.join(' ')} RG ${g} w ${[x + r, b].map(n2).join(' ')} m ${[X - r, b].map(n2).join(' ')} l ${[X - k, b, X, b + k, X, b + r].map(n2).join(' ')} c ${[X, Y - r].map(n2).join(' ')} l ${[X, Y - k, X - k, Y, X - r, Y].map(n2).join(' ')} c ${[x + r, Y].map(n2).join(' ')} l ${[x + k, Y, x, Y - k, x, Y - r].map(n2).join(' ')} c ${[x, b + r].map(n2).join(' ')} l ${[x, b + k, x + k, b, x + r, b].map(n2).join(' ')} c h ${fondo ? 'B' : 'S'}`); },
  degrade: (x, y, w, h) => o.push(`q ${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re W n ${n2(w)} 0 0 1 ${n2(x)} 0 cm /G sh Q`),
  texto: (t, x, y, f, s, c = TIN, al = 'i', e = 0) => { const a = al === 'i' ? 0 : ancho(t, f, s, e) - e; o.push(`BT ${c.join(' ')} rg /${f} ${n2(s)} Tf ${e} Tc ${n2(x - (al === 'c' ? a / 2 : a))} ${n2(H - y)} Td ${lit(t)} Tj ET`); },
  parrafo: (t, x, y, f, s, c, max, alto, al) => { const L = cortar(t, f, s, max); L.forEach((l, i) => p.texto(l, x, y + i * alto, f, s, c, al)); return y + L.length * alto; }
}; return p; };
/* ---------- Archivo PDF ---------- */
const utf16 = t => '<FEFF' + Array.from({ length: t.length }, (_, i) => t.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase() + '>';
const armar = (hojas, meta) => { const ob = [null], add = s => ob.push(s) - 1, cont = (d, s) => `<<${d}/Length ${s.length}>>\nstream\n${s}\nendstream`; const cat = add(''), pags = add(''), fs = {};
  for (const [k, f] of Object.entries(F())) { const z = atob(f.z), ff = add(cont(`/Filter/FlateDecode/Length1 ${f.l}`, z)), de = add(`<</Type/FontDescriptor/FontName/${f.n}/Flags 32/FontBBox[${f.bb.join(' ')}]/ItalicAngle 0/Ascent ${f.as}/Descent ${f.de}/CapHeight ${f.ca}/StemV 90/FontFile2 ${ff} 0 R>>`); fs[k] = add(`<</Type/Font/Subtype/TrueType/BaseFont/${f.n}/FirstChar 32/LastChar 255/Widths[${f.a.join(' ')}]/Encoding/WinAnsiEncoding/FontDescriptor ${de} 0 R>>`); }
  const gr = add('<</ShadingType 2/ColorSpace/DeviceRGB/Coords[0 0 1 0]/Extend[true true]/Function<</FunctionType 3/Domain[0 1]/Bounds[.45]/Encode[0 1 0 1]/Functions[<</FunctionType 2/Domain[0 1]/N 1/C0[.61 .184 .141]/C1[.706 .286 .227]>><</FunctionType 2/Domain[0 1]/N 1/C0[.706 .286 .227]/C1[.741 .518 .125]>>]>>>>'), rec = `<</Font<<${Object.entries(fs).map(([k, n]) => `/${k} ${n} 0 R`).join('')}>>/Shading<</G ${gr} 0 R>>>>`;
  const ids = hojas.map(p => { const c = add(cont('', p.o.join('\n'))); return add(`<</Type/Page/Parent ${pags} 0 R/MediaBox[0 0 ${W} ${H}]/Resources ${rec}/Contents ${c} 0 R>>`); });
  ob[cat] = `<</Type/Catalog/Pages ${pags} 0 R/Lang(es-UY)/ViewerPreferences<</DisplayDocTitle true>>>>`; ob[pags] = `<</Type/Pages/Count ${ids.length}/Kids[${ids.map(i => i + ' 0 R').join(' ')}]>>`;
  const inf = add(`<</Title${utf16(meta.titulo)}/Author${utf16(meta.autor)}/Subject${utf16(meta.asunto)}>>`);
  let s = '%PDF-1.5\n%\u00e2\u00e3\u00cf\u00d3\n'; const pos = []; ob.forEach((x, i) => { if (!i) return; pos[i] = s.length; s += `${i} 0 obj\n${x}\nendobj\n`; }); const xr = s.length;
  s += `xref\n0 ${ob.length}\n0000000000 65535 f \n${pos.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${ob.length}/Root ${cat} 0 R/Info ${inf} 0 R>>\nstartxref\n${xr}\n%%EOF\n`;
  const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: 'application/pdf' }); };

const cabeza = (p, cfg, curso) => { p.degrade(0, 0, W, 9); p.marco(48, 36, 46, 34, 4, NAR, 1.4, NAR); p.texto('H27', 71, 58.5, 'T', 16, [1, 1, 1], 'c'); p.texto(curso, 106, 51, 'T', 13.5); p.texto([cfg.profesor, cfg.nivel].filter(Boolean).join(' · '), 106, 65.5, 'R', 9.5, GRI); };
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

G.CERTIFICADO = {
  ancho, bytes,
  crear: (e, curso, cfg) => { const nomC = `${cfg.asignatura} ${cfg.anio}`, C = N.cargaHoraria(curso, cfg), fin = N.fechaCompleto(e, curso), lecs = curso.modulos.flatMap(m => m.lecciones), nl = lecs.filter(l => !l.ex).length, ne = lecs.length - nl, hojas = [], p = hoja(), M = W / 2; hojas.push(p);
    /* Página 1 */
    cabeza(p, cfg, nomC); p.texto('CERTIFICADO DE FINALIZACIÓN', M, 138, 'B', 13, NAR, 'c', 2.6); p.texto(`El curso ${nomC} certifica que`, M, 171, 'R', 13, GRI, 'c');
    let s = 46; while (ancho(e.nombre, 'T', s) > 700 && s > 20) s--; p.texto(e.nombre, M, 226, 'T', s, TIN, 'c'); p.degrade(M - 60, 244, 120, 3); let y = 276; if (e.grupo) { p.texto('Grupo ' + e.grupo, M, 270, 'R', 11.5, GRI, 'c'); y = 303; }
    p.parrafo(`completó y aprobó el curso virtual de Historia para 9.º año EBI – UTU, con todos sus módulos y evaluaciones.`, M, y, 'R', 14, TIN, 590, 21, 'c');
    [[plural(C.horas, 'hora', 'horas'), 'Carga horaria estimada'], [plural(curso.modulos.length, 'módulo', 'módulos'), `${plural(nl, 'lección', 'lecciones')} y ${plural(ne + 1, 'evaluación', 'evaluaciones')}`], [fin.toLocaleDateString('es-UY', { day: 'numeric', month: 'long', year: 'numeric' }), 'Fecha de finalización']].forEach(([a, b], i) => { const x = 121 + i * 205; p.marco(x, 356, 190, 62, 12, LIN, 1, [.992, .984, .973]); let z = 17; while (ancho(a, 'T', z) > 172) z -= .5; p.texto(a, x + 95, 383, 'T', z, TIN, 'c'); p.texto(b, x + 95, 402, 'R', 9.5, GRI, 'c'); });
    p.linea(M - 115, 496, M + 115, [.45, .43, .4], .9); p.texto(cfg.profesor, M, 513, 'B', 12, TIN, 'c'); p.texto(`Docente a cargo · ${nomC}`, M, 528, 'R', 9.5, GRI, 'c');
    p.texto('Certificado interno del curso. No es un título ni una certificación oficial de ANEP ni de UTU. Los contenidos y la carga horaria se detallan a continuación.', M, 566, 'R', 8.5, GRI, 'c');
    /* Contenidos */
    const col = curso.modulos.length > 12 ? 5 : 4, sep = 14, aw = (W - 96 - sep * (col - 1)) / col, tarj = curso.modulos.map((m, i) => ({ n: i + 1, t: cortar(m.t, 'T', 11, aw - 24), min: N.minutos(m), l: m.lecciones.filter(l => !l.ex).map(l => cortar(l.t, 'R', 8.6, aw - 34)) }));
    let q, yy; const nueva = () => { q = hoja(); hojas.push(q); cabeza(q, cfg, nomC); q.texto(e.nombre, W - 48, 57, 'B', 10.5, TIN, 'd'); q.texto('Contenidos trabajados', 48, 103, 'T', 20); yy = 115; }; nueva();
    for (let i = 0; i < tarj.length; i += col) { const f = tarj.slice(i, i + col), alt = Math.max(...f.map(c => 43 + c.t.length * 13 + c.l.reduce((a, l) => a + l.length * 10.4 + 3, 0))); if (yy + alt > 524) nueva();
      f.forEach((c, j) => { const x = 48 + j * (aw + sep); q.marco(x, yy, aw, alt, 11, LIN, .9, [.996, .992, .986]); q.texto(`MÓDULO ${c.n}`, x + 12, yy + 17, 'B', 7.8, NAR, 'i', .7); q.texto(N.duracion(c.min * 60), x + aw - 12, yy + 17, 'R', 8.2, GRI, 'd'); let z = yy + 32; c.t.forEach(l => { q.texto(l, x + 12, z, 'T', 11); z += 13; }); z += 3; c.l.forEach(L => { q.texto('•', x + 12, z, 'B', 8.6, NAR); L.forEach(l => { q.texto(l, x + 21, z, 'R', 8.6); z += 10.4; }); z += 3; }); }); yy += alt + 10; }
    if (yy > 536) nueva(); q.parrafo(`Carga horaria: ${plural(C.horas, 'hora', 'horas')}. ${C.fija ? 'La fijó el docente a cargo.' : `Surge de sumar el tiempo previsto para las lecciones, las evaluaciones de cada módulo, el diagnóstico y la evaluación final (${N.duracion(C.min * 60)}), redondeado a horas.`} Es una estimación del trabajo que requiere el curso, no el tiempo medido de cada estudiante.`, 48, yy + 9, 'R', 8.8, GRI, W - 96, 12);
    hojas.forEach((x, i) => x.texto(`Página ${i + 1} de ${hojas.length}`, W - 48, i ? 575 : 48, 'R', 8.5, GRI, 'd')); return armar(hojas, { titulo: `Certificado de ${e.nombre} · ${nomC}`, autor: cfg.profesor, asunto: `Certificado de finalización del curso ${nomC}` }); },
  descargar: (e, curso, cfg) => UI.descargar(`certificado-${N.normalizar(e.nombre).replace(/ /g, '-') || 'curso'}.pdf`, G.CERTIFICADO.crear(e, curso, cfg))
};
})(globalThis);
