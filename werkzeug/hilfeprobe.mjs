globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const d = process.argv[2], m = (f) => import(`file://${d}/src/career/${f}.js`);
const [C, D, A, K] = await Promise.all(['career', 'desk', 'assembly', 'cabinet'].map(m)); D.DESK.cabinet = true;
const c = C.createCareer({ seed: 4, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' } });
console.log(A.officeIds(c), Object.fromEntries(A.officeIds(c).map((id) => [id, A.candidates(c, id).map((k) => [k.name, k.age, k.wants, k.manner, k.kind].join('/'))])));
A.holdAssembly(c, { vize: 'kennt', kasse: 'sparsam', jugend: 'herz' });
for (const x of K.cabinet(c)) x.o.loyal = 90;
for (let w = 0; w < 9; w++) { console.log(c.round, D.desk(c).last, D.desk(c).items.map((i) => i.id + (K.voices(c, i).map((v) => ' ' + v.id + ':' + v.says.map((s) => s.s).join('/')).join('')))); c.round++; D.startWeek(c); K.startWeek(c); }
