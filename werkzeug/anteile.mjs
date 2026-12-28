// anteile.mjs <map-Datei> <js-Datei>: Größe je Quelldatei-Gruppe in der gebauten Hauptdatei (aus der Quellkarte gezählt).
import { readFileSync } from 'node:fs';
const [mf, jf] = process.argv.slice(2), map = JSON.parse(readFileSync(mf)), lines = readFileSync(jf, 'utf8').split('\n');
const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', D = Object.fromEntries([...B].map((c, i) => [c, i])), size = new Float64Array(map.sources.length);
let src = 0;
map.mappings.split(';').forEach((l, li) => { let col = 0, prev = 0, ps = -1; for (const seg of l.split(',')) { if (!seg) continue; const v = []; let n = 0, s = 0; for (const c of seg) { const d = D[c]; n |= (d & 31) << s; if (d & 32) s += 5; else { v.push(n & 1 ? -(n >> 1) : n >> 1); n = s = 0; } } col += v[0]; if (ps >= 0) size[ps] += col - prev; prev = col; if (v.length > 1) src += v[1], ps = src; else ps = -1; } if (ps >= 0) size[ps] += lines[li].length - prev; });
const g = {}; map.sources.forEach((s, i) => { const k = s.includes('node_modules') ? s.replace(/.*node_modules\/((@[^/]+\/)?[^/]+).*/, '$1') : s.replace(/.*\/src\//, 'src/').split('/').slice(0, 2).join('/'); (g[k] ??= [0, []])[0] += size[i]; g[k][1].push([Math.round(size[i] / 1024), s.split('/').at(-1)]); });
for (const [k, [n, f]] of Object.entries(g).sort((a, b) => b[1][0] - a[1][0]).slice(0, 14)) console.log(`${Math.round(n / 1024)} KB`.padStart(9), k, ' ', f.sort((a, b) => b[0] - a[0]).slice(0, 6).map((x) => `${x[1]} ${x[0]}`).join(', '));
