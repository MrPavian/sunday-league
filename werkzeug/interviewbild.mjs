// interviewbild.mjs <Repo> <Ordner> <Server> <venue:größe:seed:sprache[:zusatz],…>: Abpfiff vorspulen, Interview (Schalter per Umleitung an) Satz für Satz fotografieren.
const [dir, out, base, list] = process.argv.slice(2); process.env.E2E_BASE = base;
const { launch, page, leaveHalftime, smallTargets } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch();
await Promise.all(list.split(',').map(async (it) => {
  const [venue, size, seed, lang, extra = ''] = it.split(':'), n = `${venue}-${size}-${seed}-${lang}`;
  const p = await page(b, size, { query: '?notitle', store: { 'sunday-league:lang': lang } });
  await p.route(/render\/interview\.js/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('on: false', 'on: true') }); });
  await p.goto(`${base}/?venue=${venue}&notitle&debug&dauer=60&seed=${seed}&lang=${lang}${extra}`);
  await p.waitForFunction(() => globalThis.__sl?.match, null, { timeout: 60000 });
  await p.evaluate(() => { const { match: m, regie: r } = __sl; while (m.time < m.duration * 0.97 && m.phase !== 'ended') r.next().events.length = 0; });
  await leaveHalftime(p);
  await p.waitForFunction(() => document.body.classList.contains('talking'), null, { timeout: 60000 }).catch(() => console.log(n, 'KEIN INTERVIEW'));
  const say = [];
  for (let i = 0; i < 6; i++) {
    await p.waitForTimeout(900);
    const s = await p.evaluate(() => ({ on: document.body.classList.contains('talking'), who: document.querySelector('#replay b').textContent, text: document.querySelector('#replay span').textContent, end: !document.getElementById('end').hidden, card: document.querySelector('#replay .replay-card').getBoundingClientRect().toJSON(), h: innerHeight, over: document.documentElement.scrollWidth - innerWidth, draw: __sl.renderer.info.render.calls }));
    if (!s.on) { say.push(s.end ? 'dann Kreisblatt' : 'KEIN KREISBLATT'); break; }
    say.push(`${s.who}: ${s.text}`);
    if (!i) say.push(`[Schild ${Math.round(s.card.height)} von ${s.h} px, Überbreite ${s.over}, kleine Ziele ${(await smallTargets(p, '#replay button')).length}]`);
    if (i < 4) await p.screenshot({ path: `${out}/${n}-${i}.png` });
    await p.mouse.click(100, 90);
  }
  console.log(`${n}\n  ${say.join('\n  ')}\n  Fehler ${p.errors.length} ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
}));
await b.close();
