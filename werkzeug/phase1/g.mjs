// Fehlersuche: Was scheitert mit einem beschädigten Kader, im Vereinsheim und danach?
const R = process.argv[2]; const C = await import(R + '/src/career/career.js'); const { runFixtures } = await import(R + '/src/career/bgsim.js');
for (const [name, hurt] of [['squad null', (x) => (x.squad = null)], ['squad leer', (x) => (x.squad = [])], ['Spieler ohne Werte', (x) => (x.squad = x.squad.map((p) => ({ ...p, attrs: undefined, stats: undefined })))], ['ein Spieler null', (x) => (x.squad[3] = null)]]) {
  const c = C.createCareer({ seed: 7 }); C.startWeek(c); const me = C.humanClub(c).id; const f = C.currentFixtures(c).find((x) => x.home !== me && x.away !== me); hurt(c.clubs.find((x) => x.id === f.home));
  const raw = JSON.stringify(c); const m = new Map([['sunday-league:career', raw]]); const s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  const step = async (n, fn) => { try { const r = await fn(); console.log(`${name}: ${n} ok`); return r; } catch (e) { console.log(`${name}: ${n} → ${e.message} @ ${e.stack.split('\n')[1].trim().replace(R, '').slice(0, 90)}`); } };
  const l = await step('laden', () => C.loadCareer(s, 1)); if (!l) { console.log('  nicht geladen'); continue; }
  let n = 0; await step('Spieltag', () => runFixtures(l, C.currentFixtures(l).filter((x) => !x.result), { duration: 20, onFail: () => n++ })); console.log('  ausgefallen', n);
  await step('finishRound', () => C.finishRound(l)); await step('startWeek', () => C.startWeek(l));
}
