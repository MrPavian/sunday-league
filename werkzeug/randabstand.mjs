// Wie nah kommen Trainer am Rand (74 i, MOTION.edge) anderen Leuten dort? Rechnet mit den Zielpunkten, je Platz über 300 Vereine und 10 min.
import { pathToFileURL } from 'node:url'; const R = process.argv[2], imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { coachSpots, coachTarget } = await imp('render/coaches.js'), { coachHabit, coachTemper } = await imp('render/edge.js'), { benchSeats } = await imp('render/bench.js'), { PITCHES } = await imp('sim/pitch.js');
for (const id of ['rasenplatz', 'ascheplatz', 'sportplatz', 'grossfeld']) { const pitch = PITCHES[id]; if (!pitch) continue; const spots = coachSpots({ pitch }), seats = benchSeats(pitch) ?? []; let near = 9, line = 9, mid = 9;
  for (let n = 0; n < 300; n++) for (let t = 0; t < 600; t += 0.9) for (const team of [0, 1]) { const name = `V${n}`, h = coachHabit(coachTemper(name), name, t, (n % 6)); let x, z, others;
    if (spots) { const s = spots.find((q) => q.team === team), g = coachTarget(s, team, false); x = g.x + h.at; z = g.z; others = seats; } else { const s = seats.find((q) => q.coach && q.team === team); if (!s) continue; x = s.x + Math.sign(-s.x) * (h.at + 1) / 2; z = s.z; others = seats.filter((q) => q !== s); }
    for (const o of others) near = Math.min(near, Math.hypot(o.x - x, o.z - z)); line = Math.min(line, Math.abs(z) - pitch.halfWidth); mid = Math.min(mid, Math.abs(x)); }
  console.log(id, spots ? 'eigene Figur' : 'Teil der Menge', '· nächster anderer', near.toFixed(2), 'm · Abstand zur Linie', line.toFixed(2), 'm · zur Mittellinie', mid.toFixed(2), 'm'); }
