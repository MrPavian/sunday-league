const S = {}; for (const l of (await import('node:fs')).readFileSync(0, 'utf8').trim().split('\n')) for (const [k, v] of Object.entries(JSON.parse(l))) S[k] = (S[k] ?? 0) + v;
const g = S.games, pc = (a, b) => (b ? (100 * a / b).toFixed(1) + ' %' : '–');
console.log(`Spiele ${g}  Tore ${(S.goals / g).toFixed(2)}  Ballverluste im eigenen Abwehrdrittel (ungeordnet) je Spiel ${(S.loss / g).toFixed(2)}, Tor ≤ 15 s ${(S.goal15 / g).toFixed(2)} je Spiel`);
const kinds = Object.keys(S).filter((k) => k.startsWith('k_')).sort((a, b) => S[b] - S[a]);
for (const k of kinds.slice(0, 14)) { const n = k.slice(2); console.log(`  ${n.padEnd(34)} ${(S[k] / g).toFixed(2)} je Spiel (${pc(S[k], S.loss)})  Tore daraus ${((S['g_' + n] ?? 0) / g).toFixed(3)}  Passlänge ${S['len_' + n] ? (S['len_' + n] / S[k]).toFixed(1) + ' m' : '–'}`); }
