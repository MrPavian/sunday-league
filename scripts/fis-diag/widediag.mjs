// I7/I14 Kopfball Großfeld – Diagnose (ändert keinen Spielcode): node hdrdiag.mjs <repo> [--n=200] [--set=file#OBJ.key=val;…]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 200), PARTS = 4, part = arg('part');
const SELF = new URL(import.meta.url).pathname;
const BANDS = [6, 9, 12, 16, 99];
const bandOf = (d) => BANDS.findIndex((b) => d < b);

if (part == null) {
  const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
    const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`], { env: { ...process.env, QA_SET: SET } });
    let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
  })));
  const S = {};
  for (const o of outs) for (const [k, v] of Object.entries(o)) S[k] = (S[k] ?? 0) + v;
  const g = S.games, f = (x, d = 2) => (x / g).toFixed(d), pc = (a, b) => (b ? ((100 * a) / b).toFixed(1) + ' %' : '–');
  console.log(`SET ${SET || '(keine)'}  Großfeld N5, ${g} Spiele`);
  console.log(`Flanken ${f(S.crosses)}  Ballbesitze im letzten Drittel ${f(S.ft)}, davon außen ${f(S.wide)} (${pc(S.wide, S.ft)})`);
  console.log(`Außen im letzten Drittel, nächste Aktion: Flanke ${pc(S.a_cross, S.wide)}, Pass vor ${pc(S.a_fwd, S.wide)}, Pass quer/zurück ${pc(S.a_back, S.wide)}, Schuss ${pc(S.a_shot, S.wide)}, Ball verloren ${pc(S.a_lost, S.wide)}, nach innen gedribbelt ${pc(S.a_in, S.wide)}, sonst ${pc(S.a_etc, S.wide)}`);
  console.log(`Abnehmer im Strafraum beim Eintritt außen: ${pc(S.boxMate, S.wide)}; Gegner < 2,5 m ${pc(S.pressed, S.wide)}`);
  process.exit(0);
}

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
const { attackDir } = await import(`${R}/src/sim/players.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const pitch = PITCHES.grossfeld, L = pitch.halfLength, W = pitch.halfWidth;
const roles = [...systemFormation(11, normalizeTactic(TEAM_PRESETS[0].tactic, 11).system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
const S = { games: 0, crosses: 0, ft: 0, wide: 0, a_cross: 0, a_fwd: 0, a_back: 0, a_shot: 0, a_lost: 0, a_in: 0, a_etc: 0, boxMate: 0, pressed: 0 };
const H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (let i = +part; i < N; i += PARTS) {
  const a = generateTeam(createRng(5000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const b = generateTeam(createRng(6000 + i), TEAM_PRESETS[1], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 9100 + i, pitch, human: false, teams: [{ ...TEAM_PRESETS[0], players: a }, { ...TEAM_PRESETS[1], players: b }] });
  let ftId = null, w = null; // w = { id, team, x0 }
  const done = (k) => { if (w) { S[k]++; w = null; } };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type === 'pass' && e.cross) S.crosses++;
      if (!w || e.playerId !== w.id) continue;
      if (e.type === 'pass') {
        if (e.cross) done('a_cross');
        else { const t = m.players.find((q) => q.id === e.targetId); const s = attackDir(m, w.team); done(t && (t.pos.x - w.p.pos.x) * s > 3 ? 'a_fwd' : 'a_back'); }
      } else if (e.type === 'shot') done('a_shot');
    }
    m.events.length = 0;
    const lt = m.ball.lastTouch, c0 = lt != null && !m.ball.holder ? m.players.find((q) => q.id === lt) : null;
    const h = c0 && c0.state === 'normal' && H(c0.pos, m.ball.pos) < 1.5 && m.ball.pos.y < 0.8 ? c0 : null;
    if (w && m.lastTouchTeam !== w.team) done('a_lost');
    if (w && m.time - w.t0 > 6) done('a_etc');
    if (w && h && h.id === w.id && Math.abs(h.pos.z) < W * 0.3) done('a_in');
    if (m.phase !== 'play' || !h || h.role === 'gk') continue;
    const s = attackDir(m, h.team), dg = Math.abs(s * L - h.pos.x);
    if (dg < L * 0.6 && ftId !== h.id) { ftId = h.id; S.ft++;
      if (Math.abs(h.pos.z) > W * 0.45 && !w) { S.wide++; w = { id: h.id, team: h.team, p: h, t0: m.time };
        if (m.players.some((t) => t.team === h.team && t !== h && t.role !== 'gk' && Math.abs(t.pos.x - s * L) < L * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.5)) S.boxMate++;
        if (m.players.some((o) => o.team !== h.team && o.role !== 'gk' && H(o.pos, h.pos) < 2.5)) S.pressed++; }
    }
  }
  done('a_etc');
  S.games++;
}
console.log(JSON.stringify(S));
