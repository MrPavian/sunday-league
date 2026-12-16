// Geordnete Ballbesitze (≥ 4 s): Ende, Strafraum erreicht, Pässe, Mitspieler vor dem Ball, Tore – Diagnose (ändert keinen Spielcode): node posdiag.mjs <repo> [--n=30] [--set=…]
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
  const line = (label, f) => console.log(label.padEnd(58) + rows.map(([, S]) => String(f(S)).padStart(11)).join(''));
  const per = (k, d = 1) => (S) => ((S[k] ?? 0) / S.games).toFixed(d);
  console.log(''.padEnd(58) + rows.map(([n]) => n.padStart(11)).join(''));
  line('Ballbesitze je Spiel', per('poss'));
  line('  davon ≥ 4 s (geordneter Angriff)', (S) => pct(S.set, S.poss));
  line('Geordnete Ballbesitze: Ende mit Schuss', (S) => pct(S.e_shot, S.set));
  line('  Ende: Pass abgefangen / verloren', (S) => pct(S.e_int, S.set));
  line('  Ende: Ball im Zweikampf/Dribbling verloren', (S) => pct(S.e_duel, S.set));
  line('  Ende: Aus / Foul / Abseits', (S) => pct(S.e_out, S.set));
  line('  erreicht: Angriffsdrittel', (S) => pct(S.r_third, S.set));
  line('  erreicht: Strafraum mit Ball', (S) => pct(S.r_box, S.set));
  line('  Dauer (Mittel, s)', (S) => (S.dur / S.set).toFixed(1));
  line('Pässe im geordneten Angriff je Besitz', (S) => (S.p_all / S.set).toFixed(1));
  line('  nach vorn (> 5 m Raumgewinn)', (S) => pct(S.p_fwd, S.p_all));
  line('  quer (−5…5 m)', (S) => pct(S.p_side, S.p_all));
  line('  zurück (< −5 m)', (S) => pct(S.p_back, S.p_all));
  line('  Steilpässe', (S) => pct(S.p_thr, S.p_all));
  line('  Verlagerung (Seitenwechsel > 0,8 halbe Breite)', (S) => pct(S.p_sw, S.p_all));
  line('  angekommen', (S) => pct(S.p_ok, S.p_all));
  line('  nach vorn angekommen', (S) => pct(S.p_fok, S.p_fwd));
  line('Eintritt Angriffsdrittel: Mitspieler vor dem Ball (Mittel)', (S) => ((S.attAhead ?? 0) / (S.thirdN || 1)).toFixed(2));
  line('  Gegner torseitig vom Ball (Mittel, ohne TW)', (S) => ((S.defAhead ?? 0) / (S.thirdN || 1)).toFixed(2));
  line('  Abstand letzte Linie zum Tor (Mittel, m)', (S) => ((S.lineD ?? 0) / (S.thirdN || 1)).toFixed(1));
  line('  Ballführender: Stürmer / Mittelfeld / Abwehr', (S) => [S.car_fwd, S.car_mid, S.car_def].map((v) => pct(v ?? 0, S.thirdN)).join(' '));
  line('  übrige Stürmer: vor dem Ball (Mittel, m)', (S) => ((S.fwdRel ?? 0) / (S.fwdN || 1)).toFixed(1));
  line('  übrige Stürmer: Abstand zur letzten Linie (m, + = davor)', (S) => ((S.fwdToLine ?? 0) / (S.fwdN || 1)).toFixed(1));
  line('  Abstand Ball zum Tor (Mittel, m)', (S) => ((S.ballD ?? 0) / (S.thirdN || 1)).toFixed(1));
  line('Schüsse aus geordnetem Angriff je Spiel', per('e_shot', 2));
  line('Tore aus geordnetem Angriff je Spiel', per('g_set', 2));
  line('Tore nach Schuss aus kurzem Besitz (< 4 s) je Spiel', per('g_fast', 2));
  line('Tore sonst (Standard, Abpraller …) je Spiel', per('g_other', 2));
  line('Tore gesamt je Spiel', per('goals', 2));
  line('Torquote geordnet / kurz', (S) => pct(S.g_set, S.e_shot) + ' / ' + pct(S.g_fast ?? 0, S.shortShots ?? 0));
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
const TH = 4;
const S = { games: 0, goals: 0, poss: 0, set: 0, e_shot: 0, e_int: 0, e_duel: 0, e_out: 0, r_third: 0, r_box: 0, dur: 0, p_all: 0, p_fwd: 0, p_side: 0, p_back: 0, p_thr: 0, p_sw: 0, p_ok: 0, p_fok: 0, g_set: 0 };
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  const L = m.pitch.halfLength, pa = m.pitch.penaltyDistance ?? 11, boxD = Math.max(pa + 5.5, 9);
  let P = null; // { team, t0, third, box, passes: [] }
  let pend = null;
  let lastShot = null;
  const end = (k) => { if (P && k === 'shot') lastShot = { team: P.team, set: m.time - P.t0 >= TH, t: m.time }; if (P && m.time - P.t0 >= TH) { S.set++; S['e_' + k]++; S.dur += m.time - P.t0; if (P.third) S.r_third++; if (P.box) S.r_box++; for (const q of P.passes) { S.p_all++; S[q.k]++; if (q.thr) S.p_thr++; if (q.sw) S.p_sw++; if (q.ok) { S.p_ok++; if (q.k === 'p_fwd') S.p_fok++; } } } P = null; };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'goal' && !e.ownGoal) { S.goals++; if (lastShot && lastShot.team === e.team && m.time - lastShot.t < 4) { if (lastShot.set) S.g_set++; else S.g_fast = (S.g_fast ?? 0) + 1; } else S.g_other = (S.g_other ?? 0) + 1; }
      if (e.type === 'shot' && p && P && P.team === p.team) { if (m.time - P.t0 < TH) S.shortShots = (S.shortShots ?? 0) + 1; end('shot'); }
      if (['throwin', 'corner', 'goalkick', 'out', 'foul', 'offside', 'whistle'].includes(e.type)) end('out');
      if (e.type === 'pass' && p && P && P.team === p.team && e.to) {
        const s = AD(m, p.team), dx = (e.to.x - e.from.x) * s;
        const q = { k: dx > 5 ? 'p_fwd' : dx < -5 ? 'p_back' : 'p_side', thr: !!e.through, sw: Math.abs(e.to.z - e.from.z) > m.pitch.halfWidth * 0.8, ok: false };
        P.passes.push(q); pend = { q, team: p.team };
      } else if (pend && p && (e.type === 'touch' || e.type === 'receive')) { if (p.team === pend.team) pend.q.ok = true; pend = null; }
    }
    m.events.length = 0;
    if (m.phase !== 'play') { if (P) end('out'); continue; }
    const lt = m.ball.lastTouch, c = lt != null && m.players.find((q) => q.id === lt);
    if (!c || c.role === 'gk' && m.ball.holder) continue;
    const onBall = Math.hypot(c.pos.x - m.ball.pos.x, c.pos.z - m.ball.pos.z) < 1.5;
    if (!onBall) continue;
    if (!P || P.team !== c.team) {
      if (P) { const how = m.pass && m.pass.team === P.team && m.time - m.pass.time < 3 ? 'int' : 'duel'; end(how); }
      P = { team: c.team, t0: m.time, third: false, box: false, passes: [] };
      S.poss++;
    }
    const s = AD(m, c.team), adv = c.pos.x * s;
    if (adv > L / 3 && !P.third) { S.thirdN = (S.thirdN ?? 0) + 1; let dA = 0, dD = 0, line = -1e9; for (const q of m.players) { if (q.role === 'gk' || q.state !== 'normal') continue; const qx = q.pos.x * s; if (q.team === c.team) { if (qx > adv + 1) dA++; } else { if (qx > adv) dD++; } } for (const q of m.players) if (q.team !== c.team && q.role !== 'gk') line = Math.max(line, -1e9); S.attAhead = (S.attAhead ?? 0) + dA; S['car_' + c.role] = (S['car_' + c.role] ?? 0) + 1; for (const q of m.players) if (q.team === c.team && q.role === 'fwd' && q !== c) { S.fwdN = (S.fwdN ?? 0) + 1; S.fwdRel = (S.fwdRel ?? 0) + (q.pos.x * s - adv); S.fwdToLine = (S.fwdToLine ?? 0) + ((m.defLine?.[1 - c.team] ?? 0) * s - q.pos.x * s); } S.defAhead = (S.defAhead ?? 0) + dD; S.lineD = (S.lineD ?? 0) + (L - (m.defLine?.[1 - c.team] ?? 0) * s); S.ballD = (S.ballD ?? 0) + (L - adv); }
    if (adv > L / 3) P.third = true;
    if (Math.abs(s * L - c.pos.x) < boxD && Math.abs(c.pos.z) < boxD + 4) P.box = true;
  }
  S.games++;
}
console.log(JSON.stringify(S));
