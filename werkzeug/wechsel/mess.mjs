// mess.mjs <dir> <out> <Teil> <n> <Stufe> [SUB_LATE als JSON]: Wechselzeiten und Ergebnisse, KI gegen KI, Großfeld, Wechselregel der Stufe
import { writeFileSync } from 'node:fs'; const [dir, out, teil, n, stufe, late] = process.argv.slice(2); const I = (f) => import(`file://${dir}/src/${f}`);
const { createMatch, stepMatch, MATCH } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), S = await I('sim/squad.js'), { minute90 } = await I('sim/minute.js'), { officialsFor } = await I('career/referees.js'); if (late) Object.assign(S.SUB_LATE, JSON.parse(late)); const G = [];
for (let i = 0; i < +n; i++) { const seed = 91000 + +teil * 1000 + i, m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false, incidents: true }); m.officials = officialsFor(+stufe); m.subRule = S.subRuleFor(MATCH.subs, +stufe); const g = { seed, subs: [], tore: [], kraft: {}, k: 0 }; let mark = 15;
  while (m.phase !== 'ended' && g.k++ < 60 * 60 * 30) { stepMatch(m, undefined, 1 / 60); const min = minute90(m); if (min >= mark && mark <= 90) { const f = m.players.filter((p) => p.role !== 'gk'); g.kraft[mark] = [f.reduce((a, p) => a + p.stamina, 0) / f.length, Math.min(...f.map((p) => p.stamina))]; mark += 15; }
    for (const e of m.events) { if (e.type === 'sub') g.subs.push([m.phase === 'halftime' ? 'HZ' : m.half, min, [...m.players, ...m.bench[0], ...m.bench[1]].find((p) => p.id === e.inId)?.team ?? e.team, !!e.forced]); else if (e.type === 'goal') g.tore.push(min); } m.events.length = 0; }
  g.score = m.score; g.ende = m.phase; G.push(g); }
writeFileSync(out, JSON.stringify(G));
