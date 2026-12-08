// Druck bei Annahme und Pass – Diagnose (ändert keinen Spielcode): node integdiag.mjs <repo> [--n=30] [--set=…]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 30), PARTS = 4, part = arg('part'), fmt = arg('fmt');
const SELF = new URL(import.meta.url).pathname;
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['9er', 'sportplatz', 3], ['grossfeld', 'grossfeld', 5]];
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };

if (part == null) {
  console.log(`SET ${SET || '(keine)'}  je Format ${N} Spiele (ausgewogen gegen ausgewogen)`);
  const rows = [];
  for (const [name] of FORMATS) {
    const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
      const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`, `--fmt=${name}`], { env: { ...process.env, QA_SET: SET } });
      let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
    })));
    const S = {};
    for (const o of outs) for (const [k, v] of Object.entries(o)) S[k] = (S[k] ?? 0) + v;
    rows.push([name, S]);
  }
  const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + ' %' : '–');
  const line = (label, f) => console.log(label.padEnd(56) + rows.map(([, S]) => String(f(S)).padStart(11)).join(''));
  const per = (k, d = 2) => (S) => ((S[k] ?? 0) / S.games).toFixed(d);
  console.log(''.padEnd(56) + rows.map(([n]) => n.padStart(11)).join(''));
  line('Tore je Spiel', per('goals'));
  line('Schüsse je Spiel', per('shots', 1));
  line('  aus dem Strafraum (Anteil)', (S) => pct(S.shotBox, S.shots));
  line('  Torquote je Schuss', (S) => pct(S.goals, S.shots));
  line('Ballgewinne je Spiel (Wechsel Ballbesitz im Spiel)', per('wins', 1));
  line('  davon in der gegnerischen Hälfte', (S) => pct(S.winsHigh, S.wins));
  line('Schüsse ≤ 10 s nach Ballgewinn (Konter)', (S) => pct(S.shotFast, S.shots));
  line('Tore ≤ 10 s nach Ballgewinn', (S) => pct(S.goalFast, S.goals));
  line('Tore nach Standard (≤ 8 s nach Ecke/Freistoß/Einwurf)', (S) => pct(S.goalSet, S.goals));
  line('Strafraumbetretungen mit Ball je Spiel', per('boxIn', 1));
  line('Steilpässe je Spiel', per('through', 1));
  line('Dribblings vorbei (beaten/trick) je Spiel', per('beaten', 1));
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
const { attackDir: AD } = await import(`${R}/src/sim/players.js`);
const { styleOf: SO } = await import(`${R}/src/sim/plan.js`);
const { BLOCK: BK } = await import(`${R}/src/sim/block.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const [, pitchId, niv] = FORMATS.find((f) => f[0] === fmt);
const S = { games: 0, goals: 0, shots: 0, shotBox: 0, wins: 0, winsHigh: 0, shotFast: 0, goalFast: 0, goalSet: 0, boxIn: 0, through: 0, beaten: 0 };
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  let team = null, wonAt = -99, setAt = -99, inBox = false;
  const pa = m.pitch.penaltyDistance ?? 11, boxD = Math.max(pa + 5.5, 9);
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    if (m.setPiece && !m.setPiece.taken) setAt = m.time;
    for (const e of m.events) {
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'shot' && p) { S.shots++; const s = AD(m, p.team); if (Math.abs(s * m.pitch.halfLength - p.pos.x) < boxD && Math.abs(p.pos.z) < boxD + 4) S.shotBox++; if (m.time - wonAt < 10) S.shotFast++; }
      if (e.type === 'goal' && !e.ownGoal) { S.goals++; if (m.time - wonAt < 10) S.goalFast++; if (m.time - setAt < 8) S.goalSet++; }
      if (e.type === 'pass' && (e.through || e.kind === 'through')) S.through++;
      if (e.type === 'beaten' || e.type === 'trick') S.beaten++;
    }
    m.events.length = 0;
    if (m.phase !== 'play') { team = null; continue; }
    const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
    if (!c) continue;
    if (team !== null && c.team !== team && Math.hypot(c.pos.x - m.ball.pos.x, c.pos.z - m.ball.pos.z) < 1.5) { S.wins++; wonAt = m.time; if (m.ball.pos.x * AD(m, c.team) > 0) S.winsHigh++; }
    if (Math.hypot(c.pos.x - m.ball.pos.x, c.pos.z - m.ball.pos.z) < 1.5) team = c.team;
    const s = AD(m, c.team), nowBox = Math.abs(s * m.pitch.halfLength - c.pos.x) < boxD && Math.abs(c.pos.z) < boxD + 4 && Math.hypot(c.pos.x - m.ball.pos.x, c.pos.z - m.ball.pos.z) < 1.5;
    if (nowBox && !inBox) S.boxIn++;
    inBox = nowBox;
  }
  S.games++;
}
console.log(JSON.stringify(S));
