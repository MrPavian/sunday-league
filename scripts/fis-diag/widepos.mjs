// Wer steht im Ballbesitz außen vorn? node widepos.mjs <repo> <n>
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname), N = +process.argv[3], SET = process.argv[4] ?? '';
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
const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, 11);
const roles = [...systemFormation(11, t0.system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
console.log('System', t0.system, JSON.stringify(systemFormation(11, t0.system).map((f) => [f.role, f.x?.toFixed?.(2), f.z?.toFixed?.(2)])));
const H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const T = { n: 0, dx: 0, z: 0, types: {}, sup: 0 };
const S = { fr: 0, wide: 0, wideFree: 0, wideAny: 0, wideFreeAny: 0, byRole: {} , zAbs: {} };
for (let i = 0; i < N; i++) {
  const a = generateTeam(createRng(5000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const b = generateTeam(createRng(6000 + i), TEAM_PRESETS[1], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 9100 + i, pitch, human: false, teams: [{ ...TEAM_PRESETS[0], players: a }, { ...TEAM_PRESETS[1], players: b }] });
  let k = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); m.events.length = 0;
    if (m.phase !== 'play' || ++k % 30) continue;
    const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
    if (!c || c.role === 'gk' || H(c.pos, m.ball.pos) > 1.5) continue;
    const s = attackDir(m, c.team);
    if (c.pos.x * s < 0) continue; // Ball in der gegnerischen Hälfte
    S.fr++;
    const mates = m.players.filter((t) => t.team === c.team && t !== c && t.role !== 'gk' && t.state === 'normal');
    const w = mates.filter((t) => Math.abs(t.pos.z) > W * 0.4 && t.pos.x * s > L * 0.2 && (t.pos.x - c.pos.x) * s > -1);
    const free = w.filter((t) => !m.players.some((o) => o.team !== c.team && H(o.pos, t.pos) < 3.5));
    S.wide += w.length; S.wideFree += free.length; if (w.length) S.wideAny++; if (free.length) S.wideFreeAny++;
    for (const t of mates) if (t.role === 'mid' && Math.abs(t.home.z) > W * 0.3) { T.n++; T.dx += (t.pos.x - c.pos.x) * s; T.z += Math.abs(t.pos.z) / W; const ty = m.tactics?.[t.id]?.type ?? '-'; T.types[ty] = (T.types[ty] ?? 0) + 1; if (t.supportSpot && t.supportTimer > 0) T.sup++; }
    for (const t of mates) { S.byRole[t.role] = (S.byRole[t.role] ?? 0) + Math.abs(t.pos.z) / W; S.zAbs[t.role] = (S.zAbs[t.role] ?? 0) + 1; }
  }
}
const pc = (a) => ((100 * a) / S.fr).toFixed(1) + ' %';
console.log(`Bilder mit Ball in gegn. Hälfte: ${S.fr}`);
console.log(`Mitspieler außen vorn (|z|>0,4 B, x>0,2 L, nicht hinter dem Ball): ${(S.wide / S.fr).toFixed(2)} je Bild; mind. einer ${pc(S.wideAny)}; frei (3,5 m) mind. einer ${pc(S.wideFreeAny)}`);
console.log('mittlere |z|/halbe Breite je Rolle:', Object.fromEntries(Object.entries(S.byRole).map(([r, v]) => [r, (v / S.zAbs[r]).toFixed(2)])));
console.log(`Außen-Mittelfeld: vor dem Ball im Mittel ${(T.dx / T.n).toFixed(1)} m, |z| ${(T.z / T.n).toFixed(2)}, Freilaufen aktiv ${(100 * T.sup / T.n).toFixed(0)} %, Aufträge`, JSON.stringify(Object.fromEntries(Object.entries(T.types).map(([k, v]) => [k, (100 * v / T.n).toFixed(0) + '%']))));
