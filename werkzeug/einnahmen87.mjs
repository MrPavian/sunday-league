// einnahmen87.mjs <Repo> <Ligen> [Karrieren=6]: Einnahmen und Ausgaben einer Saison je Liga (Trainer, 40 % Siege, ohne eigene Entscheidungen), ROADMAP 87
import { pathToFileURL } from 'node:url';
const [repo, L = '1,2,4,6', N = '6'] = process.argv.slice(2); const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'); const { createRng } = await at('core/rng.js'); const S = await at('career/sponsors.js');
for (const level of L.split(',').map(Number)) {
  const sum = {}; let inn = 0, out = 0, end = 0;
  for (let n = 0; n < +N; n++) {
    const c = C.createCareer({ seed: 900 + n * 31 }); c.level = level; const r = createRng(n + 5); const start = c.cash; let seen = new Set(c.ledger);
    const take = () => { for (const e of c.ledger) if (!seen.has(e)) { seen.add(e); const k = e.text.replace(/[„“"].*$/, '').replace(/\d+/g, '#').split(/[:(,]/)[0].trim().slice(0, 34); sum[k] = (sum[k] ?? 0) + e.amount; if (e.amount > 0) inn += e.amount; else out += e.amount; } };
    while (!C.seasonOver(c)) {
      const offer = c.week?.sponsorOffer ?? c.sponsorOffers?.[0]; if (offer && S.acceptSponsor) try { S.acceptSponsor(c, offer.id ?? 0); } catch { /* egal */ }
      if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) { const x = r.next(); f.result = x < 0.4 ? { home: 2, away: 1, goals: [] } : x < 0.6 ? { home: 1, away: 1, goals: [] } : { home: 0, away: 2, goals: [] }; }
      C.finishRound(c); take();
    }
    C.nextSeason(c); take(); end += c.cash - start;
  }
  const top = (s) => Object.entries(sum).filter(([, v]) => Math.sign(v) === s).sort((a, b) => s * (b[1] - a[1])).slice(0, 7).map(([k, v]) => `${k} ${Math.round(v / N)}`).join(' | ');
  console.log(`Liga ${level}: ein ${Math.round(inn / N)} aus ${Math.round(out / N)} bleibt ${Math.round(end / N)}\n  + ${top(1)}\n  − ${top(-1)}`);
}
