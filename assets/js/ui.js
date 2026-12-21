/* =====================================================================
   UI · piezas comunes: creación de elementos, iconos, texto con formato,
   avisos, diálogos y arrastre.
   ===================================================================== */
(function (G) {
'use strict';
const UI = {}, esc = N.esc;
/* append y replaceChildren nativos escriben «[object …]» o «null» si reciben listas o vacíos:
   en los elementos del curso aceptan listas anidadas e ignoran null y false. */
const limpios = x => x.flat(9).filter(c => c != null && c !== false).map(c => c instanceof Node ? c : String(c));
const tolerante = (el, hijos) => { if (!el.__t) { el.__t = 1; el.append = (...x) => Element.prototype.append.apply(el, limpios(x)); el.replaceChildren = (...x) => Element.prototype.replaceChildren.apply(el, limpios(x)); } if (hijos) el.append(hijos); return el; };
/* h('div.clase#id', {atributos}, hijos…) — los textos SIEMPRE se insertan como texto, nunca como HTML. */
const h = UI.h = (sel, at, ...hijos) => {
  if (at == null || at instanceof Node || Array.isArray(at) || typeof at !== 'object') { hijos.unshift(at); at = {}; }
  const [, tag = 'div', resto = ''] = sel.match(/^([a-z0-9]*)(.*)$/i), el = document.createElement(tag || 'div');
  for (const x of resto.match(/[.#][\w-]+/g) || []) x[0] === '.' ? el.classList.add(x.slice(1)) : el.id = x.slice(1);
  for (const [k, v] of Object.entries(at)) { if (v == null) continue; if (k.startsWith('aria-')) { el.setAttribute(k, String(v)); continue; } if (v === false) continue; /* en ARIA, "false" también es un valor */
    if (k === 'html') el.innerHTML = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += ' ' + v; else if (k === 'value') el.value = v; else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v); }
  return tolerante(el, hijos);
};
UI.ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n] || ICONOS['circle-help']}</svg>`;
UI.i = (n, c) => { const s = document.createElement('span'); s.className = 'ico ' + (c || ''); s.innerHTML = UI.ic(n); return s; };
UI.btn = (txt, icono, on, cls = '', at = {}) => h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button', onclick: on, ...at }, icono && UI.i(icono), h('span', txt));
UI.vaciar = el => { while (el.firstChild) el.firstChild.remove(); return tolerante(el); };
UI.mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
UI.calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Texto con formato (Markdown reducido y seguro) ---------- */
const linea = UI.linea = t => { const cod = []; t = String(t).replace(/`([^`]+)`/g, (_, c) => { cod.push(`<code>${esc(c)}</code>`); return '\u0001' + (cod.length - 1) + '\u0001'; });
  t = esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/!\[([^\]]*)\]\(((?:https:\/\/|recursos\/)[^\s)]+)\)/g, '<img class="rec" loading="lazy" src="$2" alt="$1">')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|#|mailto:)[^\s)]+)\)/g, (_, a, b) => `<a href="${b}"${b[0] === '#' ? '' : ' target="_blank" rel="noopener noreferrer"'}>${a}</a>`);
  return t.replace(/\u0001(\d+)\u0001/g, (_, n) => cod[n]); };
const fila = l => l.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(x => linea(x.trim().replace(/\\\|/g, '|')));
UI.md = txt => { const L = String(txt || '').split('\n'), o = []; let i = 0;
  while (i < L.length) { const l = L[i]; let m;
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^@img ([\w-]+)/))) { o.push(G.IMAGEN ? IMAGEN.html(m[1]) : ''); i++; continue; }
    if ((m = l.match(/^@cita (.+)$/))) { const [t, a, f] = m[1].split(' | '); o.push(`<figure class="cita"><blockquote><p>${linea(t)}</p></blockquote><figcaption>${a ? `<strong>${linea(a)}</strong>` : ''}${f ? `<span>${linea(f)}</span>` : ''}</figcaption></figure>`); i++; continue; }
    if ((m = l.match(/^@pregunta (.+)$/))) { o.push(`<div class="problema">${UI.ic('circle-help')}<p>${linea(m[1])}</p></div>`); i++; continue; }
    if ((m = l.match(/^@barras (.+)$/))) { const [t, ...r] = m[1].split(' | '), f = r.filter(x => /^Fuente: /.test(x))[0], d = r.filter(x => x !== f).map(x => { const q = x.match(/^(.*): ([\d.,]+)( ?.*)$/); return q && [q[1], parseFloat(q[2].replace(/\./g, '').replace(',', '.')), q[2] + q[3]]; }).filter(Boolean), mx = Math.max(...d.map(x => x[1])) || 1; o.push(`<figure class="barras"><figcaption>${linea(t)}</figcaption><dl>${d.map(x => `<div><dt>${linea(x[0])}</dt><dd><i style="width:${(x[1] / mx * 100).toFixed(1)}%"></i><b>${esc(x[2])}</b></dd></div>`).join('')}</dl>${f ? `<small>${linea(f)}</small>` : ''}</figure>`); i++; continue; }
    if ((m = l.match(/^(QUE|POR|COMO): /))) { const c = []; while (i < L.length && (m = L[i].match(/^(QUE|POR|COMO): (.*)$/))) { c.push(`<div class="qpc"><h3>${UI.ic({ QUE: 'landmark', POR: 'target', COMO: 'scroll-text' }[m[1]])}${{ QUE: '¿Qué pasó?', POR: '¿Por qué importa?', COMO: '¿Cómo lo sabemos?' }[m[1]]}</h3><p>${linea(m[2])}</p></div>`); i++; } o.push(`<div class="qpcs">${c.join('')}</div>`); continue; }
    if ((m = l.match(/^#{2,4} (.+)$/))) { o.push(`<h3>${linea(m[1])}</h3>`); i++; continue; }
    if ((m = l.match(/^>([*!?]?) /))) { const b = [], t = m[1]; while (i < L.length && L[i].startsWith('>')) b.push(L[i++].replace(/^>[*!?]? ?/, '')); o.push(`<div class="nota ${t === '!' ? 'ojo' : t === '*' ? 'idea' : t === '?' ? 'debate' : ''}">${t ? UI.ic(t === '!' ? 'triangle-alert' : t === '?' ? 'scale' : 'lightbulb') : ''}<p>${t === '?' ? '<b class="rot">Debate historiográfico</b>' : ''}${b.map(linea).join('<br>')}</p></div>`); continue; }
    if (/^\|/.test(l)) { const f = []; while (i < L.length && /^\|/.test(L[i])) f.push(L[i++]); const sep = /^\|[\s:|-]+\|?$/.test(f[1] || ''), c = fila(f[0]); o.push(`<div class="tabla" tabindex="0"><table><thead><tr>${c.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${f.slice(sep ? 2 : 1).map(r => `<tr>${fila(r).map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue; }
    if (/^(- |\d+\. )/.test(l)) { const n = /^\d/.test(l), b = []; while (i < L.length && /^(- |\d+\. )/.test(L[i])) b.push(L[i++].replace(/^(- |\d+\. )/, '')); o.push(`<${n ? 'ol' : 'ul'}>${b.map(x => `<li>${linea(x)}</li>`).join('')}</${n ? 'ol' : 'ul'}>`); continue; }
    const b = []; while (i < L.length && L[i].trim() && !/^(@(?:img|cita|pregunta|barras) |#{2,4} |>|\||- |\d+\. |(QUE|POR|COMO): )/.test(L[i])) b.push(L[i++]); if (!b.length) b.push(L[i++]); o.push(`<p>${b.map(linea).join('<br>')}</p>`);
  } return o.join('\n'); };
UI.mdEl = (t, c = '') => h('div.md' + (c ? '.' + c : ''), { html: UI.md(t) });
UI.span = t => h('span', { html: linea(t) });

/* ---------- Avisos y diálogos ---------- */
UI.aviso = (t, tipo = '', ms = 3800) => { let c = document.querySelector('.avisos'); if (!c) document.body.append(c = h('div.avisos', { role: 'status', 'aria-live': 'polite' })); if (tipo === 'xp') c.querySelectorAll('.xp').forEach(x => x.remove()); const a = h('div.aviso' + (tipo ? '.' + tipo : ''), UI.i({ bien: 'circle-check', mal: 'circle-x', xp: 'zap', insignia: 'award' }[tipo] || 'lightbulb'), h('span', t)); c.append(a); setTimeout(() => { a.classList.add('fuera'); setTimeout(() => a.remove(), 350); }, ms); };
UI.dialogo = ({ titulo, cuerpo, botones = [], ancho, cerrable = true, clase = '' }) => { const d = h('dialog.dlg' + (clase ? '.' + clase : ''), { 'aria-label': titulo, style: ancho ? `max-width:${ancho}px` : null });
  const cerrar = v => { d.close(); d.remove(); d.fin && d.fin(v); }; d.cerrar = cerrar;
  d.append(h('div.dlg-c', h('h2', titulo), cerrable && h('button.x', { type: 'button', 'aria-label': 'Cerrar', onclick: () => cerrar(null) }, UI.i('x'))), h('div.dlg-b', cuerpo), botones.length ? h('div.dlg-p', botones.map(b => UI.btn(b.t, b.i, () => { const r = b.f ? b.f() : b.v; if (r !== false) cerrar(r); }, b.c || 'sec'))) : null);
  d.addEventListener('cancel', e => { e.preventDefault(); if (cerrable) cerrar(null); }); document.body.append(d); d.showModal(); d.resultado = new Promise(r => d.fin = r); return d; };
UI.confirmar = (titulo, texto, si = 'Aceptar', peligro) => UI.dialogo({ titulo, cuerpo: h('p', texto), ancho: 480, botones: [{ t: 'Cancelar', v: false, c: 'sec' }, { t: si, v: true, c: peligro ? 'peligro' : 'pri' }] }).resultado;
UI.descargar = (nombre, datos, tipo = 'application/json') => { const b = datos instanceof Blob ? datos : new Blob([datos], { type: tipo + ';charset=utf-8' }), u = URL.createObjectURL(b), a = h('a', { href: u, download: nombre }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); };
UI.eligiendo = 0; /* hay un selector de archivos del sistema abierto */
UI.leerArchivo = (aceptar, multiple) => new Promise(r => { UI.eligiendo = Date.now(); const i = h('input', { type: 'file', accept: aceptar, multiple, style: 'display:none' }); i.onchange = () => { r(Array.from(i.files)); i.remove(); }; i.addEventListener('cancel', () => { r([]); i.remove(); }); document.body.append(i); i.click(); });
UI.barra = (p, t, c = '') => h('div.barra' + (c ? '.' + c : ''), { role: 'progressbar', 'aria-valuenow': p, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': t }, h('i', { style: `width:${p}%` }));

/* ---------- Arrastrar (mouse, lápiz o dedo) ---------- */
UI.arrastrar = (el, { asa, zonas, mover, soltar }) => { (asa || el).style.touchAction = 'none';
  (asa || el).addEventListener('pointerdown', e => { if (e.button || el.dataset.fijo) return; const x0 = e.clientX, y0 = e.clientY, r = el.getBoundingClientRect(); let g = null, z = null;
    const m = ev => { if (!g) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; g = el.cloneNode(true); g.classList.add('volando'); g.style.width = r.width + 'px'; document.body.append(g); el.classList.add('origen'); }
      ev.preventDefault(); g.style.transform = `translate(${r.left + ev.clientX - x0}px,${r.top + ev.clientY - y0}px)`; const n = document.elementFromPoint(ev.clientX, ev.clientY), q = n && n.closest(zonas); if (q !== z) { z && z.classList.remove('sobre'); z = q; z && z.classList.add('sobre'); } mover && mover(z, ev); if (ev.clientY < 70) scrollBy(0, -12); else if (ev.clientY > innerHeight - 70) scrollBy(0, 12); };
    const f = ev => { removeEventListener('pointermove', m); removeEventListener('pointerup', f); removeEventListener('pointercancel', f); if (!g) return; g.remove(); el.classList.remove('origen'); z && z.classList.remove('sobre'); const parar = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', parar, { capture: true, once: true }); setTimeout(() => removeEventListener('click', parar, true), 50); if (ev.type === 'pointerup') soltar(z, ev); };
    addEventListener('pointermove', m, { passive: false }); addEventListener('pointerup', f); addEventListener('pointercancel', f); }); };
G.UI = UI;
})(globalThis);
