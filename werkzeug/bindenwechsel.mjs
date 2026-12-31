// Kapitänsbinde wandert mehrmals: läuft das Bild weiter? node bindenwechsel.mjs <Repo> <Server> <venue>
const [repo, base, venue] = process.argv.slice(2); process.env.E2E_BASE = base;
const lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch(), p = await lib.page(b, 'land', { query: `?venue=${venue}&notitle&trainer&debug&dauer=120&seed=4&quality=ANDROID_LOW` });
await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 30000 }); await p.waitForTimeout(2000);
const out = [];
for (let i = 0; i < 8; i++) {
  out.push(await p.evaluate((i) => { const m = __sl.match, men = m.players.filter((q) => q.team === 0 && q.role !== 'gk'); m.players.forEach((q) => q.team === 0 && delete q.captain); men[i % men.length].captain = true; return men[i % men.length].id; }, i));
  await p.waitForTimeout(700);
}
const st = await p.evaluate(() => { const v = __sl.view ?? __sl.matchView, a = [...(v?.atlases?.entries() ?? [])].map(([k, x]) => `${k}: benutzt ${x.used}/${x.capacity}, frei ${x.free?.length ?? '-'}, Figuren ${x.refs}`); return { a, mark: v ? __sl.match.players.filter((q) => q.captain && q.team === 0).map((q) => !!v.models.get(q.id).armband) : null }; });
console.log(venue, JSON.stringify(st), 'Fehler:', p.errors.length, (p.errors[0] ?? '').slice(0, 160)); await b.close();
