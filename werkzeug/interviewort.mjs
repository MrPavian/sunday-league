// Wer steht im Interview hinter den beiden? interviewort.mjs <Repo> <Server> <venue:seed>
const [dir, base, it] = process.argv.slice(2); process.env.E2E_BASE = base; const [venue, seed] = it.split(':');
const { launch, page, leaveHalftime } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(), p = await page(b, 'land', { query: '?notitle' });
await p.route(/render\/interview\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); });
await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=60&seed=${seed}`); await p.waitForFunction(() => globalThis.__sl?.match);
await p.evaluate(() => { const { match: m, regie: r } = __sl; while (m.time < m.duration * 0.97 && m.phase !== 'ended') r.next().events.length = 0; });
await leaveHalftime(p); await p.waitForFunction(() => document.body.classList.contains('talking'), null, { timeout: 60000 });
console.log(JSON.stringify(await p.evaluate(() => { const v = __sl.view, t = v.interview.talk, near = []; v.root.parent.updateMatrixWorld(true); v.root.parent.traverse((o) => { if (!(o.isGroup || o.isSkinnedMesh) || !o.visible) return; const e = o.matrixWorld.elements; const d = Math.hypot(e[12] - t.reporter.x, e[14] - t.reporter.z); if (d < 4 && d > 0.1) near.push([o.name || o.type, Object.keys(o.userData).join(), e[12].toFixed(1), e[14].toFixed(1)]); }); return { at: t.reporter, staff: v.staff.map((o) => [o.visible, o.position.x, o.position.z, o.parent?.position.toArray()]), rim: v.crowd?.rim?.length, slots: v.crowd?.slots.filter((s) => Math.hypot(s.x - t.reporter.x, s.z - t.reporter.z) < 5).map((s) => [s.x, s.z]), near: near.slice(0, 12) }; }), null, 0));
await b.close();
