// diag.mjs <dir> <out> <Teil> <n>: Anlässe für den Videoassistenten (Großfeld): Abseits vor Toren, knappe Vorlagen, ungesehene Fouls
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; const [dir, out, teil, n] = process.argv.slice(2); const imp = (f) => import(pathToFileURL(`${dir}/src/sim/${f}`).href);
const { createMatch, stepMatch } = await imp('match.js'), { PITCHES } = await imp('pitch.js'), { attackDir } = await imp('players.js'); const spiele = [];
for (let i = 0; i < +n; i++) { const m = createMatch({ seed: 81000 + +teil * 1000 + i, pitch: PITCHES.grossfeld, human: false, incidents: true });
  const G = { score: null, miss: [], tight: [], nc: [], goals: [], pen: 0, red: 0, foul: 0 }; let lp = null, mar = {}, open = null, wm = null;
  while (m.phase !== 'ended') { const q0 = m.players.map((p) => [p.id, p.team, p.pos.x]); stepMatch(m, undefined, 1 / 60);
    if (m.lastPass && m.lastPass.time !== lp) { lp = m.lastPass.time; const t = m.lastPass.team, s = attackDir(m, t), opp = m.players.filter((o) => o.team !== t).map((o) => o.pos.x * s).sort((a, b) => b - a), line = Math.max(opp[1], 0, m.ball.pos.x * s); mar = Object.fromEntries(m.players.filter((o) => o.team === t).map((o) => [o.id, o.pos.x * s - line])); }
    for (const e of m.events) { if (e.type === 'offside_missed') { open = { team: e.team, t: m.time }; G.miss.push(m.time); }
      if (e.type === 'no_call') { G.nc.push({ t: m.time, pen: e.pen, dogso: e.dogso, off: e.offensive, vt: e.vt, slide: e.slide, sev: e.sev, serious: e.serious, kind: e.kind }); if (e.offensive || true) wm = { vt: e.vt, t: m.time }; }
      if (e.type === 'foul') { G.foul++; if (e.penalty) G.pen++; } if (e.type === 'card' && e.color === 'red') G.red++;
      if (e.type === 'goal') G.goals.push({ t: m.time, abs: open && open.team === e.team ? m.time - open.t : null, mar: e.assistId && !e.ownGoal ? mar[e.scorerId] : null, foul: wm && wm.vt !== e.team ? m.time - wm.t : null });
      if (['foul', 'goal', 'offside'].includes(e.type)) open = null; }
    if (open && (m.phase !== 'play' || (m.ball.holder && m.players.find((p) => p.id === m.ball.holder)?.team !== open.team))) if (m.phase !== 'goal') open = null;
    m.events.length = 0; }
  G.score = m.score; spiele.push(G); }
writeFileSync(out, JSON.stringify(spiele));
