// Diagnose Umschalten nach Ballgewinn: node transdiag.mjs <repo> [--n=60] [--set=…]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 60), PARTS = 4, part = arg('part'), fmt = arg('fmt');
const SELF = new URL(import.meta.url).pathname;
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['9er', 'sportplatz', 3], ['grossfeld', 'grossfeld', 5]];
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const HOW = ['tackle', 'intercept', 'loose', 'keeper', 'out', 'other'];
const KEYS = [...HOW.map((h) => 'how_' + h), 'lostNoPass', 'lostPressed', 'pressedAtWin', 'n', 'lost3', 'shot10', 'goal15', 'fwdFirst', 'passT', 'passN', 'attT', 'attN', 'runs'];

if (part == null) {
  console.log(`SET ${SET || '(keine)'}  je Format ${N} Spiele`);
  for (const [name] of (fmt ? FORMATS.filter((f) => f[0] === fmt) : FORMATS)) {
    const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
      const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`, `--fmt=${name}`], { env: { ...process.env, QA_SET: SET } });
      let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
    })));
    const S = { games: 0, goals: 0, shots: 0, grp: {} };
    for (const o of outs) {
      S.games += o.games; S.goals += o.goals; S.shots += o.shots;
      for (const [g, v] of Object.entries(o.grp)) { S.grp[g] ??= Object.fromEntries(KEYS.map((k) => [k, 0])); for (const k of KEYS) S.grp[g][k] += v[k]; }
    }
    const g = S.games, pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) : '–');
    console.log(`\n=== ${name} (${g} Spiele, Tore ${(S.goals / g).toFixed(2)}, Schüsse ${(S.shots / g).toFixed(1)}) ===`);
    console.log('Ballgewinn im Spiel (Gruppe: Drittel · Gegner ungeordnet = höchstens die Hälfte seiner Feldspieler torseitig vom Ball)');
    console.log('  Gruppe                 je Spiel · weg < 3 s · Schuss < 10 s · Tor < 15 s · 1. Pass nach vorn · Zeit bis 1. Pass · bis letztes Drittel · Läufe nach vorn');
    for (const k of Object.keys(S.grp).sort()) {
      const x = S.grp[k];
      console.log(`  ${''.padEnd(22)} bedrängt beim Gewinn ${pct(x.pressedAtWin, x.n)} % (davon weg < 3 s ${pct(x.lostPressed, x.pressedAtWin)} %, sonst ${pct(x.lost3 - x.lostPressed, x.n - x.pressedAtWin)} %) · Verlust ohne Pass ${pct(x.lostNoPass, x.lost3)} % · wie: ${HOW.map((h) => h + ' ' + pct(x['how_' + h], x.lost3)).join(' ')}`);
      console.log(`  ${k.padEnd(22)} ${(x.n / g).toFixed(1).padStart(7)} · ${pct(x.lost3, x.n).padStart(6)} % · ${pct(x.shot10, x.n).padStart(6)} % · ${pct(x.goal15, x.n).padStart(5)} % · ${pct(x.fwdFirst, x.passN).padStart(6)} % · ${(x.passT / Math.max(1, x.passN)).toFixed(2)} s · ${pct(x.attN, x.n)} % in ${(x.attT / Math.max(1, x.attN)).toFixed(1)} s · ${(x.runs / Math.max(1, x.n)).toFixed(2)}`);
    }
  }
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
const [, pitchId, niv] = FORMATS.find((f) => f[0] === fmt);
const OUT = { games: 0, goals: 0, shots: 0, grp: {} };
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  let seen = 0;
  const wins = [];
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    const tos = m.log?.turnovers ?? [];
    for (; seen < tos.length; seen++) {
      const to = tos[seen];
      for (const w of wins) if (!w.done && !w.closed && w.team !== to.to && m.time - w.t0 < 3) { w.lost3 = true; w.how = HOW.includes(to.how) ? to.how : 'other'; }
      for (const w of wins) if (w.team !== to.to) w.closed = true; // Besitz zu Ende
      if (m.phase !== 'play' || to.how === 'restart') continue;
      const s = attackDir(m, to.to), bx = m.ball.pos.x * s;
      const opp = m.players.filter((p) => p.team !== to.to && p.role !== 'gk' && p.state === 'normal');
      const behind = opp.filter((p) => p.pos.x * s > bx).length; // torseitig vom Ball (aus Sicht des Gewinners: zwischen Ball und Gegnertor)
      const open = behind <= opp.length / 2;
      const grp = `${to.third} · ${open ? 'ungeordnet' : 'geordnet'}`;
      const own = m.players.filter((p) => p.team === to.to && p.role !== 'gk');
      const hold = m.players.find((p) => p.id === m.ball.lastTouch);
      const pressedAtWin = hold ? m.players.some((o) => o.team !== to.to && o.role !== 'gk' && Math.hypot(o.pos.x - hold.pos.x, o.pos.z - hold.pos.z) < 2.2) : false;
      wins.push({ pressedAtWin, team: to.to, t0: m.time, grp, s, x0: new Map(own.map((p) => [p.id, p.pos.x * s])), done: false, closed: false, lost3: false, shot: false, goal: false, pass: null, att: null });
    }
    for (const e of m.events) {
      for (const w of wins) {
        if (w.done) continue;
        const dt = m.time - w.t0;
        if (e.type === 'shot' && !w.closed && dt < 10) { const p = m.players.find((q) => q.id === e.playerId); if (p?.team === w.team) w.shot = true; }
        if (e.type === 'goal' && e.team === w.team && dt < 15) w.goal = true;
        if (e.type === 'pass' && !w.closed && w.pass == null) { const p = m.players.find((q) => q.id === e.playerId); if (p?.team === w.team) w.pass = { t: dt, fwd: e.to ? (e.to.x - e.from.x) * w.s > 5 : false }; }
      }
    }
    for (const w of wins) {
      if (w.done) continue;
      const dt = m.time - w.t0;
      if (w.att == null && !w.closed && m.lastTouchTeam === w.team && m.ball.pos.x * w.s > m.pitch.halfLength / 3) w.att = dt;
      if (dt > 1.5 && w.runs == null) w.runs = m.players.filter((p) => p.team === w.team && w.x0.has(p.id) && p.pos.x * w.s - w.x0.get(p.id) > 5).length;
      if (dt > 15) {
        w.done = true;
        const G = (OUT.grp[w.grp] ??= Object.fromEntries(KEYS.map((k) => [k, 0])));
        G.n++; if (w.pressedAtWin) G.pressedAtWin++; if (w.lost3) { G.lost3++; G['how_' + w.how]++; if (!w.pass || w.pass.t > 3) G.lostNoPass++; if (w.pressedAtWin) G.lostPressed++; } if (w.shot) G.shot10++; if (w.goal) G.goal15++;
        if (w.pass) { G.passN++; G.passT += w.pass.t; if (w.pass.fwd) G.fwdFirst++; }
        if (w.att != null) { G.attN++; G.attT += w.att; }
        G.runs += w.runs ?? 0;
      }
    }
    m.events.length = 0;
  }
  OUT.games++; OUT.goals += m.score[0] + m.score[1]; OUT.shots += m.log.shots.length;
}
console.log(JSON.stringify(OUT));
