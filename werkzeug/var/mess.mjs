// mess.mjs <dir> <out> <Teil> <n> <an>: Prüfungen, Ergebnisse und Dauer mit Videoassistent (gleiche Spiele wie diag.mjs)
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; const [dir, out, teil, n, an] = process.argv.slice(2); const imp = (f) => import(pathToFileURL(`${dir}/src/sim/${f}`).href);
const { createMatch, stepMatch } = await imp('match.js'), { PITCHES } = await imp('pitch.js'); const spiele = [];
for (let i = 0; i < +n; i++) { const seed = 81000 + +teil * 1000 + i, m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false, incidents: true }); m.officials.var = an === '1';
  const G = { seed, checks: [], pen: 0, red: 0, gelb: 0, foul: 0, off: 0, score: null, dauer: 0 }; let c = null, k = 0;
  while (m.phase !== 'ended' && k++ < 60 * 60 * 30) { stepMatch(m, undefined, 1 / 60); if (c && m.phase === 'var') c.secs += 1 / 60;
    if (c && !c.done && m.phase === 'var' && (!Number.isFinite(m.referee.pos.x) || Math.abs(m.referee.pos.z) > m.pitch.halfWidth + 3)) c.weg = true;
    for (const e of m.events) { if (e.type === 'var_check') G.checks.push((c = { what: e.what, t: m.time, secs: 0, after: [] })); else if (e.type === 'var_over') (c.ok = e.ok), (c.done = m.time);
      else if (c && c.done === m.time && ['goal', 'offside', 'foul', 'card', 'setpiece'].includes(e.type)) c.after.push(e.type + (e.penalty ? '-elf' : '') + (e.color ?? '') + (e.kind ?? ''));
      if (e.type === 'foul') { G.foul++; if (e.penalty) G.pen++; } if (e.type === 'offside') G.off++; if (e.type === 'card') e.color === 'red' ? G.red++ : G.gelb++; }
    m.events.length = 0; }
  G.score = m.score; G.dauer = k / 60; G.ende = m.phase; spiele.push(G); }
writeFileSync(out, JSON.stringify(spiele));
