// Präsident, Abpfiff, „Weiter“ antippen – mehrfach; schreibt auf, was den Knopf verdeckt. node peloop.mjs <Repo> <Server> <Bilder> <Anzahl>
const [R, S, OUT, NUM] = process.argv.slice(2); process.env.E2E_BASE = S;
const { launch, page, click, leaveHalftime } = await import(`${R}/scripts/e2e/lib.mjs`);
const b = await launch();
for (let i = 0; i < +NUM; i++) {
  const p = await page(b, 'port', { query: '?notitle&debug&dauer=60' });
  await p.click('.career button'); await p.waitForTimeout(500); await p.click('#creator [data-action="startMode"][data-value="president"]');
  await p.fill('#cc-first', 'Erika'); await p.fill('#cc-last', 'Test'); await p.click('#creator [data-action="done"]'); await p.waitForTimeout(1500);
  await click(p, '[data-action="foundClub"]'); await p.waitForTimeout(800); await click(p, '.hire [data-action="talk"]'); await click(p, '.hire [data-action="sign"]'); await p.waitForTimeout(800);
  if (await p.$('[data-tut="no"]')) await click(p, '[data-tut="no"]');
  await click(p, '[data-action="onCoach"]'); await p.waitForTimeout(2500);
  await p.evaluate(() => { const { match: m, regie: r } = __sl; while (m.time < m.duration * 0.95 && m.phase !== 'ended') r.next().events.length = 0; });
  await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 120000 }).catch(() => {});
  const scenes = !!(await p.$('#end [data-scenes]'));
  if (scenes) { await click(p, '#end [data-scenes]'); await p.waitForTimeout(1000); await click(p, '#replay button'); await p.waitForTimeout(500); }
  const look = () => p.evaluate(() => { const g = document.querySelector('#shoutbar [data-tap="restart"]'), r = g.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { r: [r.x, r.y, r.width, r.height].map(Math.round), top: e === g || g.contains(e) ? 'Knopf' : `${e?.id}.${e?.className}`, body: document.body.className, end: !document.getElementById('end').hidden, replay: !document.getElementById('replay').hidden, text: document.querySelector('#replay b').textContent, club: !document.getElementById('club').hidden, phase: __sl.match?.phase, mode: __sl.mode }; });
  // Bilder je Sekunde hinter der Zeitung, mit und ohne unscharfe Kulisse
  const fps = (off) => p.evaluate((off) => new Promise((done) => { const px = __sl.pixel; if (off && px) Object.defineProperty(px, 'softBackdrop', { value: false, writable: false, configurable: true }); let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t < 4000 ? requestAnimationFrame(f) : done([Math.round((performance.now() - t) / n), !!px, px?.softBackdrop, __sl.view?.renderer?.info?.render?.calls ?? null]); }; requestAnimationFrame(f); }), off);
  if (process.env.FPS) console.log('Bild ms', JSON.stringify(await fps(false)), JSON.stringify(await fps(true)));
  const a = await look(), t0 = Date.now(); let err = null;
  const cdp = process.env.PROF ? await p.context().newCDPSession(p) : null; if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); }
  await p.locator('#shoutbar [data-tap="restart"]').tap({ timeout: 5000 }).catch((e) => (err = e.message));
  const ms = Date.now() - t0;
  if (cdp) { const { profile: q } = await cdp.send('Profiler.stop'); const self = new Map(), by = new Map(q.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of q.nodes) for (const k of n.children ?? []) par.set(k, n.id);
    const tot = new Map(); q.samples.forEach((id, j) => { const d = q.timeDeltas[j] / 1000, n = by.get(id), nm = (x) => `${x.callFrame.functionName || '(anonym)'}:${x.callFrame.url.split('/').pop().slice(0, 12)}:${x.callFrame.lineNumber}`; self.set(nm(n), (self.get(nm(n)) ?? 0) + d); const seen = new Set(); for (let k = id; k != null; k = par.get(k)) { const x = nm(by.get(k)); if (!seen.has(x)) seen.add(x), tot.set(x, (tot.get(x) ?? 0) + d); } });
    const top = (m) => [...m].sort((x, y) => y[1] - x[1]).slice(0, 22).map(([k, v]) => `${Math.round(v)} ${k}`).join('\n   '); console.log('SELBST\n   ' + top(self)); console.log('GESAMT\n   ' + top(tot)); }
  if (err) await p.screenshot({ path: `${OUT}/pe-${i}.png` });
  const ok = await p.waitForFunction(() => !document.getElementById('club').hidden, null, { timeout: 15000 }).then(() => true).catch(() => false);
  console.log(i, scenes ? 'Szenen' : 'ohne', ms, 'ms', ok ? 'im Vereinsheim' : 'HÄNGT', p.errors.join('|'), JSON.stringify(a)); if (err) console.log(err.slice(0, 900), JSON.stringify(await look()));
  await p.context().close();
}
await b.close();
