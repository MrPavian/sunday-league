// spiel.mjs <dir> <out> <Stil> <Start> <n> <Teil von 4>: Großfeld, Spielweise <Stil> (Mannschaft 0) gegen die sechs anderen im Wechsel. Zählung wie echt.py/gemeinsam.py, Geometrie wie metrica.py.
// Ausgabe je Spiel {i, geg, tore, P: Ballbesitze, C: [Zähler je Mannschaft], V: Verluste mit Geometrie}. SET="datei#Pfad=Wert;..." setzt Schalter.
import fs from 'node:fs'; const [dir, out, S0, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
for (const s of (process.env.SET ?? '').split(';').filter(Boolean)) { const [, f, path, v] = s.match(/^(.+)#(.+?)=(.*)$/), mod = await I(f), ks = path.split('.'); let o = mod; for (const k of ks.slice(0, -1)) o = o[k]; if (!(ks.at(-1) in o) && !process.env.NEU) throw new Error('gibt es nicht: ' + s); o[ks.at(-1)] = JSON.parse(v); }
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { shotXg } = await I('sim/chances.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'].filter((x) => x !== S0), BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], PL = PITCHES.grossfeld, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = [...systemFormation(11, t.system).map((f) => f.role), ...BENCH], G = [];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(810000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(800000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), geg = ST[Math.floor(i / 4) % 6];
  const m = createMatch({ seed: 820000 + i, pitch: PL, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: k ? geg : S0 } })) });
  const C = [{}, {}], add = (k, key, v = 1) => (C[k][key] = (C[k][key] ?? 0) + v), P = [], V = [], X = (k, x) => x * attackDir(m, k) + 52.5, r1 = (x) => Math.round(x * 10) / 10; let cur = null, tent = null, sp = null, hz = null, pend = null, step = 0;
  const feld = (k) => m.players.filter((p) => p.team === k && p.role !== 'gk');
  const oeffne = (k, t0, x, set, geo) => { cur = { team: k, t0, x: r1(x), set, schuss: null, xg: 0, strafraum: null, hz: m.half }; P.push(cur); if (!set && geo && P.length > 1 && P.at(-2).hz === m.half && P.at(-2).team !== k) V.push({ team: 1 - k, t0, x: r1(105 - x), ...geo, near: [], n10: [], adv: [] }); };
  // Lage im Augenblick des Verlusts: Feldspieler des Verlierers und des Gewinners hinter dem Ball (näher am Tor des Verlierers), Höhe der zwei letzten Feldspieler
  const lage = (A, bx) => { const b = X(A, bx), mine = feld(A).map((p) => X(A, p.pos.x)).sort((u, v) => u - v), opp = feld(1 - A).map((p) => X(A, p.pos.x)); return { hinten: mine.filter((x) => x < b).length, vorn: opp.filter((x) => x < b).length, kette: r1((mine[0] + mine[1]) / 2), nah0: r1(Math.min(...feld(A).map((p) => Math.hypot(p.pos.x - bx, p.pos.z - m.ball.pos.z)))) }; };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); step++; const b = m.ball.pos, now = m.time, k = m.lastTouchTeam;
    if (m.half !== hz) (hz = m.half), (cur = null), (tent = null);
    if (m.setPiece && m.setPiece !== sp) { sp = m.setPiece; pend = null; if (sp.team != null && sp.team !== cur?.team) (tent = null), oeffne(sp.team, now, X(sp.team, b.x), true); }
    if (m.phase === 'play' && k != null) {
      if (cur == null) oeffne(k, now, X(k, b.x), true);
      else if (k !== cur.team) { if (!tent || tent.team !== k) tent = { team: k, t: now, x: b.x, geo: lage(1 - k, b.x) }; if (now - tent.t >= 0.7) { oeffne(k, tent.t, X(k, tent.x), false, tent.geo); tent = null; } }
      else tent = null;
    }
    for (const e of m.events) {
      const p = e.playerId ? m.players.find((q) => q.id === e.playerId) : null; if (!p) continue; const x = X(p.team, p.pos.x);
      if (e.type === 'pass') { if (x < 63) add(1 - p.team, 'ppda_p'); pend = p; }
      else if (['poke', 'tackle', 'foul'].includes(e.type)) { if (x > 42) add(p.team, 'ppda_d'), add(p.team, 'd_' + e.type); }
      else if ((e.type === 'shot' || (e.type === 'header' && e.onGoal)) && m.penaltyKick !== now) { const w = shotXg(m, p, { head: e.type === 'header' }); add(p.team, 'xg', w); add(p.team, 'sch'); if (cur?.team === p.team) { cur.schuss ??= now; cur.xg += +w.toFixed(3); } }
    }
    if (pend && m.ball.lastTouch && m.ball.lastTouch !== pend.id) { const q = m.players.find((o) => o.id === m.ball.lastTouch); if (q && q.team !== pend.team && q.role !== 'gk' && X(q.team, q.pos.x) > 42) add(q.team, 'ppda_d'), add(q.team, 'd_abgefangen'); pend = null; }
    m.events.length = 0;
    if (step % 12 === 0 && m.phase === 'play' && !(m.setPiece && !m.setPiece.taken)) for (const v of V.slice(-4)) { const d = now - v.t0; if (d > 8.01) continue; const A = v.team, bb = X(A, b.x), mine = feld(A).map((p) => X(A, p.pos.x)).sort((u, w) => u - w), opp = feld(1 - A).map((p) => X(A, p.pos.x)); let c = null, cd = 1.5; for (const p of m.players) { const e = Math.hypot(p.pos.x - b.x, p.pos.z - b.z); if (e < cd) (cd = e), (c = p); }
      (v.w ??= []).push([+d.toFixed(2), r1(bb), r1(b.z + 34), c && b.y < 1.5 ? c.team * 100 + (+String(c.id).replace(/\D/g, '') % 100) : -1, mine.filter((x) => x < bb).length, opp.filter((x) => x < bb).length, r1((mine[0] + mine[1]) / 2), r1(Math.min(...feld(A).map((p) => Math.hypot(p.pos.x - b.x, p.pos.z - b.z))))]); }
    if (step % 6) continue;
    for (const v of V.slice(-4)) { const d = now - v.t0, j = v.near.length; if (j < 3 && d >= [1, 2.5, 5][j]) { const f = feld(v.team).map((p) => Math.hypot(p.pos.x - b.x, p.pos.z - b.z)); v.near.push(r1(Math.min(...f))); v.n10.push(f.filter((y) => y < 10).length); v.adv.push(r1(v.x - X(v.team, b.x))); } }
    if (m.phase !== 'play' || (m.setPiece && !m.setPiece.taken)) continue;
    let c = null, cd = 1.5; for (const p of m.players) { const d = Math.hypot(p.pos.x - b.x, p.pos.z - b.z); if (d < cd) (cd = d), (c = p); }
    if (!c || c.role === 'gk' || b.y > 1.5) continue; const x = X(c.team, c.pos.x), z = x < 35 ? 'e' : x < 70 ? 'm' : 'a', f = feld(1 - c.team).map((p) => Math.hypot(p.pos.x - c.pos.x, p.pos.z - c.pos.z)), d = Math.min(...f), D = 1 - c.team;
    add(D, 'n_' + z); add(D, 'd_' + z, d); add(D, 'n3_' + z, +(d < 3)); add(D, 'n10_' + z, f.filter((y) => y < 10).length); if (cur && cur.team === c.team && cur.strafraum == null && x >= 88.5 && Math.abs(b.z) < 20.16) cur.strafraum = now;
  }
  add(0, 'n'); add(1, 'n'); G.push({ i, geg, tore: [...m.score], P, C, V });
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
