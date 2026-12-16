// Rechenzeit je Spiel (ein Prozess, keine Nebenlast): node perfdiag.mjs <format> <n> (R=<repo> für einen anderen Stand)
const R = process.env.R ?? new URL('../..', import.meta.url).pathname.replace(/\/$/, ''); // anderes Repository: R=<pfad>
const [fmt, N] = process.argv.slice(2);
const { createRng } = await import(`${R}/src/core/rng.js`);
const { TEAM_PRESETS } = await import(`${R}/src/data/teams.js`);
const { generateTeam } = await import(`${R}/src/sim/generator.js`);
const { createMatch, stepMatch } = await import(`${R}/src/sim/match.js`);
const { lifted } = await import(`${R}/src/sim/niveau.js`);
const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const FORMATS = { '5er': ['ascheplatz', 1], '7er': ['rasenplatz', 1], '9er': ['sportplatz', 3], grossfeld: ['grossfeld', 5] };
const BENCH = { 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const [pitchId, niv] = FORMATS[fmt];
let ms = 0, steps = 0;
for (let i = 0; i < +N; i++) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t0.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }] });
  const a = performance.now();
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; steps++; }
  ms += performance.now() - a;
}
console.log(`${fmt} ${R}: ${(ms / N).toFixed(0)} ms je Spiel, ${((1000 * ms) / steps).toFixed(1)} µs je Schritt, ${(steps / N).toFixed(0)} Schritte je Spiel`);
