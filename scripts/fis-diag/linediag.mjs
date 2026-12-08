// Diagnose Abwehrkette: node linediag.mjs <repo> [--n=60] [--set=…] [--pitch=grossfeld]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 60), PARTS = 4, part = arg('part'), PITCH = arg('pitch') ?? 'grossfeld';
const SELF = new URL(import.meta.url).pathname;

if (part == null) {
  const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
    const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`, `--pitch=${PITCH}`], { env: { ...process.env, QA_SET: SET } });
    let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
  })));
  const A = {};
  for (const o of outs) for (const [k, v] of Object.entries(o)) A[k] = (A[k] ?? 0) + v;
  const g = A.games, f = (x, d = 2) => x.toFixed(d);
  console.log(`SET ${SET || '(keine)'}  ${PITCH}  Spiele ${g}`);
  console.log(`Tore ${f(A.goals / g)}  Abseits ${f(A.offside / g)} (davon Linie gerade aufgerückt ${f((100 * A.offStep) / Math.max(1, A.offside), 1)} %)`);
  console.log(`Kette (Gegner am Ball, Ball vor dem eigenen Drittel): Breite vorderster–hinterster Verteidiger Mittel ${f(A.spread / A.frames)} m · > 4 m ${f((100 * A.spreadBig) / A.frames, 1)} %`);
  console.log(`  Abstand Linie–Ball Mittel ${f(A.gapBall / A.frames)} m · Linie aufgerückt (lineStep aktiv) ${f((100 * A.stepFrames) / A.frames, 1)} % der Zeit`);
  console.log(`Aufrücken je Spiel und Team ${f(A.steps / g / 2)} · Rückpass-Auslöser ${f(A.stepsBack / g / 2)} · Flanken-Falle ${f(A.stepsCross / g / 2)}`);
  console.log(`Steilpässe des Gegners je Spiel ${f(A.through / g)} · davon angekommen hinter der Kette ${f((100 * A.throughBehind) / Math.max(1, A.through), 1)} %`);
  console.log(`Fallen ${f(A.trapN / g)} je Spiel · davon Pass schon angesetzt ${f((100 * A.trapPend) / Math.max(1, A.trapN), 1)} % · Pass ≤ 1,5 s danach ${f((100 * A.trapPass) / Math.max(1, A.trapN), 1)} % (nach vorn ${f((100 * A.trapPassFwd) / Math.max(1, A.trapN), 1)} %, nach ${f(A.trapDt / Math.max(1, A.trapPass))} s) · Abseits daraus ${f((100 * A.trapOff) / Math.max(1, A.trapN), 1)} %`);
  console.log(`Beim Pass: Kette bewegt ${f(A.mvLine / Math.max(1, A.trapPass))} m (+ = auf), Angreifer an der Linie bewegt ${f(A.mvAtt / Math.max(1, A.trapPass))} m (− = Richtung Tor), hinter der Kette ${f((100 * A.beyondAt) / Math.max(1, A.trapPass), 1)} % · Pass auf ihn ${f((100 * A.tgtLurk) / Math.max(1, A.trapPass), 1)} %`);
  console.log(`Tore nach Pass hinter die Kette (≤ 6 s) ${f(A.goalsBehind / g)} je Spiel`);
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
const { LINES } = await import(`${R}/src/sim/ai/team.js`);
const roles11 = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
const A = { games: 0, goals: 0, offside: 0, offStep: 0, frames: 0, spread: 0, spreadBig: 0, gapBall: 0, stepFrames: 0, steps: 0, stepsBack: 0, stepsCross: 0, through: 0, throughBehind: 0, goalsBehind: 0, trapN: 0, trapPass: 0, trapPassFwd: 0, trapOff: 0, trapPend: 0, trapDt: 0, mvLine: 0, mvAtt: 0, beyondAt: 0, tgtLurk: 0 };
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[PITCH], format = pitch.format ?? 11;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...roles11];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  const lastStep = [-9, -9];
  const behindAt = [-99, -99]; // Zeit, zu der ein Pass des Teams hinter der Kette ankam
  const throughs = []; // offene Steilpässe {team, target, line}
  let k = 0; const trapSeen = [-9, -9]; const open = [null, null];
  while (m.phase !== 'ended') {
    const prevBack = m.backPass ? [...m.backPass] : [-9, -9];
    stepMatch(m, undefined, 1 / 60);
    const ls = m.lineStep ?? [-9, -9];
    for (const team of [0, 1]) if (ls[team] !== lastStep[team] && ls[team] > m.time) {
      A.steps++;
      if ((m.backPass?.[1 - team] ?? -9) > m.time - 0.2) A.stepsBack++; else A.stepsCross++;
      lastStep[team] = ls[team];
    }
    void prevBack;
    for (const team of [0, 1]) { const tr = m.lineTrap?.[team]; if (tr && tr.at !== trapSeen[team]) { trapSeen[team] = tr.at; A.trapN++; const c = m.players.find((p) => p.id === m.chasers[1 - team]); if (c?.pending?.type === 'pass') A.trapPend++; const sd = attackDir(m, team); const dl = () => Math.min(...m.players.filter((p) => p.team === team && p.role === 'def').map((p) => p.pos.x * sd)); const L0 = dl(); const lk = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.pos.x * sd >= L0 - 0.3 && o.pos.x * sd - L0 < 2).map((o) => ({ o, x: o.pos.x * sd })); open[team] = { t: m.time, L0, lk, dl, sd }; } }
    if (m.phase === 'play' && ++k % 6 === 0) {
      const holder = m.ball.holder && m.players.find((p) => p.id === m.ball.holder);
      const poss = holder ? holder.team : m.lastTouchTeam;
      if (poss != null) {
        const team = 1 - poss, s = attackDir(m, team);
        const bx = m.ball.pos.x * s;
        if (bx > -m.pitch.halfLength * LINES.deep) {
          const xs = m.players.filter((p) => p.team === team && p.role === 'def' && p.state === 'normal').map((p) => p.pos.x * s);
          if (xs.length >= 2) {
            const hi = Math.max(...xs), lo = Math.min(...xs);
            A.frames++; A.spread += hi - lo; if (hi - lo > 4) A.spreadBig++;
            A.gapBall += bx - lo;
            if (m.time < (ls[team] ?? -9)) A.stepFrames++;
          }
        }
      }
    }
    for (const e of m.events) {
      if (e.type === 'goal') { A.goals++; if (m.time - behindAt[e.team] < 6) A.goalsBehind++; }
      if (e.type === 'offside' || e.type === 'offside_missed') { A.offside++; if (m.time - (ls[1 - e.team] - LINES.stepTime) < LINES.stepTime + 1) A.offStep++; }
      if (e.type === 'pass') { const p = m.players.find((q) => q.id === e.playerId); const team = p ? 1 - p.team : -1; const o = open[team]; if (o && m.time - o.t < 1.5) { A.trapPass++; A.trapDt += m.time - o.t; const L1 = o.dl(); A.mvLine += L1 - o.L0; for (const l of o.lk) { A.mvAtt += (l.o.pos.x * o.sd - l.x) / o.lk.length; if (l.o.pos.x * o.sd < L1 - 0.3) A.beyondAt += 1 / o.lk.length; if (l.o.id === e.targetId) A.tgtLurk++; } if (e.to && (e.to.x - e.from.x) * attackDir(m, p.team) > 3) A.trapPassFwd++; open[team] = { ...o, passed: m.time }; } }
      if ((e.type === 'offside' || e.type === 'offside_missed')) { const o = open[1 - e.team]; if (o?.passed && m.time - o.passed < 3) { A.trapOff++; open[1 - e.team] = null; } }
      if (e.type === 'pass' && e.through) {
        const p = m.players.find((q) => q.id === e.playerId); if (!p) continue;
        const s = attackDir(m, 1 - p.team);
        const lo = Math.min(...m.players.filter((q) => q.team !== p.team && q.role === 'def').map((q) => q.pos.x * s));
        A.through++; throughs.push({ team: p.team, target: e.targetId, line: lo, s, t: m.time });
      }
      if (e.type === 'receive' || e.type === 'control' || e.type === 'touch') {
        const th = throughs.find((x) => x.target === e.playerId && m.time - x.t < 4);
        if (th) {
          const q = m.players.find((p) => p.id === e.playerId);
          if (q && q.pos.x * th.s < th.line) { A.throughBehind++; behindAt[th.team] = m.time; }
          throughs.splice(throughs.indexOf(th), 1);
        }
      }
    }
    m.events.length = 0;
  }
  A.games++;
}
console.log(JSON.stringify(A));
