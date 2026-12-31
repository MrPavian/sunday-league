// aufderstelle.mjs <Repo> [Seeds]: Wer läuft in einem Vorfall auf der Stelle (Beine laufen nach vel, Ort bleibt) oder gleitet (Ort ohne vel)?
// Zählt Sekunden je Vorfall, Platz und Person: Besucher, Schiedsrichter, Spieler; auch 8 s danach.
const [repo, seeds = '3'] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), { PITCHES } = await import(`${repo}/src/sim/pitch.js`), { VENUE_INCIDENTS } = await import(`${repo}/src/sim/incidents.js`);
const DT = 1 / 60, sum = {};
for (const [venue, types] of Object.entries(VENUE_INCIDENTS)) for (const type of new Set(types)) for (let seed = 1; seed <= +seeds; seed++) {
  if (!PITCHES[venue]) continue;
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, duration: 80, incidents: true }); m.incidentPlan = { type, at: 2 };
  let i = 0; for (; i < 3600 && m.incident?.type !== type; i++) stepMatch(m, undefined, DT); if (m.incident?.type !== type) continue;
  const last = new Map(); let after = 0;
  while (after < 8 * 60) {
    if (!m.incident) after++;
    const who = [...(m.visitors ?? []).map((v) => [v.id, v]), ['schiri', m.referee], ...m.players.map((p) => ['spieler', p, p])].filter((x) => x[1]);
    for (const [id, e] of who) last.set(e, { x: e.pos.x, z: e.pos.z });
    stepMatch(m, undefined, DT); m.events.length = 0;
    if (m.phase === 'ended') break;
    for (const [id, e, p] of who) {
      const a = last.get(e), way = Math.hypot(e.pos.x - a.x, e.pos.z - a.z) / DT, v = Math.hypot(e.vel?.x ?? 0, e.vel?.z ?? 0);
      if (p && (p.state !== 'normal' || !m.incident)) continue;
      const k = v > 0.5 && way < v * 0.3 ? 'stelle' : way > 0.8 && v < way * 0.3 && way < 12 ? 'gleitet' : null;
      if (k) { const key = `${type} ${venue} ${id} ${k}${m.incident ? '' : ' (danach)'}`; sum[key] = (sum[key] ?? 0) + DT / +seeds; }
    }
  }
}
for (const [k, v] of Object.entries(sum).sort((a, b) => b[1] - a[1])) if (v > 0.15) console.log(v.toFixed(2).padStart(6), 's', k);
