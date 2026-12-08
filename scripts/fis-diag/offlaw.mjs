// Abseits-Messung Großfeld (Schritt 8a). node offlaw.mjs <repo> [--set="A.k=v;…"] [--n=400]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 400), PARTS = 4, part = arg('part');
const SELF = new URL(import.meta.url).pathname;

if (part == null) {
  const t0 = Date.now();
  const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
    const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`], { env: { ...process.env, QA_SET: SET } });
    let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
  })));
  const sum = {}; const goals = [];
  for (const o of outs) { for (const [k, v] of Object.entries(o.c)) sum[k] = (sum[k] ?? 0) + v; goals.push(...o.goals); }
  const n = goals.length, mean = goals.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(goals.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  console.log(`SET ${SET || '(keine)'}  Spiele ${n}  Zeit ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(`Tore je Spiel ${mean.toFixed(2)} ± ${(sd / Math.sqrt(n)).toFixed(2)}`);
  for (const k of Object.keys(sum).sort()) console.log(`${k.padEnd(40)} ${(sum[k] / n).toFixed(3)} je Spiel`);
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
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const roles11 = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
const c = {}; const goals = [];
const inc = (k) => (c[k] = (c[k] ?? 0) + 1);
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES.grossfeld, format = pitch.format ?? 11;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...roles11];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  let g = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type === 'goal') g++;
      else if (e.type === 'offside' || e.type === 'offside_missed') {
        inc(e.type === 'offside' ? 'Abseits gepfiffen' : 'Abseits übersehen');
        if (e.why) inc(`${e.type === 'offside' ? 'gepfiffen' : 'übersehen'}: ${e.why} nach ${e.from}${e.kept ? ' (abgefälscht/pariert)' : ''}`);
      } else if (e.type === 'shot') inc('Schüsse');
    }
    m.events.length = 0;
  }
  goals.push(g);
}
console.log(JSON.stringify({ c, goals }));
