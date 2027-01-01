// ziehen.mjs <Repo>: Wie oft klappt ein Auslosungsdurchgang? je Wettbewerb, mit und ohne Ländergrenze
import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.argv[2]}/src/${p}`));
const C = await at('career/career.js'), E = await at('career/europa.js'), K = await at('career/eurocoef.js'), { createRng } = await at('core/rng.js');
for (const kind of ['eu1', 'eu2', 'eu3']) { 
  const fields = []; K.COEF.on = true; K.COEF.rivals = Infinity;
  for (let k = 0; k < 4; k++) { const c = C.createCareer({ seed: 500 + k * 7 }); c.level = 12; c.euroQual = { season: c.season, kind, domestic: { eu1: [], eu2: [], eu3: [] } }; c.pokale = {}; try { fields.push(E.startEuro(c).field); } catch { console.log(kind, 'scheitert ohne Ländergrenze', k); } }
  for (const rivals of [Infinity, 3, 2]) { const t = performance.now(); let ok = 0, tot = 0; for (const f of fields) { tot++; try { const r = createRng(99); E.drawLeaguePhase(f, f.map((x) => x.pot), r, { matchdays: kind === 'eu3' ? 6 : 8, rivals, tries: 150 }); ok++; } catch {} } console.log(kind, 'Ländergrenze', rivals, `${ok}/${tot}`, `${((performance.now() - t) / tot).toFixed(0)} ms je Auslosung`); }
  const f = fields[0]; if (f) { const n = {}; f.forEach((x) => (n[x.country] = (n[x.country] ?? 0) + 1)); console.log('  Länder', Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x.join(' ')).join(', ')); }
}
