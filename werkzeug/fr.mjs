const R = process.argv[2]; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { createCareer } = await import(R + '/src/career/career.js'); const F = await import(R + '/src/career/friendlies.js'); F.FRIENDLY.on = true;
for (let s = 1; s <= 60; s++) for (const mode of ['coachOnly', 'president']) {
  let c; try { c = createCareer({ seed: s, coach: { first: 'A', last: 'B', age: 40, style: 'spielmacher', profession: 'Lehrer', mode, look: {} } }); } catch (e) { console.log(s, mode, e.message); break; }
  const g = F.friendlyDue(c) ? F.friendlyGames(c) : []; const bad = g.filter((x) => !F.friendlyClub(c, x)); if (bad.length) console.log(s, mode, JSON.stringify(bad), JSON.stringify(c.friendlies.guests.map((x) => x.id)), c.clubs.map((x) => x.id).join(','));
}
