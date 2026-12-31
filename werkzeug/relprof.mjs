globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2]; const C = await import(`file://${d}/src/career/career.js`), R = await import(`file://${d}/src/career/relegation.js`), B = await import(`file://${d}/src/career/bgsim.js`).catch(() => ({}));
const c = C.createCareer({ seed: 41 }); const me = C.humanClub(c).id; const cpu = c.clubs.filter((x) => !x.human).map((x) => x.id); const order = [cpu[0], me, ...cpu.slice(1)]; const rank = Object.fromEntries(order.map((id, i) => [id, i]));
while (!C.seasonOver(c)) { for (const f of c.fixtures[c.round]) f.result ??= rank[f.home] < rank[f.away] ? { home: 2, away: 0 } : { home: 0, away: 2 }; C.finishRound(c); }
console.log('nötig', JSON.stringify(R.relegationNeeded(c)));
const r = R.startRelegation(c); let k = 0; const { simulateSync } = B.simulateSync ? B : await import(`file://${d}/src/career/career.js`);
while (!r.done && k++ < 6) { const p = R.prepareRelegationMatch(c); let a = performance.now(); simulateSync(p); const ms = Math.round(performance.now() - a); const m = p.match ?? p.m ?? p; R.recordRelegationLeg(c, p); console.log('Spiel', k, ms, 'ms', 'Format', m?.format ?? m?.setup?.format ?? '?', 'Halbzeit', m?.halfLength ?? '?', 'Zeit', Math.round(m?.time ?? 0), 'Stand', JSON.stringify(m?.score)); }
