// kopie2.mjs <dir>: Was macht die Spielkopie groß? Objekte je Zweig am Ende, dazu Halbzeit.
const d = process.argv[2];
const { createMatch, stepMatch } = await import(`${d}/src/sim/match.js`);
const { PITCHES } = await import(`${d}/src/sim/pitch.js`);
const { enableManager } = await import(`${d}/src/sim/coach.js`);
const m = enableManager(createMatch({ seed: 5, pitch: PITCHES.grossfeld, incidents: true }));
const count = () => {
  const seen = new Set([m.pitch]), out = {};
  const walk = (v, key) => { if (v === null || typeof v !== 'object' || seen.has(v)) return; seen.add(v); out[key] = (out[key] ?? 0) + 1;
    if (ArrayBuffer.isView(v)) { out[key + ' (Zahlen)'] = (out[key + ' (Zahlen)'] ?? 0) + v.length; return; }
    if (v instanceof Map) { for (const [a, b] of v) walk(a, key), walk(b, key); return; }
    if (v instanceof Set) { for (const a of v) walk(a, key); return; }
    for (const k of Object.keys(v)) walk(v[k], key); };
  // erst Spieler, damit sie nicht anderen Zweigen zugeschlagen werden
  for (const k of ['players', ...Object.keys(m)]) { const v = m[k]; if (v && typeof v === 'object' && !Array.isArray(v) && k === 'stats') { for (const s of Object.keys(v)) walk(v[s], 'stats.' + s); } else walk(v, k); }
  return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 10).map((x) => x.join(' ')).join(' | ');
};
const half = m.duration / 2;
let h = false;
while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (!h && m.time > 20) { h = true; console.log('20 s:', count()); } }
console.log('Ende:', count());
