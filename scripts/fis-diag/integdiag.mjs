// Phase 4 Gesamtintegration – Diagnose (ändert keinen Spielcode): node integdiag.mjs <repo> [--n=30] [--set=…]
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
  const per = (a, g) => (a / g).toFixed(1);
  const line = (label, f) => console.log(label.padEnd(58) + rows.map(([, S]) => String(f(S)).padStart(13)).join(''));
  console.log(''.padEnd(58) + rows.map(([n]) => n.padStart(13)).join(''));
  line('Ballknäuel: ≥ 4 Feldspieler im Umkreis 3 m (Zeitanteil)', (S) => pct(S.knot4, S.frames));
  line('Ballknäuel: ≥ 6 Feldspieler im Umkreis 5 m (Zeitanteil)', (S) => pct(S.knot6, S.frames));
  line('Feldspieler im Umkreis 5 m um den Ball (Mittel)', (S) => (S.near5 / S.frames).toFixed(2));
  line('Laufwege: Mitspielerpaare < 1,5 m (je Bild, ohne Ball-Umkreis 5 m)', (S) => (S.pairs / S.frames).toFixed(3));
  line('Positionstreue: Abstand zum Systemplatz (Mittel, m)', (S) => (S.homeDist / S.homeN).toFixed(1));
  line('  davon > halbe Platzlänge weg (Anteil)', (S) => pct(S.homeFar, S.homeN));
  line('Team- gegen Spieler-KI: läuft ≥ 1 s vom Auftrag weg (je Spiel)', (S) => per(S.conflict, S.games));
  line('Einzelaktionen: Dribblings ≥ 2 s je Spiel', (S) => per(S.dribble2, S.games));
  line('Einzelaktionen: Tricks/Täuschungen je Spiel', (S) => per(S.tricks, S.games));
  line('Pässe je Spiel', (S) => per(S.passes, S.games));
  line('Passquote (gezielt, angekommen)', (S) => pct(S.passOk, S.passTgt));
  line('Pässe mit Gegner < 2 m beim Abspiel', (S) => pct(S.passPress, S.passTgt));
  line('Aktiver Druck: Gegner < 5 m läuft auf ihn zu (> 1 m/s)', (S) => pct(S.act5, S.passTgt));
  line('Aktiver Druck: Gegner < 2 m läuft auf ihn zu (> 1 m/s)', (S) => pct(S.act2, S.passTgt));
  line('Gegner < 2 m vor ihm (Richtung Tor)', (S) => pct(S.front2, S.passTgt));
  line('Zweikämpfe (Stochern + Grätsche) je Spiel', (S) => per(S.duels, S.games));
  line('Tore je Spiel', (S) => (S.goals / S.games).toFixed(2));
  line('Schüsse je Spiel', (S) => per(S.shots, S.games));
  line('Rechenzeit je Spiel (ms)', (S) => (S.ms / S.games).toFixed(0));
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
const [, pitchId, niv] = FORMATS.find((f) => f[0] === fmt);
const S = { games: 0, frames: 0, knot4: 0, knot6: 0, near5: 0, pairs: 0, homeDist: 0, homeN: 0, homeFar: 0, conflict: 0, dribble2: 0, tricks: 0, passes: 0, passTgt: 0, passOk: 0, passPress: 0, act5: 0, act2: 0, front2: 0, duels: 0, goals: 0, shots: 0, ms: 0 };
const H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  const away = new Map(); // id -> seit wann vom Auftrag weg
  let spell = null; // { id, t0 }
  let pend = null;
  let k = 0;
  const t0 = performance.now();
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type === 'pass') {
        S.passes++;
        const p = m.players.find((q) => q.id === e.playerId);
        if (e.targetId && p && !e.cross) {
          S.passTgt++;
          const near = m.players.some((o) => o.team !== p.team && o.role !== 'gk' && H(o.pos, p.pos) < 2);
          if (near) S.passPress++;
          let a5 = false, a2 = false, f2 = false;
          const s0 = p.team === 0 ? (m.sidesSwapped ? -1 : 1) : (m.sidesSwapped ? 1 : -1);
          for (const o of m.players) {
            if (o.team === p.team || o.role === 'gk' || o.state !== 'normal') continue;
            const rx = o.pos.x - p.pos.x, rz = o.pos.z - p.pos.z, d = Math.hypot(rx, rz);
            if (d >= 5) continue;
            const v = -((o.vel.x - p.vel.x) * rx + (o.vel.z - p.vel.z) * rz) / (d || 1);
            if (v > 1) { a5 = true; if (d < 2) a2 = true; }
            if (d < 2 && rx * s0 > 0) f2 = true; // vor ihm (Richtung gegnerisches Tor)
          }
          if (a5) S.act5++;
          if (a2) S.act2++;
          if (f2) S.front2++;
          pend = { team: p.team, target: e.targetId };
        } else pend = null;
      } else if (pend && (e.type === 'touch' || e.type === 'receive')) {
        const q = m.players.find((x) => x.id === e.playerId);
        if (q) { if (q.team === pend.team) S.passOk++; pend = null; }
      }
      if (e.type === 'trick' || e.type === 'beaten') S.tricks++;
      if (e.type === 'tackle' || e.type === 'poke' || e.type === 'slide' || e.type === 'scrape') S.duels++;
      if (e.type === 'goal') S.goals++;
      if (e.type === 'shot') S.shots++;
    }
    m.events.length = 0;
    // Dribbling: derselbe Spieler hat den Ball ≥ 2 s am Fuß.
    const lt = m.ball.lastTouch, carrier = lt && m.players.find((q) => q.id === lt);
    const onBall = carrier && H(carrier.pos, m.ball.pos) < 1.5;
    if (onBall && (!spell || spell.id !== lt)) { if (spell && m.time - spell.t0 >= 2) S.dribble2++; spell = { id: lt, t0: m.time }; }
    else if (!onBall && spell) { if (m.time - spell.t0 >= 2) S.dribble2++; spell = null; }
    if (m.phase !== 'play' || ++k % 6) continue;
    S.frames++;
    const field = m.players.filter((p) => p.role !== 'gk' && p.state === 'normal');
    const d3 = field.filter((p) => H(p.pos, m.ball.pos) < 3).length, d5 = field.filter((p) => H(p.pos, m.ball.pos) < 5).length;
    if (d3 >= 4) S.knot4++;
    if (d5 >= 6) S.knot6++;
    S.near5 += d5;
    for (let a = 0; a < field.length; a++) for (let b = a + 1; b < field.length; b++) {
      const p = field[a], q = field[b];
      if (p.team === q.team && H(p.pos, q.pos) < 1.5 && H(p.pos, m.ball.pos) > 5 && H(q.pos, m.ball.pos) > 5) S.pairs++;
    }
    for (const p of field) {
      if (p.home) {
        const hx = p.home.x, hz = p.home.z;
        const d = Math.hypot(p.pos.x - hx, p.pos.z - hz);
        S.homeDist += d; S.homeN++; if (d > m.pitch.halfLength) S.homeFar++;
      }
      const g = m.tactics?.[p.id];
      if (g && Number.isFinite(g.x)) {
        const dx = g.x - p.pos.x, dz = g.z - p.pos.z, dist = Math.hypot(dx, dz), v = Math.hypot(p.vel.x, p.vel.z);
        const against = dist > 3 && v > 1.5 && (p.vel.x * dx + p.vel.z * dz) / (dist * v) < -0.3;
        if (against) { if (!away.has(p.id)) away.set(p.id, m.time); else if (m.time - away.get(p.id) >= 1 && away.get(p.id) !== -1) { S.conflict++; away.set(p.id, -1); } }
        else away.delete(p.id);
      }
    }
  }
  S.ms += performance.now() - t0;
  S.games++;
}
console.log(JSON.stringify(S));
