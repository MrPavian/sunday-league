// Ende geordneter Ballbesitze nach Ursache (#19, docs/FIS-2.0-45-ANGRIFF-2.md): node endsdiag.mjs <format> <n>. Woran enden geordnete Ballbesitze (≥ 4 s, Abgrenzung wie posdiag) ohne Schuss/Aus? Letztes Ereignis davor (≤ 2 s).
const R = process.env.R ?? new URL('../..', import.meta.url).pathname.replace(/\/$/, ''); // anderes Repository: R=<pfad>
for (const part of (process.env.QA_SET ?? '').split(';').filter(Boolean)) {
  const [lhs, val] = part.split('='); const [file, path] = lhs.split('#');
  const mod = await import(`${R}/${file}`); const keys = path.split('.'); let o = mod;
  for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = JSON.parse(val);
}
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
const C = {}; let set = 0;
const add = (k) => (C[k] = (C[k] ?? 0) + 1);
for (let i = 0; i < +N; i++) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t0.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }] });
  let P = null; const hist = [];
  const team = (id) => m.players.find((q) => q.id === id)?.team;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    let stop = false;
    for (const e of m.events) {
      if (e.playerId != null) hist.push({ t: m.time, type: e.type, team: team(e.playerId) });
      if (e.type === 'shot' || ['throwin', 'corner', 'goalkick', 'out', 'foul', 'offside', 'whistle'].includes(e.type)) stop = true;
    }
    m.events.length = 0;
    while (hist.length && m.time - hist[0].t > 2) hist.shift();
    if (stop || m.phase !== 'play') { P = null; continue; }
    const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
    if (!c || (c.role === 'gk' && m.ball.holder)) continue;
    if (Math.hypot(c.pos.x - m.ball.pos.x, c.pos.z - m.ball.pos.z) >= 1.5) continue;
    if (P && P.team !== c.team && m.time - P.t0 >= 4) {
      set++;
      // letztes Ereignis der Ballbesitz-Mannschaft bzw. Ballgewinn des Gegners
      const own = [...hist].reverse().find((h) => h.team === P.team && ['pass', 'miscontrol', 'whiff', 'header', 'touch', 'block', 'save'].includes(h.type));
      const opp = [...hist].reverse().find((h) => h.team === c.team && ['tackle', 'poke_won', 'slide', 'poke', 'header', 'block', 'save'].includes(h.type));
      let k;
      if (own && own.type === 'miscontrol') k = 'eigener Verspringer';
      else if (own && own.type === 'whiff') k = 'eigenes Luftloch';
      else if (opp && (opp.type === 'poke_won' || opp.type === 'poke')) k = 'Gegner stochert';
      else if (opp && (opp.type === 'tackle' || opp.type === 'slide')) k = 'Gegner grätscht/Zweikampf';
      else if (opp && opp.type === 'header') k = 'Kopfball Gegner';
      else if (own && own.type === 'header') k = 'eigener Kopfball';
      else if (own && own.type === 'pass') k = 'Pass (abgefangen/zu weit)';
      else if (opp && (opp.type === 'block' || opp.type === 'save')) k = 'Block/Parade';
      else k = 'abgelaufen/sonst';
      add(k);
    }
    if (!P || P.team !== c.team) P = { team: c.team, t0: m.time };
  }
}
console.log(`${fmt} ${N} Spiele: geordnete Ballbesitze, die beim Gegner enden: ${(set / N).toFixed(1)} je Spiel`);
for (const [k, v] of Object.entries(C).sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(28)} ${(v / N).toFixed(2)} je Spiel  ${((100 * v) / set).toFixed(1)} %`);
