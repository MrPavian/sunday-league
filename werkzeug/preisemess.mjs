// Was der Schreibtisch des Präsidenten in Euro je Saison bringt und kostet: node preisemess.mjs <Repo> <Karrieren> [Jahre=2] [Ligen]
// Start und Wochenschnitt der Kasse sind Annahmen (Liga 1: +678 € je Saison, docs/BALANCING-QA-09); Ergebnisse sind gewürfelt.
import { pathToFileURL } from 'node:url';
const [repo, N = '8', J = '2', L = '1,4,8,11'] = process.argv.slice(2);
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), D = await at('career/desk.js'), P = await at('career/president.js'), A = await at('career/assembly.js'), M = await at('career/deskmatters.js');
const { createRng } = await at('core/rng.js');
const FLOW = { 1: [150, 40], 2: [200, 30], 4: [500, 60], 5: [1000, 120], 6: [2000, 200], 8: [4000, 350], 9: [30000, 2000], 11: [3e6, 2e5], 12: [1e7, 5e5] };
const BILL = /Ordnungsgeld|Säumnis|Abschlepp|Verbandsstrafe|Mahngebühr/;
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const KIND = {
  frei: (os) => os.filter((o) => !o.cost), // nur, was nichts kostet
  zufall: (os) => os,
  teuer: (os) => [os.reduce((a, b) => (b.cost > a.cost ? b : a))], // immer das Teuerste, das geht
};
for (const level of L.split(',').map(Number)) for (const [name, pick] of Object.entries(KIND)) {
  const e = { net: [], min: [], mood: [], trust: [], pitch: [], youth: [], off: 0, paid: 0, opts: 0, done: 0, items: 0 };
  for (let n = 0; n < +N; n++) {
    const c = C.createCareer({ seed: 5100 + n * 29, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
    c.level = level; c.cash = FLOW[level][0]; const r = createRng(n * 7 + level); let min = c.cash;
    const hire = () => { if (!c.hired) { const x = P.coachApplicants(c)[r.int(0, 2)], cash = c.cash; if (!P.appointCoach(c, x).ok) { c.cash = 1e6; P.appointCoach(c, x); } c.cash = cash; } };
    hire();
    for (let y = 0; y < +J; y++) {
      let net = 0;
      while (!C.seasonOver(c)) {
        hire(); if (c.board) c.board.fired = null;
        if (!c.week?.breakWeek) {
          if (A.assemblyDue(c)) A.holdAssembly(c, { fee: 0, oath: r.pick(A.oathsFor(c)), vize: 'organisator', jugend: 'herz' });
          D.desk(c).items.forEach((it, i) => { if (it.choice !== null) return; const all = D.optionsOf(c, it), os = all.filter((o) => !o.off); e.items++; e.opts += all.filter((o) => o.cost).length; e.off += all.filter((o) => o.cost && o.off).length;
            const list = os.length ? pick(os) : []; if (list.length && D.eveningsLeft(c)) { const cash = c.cash, o = r.pick(list); D.settle(c, i, o.i); net += c.cash - cash; e.done++; e.paid += !!o.cost; } });
        }
        c.cash += FLOW[level][1]; min = Math.min(min, c.cash);
        if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) { const x = r.next(); f.result = x < 0.4 ? { home: 2, away: 1, goals: [] } : x < 0.6 ? { home: 1, away: 1, goals: [] } : { home: 0, away: 2, goals: [] }; }
        const cash = c.cash; c.ledger = []; C.finishRound(c);
        const bill = c.ledger.filter((l) => BILL.test(l.text)).reduce((x, l) => x + l.amount, 0); // Rechnungen für Liegengebliebenes
        c.cash = cash + bill; net += bill;
        e.mood.push(c.mood ?? 0); if (c.board) e.trust.push(c.board.trust); e.pitch.push(c.platz?.cond ?? c.ground?.cond ?? 0);
      }
      e.youth.push(c.desk?.growth?.youth ?? 0); e.net.push(net); C.nextSeason(c);
    }
    e.min.push(min);
  }
  const f = (v, d = 0) => v.toFixed(d).padStart(8);
  console.log(`Liga ${String(level).padStart(2)} ${name.padEnd(7)} Schreibtisch netto €/Saison ${f(mean(e.net))}  (von ${f(Math.min(...e.net))} bis ${f(Math.max(...e.net))}) | Stimmung ${mean(e.mood).toFixed(2)} Rückhalt ${f(mean(e.trust))} Platz ${mean(e.pitch).toFixed(2)} Jugend ${mean(e.youth).toFixed(3)} | zu teuer ${(100 * e.off / Math.max(1, e.opts)).toFixed(0)} % der Bezahlwege, bezahlt ${(100 * e.paid / Math.max(1, e.done)).toFixed(0)} % | Anliegen/Saison ${(e.items / e.net.length).toFixed(1)}`);
}
