// befehl2.mjs <dir> <Platz> <Teil> <Befehl,…>: gepaarte Gegenprobe einzelner Trainerbefehle mit neuen Startwerten (ab 1170000), 40 Spiele je Teil,
// Aufbau wie scripts/orders-check.mjs. Ausgabe je Spiel: Tore, Gegentore, Schüsse, Gegner-Schüsse, Gegnerangriffe außen/gesamt.
const [dir, platz, teil, liste] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`);
await I('career/career.js');
const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { setOrder } = await I('sim/plan.js'), { enableManager } = await I('sim/coach.js');
const pitch = PITCHES[platz], out = [];
for (let i = +teil * 40; i < +teil * 40 + 40; i++) for (const cfg of ['-', ...liste.split(',')]) {
  const m = createMatch({ seed: 1170000 + i, pitch, human: false, duration: matchDuration(pitch), aiCoach: false });
  enableManager(m, 0); if (cfg !== '-') setOrder(m, 0, ...cfg.split(':'));
  let sh = 0, os = 0; const team = new Map(m.players.concat(m.bench?.flat?.() ?? []).map((p) => [p.id, p.team]));
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) if (e.type === 'shot') (team.get(e.playerId) ?? m.players.find((p) => p.id === e.playerId)?.team) === 0 ? sh++ : os++; m.events.length = 0; }
  let w = 0, g = 0; for (const p of m.log.poss) if (p.team === 1 && p.entryLane) { g++; if (p.entryLane !== 'centre') w++; }
  out.push([i, cfg, m.score[0], m.score[1], sh, os, w, g]);
}
console.log(JSON.stringify(out));
