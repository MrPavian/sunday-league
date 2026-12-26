// kontakt.mjs <dir> <out> <Start> <n> <Teil> [Platz]: Körperkontakte zwischen Gegnern (Abstand < 0,6 m, neu nach 0,7 s Pause), gemischte Spiele wie w/spiel.mjs
// Kontakt: [t, Annäherung m/s, v Ballführer/A vorher, v B vorher, mit Ball?, Körper A−B, v A nach 0,3 s, v B nach 0,3 s, Team von A nach 1,5 s am Ball?, Foul?, Zweikampfaktion?, von hinten?, Versatz des Anschubs m]
import fs from "node:fs"; import path from "node:path"; const [dir, out, a, n, part, PL = 'grossfeld'] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${path.resolve(dir)}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { attackDir } = await I('sim/context.js').catch(() => ({}));
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], G = [];
const pitch = PITCHES[PL], S = pitch.teamSize ?? 11, t = normalizeTactic(TEAM_PRESETS[0].tactic, S), roles = systemFormation(S, t.system).map((f) => f.role);
const sp = (p) => Math.hypot(p.vel.x, p.vel.z);
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  const C = [], last = new Map(); let open = []; const ev = {}; let play = 0, foul = 0, vorher = new Map();
  while (m.phase !== 'ended') {
    for (const p of m.players) vorher.set(p.id, [p.vel.x, p.vel.z, p.pos.x, p.pos.z]);
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) { ev[e.type] = (ev[e.type] ?? 0) + 1; if (/foul/.test(e.type)) for (const c of open) if (m.time - c.t < 0.6) c.r[9] = 1; if (/^(tackle|poke|slide)/.test(e.type)) for (const c of open) if ((e.playerId === c.a || e.playerId === c.b) && m.time - c.t < 0.6) c.r[10] = 1; }
    m.events.length = 0; if (m.phase !== 'play') { open = open.filter((c) => (C.push(c.r), 0)); continue; }
    if (m.setPiece && !m.setPiece.taken) continue; play++;
    const P = m.players, b = m.ball, car = b.lastTouch ? P.find((q) => q.id === b.lastTouch) : null, on = car && Math.hypot(car.pos.x - b.pos.x, car.pos.z - b.pos.z) < 1.4 && b.pos.y < 0.8 ? car : null;
    for (let x = 0; x < P.length; x++) for (let y = x + 1; y < P.length; y++) {
      let A = P[x], B = P[y]; if (A.team === B.team || A.role === 'gk' || B.role === 'gk') continue; const dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z; if (dx * dx + dz * dz > 0.36) continue;
      const k = A.id + '|' + B.id, l = last.get(k) ?? -9; last.set(k, m.time); if (m.time - l < 0.7) continue;
      if (B === on) [A, B] = [B, A]; const va = vorher.get(A.id), vb = vorher.get(B.id), ex = B.pos.x - A.pos.x, ez = B.pos.z - A.pos.z, d = Math.hypot(ex, ez) || 1, cl = ((va[0] - vb[0]) * ex + (va[1] - vb[1]) * ez) / d;
      open.push({ t: m.time, a: A.id, b: B.id, r: [+m.time.toFixed(1), +cl.toFixed(1), +Math.hypot(va[0], va[1]).toFixed(1), +Math.hypot(vb[0], vb[1]).toFixed(1), +(A === on), +((A.attrs.strength ?? 0.5) - (B.attrs.strength ?? 0.5)).toFixed(2), null, null, null, 0, +(A.state !== 'normal' || B.state !== 'normal'), +((va[0] * ex + va[1] * ez) / d < 0), 0] });
    }
    open = open.filter((c) => { const A = P.find((q) => q.id === c.a), B = P.find((q) => q.id === c.b), z = m.time - c.t; if (z >= 0.3 && c.r[6] == null && A && B) (c.r[6] = +sp(A).toFixed(1)), (c.r[7] = +sp(B).toFixed(1)); if (z < 1.5) return 1; c.r[8] = +(m.lastTouchTeam === A?.team); C.push(c.r); return 0; });
  }
  G.push({ i, C, ev, play: play / 60 });
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
