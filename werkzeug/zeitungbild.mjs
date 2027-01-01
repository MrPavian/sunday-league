// zeitungbild.mjs <Repo> <Ziel> <Grösse> <Sprache> [Liga]: Montagsausgabe nach einem Spieltag fotografieren (Dev-Server; der Schalter wird hier eingeschaltet).
const [dir, out, size, lang, lvl = '1'] = process.argv.slice(2);
const { launch, page, click } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const { createCareer, currentFixtures, finishRound, humanClub } = await import(`file://${dir}/src/career/career.js`);
const { ensureLeagues } = await import(`file://${dir}/src/career/pyramid.js`); const { moveTo } = await import(`file://${dir}/src/career/clubchange.js`);
const c = createCareer({ seed: 5, leagueSize: 20 }), level = +lvl; if (level > 1) moveTo(c, ensureLeagues(c)[level][2].id, level);
let s = 11; const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 16) / 65536, goals = () => Math.floor(rnd() * rnd() * 7);
for (let k = 0; k < 5; k++) { while (c.week?.breakWeek) finishRound(c); for (const f of currentFixtures(c)) f.result = { home: goals(), away: goals() }; if (k < 4) finishRound(c); }
c.presse = { rel: {}, next: 99, now: null, words: [], recall: null, asked: {}, log: [{ medium: 'kurier', text: 'Präsident verspricht neue Flutlichtmasten bis zum Winter', good: true, season: c.season, round: c.round }], coach: null, fresh: false };
c.pendingNews = ['Kreisblatt: Vereinsrekord! Höchster Sieg der Vereinsgeschichte: 6:0.', 'Kreisblatt: Cem Herrmann, Trainer von Grill & Chill 09: „Gegen die spielen wir immer gern.“'];
const b = await launch(), p = await page({ newContext: (o) => b.newContext({ ...o, deviceScaleFactor: +(process.env.SCALE ?? 1) }) }, size, { query: '?notitle&debug', store: { 'sunday-league:lang': lang, 'sunday-league:career': JSON.stringify(c) } });
if (!process.env.BAU) await p.route('**/src/career/mondaypaper.js*', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('PAPER = { on: false', 'PAPER = { on: true') }); }); await p.reload(); await p.waitForTimeout(1500);
await click(p, '.career [data-c="continue"]'); await p.waitForSelector('.results-clip', { timeout: 30000 }).catch(() => console.log('kein Ergebniszettel'));
await p.evaluate(() => document.querySelector('.tutorial:not([hidden]) [data-tut="stop"]')?.click()); await p.waitForTimeout(300);
const look = async (n) => {
  await p.evaluate(() => document.querySelector('.results-clip').scrollIntoView({ block: 'start' })); await p.waitForTimeout(150); await p.screenshot({ path: `${out}/zeitung-${size}-${lang}-${lvl}-${n}.png` });
  console.log(size, lang, n, await p.evaluate(() => { const r = document.querySelector('.results-clip'); return JSON.stringify({ ueberlauf: [...r.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className || e.tagName), klein: [...r.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().height < 44).length, hoehe: Math.round(r.getBoundingClientRect().height), weiter: Math.round(r.querySelector('[data-action="onNextWeek"]').getBoundingClientRect().top), fenster: innerHeight }); }));
};
await look('vorn'); await click(p, '[data-action="paperPage"][data-value="back"]'); await p.waitForTimeout(200); await look('hinten');
console.log('Fehler', p.errors.length, p.errors[0] ?? ''); await b.close();
