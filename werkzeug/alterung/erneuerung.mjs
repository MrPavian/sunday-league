// erneuerung.mjs <Verzeichnis> <Startwert> <Saisons> [Stand.json]: Karriere im Zeitraffer (Ergebnisse gesetzt, Rest echt) und je Saison prüfen:
// Alter der Gegner, freie Talente, Stärke der Gegner, bekannte Personen bleiben dieselben, keiner doppelt, Speichern/Laden gleich, Rechenzeit.
import { readFileSync } from 'node:fs';
const [dir, seed, N, ab] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`);
const C = await I('career/career.js'), { resolveEvent } = await I('career/events.js'), OB = await I('career/oldboys.js'), T = await I('career/training.js'), { createRng } = await I('core/rng.js');
const rng = createRng(+seed), fehler = [];
let c = ab ? C.importCareer(readFileSync(ab, 'utf8')) : C.createCareer({ seed: +seed });
const F = (wo, f) => { try { return f(); } catch (e) { fehler.push(`S${c.season}/${c.round} ${wo}: ${e.message} ${(e.stack ?? '').split('\n')[1]?.trim()}`); } };
const pool = C.getPool().everyone(), med = (l) => { l.sort((a, b) => a - b); return l.length ? [l[0], l[l.length >> 1], l.at(-1)] : []; };
// Wo stehen Pool-Nummern, die eine Person meinen? Alles außer Gegnern, Nachbarn, Gästen und reinen Rechentabellen.
const EGAL = /^\.(clubs|players|proNiv|gens|pokale|cups|relegation|nemesis|nemesisSaid|joinedFrom|bundGames|an|founded|natQuali|natHistory|reviews|achievements|sponsors|ledger|cash|seed|platz|saga\.platz|coach\.privat|meetings|history|fixtures|trophies|transfers\.neighbors|oldBoys\.league|flags\.stars|week\.(weather|availability|fixtures|opp)|natLeague|bigLog|offers|eventLog|leagues|deductions|awards|friends|finances|jugend|youthTeams|u19|academy|women|reserve)\b/;
const NUM = /(idx|\.from|\.to|\.a|\.b|\.s|captain|prospects\[\]|squad\[\]|\{\})$/;
const bekannt = (o, path = '', out = new Map()) => {
  const nimm = (v, p) => Number.isInteger(v) && v >= 0 && v < 25000 && !EGAL.test(p) && NUM.test(p) && out.set(v, p);
  if (typeof o === 'number') nimm(o, path);
  else if (Array.isArray(o)) o.forEach((x) => bekannt(x, path + '[]', out));
  else if (o && typeof o === 'object') { const ks = Object.keys(o), num = ks.length && ks.every((k) => /^\d+$/.test(k)); for (const k of ks) { if (num) nimm(+k, path + '{}'); bekannt(o[k], num ? path + '.#' : `${path}.${k}`, out); } }
  return out;
};
const wer = (i) => { const p = C.playerOf(c, i); return `${p.name}|${p.position}`; };
let falsch = 0, dauer = [];
for (let n = 0; n < +N; ) {
  if (C.seasonOver(c)) {
    const vor = bekannt(c); for (const i of C.humanClub(c).squad) if (i < 25000) vor.set(i, 'eigener Kader');
    const alt = new Map([...vor.keys()].map((i) => [i, [wer(i), C.playerOf(c, i).age]]));
    const t0 = performance.now(); F('nextSeason', () => C.nextSeason(c)); dauer.push(performance.now() - t0); n++;
    const nach = bekannt(c); for (const i of C.humanClub(c).squad) if (i < 25000) nach.set(i, 'eigener Kader');
    for (const [i, [name, age]] of alt) if (nach.has(i) && (wer(i) !== name || C.playerOf(c, i).age !== age + 1)) { if (falsch++ < 6) console.log('  ANDERE PERSON', i, name, age, '→', wer(i), C.playerOf(c, i).age, 'vorher', vor.get(i), 'jetzt', nach.get(i)); }
    const ki = c.clubs.filter((x) => !x.human), P = ki.flatMap((x) => x.squad.map((i) => C.playerOf(c, i))), alle = c.clubs.flatMap((x) => x.squad);
    const taken = C.takenIndices(c), frei = pool.filter((p) => !taken.has(p.poolIndex) && C.niveauFits(c, p.poolIndex)).map((p) => C.playerOf(c, p.poolIndex));
    const kopie = C.importCareer(C.exportCareer ? C.exportCareer(c) : JSON.stringify(c)); const gleich = alle.every((i) => JSON.stringify(C.playerOf(c, i)) === JSON.stringify(C.playerOf(kopie, i)));
    const namen = ki.reduce((a, x) => a + x.squad.length - new Set(x.squad.map((i) => C.playerOf(c, i).name)).size, 0);
    if (process.env.ALLE || n <= 3 || n % 5 === 0 || n === +N) console.log(`S${c.season} L${c.level} Gegner Alter ${med(P.map((p) => p.age)).join('/')} Stärke ${(P.reduce((a, p) => a + p.rating, 0) / P.length).toFixed(1)}  ich ${med(C.humanClub(c).squad.map((i) => C.playerOf(c, i).age)).join('/')} (${C.humanClub(c).squad.length})  frei: bis 18 ${frei.filter((p) => p.age <= 18).length}, Mitte ${med(frei.map((p) => p.age))[1]}  doppelt ${alle.length - new Set(alle).size}/${namen}  laden ${gleich ? 'gleich' : 'ANDERS'}  gens ${Object.keys(c.gens ?? {}).length}  Alte Herren ${c.oldBoys?.squad?.length ?? '-'}`);
    if (!gleich) falsch++;
    continue;
  }
  const e = c.week?.event; if (e && e.choice === null) F('Ereignis ' + e.id, () => resolveEvent(c, rng.int(0, e.options.length - 1)));
  F('Gerüchte', () => (c.week?.rumors ?? []).forEach((r, i) => { if (r.status === 'open' && C.humanClub(c).squad.length < C.maxSquad(c)) { C.scoutRumor(c, i); C.recruit(c, i); } }));
  F('Spanne', () => { for (const r of c.week?.rumors ?? []) { const x = C.playerOf(c, r.idx).rating; if (r.status === 'open' && !r.scouted && r.season === c.season && (x < r.range[0] || x > r.range[1])) throw new Error(`Gerücht ${r.range} echt ${x}`); } });
  if (process.env.OH && c.season >= 3 && !OB.founded(c)) F('Alte Herren', () => OB.foundCheck(c).ok && OB.found(c));
  if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) if (!f.result) { const h = C.clubById(c, f.home).human, a = C.clubById(c, f.away).human, q = () => rng.int(0, 3); const win = rng.chance(0.75); f.result = h ? { home: win ? 3 : 0, away: 1 } : a ? { home: 1, away: win ? 3 : 0 } : { home: q(), away: q() }; }
  F('finishRound', () => C.finishRound(c));
}
console.log(`Startwert ${seed}: andere Person ${falsch}, Fehler ${fehler.length}`, [...new Set(fehler)].slice(0, 5), `Saisonwechsel im Mittel ${(dauer.reduce((a, b) => a + b, 0) / dauer.length).toFixed(0)} ms, längster ${Math.max(...dauer).toFixed(0)}`, 'frühere Ehemalige', c.formersPast?.length ?? 0, 'Angstgegner früher', c.nemesisPast ?? '-');
