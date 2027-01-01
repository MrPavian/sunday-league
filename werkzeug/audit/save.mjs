// Spielstände: Was passiert bei einem nicht lesbaren Stand, vollem Speicher, fremden Inhalten?
const R = process.argv[2];
const store = (limit = Infinity) => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem(k, v) { const s = [...m].reduce((a, [kk, x]) => a + (kk === k ? 0 : x.length), 0); if (s + v.length > limit) { const e = new Error('QuotaExceededError'); throw e; } m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; };
const c0 = await import(R + '/src/career/career.js');
const { createCareer, saveCareer, loadCareer, slotSummaries, startWeek } = c0;
const mk = (seed) => createCareer({ seed, coach: null });
// 1. Stand, dessen Umwandlung wirft
let s = store(); globalThis.localStorage = s;
const a = mk(11); a.season = 7; console.log('gespeichert', saveCareer(a, s, 1), (s.m.get('sunday-league:career').length / 1024).toFixed(0), 'KB');
const broken = JSON.parse(s.m.get('sunday-league:career'));
for (const [name, f] of [['clubs ohne eigenen Verein', (c) => c.clubs.forEach((x) => delete x.human)], ['players fehlt', (c) => delete c.players], ['fixtures fehlt', (c) => delete c.fixtures], ['week = Zahl', (c) => (c.week = 5)], ['finances = null', (c) => (c.finances = null)], ['eine Spieler-Nummer unbekannt', (c) => (c.clubs.find((x) => x.human).squad.push(999999))], ['version 99', (c) => (c.version = 99)], ['abgeschnitten', null]]) {
  const c = structuredClone(broken); let raw; if (f) { f(c); raw = JSON.stringify(c); } else raw = JSON.stringify(c).slice(0, -500);
  s.m.set('sunday-league:career', raw);
  let r; try { const l = loadCareer(s, 1); r = l ? 'geladen' : 'null'; if (l) { try { startWeek(l); r += ', neue Woche ok'; } catch (e) { r += ', neue Woche WIRFT: ' + e.message.slice(0, 80); } } } catch (e) { r = 'wirft ' + e.message; }
  let sum; try { sum = JSON.stringify(slotSummaries(s)[0]).slice(0, 110); } catch (e) { sum = 'slotSummaries WIRFT: ' + e.message; }
  console.log(name.padEnd(32), '→', r.padEnd(60), '|', sum);
}
// 2. neue Karriere über den nicht lesbaren Stand
s.m.set('sunday-league:career:backup', 'SICHERUNG');
const b = mk(12); console.log('neue Karriere gespeichert', saveCareer(b, s, 1), '| alter Stand noch da:', s.m.get('sunday-league:career').includes('"seed":11'), '| Sicherung noch da:', s.m.has('sunday-league:career:backup'));
// 3. Speicher voll
const t = store(JSON.stringify(a).length + 4000); console.log('voller Speicher: Platz 1', saveCareer(a, t, 1), 'Platz 2', saveCareer(b, t, 2), '(Rückgabe wird nirgends ausgewertet)');
