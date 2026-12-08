const R = new URL('../..', import.meta.url).pathname, SET = process.argv[2] ?? '', N = +(process.argv[3] ?? 12);
for (const p of SET.split(';').filter(Boolean)) { const [lhs, val] = p.split('='); const [file, path] = lhs.split('#'); const mod = await import(`${R}/${file}`); const keys = path.split('.'); let o = mod; for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = JSON.parse(val); }
const { createRng } = await import(`${R}/src/core/rng.js`);
const { TEAM_PRESETS } = await import(`${R}/src/data/teams.js`);
const { generateTeam } = await import(`${R}/src/sim/generator.js`);
const { createMatch, stepMatch } = await import(`${R}/src/sim/match.js`);
const { lifted } = await import(`${R}/src/sim/niveau.js`);
const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
const { teamRoles } = await import(`${R}/src/sim/roles.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const pitch = PITCHES.grossfeld;
const C = { n: 0, short: 0, mid: 0, long: 0, ok: 0, to: {}, setp: 0 };
for (let i = 0; i < N; i++) {
  const t = normalizeTactic({ ...TEAM_PRESETS[0].tactic, system: '4-3-3' }, 11);
  const roles = [...systemFormation(11, t.system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
  const kader = (k) => generateTeam(createRng(3000 + i * 2 + k), TEAM_PRESETS[k], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false, teams: [{ ...TEAM_PRESETS[0], players: kader(0), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(1), tactic: { system: t.system, style: 'ausgewogen' } }] });
  const rm = new Map([...teamRoles(m, 0), ...teamRoles(m, 1)]);
  let pend = null;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'pass' && p && p.role === 'gk' && e.from) {
        C.n++; if (m.setPiece) C.setp++;
        const L = e.to ? Math.hypot(e.to.x - e.from.x, e.to.z - e.from.z) : 99;
        if (L < 20) C.short++; else if (L < 35) C.mid++; else C.long++;
        const r = e.targetId ? rm.get(e.targetId)?.role ?? '?' : 'ohne Ziel';
        C.to[r] = (C.to[r] ?? 0) + 1;
        pend = { team: p.team };
      } else if (pend && p && (e.type === 'touch' || e.type === 'receive')) { if (p.team === pend.team) C.ok++; pend = null; }
    }
    m.events.length = 0;
  }
}
console.log(`TW-Pässe ${C.n} (${(C.n / N).toFixed(1)} je Spiel, bei Standard ${C.setp}): < 20 m ${(100 * C.short / C.n).toFixed(0)} %, 20–35 m ${(100 * C.mid / C.n).toFixed(0)} %, > 35 m ${(100 * C.long / C.n).toFixed(0)} %; angekommen ${(100 * C.ok / C.n).toFixed(0)} %; an`, JSON.stringify(C.to));
