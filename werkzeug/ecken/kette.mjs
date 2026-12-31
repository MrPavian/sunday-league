// kette.mjs <dir> <out> <Start> <n> <Teil>: je Flanke/Ecke/Freistoß hoch in den Strafraum der erste Kontakt (Großfeld, gemischte Spiele wie w/spiel.mjs)
// Flanke: [Art, crossKind, x bis Grundlinie, |z|, Kontakt, Angreifer?, Abstand Kontakt–Tormitte, s bis Kontakt, Angreifer im Strafraum, Verteidiger im Strafraum, Tor?, Höhe]
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
for (const x of (process.env.SET ?? '').split(';').filter(Boolean)) { const [f, r] = x.split('#'), [pfad, w] = r.split('='), M = await I(f), t = pfad.split('.'), l = t.pop(); let o = M; for (const y of t) o = o[y]; if (!(l in o)) throw new Error('gibt es nicht: ' + x); o[l] = JSON.parse(w); }
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js'), { attackDir } = await I('sim/players.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], G = [];
const pitch = PITCHES.grossfeld, H = pitch.halfLength, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = [...systemFormation(11, t.system).map((f) => f.role), ...BENCH];
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  const F = [], K = []; let c = null, sh = null;
  const inBox = (p, s) => H - p.pos.x * s < 16.5 && Math.abs(p.pos.z) < 20.2, end = (art, att, q) => { if (!c) return; const s = c.s, b = m.ball.pos; F.push([c.art, c.kind, c.x, c.z, art, att, +Math.hypot(H - b.x * s, b.z).toFixed(1), +(m.time - c.t).toFixed(2), c.an, c.dn, 0, +b.y.toFixed(2)]); c.i = F.length - 1; c = null; };
  let last = -1, lastT = -9;
  while (m.phase !== 'ended') {
    const sc = m.score[0] + m.score[1], spv = m.setPiece; stepMatch(m, undefined, 1 / 60);
    if (m.score[0] + m.score[1] > sc) { if (c) end('Tor direkt', 1); if (last >= 0 && m.time - lastT < 8 && F[last]) F[last][10] = 1; if (sh && m.time - sh.t < 4) K[sh.i][4] = 1; }
    for (const e of m.events) {
      const p = m.players.find((q) => q.id === e.playerId); if (!p) continue;
      if (e.type === 'header' && e.onGoal) { K.push([+Math.hypot(H - p.pos.x * attackDir(m, p.team), p.pos.z).toFixed(1), c ? c.art : m.time - lastT < 4 ? 'nach ' + F[last]?.[0] : 'sonst', +p.attrs.heading.toFixed(2), i, 0]); sh = { t: m.time, i: K.length - 1 }; }
      if (c && m.time > c.t) {
        const at = +(p.team === c.team), k = e.type === 'header' ? (e.onGoal ? 'Kopf Tor' : e.graze ? 'Kopf gestreift' : 'Kopf sonst') : e.type === 'shot' ? 'Fuß Tor' : e.type === 'save' || e.type === 'catch' ? 'Torwart' : e.type === 'pass' && p.id !== c.kicker ? 'Fuß Pass' : e.type === 'clear' ? 'Fuß Klärung' : null;
        if (k) end(k, at);
      }
      if (e.type === 'pass' && (e.cross || (e.lofted && m.setPiece?.takerId === p.id))) {
        const s = attackDir(m, p.team), sp = m.setPiece && m.setPiece.takerId === p.id && m.time - (m.setPiece.takenAt ?? m.time) < 0.5 ? m.setPiece.type : spv && spv.takerId === p.id && m.time - (spv.takenAt ?? spv.time) < 8 ? spv.type : 'Spiel';
        if (H - p.pos.x * s > 45) continue; end('neu', 0);
        c = { s, team: p.team, kicker: p.id, t: m.time, art: sp, kind: e.crossKind ?? '', x: +(H - p.pos.x * s).toFixed(1), z: +Math.abs(p.pos.z).toFixed(1), an: m.players.filter((q) => q.team === p.team && q.role !== 'gk' && inBox(q, s)).length, dn: m.players.filter((q) => q.team !== p.team && q.role !== 'gk' && inBox(q, s)).length }; last = F.length; lastT = m.time;
      }
    }
    if (c && m.time > c.t + 0.05) {
      if (m.phase !== 'play') end('aus', 0);
      else if (m.ball.lastTouch !== c.kicker) { const q = m.players.find((x) => x.id === m.ball.lastTouch); end(q?.role === 'gk' ? 'Torwart' : m.ball.lastAction === 'header' ? 'Kopf sonst' : 'Fuß ' + m.ball.lastAction, +(q?.team === c.team)); }
      else if (m.time - c.t > 4) end('keiner', 0);
    }
    m.events.length = 0;
  }
  G.push({ i, st, f: F, k: K, tore: m.score[0] + m.score[1], poss: m.log.poss.length });
}
fs.writeFileSync(out + '.tmp', JSON.stringify(G)); fs.renameSync(out + '.tmp', out);
