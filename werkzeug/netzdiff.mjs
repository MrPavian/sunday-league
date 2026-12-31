// Ab wann und worin weicht ein Spiel mit Tornetz vom alten Stand ab? node netzdiff.mjs <RepoNeu> <RepoAlt> <venue> <Seeds>
const [A, B, venue, seeds] = process.argv.slice(2);
const load = async (R) => ({ ...(await import(`${R}/src/sim/match.js`)), ...(await import(`${R}/src/sim/pitch.js`)) }); const [a, b] = [await load(A), await load(B)];
const diff = (x, y, p, out) => { if (out.length > 14 || x === y || (Number.isNaN(x) && Number.isNaN(y))) return; if (x && y && typeof x === 'object' && typeof y === 'object') { if (p.split('.').length > 5) return; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (typeof x[k] !== 'function') diff(x[k], y[k], `${p}.${k}`, out); } else if (typeof x !== 'function') out.push(`${p}: ${typeof x === 'object' ? '{}' : x} / ${typeof y === 'object' ? '{}' : y}`); };
for (const s of seeds.split(',')) { const mk = (l) => l.createMatch({ seed: +s, pitch: l.PITCHES[venue], human: false, level: 5 }), m = mk(a), n = mk(b); let goal = false;
  for (let i = 0; i < 60 * 1200 && m.phase !== 'ended'; i++) { a.stepMatch(m, undefined, 1 / 60); b.stepMatch(n, undefined, 1 / 60); m.events.length = n.events.length = 0;
    if (m.phase === 'goal') goal = true; if (goal && m.phase === 'play') { const out = []; diff(m, n, '', out); if (out.length) { console.log(`Seed ${s}, ${m.time.toFixed(1)} s:\n  ` + out.join('\n  ')); break; } goal = false; } } }
