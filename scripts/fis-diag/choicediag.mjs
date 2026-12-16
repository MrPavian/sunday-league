// Folgeauftrag 6 Teil 2: Aktionswahl am Ball je Spielerwert-Drittel (Feldspieler, beide „ausgewogen“, Kader/Seeds wie qa-fis B).
// Ballbesitz-Phase = Spieler ist ball.lastTouch (Ballführen setzt lastTouch je Kontakt); Ende: Pass, Schuss, Verlust (nächster Halter Gegner ohne eigenen Pass/Schuss), Sonstiges.
// node choicediag.mjs <format> <n>   (R=<repo> für einen anderen Stand)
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
const { shotXg } = await import(`${R}/src/sim/chances.js`);
const { attackDir } = await import(`${R}/src/sim/players.js`);
const FORMATS = { '5er': ['ascheplatz', 1], '7er': ['rasenplatz', 1], '9er': ['sportplatz', 3], grossfeld: ['grossfeld', 5] };
const BENCH = { 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const [pitchId, niv] = FORMATS[fmt];
const spells = []; // {a:{passing,technique,shooting}, out, dur, carry, gain, through, lofted, ok, xg, u}
for (let i = 0; i < +N; i++) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t0.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }] });
  const P = (id) => m.players.find((q) => q.id === id);
  const hl = m.pitch.halfLength;
  let cur = null, open = null; // open = gespielter Pass, wartet auf nächste Berührung
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (!cur || e.playerId !== cur.id) continue;
      const p = P(cur.id); if (!p) continue;
      const d = attackDir(m, p.team);
      if (e.type === 'pass' && !e.longThrow) { cur.out = 'pass'; cur.gain = e.to ? (e.to.x - e.from.x) * d : 0; cur.through = e.through ? 1 : 0; cur.lofted = e.lofted ? 1 : 0; cur.cross = e.cross ? 1 : 0; open = cur; }
      else if (e.type === 'shot') { cur.out = 'shot'; cur.xg = shotXg(m, p, {}); }
      else if (e.type === 'trick') { cur.trick = 1; cur.trickOk = e.ok ? 1 : 0; }
    }
    m.events.length = 0;
    if (open && m.ball.lastTouch != null && m.ball.lastTouch !== open.id) { const r = P(m.ball.lastTouch); open.ok = r && r.team === open.team ? 1 : 0; open = null; }
    if (m.phase !== 'play') { if (cur && !cur.out) cur.out = 'other'; if (cur) { spells.push(cur); cur = null; } open = null; continue; }
    const h = m.ball.lastTouch;
    if (cur && h !== cur.id) {
      const p = P(cur.id);
      if (p) { cur.carry = (p.pos.x - cur.x0) * attackDir(m, p.team); cur.dur = m.time - cur.t0; }
      if (!cur.out) { const o = h != null ? P(h) : null; cur.out = o && o.team !== cur.team ? 'lost' : 'other'; }
      spells.push(cur); cur = null;
    }
    if (!cur && h != null) { const p = P(h); if (p && p.role !== 'gk') cur = { id: p.id, team: p.team, role: p.role, a: { ...p.attrs }, t0: m.time, x0: p.pos.x, u: (p.pos.x * attackDir(m, p.team)) / hl }; }
  }
}
// loose: Ball frei ohne Pass/Schuss = Ballverlust beim Dribbeln/Stochern, zählt als Verlust
const fmtP = (x) => (100 * x).toFixed(1);
console.log(`${fmt} ${N} Spiele, ${spells.length} Ballbesitz-Phasen von Feldspielern`);
for (const attr of ['passing', 'technique', 'shooting']) {
  // Drittel innerhalb jeder Rolle (sonst misst man Stürmer gegen Verteidiger), dann zusammengelegt
  const th = [[], [], []];
  for (const role of new Set(spells.map((r) => r.role))) {
    const rs = spells.filter((r) => r.role === role).sort((x, y) => x.a[attr] - y.a[attr]); const n = rs.length;
    th[0].push(...rs.slice(0, n / 3 | 0)); th[1].push(...rs.slice(n / 3 | 0, 2 * n / 3 | 0)); th[2].push(...rs.slice(2 * n / 3 | 0));
  }
  const avg = (g, f) => g.reduce((s, r) => s + f(r), 0) / (g.length || 1);
  const share = (g, out) => avg(g, (r) => (r.out === out ? 1 : 0));
  const sub = (g, out) => g.filter((r) => r.out === out);
  const L = (name, f) => console.log(`  ${name.padEnd(32)} ${th.map(f).join(' / ')}`);
  console.log(` nach ${attr} (Wert ${th.map((g) => avg(g, (r) => r.a[attr]).toFixed(2)).join(' / ')})`);
  L('Pass %', (g) => fmtP(share(g, 'pass')));
  L('Schuss %', (g) => fmtP(share(g, 'shot')));
  L('Verlust (Gegner/frei) %', (g) => fmtP(share(g, 'lost') + share(g, 'loose')));
  L('Sonstiges %', (g) => fmtP(share(g, 'other')));
  L('Trick je Phase %', (g) => fmtP(avg(g, (r) => r.trick ?? 0)));
  L('Trick gelingt %', (g) => fmtP(avg(g.filter((r) => r.trick), (r) => r.trickOk)));
  L('Haltezeit s', (g) => avg(g, (r) => r.dur ?? 0).toFixed(2));
  L('Raumgewinn Dribbling m', (g) => avg(g, (r) => r.carry ?? 0).toFixed(2));
  L('Pass: Raumgewinn m', (g) => avg(sub(g, 'pass'), (r) => r.gain).toFixed(2));
  L('Pass: Steilpass %', (g) => fmtP(avg(sub(g, 'pass'), (r) => r.through)));
  L('Pass: hoch %', (g) => fmtP(avg(sub(g, 'pass'), (r) => r.lofted)));
  L('Pass: kommt an %', (g) => fmtP(avg(sub(g, 'pass').filter((r) => r.ok != null), (r) => r.ok)));
  L('Schuss: xG je Schuss', (g) => avg(sub(g, 'shot'), (r) => r.xg).toFixed(3));
  L('Schuss: Anzahl', (g) => String(sub(g, 'shot').length));
  L('Phase im letzten Drittel %', (g) => fmtP(avg(g, (r) => (r.u > 1 / 3 ? 1 : 0))));
  L('Letztes Drittel: Schuss %', (g) => fmtP(share(g.filter((r) => r.u > 1 / 3), 'shot')));
}
