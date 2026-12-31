// Was ist beim Abpfiff eingefroren? Ball in der Luft/rollend, Grätsche, Hechtsprung, Schuss. node abpfiffstarr.mjs <Repo> <venue> <seed von> <Zahl>
import { pathToFileURL } from 'node:url'; const [R, venue, a, z] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js'), c = { Spiele: 0, Luft: 0, rollt: 0, gehalten: 0, tackle: 0, dive: 0, kick: 0, kopf: 0, liegt: 0 };
for (let s = +a; s < +a + +z; s++) { const m = createMatch({ seed: s, pitch: PITCHES[venue], human: false, aiCoach: false, level: 9, duration: 20 }); while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
  c.Spiele++; const b = m.ball; if (b.holder != null) c.gehalten++; else { if (b.pos.y > 0.35) c.Luft++; if (Math.hypot(b.vel.x, b.vel.z) > 1) c.rollt++; }
  for (const p of m.players) { if (p.state === 'tackle') c.tackle++; else if (p.state !== 'normal') c.liegt++; if (p.diveAnim > 0) c.dive++; if (p.kickAnim > 0) c.kick++; if (p.headAnim > 0) c.kopf++; } }
console.log(venue, JSON.stringify(c));
