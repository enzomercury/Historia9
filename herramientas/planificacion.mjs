/* Arma las tablas de la planificación (distribución anual y módulos) a partir de los contenidos ya construidos.
   Uso: node herramientas/planificacion.mjs   → imprime Markdown */
import fs from 'node:fs'; import vm from 'node:vm';
const raiz = new URL('..', import.meta.url).pathname, c = { atob, TextDecoder, Uint8Array }; c.globalThis = c; vm.createContext(c);
vm.runInContext(fs.readFileSync(raiz + 'assets/js/contenido.js', 'utf8'), c); const B = vm.runInContext('CURSO_BASE', c);
const suma = (m, opc) => m.lecciones.reduce((a, l) => a + l.pasos.reduce((x, p) => x + (!!p.opc === opc ? p.min || 0 : 0), 0), 0), min = m => suma(m, false), extra = m => suma(m, true);
/* Semanas de 2027: del lunes 1/3 al viernes 26/11, sin Turismo, vacaciones de julio ni de primavera. */
const fuera = ['2027-03-22', '2027-06-28', '2027-09-20'], sem = []; for (let d = new Date('2027-03-01T12:00Z'); d < new Date('2027-11-27'); d.setUTCDate(d.getUTCDate() + 7)) { const i = d.toISOString().slice(0, 10); if (!fuera.includes(i)) sem.push(new Date(d)); }
const f = (d, m = 0) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + m); return `${x.getUTCDate()}/${x.getUTCMonth() + 1}`; };
const largo = { m1: 2, m2: 3, m3: 3, m4: 3, m5: 2, m6: 3, m7: 2, m8: 3, m9: 2, m10: 3, m11: 3, m12: 3, m13: 2 }; let k = 0; const toma = n => { const a = sem.slice(k, k + n); k += n; return `${f(a[0])} al ${f(a[a.length - 1], 4)}`; };
const fila = (...x) => console.log('| ' + x.join(' | ') + ' |');
fila('Semanas', 'Fechas 2027', 'Tramo', 'Trabajo en la plataforma'); fila('---', '---', '---', '---'); fila(1, toma(1), 'Presentación y evaluación diagnóstica', `${B.diag.min} min`);
let n = 2; for (const m of B.modulos) { const l = largo[m.id]; fila(l > 1 ? `${n} a ${n + l - 1}` : n, toma(l), `**Módulo ${m.id.slice(1)}.** ${m.t}`, `${min(m)} min · ${Math.ceil(min(m) / 45)} sesiones${extra(m) ? ` (+${extra(m)} min optativos)` : ''}`); n += l; }
fila(n, toma(1), 'Presentación de proyectos y evaluación final', `${B.final.min} min`); console.error('semanas usadas', k, 'de', sem.length);
console.log('\n<!-- módulos -->\n'); for (const m of B.modulos) { console.log(`### Módulo ${m.id.slice(1)}. ${m.t}\n\n- **Programa:** ${m.cur.replace(/^\w+ \| /, x => x.startsWith('ofi') ? '(oficial) ' : '(complementario) ')}\n- **Competencias específicas:** ${m.ce}\n- **Criterios de logro:** ${m.cl}\n- **Preguntas problema:** ${m.pre.join(' ')}`);
  for (const l of m.lecciones) console.log(l.ex ? `- **Evaluación del módulo.** ${l.pasos.map(p => p.qs ? p.qs.length + ' preguntas' : p.t).join(', ')}.` : `- **${l.t}.** ${l.obj.join(' ')}`); console.log(''); }
