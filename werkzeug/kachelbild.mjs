// Wiederverwendete Kachel gegen frisch gemalte: dieselben Bildpunkte? node kachelbild.mjs <Repo> <Server>
const [repo, base] = process.argv.slice(2); process.env.E2E_BASE = base;
const lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch(), p = await lib.page(b, 'land', { query: '?venue=rasenplatz&notitle&trainer&debug&dauer=120&seed=4&quality=ANDROID_LOW' });
await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 30000 }); await p.waitForTimeout(1500);
console.log(await p.evaluate(async () => {
  const v = __sl.view, m = __sl.match, men = m.players.filter((q) => q.team === 0 && q.role !== 'gk'), h = 1; let bad = 0, n = 0, reused = 0;
  const px = (q) => { const c = v.models.get(q.id).cloth, H = c.atlas.canvas.height / c.atlas.capacity; return c.atlas.ctx.getImageData(0, c.tile * H, c.atlas.canvas.width, H).data; };
  for (let r = 0; r < 3; r++) for (const q of men) {
    v.models.get(q.id); const first = v.rekit(m, q), a = px(q).slice(), t1 = first.cloth.tile; const again = v.rekit(m, q), z = px(q); n++; if (again.cloth.tile !== t1) reused++;
    let d = 0; for (let i = 0; i < a.length; i++) d += a[i] !== z[i]; if (d) bad++;
  }
  return JSON.stringify({ geprüft: n, 'andere Kachel': reused, 'abweichend': bad });
})); console.log('Fehler', p.errors.length); await b.close();
