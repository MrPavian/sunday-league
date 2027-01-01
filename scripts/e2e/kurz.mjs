// Kurze Browserprüfung, Pflicht bei jedem Hochladen (.github/workflows/ci.yml): Lässt sich das Spiel starten, spielen, speichern und
// fortsetzen, und fängt es Fehler auf? Ohne sie käme ein Spiel, das gar nicht startet, bei grünen Tests auf die Webseite und in die App.
// Die ausführlichen Prüfungen (ui, match, memory, modes) laufen weiter von Hand. Gewartet wird auf Zustände, nicht auf feste Zeiten.
import { createCareer, currentFixtures, humanClub, startWeek } from '../../src/career/career.js';
import { checker, click, launch, leaveHalftime, newCareer, page } from './lib.mjs';

const KEY = 'sunday-league:career';
const LONG = Number(process.env.E2E_WAIT) || 120000; // großzügig: GitHub-Rechner zeichnen ohne Grafikkarte
const shown = (p, id) => p.waitForFunction((i) => !document.getElementById(i).hidden, id, { timeout: LONG }).then(() => true, () => false);
const saved = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const notice = (p, kind) => p.waitForFunction((k) => { const n = document.getElementById('notice'); return !n.hidden && n.dataset.kind === k; }, kind, { timeout: LONG }).then(() => true, () => false);
const noticeKind = (p) => p.evaluate(() => { const n = document.getElementById('notice'); return n.hidden ? null : n.dataset.kind; });

// Spielfertige Karriere ohne Gründung und Tutorial; change(c) verändert sie vor dem Laden.
function career(change = () => {}) {
  const c = createCareer({ seed: 7, coach: { first: 'Erika', last: 'Test', age: 40, style: 'taktiker', children: [] } });
  startWeek(c);
  change(c);
  return JSON.stringify(c);
}
const withCareer = (b, query, change) => page(b, 'land', { query: `?notitle&debug&dauer=20${query}`, store: { [KEY]: career(change) } });
const toClub = async (p) => {
  await click(p, '#menu [data-c="continue"]');
  return shown(p, 'club');
};
// Karrierespiel an der Seitenlinie bis zum Kreisblatt.
async function playOut(p) {
  await p.locator('[data-action="onCoach"], [data-action="onPokalCoach"]').first().waitFor({ state: 'attached', timeout: LONG });
  await click(p, '[data-action="onPokalCoach"], [data-action="onCoach"]');
  for (let pause = 0; pause < 4 && (await p.evaluate(() => document.getElementById('end').hidden)); pause++) {
    await p.waitForFunction(() => !document.getElementById('halfpanel').hidden || !document.getElementById('end').hidden, null, { timeout: LONG }).catch(() => {});
    await leaveHalftime(p);
  }
  return p.evaluate(() => !document.getElementById('end').hidden);
}

async function wholeWay(b) {
  const ok = checker('Neue Karriere: gründen, spielen, Abpfiff, „Weiter“, neu laden, fortsetzen');
  const p = await page(b, 'land', { query: '?notitle&dauer=20' });
  await newCareer(p);
  ok(await shown(p, 'club'), 'Vereinsheim erscheint nicht');
  ok(await playOut(p), 'kein Abpfiff');
  const go = p.locator('#shoutbar [data-tap="restart"]');
  await go.tap({ timeout: 15000 }).catch((e) => ok(false, `„Weiter“ lässt sich nicht antippen (${e.message.split('\n')[0]})`));
  ok(await shown(p, 'club'), '„Weiter“ führt nicht ins Vereinsheim');
  // Der Rest des Spieltags rechnet im Hintergrund: fertig, wenn alle Spiele der Woche gespeichert sind.
  const done = await p.waitForFunction((k) => { const c = JSON.parse(localStorage.getItem(k)); return c.fixtures[c.round].every((f) => f.result); }, KEY, { timeout: LONG }).then(() => true, () => false);
  ok(done, 'Spieltag wird nicht fertig');
  const before = await saved(p);
  await p.reload();
  await p.waitForSelector('#menu [data-c="continue"]', { timeout: LONG }).catch(() => ok(false, 'nach dem Neuladen fehlt „Karriere fortsetzen“'));
  const after = await saved(p);
  ok(after.seed === before.seed && JSON.stringify(after.fixtures) === JSON.stringify(before.fixtures), 'Spielstand nach dem Neuladen ein anderer');
  await click(p, '#menu [data-c="continue"]');
  ok(await shown(p, 'club'), 'Fortsetzen öffnet das Vereinsheim nicht');
  ok(!p.errors.length, `Seitenfehler: ${p.errors.join(' | ')}`);
  await p.context().close();
  return ok.done();
}

async function carriesOn(b) {
  const ok = checker('Fehler in der Darstellung: Spiel läuft bis zum Abpfiff weiter, Meldung, Fehlerbericht');
  const p = await withCareer(b, '');
  await toClub(p);
  await p.evaluate(() => {
    // Ab jetzt scheitert jedes Zeigen der Ereignisse und – erst einmal, dann dauernd – das Bewegen der Figuren.
    window.__hurt = 'einmal';
    const hurt = (o) => {
      const proto = Object.getPrototypeOf(o);
      const { sync, handleEvents } = proto;
      proto.sync = function (...a) {
        if (window.__hurt === 'immer' || window.__hurt === 'einmal') {
          if (window.__hurt === 'einmal') window.__hurt = null;
          throw new Error('Probe Figuren');
        }
        return sync.apply(this, a);
      };
      proto.handleEvents = function (m, ...a) {
        if (m.events.length) throw new Error('Probe Ereignisse');
        return handleEvents.call(this, m, ...a);
      };
    };
    hurt(__sl.view);
  });
  ok(await notice(p, 'slip'), 'einzelner Fehler ohne Meldung');
  const f0 = await p.evaluate(() => __sl.diag.frame);
  ok(await p.waitForFunction((f) => __sl.diag.frame > f + 10, f0, { timeout: LONG }).then(() => true, () => false), 'Bild steht nach einem Fehler');
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: LONG }).catch(() => null), click(p, '#notice [data-action="notice-report"]')]);
  ok(file?.suggestedFilename() === 'sunday-league-fehlerbericht.json', 'kein Fehlerbericht als Datei');
  await click(p, '#notice [data-action="notice-close"]');
  await p.evaluate(() => (window.__hurt = 'immer'));
  ok(await notice(p, 'stuck'), 'dauernder Fehler ohne „Neu laden“');
  ok(!!(await p.$('#notice [data-action="notice-reload"]')), 'Knopf „Neu laden“ fehlt');
  ok(await playOut(p), 'mit Fehlern in der Darstellung kein Abpfiff');
  ok((await saved(p)).fixtures[0].some((f) => f.result), 'Ergebnis nicht gespeichert');
  await p.context().close();
  return ok.done();
}

async function roundGoesOn(b) {
  const ok = checker('Beschädigte Vereinsdaten: Spieltag wird trotzdem fertig, sonst zurück ins Menü – immer mit Meldung');
  const hurt = (change) => (c) => {
    const me = humanClub(c).id;
    const f = currentFixtures(c).find((x) => x.home !== me && x.away !== me);
    change(c.clubs.find((x) => x.id === f.home));
  };
  const p = await withCareer(b, '', hurt((club) => (club.venue = 'gibtsnicht'))); // dieses Spiel lässt sich nicht rechnen
  ok(await toClub(p), 'Vereinsheim öffnet nicht');
  await click(p, '[data-action="onSimulate"]');
  await click(p, '#ticker [data-action="skip"]');
  await click(p, '#ticker [data-action="done"]');
  ok(await notice(p, 'round'), 'keine Meldung über das ausgefallene Spiel');
  ok(await p.waitForFunction((k) => { const c = JSON.parse(localStorage.getItem(k)); return c.fixtures[c.round].every((f) => f.result); }, KEY, { timeout: LONG }).then(() => true, () => false), 'Spieltag wird nicht fertig');
  ok(!(await p.evaluate(() => /Spieltag läuft/.test(document.getElementById('club').textContent))), '„Spieltag läuft …“ bleibt stehen');
  await p.context().close();
  const q = await withCareer(b, '', hurt((club) => (club.squad = null))); // so lässt sich nicht einmal das Vereinsheim zeigen
  await click(q, '#menu [data-c="continue"]');
  ok(await notice(q, 'open'), 'nicht zu öffnender Stand ohne Meldung');
  ok(await shown(q, 'menu'), 'nicht zu öffnender Stand: kein Hauptmenü');
  await q.context().close();
  return ok.done();
}

async function savesStay(b) {
  const ok = checker('Spielstände: beschädigter bleibt liegen, voller Speicher wird gemeldet');
  const raw = career().slice(0, 4000);
  const p = await page(b, 'port', { store: { [KEY]: raw } });
  ok(!(await p.$('#menu [data-c="continue"]')), 'beschädigter Stand lässt sich „fortsetzen“');
  ok(await p.isVisible('#menu .damaged'), 'Hauptmenü ohne Hinweis auf den beschädigten Stand');
  await p.click('#menu [data-c="saves"]').catch(() => ok(false, 'Hauptmenü verschweigt den beschädigten Stand'));
  ok(await shown(p, 'saves'), 'Übersicht der Spielstände öffnet nicht');
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: LONG }).catch(() => null), click(p, '#saves .slot.damaged [data-action="exportDamaged"]')]);
  ok(!!file, 'beschädigter Stand lässt sich nicht als Datei sichern');
  ok((await p.evaluate((k) => localStorage.getItem(k), KEY)) === raw, 'beschädigter Stand verändert');
  await p.context().close();
  const q = await withCareer(b, '');
  await toClub(q);
  ok((await noticeKind(q)) === null, 'Meldung ohne Anlass');
  await q.evaluate((k) => {
    const { setItem } = Storage.prototype;
    Storage.prototype.setItem = function (key, v) {
      if (key === k) throw new DOMException('voll', 'QuotaExceededError');
      return setItem.call(this, key, v);
    };
    window.dispatchEvent(new Event('pagehide'));
  }, KEY);
  ok(await notice(q, 'save'), 'gescheitertes Speichern ohne Meldung');
  const [own] = await Promise.all([q.waitForEvent('download', { timeout: LONG }).catch(() => null), click(q, '#notice [data-action="notice-save"]')]);
  ok(!!own, 'Spielstand lässt sich nicht als Datei sichern');
  ok(!q.errors.length, `Seitenfehler: ${q.errors.join(' | ')}`);
  await q.context().close();
  return ok.done();
}

async function namesStayText(b) {
  const ok = checker('Namen und Texte eines fremden Spielstands werden in keinem Bereich zu HTML');
  const KEYS = new Set(['name', 'short', 'first', 'last', 'nickname', 'text', 'title', 'headline', 'town', 'quote', 'label', 'reason', 'line', 'time', 'note', 'stadium', 'sponsor', 'job', 'profession']);
  const mark = (o) => {
    for (const k of Object.keys(o ?? {})) {
      if (typeof o[k] === 'string' && KEYS.has(k)) o[k] += `<i data-x="${k}"></i>`;
      else if (o[k] && typeof o[k] === 'object') mark(o[k]);
    }
  };
  const p = await page(b, 'desk', { query: '?notitle&debug', store: { [KEY]: career(mark) } });
  const hits = new Set();
  const scan = async (where) => (await p.evaluate(() => [...document.querySelectorAll('[data-x]')].map((e) => e.dataset.x))).forEach((k) => hits.add(`${where}: ${k}`));
  await scan('Hauptmenü');
  await toClub(p);
  for (const area of await p.evaluate(() => [...document.querySelectorAll('[data-action="area"]')].map((x) => x.dataset.value))) {
    await p.evaluate((v) => document.querySelector(`[data-action="area"][data-value="${v}"]`)?.click(), area);
    await scan(area);
    for (const tab of await p.evaluate(() => [...document.querySelectorAll('.m-tabs [data-action="tab"]')].map((x) => x.dataset.value))) {
      await p.evaluate((v) => document.querySelector(`.m-tabs [data-action="tab"][data-value="${v}"]`)?.click(), tab);
      await scan(`${area}/${tab}`);
    }
  }
  ok(!hits.size, [...hits].join(', '));
  ok(!p.errors.length, `Seitenfehler: ${p.errors.join(' | ')}`);
  await p.context().close();
  return ok.done();
}

const TESTS = { weg: wholeWay, fehler: carriesOn, spieltag: roundGoesOn, speicher: savesStay, namen: namesStayText };

// only: einzelne Prüfung (Namen siehe TESTS), sonst alle nacheinander.
export async function run(only = process.env.E2E_ONLY) {
  const b = await launch();
  let fails = 0;
  for (const t of only ? [TESTS[only]] : Object.values(TESTS)) {
    const t0 = Date.now();
    fails += await t(b).catch((e) => (console.log(`✗ ${t.name}: ${e.message}`), 1));
    console.log(`    ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await b.close();
  return fails;
}
