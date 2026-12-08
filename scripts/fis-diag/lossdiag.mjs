// Ballverluste des Ballführenden im Angriffsdrittel – Diagnose (ändert keinen Spielcode): node lossdiag.mjs <repo> --part=k --n=N [--pitch=grossfeld] [--set=…] → JSON
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ALL = arg('all') === '1', SET = arg('set') ?? '', N = +(arg('n') ?? 40), PARTS = 4, part = +(arg('part') ?? 0), PID = arg('pitch') ?? 'grossfeld';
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
const S = { games: 0, spells: 0, lost: 0, passed: 0, shot: 0, otherEnd: 0, l_tackle: 0, l_poke: 0, l_run: 0, l_other: 0, durLost: 0, durPassed: 0, opp2: 0, opp3sum: 0, front: 0, freeMates: 0, freeMates0: 0, noMate: 0, pend: 0, trick: 0, beaten: 0, r_fwd: 0, r_mid: 0, r_def: 0, wide: 0, durSum: 0, hold: 0 };
for (let i = part; i < N; i += PARTS) {
  const pitch = PITCHES[PID], format = pitch.format ?? 11;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  S.games++;
  const L = m.pitch.halfLength;
  let sp = null; // Dribbel-Phase im Angriffsdrittel: { id, t0, snap }
  const free = (c) => m.players.filter((q) => q.team === c.team && q !== c && q.role !== 'gk' && Math.hypot(q.pos.x - c.pos.x, q.pos.z - c.pos.z) < 25 && !m.players.some((o) => o.team !== c.team && Math.hypot(o.pos.x - q.pos.x, o.pos.z - q.pos.z) < 3)).length;
  const finish = (k, extra) => {
    if (!sp) return;
    const d = m.time - sp.t0; S.spells++; S.durSum += d;
    if (k === 'lost') { S.lost++; S.durLost += d; S['l_' + extra]++; const c = sp.c; const s = AD(m, c.team);
      const near = m.players.filter((o) => o.team !== c.team && o.role !== 'gk' && Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 3);
      if (near.length >= 2) S.opp2++; S.opp3sum += near.length; if (near.some((o) => (o.pos.x - c.pos.x) * s > 0)) S.front++;
      const f = free(c); S.freeMates += f; if (!f) S.noMate++; S.freeMates0 += sp.free0; if (sp.pend) S.pend++; if (sp.trick) S.trick++; if (sp.hold) S.hold++;
      { const zx = (L - c.pos.x * s) / (2 * L); S[zx < 1/3 ? 'z_att' : zx < 2/3 ? 'z_mid' : 'z_def'] = (S[zx < 1/3 ? 'z_att' : zx < 2/3 ? 'z_mid' : 'z_def'] ?? 0) + 1; }
      S['r_' + (c.role === 'fwd' ? 'fwd' : c.role === 'mid' ? 'mid' : 'def')]++; if (Math.abs(c.pos.z) > m.pitch.halfWidth * 0.55) S.wide++; }
    else if (k === 'passed') { S.passed++; S.durPassed += d; } else if (k === 'shot') S.shot++; else S.otherEnd++;
    sp = null;
  };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    const ev = m.events.slice(); m.events.length = 0;
    if (m.phase !== 'play') { finish('other'); continue; }
    if (sp) {
      if (ev.some((e) => e.type === 'pass' && e.playerId === sp.id)) { finish('passed'); continue; }
      if (ev.some((e) => (e.type === 'shot' || e.type === 'shoot') && e.playerId === sp.id)) { finish('shot'); continue; }
      if (ev.some((e) => e.type === 'trick' && e.playerId === sp.id)) sp.trick = true;
      if (sp.c.pending) sp.pend = true;
      if (sp.c.shielding) sp.hold = true;
      const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
      if (c && c.team !== sp.c.team) {
        const kind = ev.some((e) => e.type === 'tackle') ? 'tackle' : ev.some((e) => e.type === 'poke_won') ? 'poke' : m.ball.lastAction === 'dribble' ? 'run' : 'other';
        finish('lost', kind); continue;
      }
      if (c && c.id !== sp.id) finish('other');
      continue;
    }
    const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
    if (!c || c.role === 'gk' || m.ball.lastAction !== 'dribble' || Math.hypot(c.pos.x - m.ball.pos.x, c.pos.z - m.ball.pos.z) > 1.5) continue;
    const s = AD(m, c.team);
    if (!ALL && L - c.pos.x * s > L * 2 / 3) continue; // nur Angriffsdrittel
    sp = { id: c.id, c, t0: m.time, free0: free(c) };
  }
}
console.log(JSON.stringify(S));
