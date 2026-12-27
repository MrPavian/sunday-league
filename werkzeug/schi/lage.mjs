// lage.mjs <dir> <out> <Platz> <Teil> <n>: Wo steht der Schiri? Abstand zum Ball (1 Hz, Spiel läuft), im Weg stehen (Ball < 2 m), Tempo; je Foulszene Abstand, verdeckte Sicht (Spieler auf der Linie, < 0,45 m), Blickwinkel auf den Spalt zwischen beiden, Urteil
import fs from 'node:fs'; const [dir, out, venue, part, n] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
for (const s of (process.env.SET ?? '').split(';').filter(Boolean)) { const [, f, path, v] = s.match(/^(.+)#(.+?)=(.*)$/), mod = await I(f), ks = path.split('.'); let o = mod; for (const k of ks.slice(0, -1)) o = o[k]; if (!(ks.at(-1) in o)) throw new Error(s); o[ks.at(-1)] = JSON.parse(v); }
const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { inPenaltyBox } = await I('sim/pitch.js'), H = Math.hypot, G = [];
for (let i = +part; i < +n; i += 4) { const m = createMatch({ seed: 95000 + i, pitch: PITCHES[venue], human: false, aiCoach: false }), g = { i, typ: m.referee.trait, d: [], v: [], weg: 0, nah: 0, F: [], karten: 0, elf: 0 }; let k = 0, last = { ...m.referee.pos };
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); const r = m.referee.pos, b = m.ball.pos;
    for (const e of m.events) { if (e.type === 'card') g.karten++; if (e.type === 'foul' && e.penalty) g.elf++; if (e.type !== 'foul' && e.type !== 'no_call' && e.type !== 'advantage') continue; const a = m.players.find((p) => p.id === e.playerId), v = m.players.find((p) => p.id === e.victimId); if (!a || !v) continue;
      const c = { x: (a.pos.x + v.pos.x) / 2, z: (a.pos.z + v.pos.z) / 2 }, D = H(c.x - r.x, c.z - r.z), ux = (c.x - r.x) / D, uz = (c.z - r.z) / D; let blk = 0;
      for (const p of m.players) { if (p === a || p === v) continue; const t = (p.pos.x - r.x) * ux + (p.pos.z - r.z) * uz; if (t > 0.5 && t < D - 0.5 && Math.abs((p.pos.x - r.x) * uz - (p.pos.z - r.z) * ux) < 0.45) blk++; }
      const L = H(a.pos.x - v.pos.x, a.pos.z - v.pos.z) || 1, sin = Math.abs(((a.pos.x - v.pos.x) * uz - (a.pos.z - v.pos.z) * ux) / L);
      g.F.push({ u: e.type, art: e.kind, D, blk, w: Math.asin(Math.min(1, sin)) * 180 / Math.PI, L, box: Math.abs(c.x) > m.pitch.halfLength - 16.5 && m.pitch.format >= 11 }); } m.events.length = 0;
    if (m.phase !== 'play') { last = { ...r }; continue; } const d = H(b.x - r.x, b.z - r.z); if (d < 2) g.weg++; if (m.players.some((p) => H(p.pos.x - r.x, p.pos.z - r.z) < 0.7)) g.nah++;
    if (++k % 60 === 0) { g.d.push(+d.toFixed(1)); g.v.push(+H(r.x - last.x, r.z - last.z).toFixed(1)); last = { ...r }; } }
  G.push(g); }
fs.writeFileSync(out, JSON.stringify(G));
