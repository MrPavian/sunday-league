// Torwart: Paraden je Distanz – Diagnose (ändert keinen Spielcode): node keepdiag.mjs <repo> --part=k --n=N [--pitch=grossfeld] [--set=…] → JSON
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? '', N = +(arg('n') ?? 40), PARTS = 4, part = +(arg('part') ?? 0), PID = arg('pitch') ?? 'grossfeld';
for (const p of SET.split(';').filter(Boolean)) { const [lhs, val] = p.split('='); const [file, path] = lhs.split('#'); const mod = await import(`${R}/${file}`); const keys = path.split('.'); let o = mod; for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = JSON.parse(val); }
const { createRng } = await import(`${R}/src/core/rng.js`);
const { TEAM_PRESETS } = await import(`${R}/src/data/teams.js`);
const { generateTeam } = await import(`${R}/src/sim/generator.js`);
const { createMatch, stepMatch } = await import(`${R}/src/sim/match.js`);
const { lifted } = await import(`${R}/src/sim/niveau.js`);
const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
const { attackDir: AD } = await import(`${R}/src/sim/players.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const S = { games: 0, goals: 0, beaten: 0, catchHigh: 0 };
const add = (k, v = 1) => (S[k] = (S[k] ?? 0) + v);
const band = (d) => (d < 6 ? 'a0-6' : d < 11 ? 'b6-11' : d < 16.5 ? 'c11-16' : d < 25 ? 'd16-25' : 'e25+');
for (let i = part; i < N; i += PARTS) {
  const pitch = PITCHES[PID], format = pitch.format ?? 11;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  S.games++;
  const L = m.pitch.halfLength;
  let sh = null; // { team, b, t, head }
  const close = (k) => { if (sh) { add(`${k}_${sh.b}`); add(k); if (sh.head) add('h_' + k); sh = null; } };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'goal' && !e.ownGoal) { S.goals++; if (sh && sh.team === e.team) close('goal'); }
      if (e.type === 'beaten') S.beaten++;
      if (e.type === 'catch' && e.high) S.catchHigh++;
      if ((e.type === 'save' || e.type === 'catch') && sh && p && p.team !== sh.team && p.role === 'gk') close('save');
      if ((e.type === 'post' || e.type === 'bar') && sh) close('post');
      if ((e.type === 'shot' || (e.type === 'header' && e.onGoal)) && p) { if (sh) close('other'); const s = AD(m, p.team); sh = { team: p.team, b: band(Math.hypot(p.pos.x - s * L, p.pos.z)), t: m.time, head: e.type === 'header' }; add('shots_' + sh.b); add('shots'); }
    }
    m.events.length = 0;
    if (sh && m.time - sh.t > 3) close('other');
    if (sh && m.phase !== 'play') close('other');
    if (sh && m.ball.lastTouch != null) { const c = m.players.find((q) => q.id === m.ball.lastTouch); if (c && c.team !== sh.team && c.role !== 'gk' && m.time - sh.t > 0.05) close('blocked'); }
  }
}
console.log(JSON.stringify(S));
