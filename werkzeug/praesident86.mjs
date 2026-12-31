// Was die Termine des Präsidenten (ROADMAP 86) bewirken: node praesident86.mjs <Repo> <Karrieren je Liga> [Jahre=3] [Ligen]
// Immer dieselben Karrieren und Entscheidungen am Schreibtisch, einmal ohne und einmal mit je einem neuen Teil (und allen).
import { pathToFileURL } from 'node:url';
const [repo, N = '8', J = '3', L = '1,4,8,11'] = process.argv.slice(2);
const at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const C = await at('career/career.js'), D = await at('career/desk.js'), P = await at('career/president.js'), A = await at('career/assembly.js'), T = await at('career/coachtalk.js'), K = await at('career/councils.js'), F = await at('career/futureplan.js'), E = await at('career/experts.js');
const { price } = await at('career/deskmatters.js'); const { createRng } = await at('core/rng.js');
const PARTS = ['council', 'safety', 'plan', 'experts'];
const kinds = { ohne: {}, fehlt: { on: ['council', 'safety'], skip: true }, zufall: { on: ['council', 'safety'] }, klug: { on: ['council', 'safety'], klug: true }, plan: { on: ['plan'] }, team: { on: ['experts'] }, alles: { on: PARTS } };
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
for (const level of L.split(',').map(Number)) for (const [name, k] of Object.entries(kinds)) {
  for (const p of PARTS) D.DESK[p] = !!k.on?.includes(p);
  const e = { cash: [], trust: [], mood: [], happy: [], youth: [], team: [], nb: [], sup: [], squad: [], undone: 0, items: 0, weeks: 0, held: 0, due: 0, kept: 0, steps: [], vac: 0 };
  for (let n = 0; n < +N; n++) {
    const c = C.createCareer({ seed: 4100 + n * 23, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
    c.level = level; c.cash = 60 * price(c, 1); const r = createRng(n * 7 + level);
    const hire = () => { if (!c.hired) { const x = P.coachApplicants(c)[r.int(0, 2)]; if (!P.appointCoach(c, x).ok) c.cash += 1; } };
    hire();
    for (let y = 0; y < +J; y++) {
      while (!C.seasonOver(c)) {
        hire(); if (c.board) c.board.fired = null;
        if (!c.week?.breakWeek) {
          if (A.assemblyDue(c)) A.holdAssembly(c, { fee: 0, oath: r.pick(A.oathsFor(c)), vize: r.pick(['organisator', 'kennt']), jugend: 'herz', plan: r.pick(Object.keys(F.VISIONS)), years: 3 });
          if (D.DESK.experts) for (const id of ['bau', 'recht', 'medizin', 'jugend']) E.appointExpert(c, id);
          const open = () => D.desk(c).items.map((it, i) => [it, i]).filter(([it]) => it.choice === null);
          for (const [it, i] of open()) { const os = D.optionsOf(c, it).filter((o) => !o.off); if (os.length) E.delegate(c, i, r.pick(os).i); }
          if (D.DESK.council) { const due = K.dueCouncils(c); e.due += due.length; if (!k.skip) for (const id of due) { if (!D.eveningsLeft(c)) break; const ms = id === 'scouts' ? null : K.motionsOf(c, id).filter((m) => !m.off); e.held += !!(ms ? ms.length && K.holdCouncil(c, id, (k.klug ? [...ms].sort((a, b) => b.like - a.like)[0] : r.pick(ms)).id) : K.holdSearch(c, { pos: r.pick(['gk', 'def', 'mid', 'fwd']), effort: 1, by: 'coach' })); }
            if (K.guardOf(c) && !k.skip) K.holdGuard(c, 'dialog'); }
          for (const [it, i] of open()) { const os = D.optionsOf(c, it).filter((o) => !o.off); if (os.length && D.eveningsLeft(c)) D.settle(c, i, r.pick(os).i); }
          if (T.canTalk(c)) { const t = T.talkCoach(c, 'lage'); if (t?.ask) T.answerCoach(c, 'no'); }
          e.items += D.desk(c).items.length; e.undone += open().length;
        }
        e.weeks++; e.vac += !c.hired;
        c.cash += 6 * price(c, 1);
        if (!c.week?.breakWeek) for (const f of C.currentFixtures(c)) { const x = r.next(); f.result = x < 0.4 ? { home: 2, away: 1, goals: [] } : x < 0.6 ? { home: 1, away: 1, goals: [] } : { home: 0, away: 2, goals: [] }; }
        C.finishRound(c);
        e.mood.push(c.mood ?? 0); if (c.board) e.trust.push(c.board.trust); if (c.hired) e.happy.push(c.hired.happy);
      }
      e.youth.push(c.desk?.growth?.youth ?? 0); e.team.push(c.desk?.growth?.team ?? 0); e.squad.push(C.humanClub(c).squad.length);
      C.nextSeason(c);
    }
    if (c.plan) e.steps.push(...c.plan.steps.map(Number));
    e.nb.push(c.clubLife?.neighbors ?? 0); e.sup.push(c.clubLife?.supporters ?? 0); e.cash.push((c.cash - 60 * price(c, 1)) / +J / price(c, 1));
  }
  const f = (v, d = 2) => v.toFixed(d).padStart(6);
  console.log(`Liga ${String(level).padStart(2)} ${name.padEnd(7)} Kasse/Jahr ${f(mean(e.cash), 1)} | Rückhalt ${f(mean(e.trust), 0)} Stimmung ${f(mean(e.mood))} Trainer ${f(mean(e.happy), 0)} vakant ${f(100 * e.vac / e.weeks, 0)}% | Jugend ${f(mean(e.youth), 3)} Erste ${f(mean(e.team), 3)} | Nachbarn ${f(mean(e.nb), 1)} Förderer ${f(mean(e.sup), 1)} Kader ${f(mean(e.squad), 1)} | liegen geblieben ${f(100 * e.undone / Math.max(1, e.items), 0)}% Runden/Jahr ${f(e.due / +N / +J, 1)} besucht ${f(100 * e.held / Math.max(1, e.due), 0)}% Etappen ${f(100 * mean(e.steps), 0)}%`);
}
