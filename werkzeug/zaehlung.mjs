const b = process.argv[2] + '/src/career/'; const im = (f) => import(b + f + '.js');
const E = await im('events'), D = await im('desk'), M = await im('deskmatters'), X = await im('deskleagues').catch(() => ({})), CO = await im('councils'), F = await im('facilities'), A = await im('assembly');
const PQ = await import(process.argv[2] + '/src/data/pressquestions.js');
console.log('events exports', Object.keys(E).filter((k) => /EVENT|PACK|rolled/i.test(k)), 'rolled', E.rolledEventIds?.()?.length ?? E.rolledEventIds?.()?.size);
const mm = M.MATTERS ?? D.MATTERS; console.log('MATTERS', Object.keys(mm).length, 'mit Geschichte', Object.values(mm).filter((m) => m.tale).length, 'Geschichten', new Set(Object.values(mm).map((m) => m.tale).filter(Boolean)).size);
console.log('Councils', Object.fromEntries(Object.entries(CO.COUNCILS ?? {}).map(([k, v]) => [k, Object.keys(v.motions ?? {}).length])), Object.keys(CO).slice(0, 30).join(','));
console.log('Ausbauten', Object.keys(F.FACILITIES).length, 'Pressefragen', Object.keys(PQ).join(','), Object.values(PQ).map((v) => Object.keys(v ?? {}).length).join(','));
