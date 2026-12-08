// Ballverluste im eigenen Abwehrdrittel (Spielaufbau) – Diagnose (ändert keinen Spielcode): node builddiag.mjs <repo> --part=k --n=N [--set=…] → JSON
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? '', N = +(arg('n') ?? 40), PARTS = 4, part = +(arg('part') ?? 0), PID = arg('pitch') ?? 'grossfeld';
for (const p of SET.split(';').filter(Boolean)) {
  const [lhs, val] = p.split('='); const [file, path] = lhs.split('#');
  const mod = await import(`${R}/${file}`); const keys = path.split('.'); let o = mod;
  for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = JSON.parse(val);
}
const { createRng } = await import(`${R}/src/core/rng.js`);
const { TEAM_PRESETS } = await import(`${R}/src/data/teams.js`);
const { generateTeam } = await import(`${R}/src/sim/generator.js`);
const { createMatch, stepMatch } = await import(`${R}/src/sim/match.js`);
const { lifted } = await import(`${R}/src/sim/niveau.js`);
const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
const { attackDir: AD } = await import(`${R}/src/sim/players.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const S = { games: 0, goals: 0, loss: 0, goal15: 0 };
const add = (k, v = 1) => (S[k] = (S[k] ?? 0) + v);
for (let i = part; i < N; i += PARTS) {
  const pitch = PITCHES[PID], format = pitch.format ?? 11;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  S.games++;
  const L = m.pitch.halfLength;
  let prevTeam = null, last = null; // last = { id, role, action, setPiece, passLen, t }
  const open = []; // { team, t, kind }
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type === 'goal' && !e.ownGoal) { S.goals++; const o = open.find((q) => q.team === e.team && m.time - q.t < 15); if (o) { S.goal15++; add('g_' + o.kind); } }
      if (e.type === 'pass' && e.playerId != null) { const p = m.players.find((q) => q.id === e.playerId); if (p) last = { id: p.id, team: p.team, role: p.role, action: e.lofted ? 'pass_hoch' : 'pass_flach', sp: m.setPiece && !m.setPiece.taken ? m.setPiece.type : (m.setPiece?.taken && m.time - (m.setPiece.time ?? -9) < 3 ? m.setPiece.type : null), len: e.to ? Math.hypot(e.to.x - e.from.x, e.to.z - e.from.z) : null, t: m.time }; }
    }
    m.events.length = 0;
    while (open.length && m.time - open[0].t > 15) open.shift();
    if (m.phase !== 'play') { prevTeam = null; continue; }
    const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
    if (!c) continue;
    if (prevTeam != null && c.team !== prevTeam) {
      const s = AD(m, c.team);
      const inAtt = L - m.ball.pos.x * s < (2 * L) / 3; // im Angriffsdrittel des Gewinners
      const loser = 1 - c.team;
      const goalSide = m.players.filter((q) => q.team === loser && q.role !== 'gk' && q.state === 'normal' && q.pos.x * s > m.ball.pos.x * s).length;
      const field = m.players.filter((q) => q.team === loser && q.role !== 'gk' && q.state === 'normal').length;
      if (inAtt && goalSide <= field / 2) {
        S.loss++;
        // Wie verlor der Verlierer? Letzte eigene Aktion
        const lp = last && last.team === loser && m.time - last.t < 4 ? last : null;
        const kind = lp ? `${lp.role}_${lp.action}${lp.sp ? '_' + lp.sp : ''}` : `sonst_${m.ball.lastAction ?? '?'}`;
        add('k_' + kind);
        if (lp && lp.len != null) { add('len_' + kind, lp.len); }
        open.push({ team: c.team, t: m.time, kind });
      }
    }
    prevTeam = c.team;
  }
}
console.log(JSON.stringify(S));
