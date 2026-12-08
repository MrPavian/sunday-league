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
  const line = (label, f) => console.log(label.padEnd(58) + rows.map(([, S]) => String(f(S)).padStart(11)).join(''));
  console.log(''.padEnd(58) + rows.map(([n]) => n.padStart(11)).join(''));
  line('Ballbesitze aus dem Spiel je Spiel', (S) => (S.poss / S.games).toFixed(1));
  line('  Pässe je Ballbesitz (Mittel)', (S) => (S.pp / S.poss).toFixed(2));
  line('  Dauer je Ballbesitz (Mittel, s)', (S) => (S.dur / S.poss).toFixed(1));
  line('  mit 0 Pässen / 1–2 / 3–5 / ≥ 6', (S) => [S.b0, S.b1, S.b3, S.b6].map((v) => pct(v, S.poss)).join(' '));
  const zero = (S) => S.b0;
  line('Ohne Pass: Dauer < 0,5 s / 0,5–1,5 s / länger', (S) => [S.z05, S.z15, S.zlong].map((v) => pct(v, zero(S))).join(' '));
  line('Ohne Pass: mit Schuss', (S) => pct(S.zshot, zero(S)));
  line('Ohne Pass: Ende Ball an Gegner / Spielunterbrechung', (S) => [S.ze_lost ?? 0, S.ze_dead ?? 0].map((v) => pct(v, zero(S))).join(' '));
  const hows = ['dead', 'dribble', 'tackle', 'header', 'block', 'pass', 'shoot', 'clear'];
  for (const h of hows) line(`Ohne Pass: Beginn nach '${h}'`, (S) => pct(S['zs_' + h] ?? 0, zero(S)));
  line('Pässe gesamt je Spiel', (S) => (S.pass / S.games).toFixed(1));
  line('  zurück (Raumverlust > 0 m)', (S) => pct(S.back, S.pass));
  line('  zurück (> 5 m)', (S) => pct(S.back5, S.pass));
  line('  quer (−5…5 m)', (S) => pct(S.side, S.pass));
  line('  nach vorn (> 5 m)', (S) => pct(S.fwd, S.pass));
  line('Tore je Spiel', (S) => (S.goals / S.games).toFixed(2));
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
const S = { z05: 0, z15: 0, zlong: 0, zshot: 0, games: 0, goals: 0, poss: 0, pp: 0, dur: 0, b0: 0, b1: 0, b3: 0, b6: 0, pass: 0, back: 0, back5: 0, side: 0, fwd: 0 };
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  let P = null;
  const end = (why = 'other') => { if (P) { if (P.n === 0) { const d = m.time - P.t0; S[d < 0.5 ? 'z05' : d < 1.5 ? 'z15' : 'zlong']++; S['ze_' + why] = (S['ze_' + why] ?? 0) + 1; if (P.shot) S.zshot++; S['zs_' + P.how] = (S['zs_' + P.how] ?? 0) + 1; } S.poss++; S.pp += P.n; S.dur += m.time - P.t0; S[P.n === 0 ? 'b0' : P.n <= 2 ? 'b1' : P.n <= 5 ? 'b3' : 'b6']++; } P = null; };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type === 'goal' && !e.ownGoal) S.goals++;
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'pass' && p && e.from && e.to && !(m.setPiece && !m.setPiece.taken)) {
        const dx = (e.to.x - e.from.x) * AD(m, p.team);
        S.pass++; if (dx < 0) S.back++; if (dx < -5) S.back5++; else if (dx > 5) S.fwd++; else S.side++;
        if (P && P.team === p.team) P.n++;
      }
      if (e.type === 'shot' && P && p && P.team === p.team) P.shot = true;
      if (['throwin', 'corner', 'goalkick', 'out', 'foul', 'offside', 'whistle', 'goal'].includes(e.type)) end('dead');
    }
    m.events.length = 0;
    if (m.phase !== 'play' || (m.setPiece && !m.setPiece.taken)) { end(); continue; }
    const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
    if (!c || Math.hypot(c.pos.x - m.ball.pos.x, c.pos.z - m.ball.pos.z) > 1.5) continue;
    if (!P || P.team !== c.team) { const how = !P ? 'dead' : m.ball.lastAction ?? '?'; end('lost'); P = { team: c.team, t0: m.time, n: 0, how }; }
  }
  end();
  S.games++;
}
console.log(JSON.stringify(S));
