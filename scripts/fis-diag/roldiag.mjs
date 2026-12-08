// Rollenverhalten – Diagnose je Feinrolle (ändert keinen Spielcode): node roldiag.mjs <repo> [--n=12] [--pitch=grossfeld] [--sys=4-4-2,4-3-3] [--niv=5] [--set=…]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 12), PARTS = 4, part = arg('part');
const PITCH = arg('pitch') ?? 'grossfeld', NIV = +(arg('niv') ?? 5);
const SELF = new URL(import.meta.url).pathname;
const ORDER = ['TW', 'IV', 'AV', '6', '8', '10', 'FL', 'MS', 'FS'];

if (part == null) {
  const { SYSTEMS } = await import(`${R}/src/sim/tactics.js`);
  const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
  const fmt = PITCHES[PITCH].format ?? 5;
  const systems = (arg('sys') ?? Object.keys(SYSTEMS[fmt] ?? {}).join(',')).split(',');
  const jobs = [];
  for (const sys of systems) for (let k = 0; k < PARTS; k++) jobs.push([sys, k]);
  const outs = await Promise.all(jobs.map(([sys, k]) => new Promise((res) => {
    const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`, `--pitch=${PITCH}`, `--niv=${NIV}`, `--sys1=${sys}`], { env: { ...process.env, QA_SET: SET } });
    let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
  })));
  const A = {};
  for (const o of outs) for (const [r, v] of Object.entries(o)) { A[r] ??= {}; for (const [k, x] of Object.entries(v)) A[r][k] = (A[r][k] ?? 0) + x; }
  const roles = ORDER.filter((r) => A[r]);
  console.log(`SET ${SET || '(keine)'}  ${PITCH} Niveau ${NIV}, Systeme ${systems.join(' ')}, je System ${N} Spiele`);
  const line = (label, f) => console.log(label.padEnd(50) + roles.map((r) => String(f(A[r])).padStart(8)).join(''));
  console.log(''.padEnd(50) + roles.map((r) => r.padStart(8)).join(''));
  const pg = (k, d = 1) => (S) => ((S[k] ?? 0) / S.pg).toFixed(d);
  const avg = (k, n, d = 1) => (S) => ((S[k] ?? 0) / (S[n] || 1)).toFixed(d);
  const pc = (a, b) => (S) => (S[b] ? ((100 * (S[a] ?? 0)) / S[b]).toFixed(0) + '%' : '–');
  line('Spieler-Spiele', (S) => S.pg);
  line('Ballbesitz: vor dem Ball (m, Mittel)', avg('ownDx', 'ownN'));
  line('Ballbesitz: Abstand zum eigenen Tor (m)', avg('ownDepth', 'ownN'));
  line('Ballbesitz: |z| / halbe Breite', avg('ownZ', 'ownN', 2));
  line('gegen den Ball: vor dem Ball (m)', avg('oppDx', 'oppN'));
  line('gegen den Ball: Abstand zum eigenen Tor (m)', avg('oppDepth', 'oppN'));
  line('gegen den Ball: |z| / halbe Breite', avg('oppZ', 'oppN', 2));
  line('Laufweg je Spiel (m)', pg('dist', 0));
  line('  Anteil > 7 m/s (≈ 25 km/h)', pc('fastD', 'dist'));
  line('Ballkontakte (touch-Ereignisse) je Spiel', pg('touch'));
  line('Pässe je Spiel', pg('pass'));
  line('  nach vorn (> 5 m)', pc('passFwd', 'pass'));
  line('  angekommen', pc('passOk', 'passT'));
  line('Steilpässe je Spiel', pg('through', 2));
  line('Flanken je Spiel', pg('cross', 2));
  line('Dribblings ≥ 2 s je Spiel', pg('drib', 2));
  line('Trick gelungen je Spiel', pg('beat', 2));
  line('Ballverluste je Spiel', pg('lost', 2));
  line('Zweikämpfe (Tackling) je Spiel', pg('duel', 2));
  line('Ballgewinne je Spiel', pg('win', 2));
  line('Kopfbälle je Spiel', pg('head', 2));
  line('Schüsse je Spiel', pg('shot', 2));
  line('Tore je Spiel', pg('goal', 3));
  line('Paraden/Fänge je Spiel (TW)', pg('save', 2));
  line('TW ausgespielt (1-gegen-1 verloren) je Spiel', pg('beatenTW', 2));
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
const { teamRoles } = await import(`${R}/src/sim/roles.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const sys = arg('sys1');
const pitch = PITCHES[PITCH], fmt = pitch.format ?? 5, L = pitch.halfLength, W = pitch.halfWidth;
const t = normalizeTactic({ ...TEAM_PRESETS[0].tactic, system: sys }, fmt);
const roles = [...systemFormation(fmt, t.system).map((f) => f.role), ...(BENCH[fmt] ?? [])];
const A = {};
const H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (let i = +part; i < N; i += PARTS) {
  const kader = (k) => generateTeam(createRng(3000 + i * 2 + k), TEAM_PRESETS[k], roles).players.map((p) => lifted(p, NIV));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(0), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(1), tactic: { system: t.system, style: 'ausgewogen' } }] });
  const roleMap = new Map([...teamRoles(m, 0), ...teamRoles(m, 1)]);
  const R0 = (p) => roleMap.get(p.id)?.role;
  const S = (p) => { const r = R0(p); return r ? (A[r] ??= { pg: 0 }) : null; };
  const add = (p, k, v = 1) => { const s = p && S(p); if (s) s[k] = (s[k] ?? 0) + v; };
  for (const p of m.players) { const s = S(p); if (s) s.pg++; }
  let pend = null, carrier = null, spell = null, k = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (m.phase === 'shootout') continue;
      if (e.type === 'goal' && !e.ownGoal && e.scorerId != null) { const g = m.players.find((q) => q.id === e.scorerId); if (g) add(g, 'goal'); }
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (!p) continue;
      if (e.type === 'pass') {
        add(p, 'pass');
        if (e.to && e.from && (e.to.x - e.from.x) * attackDir(m, p.team) > 5) add(p, 'passFwd');
        if (e.through) add(p, 'through');
        if (e.cross) add(p, 'cross');
        if (e.targetId && !e.cross) { add(p, 'passT'); pend = { p, team: p.team }; } else pend = null;
      } else if (pend && (e.type === 'touch' || e.type === 'receive')) { if (p.team === pend.team) add(pend.p, 'passOk'); pend = null; }
      if (e.type === 'touch' || e.type === 'receive') add(p, 'touch');
      if (e.type === 'shot') add(p, 'shot');
      if (e.type === 'header') add(p, 'head');
      if (e.type === 'tackle' || e.type === 'poke' || e.type === 'slide' || e.type === 'scrape') add(p, 'duel');
      if (e.type === 'trick' && e.ok) add(p, 'beat');
      if (e.type === 'beaten') add(p, 'beatenTW');
      if (e.type === 'save' || e.type === 'catch' || e.type === 'punch') add(p, 'save');
    }
    m.events.length = 0;
    if (m.phase !== 'play') { carrier = null; continue; }
    // Ballführender, Ballgewinn/-verlust, Dribbling ≥ 2 s
    const lt = m.ball.lastTouch, c = lt != null ? m.players.find((q) => q.id === lt) : null;
    const on = c && (m.ball.holder === c.id || H(c.pos, m.ball.pos) < 1.5);
    if (on && carrier !== c) {
      if (carrier && carrier.team !== c.team) { add(c, 'win'); add(carrier, 'lost'); }
      if (spell && m.time - spell.t0 >= 2 && spell.p.role !== 'gk') add(spell.p, 'drib');
      carrier = c; spell = { p: c, t0: m.time };
    }
    // Laufweg und Stellung (jedes 6. Bild)
    for (const p of m.players) {
      if (p.state === 'off') continue;
      const v = Math.hypot(p.vel.x, p.vel.z);
      add(p, 'dist', v / 60);
      if (v > 7) add(p, 'fastD', v / 60);
    }
    if (++k % 6) continue;
    const poss = carrier?.team;
    if (poss == null) continue;
    for (const p of m.players) {
      if (p.state !== 'normal') continue;
      const s = attackDir(m, p.team), dx = (p.pos.x - m.ball.pos.x) * s, depth = L + p.pos.x * s, z = Math.abs(p.pos.z) / W;
      if (p.team === poss) { add(p, 'ownDx', dx); add(p, 'ownDepth', depth); add(p, 'ownZ', z); add(p, 'ownN'); }
      else { add(p, 'oppDx', dx); add(p, 'oppDepth', depth); add(p, 'oppZ', z); add(p, 'oppN'); }
    }
  }
}
console.log(JSON.stringify(A));
