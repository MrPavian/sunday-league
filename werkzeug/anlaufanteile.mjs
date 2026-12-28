// Summen der Elfmeter-Varianten gegen die Bundesliga-Auszählung. node anlaufanteile.mjs <Repo>
const { pickKind, KINDS, planRun } = await import(`${process.argv[2]}/src/render/player/runup.js`), n = {}, st = [0, 0, 0], Z = 20000;
const pitch = { boundary: 'fence', halfWidth: 34, halfLength: 52.5, wallX: 57, goalHalfWidth: 3.66 }, p = { pos: { x: 41, z: 0 }, facing: { x: 1, z: 0 } }; let brk = 0, fast = 0, ang = [];
for (let h = 0; h < Z; h++) { const hash = Math.imul(h + 1, 0x9e3779b1) ^ (h << 7), R = planRun({ pitch, players: [p], time: h * 0.37 }, p, { use: 'penalty', key: 1, left: 1.8 }, hash, 1); if (!R) { n.nix = (n.nix ?? 0) + 1; continue; }
  n[R.kind] = (n[R.kind] ?? 0) + 1; const c = R.steps.filter((s) => s.l > 0.15).length; st[c <= 3 ? 0 : c <= 5 ? 1 : 2]++; if (['stopp', 'stotter', 'hopser', 'trippel'].includes(R.kind)) brk++; if (['lang', 'weit'].includes(R.kind)) fast++; ang.push(Math.abs(Math.PI / 2 - R.a) * 57.3); }
ang.sort((a, b) => a - b); const pr = (x) => ((x / Z) * 100).toFixed(1);
console.log('Varianten %', Object.entries(n).map(([k, v]) => `${k} ${pr(v)}`).join(' · ')); console.log(`1–3 / 4–5 / >5 Schritte: ${st.map(pr).join(' / ')} (echt 50 / 42 / 8) · mit Unterbrechung ${pr(brk)} (echt 35) · schnell ${pr(fast)} (echt 26) · Winkel 5/50/95 %: ${[0.05, 0.5, 0.95].map((w) => ang[Math.floor(ang.length * w)].toFixed(0)).join('/')}°`);
