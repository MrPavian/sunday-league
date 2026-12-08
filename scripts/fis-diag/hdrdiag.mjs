// I7/I14 Kopfball Großfeld – Diagnose (ändert keinen Spielcode): node hdrdiag.mjs <repo> [--n=200] [--set=file#OBJ.key=val;…]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 200), PARTS = 4, part = arg('part');
const SELF = new URL(import.meta.url).pathname;
const BANDS = [6, 9, 12, 16, 99];
const bandOf = (d) => BANDS.findIndex((b) => d < b);

if (part == null) {
  const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
    const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`], { env: { ...process.env, QA_SET: SET } });
    let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
  })));
  const S = {};
  const add = (a, b) => { for (const [k, v] of Object.entries(b)) { if (typeof v === 'number') a[k] = (a[k] ?? 0) + v; else add((a[k] ??= Array.isArray(v) ? [] : {}), v); } };
  for (const o of outs) add(S, o);
  const g = S.games, f = (x, d = 2) => (x / g).toFixed(d), pc = (a, b) => (b ? ((100 * a) / b).toFixed(1) + ' %' : '–');
  console.log(`SET ${SET || '(keine)'}  Großfeld N5, ${g} Spiele`);
  console.log(`Tore ${f(S.goals)}  Kopfballtore ${f(S.headGoals, 3)} (${pc(S.headGoals, S.goals)})  Ecken ${f(S.corners)}  Tore nach Ecke ${pc(S.cornerGoals, S.corners)} der Ecken  Schüsse ${f(S.shots, 1)}`);
  console.log(`Flanken ${f(S.crosses)}  Erstkontakt: Angr. Kopf ${pc(S.fc.ah, S.crosses)}, Angr. Fuß ${pc(S.fc.af, S.crosses)}, Vert. Kopf ${pc(S.fc.dh, S.crosses)}, Vert. Fuß ${pc(S.fc.df, S.crosses)}, TW ${pc(S.fc.gk, S.crosses)}, keiner/aus ${pc(S.fc.no, S.crosses)}`);
  console.log(`Flanke auf Kopfhöhe ≤ 16 m vor dem Tor: ${pc(S.zone, S.crosses)}; nächster Angreifer dann ≤ 1 m ${pc(S.zone1, S.zone)}, ≤ 2 m ${pc(S.zone2, S.zone)}`);
  console.log('Angreifer-Kopfbälle gegn. Hälfte  Band   je Spiel  sauber  aufs Tor  Tore   Tor/aufs Tor');
  ['0–6', '6–9', '9–12', '12–16', '>16'].forEach((b, i) => {
    const h = S.hb[i] ?? 0, gz = S.hg[i] ?? 0, og = S.ho[i] ?? 0, gl = S.hgoal[i] ?? 0;
    console.log(`  ${b.padEnd(6)} ${f(h).padStart(8)}  ${pc(h - gz, h).padStart(7)}  ${f(og).padStart(7)}  ${f(gl, 3).padStart(6)}  ${pc(gl, og).padStart(8)}`);
  });
  console.log(`Kopfball aufs Tor (Angreifer) Ausgang: Tor ${pc(S.ko.tor, S.kot)}, gehalten ${pc(S.ko.save, S.kot)}, Gegner ${pc(S.ko.def, S.kot)}, daneben/aus ${pc(S.ko.out, S.kot)}, sonst ${pc(S.ko.etc, S.kot)}`);
  console.log(`Kopfballduelle bei Angreifer-Kopfbällen ≤ 12 m: Gegner < 1,5 m ${pc(S.duelNear, S.near12)}`);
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
const pitch = PITCHES.grossfeld;
const roles = [...systemFormation(11, normalizeTactic(TEAM_PRESETS[0].tactic, 11).system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
const S = { games: 0, goals: 0, headGoals: 0, corners: 0, cornerGoals: 0, shots: 0, crosses: 0, fc: { ah: 0, af: 0, dh: 0, df: 0, gk: 0, no: 0 }, zone: 0, zone1: 0, zone2: 0,
  hb: [0, 0, 0, 0, 0], hg: [0, 0, 0, 0, 0], ho: [0, 0, 0, 0, 0], hgoal: [0, 0, 0, 0, 0], ko: { tor: 0, save: 0, def: 0, out: 0, etc: 0 }, kot: 0, duelNear: 0, near12: 0 };
const H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (let i = +part; i < N; i += PARTS) {
  const a = generateTeam(createRng(5000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const b = generateTeam(createRng(6000 + i), TEAM_PRESETS[1], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 9100 + i, pitch, human: false, teams: [{ ...TEAM_PRESETS[0], players: a }, { ...TEAM_PRESETS[1], players: b }] });
  let cross = null, hdr = null, lastCorner = -99, seenCorner = null;
  const closeH = (k) => { if (hdr) { S.ko[k]++; S.kot++; if (k === 'tor') S.hgoal[hdr.band]++; hdr = null; } };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    if (m.setPiece?.type === 'corner' && m.setPiece.taken && m.setPiece.takenAt !== seenCorner) { seenCorner = m.setPiece.takenAt; lastCorner = m.time; S.corners++; }
    for (const e of m.events) {
      if (m.phase === 'shootout') continue;
      const pl = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'goal' && !e.ownGoal) { S.goals++; if (e.via === 'header') S.headGoals++; if (m.time - lastCorner < 8) S.cornerGoals++; }
      if (e.type === 'shot') S.shots++;
      // Ausgang eines Angreifer-Kopfballs aufs Tor
      if (hdr && e !== hdr.ev) {
        if (e.type === 'goal') closeH(e.team === hdr.team ? 'tor' : 'etc');
        else if (e.type === 'save' || e.type === 'catch' || e.type === 'punch') closeH('save');
        else if (['throwin', 'corner', 'goalkick', 'out'].includes(e.type)) closeH('out');
        else if (pl && (e.type === 'touch' || e.type === 'header' || e.type === 'pass' || e.type === 'block')) closeH(pl.team !== hdr.team ? 'def' : 'etc');
      }
      // Erstkontakt nach Flanke
      if (cross && e !== cross.ev) {
        let k = null;
        if (e.type === 'header' && pl) k = pl.team === cross.team ? 'ah' : 'dh';
        else if (e.type === 'catch' || e.type === 'save' || e.type === 'punch') k = 'gk';
        else if (pl && (e.type === 'touch' || e.type === 'shot' || e.type === 'pass' || e.type === 'block')) k = pl.role === 'gk' ? 'gk' : pl.team === cross.team ? 'af' : 'df';
        else if (['throwin', 'corner', 'goalkick', 'out', 'whistle', 'offside', 'foul'].includes(e.type)) k = 'no';
        if (k) { S.fc[k]++; cross = null; }
      }
      if (e.type === 'pass' && e.cross && pl) { S.crosses++; cross = { team: pl.team, ev: e, zone: false }; }
      if (e.type === 'header' && pl && pl.role !== 'gk') {
        const s = attackDir(m, pl.team);
        if (pl.pos.x * s > 0) {
          const d = Math.hypot(s * pitch.halfLength - pl.pos.x, pl.pos.z), bi = bandOf(d);
          S.hb[bi]++; if (e.graze) S.hg[bi]++;
          if (d < 12) { S.near12++; if (m.players.some((o) => o.team !== pl.team && o.role !== 'gk' && H(o.pos, pl.pos) < 1.5)) S.duelNear++; }
          if (e.onGoal) { closeH('etc'); S.ho[bi]++; hdr = { team: pl.team, band: bi, ev: e, t: m.time }; }
        }
      }
    }
    m.events.length = 0;
    if (hdr && m.time - hdr.t > 3) closeH('etc');
    if (cross && !cross.zone && !m.ball.holder && m.ball.pos.y > 1.35 && m.ball.pos.y < 2.4 && m.ball.vel.y < 0) {
      const s = attackDir(m, cross.team);
      if (Math.hypot(s * pitch.halfLength - m.ball.pos.x, m.ball.pos.z) < 16) {
        cross.zone = true; S.zone++;
        const dmin = Math.min(...m.players.filter((q) => q.team === cross.team && q.role !== 'gk').map((q) => H(q.pos, m.ball.pos)));
        if (dmin <= 1) S.zone1++;
        if (dmin <= 2) S.zone2++;
      }
    }
  }
  S.games++;
}
console.log(JSON.stringify(S));
