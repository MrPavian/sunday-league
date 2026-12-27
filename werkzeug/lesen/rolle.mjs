// rolle.mjs <dir> <Teil> <n>: dasselbe im Spiel, je Rolle und Platz in der Aufstellung
const [dir, part, n] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`); const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'); const R = {};
for (let i = +part; i < +n; i += 4) { const m = createMatch({ seed: 71000 + i, pitch: PITCHES.grossfeld, human: false, aiCoach: false }); let k = 0, own = null, since = 0;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (m.lastTouchTeam !== own || m.phase !== 'play') { own = m.lastTouchTeam; since = m.time; } if (m.phase !== 'play' || own == null || m.time - since < 3 || ++k % 60) continue;
    const s = attackDir(m, own), bx = m.ball.pos.x * s, h = m.pitch.halfLength; if (Math.abs(bx) > h / 3 || Math.abs(m.ball.pos.z) > 11.33) continue;
    for (const p of m.players) if (p.team === own && p.role !== 'gk') { const f = p.formationEntry, key = p.role === 'def' ? (Math.abs(f?.z ?? 0) > 0.45 ? 'Außenverteidiger' : 'Innenverteidiger') : p.role === 'mid' ? (Math.abs(f?.z ?? 0) > 0.45 ? 'Außen vorn' : 'Zentrale') : 'Stürmer'; (R[key] ??= []).push([+(p.pos.x * s - bx).toFixed(1), +Math.abs(p.pos.z).toFixed(1), +(f?.x ?? 0), +(f?.z ?? 0), m.teams[own].tactic?.system ?? '?']); } } }
console.log(JSON.stringify(R));
