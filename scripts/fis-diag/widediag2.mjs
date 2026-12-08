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
  for (const o of outs) for (const [k, v] of Object.entries(o)) S[k] = (S[k] ?? 0) + v;
  const g = S.games, f = (x, d = 2) => (x / g).toFixed(d), pc = (a, b) => (b ? ((100 * a) / b).toFixed(1) + ' %' : '–');
  console.log(`SET ${SET || '(keine)'}  Großfeld N5, ${g} Spiele`);
  console.log(`Flanken ${f(S.crosses)}  Ballbesitze im letzten Drittel ${f(S.ft)}, davon außen ${f(S.wide)} (${pc(S.wide, S.ft)})`);
  console.log(`Außen im letzten Drittel, nächste Aktion: Flanke ${pc(S.a_cross, S.wide)}, Pass vor ${pc(S.a_fwd, S.wide)}, Pass quer/zurück ${pc(S.a_back, S.wide)}, Schuss ${pc(S.a_shot, S.wide)}, Ball verloren ${pc(S.a_lost, S.wide)}, nach innen gedribbelt ${pc(S.a_in, S.wide)}, sonst ${pc(S.a_etc, S.wide)}`);
  console.log(`Abnehmer im Strafraum beim Eintritt außen: ${pc(S.boxMate, S.wide)}; Gegner < 2,5 m ${pc(S.pressed, S.wide)}`);
  console.log(`Ballführender außen: Sturm ${pc(S.c_fwd ?? 0, S.wide)}, Mittelfeld ${pc(S.c_mid ?? 0, S.wide)}, Abwehr ${pc(S.c_def ?? 0, S.wide)}; Ball zum Tor ${(S.ballD / S.wide).toFixed(1)} m`);
  console.log(`kein weiterer Stürmer ${pc(S.noFwd ?? 0, S.wide)}; nächster weiterer Stürmer: zum Tor ${((S.fwdD ?? 0) / (S.fwdN || 1)).toFixed(1)} m, zum Ball ${((S.fwdBall ?? 0) / (S.fwdN || 1)).toFixed(1)} m, hinter dem Ball ${pc(S.fwdBehind ?? 0, S.fwdN ?? 0)}; Mittelfeldspieler im Strafraum je Fall ${((S.midIn ?? 0) / S.wide).toFixed(2)}`);
  console.log(`nächster weiterer Stürmer: Ankerpunkt zum Tor ${((S.ancD ?? 0) / (S.fwdN || 1)).toFixed(1)} m, Strafraumlauf ${pc(S.ancBox ?? 0, S.fwdN ?? 0)}; Laufziel zum Tor ${((S.tgD ?? 0) / (S.tgN || 1)).toFixed(1)} m; Zieltypen ${Object.entries(S).filter(([k]) => k.startsWith('tg_')).map(([k, v]) => k.slice(3) + ' ' + pc(v, S.tgN)).join(', ')}`);
  console.log('bei der Flanke je Feinrolle (im Strafraum je Flanke / Abstand zum Tor m): ' + ['MS', 'FS', 'FL', '10', '8', '6', 'AV', 'IV'].map((r) => `${r} ${((S['rb_' + r] ?? 0) / (S.lineXN || 1)).toFixed(2)} / ${((S['rd_' + r] ?? 0) / (S['rn_' + r] || 1)).toFixed(0)}`).join(', '));
  console.log(`Zeit vom Eintritt außen bis zur Flanke ${((S.tCross ?? 0) / (S.lineXN || 1)).toFixed(2)} s; bei der Flanke bedrängt (< 2,5 m) ${pc(S.crPressed ?? 0, S.lineXN ?? 0)}`);
  console.log(`hinterster Feldverteidiger zum Tor: beim Eintritt außen ${((S.lineD ?? 0) / S.wide).toFixed(1)} m, bei der Flanke ${((S.lineX ?? 0) / (S.lineXN || 1)).toFixed(1)} m; Verteidiger im Strafraum beim Eintritt ${((S.inBoxDef ?? 0) / S.wide).toFixed(2)}; Angreifer im Strafraum bei der Flanke ${((S.atkBox ?? 0) / (S.lineXN || 1)).toFixed(2)}`);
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
const { anchor: ANC } = await import(`${R}/src/sim/ai/support.js`);
const { roleOf: RO } = await import(`${R}/src/sim/roleplay.js`);
const pitch = PITCHES.grossfeld, L = pitch.halfLength, W = pitch.halfWidth;
const roles = [...systemFormation(11, normalizeTactic(TEAM_PRESETS[0].tactic, 11).system).map((f) => f.role), 'gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'];
const S = { games: 0, crosses: 0, ft: 0, wide: 0, a_cross: 0, a_fwd: 0, a_back: 0, a_shot: 0, a_lost: 0, a_in: 0, a_etc: 0, boxMate: 0, pressed: 0 };
const H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (let i = +part; i < N; i += PARTS) {
  const a = generateTeam(createRng(5000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, 5));
  const b = generateTeam(createRng(6000 + i), TEAM_PRESETS[1], roles).players.map((p) => lifted(p, 5));
  const m = createMatch({ seed: 9100 + i, pitch, human: false, teams: [{ ...TEAM_PRESETS[0], players: a }, { ...TEAM_PRESETS[1], players: b }] });
  let ftId = null, w = null; // w = { id, team, x0 }
  const done = (k) => { if (w) { S[k]++; w = null; } };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      if (e.type === 'pass' && e.cross) S.crosses++;
      if (!w || e.playerId !== w.id) continue;
      if (e.type === 'pass') {
        if (e.cross) { const s2 = attackDir(m, w.team); const d2 = m.players.filter((o) => o.team !== w.team && o.role !== 'gk').map((o) => o.pos.x * s2).sort((a, b) => b - a); S.lineX = (S.lineX ?? 0) + (L - d2[0]); S.lineXN = (S.lineXN ?? 0) + 1; S.tCross = (S.tCross ?? 0) + (m.time - w.t0); { const pr = m.players.some((o) => o.team !== w.team && o.role !== 'gk' && H(o.pos, w.p.pos) < 2.5); if (pr) S.crPressed = (S.crPressed ?? 0) + 1; } const fw = m.players.filter((t) => t.team === w.team && t.role !== 'gk' && t.id !== w.id); S.atkBox = (S.atkBox ?? 0) + fw.filter((t) => Math.abs(t.pos.x - s2 * L) < L * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.5).length; for (const t of fw) { const r = RO(m, t); S['rn_' + r] = (S['rn_' + r] ?? 0) + 1; S['rd_' + r] = (S['rd_' + r] ?? 0) + Math.hypot(t.pos.x - s2 * L, t.pos.z); if (Math.abs(t.pos.x - s2 * L) < L * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.5) S['rb_' + r] = (S['rb_' + r] ?? 0) + 1; } done('a_cross'); }
        else { const t = m.players.find((q) => q.id === e.targetId); const s = attackDir(m, w.team); done(t && (t.pos.x - w.p.pos.x) * s > 3 ? 'a_fwd' : 'a_back'); }
      } else if (e.type === 'shot') done('a_shot');
    }
    m.events.length = 0;
    const lt = m.ball.lastTouch, c0 = lt != null && !m.ball.holder ? m.players.find((q) => q.id === lt) : null;
    const h = c0 && c0.state === 'normal' && H(c0.pos, m.ball.pos) < 1.5 && m.ball.pos.y < 0.8 ? c0 : null;
    if (w && m.lastTouchTeam !== w.team) done('a_lost');
    if (w && m.time - w.t0 > 6) done('a_etc');
    if (w && h && h.id === w.id && Math.abs(h.pos.z) < W * 0.3) done('a_in');
    if (m.phase !== 'play' || !h || h.role === 'gk') continue;
    const s = attackDir(m, h.team), dg = Math.abs(s * L - h.pos.x);
    if (dg < L * 0.6 && ftId !== h.id) { ftId = h.id; S.ft++;
      if (Math.abs(h.pos.z) > W * 0.45 && !w) { S.wide++; w = { id: h.id, team: h.team, p: h, t0: m.time };
        if (m.players.some((t) => t.team === h.team && t !== h && t.role !== 'gk' && Math.abs(t.pos.x - s * L) < L * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.5)) S.boxMate++;
        if (m.players.some((o) => o.team !== h.team && o.role !== 'gk' && H(o.pos, h.pos) < 2.5)) S.pressed++;
        S['c_' + h.role] = (S['c_' + h.role] ?? 0) + 1;
        const others = m.players.filter((t) => t.team === h.team && t !== h && t.role !== 'gk' && t.state === 'normal');
        const fw = others.filter((t) => t.role === 'fwd');
        if (!fw.length) S.noFwd = (S.noFwd ?? 0) + 1;
        else { const d = Math.min(...fw.map((t) => Math.hypot(t.pos.x - s * L, t.pos.z))); S.fwdD = (S.fwdD ?? 0) + d; S.fwdN = (S.fwdN ?? 0) + 1;
          const f = fw.reduce((a, t) => (Math.hypot(t.pos.x - s * L, t.pos.z) < Math.hypot(a.pos.x - s * L, a.pos.z) ? t : a));
          S.fwdBall = (S.fwdBall ?? 0) + H(f.pos, h.pos); const an = ANC(m, f, true); S.ancD = (S.ancD ?? 0) + (L - an.x * s); if (an.box) S.ancBox = (S.ancBox ?? 0) + 1; const tg = m.tactics?.[f.id]; if (tg) { S.tgD = (S.tgD ?? 0) + (L - tg.x * s); S.tgN = (S.tgN ?? 0) + 1; S['tg_' + tg.type] = (S['tg_' + tg.type] ?? 0) + 1; } S.fwdBehind = (S.fwdBehind ?? 0) + ((f.pos.x - h.pos.x) * s < 0 ? 1 : 0); }
        const mids = others.filter((t) => t.role === 'mid');
        S.midIn = (S.midIn ?? 0) + mids.filter((t) => Math.abs(t.pos.x - s * L) < L * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.5).length;
        S.ballD = (S.ballD ?? 0) + dg;
        const defs = m.players.filter((o) => o.team !== h.team && o.role !== 'gk').map((o) => o.pos.x * s).sort((a, b) => b - a);
        S.lineD = (S.lineD ?? 0) + (L - defs[0]); S.inBoxDef = (S.inBoxDef ?? 0) + m.players.filter((o) => o.team !== h.team && o.role !== 'gk' && Math.abs(o.pos.x - s * L) < L * 0.28 && Math.abs(o.pos.z) < pitch.goalHalfWidth * 2.5).length;
        w.lineT = true; }
    if (w && w.lineT && m.events.length === 0) {}
    }
  }
  done('a_etc');
  S.games++;
}
console.log(JSON.stringify(S));
