// schalter.mjs <dir> <Name|basis> <datei> <Teil 0..>: Großfeld, 12 Spiele je Teil mit einem Schalter aus (Name.on = false), gleiche Startwerte je Teil. Zählt Kennzahlen je Spiel.
const [dir, name, datei, teil] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`);
await I('career/career.js');
if (name !== 'basis') { const o = (await I(datei))[name]; if (o?.on !== true) throw new Error(name + ' ist nicht an'); o.on = false; }
const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { generateTeam } = await I('sim/generator.js'), { normalizeTactic, systemFormation, STYLE_IDS } = await I('sim/tactics.js'), { TEAM_PRESETS } = await I('data/teams.js'), { createRng } = await I('core/rng.js');
const pitch = PITCHES.grossfeld, BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], tiers = { ok: 0.12, gut: 0.36, stark: 0.36, dorfstar: 0.13, superstar: 0.03 }, out = [];
for (let i = +teil * 12; i < +teil * 12 + 12; i++) {
  const rng = createRng(940000 + i), slot = [0, 1].map(() => Math.floor(rng.next() * TEAM_PRESETS.length)), sys = normalizeTactic(TEAM_PRESETS[slot[0]].tactic, 11).system, roles = [...systemFormation(11, sys).map((f) => f.role), ...BENCH];
  const st = [STYLE_IDS[i % 7], STYLE_IDS[(i + 1 + Math.floor(i / 7) % 6) % 7]];
  const m = createMatch({ seed: 950000 + i, pitch, human: false, duration: matchDuration(pitch), teams: slot.map((s, k) => ({ ...generateTeam(createRng(960000 + 2 * i + k), TEAM_PRESETS[s], roles, { tierWeights: tiers }), tactic: { system: sys, style: st[k] } })) });
  const c = {}; while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) { const k = e.type === 'setpiece' ? 'sp_' + e.kind : e.type; c[k] = (c[k] ?? 0) + 1; } m.events.length = 0; }
  out.push({ i, st, tore: [...m.score], c });
}
console.log(JSON.stringify(out));
