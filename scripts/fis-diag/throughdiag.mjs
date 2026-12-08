// Steilpässe Großfeld – Diagnose (ändert keinen Spielcode): node throughdiag.mjs <repo> --part=k --n=N [--set=…]  → JSON
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? '', N = +(arg('n') ?? 40), PARTS = +(arg('parts') ?? 4), part = +(arg('part') ?? 0);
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
const S = { games: 0, thr: 0, ok: 0, int_field: 0, int_gk: 0, offside: 0, out: 0, other: 0, box: 0, shot: 0, goal: 0, shotIn: 0, dFrom: 0, dTo: 0, dLine: 0, gap: 0, recvD: 0, okN: 0, lofted: 0, fromFwd: 0, fromMid: 0, fromDef: 0, toBoxPt: 0, allShots: 0, allShotsIn: 0 };
const BENCH = [ 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd' ];
for (let i = part; i < N; i += PARTS) {
  const pitch = PITCHES.grossfeld, format = 11;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...BENCH];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  S.games++;
  const L = m.pitch.halfLength, boxD = 16.5, boxW = 20.16;
  const inBox = (pos, s) => L - pos.x * s < boxD && Math.abs(pos.z) < boxW;
  let open = null; // { team, target, t0, stage: 'flight'|'have', done }
  const close = (k) => { if (open && !open.closed) { S[k]++; open.closed = true; } };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'shot' && p) { const s = AD(m, p.team); S.allShots++; if (inBox(p.pos, s)) S.allShotsIn++; }
      if (open && !open.closed && m.time - open.t0 < 6) {
        if (e.type === 'offside') { close('offside'); open = null; continue; }
        if (['throwin', 'corner', 'goalkick', 'out'].includes(e.type) && open.stage === 'flight') { close('out'); open = null; continue; }
        if (e.type === 'shot' && p && p.team === open.team && open.stage === 'have') { S.shot++; if (inBox(p.pos, AD(m, p.team))) S.shotIn++; open.shot = true; }
        if (e.type === 'goal' && e.team === open.team && open.shot) { S.goal++; open = null; continue; }
      }
      if (e.type === 'pass' && e.through && p) {
        const s = AD(m, p.team), tgt = m.players.find((q) => q.id === e.targetId);
        const opps = m.players.filter((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal');
        const lineX = Math.max(...opps.map((o) => o.pos.x * s));
        S.thr++; S.dFrom += L - p.pos.x * s; S.dLine += L - lineX; if (e.lofted) S.lofted++;
        S['from' + (p.role === 'fwd' ? 'Fwd' : p.role === 'mid' ? 'Mid' : 'Def')]++;
        const pt = m.pass?.lead ?? m.pass?.through ?? null;
        open = { team: p.team, target: e.targetId, passer: p.id, t0: m.time, stage: 'flight', s };
      }
    }
    m.events.length = 0;
    if (!open) continue;
    const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
    if (open.stage === 'flight' && c && c.id !== open.passer) {
      if (c.team !== open.team) { close(c.role === 'gk' ? 'int_gk' : 'int_field'); open = null; continue; }
      open.stage = 'have'; S.ok++; S.okN++; S.recvD += L - c.pos.x * open.s; if (inBox(c.pos, open.s)) S.toBoxPt++;
    }
    if (open.stage === 'have') {
      if (c && c.team === open.team && Math.hypot(c.pos.x - m.ball.pos.x, c.pos.z - m.ball.pos.z) < 1.5 && inBox(c.pos, open.s) && !open.box) { open.box = true; S.box++; }
      if (m.time - open.t0 > 6 || (c && c.team !== open.team)) open = null;
    } else if (m.time - open.t0 > 4) { close('other'); open = null; }
  }
}
console.log(JSON.stringify(S));
