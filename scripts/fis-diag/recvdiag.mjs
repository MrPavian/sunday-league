// Druck bei Annahme und Pass – Diagnose (ändert keinen Spielcode): node integdiag.mjs <repo> [--n=30] [--set=…]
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
  const line = (label, f) => console.log(label.padEnd(62) + rows.map(([, S]) => String(f(S)).padStart(11)).join(''));
  console.log(''.padEnd(62) + rows.map(([n]) => n.padStart(11)).join(''));
  line('Tore je Spiel', (S) => (S.goals / S.games).toFixed(2));
  line('Schüsse je Spiel', (S) => (S.shots / S.games).toFixed(1));
  line('Pässe je Spiel', (S) => (S.passes / S.games).toFixed(1));
  line('Zweikämpfe je Spiel', (S) => (S.duels / S.games).toFixed(1));
  line('Angekommene Pässe (Annahme) je Spiel', (S) => (S.rec / S.games).toFixed(1));
  line('Annahme: Gegner < 2 m', (S) => pct(S.r2, S.rec));
  line('Annahme: Gegner < 5 m läuft an (> 1 m/s)', (S) => pct(S.ra5, S.rec));
  line('Annahme: nächster Gegner (Mittel, m)', (S) => (S.rd / S.rec).toFixed(1));
  line('Pass danach (gleicher Spieler): Gegner < 5 m läuft an', (S) => pct(S.pa5, S.pn));
  line('Pass danach: Verteidiger selbst läuft an, < 5 m (> 1 m/s)', (S) => pct(S.po5 ?? 0, S.pn));
  line('Pass danach: Verteidiger selbst läuft an, < 2 m', (S) => pct(S.po2 ?? 0, S.pn));
  line('Pass danach: Gegner < 2 m (egal wie)', (S) => pct(S.pn2 ?? 0, S.pn));
  line('Zeit Annahme → Pass (Mittel, s)', (S) => (S.pt / S.pn).toFixed(2));
  line('  davon frei angenommen (kein Gegner < 5 m läuft an)', (S) => pct(S.freeN, S.pn));
  line('  frei angenommen → beim Pass unter Druck', (S) => pct(S.freeP, S.freeN));
  line('  frei angenommen: Zeit bis Pass (s)', (S) => (S.freeT / S.freeN).toFixed(2));
  const kinds = [...new Set(rows.flatMap(([, S]) => Object.keys(S).filter((k) => k.startsWith('k_'))))];
  for (const k of kinds) line('  Druck beim Pass durch: ' + k.slice(2), (S) => pct(S[k] ?? 0, S.pa5));
  for (const w of ['stil', 'zone', 'side', 'turned', 'touch', 'none']) line(`  Lage beim Pass: ${w} (Anteil / davon Druck < 5 m)`, (S) => pct(S['w_' + w] ?? 0, S.pn) + ' ' + pct(S['wp_' + w] ?? 0, S['w_' + w] ?? 0));
  line('Ballverlust nach Annahme ohne Pass (Anteil)', (S) => pct(S.lost, S.rec));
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
const { attackDir: AD } = await import(`${R}/src/sim/players.js`);
const { styleOf: SO } = await import(`${R}/src/sim/plan.js`);
const { BLOCK: BK } = await import(`${R}/src/sim/block.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const [, pitchId, niv] = FORMATS.find((f) => f[0] === fmt);
const S = { games: 0, goals: 0, shots: 0, duels: 0, passes: 0, rec: 0, r2: 0, ra5: 0, rd: 0, pa5: 0, pt: 0, pn: 0, freeN: 0, freeP: 0, freeT: 0, lost: 0 };
const H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const pressOf = (m, p) => {
  let a5 = false, own5 = false, own2 = false, dmin = 99, who = null, wd = 99;
  for (const o of m.players) {
    if (o.team === p.team || o.role === 'gk' || o.state !== 'normal') continue;
    const rx = o.pos.x - p.pos.x, rz = o.pos.z - p.pos.z, d = Math.hypot(rx, rz);
    dmin = Math.min(dmin, d);
    const vo = -(o.vel.x * rx + o.vel.z * rz) / (d || 1); // nur der Verteidiger läuft an (StatsBomb)
    if (d < 5 && vo > 1) { own5 = true; if (d < 2) own2 = true; }
    if (d < 5 && -((o.vel.x - p.vel.x) * rx + (o.vel.z - p.vel.z) * rz) / (d || 1) > 1) { a5 = true; if (d < wd) { wd = d; who = o; } }
  }
  let kind = null;
  if (who) { const ch = m.chasers?.[who.team]; kind = ch === who.id || (Array.isArray(ch) && ch.includes(who.id)) ? 'chaser' : (m.tactics?.[who.id]?.type ?? 'none'); }
  return { a5, own5, own2, dmin, kind };
};
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  let pend = null, rec = null;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type === 'goal') S.goals++; if (e.type === 'shot') S.shots++; if (e.type === 'pass') S.passes++; if (e.type === 'tackle' || e.type === 'poke' || e.type === 'slide' || e.type === 'scrape') S.duels++;
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'pass') {
        if (rec && p && p.id === rec.id) { const pr = pressOf(m, p); S.pn++; S.pt += m.time - rec.t; { const dt = 1 - p.team, st = SO(m, dt), adv = (m.ball.pos.x * AD(m, dt)) / m.pitch.halfLength; const why = st.pressZone === 'high' || (st.press && !st.pressZone) ? 'stil' : adv < (st.pressZone === 'mid' ? BK.mid : BK.zone) ? 'zone' : Math.abs(p.pos.z) > m.pitch.halfWidth * BK.side ? 'side' : p.facing && p.facing.x * AD(m, p.team) < -0.3 ? 'turned' : p.badTouchAt != null && m.time - p.badTouchAt < BK.touchT ? 'touch' : 'none'; S['w_' + why] = (S['w_' + why] ?? 0) + 1; if (pr.own5) S['wp_' + why] = (S['wp_' + why] ?? 0) + 1; }
        if (pr.own5) S.po5 = (S.po5 ?? 0) + 1; if (pr.own2) S.po2 = (S.po2 ?? 0) + 1; if (pr.dmin < 2) S.pn2 = (S.pn2 ?? 0) + 1; if (pr.a5) { S.pa5++; S['k_' + pr.kind] = (S['k_' + pr.kind] ?? 0) + 1; } if (rec.free) { S.freeN++; S.freeT += m.time - rec.t; if (pr.a5) S.freeP++; } }
        rec = null;
        pend = p && e.targetId && !e.cross ? { team: p.team } : null;
      } else if (pend && (e.type === 'touch' || e.type === 'receive') && p) {
        if (p.team === pend.team && p.role !== 'gk') { const pr = pressOf(m, p); S.rec++; S.rd += Math.min(pr.dmin, 30); if (pr.dmin < 2) S.r2++; if (pr.a5) S.ra5++; rec = { id: p.id, team: p.team, t: m.time, free: !pr.a5 }; }
        pend = null;
      } else if (rec && p && p.team !== rec.team && (e.type === 'touch' || e.type === 'tackle' || e.type === 'poke' || e.type === 'slide' || e.type === 'header')) { S.lost++; rec = null; }
      else if (rec && (e.type === 'shot' || e.type === 'goal' || e.type === 'throwin' || e.type === 'corner' || e.type === 'goalkick' || e.type === 'foul')) rec = null;
    }
    m.events.length = 0;
  }
  S.games++;
}
console.log(JSON.stringify(S));
