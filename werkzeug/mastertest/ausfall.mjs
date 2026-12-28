// ausfall.mjs <Baum> <Stand.json> <Wochen>: spielt eine Karriere weiter und zählt je Spieltag, warum eigene Spieler fehlen (verletzt, gesperrt, weg, abgesagt).
import fs from 'node:fs';
const [dir, stand, W] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`);
const C = await I('career/career.js'), { resolveEvent } = await I('career/events.js');
let c = JSON.parse(fs.readFileSync(stand, 'utf8')); c = c.career ?? c; const z = { spieler: 0, verletzt: 0, gesperrt: 0, weg: 0, abgesagt: 0, wochen: 0 };
for (let i = 0; i < +W * 2 && z.wochen < +W; i++) {
  if (C.seasonOver(c)) { C.nextSeason(c); continue; }
  if (!c.week) C.startWeek(c);
  if (!c.week.breakWeek && !c.week.cupWeek && !c.week.relegation) { z.wochen++; for (const p of C.humanClub(c).squad) { const r = c.players[p]; z.spieler++; if (c.week.availability[p] !== 'no') continue; if (r.ban?.games > 0 || C.isBanned?.(c, p)) z.gesperrt++; else if (r.injuryWeeks > 0) z.verletzt++; else if (r.awayWeeks > 0) z.weg++; else z.abgesagt++; } }
  const e = c.week.event; if (e && e.choice === null) resolveEvent(c, i % e.options.length);
  if (!c.week.breakWeek) for (const x of C.currentFixtures(c)) { if (x.result) continue; const h = C.humanClub(c).id, own = x.home === h || x.away === h, q = C.prepareMatch(c, x, own ? {} : { duration: 20 }); C.simulateSync(q); C.recordResult(c, x, q); }
  C.finishRound(c);
}
console.log(stand.split('/').pop(), JSON.stringify(z), Object.entries(z).filter(([k]) => !['spieler', 'wochen'].includes(k)).map(([k, v]) => `${k} ${(100 * v / z.spieler).toFixed(1)} %`).join(' · '));
