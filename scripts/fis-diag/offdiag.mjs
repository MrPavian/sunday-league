// Diagnose: Wie entstehen Abseitspfiffe? node offdiag.mjs <repo> [--n=120] [--set=…]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 120), PARTS = 4, part = arg('part');
const SELF = new URL(import.meta.url).pathname;

if (part == null) {
  const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
    const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`], { env: { ...process.env, QA_SET: SET } });
    let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
  })));
  const rows = outs.flatMap((o) => o.rows); const games = outs.reduce((a, o) => a + o.games, 0);
  const passes = outs.reduce((a, o) => a + o.passes, 0), throughs = outs.reduce((a, o) => a + o.throughs, 0);
  console.log(`SET ${SET || '(keine)'}  Spiele ${games}  Abseits (gepfiffen+übersehen) ${(rows.length / games).toFixed(2)} je Spiel  Pässe ${(passes / games).toFixed(1)}  steil ${(throughs / games).toFixed(1)}`);
  const share = (f) => ((100 * rows.filter(f).length) / rows.length).toFixed(1) + ' %';
  const hist = (key, edges) => edges.map((e, i) => `${i ? '≤' + e : '<' + e}: ${share((r) => r[key] < e && (i === 0 || r[key] >= edges[i - 1]))}`).join(' · ') + ` · ≥${edges.at(-1)}: ${share((r) => r[key] >= edges.at(-1))}`;
  console.log('Wie weit hinter der Linie beim Abspiel (m):   ', hist('beyond', [0.5, 1, 2, 4]));
  console.log('Wie lange schon dahinter (s):                 ', hist('tBeyond', [0.25, 0.5, 1, 2]));
  console.log('Tempo Richtung Tor beim Abspiel (m/s):        ', hist('vx', [0, 2, 4, 6]));
  console.log('Er war Passziel:', share((r) => r.target), ' · Steilpass:', share((r) => r.through), ' · Ziel war ein anderer:', share((r) => !r.target && r.hasTarget), ' · ohne Ziel/Flanke/Schuss:', share((r) => !r.hasTarget));
  console.log('Rolle:', ['fwd', 'mid', 'def'].map((k) => `${k} ${share((r) => r.role === k)}`).join(' · '));
  console.log('Grund (why):', [...new Set(rows.map((r) => r.why))].map((k) => `${k} ${share((r) => r.why === k)}`).join(' · '));
  console.log('Ball beim Abspiel in eigener Hälfte:', share((r) => r.bx < 0), ' · Abstand Passgeber–Linie (m) Mittel', (rows.reduce((a, r) => a + r.gapPasser, 0) / rows.length).toFixed(1));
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
const roles11 = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
const rows = []; let games = 0, passes = 0, throughs = 0;
const lineOf = (m, team) => {
  const s = attackDir(m, team);
  const opp = m.players.filter((o) => o.team !== team).map((o) => o.pos.x * s).sort((a, b) => b - a);
  return Math.max(opp[1] ?? m.pitch.halfLength, m.ball.pos.x * s, 0);
};
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES.grossfeld, format = pitch.format ?? 11;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...roles11];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  const since = new Map(); // id -> Zeitpunkt, seit dem er hinter der Linie steht
  let snap = null; // Lage beim letzten Abspiel je Team
  const snaps = [null, null];
  while (m.phase !== 'ended') {
    // Stand vor dem Schritt (Abspiel passiert im Schritt; Stellung zählt beim Abspiel)
    const pre = [0, 1].map((team) => {
      const s = attackDir(m, team), line = lineOf(m, team);
      const o = {};
      for (const p of m.players) if (p.team === team) {
        const b = p.pos.x * s - line;
        if (b > 0.3) { if (!since.has(p.id)) since.set(p.id, m.time); } else since.delete(p.id);
        o[p.id] = { beyond: b, tBeyond: since.has(p.id) ? m.time - since.get(p.id) : 0, vx: p.vel.x * s, role: p.role, bx: m.ball.pos.x * s, line };
      }
      return o;
    });
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type === 'pass' || e.type === 'shot' || e.type === 'header') {
        const p = m.players.find((q) => q.id === e.playerId); if (!p) continue;
        if (e.type === 'pass') { passes++; if (e.through) throughs++; }
        const kp = pre[p.team][p.id];
        snaps[p.team] = { pre: pre[p.team], target: e.type === 'pass' ? e.targetId ?? null : null, through: !!e.through, gapPasser: kp ? kp.line - kp.beyond - kp.line + (kp.line - (kp.beyond + kp.line)) * 0 : 0, passerX: kp ? kp.beyond + kp.line : 0, line: kp?.line ?? 0 };
      } else if (e.type === 'offside' || e.type === 'offside_missed') {
        const sn = snaps[e.team]; const r = sn?.pre[e.playerId]; if (!r) continue;
        rows.push({ beyond: r.beyond, tBeyond: r.tBeyond, vx: r.vx, role: r.role, bx: r.bx, target: sn.target === e.playerId, hasTarget: sn.target != null, through: sn.through, why: e.why ?? '-', gapPasser: sn.line - sn.passerX });
      }
    }
    m.events.length = 0;
  }
  games++;
}
console.log(JSON.stringify({ rows, games, passes, throughs }));
