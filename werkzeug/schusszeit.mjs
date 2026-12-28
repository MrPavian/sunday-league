// Wie lange ist ein Schuss/Pass vorher geplant (Spieler nah am Ball), wie schnell läuft er dabei? node schusszeit.mjs <Repo> <venue> <seed>
import { pathToFileURL } from 'node:url';
const R = process.argv[2], imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js');
const venue = process.argv[3] ?? 'grossfeld', seed = +(process.argv[4] ?? 1);
const { PITCHES } = await imp('sim/pitch.js');
const pitch = PITCHES[venue];
const m = createMatch({ seed, pitch, human: false, aiCoach: false });
const st = new Map(), out = { shoot: [], pass: [] };
let n = 0;
while (m.phase !== 'finished' && m.phase !== 'end' && n++ < 60 * 700) {
  stepMatch(m, undefined, 1 / 60);
  for (const p of m.players) {
    const t = p.pending?.type, near = Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z) < 1.4 && m.ball.pos.y < 0.8;
    const o = st.get(p.id) ?? { k: 0, last: 0, type: null };
    if (p.kickAnim > 0.29 && !(o.last > 0.29) && o.type) out[o.type]?.push([o.k / 60, Math.hypot(p.vel.x, p.vel.z)]);
    if ((t === 'shoot' || t === 'pass') && near && p.kickAnim <= 0 && !p.pending.turning) (o.k++, (o.type = t)); else if (p.kickAnim <= 0 || o.last <= 0) o.k = 0, o.type = null;
    o.last = p.kickAnim; st.set(p.id, o);
  }
}
const q = (a, x) => a.sort((u, v) => u - v)[Math.floor(a.length * x)]?.toFixed(2);
for (const k in out) { const a = out[k]; console.log(venue, k, a.length, 'Vorlauf s 10/50/90 %:', q(a.map((x) => x[0]), 0.1), q(a.map((x) => x[0]), 0.5), q(a.map((x) => x[0]), 0.9), ' Tempo m/s:', q(a.map((x) => x[1]), 0.1), q(a.map((x) => x[1]), 0.5), q(a.map((x) => x[1]), 0.9)); }
