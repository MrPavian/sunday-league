// Klang des Fangzauns im echten Spiel: zählt Einschläge und hörbare Klänge. E2E_BASE=<Dev-Server> node zaunton.mjs <Repo> <Platz> <Sekunden>
const [repo, venue, secs] = process.argv.slice(2), lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch();
const p = await lib.page(b, 'land', { query: `?venue=${venue}&notitle&debug&trainer&seed=4&dauer=240&quality=ANDROID_LOW` }), err = []; p.on('pageerror', (e) => err.push(e.message));
await p.waitForTimeout(2500);
await p.evaluate(async () => { const { Sound } = await import(performance.getEntriesByType('resource').map((r) => r.name).find((n) => /audio\/Sound\.js/.test(n))); window.Z = { hits: [], rufe: 0 }; const f = Sound.prototype.fence, n = Sound.prototype.noise, bo = Sound.prototype.board;
  Sound.prototype.fence = function (h) { window.Z.rufe++; if (h) { const e = { v: +h.v.toFixed(1), flank: h.flank, x: +h.x.toFixed(1), z: +h.z.toFixed(1), n: 0, ctx: !!this.ctx }; window.Z.cur = e; f.call(this, h); window.Z.cur = null; window.Z.hits.push(e); } };
  Sound.prototype.noise = function (...a) { if (window.Z.cur) window.Z.cur.n++; return n.apply(this, a); }; });
await p.mouse.click(400, 150); await p.keyboard.press('Shift');
await p.waitForTimeout(+secs * 1000);
console.log(venue, JSON.stringify(await p.evaluate(() => ({ rufe: window.Z.rufe, hits: window.Z.hits }))), err.join() || 'keine Seitenfehler'); await b.close();
