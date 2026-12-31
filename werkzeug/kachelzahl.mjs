// Wie oft läuft die Trikottextur (KitAtlas) über? Zählt wie MatchView.rekit. node kachelzahl.mjs <Repo> <Stufe> <Spiele>
const [repo, lv, n] = process.argv.slice(2);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { createCareer, startWeek, prepareMatch, humanFixture } = await import(repo + '/src/career/career.js');
const { moveTo } = await import(repo + '/src/career/clubchange.js'), { ensureLeagues: E } = await import(repo + '/src/career/pyramid.js');
const { stepMatch } = await import(repo + '/src/sim/match.js'), { allPlayers } = await import(repo + '/src/sim/squad.js');
const level = +lv; let over = 0, games = 0, kits = 0, spare = 0; const when = [];
for (let i = 0; i < +n; i++) {
  const c = createCareer({ seed: +(process.argv[5] ?? 100) + i }); if (level > 1) moveTo(c, E(c)[level][3].id, level); startWeek(c);
  const { match: m } = prepareMatch(c, humanFixture(c)); m.humanTeam = null;
  const seen = new Map(), used = {}, cap = [0, 1].map((t) => allPlayers(m).filter((p) => p.team === t).length); let hit = null;
  const kit = (p) => { const k = `${p.team}|${p.role === 'gk'}`; used[k] = (used[k] ?? 0) + 1; if (used[k] > cap[p.team]) hit ??= Math.round((m.time / m.duration) * 90); seen.set(p.id, [p.role === 'gk', !!p.captain]); };
  for (const p of allPlayers(m)) kit(p);
  spare += [0, 1].filter((t) => cap[t] - used[`${t}|false`] <= 1).length;
  for (let k = 0; m.phase !== 'ended' && k < 60 * 1500; k++) { m.events.length = 0; stepMatch(m, undefined, 1 / 60); if (k % 6) continue; for (const p of m.players) { const s = seen.get(p.id); if (!s || s[0] !== (p.role === 'gk') || s[1] !== !!p.captain) { kits++; kit(p); } } }
  games++; if (hit != null) { over++; when.push(hit); }
}
console.log(`Stufe ${level}: ${over} von ${games} Spielen mit voller Textur (Minute ${when.join(', ') || '–'}), neue Figuren je Spiel ${(kits / games).toFixed(2)}, Teams mit höchstens einem freien Platz ${spare} von ${2 * games}`);
