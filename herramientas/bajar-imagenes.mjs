/* Baja a assets/img/ las imágenes de contenido/imagenes.json que falten (Wikimedia Commons, 1280 px de ancho).
   Uso: node herramientas/bajar-imagenes.mjs
   Pide de a una y con pausa. Si Wikimedia avisa que hay demasiados pedidos (429), espera lo que indique. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createHash } from 'node:crypto'; import { spawnSync } from 'node:child_process';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), I = JSON.parse(fs.readFileSync(path.join(R, 'contenido/imagenes.json'), 'utf8')), D = path.join(R, 'assets/img'); fs.mkdirSync(D, { recursive: true });
const dormir = s => new Promise(r => setTimeout(r, s * 1000)), hay = id => fs.readdirSync(D).some(f => f.replace(/\.\w+$/, '') === id);
const pedir = (u, a) => { const r = spawnSync('curl', ['-sS', '--max-time', '60', '-A', 'CursoHistoria/1.0 (material educativo)', '-o', a, '-D', '-', u], { encoding: 'utf8' }), c = [...r.stdout.matchAll(/^HTTP\/\S+ (\d+)/gm)].pop(); return { c: c ? +c[1] : 0, e: +(r.stdout.match(/^retry-after: (\d+)/im) || [])[1] || 0 }; };
for (const [id, v] of Object.entries(I)) { if (!v.archivo || hay(id)) continue;
  const n = v.archivo.replace(/ /g, '_'), h = createHash('md5').update(n).digest('hex'), q = `${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(n)}`, B = 'https://upload.wikimedia.org/wikipedia/commons/', x = n.split('.').pop().toLowerCase(), tif = /^tiff?$/.test(x), ext = tif ? 'jpg' : x === 'svg' ? 'png' : x.replace('jpeg', 'jpg');
  const via = [`${B}thumb/${q}/${tif ? 'lossy-page1-' : ''}1280px-${encodeURIComponent(n)}${tif ? '.jpg' : x === 'svg' ? '.png' : ''}`, ...(tif ? [] : [B + q])], tmp = path.join(D, '.tmp'); let ok = false, r, vueltas = 0;
  for (let i = 0; i < via.length && !ok;) { r = pedir(via[i], tmp); if (r.c === 200) ok = true; else if ((r.c === 429 || !r.c) && vueltas++ < 6) await dormir(Math.max(r.e, 60) + 5); else i++; if (!ok) await dormir(4); }
  if (ok) { fs.renameSync(tmp, path.join(D, `${id}.${ext}`)); console.log('✓', id, Math.round(fs.statSync(path.join(D, `${id}.${ext}`)).size / 1024) + ' kB'); } else { fs.rmSync(tmp, { force: true }); console.log('✗', id, r.c); } await dormir(8); }
console.log('listo');
