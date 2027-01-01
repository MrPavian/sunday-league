// Lebenswege im Browser: Entscheidung im Handy, Antwort, „Gute Seelen“, Heimspiel mit Schweigeminute. E2E_BASE=… node lebblatt.mjs <Repo> <Ordner>
const [repo, out] = process.argv.slice(2);
const lib = await import(`file://${repo}/scripts/e2e/lib.mjs`);
const b = await lib.launch();
const jobs = [['port', 'abschied', 2], ['land', 'abschied', 2], ['port', 'tief', 0], ['land', 'nachlass_geld', 0], ['port', 'zusammenbruch', 0], ['land', 'herz', 0]];
async function one([size, id, pick]) {
  const p = await lib.page(b, size, { query: '?notitle&debug&seed=7' });
  await lib.newCareer(p); await p.waitForTimeout(800);
  const info = await p.evaluate(async (id) => {
    const F = await import('/src/career/farewell.js'); const H = await import('/src/career/health.js');
    const key = 'sunday-league:career'; const c = JSON.parse(localStorage.getItem(key)); c.season = 4; c.week.event = null;
    F.farewellWeek(c); // füllt die Älteren
    c.week.event = null;
    const me = c.clubs.find((x) => x.human).id; const mine = c.fixtures[c.round].find((f) => f.home === me || f.away === me);
    if (mine.home !== me) [mine.home, mine.away] = [me, mine.home];
    const idx = c.clubs.find((x) => x.human).squad.find((i) => i !== c.coach?.idx);
    if (id === 'abschied') F.farewell(c, F.people(c).find((x) => x.kind === 'elder'));
    else H.setEvent(c, id, { s: idx, name: 'Erwin Probst', age: 74, sum: 125000, key: F.people(c)[0]?.key, kind: 'elder', role: 'platzwart' });
    localStorage.setItem(key, JSON.stringify(c)); return { da: F.LIFEPATHS.on, aeltere: F.elders(c).length, text: c.week.event.text.slice(0, 90) };
  }, id).catch((e) => ({ fehler: e.message.slice(0, 300) }));
  await p.evaluate(() => { Storage.prototype.setItem = () => {}; }); await p.reload(); await p.waitForTimeout(1200);
  await lib.click(p, '.career [data-c="continue"]'); await p.waitForTimeout(1500);
  await lib.click(p, '[data-action="area"][data-value="phone"]'); await p.waitForTimeout(500);
  if (await p.$('[data-action="phone-open"]')) { await lib.click(p, '[data-action="phone-open"]'); await p.waitForTimeout(500); }
  await p.screenshot({ path: `${out}/${id}-${size}-1.png` });
  const wide = [await lib.hScroll(p)];
  await lib.click(p, `.wa-pinned [data-action="event"][data-value="${pick}"]`); await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/${id}-${size}-2.png` });
  if (id === 'abschied') {
    await lib.click(p, '[data-action="area"][data-value="club"]'); await p.waitForTimeout(400); await lib.click(p, '[data-action="tab"][data-value="leben"]'); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('[data-testid="souls"]')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${id}-${size}-3.png` }); wide.push(await lib.hScroll(p));
    await lib.click(p, '[data-action="area"][data-value="home"]'); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector('[data-action="onCoach"]')?.click());
    const still = await p.waitForSelector('#silence:not([hidden])', { timeout: 30000 }).then(() => true, () => false); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${out}/${id}-${size}-4.png` }); info.still = still;
  }
  console.log(size, id, JSON.stringify(info), 'breit', wide.join(), 'Fehler', p.errors.length, p.errors[0]?.slice(0, 160) ?? '');
  await p.context().close();
}
for (let k = 0; k < jobs.length; k += 3) await Promise.all(jobs.slice(k, k + 3).map((j) => one(j).catch((e) => console.log(j.join(), 'ABBRUCH', e.message.slice(0, 250)))));
await b.close();
