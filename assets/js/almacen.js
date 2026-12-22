/* =====================================================================
   ALMACÉN · guarda en ESTE navegador (IndexedDB; si no está disponible,
   localStorage). No envía nada a Internet.
   perfiles: avance de cada estudiante · registro: avances que el docente
   importó · ajustes: preferencias, clave docente, contenidos editados.
   ===================================================================== */
(function (G) {
'use strict';
const TABLAS = ['perfiles', 'registro', 'ajustes'], PRE = 'hist2027:';
const ESPERA = 25000; // en equipos lentos IndexedDB puede tardar varios segundos: no hay que cambiar de almacén antes de tiempo
let db = null, modo = '', tarde = false;
const conectar = () => new Promise(res => {
  let listo = false; const fin = (d, m) => { if (!listo) { listo = true; db = d; modo = m; res(m); } };
  const local = () => { try { localStorage.setItem(PRE + 't', '1'); localStorage.removeItem(PRE + 't'); fin(null, 'local'); } catch { fin(null, 'memoria'); } };
  try {
    const r = indexedDB.open('er-historia-2027', 1);
    r.onupgradeneeded = () => TABLAS.forEach(t => r.result.objectStoreNames.contains(t) || r.result.createObjectStore(t));
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); fin(r.result, 'indexeddb'); };
    r.onerror = local; r.onblocked = local; setTimeout(() => { if (!listo) { tarde = true; local(); } }, ESPERA);
  } catch { local(); }
});
const mem = {};
const tx = (t, m, f) => new Promise((ok, mal) => { const x = db.transaction(t, m), r = f(x.objectStore(t)); x.oncomplete = () => ok(r && r.result); x.onerror = x.onabort = () => mal(x.error || new Error('No se pudo guardar')); });
const L = {
  get: k => { const s = modo === 'local' ? localStorage.getItem(k) : mem[k]; return s ? JSON.parse(s) : undefined; },
  set: (k, v) => { const s = JSON.stringify(v); if (modo === 'local') localStorage.setItem(k, s); else mem[k] = s; },
  del: k => { if (modo === 'local') localStorage.removeItem(k); else delete mem[k]; },
  keys: () => modo === 'local' ? Object.keys(localStorage) : Object.keys(mem)
};
/* Si alguna vez se guardó en localStorage por no poder abrir IndexedDB, ese avance se une al principal: nunca quedan dos por separado. */
const rescatar = async () => { for (const t of TABLAS) for (const c of Object.keys(localStorage).filter(k => k.startsWith(PRE + t + ':'))) try {
  const k = c.slice((PRE + t + ':').length), v = JSON.parse(localStorage.getItem(c)), a = await tx(t, 'readonly', s => s.get(k)); let q = v;
  if (a && t === 'perfiles') q = Object.assign(N.fusionar(v, a), { llave: a.llave }); else if (a && t === 'registro') q = { ...a, ...v, e: N.fusionar(v.e, a.e) }; else if (a) continue;
  await tx(t, 'readwrite', s => s.put(q, k)); localStorage.removeItem(c); } catch { /* queda en localStorage para la próxima vez */ } };
const abrir = async () => { await conectar(); if (db) try { await rescatar(); } catch {} return modo; };
G.ALMACEN = {
  abrir, get modo() { return modo; }, get tarde() { return tarde; },
  leer: async (t, k) => db ? tx(t, 'readonly', s => s.get(k)) : L.get(PRE + t + ':' + k),
  guardar: async (t, k, v) => { v = JSON.parse(JSON.stringify(v)); return db ? tx(t, 'readwrite', s => s.put(v, k)) : L.set(PRE + t + ':' + k, v); },
  /* Al cerrar la página IndexedDB puede no llegar a escribir: se deja una copia en localStorage, que «rescatar» une y borra al volver a abrir. */
  rescate: (t, k, v) => { if (db) try { localStorage.setItem(PRE + t + ':' + k, JSON.stringify(v)); } catch {} },
  sinRescate: (t, k) => { if (db) try { localStorage.removeItem(PRE + t + ':' + k); } catch {} },
  borrar: async (t, k) => db ? tx(t, 'readwrite', s => s.delete(k)) : L.del(PRE + t + ':' + k),
  todos: async t => db ? tx(t, 'readonly', s => s.getAll()) : L.keys().filter(k => k.startsWith(PRE + t + ':')).map(L.get)
};
})(globalThis);
