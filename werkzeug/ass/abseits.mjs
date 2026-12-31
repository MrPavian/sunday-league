// abseits.mjs <dir> <out> <Teil> <n>: Wie weit standen die Spieler im Abseits? Großfeld, gleiche Mannschaftsstärken wie createMatch
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; const [dir, out, teil, n] = process.argv.slice(2); const imp = (f) => import(pathToFileURL(`${dir}/src/sim/${f}`).href);
const { createMatch, stepMatch } = await imp('match.js'), { PITCHES } = await imp('pitch.js'), { attackDir } = await imp('players.js'); const rows = [], flags = [], tore = []; if (process.env.AN) (await imp('officials.js')).OFFICIALS.on = true;
for (let i = 0; i < +n; i++) { const m = createMatch({ seed: 70000 + +teil * 1000 + i, pitch: PITCHES.grossfeld, human: false, incidents: true }); let last = null, open = [], fl = null;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60);
    if (m.offside && m.offside !== last) { last = m.offside; const s = attackDir(m, last.team), opp = m.players.filter((o) => o.team !== last.team).map((o) => o.pos.x * s).sort((a, b) => b - a), line = Math.max(opp[1], 0); last.mar = Object.fromEntries(last.ids.map((e) => [e.id, e.x * s - line])); }
    if (m.flag && m.flag !== fl) { fl = m.flag; const f = m.events.find((e) => ['offside', 'foul', 'advantage'].includes(e.type)); flags.push({ g: i, art: f?.type ?? '?', elf: !!f?.penalty }); }
    for (const e of m.events) { if (e.type === 'offside' || e.type === 'offside_missed') { const r = { g: teil * 1000 + i, miss: e.type === 'offside_missed', mar: last?.mar?.[e.playerId], why: e.why, team: e.team, t: m.time, goal: 0 }; rows.push(r); if (r.miss) open.push(r); }
      if (e.type === 'goal') for (const r of open) if (e.team === r.team && m.time - r.t < 20) r.goal = m.time - r.t; }
    m.events.length = 0; } tore.push(m.score); }
writeFileSync(out, JSON.stringify({ n: +n, rows, flags, tore }));
