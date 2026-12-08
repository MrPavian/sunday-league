// Wer ist der nächste Gegner beim gezielten Pass (< 2 m)? node whodiag.mjs <repo> <pitch> <n> [on]
const [R0, pitchId, nArg, on] = process.argv.slice(2); const R = (await import('node:path')).resolve(R0);
const { createRng } = await import(`${R}/src/core/rng.js`);
const { TEAM_PRESETS } = await import(`${R}/src/data/teams.js`);
const { generateTeam } = await import(`${R}/src/sim/generator.js`);
const { createMatch, stepMatch } = await import(`${R}/src/sim/match.js`);
const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const T = await import(`${R}/src/sim/ai/team.js`);
if (on) T.PRESS_BASE.on = true; if (on === 'flight') T.PRESS_BASE.flight = true;
const BENCH = { 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const cnt = {}; let tot = 0, pressed = 0;
for (let i = 0; i < +nArg; i++) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players;
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  let snap = null;
  while (m.phase !== 'ended') {
    snap = { ch: [...m.chasers], tac: m.tactics };
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type !== 'pass' || e.targetId == null || e.cross) continue;
      const p = m.players.find((q) => q.id === e.playerId); if (!p || p.role === 'gk') continue;
      tot++;
      let best = null, bd = 2;
      for (const o of m.players) if (o.team !== p.team && o.state !== 'down' && o.role !== 'gk') { const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z); if (d < bd) { bd = d; best = o; } }
      if (!best) continue;
      pressed++;
      const k = (T.pressEngage(m, best.team) ? 'Zone ' : 'außen ') + (snap.ch[best.team] === best.id ? 'Jäger' : (snap.tac?.[best.id]?.type ?? '?') + (snap.tac?.[best.id]?.cp ? '+cp' : ''));
      cnt[k] = (cnt[k] ?? 0) + 1;
    }
    m.events.length = 0;
  }
}
console.log(`${pitchId} ${on ? 'AN' : 'aus'}: Pässe ${tot}, Gegner < 2 m ${(100 * pressed / tot).toFixed(1)} %; nächster Gegner war: ` + Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / pressed).toFixed(0)} %`).join(' · '));
