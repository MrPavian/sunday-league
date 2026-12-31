const R = process.argv[2]; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { createCareer, nextSeason } = await import(R + '/src/career/career.js'); const F = await import(R + '/src/career/friendlies.js'); F.FRIENDLY.on = true;
const c = createCareer({ seed: 41 }); c.round = c.fixtures.length; c.week = null;
let v = c.friendlies; const wrap = (f) => { if (!f || f.__w) return f; let g = f.guests; Object.defineProperty(f, 'guests', { get: () => g, set: (x) => { console.log('guests', g.length, '→', x.length, new Error().stack.split('\n').slice(2, 7).map((s) => s.trim().replace(/\(.*\//, '(')).join(' < ')); g = x; } }); return f; };
Object.defineProperty(c, 'friendlies', { get: () => v, set: (x) => { console.log('neu', x.key, x.guests.map((g) => g.id).join(), new Error().stack.split('\n').slice(2, 6).map((s) => s.trim().replace(/\(.*\//, '(')).join(' < ')); v = wrap(x); } }); wrap(v);
nextSeason(c);
