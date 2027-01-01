// Lädt jeden gefundenen alten Spielstand wie das Spiel und prüft, ob der Textfilter etwas daran ändert
import { readFileSync } from 'node:fs';
const { loadCareer, slotSummaries } = await import(process.argv[2] + '/src/career/career.js'); const { cleanTexts } = await import(process.argv[2] + '/src/career/clean.js');
let ok = 0, n = 0; const bad = [];
for (const f of readFileSync(process.argv[3], 'utf8').trim().split('\n')) {
  let c; try { c = JSON.parse(readFileSync(f, 'utf8')); } catch { continue; } c = c?.career ?? c; if (!Array.isArray(c?.clubs) || c.version === undefined) continue; n++;
  const raw = JSON.stringify(c); const m = new Map([['sunday-league:career', raw]]); const s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  const same = JSON.stringify(cleanTexts(JSON.parse(raw))) === raw; const sum = slotSummaries(s)[0]; const l = loadCareer(s, 1);
  if (same && l && !sum.damaged && sum.club) ok++; else bad.push([f.split('/').slice(-2).join('/'), 'gleich', same, 'lädt', !!l, 'Übersicht', !sum.damaged]);
}
console.log('Spielstände', n, 'in Ordnung', ok); bad.slice(0, 20).forEach((b) => console.log(...b));
