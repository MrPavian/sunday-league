// etat87.mjs <Repo> <Ligen> [Karrieren=4] [Saisons=1] [Start-Ausbauten=]: Geldfluss einer aktiv gespielten Saison je Liga und Posten (ROADMAP 87).
// Aktiv: Sponsoren annehmen, Platz pflegen, Ereignisse beantworten, Sommerturnier, Vereinsfest. Nichts bauen. --beitrag: Beitrag bleibt normal. Eigene Spiele kurz simuliert, Ergebnis gewürfelt (40/20/40 %).
import { pathToFileURL } from 'node:url';
const [repo, L = '1,2,3', N = '4', J = '1', B = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--')); const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), S = await at('career/sponsors.js'), F = await at('career/festival.js'), T = await at('career/tournament.js'), E = await at('career/events.js'), P = await at('career/platz.js'), CC = await at('career/clubchange.js'), PY = await at('career/pyramid.js'); const { createRng } = await at('core/rng.js');
const CAT = [['ausbildung', /Ausbildungsentsch/], ['theke', /Getränke|Catering \(/], ['eintritt', /Eintritt|Dauerkarte/], ['fanshop', /Fanshop/], ['beiträge', /Mitgliedsbeitr/], ['strafen', /Strafen eing/], ['sponsoren', /\((Trikot|Ärmel|Bande|Ball)|Sponsor|Bonus/], ['prämien', /Prämie/], ['zuschuss', /Zuschuss|Förder|Gemeinde/], ['spielbetrieb', /^Spielbetrieb|Trainingsbetrieb|Verbandsabgabe/], ['spieler', /Fahrgeld|Aufwandsent|Gehälter/], ['schiri', /Schiri-Geb/], ['pacht', /Platzmiete|Pacht/], ['fahrt', /Auswärtsfahrt/], ['trainer', /Trainer\b|Lohn/], ['nebenkosten', /Nebenkosten/], ['tv', /Fernsehgeld|Vermarktung/], ['platzpflege', /Platzpflege|Kreide|Mähen|Nachsäen/]];
const cat = (t) => CAT.find(([, r]) => r.test(t))?.[0] ?? 'sonst';
for (const level of L.split(',').map(Number)) {
  let weeks = 0, kader = 0; const sum = {}, rest = {}; let inn = 0, out = 0;
  const yr = +N * +J;
  for (let n = 0; n < +N; n++) {
    let c = C.createCareer({ seed: 900 + n * 31, leagueSize: process.argv.includes('--kurz') ? 6 : 20 }); const r = createRng(n * 13 + 5 + level);
    if (level > 1) { c.cash = 1e6; const pick = PY.ensureLeagues(c)[level].filter((d) => !d.human)[n % 5]; if (!CC.moveTo(c, pick.id, level)) throw new Error('Wechsel ' + level); }
    c.facilities ??= { built: {}, building: null, queue: [] }; if (!process.argv.includes('--anlage')) c.facilities.built = {};
    if (process.argv.includes('--reich')) c.cash = 1e7;
    for (const id of B.split('+').filter(Boolean)) c.facilities.built[id] = 1;
    let seen = new WeakSet(c.ledger);
    const take = () => { for (const e of c.ledger) if (!seen.has(e)) { seen.add(e); const k = cat(e.text); (sum[k] ??= [0, 0])[e.amount > 0 ? 0 : 1] += e.amount; if (k === 'sonst') { const t = e.text.replace(/[„“].*$/, '').replace(/\d+/g, '#').slice(0, 38); rest[t] = (rest[t] ?? 0) + e.amount; } if (e.amount > 0) inn += e.amount; else out += e.amount; } };
    weeks = c.fixtures.length; kader = C.humanClub(c).squad.length;
    for (let y = 0; y < +J; y++) {
      if (T.summerCupDue(c)) { const t = T.startSummerCup(c, c.season % 2 === 0 ? 'host' : 'invite', 6); let g = 0; while (t && T.cupOf(c, 'sommer').stage !== 'done' && g++ < 10) { for (const m of T.currentCupMatches(c, 'sommer')) { const p = T.prepareCupMatch(c, m, { duration: 4 }); C.simulateSync(p); T.recordCupResult(c, m, p); } T.advanceCup(c, 'sommer'); take(); } }
      while (!C.seasonOver(c)) {
        for (let i = (c.offers ?? []).length - 1; i >= 0; i--) S.acceptSponsor(c, i);
        for (const k of ['maehen', 'kreide', 'waessern']) P.care(c, k, 'helfer'); if (P.platz(c).angebot) P.renew(c);
        const e = c.week?.event; if (e && e.choice === null) try { E.resolveEvent(c, r.int(0, e.options.length - 1)); } catch { /* Ereignis ohne Wahl */ }
        take();
        if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) {
          const x = r.next(), sc = x < 0.4 ? [2, 1] : x < 0.6 ? [1, 1] : [0, 2];
          if (f.home === C.humanClub(c).id || f.away === C.humanClub(c).id) { const p = C.prepareMatch(c, f, { duration: 4 }); C.simulateSync(p); p.match.score = p.humanIsAway && p.match.humanTeam === null ? [...sc].reverse() : sc; C.recordResult(c, f, p); } else f.result = { home: sc[0], away: sc[1], goals: [] };
        }
        if (process.argv.includes('--beitrag') && c.clubLife) c.clubLife.fee = 0; C.finishRound(c); take(); if (c.board) c.board.fired = null;
      }
      const plan = []; let crew = 0, cost = 0; for (const id of [...F.FEST_ORDER].sort((a, b) => F.FEST_PARTS[b].spend / F.FEST_PARTS[b].crew - F.FEST_PARTS[a].spend / F.FEST_PARTS[a].crew)) { const p = F.FEST_PARTS[id]; if (crew + p.crew <= F.volunteers(c) && c.cash - cost - p.cost > 60) { plan.push(id); crew += p.crew; cost += p.cost; } }
      const b0 = c.cash; F.festivalPlan(c, plan); F.holdFestival(c); for (const e of c.ledger) seen.add(e); const d = c.cash - b0; (sum.fest ??= [0, 0])[d > 0 ? 0 : 1] += d; if (d > 0) inn += d; else out += d;
      if (y + 1 < +J) C.nextSeason(c); take();
    }
  }
  const f = (v) => Math.round(v / yr); const line = (i) => Object.entries(sum).filter(([, v]) => v[i]).sort((a, b) => Math.abs(b[1][i]) - Math.abs(a[1][i])).map(([k, v]) => `${k} ${f(v[i])}`).join(', ');
  console.log(`Liga ${level} (${weeks} Spieltage, Kader ${kader}): ein ${f(inn)}, aus ${f(out)}, übrig ${f(inn + out)}\n  + ${line(0)}\n  − ${line(1)}\n  sonst: ${Object.entries(rest).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6).map(([k, v]) => `${k} ${f(v)}`).join(' | ')}`);
}
