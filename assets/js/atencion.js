/* =====================================================================
   ATENCIÓN · detecta si el estudiante sale de la página del curso
   (cambia de pestaña, minimiza o pasa a otra ventana), lo registra para el
   docente y, si estaba en una evaluación, la reinicia.
   Qué NO puede hacer: ver qué abrió, impedir que salga, ni enterarse de lo
   que pase en un celular u otra computadora. Una salida no prueba nada por
   sí sola: puede ser un aviso del sistema o la tapa de la notebook.
   ===================================================================== */
(function (G) {
'use strict';
const { h } = UI, OCULTA = 2000, OTRA = 5000, CIERRE = 20000, S = () => APP.S, K = 'hist2027:evaluando';
let desde = 0, tipo = '', reg = null, enlace = 0;
const T = G.ATENCION = { rinde: false, paso: null };
const modo = () => S().cfg ? S().cfg.salidas : 'no', activo = () => { const s = S(); return !!s.e && !!s.ses && !s.previa && modo() !== 'no' && !APP.bloqueada() && !/^#\/(cierre|fin|docente|ingreso)/.test(location.hash); };
/* '' = está en el curso. Un clic dentro de un video (iframe) no es salir: el documento conserva el foco. */
const donde = () => document.hidden ? 'p' : !document.hasFocus() && !UI.eligiendo ? 'v' : '';
const guardar = () => { APP.guardar(true); APP.sincronizarPronto(3000); };
const limpiarEvaluaciones = () => { const s = S(); for (const p of s.ix.pasos) if ((p.k === 'exam' || p.k === 'final') && s.e.borradores[p.id]) delete s.e.borradores[p.id]; };
const anotar = (t, d, s) => { const e = S().e, x = { d: new Date(d).toISOString(), t, s: Math.round(s) }; if (T.paso) x.p = T.paso; (e.salidas = e.salidas || []).push(x); if (e.salidas.length > 300) e.salidas.shift(); if (t !== 'l') S().ses.sal = (S().ses.sal || 0) + 1; return x; };
const cuanto = s => s < 60 ? `${Math.max(1, Math.round(s))} segundos` : N.duracion(s);
T.cartel = (x, reinicia) => UI.dialogo({ titulo: 'Saliste de la página del curso', clase: 'salida', cerrable: false, ancho: 520, cuerpo: h('div', h('p', x.t === 'c' ? 'Cerraste la página en medio de una evaluación.' : `Estuviste ${cuanto(x.s)} afuera.`, ' Queda registrado y tu docente lo puede ver.'), reinicia ? h('p', h('strong', 'La evaluación empieza de nuevo.'), ' No perdés nada de lo que ya aprobaste.') : h('p', 'Todo lo que necesitás para esta actividad está acá. Si te trabaste, usá las pistas o preguntá en clase.')), botones: [{ t: 'Volver a trabajar', c: 'pri', i: 'arrow-right' }] });
const volver = async () => { const x = reg, d = desde, t = tipo; desde = 0; tipo = ''; reg = null; if (!x || !S().e) return; delete x.a; x.s = Math.round((Date.now() - d) / 1000); if (t === 'l') return guardar(); const rei = modo() === 'reiniciar' && T.rinde; if (modo() === 'reiniciar') limpiarEvaluaciones(); if (rei) x.r = 1; guardar(); if (rei) await APP.ruta(); if (S().e && !document.querySelector('dialog.salida')) T.cartel(x, rei); };
const mirar = () => { const q = donde(), a = Date.now();
  if (UI.eligiendo && !document.hidden && document.hasFocus() && a - UI.eligiendo > 1500) UI.eligiendo = 0;
  if (!activo()) { if (!q) { desde = 0; tipo = ''; reg = null; } return; }
  if (!q) { if (desde && !reg && a - desde >= (tipo === 'p' ? OCULTA : OTRA)) reg = anotar(tipo, desde, 0); if (desde) volver(); return; } /* el navegador puede frenar los relojes de una pestaña oculta */
  if (!desde) { desde = a; tipo = a - enlace < 3000 ? 'l' : q; } else if (tipo === 'v' && q === 'p' && !reg) tipo = 'p';
  if (!reg && a - desde >= (q === 'p' ? OCULTA : OTRA)) { reg = anotar(tipo, desde, 0); reg.a = 1; guardar(); } };
setInterval(mirar, 1000); document.addEventListener('visibilitychange', () => { mirar(); if (document.hidden) setTimeout(mirar, OCULTA + 100); }); addEventListener('focus', mirar); addEventListener('blur', () => setTimeout(mirar, 50));
document.addEventListener('click', ev => { const l = ev.target.closest && ev.target.closest('a[target=_blank]'); if (l) enlace = Date.now(); }, true);
/* Cerrar la página en medio de una evaluación y volver a abrirla también la reinicia. Una recarga normal no llega a 20 s. */
addEventListener('pagehide', () => { try { if (activo() && T.rinde && modo() === 'reiniciar') localStorage.setItem(K, JSON.stringify({ e: S().e.id, d: Date.now(), p: T.paso })); } catch {} });
T.alEntrar = () => { let g = null; try { g = JSON.parse(localStorage.getItem(K)); if (g && g.e === S().e.id) localStorage.removeItem(K); else g = null; } catch {} (S().e.salidas || []).forEach(x => { delete x.a; }); if (!g || modo() !== 'reiniciar' || Date.now() - g.d < CIERRE) return; limpiarEvaluaciones(); const v = T.paso; T.paso = g.p; const x = anotar('c', g.d, (Date.now() - g.d) / 1000); x.r = 1; T.paso = v; guardar(); setTimeout(() => S().e && T.cartel(x, true), 400); };
T.aviso = p => { const e = S().e; if (!e || S().previa || modo() === 'no') return ''; if (p.k === 'exam' || p.k === 'final' || p.k === 'quiz') return modo() === 'reiniciar' ? 'Quedate en esta página hasta terminar: si cambiás de pestaña, minimizás o abrís otra ventana, la evaluación empieza de nuevo y queda registrado.' : 'Quedate en esta página hasta terminar: si salís, queda registrado para tu docente.'; return ''; };
})(globalThis);
