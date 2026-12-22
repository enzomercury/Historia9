/* =====================================================================
   IMÁGENES · toda imagen del curso sale del catálogo (contenido.js →
   globalThis.IMAGENES) con su ficha: autor, fecha, procedencia y licencia.
   También arma las escenas de los relatos visuales (FIG).
   ===================================================================== */
(function (G) {
'use strict';
const esc = N.esc, I = G.IMAGEN = {}, cat = () => G.IMAGENES || (G.IMAGENES = {});
/* El docente puede agregar imágenes desde el panel: quedan en personalizacion.js */
I.de = id => { const p = G.APP && APP.S && APP.S.pers && APP.S.pers.imagenes; return (p && p[id]) || cat()[id] || null; };
const segura = u => /^(https:\/\/|assets\/|recursos\/)/.test(u || '') ? u : '';
I.credito = x => [x.aut && `Autoría: ${esc(x.aut)}`, x.f && `Fecha: ${esc(x.f)}`, x.proc && `Procedencia: ${esc(x.proc)}`, x.lic && `Licencia: ${esc(x.lic)}`].filter(Boolean).join(' · ') + (/^https:\/\//.test(x.url || '') ? ` · <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Ver la ficha original</a>` : '');
/* Si la imagen no carga (sin conexión o archivo faltante) queda su descripción: la clase puede seguir. */
I.etiqueta = (x, c = '') => `<span class="im-m ${c}"><img src="${esc(segura(x.src))}" alt="${esc(x.alt || x.t)}" loading="lazy" decoding="async"${x.w ? ` width="${+x.w}" height="${+x.h}"` : ''} onerror="this.parentNode.classList.add('sin');this.remove()"><span class="im-f">${esc(x.alt || x.t)}</span></span>`;
I.html = id => { const x = I.de(id); if (!x) return `<p class="fm">Imagen pendiente de incorporación (${esc(id)}).</p>`; return `<figure class="imagen">${I.etiqueta(x)}<figcaption><strong>${esc(x.t)}</strong>${x.ctx ? `<span>${UI.linea(x.ctx)}</span>` : ''}<small>${I.credito(x)}</small></figcaption></figure>`; };

/* ---------- Escenas de los relatos visuales ----------
   f: id de una imagen del catálogo, o «t:Texto grande|texto chico» para una placa.
   n: «x y zoom» = hacia dónde se acerca la cámara (porcentajes y aumento). */
G.FIG = {
  svg: f => { if (/^t:/.test(f)) { const [a, b] = f.slice(2).split('|'); return `<div class="placa"><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}</div>`; } const x = I.de(f); return x ? `<div class="toma">${I.etiqueta(x)}<small>${esc([x.t, x.aut, x.f].filter(Boolean).join(' · '))} · ${esc(x.lic || '')}</small></div>` : `<div class="placa"><span>Imagen pendiente de incorporación</span></div>`; },
  paso: (caja, n) => { const im = caja.querySelector('.toma .im-m'); if (!im) return; const [x, y, z] = String(n || '50 50 1').split(' ').map(Number); im.style.transformOrigin = `${x}% ${y}%`; im.style.transform = `scale(${z || 1})`; }
};
})(globalThis);
