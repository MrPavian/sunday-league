// gross.mjs (wie klein.mjs, Großfeld, Startwerte ab 1140000): Elfmeter und Ergebnisse mit neuen Spielen. Vorlage: klein.mjs <dir> <Platz> <Variante: heute|ohneCONTACT> <Teil>: 60 Spiele je Teil, gemischte Spielweisen, KI-Trainer an, neue Startwerte ab 1140000. Prüft „Tore −5 %“ und „Fouls −20 %“ gegen Version 173 auf den kleinen Plätzen.
const [dir, platz, name, teil] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`);
await I('career/career.js');
if (name === 'ohneCONTACT') { const o = (await I('sim/contact.js')).CONTACT; if (o?.on !== true) throw new Error('CONTACT ist nicht an'); o.on = false; }
const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { generateTeam } = await I('sim/generator.js'), { systemFormation, systemsFor, STYLE_IDS } = await I('sim/tactics.js'), { TEAM_PRESETS } = await I('data/teams.js'), { createRng } = await I('core/rng.js');
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const pitch = PITCHES[platz], format = pitch.format ?? 5, tiers = { ok: 0.12, gut: 0.36, stark: 0.36, dorfstar: 0.13, superstar: 0.03 }, S = Object.keys(systemsFor(format)), out = [];
for (let i = +teil * 60; i < +teil * 60 + 60; i++) {
  const rng = createRng(1140000 + i), slot = [0, 1].map(() => Math.floor(rng.next() * TEAM_PRESETS.length)), sys = S[i % S.length], roles = [...systemFormation(format, sys).map((f) => f.role), ...BENCH[format]];
  const st = [STYLE_IDS[i % 7], STYLE_IDS[(i + 1 + Math.floor(i / 7) % 6) % 7]];
  const m = createMatch({ seed: 1150000 + i, pitch, human: false, duration: matchDuration(pitch), teams: slot.map((s, k) => ({ ...generateTeam(createRng(1160000 + 2 * i + k), TEAM_PRESETS[s], roles, { tierWeights: tiers }), tactic: { system: sys, style: st[k] } })) });
  const c = {}; while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) { const k = e.type === 'setpiece' ? 'sp_' + e.kind : e.type; c[k] = (c[k] ?? 0) + 1; } m.events.length = 0; }
  out.push({ i, tore: [...m.score], c });
}
console.log(JSON.stringify(out));
