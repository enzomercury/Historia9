/* Baja a assets/img/ las imágenes de contenido/imagenes.json (Wikimedia Commons, 1280 px de ancho) y anota medidas.
   Uso: node herramientas/bajar-imagenes.mjs [--todas]   (sin --todas, solo las que faltan) */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), F = path.join(R, 'contenido/imagenes.json'), D = path.join(R, 'assets/img'), I = JSON.parse(fs.readFileSync(F, 'utf8')); fs.mkdirSync(D, { recursive: true });
const curl = (...a) => execFileSync('curl', ['-sSL', '--fail', '--max-time', '40', '--retry', '3', '--retry-all-errors', '-A', 'CursoHistoria/1.0 (material educativo)', ...a], { maxBuffer: 1 << 26 });
const hay = id => fs.readdirSync(D).find(f => f.replace(/\.\w+$/, '') === id), limpio = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').replace(/\s+/g, ' ').trim();
for (const [id, v] of Object.entries(I)) { if (!v.archivo || (hay(id) && !process.argv.includes('--todas'))) continue;
  try { const j = JSON.parse(curl('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&titles=' + encodeURIComponent('File:' + v.archivo))), q = Object.values(j.query.pages)[0], x = q.imageinfo && q.imageinfo[0]; if (!x) { console.log('✗', id, 'no existe en Commons'); continue; }
    const m = x.extmetadata || {}, u = x.thumburl || x.url, ext = (u.split('?')[0].match(/\.(jpe?g|png|webp)$/i) || [, 'jpg'])[1].toLowerCase().replace('jpeg', 'jpg'); fs.writeFileSync(path.join(D, `${id}.${ext}`), curl(u)); v.w = x.thumbwidth || x.width; v.h = x.thumbheight || x.height;
    console.log('✓', id, `${v.w}×${v.h}`, Math.round(fs.statSync(path.join(D, `${id}.${ext}`)).size / 1024) + ' kB', '|', limpio((m.Artist || {}).value).slice(0, 90), '|', limpio((m.DateTimeOriginal || {}).value).slice(0, 40), '|', (m.LicenseShortName || {}).value, '|', limpio((m.ImageDescription || {}).value).slice(0, 220)); } catch (e) { console.log('✗', id, String(e.message).split('\n')[0]); } }
fs.writeFileSync(F, JSON.stringify(I, null, 1));
