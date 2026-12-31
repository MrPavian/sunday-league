// mess.mjs <src-Ordner> <out> <Platz> <Teil> <n>: Tore nach den sechs Zufallsmerkmalen (Lames 2018), KI gegen KI
// Kette je Tor: alle Ballereignisse der letzten 6 s vor dem Tor (Schuss, Block, Parade, Pfosten, letzte Berührungen)
import { writeFileSync } from 'node:fs'; const [dir, out, platz, teil, n, streif] = process.argv.slice(2); const I = (f) => import(`file://${dir}/${f}`); await I('career/career.js'); if (streif) Object.assign((await I('sim/actions.js')).GRAZE, JSON.parse(streif));
const { createMatch, stepMatch, MATCH } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { subRuleFor } = await I('sim/squad.js'), { attackDir } = await I('sim/players.js').then((m) => (m.attackDir ? m : I('core/math.js'))).catch(() => ({})); const G = [];
for (let i = 0; i < +n; i++) { const seed = 97000 + +teil * 1000 + i, m = createMatch({ seed, pitch: PITCHES[platz], human: false, incidents: true }); m.subRule = subRuleFor(MATCH.subs, 10); const g = { seed, tore: [], schuss: 0, block: 0, save: 0, post: 0, k: 0 }; let K = [], lt = null, la = null;
  while (m.phase !== 'ended' && g.k++ < 108000) { const B = m.ball, vor = { x: B.pos.x, z: B.pos.z }; stepMatch(m, undefined, 1 / 60);
    if (B.lastTouch !== lt || B.lastAction !== la) { const p = m.players.find((q) => q.id === B.lastTouch); K.push({ t: m.time, art: 'ball', a: B.lastAction, id: B.lastTouch, team: p?.team, gk: p?.role === 'gk', x: vor.x, z: vor.z }); lt = B.lastTouch; la = B.lastAction; }
    for (const e of m.events) { if (['shot', 'block', 'deflected', 'save', 'post', 'bar', 'header', 'miscontrol', 'beaten', 'setpiece', 'tackle', 'poke_won', 'catch'].includes(e.type)) { const p = m.players.find((q) => q.id === e.playerId); K.push({ t: m.time, art: e.type, id: e.playerId, team: p?.team ?? e.team, gk: p?.role === 'gk', kind: e.kind, x: vor.x, z: vor.z }); }
      if (e.type === 'deflected') g.streif = (g.streif ?? 0) + 1; else if (e.type === 'shot') g.schuss++; else if (e.type === 'block') g.block++; else if (e.type === 'save') g.save++; else if (e.type === 'post' || e.type === 'bar') g.post++;
      if (e.type === 'goal') g.tore.push({ t: m.time, team: e.team, og: e.ownGoal, via: e.via, scorer: e.scorerId, assist: e.assistId, hl: m.pitch.halfLength, seite: Math.sign(vor.x), K: K.filter((k) => m.time - k.t < 8) }); }
    m.events.length = 0; if (K.length > 400) K = K.slice(-200); }
  g.score = m.score; G.push(g); }
writeFileSync(out, JSON.stringify(G));
