// lenk.mjs <Baum> <Platz> <Teil> <Name=Befehl;schlüssel:wert;…> …: gepaarte Gegenprobe der Lenk-Befehle mit einzelnen Bausteinen (globalThis.FUN), 24 Spiele je Teil,
// eigene Startwerte ab 1450000. Ausgabe je Spiel: [Startwert, Fassung, Tore, Gegentore, Schüsse, Gegnerschüsse, Angriffe außen, Angriffe gesamt].
const [dir, platz, teil, ...liste] = process.argv.slice(2); const I = (p) => import(`file://${dir}/src/${p}`);
const [name, rest] = liste[0].split('='), [cmd, ...kv] = rest.split(';');
if (kv.length) globalThis.FUN = Object.fromEntries(kv.map((x) => x.split(':')).map(([k, v]) => [k, +v]));
await I('career/career.js');
const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES: P0, BUND_PITCHES } = await I('sim/pitch.js'), { setOrder } = await I('sim/plan.js'), { enableManager } = await I('sim/coach.js');
const pitch = P0[platz] ?? BUND_PITCHES[platz]; if (!pitch) throw new Error('Platz unbekannt: ' + platz); const out = [], N = 3;
for (let i = +teil * N; i < +teil * N + N; i++) {
  const m = createMatch({ seed: 1450000 + i, pitch, human: false, duration: matchDuration(pitch), aiCoach: false });
  enableManager(m, 0); if (cmd !== '-') setOrder(m, 0, ...cmd.split(':'));
  let sh = 0, os = 0; const team = new Map(m.players.concat(m.bench?.flat?.() ?? []).map((p) => [p.id, p.team]));
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); for (const e of m.events) if (e.type === 'shot') (team.get(e.playerId) ?? m.players.find((p) => p.id === e.playerId)?.team) === 0 ? sh++ : os++; m.events.length = 0; }
  let w = 0, g = 0; for (const p of m.log.poss) if (p.team === 1 && p.entryLane) { g++; if (p.entryLane !== 'centre') w++; }
  out.push([i, name, m.score[0], m.score[1], sh, os, w, g]);
}
console.log(JSON.stringify(out));
