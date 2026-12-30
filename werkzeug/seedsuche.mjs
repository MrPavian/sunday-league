// Startwerte für Tests, die ein bestimmtes Spiel brauchen (nach Aufstellen an). Aufruf: node seedsuche.mjs <Repo> <kamera|tore|hopser|wechsel> …
const [repo, what, venue, from, to] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), { PITCHES } = await import(`${repo}/src/sim/pitch.js`);
const { slideDodger } = await import(`${repo}/src/render/reactions.js`);
for (let seed = +from; seed <= +to; seed++) {
  const opt = { seed, pitch: PITCHES[venue], human: false, ...(what === 'hopser' ? { aiCoach: false } : {}) }, m = createMatch(opt), r = { seed };
  for (let k = 0; m.phase !== 'ended' && k < 60 * 1200; k++) {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) if (e.type === 'goal' && r.tor == null) r.tor = k;
    if (m.setPiece?.type === 'corner' && r.ecke == null) r.ecke = k;
    m.events.length = 0;
    if (what === 'hopser' && m.time < 120 && m.players.some((p) => slideDodger(p) != null)) { r.hop = +m.time.toFixed(0); break; }
    if (what === 'hopser' && m.time >= 120) break;
    if (what === 'kamera' && r.tor != null && r.ecke != null) break;
  }
  r.stand = m.score.join(':');
  if (what !== 'hopser' || r.hop) console.log(venue, JSON.stringify(r));
}
