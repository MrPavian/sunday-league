// Kopfbälle aus echten Spielen aufzeichnen (nur Simulation): 30 Bilder vor bis 24 nach der Berührung. node kopfballproben.mjs <Repo> <venue> <seed> <json>
import { pathToFileURL } from 'node:url'; import fs from 'node:fs'; const [R, venue, seed, out] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false, aiCoach: false });
const r = (x) => +x.toFixed(4), hist = [], open = [], all = [], last = new Map(); let n = 0;
while (m.phase !== 'finished' && m.phase !== 'end' && n++ < 60 * 700) {
  const pre = { ...m.ball.pos }; stepMatch(m, undefined, 1 / 60); const b = m.ball;
  const f = { b: [b.pos.x, b.pos.y, b.pos.z, b.vel.x, b.vel.y, b.vel.z].map(r), h: b.holder ? 1 : 0, p: new Map(m.players.map((p) => [p.id, [p.pos.x, p.pos.z, p.vel.x, p.vel.z, p.facing.x, p.facing.z, p.headAnim, p.kickAnim].map(r).concat(p.state)])) };
  hist.push(f); if (hist.length > 30) hist.shift(); for (const o of open) if (o.left-- > 0) o.f.push([f.b, f.h, f.p.get(o.id) ?? o.f.at(-1)[2]]);
  for (const p of m.players) { if (p.headAnim > 0 && !(last.get(p.id) > 0) && p.role !== 'gk') { const s = { id: p.id, look: p.look, at: hist.length - 1, touch: [pre.x, pre.y, pre.z].map(r), left: 24, f: hist.map((h) => [h.b, h.h, h.p.get(p.id)]) }; all.push(s); open.push(s); } last.set(p.id, p.headAnim); }
}
fs.writeFileSync(out, JSON.stringify(all.filter((s) => s.f.every((x) => x[2])))); console.log(venue, seed, all.length, 'Kopfbälle');
