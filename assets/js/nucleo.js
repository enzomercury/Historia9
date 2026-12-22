/* =====================================================================
   NÚCLEO · lógica pura (sin DOM). Se usa igual en el navegador, en el
   servidor opcional y en las pruebas automáticas.
   ===================================================================== */
(function (G) {
'use strict';
const N = {};
const FORMATO = 'curso-historia-2027', VERSION = 1;
N.FORMATO = FORMATO;

N.CONFIG_BASE = {
  aprobacion: 70,          // % mínimo para aprobar cuestionarios y evaluaciones
  desbloqueo: 'progresivo',// 'progresivo' | 'libre'
  diagnosticoObligatorio: true,
  minutosClase: 45,
  horas: 0,                // carga horaria del certificado (0 = se calcula con los tiempos del curso)
  inactividadSeg: 150,     // sin actividad durante este tiempo, el reloj se detiene
  profesor: 'Profesor Enzo Román',
  asignatura: 'Historia',
  nivel: '9.º año EBI – UTU',
  grupos: '9.º 1, 9.º 2, 9.º 3, 9.º 4', // lista que se ofrece al ingresar, separada por comas
  localidad: '',           // se usa en las consignas de historia local
  anio: '2027',
  salidas: 'reiniciar',    // si el estudiante sale de la página: 'no' | 'registrar' | 'reiniciar' (registra y reinicia la evaluación en curso)
  servidor: ''             // planilla de Google o servidor propio que reúne los avances ('' = sin sincronización)
};

/* ---------- Texto ---------- */
N.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
N.normalizar = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
N.limpiarNombre = s => String(s || '').replace(/[<>{}\\\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
N.idDe = (nombre, grupo) => N.normalizar(nombre).replace(/ /g, '-') + '|' + N.normalizar(grupo).replace(/ /g, '-');
N.azar = (n, abc = 'ABCDEFGHJKMNPQRSTVWXYZ23456789') => {
  const b = new Uint8Array(n); G.crypto.getRandomValues(b);
  return Array.from(b, x => abc[x % abc.length]).join('');
};

/* ---------- SHA-256 propio: crypto.subtle no existe en http:// de red local ---------- */
const K = [], H0 = [];
(() => { let n = 2; const f = x => ((x - Math.floor(x)) * 4294967296) | 0;
  while (K.length < 64) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; }
    if (p) { if (H0.length < 8) H0.push(f(Math.sqrt(n))); K.push(f(Math.cbrt(n))); } n++; } })();
N.utf8 = s => new TextEncoder().encode(s);
N.sha256 = data => {
  const m = typeof data === 'string' ? N.utf8(data) : data, l = m.length;
  const t = new Uint8Array(((l + 8 >> 6) + 1) << 6); t.set(m); t[l] = 0x80;
  const dv = new DataView(t.buffer); dv.setUint32(t.length - 4, l << 3); dv.setUint32(t.length - 8, Math.floor(l / 536870912));
  const h = H0.slice(), w = new Int32Array(64), r = (x, n) => x >>> n | x << 32 - n;
  for (let o = 0; o < t.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i - 15], b = w[i - 2];
      w[i] = w[i - 16] + (r(a, 7) ^ r(a, 18) ^ a >>> 3) + w[i - 7] + (r(b, 17) ^ r(b, 19) ^ b >>> 10) | 0; }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const x = k + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + (e & f ^ ~e & g) + K[i] + w[i] | 0;
      const y = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
      k = g; g = f; f = e; e = d + x | 0; d = c; c = b; b = a; a = x + y | 0;
    }
    [a, b, c, d, e, f, g, k].forEach((v, i) => h[i] = h[i] + v | 0);
  }
  const out = new Uint8Array(32), od = new DataView(out.buffer); h.forEach((v, i) => od.setInt32(i * 4, v)); return out;
};
N.hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

/* ---------- Base32 (Crockford): sin letras confundibles ---------- */
const A32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
N.b32 = bytes => { let o = '', v = 0, n = 0; for (const b of bytes) { v = v << 8 | b; n += 8; while (n >= 5) { o += A32[v >>> n - 5 & 31]; n -= 5; } v &= (1 << n) - 1; } if (n) o += A32[v << 5 - n & 31]; return o; };
N.b32inv = s => { const o = []; let v = 0, n = 0; for (const c of s) { const i = A32.indexOf(c); if (i < 0) return null; v = v << 5 | i; n += 5; if (n >= 8) { o.push(v >>> n - 8 & 255); n -= 8; } v &= (1 << n) - 1; } return new Uint8Array(o); };

/* ---------- Curso: índices y consultas ---------- */
const CON_NOTA = { quiz: 1, exam: 1, diag: 1, final: 1 };
const XP = { read: 5, anim: 15, yt: 15, quiz: 30, exam: 100, diag: 20, final: 150, fuente: 25, imagen: 20, mapa: 20, linea: 20, cancion: 15, mito: 15, quien: 15, detective: 20, viaje: 25, desafio: 30, decision: 20, error: 15, form: 25 };
/* Actividades con respuesta abierta: las lee el docente. */
N.conTrabajo = p => p.k === 'form' || !!(p.campos && p.campos.length);
N.grupos = cfg => String(cfg.grupos || '').split(',').map(x => x.trim().slice(0, 20)).filter(Boolean);
N.xpBase = k => XP[k] || 15;
N.conNota = k => !!CON_NOTA[k];

N.indexar = curso => {
  const ix = { pasos: [], porId: {}, leccion: {}, modulo: {}, lecciones: [] };
  const poner = (p, m, l, i) => { p._m = m; p._l = l; p._i = i; ix.pasos.push(p); ix.porId[p.id] = p; };
  poner(curso.diag, null, null, 0);
  curso.modulos.forEach((m, mi) => { ix.modulo[m.id] = m; m._n = mi;
    m.lecciones.forEach((l, li) => { ix.leccion[l.id] = l; l._m = m.id; l._n = li; ix.lecciones.push(l);
      l.pasos.forEach((p, i) => poner(p, m.id, l.id, i)); }); });
  poner(curso.final, null, null, 0);
  return ix;
};
N.pasosDe = m => m.lecciones.flatMap(l => l.pasos);
N.minutosLeccion = l => l.pasos.reduce((a, p) => a + (p.opc ? 0 : p.min || 0), 0);
N.minutosModulo = m => m.lecciones.reduce((a, l) => a + N.minutosLeccion(l), 0);

/* ---------- Estado del estudiante ---------- */
N.nuevoEstado = (nombre, grupo) => {
  const n = N.limpiarNombre(nombre), g = N.limpiarNombre(grupo).slice(0, 20), t = new Date().toISOString();
  return { v: VERSION, id: N.idDe(n, g), nombre: n, grupo: g, llave: N.azar(6), creado: t, actualizado: t,
    hecho: {}, intentos: {}, borradores: {}, pos: null, ultima: null, sesiones: [], insignias: {} };
};
N.segundos = e => e.sesiones.reduce((a, s) => a + (s.seg || 0), 0);
N.xp = e => Object.values(e.hecho).reduce((a, h) => a + (h.x || 0), 0);

N.leccionHecha = (e, l) => l.pasos.every(p => p.opc || e.hecho[p.id]);
N.leccionTocada = (e, l) => l.pasos.some(p => e.hecho[p.id] || e.intentos[p.id]);
N.estadoModulo = (e, m) => {
  const ls = m.lecciones, hechas = ls.filter(l => N.leccionHecha(e, l));
  if (ls.length && hechas.length === ls.length) return 'aprobado';
  const comunes = ls.filter(l => !l.ex);
  if (comunes.length && comunes.every(l => N.leccionHecha(e, l))) return 'completado';
  return ls.some(l => N.leccionTocada(e, l)) ? 'progreso' : 'nuevo';
};
N.ESTADOS = { nuevo: 'No iniciado', progreso: 'En progreso', completado: 'Completado', aprobado: 'Aprobado' };
N.moduloAbierto = (e, curso, i, cfg) => {
  if (cfg.desbloqueo === 'libre') return true;
  if (cfg.diagnosticoObligatorio && !e.hecho.diag) return false;
  return i === 0 || N.estadoModulo(e, curso.modulos[i - 1]) === 'aprobado';
};
N.leccionAbierta = (e, m, li, cfg) => cfg.desbloqueo === 'libre' || li === 0 || N.leccionHecha(e, m.lecciones[li - 1]);
N.pasoAbierto = (e, l, i, cfg) => cfg.desbloqueo === 'libre' || l.pasos.slice(0, i).every(p => p.opc || e.hecho[p.id]);

const pct = (a, b) => b ? Math.floor(a / b * 100) : 0;
N.pctModulo = (e, m) => { const p = N.pasosDe(m).filter(x => !x.opc); return pct(p.filter(x => e.hecho[x.id]).length, p.length); };
N.pctCurso = (e, ix) => { const p = ix.pasos.filter(x => !x.opc); return pct(p.filter(x => e.hecho[x.id]).length, p.length); };
N.esActividad = p => p.k !== 'read';
/* Mejor nota de cada cuestionario o evaluación rendida, aunque todavía no esté aprobada. El diagnóstico no cuenta. */
N.notas = (e, pasos) => pasos.filter(p => N.conNota(p.k) && p.k !== 'diag').map(p => { const h = e.hecho[p.id], i = e.intentos[p.id]; return h ? h.s : i && i.n ? i.m : null; }).filter(x => x != null);
N.resumen = (e, curso, ix) => {
  const act = ix.pasos.filter(p => N.esActividad(p) && !p.opc), hechas = act.filter(p => e.hecho[p.id]);
  const lec = ix.lecciones, mods = curso.modulos.map(m => ({ id: m.id, t: m.t, estado: N.estadoModulo(e, m), pct: N.pctModulo(e, m) }));
  const notas = N.notas(e, ix.pasos);
  return { pct: N.pctCurso(e, ix), xp: N.xp(e), seg: N.segundos(e), actHechas: hechas.length, actTotal: act.length,
    lecHechas: lec.filter(l => N.leccionHecha(e, l)).length, lecTotal: lec.length, mods,
    modAprobados: mods.filter(m => m.estado === 'aprobado').length,
    promedio: notas.length ? Math.round(notas.reduce((a, b) => a + b, 0) / notas.length) : null, nivel: N.nivel(e, curso) };
};
N.NIVELES = [
  { t: 'Visitante del archivo', d: 'Empezaste el recorrido.', mod: 0 },
  { t: 'Lector de fuentes', d: 'Aprobaste el Módulo 1.', mod: 1 },
  { t: 'Cronista del tiempo', d: 'Aprobaste el Módulo 3.', mod: 3 },
  { t: 'Investigador histórico', d: 'Aprobaste el Módulo 6.', mod: 6 },
  { t: 'Analista de procesos', d: 'Aprobaste el Módulo 9.', mod: 9 },
  { t: 'Historiador crítico', d: 'Aprobaste el Módulo 11.', mod: 11 },
  { t: 'Constructor de memoria colectiva', d: 'Aprobaste el Módulo 13.', mod: 13 }];
N.nivel = (e, curso) => {
  let ap = 0; for (const m of curso.modulos) { if (N.estadoModulo(e, m) === 'aprobado') ap++; else break; }
  let n = 0; N.NIVELES.forEach((x, i) => { if (ap >= x.mod) n = i; }); return n;
};
/* Siguiente paso pendiente en orden (para "Continuar"). */
N.siguiente = (e, curso, cfg) => {
  if (cfg.diagnosticoObligatorio && !e.hecho.diag) return { ruta: '#/diag' };
  for (const m of curso.modulos) for (const l of m.lecciones) { const i = l.pasos.findIndex(p => !p.opc && !e.hecho[p.id]); if (i >= 0) return { ruta: `#/l/${l.id}/${i + 1}`, m, l, i }; }
  return { ruta: e.hecho.final ? '#/fin' : '#/final' };
};

/* ---------- Certificado: se entrega con TODO hecho y aprobado ---------- */
N.minutos = m => m.lecciones.reduce((a, l) => a + l.pasos.reduce((b, p) => b + (p.opc ? 0 : +p.min || 0), 0), 0);
N.cargaHoraria = (curso, cfg) => { const min = curso.modulos.reduce((a, m) => a + N.minutos(m), 0) + (curso.diag.min || 0) + (curso.final.min || 0), fija = cfg.horas > 0; return { min, fija, horas: fija ? cfg.horas : Math.max(1, Math.round(min / 60)) }; };
N.faltaCertificado = (e, curso) => [...curso.modulos.filter(m => N.estadoModulo(e, m) !== 'aprobado').map(m => ({ t: m.t, ruta: '#/m/' + m.id })), ...(e.hecho.final ? [] : [{ t: 'Evaluación final', ruta: '#/final' }])];
N.fechaCompleto = (e, curso) => new Date([curso.final, ...curso.modulos.flatMap(m => N.pasosDe(m)).filter(p => !p.opc)].map(p => (e.hecho[p.id] || {}).d || '').sort().pop() || Date.now());

/* ---------- Insignias ---------- */
const hechos = (e, ix, f) => ix.pasos.filter(p => e.hecho[p.id] && f(p)).length;
N.INSIGNIAS = [
  { id: 'inicio', t: 'Primera huella', d: 'Completaste tu primera lección: ya dejaste un rastro en el archivo.', i: 'footprints', f: (e, c, ix) => ix.lecciones.some(l => N.leccionHecha(e, l)) },
  ...['Detective del pasado|m1', 'Cronista del 900|m2', 'Lector de reformas|m3', 'Voces por la igualdad|m4', 'Explorador de culturas|m5', 'Centinela de la democracia|m6', 'Defensor de los derechos humanos|m7', 'Memoria obrera|m8', 'Cronista de la crisis|m9', 'Analista de la Guerra Fría|m10', 'Guardián de la memoria|m11', 'Tejedor de democracia|m12', 'Historiador sin fronteras|m13']
    .map(s => { const [t, m] = s.split('|'); return { id: m, t, i: 'award', d: `Aprobaste el Módulo ${m.slice(1)}.`, f: (e, c) => { const x = c.modulos.find(q => q.id === m); return !!x && N.estadoModulo(e, x) === 'aprobado'; } }; }),
  { id: 'fuentes', t: 'Analista de fuentes', d: 'Interrogaste 8 fuentes históricas (documentos, imágenes o canciones).', i: 'scroll-text', f: (e, c, ix) => hechos(e, ix, p => /^(fuente|imagen|cancion)$/.test(p.k)) >= 8 },
  { id: 'mapas', t: 'Especialista en mapas', d: 'Resolviste 4 mapas históricos.', i: 'map', f: (e, c, ix) => hechos(e, ix, p => p.k === 'mapa') >= 4 },
  { id: 'crono', t: 'Maestro de la cronología', d: 'Reconstruiste 6 secuencias o líneas del tiempo.', i: 'hourglass', f: (e, c, ix) => hechos(e, ix, p => /^(linea|order)$/.test(p.k)) >= 6 },
  { id: 'investigador', t: 'Investigador histórico', d: 'Resolviste 6 juegos de investigación: casos, viajes, mitos o citas.', i: 'search', f: (e, c, ix) => hechos(e, ix, p => /^(detective|viaje|mito|quien|error)$/.test(p.k)) >= 6 },
  { id: 'critico', t: 'Historiador crítico', d: 'Completaste 4 desafíos del historiador o decisiones históricas.', i: 'scale', f: (e, c, ix) => hechos(e, ix, p => /^(desafio|decision)$/.test(p.k)) >= 4 },
  { id: 'voz', t: 'Voz propia', d: 'Entregaste 10 producciones escritas.', i: 'feather', f: (e, c, ix) => hechos(e, ix, N.conTrabajo) >= 10 },
  { id: 'perfecto', t: 'Rigor histórico', d: 'Sacaste 100 % en una evaluación de módulo.', i: 'target', f: (e, c, ix) => ix.pasos.some(p => p.k === 'exam' && (e.hecho[p.id] || {}).s === 100) },
  { id: 'persistente', t: 'Volver a las fuentes', d: 'Volviste a intentar una evaluación y la aprobaste: revisar es parte del oficio.', i: 'refresh-cw', f: (e, c, ix) => ix.pasos.some(p => N.conNota(p.k) && e.hecho[p.id] && e.hecho[p.id].n > 1) },
  { id: 'constancia', t: 'Constancia', d: 'Trabajaste en 5 clases distintas.', i: 'flame', f: e => new Set(e.sesiones.filter(s => !s.rec && s.seg > 300).map(s => s.ini.slice(0, 10))).size >= 5 },
  { id: 'racha', t: 'Lectura atenta', d: 'Aprobaste 5 controles de lectura en el primer intento.', i: 'star', f: (e, c, ix) => ix.pasos.filter(p => p.k === 'quiz' && (e.hecho[p.id] || {}).n === 1 && !e.hecho[p.id].r).length >= 5 },
  { id: 'enfoque', t: 'Sala de lectura', d: 'Trabajaste 25 minutos en una clase sin salir de la página.', i: 'eye', f: e => e.sesiones.some(s => !s.rec && s.at && !s.sal && s.seg >= 1500) },
  { id: 'mitad', t: 'Mitad del siglo', d: 'Llegaste al 50 % del curso.', i: 'map-pin', f: (e, c, ix) => N.pctCurso(e, ix) >= 50 },
  { id: 'final', t: 'Constructor de memoria colectiva', d: 'Aprobaste la evaluación final del curso.', i: 'graduation-cap', f: e => !!e.hecho.final }];
N.nuevasInsignias = (e, c, ix) => { const n = []; for (const b of N.INSIGNIAS) if (!e.insignias[b.id] && b.f(e, c, ix)) { e.insignias[b.id] = new Date().toISOString(); n.push(b); } return n; };

/* ---------- Registro de un paso ---------- */
N.registrar = (e, paso, nota, extra = {}) => {
  nota = Math.max(0, Math.min(100, Math.round(nota)));
  const t = new Date().toISOString(), it = e.intentos[paso.id] || (e.intentos[paso.id] = { n: 0, m: 0, u: 0 });
  it.n++; it.u = nota; it.m = Math.max(it.m, nota); if (extra.mal) { it.w = extra.mal.slice(0, 40); if (extra.mal.length) { it.e = it.e || {}; it.r = it.r || {}; for (const q of it.w) { it.e[q] = Math.min(99, (it.e[q] || 0) + 1); const v = (extra.resp || {})[q]; if (v != null) it.r[q] = typeof v === 'number' ? v : String(v).slice(0, 80); } } } if (!it.p1 && it.p1 !== 0) it.p1 = nota;
  if (extra.noAprueba) return false;
  const previo = e.hecho[paso.id], x = N.conNota(paso.k) ? Math.round(N.xpBase(paso.k) * nota / 100) : N.xpBase(paso.k) + (nota === 100 && it.n === 1 && paso.k !== 'read' ? 5 : 0);
  if (!previo || nota > previo.s || paso.k === 'final') e.hecho[paso.id] = Object.assign({ s: nota, n: it.n, x: Math.max(x, previo ? previo.x : 0), d: previo ? previo.d : t }, extra.areas ? { a: extra.areas } : {}, extra.nota ? { o: String(extra.nota).slice(0, 80) } : {});
  e.ultima = paso.id; return !previo;
};

/* Un intento fallido en una actividad que se corrige sola (ordenar, laboratorio, robot…): se cuenta y se guarda el último mensaje. */
N.fallo = (e, paso, texto) => { const it = e.intentos[paso.id] || (e.intentos[paso.id] = { n: 0, m: 0, u: 0 }); it.f = Math.min(999, (it.f || 0) + 1); it.t = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 140); };

/* ---------- Salidas de la página ----------
   t: 'p' cambió de pestaña o minimizó · 'v' pasó a otra ventana · 'c' cerró la página en plena evaluación · 'l' abrió un enlace del curso (no cuenta)
   s: segundos afuera · a: 1 si todavía no volvió · r: 1 si se reinició la evaluación */
N.salidas = e => (e.salidas || []).filter(x => x.t !== 'l');
N.afuera = (e, ahora = Date.now()) => { const x = (e.salidas || [])[(e.salidas || []).length - 1]; return !!x && !!x.a && x.t !== 'l' && ahora - Date.parse(x.d) < 30 * 60e3; };

/* ---------- Errores de un estudiante, de lo que más le costó a lo que menos ---------- */
N.errores = (e, ix, aprob = 70) => ix.pasos.filter(p => p.k !== 'diag' && p.k !== 'read' && e.intentos[p.id]).map(p => { const i = e.intentos[p.id], h = e.hecho[p.id], pr = p.qs ? Object.entries(i.e || Object.fromEntries((i.w || []).map(q => [q, 1]))).filter(([q]) => p.qs[q]).map(([q, n]) => ({ q: p.qs[q], n, r: (i.r || {})[q] })).sort((a, b) => b.n - a.n) : [];
  const fallos = p.qs ? pr.reduce((a, x) => a + x.n, 0) : (i.f || 0); return { p, i, h, preguntas: pr, fallos, solucion: !p.qs && !!h && h.s === 50, peso: fallos + (i.n && (i.p1 ?? i.m) < aprob ? 3 : 0) + (h ? 0 : 4) + (h && h.s === 50 ? 3 : 0) }; }).filter(x => x.fallos || x.solucion || (x.i.n && !x.h)).sort((a, b) => b.peso - a.peso);

/* ---------- Validación: nunca se confía en un archivo importado ---------- */
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
const txt = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const fecha = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) && !isNaN(Date.parse(v)) ? v : null;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const CLAVE = /^[a-z0-9]{1,24}$/i;
N.sanear = (r, ix) => {
  r = obj(r); const nombre = N.limpiarNombre(r.nombre), grupo = N.limpiarNombre(r.grupo).slice(0, 20);
  if (nombre.length < 2) throw new Error('El archivo no contiene un nombre válido.');
  const ahora = new Date().toISOString(), e = N.nuevoEstado(nombre, grupo);
  e.llave = /^[A-Z0-9]{6}$/.test(r.llave) ? r.llave : e.llave;
  e.creado = fecha(r.creado) || ahora; e.actualizado = fecha(r.actualizado) || ahora;
  const valido = id => typeof id === 'string' && CLAVE.test(id) && (!ix || !!ix.porId[id]);
  for (const [id, h0] of Object.entries(obj(r.hecho)).slice(0, 2000)) if (valido(id)) { const h = obj(h0);
    const q = e.hecho[id] = { s: num(h.s, 0, 100), n: num(h.n, 1, 999, 1), x: num(h.x, 0, 200), d: fecha(h.d) || ahora };
    if (h.r) q.r = 1; if (h.o) q.o = txt(h.o, 80); if (h.a) { q.a = {}; for (const [k, v] of Object.entries(obj(h.a)).slice(0, 40)) if (CLAVE.test(k)) q.a[k] = num(v, 0, 100); } }
  for (const [id, h0] of Object.entries(obj(r.intentos)).slice(0, 2000)) if (valido(id)) { const h = obj(h0);
    const q = e.intentos[id] = { n: num(h.n, 0, 999), m: num(h.m, 0, 100), u: num(h.u, 0, 100) }; if (typeof h.p1 === 'number') q.p1 = num(h.p1, 0, 100); if (Array.isArray(h.w)) q.w = h.w.filter(x => Number.isInteger(x) && x >= 0 && x < 200).slice(0, 40);
    for (const k of ['e', 'r']) if (h[k]) { const o = {}; for (const [i, v] of Object.entries(obj(h[k])).slice(0, 60)) if (/^\d{1,3}$/.test(i)) { if (typeof v === 'number') o[i] = num(v, 0, 999); else if (k === 'r' && typeof v === 'string') o[i] = v.slice(0, 80); } q[k] = o; } if (h.f) q.f = num(h.f, 0, 999); if (h.t) q.t = txt(h.t, 140); }
  for (const [id, b0] of Object.entries(obj(r.borradores)).slice(0, 2000)) if (valido(id)) { const b = obj(b0), s = JSON.stringify(b.v); if (s && s.length < 1500000) e.borradores[id] = { v: JSON.parse(s, (k, v) => k === '__proto__' ? undefined : v), t: fecha(b.t) || ahora }; }
  if (Array.isArray(r.salidas) && r.salidas.length) e.salidas = r.salidas.slice(-300).map(obj).filter(s => fecha(s.d) && /^[pvcl]$/.test(s.t)).map(s => { const q = { d: s.d, t: s.t, s: num(s.s, 0, 864000) }; if (valido(s.p)) q.p = s.p; if (s.a) q.a = 1; if (s.r) q.r = 1; return q; });
  const p = obj(r.pos); if (typeof p.l === 'string' && CLAVE.test(p.l) && (!ix || ix.leccion[p.l])) e.pos = { l: p.l, i: num(p.i, 0, 60) };
  e.ultima = valido(r.ultima) ? r.ultima : null;
  (Array.isArray(r.sesiones) ? r.sesiones : []).slice(-400).forEach(s0 => { const s = obj(s0), ini = fecha(s.ini); if (!ini || typeof s.id !== 'string' || !/^[A-Za-z0-9-]{1,40}$/.test(s.id)) return;
    const q = { id: s.id, ini, fin: fecha(s.fin) || ini, seg: num(s.seg, 0, 21600) }; if (s.rec) { q.rec = 1; q.seg = num(s.seg, 0, 3932100); q.n = num(s.n, 0, 255); }
    for (const k of ['pm', 'pc', 'ap', 'pe', 'xp', 'at', 'sal']) if (typeof s[k] === 'number') q[k] = num(s[k], 0, 100000);
    for (const k of ['mod', 'lec', 'act']) if (s[k]) q[k] = txt(s[k], 120); if (s.cerrada) q.cerrada = 1;
    if (s.por) { q.por = {}; for (const [k, v] of Object.entries(obj(s.por)).slice(0, 40)) if (CLAVE.test(k)) q.por[k] = num(v, 0, 21600); } e.sesiones.push(q); });
  for (const b of N.INSIGNIAS) { const f = fecha(obj(r.insignias)[b.id]); if (f) e.insignias[b.id] = f; }
  return e;
};
const SAL = 'er-historia·9no·2027';
const firma = s => N.hex(N.sha256(SAL + s)).slice(0, 32);
N.exportar = e => JSON.stringify({ formato: FORMATO, version: VERSION, exportado: new Date().toISOString(), aviso: 'Respaldo de progreso. No lo edites: si cambia, el curso no lo acepta.', firma: firma(JSON.stringify(e)), estado: e });
N.importar = (texto, ix, { tolerar = false } = {}) => {
  if (typeof texto !== 'string' || texto.length > 12e6) throw new Error('El archivo es demasiado grande para ser un progreso del curso.');
  let j; try { j = JSON.parse(texto); } catch { throw new Error('No se pudo leer el archivo. ¿Seguro que es el .json que te dio el curso?'); }
  if (!j || j.formato !== FORMATO) throw new Error('Ese archivo no es un progreso de este curso.');
  if (j.version > VERSION) throw new Error('El archivo es de una versión más nueva del curso.');
  const intacto = firma(JSON.stringify(j.estado)) === j.firma;
  if (!intacto && !tolerar) throw new Error('El archivo está dañado o fue modificado, así que no se puede usar. Probá con otra copia o con tu código.');
  const e = N.sanear(j.estado, ix); return tolerar ? { estado: e, intacto } : e;
};

/* ---------- Fusión de dos avances del mismo estudiante ---------- */
N.fusionar = (a, b) => {
  const [n, v] = a.actualizado >= b.actualizado ? [a, b] : [b, a], r = JSON.parse(JSON.stringify(n));
  for (const [id, h] of Object.entries(v.hecho)) if (!r.hecho[id] || (h.s > r.hecho[id].s && !h.r) || (r.hecho[id].r && !h.r)) r.hecho[id] = h;
  for (const [id, i] of Object.entries(v.intentos)) if (!r.intentos[id] || i.n > r.intentos[id].n || (i.n === r.intentos[id].n && (i.f || 0) > (r.intentos[id].f || 0))) r.intentos[id] = i;
  for (const [id, d] of Object.entries(v.borradores)) if (!r.borradores[id] || d.t > r.borradores[id].t) r.borradores[id] = d;
  if (a.salidas || b.salidas) { const q = new Map(); [...(v.salidas || []), ...(n.salidas || [])].forEach(s => { const o = q.get(s.d); if (!o || s.s >= o.s) q.set(s.d, s); }); r.salidas = [...q.values()].sort((x, y) => x.d < y.d ? -1 : 1).slice(-300); }
  const m = new Map(); [...v.sesiones, ...n.sesiones].forEach(s => { const o = m.get(s.id); if (!o || s.seg >= o.seg) m.set(s.id, s); });
  let ses = [...m.values()].sort((x, y) => x.ini < y.ini ? -1 : 1);
  const reales = ses.filter(s => !s.rec), segR = reales.reduce((x, s) => x + s.seg, 0);
  // Una sesión "recuperada por código" resume clases anteriores: no se suma dos veces.
  const rec = ses.filter(s => s.rec).sort((x, y) => y.seg - x.seg)[0];
  if (rec) { const previas = reales.filter(s => s.ini < rec.ini).reduce((x, s) => x + s.seg, 0); ses = previas >= rec.seg - 60 ? reales : [rec, ...reales.filter(s => s.ini >= rec.ini)]; }
  r.sesiones = ses; r.insignias = Object.assign({}, v.insignias, n.insignias); r.pos = n.pos || v.pos; r.ultima = n.ultima || v.ultima;
  r.creado = a.creado < b.creado ? a.creado : b.creado; r.actualizado = n.actualizado; void segR; return r;
};

/* ---------- Código corto de recuperación (12 o 16 letras) ----------
   Contiene: hasta dónde llegó, minutos, cantidad de clases y el promedio de
   notas de cada módulo (redondeado a 10 %). NO contiene la nota de cada
   actividad ni los textos que escribió: eso está en el respaldo .json.
   Es un único número escrito en base 32. La primera letra dice cuántos cortes
   tiene la lista de pasos hechos (1 = hizo todo en orden). Si no se puede
   resumir así, se usa el código largo, que siempre empieza con 0. */
const mas = (a, r, x) => { for (let i = 0; i < a.length; i++) { const t = a[i] * r + x; a[i] = t & 31; x = Math.floor(t / 32); } while (x) { a.push(x & 31); x = Math.floor(x / 32); } };
const saca = (a, r) => { let q = 0; for (let i = a.length - 1; i >= 0; i--) { q = q * 32 + a[i]; a[i] = Math.floor(q / r); q %= r; } return q; };
const R_CTRL = 16384, R_MIN = 4096, R_CL = 64, controlCorto = (n, a) => { const c = N.sha256(SAL + 'c2' + N.normalizar(n) + '|' + a.join()); return (c[0] << 8 | c[1]) % R_CTRL; };
const grupos = (pasos, hecho) => { const g = new Map(); pasos.forEach((p, i) => { if (CON_NOTA[p.k] && hecho(p, i)) { const k = p._m || p.id; g.has(k) ? g.get(k).push(p) : g.set(k, [p]); } }); return [...g.values()]; };
const recorta = a => { const b = a.slice(); while (b.length && !b[b.length - 1]) b.pop(); return b; };
N.codigoCorto = (e, base) => {
  const P = base.pasos, cortes = []; let antes = true; P.forEach((p, i) => { const h = !!e.hecho[p.id]; if (h !== antes) { cortes.push(i); antes = h; } }); if (antes) cortes.push(P.length);
  const min = Math.round(N.segundos(e) / 60), cl = N.clases(e); if (cortes.length > 31 || min >= R_MIN || cl >= R_CL) return null;
  const a = []; grupos(P, p => e.hecho[p.id]).forEach(g => mas(a, 11, Math.min(10, Math.round(g.reduce((t, p) => t + e.hecho[p.id].s, 0) / g.length / 10))));
  cortes.forEach(c => mas(a, P.length + 1, c)); mas(a, R_MIN, min); mas(a, R_CL, cl); const d = recorta(a); mas(a, R_CTRL, controlCorto(e.nombre, [cortes.length, ...d]));
  const z = recorta(a), L = Math.max(12, Math.ceil((z.length + 1) / 4) * 4) - 1; while (z.length < L) z.push(0);
  return (A32[cortes.length] + z.reverse().map(x => A32[x]).join('')).match(/.{4}/g).join('-');
};
const leerCorto = (t, nombre, grupo, base) => {
  const mal = () => { throw new Error('El código no corresponde a ese nombre o tiene alguna letra cambiada. Revisá las dos cosas: el nombre va igual que la primera vez.'); };
  const n = A32.indexOf(t[0]), a = Array.from(t.slice(1)).reverse().map(c => A32.indexOf(c)); if (t.length % 4 || t.length < 12) throw new Error('El código está incompleto. Tiene 12 letras o más, en grupos de cuatro.');
  const ctrl = saca(a, R_CTRL); if (ctrl !== controlCorto(nombre, [n, ...recorta(a)])) mal();
  const P = base.pasos, cl = saca(a, R_CL), min = saca(a, R_MIN), cortes = []; for (let i = 0; i < n; i++) cortes.unshift(saca(a, P.length + 1)); if (cortes.some((c, i) => i && c <= cortes[i - 1])) mal();
  const hecho = (p, i) => cortes.filter(c => c <= i).length % 2 === 0, notas = new Map(); grupos(P, hecho).reverse().forEach(g => { const s = saca(a, 11) * 10; g.forEach(p => notas.set(p.id, s)); }); if (recorta(a).length) mal();
  const e = N.nuevoEstado(nombre, grupo), t0 = new Date().toISOString(); P.forEach((p, i) => { if (hecho(p, i)) { const s = notas.has(p.id) ? notas.get(p.id) : 100; e.hecho[p.id] = { s, n: 1, x: Math.round(N.xpBase(p.k) * s / 100), d: t0, r: 1 }; e.ultima = p.id; } });
  const sig = P.find(p => p._l && !e.hecho[p.id]); if (sig) e.pos = { l: sig._l, i: sig._i };
  if (min || cl) e.sesiones.push({ id: 'rec-' + t.slice(-12), ini: t0, fin: t0, seg: min * 60, rec: 1, n: cl }); return e;
};
N.codigo = (e, base) => { const l = N.codigoLargo(e, base), c = N.codigoCorto(e, base); return c && c.length < l.length ? c : l; };

/* ---------- Código largo: el de las primeras tarjetas. Se sigue leyendo ---------- */
N.codigoLargo = (e, base) => {
  const ids = base.pasos.map(p => p.id), mask = new Uint8Array(Math.ceil(ids.length / 8)); const nib = [];
  base.pasos.forEach((p, i) => { const h = e.hecho[p.id]; if (h) { mask[i >> 3] |= 1 << (i & 7); if (CON_NOTA[p.k]) nib.push(Math.min(10, Math.round(h.s / 10))); } });
  let L = mask.length; while (L && !mask[L - 1]) L--;
  let pos = 0; if (e.pos && base.leccion[e.pos.l]) { const p = base.leccion[e.pos.l].pasos[Math.min(e.pos.i, base.leccion[e.pos.l].pasos.length - 1)]; pos = Math.max(0, ids.indexOf(p && p.id)); }
  const min = Math.min(65535, Math.round(N.segundos(e) / 60)), ns = Math.min(255, N.clases(e)), hn = N.sha256(N.normalizar(e.nombre));
  if (nib.length & 1) nib.push(0); const nb = []; for (let i = 0; i < nib.length; i += 2) nb.push(nib[i] << 4 | nib[i + 1]);
  const c = [VERSION, hn[0], hn[1], pos >> 8, pos & 255, min >> 8, min & 255, ns, L, ...mask.slice(0, L), ...nb], s = N.sha256(SAL + c.join());
  return N.b32([...c, s[0], s[1]]).match(/.{1,4}/g).join('-');
};
N.clases = e => e.sesiones.reduce((a, s) => a + (s.rec ? s.n || 0 : 1), 0);
N.leerCodigo = (texto, nombre, grupo, base) => {
  const t = String(texto || '').toUpperCase().replace(/[\s\-–—_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'), b = N.b32inv(t);
  if (b && t && t[0] !== '0') return leerCorto(t, nombre, grupo, base);
  if (!b || b.length < 11) throw new Error('El código está incompleto o tiene caracteres que no corresponden.');
  const c = Array.from(b.slice(0, -2)), s = N.sha256(SAL + c.join());
  if (s[0] !== b[b.length - 2] || s[1] !== b[b.length - 1]) throw new Error('El código no es correcto. Revisá que no falte ni sobre ninguna letra.');
  if (c[0] !== VERSION) throw new Error('El código es de otra versión del curso.');
  const hn = N.sha256(N.normalizar(nombre)); if (hn[0] !== c[1] || hn[1] !== c[2]) throw new Error('El código no corresponde a ese nombre. Escribí tu nombre y apellido igual que la primera vez.');
  const e = N.nuevoEstado(nombre, grupo), L = c[8], mask = c.slice(9, 9 + L), nb = c.slice(9 + L), t0 = new Date().toISOString(); let k = 0;
  base.pasos.forEach((p, i) => { if (mask[i >> 3] >> (i & 7) & 1) { let n = 100; if (CON_NOTA[p.k]) { const q = nb[k >> 1] || 0; n = (k & 1 ? q & 15 : q >> 4) * 10; k++; }
    e.hecho[p.id] = { s: Math.min(100, n), n: 1, x: CON_NOTA[p.k] ? Math.round(N.xpBase(p.k) * Math.min(100, n) / 100) : N.xpBase(p.k), d: t0, r: 1 }; e.ultima = p.id; } });
  const pp = base.pasos[c[3] << 8 | c[4]]; if (pp && pp._l) e.pos = { l: pp._l, i: pp._i };
  const min = c[5] << 8 | c[6]; if (min || c[7]) e.sesiones.push({ id: 'rec-' + t.slice(-12), ini: t0, fin: t0, seg: min * 60, rec: 1, n: c[7] });
  return e;
};

/* ---------- Renglón legible para la planilla del docente ---------- */
N.renglon = (e, curso, ix) => { const r = N.resumen(e, curso, ix), sg = N.siguiente(e, curso, N.CONFIG_BASE), u = e.sesiones[e.sesiones.length - 1]; return { progreso: r.pct, promedio: r.promedio, modulos: r.modAprobados, minutos: Math.round(r.seg / 60), clases: N.clases(e), salidas: N.salidas(e).length, insignias: Object.keys(e.insignias).length, final: e.hecho.final ? e.hecho.final.s : null, donde: sg.m ? `M${sg.m._n + 1} · ${sg.l.t}` : e.hecho.final ? 'Curso completo' : u && e.hecho.diag ? 'Evaluación final' : 'Diagnóstico' }; };

/* ---------- Formatos ---------- */
N.duracion = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
N.fechaLarga = d => new Date(d).toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
N.fechaCorta = d => new Date(d).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit', year: 'numeric' });
N.hora = d => new Date(d).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false });

G.N = N; if (typeof module !== 'undefined' && module.exports) module.exports = N;
})(globalThis);
