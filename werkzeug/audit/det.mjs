// Wiederholbarkeit: gleicher Startwert zweimal; verzahnt mit einem anderen Spiel; mit Kopie (Regie); andere Sprache; andere Schrittweite
import { createHash } from 'node:crypto';
const R = process.argv[2]; const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'); const { PITCHES } = await import(R + '/src/sim/pitch.js'); const rp = await import(R + '/src/sim/replay.js'); const i18n = await import(R + '/src/core/i18n.js');
const sig = (m) => createHash('sha256').update(JSON.stringify([m.score, m.time, m.ball.pos, m.players.map((p) => [p.pos.x, p.pos.z, p.stamina])])).digest('hex').slice(0, 12);
const mk = (seed, id) => createMatch({ seed, pitch: PITCHES[id], human: false, duration: 90, incidents: true });
const run = (m, each) => { let i = 0; while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; each?.(m, i++); } return sig(m); };
const all = ['hinterhof', 'parkplatz', 'park', 'ascheplatz', 'rasenplatz', 'sportplatz', 'grossfeld', 'halle']; const bad = { zweimal: 0, verzahnt: 0, kopie: 0, sprache: 0 }; let n = 0; const ids = all; const mine = process.argv[3].split(',');
console.log('replay-Exporte', Object.keys(rp).join(','));
const clone = rp.cloneMatch ?? rp.copyMatch ?? rp.snapshotMatch;
for (const id of mine) for (const seed of [21, 22, 23]) {
  n++; const a = run(mk(seed, id)); if (run(mk(seed, id)) !== a) bad.zweimal++;
  const x = mk(seed, id), y = mk(seed + 100, ids[(ids.indexOf(id) + 3) % ids.length]); if (run(x, () => { if (y.phase !== 'ended') { stepMatch(y, undefined, 1 / 60); y.events.length = 0; } }) !== a) { bad.verzahnt++; console.log('verzahnt anders', id, seed); }
  if (clone) { let c = null; const z = mk(seed, id); const s = run(z, (m, i) => { if (i === 1500) c = clone(m); }); if (s !== a) { bad.kopie++; console.log('Kopie stoert das Original', id, seed); } if (c && run(c) !== a) { bad.kopie++; console.log('Kopie laeuft anders weiter', id, seed); } }
  i18n.setLang?.('en'); if (run(mk(seed, id)) !== a) { bad.sprache++; } i18n.setLang?.('de');
}
console.log('Spiele', n, 'Abweichungen', bad);
