/* Genera assets/js/mapas.js a partir de Natural Earth (dominio público).
   Solo hace falta volver a correrlo si se quiere cambiar un mapa:
     npm i world-atlas topojson-client topojson-server topojson-simplify i18n-iso-countries
     node herramientas/construir-mapas.mjs                                           */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const req = createRequire(path.join(process.env.MODULOS || process.cwd(), 'x.js')), RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { feature } = req('topojson-client'), { topology } = req('topojson-server'), { presimplify, simplify } = req('topojson-simplify'), iso = req('i18n-iso-countries'); iso.registerLocale(req('i18n-iso-countries/langs/es.json'));
const NOM = { 840: 'Estados Unidos', 826: 'Reino Unido', 643: 'Rusia', 156: 'China', 410: 'Corea del Sur', 408: 'Corea del Norte', 158: 'Taiwán', 364: 'Irán', 760: 'Siria', 418: 'Laos', 704: 'Vietnam', 862: 'Venezuela', '068': 'Bolivia', 238: 'Islas Malvinas', 203: 'Chequia', 528: 'Países Bajos', 180: 'R. D. del Congo', 178: 'Congo', 376: 'Israel', 275: 'Palestina', 498: 'Moldavia', 807: 'Macedonia del Norte' };
/* anillos que cruzan el antimeridiano (Rusia, Fiyi): se continúan hacia el este */
const seguir = an => an.some(([x], i) => i && Math.abs(x - an[i - 1][0]) > 180) ? an.map(([x, y]) => [x < 0 ? x + 360 : x, y]) : an;
const recortar = (geo, C) => { const ps = (geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates).map(p => p.map(seguir)).filter(p => p[0].some(([x, y]) => x >= C.o && x <= C.e && y >= C.s && y <= C.n)); return ps; };
const armar = (fc, C, { id, nom, min = 0 }) => { const cos = Math.cos((C.n + C.s) / 2 * Math.PI / 180), ky = 1000 / Math.max((C.e - C.o) * cos, C.n - C.s), kx = ky * cos, P = ([x, y]) => [(x - C.o) * kx, (C.n - y) * ky], reg = {};
  for (const f of fc.features) { const k = id(f); if (!k) continue; let d = ''; for (const p of recortar(f.geometry, C)) for (const [q, an] of p.entries()) { const pts = an.map(P), xs = pts.map(a => a[0]), ys = pts.map(a => a[1]); if (Math.max(...xs) - Math.min(...xs) < min && Math.max(...ys) - Math.min(...ys) < min && (q || p.length + d.length)) continue; let ult = ''; const s = pts.map(([x, y]) => x.toFixed(1).replace(/\.0$/, '') + ' ' + y.toFixed(1).replace(/\.0$/, '')).filter(t => t !== ult && (ult = t, true)); if (s.length > 3) d += 'M' + s.slice(0, -1).join('L') + 'Z'; } if (d) reg[k] = { n: nom(f), d }; }
  return { w: Math.round((C.e - C.o) * kx), h: Math.round((C.n - C.s) * ky), lon: C.o, lat: C.n, kx: +kx.toFixed(4), ky: +ky.toFixed(4), reg }; };
const mundo = req('world-atlas/countries-50m.json'), fino = req('world-atlas/countries-10m.json');
const paises = (t, peso) => { const s = simplify(presimplify(t), peso); return feature(s, s.objects.countries); };
const idP = f => f.id && f.id !== '010' ? String(f.id).padStart(3, '0') : null, nomP = f => NOM[f.id] || iso.getName(String(f.id).padStart(3, '0'), 'es') || f.properties.name;
const uy = topology({ d: JSON.parse(fs.readFileSync(path.join(RAIZ, 'herramientas/uruguay-departamentos.json'), 'utf8')) }, 1e5), us = simplify(presimplify(uy), 4e-6), dep = feature(us, us.objects.d);
const CU = { o: -58.7, e: -52.9, n: -29.9, s: -35.2 };
const MAPAS = {};
MAPAS.uruguay = { t: 'Uruguay y sus departamentos', ...armar(dep, CU, { id: f => f.properties.id.slice(3), nom: f => f.properties.n }) };
{ const vec = paises(fino, 1e-4); vec.features = vec.features.filter(f => ['032', '076'].includes(f.id)); const cl = { ...CU, o: CU.o - 6, e: CU.e + 6, n: CU.n + 6, s: CU.s - 6 }, M = MAPAS.uruguay; MAPAS.uruguay.fondo = vec.features.map(f => recortar(f.geometry, cl).map(p => 'M' + p[0].map(([x, y]) => [Math.max(-300, Math.min(1300, (x - M.lon) * M.kx)), Math.max(-300, Math.min(1300, (M.lat - y) * M.ky))].map(v => v.toFixed(0)).join(' ')).filter((t, i, a) => t !== a[i - 1]).join('L') + 'Z').join('')).join(''); }
MAPAS.latinoamerica = { t: 'América Latina y el Caribe', ...armar(paises(mundo, .02), { o: -118, e: -33, n: 33, s: -56 }, { id: f => ['840', '124'].includes(f.id) ? null : idP(f), nom: nomP, min: 3 }) };
MAPAS.europa = { t: 'Europa', ...armar(paises(mundo, .008), { o: -11, e: 45, n: 66, s: 34 }, { id: f => ['012', '788', '504', '434', '818'].includes(f.id) ? null : idP(f), nom: nomP, min: 3 }) };
MAPAS.mundo = { t: 'El mundo', ...armar(paises(mundo, .12), { o: -170, e: 180, n: 78, s: -56 }, { id: idP, nom: nomP, min: 3 }) };
/* silueta para la portada: contorno del país dentro de la «hoja» del dibujo */
{ const f = paises(fino, 2e-3).features.find(x => x.id === '858'), an = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates.sort((a, b) => b[0].length - a[0].length)[0][0], cos = Math.cos(32.5 * Math.PI / 180), k = 52; MAPAS.silueta = 'M' + an.map(([x, y]) => ((x + 58.5) * cos * k + 105).toFixed(0) + ' ' + ((-30.05 - y) * k + 62).toFixed(0)).join('L') + 'Z'; }
const js = '/* Mapas generados con herramientas/construir-mapas.mjs · Datos: Natural Earth (dominio público) */\nglobalThis.MAPAS=' + JSON.stringify(MAPAS) + ';\n'; fs.writeFileSync(path.join(RAIZ, 'assets/js/mapas.js'), js);
for (const [k, m] of Object.entries(MAPAS)) if (m.reg) console.log(k, m.w + '×' + m.h, Object.keys(m.reg).length, 'territorios', Math.round(JSON.stringify(m).length / 1024) + ' KB');
