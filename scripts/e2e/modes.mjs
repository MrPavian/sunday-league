// Alle Varianten einmal durchspielen (reines Managerspiel): Startbild, Trainer-Testspiel ohne Spielersteuerung,
// jede Qualitätsstufe, jedes Wetter, jede Tageszeit, jeder Vorfall, Elfmeterschießen (simuliert),
// Spielstände, Englisch und ein alter Spielstand (fixtures/save-858e978.json: mit dem
// Stand vor dem Lean-Audit erzeugt, Spieltag 5; andere Datei per E2E_OLD_SAVE).
// Geprüft wird: keine Seitenfehler, Bildschleife läuft, Spiel erreicht den Abpfiff.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checker, click, declineTutorial, founding, hScroll, launch, leaveHalftime, newCareer, page, settle, skipTalk, smallTargets, talkOrPaper, visible } from './lib.mjs';
import { createCareer } from '../../src/career/career.js';
import { stepDown } from '../../src/career/legacy.js';

const QUALITIES = ['PC_LOW', 'PC_MEDIUM', 'PC_HIGH', 'PC_ULTRA', 'ANDROID_LOW', 'ANDROID_MEDIUM', 'ANDROID_HIGH'];
const WEATHER = ['sonne', 'hitze', 'regen', 'wind', 'nebel', 'frost', 'schnee', 'laub'];
const TIMES = ['morgen', 'mittag', 'nachmittag', 'abend'];
// Jeder Vorfall auf einem Platz, auf dem er auch im Spiel vorkommt (VENUE_INCIDENTS); Zaun und
// Autoalarm brauchen ein auslösendes Ereignis (Ball fliegt drüber, Auto fährt vorbei).
// Seed je Vorfall fest: Der Autoalarm geht nur mit 60 % je Autotreffer los – mit Seed 15 trifft der
// Ball früh ein Auto und der Alarm kommt (bei 3 s; Seed 13 passte bis zur Flankenverwertung).
const INCIDENTS = { hund: 'park', zaun: 'hinterhof', autoalarm: 'parkplatz', polizei: 'hinterhof', gewitter: 'park', sprenger: 'rasenplatz', ersatzschiri: 'rasenplatz', taube: 'park', kraehe: 'rasenplatz', fan: 'halle' };
// Autoalarm und Zaun brauchen einen Treffer ans Auto bzw. einen hohen Ball – das hängt vom Spielverlauf ab (Rate in Node
// gemessen: Autoalarm 26 von 30 Seeds, alte wie neue Ballphysik). Der Browser-Test prüft den Ablauf, nicht die Rate: bis zu
// drei Seeds, der erste mit Vorfall zählt. Die Rate prüfen die Unit-Tests.
const INCIDENT_SEED = { autoalarm: [15, 7, 21], zaun: [11, 7, 21] };
// Reiter seit 2026-11-15 zusammengelegt (Aufstellung & Taktik, Training & Teams, Kasse & Anlage, Vereinsleben & Museum); Transfers eigener Reiter.
const TABS = [['home'], ['team', 'squad'], ['team', 'transfers'], ['team', 'lineup'], ['team', 'training'], ['season', 'table'], ['season', 'fixtures'], ['season', 'cup'], ['club', 'cash'], ['club', 'leben'], ['club', 'kit'], ['club', 'me'], ['pub'], ['phone', 'chat']];

const frame = (p) => p.evaluate(() => globalThis.__sl?.diag?.frame ?? -1);
async function running(p) {
  const a = await frame(p);
  await p.waitForTimeout(800);
  return (await frame(p)) > a;
}
// Bis zum Abpfiff; Halbzeit im Trainermodus verlassen.
async function toEnd(p, maxSec = 150) {
  for (let i = 0; i < maxSec; i++) {
    if (await p.evaluate(() => globalThis.__sl?.match?.phase === 'ended')) return true;
    await p.evaluate(() => document.querySelector('.half-panel [data-action="go"]')?.click());
    await p.waitForTimeout(1000);
  }
  return false;
}

async function variants(b, label, list, query) {
  const ok = checker(label);
  for (const v of list) {
    const p = await page(b, 'land', { query: query(v) });
    await p.waitForTimeout(1500);
    ok(await running(p), `${v}: Bildschleife steht`);
    const calls = await p.evaluate(() => globalThis.__sl.renderer.info.render.calls);
    ok(calls > 0, `${v}: keine Draw Calls`);
    ok(!p.errors.length, `${v}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  return ok.done();
}

// Grafik-Budget je Spielort (ANDROID_MEDIUM): Draw Calls und Dreiecke dürfen höchstens rund 10 % über dem
// Stand nach dem Grafik-Ausbau liegen (Rasen, Wolken, Lichtkante, Platzrand; gemessen 98/103/106/69/72 Draw
// Calls, 31,5/40,5/50,1/22,7/16,9 Tsd. Dreiecke; vorher 93/97/100/67/73). Echte Bildraten misst das nicht –
// dafür fehlt hier die Grafikkarte –, aber was die Szene kostet, kann nicht unbemerkt wachsen.
// Überregionaler Pokal (nur für diese Spiele): Großfeld mit Stahlrohrtribüne gemessen 110 Draw Calls / 56,1 Tsd. Dreiecke
// (ANDROID_MEDIUM, Großfeld ohne Tribüne 106 / 50,3), Stadion mit Rängen rundum 89 / 53,2 – jeweils rund 10 % Luft.
// Bei diesen beiden Orten mit voller Menge (295 bzw. 954 Zuschauer) gemessen: 107 / 35,9 Tsd. und 88 / 40,9 Tsd. (Menge = 2 Draw Calls).
// Mit Tim „Der Tiger“ am Rand (?tiger=1, eigene Figur ohne Schattenwurf): +1–2 Draw Calls und rund 0,4–0,9 Tsd. Dreiecke, bleibt in allen Grenzen.
// Sporthalle mit Fangnetzen hinter den Toren: gemessen 55 Draw Calls / 30,5 Tsd. Dreiecke (ANDROID_MEDIUM; ohne Netze 55 / 29,1), jeweils rund 10 % Luft.
// Auswahl für gezielte Läufe: E2E_ONLY=budget,incidents (Namen der Prüfungen in run) und E2E_VENUE=grossfeld,stadion
// (Spielorte für Budget und Vorfälle). Ohne Variablen läuft alles wie bisher.
const ONLY = process.env.E2E_ONLY ? new Set(process.env.E2E_ONLY.split(',')) : null;
const VENUE = process.env.E2E_VENUE ? new Set(process.env.E2E_VENUE.split(',')) : null;
const atVenue = (v) => !VENUE || VENUE.has(v);
// Ascheplatz: Dreiecke 25 000 → 26 000 (vom Nutzer freigegeben, 2026-11-13: Platzwart und Linienrichter, gemessen 25 260).
const BUDGET = { halle: [61, 33500], rasenplatz: [108, 36500], sportplatz: [113, 44500], grossfeld: [117, 55000], grossfeld_tribuene: [121, 62000], stadion: [98, 58500], ascheplatz: [80, 27000], park: [79, 18600], 'grossfeld&stage=grossarena': [121, 62000], 'grossfeld&grounds=trainingsplatz,trainingszentrum,trainingshalle,athletik,videoraum,regeneration,kraftraum,medabteilung,physio,behandlungsraum,marketing,geschaeftsstelle,vereinsbuero,nlz,internat,jugendhaus,parkplatz,fanshop,vorplatz': [129, 62000] }; // Vereinsgelände voll ausgebaut (grounds.js): gemessen 122 / 56 Tsd. // Stadionausbau (stands.js): Grenzen wie beim Tribünenplatz, gemessen 111 / 48,5 Tsd.
async function budget(b) {
  const list = Object.entries(BUDGET).filter(([v]) => atVenue(v));
  const ok = checker(`Grafik-Budget je Spielort (${list.length})`);
  const seen = [];
  for (const [venue, [calls, tris]] of list) {
    const p = await page(b, 'land', { query: `?venue=${venue}&notitle&trainer&debug&dauer=60&seed=4&quality=ANDROID_MEDIUM&tiger=1` });
    await p.waitForTimeout(3000);
    // Ohne Karriere zeigt das Testspiel nur 80 Zuschauer; Stadion und Tribünenplatz des überregionalen Pokals sind aber voll
    // (match.crowd bis 3500). Gemessen wird deshalb mit der ganzen Menge (schlechtester Fall, mehr als jede Qualitätsstufe zeigt).
    if (venue === 'stadion' || venue === 'grossfeld_tribuene' || venue.includes('stage=')) {
      await p.evaluate(() => __sl.crowd.setShown(__sl.crowd.n));
      await p.waitForTimeout(500);
    }
    const r = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => res({ calls: __sl.renderer.info.render.calls, tris: __sl.renderer.info.render.triangles }))));
    ok(r.calls <= calls, `${venue}: ${r.calls} Draw Calls > ${calls}`);
    ok(r.tris <= tris, `${venue}: ${r.tris} Dreiecke > ${tris}`);
    ok(!p.errors.length, `${venue}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    seen.push(`${venue} ${r.calls}dc/${(r.tris / 1000).toFixed(1)}k`);
    await p.context().close();
  }
  console.log('  ', seen.join(' · '));
  return ok.done();
}

async function qualities(b) {
  const ok = checker(`Qualitätsstufen (${QUALITIES.length})`);
  const seen = {};
  for (const q of QUALITIES) {
    const p = await page(b, 'land', { query: `?venue=ascheplatz&notitle&trainer&debug&dauer=30&quality=${q}` });
    await p.waitForTimeout(1500);
    ok(await running(p), `${q}: Bildschleife steht`);
    const r = await p.evaluate(() => ({ id: __sl.pixel.qualityId, h: __sl.pixel.quality?.internalHeight, calls: __sl.renderer.info.render.calls }));
    ok(r.id === q, `${q}: aktiv ist ${r.id}`);
    ok(r.calls > 0, `${q}: keine Draw Calls`);
    seen[q] = `${r.h}p/${r.calls}dc`;
    ok(!p.errors.length, `${q}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  console.log('  ', Object.entries(seen).map(([k, v]) => `${k} ${v}`).join(' · '));
  return ok.done();
}

export async function incidents(b) {
  const list = Object.entries(INCIDENTS).filter(([, venue]) => atVenue(venue));
  const ok = checker(`Vorfälle bis zum Abpfiff (${list.length}) + Ersatzschiri ohne Schiri`);
  for (const [v, venue] of list) {
    // Fester Seed und volle Spielzeit: Zaun/Autoalarm brauchen ein auslösendes Ereignis, das mit
    // zufälligem Seed in einem kurzen Spiel mal kam und mal nicht (Test war Glückssache).
    let p = null;
    let seen = false;
    for (const seed of INCIDENT_SEED[v] ?? [11]) {
      if (p) await p.context().close();
      p = await page(b, 'land', { query: `?venue=${venue}&notitle&trainer&debug&dauer=120&seed=${seed}&incident=${v}`, store: { 'sunday-league:tempo': 'schnell' } });
      for (let i = 0; i < 400 && !seen; i++) {
        seen = await p.evaluate((t) => __sl.match.incident?.type === t, v);
        if (!seen && (await p.evaluate(() => __sl.match.phase === 'ended'))) break;
        if (!seen) {
          await p.evaluate(() => document.querySelector('.half-panel [data-action="go"]')?.click());
          await p.waitForTimeout(500);
        }
      }
      if (seen) break;
    }
    ok(seen, `${v} (${venue}): Vorfall tritt nicht auf`);
    ok(await toEnd(p, 240), `${v}: kein Abpfiff`);
    ok(!p.errors.length, `${v}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  // Testschalter auf einem Platz ohne Schiri: Vorfall bleibt aus, Spiel läuft (früher stand es).
  const p = await page(b, 'land', { query: '?venue=park&notitle&trainer&debug&dauer=10&incident=ersatzschiri' });
  ok(await toEnd(p, 60), 'Ersatzschiri ohne Schiri: kein Abpfiff');
  ok(!p.errors.length, `Ersatzschiri ohne Schiri: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

// Reines Managerspiel: Ein Testspiel (Debug-URL) läuft ohne ?trainer im Trainer-Modus, die KI steuert alle
// Spieler. Pfeile, Leertaste und die früheren Spieltasten steuern nichts mehr; Trainer-Tasten wirken.
async function coachOnly(b) {
  const ok = checker('Nur Trainer: Testspiel ohne Spielersteuerung (Tasten ohne Wirkung), Zurufe und Menü-Tasten wirken');
  const p = await page(b, 'desk', { query: '?venue=park&notitle&debug&dauer=20&seed=5' });
  await p.waitForTimeout(1500);
  const st = () => p.evaluate(() => ({ manager: __sl.match.manager === true, controlled: __sl.match.controlledId, bar: !document.getElementById('shoutbar').hidden, card: !!document.querySelector('#hud .card'), menuHidden: document.getElementById('menu').hidden, orders: JSON.stringify(__sl.match.orders?.[0] ?? {}) }));
  const s0 = await st();
  ok(s0.manager && s0.controlled == null && s0.bar && !s0.card && s0.menuHidden, `Testspiel nicht im Trainer-Modus: ${JSON.stringify(s0)}`);
  for (const k of ['ArrowRight', 'ArrowUp', 'Space', 'ArrowLeft', 'KeyS', 'KeyW', 'KeyD', 'KeyA', 'KeyQ', 'ShiftLeft']) {
    await p.keyboard.down(k);
    await p.waitForTimeout(150);
    await p.keyboard.up(k);
  }
  const s1 = await st();
  ok(s1.controlled == null && s1.orders === s0.orders, `Spieltasten steuern oder ändern etwas: ${JSON.stringify(s1)}`);
  await p.keyboard.press('Digit1'); // Zuruf „Geht drauf!" – gilt nach der Szene vor dem Anpfiff
  await p.waitForFunction(() => __sl.match.orders?.[0]?.press === 'hoch', null, { timeout: 8000 }).catch(() => {});
  ok((await p.evaluate(() => __sl.match.orders?.[0]?.press)) === 'hoch', 'Taste 1 (Zuruf) wirkt nicht');
  await p.keyboard.press('KeyC');
  await p.waitForTimeout(300);
  ok((await p.evaluate(() => localStorage.getItem('sunday-league:tempo'))) === 'normal', 'Taste C schaltet das Tempo nicht weiter');
  ok(await toEnd(p, 90), 'kein Abpfiff');
  await p.waitForFunction(talkOrPaper, null, { timeout: 15000 }).catch(() => {}); // erst der Handschlag
  await skipTalk(p);
  ok(await visible(p, 'end'), 'Endbildschirm fehlt');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(800);
  ok(await visible(p, 'menu'), 'Esc führt nicht zurück ins Hauptmenü');
  ok(!(await p.$('.venue-card')), 'Hauptmenü zeigt eine Platzwahl');
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

async function shootout(b) {
  const ok = checker('Elfmeterschießen (K.-o.-Testspiel, simuliert und angeschaut)');
  let done = false;
  // Bei Remis nach der Spielzeit folgt das Elfmeterschießen; mehrere Seeds, bis eins Remis ist.
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const p = await page(b, 'land', { query: `?venue=halle&notitle&trainer&debug&dauer=2&elfmeter&seed=${seed}` });
    let shot = false;
    for (let i = 0; i < 90; i++) {
      const s = await p.evaluate(() => __sl.match.phase);
      if (s === 'shootout') shot = true;
      if (s === 'ended') break;
      await p.evaluate(() => document.querySelector('.half-panel [data-action="go"]')?.click());
      await p.waitForTimeout(1000);
    }
    const end = await p.evaluate(() => __sl.match.phase === 'ended');
    ok(end, `Seed ${seed}: kein Abpfiff`);
    ok(!p.errors.length, `Seed ${seed}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
    if (shot) {
      done = true;
      break;
    }
  }
  ok(done, 'in 6 Seeds kein Elfmeterschießen erreicht');
  return ok.done();
}

async function title(b) {
  const ok = checker('Startbild → Menü');
  const p = await page(b, 'land', { query: '?debug' });
  ok(await visible(p, 'title'), 'Startbild fehlt');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(2500);
  ok(await visible(p, 'menu'), 'Menü erscheint nicht nach dem Startbild');
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

async function menus(b) {
  const ok = checker('Spielstände öffnen und schließen, Einstellungen im Menü');
  const p = await page(b, 'land', { query: '?notitle&debug' });
  await click(p, '.saves-link');
  await p.waitForTimeout(600);
  ok(await visible(p, 'saves'), 'Spielstände öffnen nicht');
  await p.evaluate(() => document.querySelector('#saves [data-action="back"]')?.click());
  await p.waitForTimeout(600);
  await click(p, '.settings-link');
  await p.waitForTimeout(600);
  ok(await visible(p, 'settings'), 'Einstellungen öffnen nicht');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  ok(!(await visible(p, 'settings')) && (await visible(p, 'menu')), 'Einstellungen schließen nicht');
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

async function tabs(p, ok, label) {
  for (const [area, tab] of TABS) {
    await click(p, `[data-action="area"][data-value="${area}"]`);
    if (tab) await p.evaluate((t) => document.querySelector(`[data-action="tab"][data-value="${t}"]`)?.click(), tab);
    await p.waitForTimeout(150);
  }
  ok(!p.errors.length, `${label}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
}

async function english(b) {
  const ok = checker('Englisch: Menü und alle Vereinsheim-Tabs');
  const p = await page(b, 'land', { query: '?notitle&debug', store: { 'sunday-league:lang': 'en' } });
  ok(/Start career/.test(await p.textContent('#menu')), 'Menü nicht englisch');
  await p.click('.career button');
  await p.waitForTimeout(500);
  await p.fill('#cc-first', 'Erika');
  await p.fill('#cc-last', 'Test');
  await p.click('#creator [data-action="done"]');
  await p.waitForTimeout(1500);
  ok(/Founding meeting/.test(await p.textContent('#club')), 'Gründungsversammlung nicht englisch');
  await founding(p);
  await tabs(p, ok, 'EN');
  ok(/Squad|Season|Club/.test(await p.textContent('#club')), 'Vereinsheim nicht englisch');
  await p.context().close();
  return ok.done();
}

// Kreispokal: Spielstand per Aufstieg in die Kreisklasse B, vorgespult bis zur ersten Pokalwoche.
// Startseite zeigt das Pokalspiel (Mittwoch) vor dem Ligaspiel; Liveticker spielt es, danach Liga.
export async function pokal(b) {
  const ok = checker('Kreispokal: Pokalspiel unter der Woche vor dem Ligaspiel, „Weiter zum Sonntag“, Pokal-Tab mit Runden');
  const { createCareer, currentFixtures, finishRound, nextSeason, seasonOver } = await import('../../src/career/career.js');
  const { pokalOf } = await import('../../src/career/pokal.js');
  const c = createCareer({ seed: 77 });
  c.level = 2;
  while (!seasonOver(c)) {
    for (const f of currentFixtures(c)) {
      const h = c.clubs.find((x) => x.id === f.home);
      const a = c.clubs.find((x) => x.id === f.away);
      f.result = h.human ? { home: 3, away: 0 } : a.human ? { home: 0, away: 3 } : { home: 1, away: 1 };
    }
    finishRound(c);
  }
  nextSeason(c);
  const cup = pokalOf(c, 'kreis');
  ok(!!cup && c.level === 3, `kein Kreispokal nach dem Aufstieg (Stufe ${c.level})`);
  while (cup && c.round < cup.rounds[0]) finishRound(c);
  const p = await page(b, 'land', { query: '?notitle&debug', store: { 'sunday-league:career': JSON.stringify(c) } });
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  ok(!!(await p.waitForSelector('.pokal-card', { timeout: 15000 }).catch(() => null)), 'Pokalspiel fehlt auf der Startseite');
  ok(!(await p.$('[data-action="onSimulate"]')), 'Ligaspiel wird schon vor dem Pokalspiel angeboten');
  await click(p, '[data-action="onPokalSimulate"]');
  await p.waitForTimeout(1000);
  ok(await visible(p, 'ticker'), 'Liveticker fürs Pokalspiel öffnet nicht');
  for (let i = 0; i < 300 && (await visible(p, 'ticker')); i++) {
    await p.evaluate(() => document.querySelector('#ticker .decision button, #ticker [data-action="done"], #ticker [data-action="skip"]')?.click());
    await p.waitForTimeout(300);
  }
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  // Englische Woche: erst das Pokalergebnis mit „Weiter zum Sonntag“, das Ligaspiel noch nicht.
  ok(!!(await p.waitForSelector('.midweek-card [data-action="onMidweekDone"]', { timeout: 20000 }).catch(() => null)), 'nach dem Pokalspiel fehlt der Schritt „Weiter zum Sonntag“');
  ok(!(await p.$('[data-action="onSimulate"]')), 'Ligaspiel wird ohne Zwischenschritt gleich nach dem Pokalspiel angeboten');
  await click(p, '[data-action="onMidweekDone"]');
  await p.waitForTimeout(600);
  ok(!!(await p.waitForSelector('[data-action="onSimulate"]', { state: 'attached', timeout: 20000 }).catch(() => null)), 'nach dem Pokalspiel fehlt das Ligaspiel');
  ok(!(await p.$('.pokal-card')), 'Pokalspiel steht nach dem Spielen noch da');
  await click(p, '[data-action="area"][data-value="season"]').catch(() => {});
  await p.waitForTimeout(400);
  await click(p, '[data-action="tab"][data-value="cup"]').catch(() => {});
  await p.waitForTimeout(600);
  const txt = await p.evaluate(() => document.getElementById('club')?.innerText ?? '');
  ok(/Kreispokal/.test(txt) && /1\. Runde/.test(txt), 'Pokal-Tab zeigt Kreispokal und 1. Runde nicht');
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

// Europapokal (europa.js): Meister der 1. Liga, erstes Spiel am Donnerstag der ersten Woche vor dem Ligaspiel, Ergebnis mit
// „Weiter zum Sonntag“, Turnier-Tab mit Tabelle der Ligaphase.
export async function euro(b, shots = process.env.E2E_SHOTS) {
  const ok = checker('Europapokal: Donnerstagsspiel vor dem Ligaspiel, Ergebnis, Turnier-Tab mit Tabelle der Ligaphase');
  const { createCareer, currentFixtures, finishRound, nextSeason, seasonOver } = await import('../../src/career/career.js');
  const c = createCareer({ seed: 11 });
  c.level = 12;
  while (!seasonOver(c)) {
    for (const f of currentFixtures(c)) {
      const h = c.clubs.find((x) => x.id === f.home);
      const a = c.clubs.find((x) => x.id === f.away);
      f.result = h.human ? { home: 3, away: 0 } : a.human ? { home: 0, away: 3 } : { home: 1, away: 1 };
    }
    finishRound(c);
  }
  nextSeason(c);
  ok(c.euroQual?.kind === 'eu1' && c.pokale?.eu1, 'Meister der 1. Liga nicht im obersten Europapokal');
  const p = await page(b, 'land', { query: '?notitle&debug', store: { 'sunday-league:career': JSON.stringify(c) } });
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  ok(!!(await p.waitForSelector('[data-testid="euro-card"]', { timeout: 15000 }).catch(() => null)), 'Europapokal-Spiel fehlt auf der Startseite');
  const card = await p.evaluate(() => document.querySelector('[data-testid="euro-card"]')?.innerText ?? '');
  ok(/Donnerstag/i.test(card) && /Ligaphase, 1\. Spieltag/i.test(card), `Karte ohne Termin/Runde: ${card.slice(0, 120)}`);
  ok(!(await p.$('[data-action="onSimulate"]')), 'Ligaspiel wird schon vor dem Europapokal angeboten');
  if (shots) await p.screenshot({ path: `${shots}/euro-card.png` });
  await click(p, '[data-action="onPokalSimulate"]');
  await p.waitForTimeout(1000);
  ok(await visible(p, 'ticker'), 'Liveticker fürs Europapokalspiel öffnet nicht');
  for (let i = 0; i < 300 && (await visible(p, 'ticker')); i++) {
    await p.evaluate(() => document.querySelector('#ticker .decision button, #ticker [data-action="done"], #ticker [data-action="skip"]')?.click());
    await p.waitForTimeout(300);
  }
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  ok(!!(await p.waitForSelector('.midweek-card [data-action="onMidweekDone"]', { timeout: 20000 }).catch(() => null)), 'nach dem Europapokalspiel fehlt „Weiter zum Sonntag“');
  const mw = await p.evaluate(() => document.querySelector('.midweek-card')?.innerText ?? '');
  ok(/Platz \d+ von 36/.test(mw), `Ergebnis ohne Tabellenplatz: ${mw.slice(0, 160)}`);
  if (shots) await p.screenshot({ path: `${shots}/euro-midweek.png` });
  await click(p, '[data-action="onMidweekDone"]');
  await p.waitForTimeout(600);
  ok(!!(await p.waitForSelector('[data-action="onSimulate"]', { state: 'attached', timeout: 20000 }).catch(() => null)), 'nach dem Europapokalspiel fehlt das Ligaspiel');
  await click(p, '[data-action="area"][data-value="season"]').catch(() => {});
  await p.waitForTimeout(400);
  await click(p, '[data-action="tab"][data-value="cup"]').catch(() => {});
  await p.waitForTimeout(600);
  const rows = await p.evaluate(() => document.querySelectorAll('[data-testid="euro-table"] tbody tr').length);
  ok(rows === 36, `Tabelle der Ligaphase mit ${rows} statt 36 Zeilen`);
  if (shots) await p.screenshot({ path: `${shots}/euro-tab.png`, fullPage: true });
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

export async function oldSave(b, file) {
  const ok = checker('Alter Spielstand (mit dem Stand vor dem Audit erzeugt): laden, alle Tabs, Liveticker-Runde');
  const p = await page(b, 'land', { query: '?notitle&debug', store: { 'sunday-league:career': readFileSync(file, 'utf8') } });
  ok(!!(await p.$('.career [data-c="continue"]')), 'Menü bietet „Karriere fortsetzen" nicht an');
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  ok(await visible(p, 'club'), 'Vereinsheim öffnet nicht');
  await tabs(p, ok, 'alter Spielstand');
  await click(p, '[data-action="area"][data-value="home"]');
  // Der Stand liegt vor der Stadtmeisterschaft: erst das Turnier auslassen, dann den Spieltag simulieren.
  if (await p.$('[data-action="onCupSkip"]')) {
    await click(p, '[data-action="onCupSkip"]');
    await p.waitForTimeout(1500);
  }
  await p.waitForSelector('[data-action="onSimulate"]', { state: 'attached', timeout: 20000 });
  await click(p, '[data-action="onSimulate"]');
  await p.waitForTimeout(1500);
  for (let i = 0; i < 300 && (await visible(p, 'ticker')); i++) {
    await p.evaluate(() => document.querySelector('#ticker .decision button, #ticker [data-action="done"], #ticker [data-action="skip"]')?.click());
    await p.waitForTimeout(300);
  }
  ok(!!(await p.waitForSelector('.results-clip', { timeout: 20000 }).catch(() => null)), 'Ergebnisse nach der Runde fehlen');
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

// Karrierestart: Trainer anlegen, Verein gründen (Name, Trikot, Wappen – gratis), Farbwahl ohne
// Sprung nach oben; danach Ehrenämter selbst besetzen (aus dem Kader und per Aushang).
export async function clubSetup(b) {
  const ok = checker('Karrierestart: Gründung (Name, Verband, Trikot, Auswärtstrikot, Wappen), Scrollposition bei Farbwahl, Ehrenamt besetzen');
  const p = await page(b, 'port', { query: '?notitle&debug' });
  await p.click('.career button');
  await p.waitForTimeout(500);
  await p.fill('#cc-first', 'Erika');
  await p.fill('#cc-last', 'Test');
  // Haarfarbe weiter unten wählen: Die Seite darf nicht nach oben springen.
  const keptCreator = await p.evaluate(() => {
    const root = document.getElementById('creator');
    const sw = root.querySelectorAll('[data-action="hair"]')[2];
    sw.scrollIntoView({ block: 'center' });
    const before = root.scrollTop;
    sw.click();
    return { before, after: root.scrollTop };
  });
  ok(keptCreator.before > 0 && Math.abs(keptCreator.after - keptCreator.before) < 2, `Trainer: Farbwahl springt (${keptCreator.before} → ${keptCreator.after})`);
  await p.click('#creator [data-action="done"]');
  await p.waitForTimeout(1500);
  ok(!!(await p.$('[data-action="foundClub"]')), 'Gründungsversammlung fehlt');
  const cash0 = await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')).cash);
  // Echt tippen statt fill(): fill() umgeht keydown – so blieb unbemerkt, dass die Spielsteuerung die Leertaste schluckte.
  await p.fill('#club input[data-field="name"]', '');
  await p.click('#club input[data-field="name"]');
  await p.keyboard.type('FC Blau Weiss');
  ok((await p.inputValue('#club input[data-field="name"]')) === 'FC Blau Weiss', `Vereinsname mit Leertaste getippt: „${await p.inputValue('#club input[data-field="name"]')}“`);
  await p.fill('#club input[data-field="name"]', 'FC Testhausen');
  await p.fill('#club input[data-field="short"]', 'FCT');
  // Trikotfarbe und Wappensymbol (Reiter „Symbol“ im Wappen-Editor): Scrollposition bleibt.
  await click(p, '[data-action="crestTab"][data-value="symbol"]');
  await click(p, '[data-action="kitPart"][data-value="socks"]'); // eine Palette je Teil (2026-11-15): erst „Stutzen“ wählen
  await p.waitForTimeout(200);
  for (const sel of ['[data-action="kitColor"][data-value^="socks"]', '.crest-grid [data-action="crestSymbol"]']) {
    const kept = await p.evaluate((s) => {
      const all = [...document.querySelectorAll(`#club ${s}`)];
      const el = all[Math.min(3, all.length - 1)];
      el.scrollIntoView({ block: 'center' });
      const sc = [document.getElementById('club'), ...document.querySelectorAll('#club .club-panel')].find((x) => x.scrollTop > 0);
      const before = sc?.scrollTop ?? 0;
      el.click();
      const sc2 = [document.getElementById('club'), ...document.querySelectorAll('#club .club-panel')].find((x) => x.scrollTop > 0);
      return { before, after: sc2?.scrollTop ?? 0 };
    }, sel);
    ok(kept.before > 0 && Math.abs(kept.after - kept.before) < 2, `Gründung: ${sel} springt (${kept.before} → ${kept.after})`);
  }
  // Landesverband: Westfalen wählen – die Ligen darunter zeigen dessen Namen.
  await p.selectOption('#club select[data-verband]', 'westfalen');
  await p.waitForTimeout(200);
  const vLine = await p.textContent('#club .verband-leagues');
  ok(/Kreisliga A/.test(vLine) && /Bezirksliga/.test(vLine), `Verband: Ligennamen fehlen („${vLine}“)`);
  // Auswärtstrikot: umschalten, Trikotfarbe wählen – das Heimtrikot bleibt, wie es war.
  const homeShirt = await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')).clubs.find((c) => c.human).kit.shirt);
  await click(p, '[data-action="kitSide"][data-value="away"]');
  await click(p, '[data-action="kitPart"][data-value="shirt"]');
  await p.waitForTimeout(200);
  const awayPick = await p.evaluate(() => {
    const all = [...document.querySelectorAll('#club [data-action="kitColor"][data-value^="shirt:"]')];
    const el = all.find((x) => !x.classList.contains('on'));
    el.click();
    return Number(el.dataset.value.split(':')[1]);
  });
  await p.waitForTimeout(200);
  ok(!!(await p.$('#club [data-action="kitSide"][data-value="away"].active')), 'Auswärts-Reiter nicht aktiv');
  await click(p, '[data-action="foundClub"]');
  await p.waitForTimeout(1000);
  await declineTutorial(p);
  const kits = await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')).clubs.find((c) => c.human));
  ok(kits.awayKit?.shirt === awayPick && kits.kit.shirt === homeShirt, `Auswärtstrikot nicht gespeichert (${kits.awayKit?.shirt} statt ${awayPick}, Heim ${kits.kit.shirt} statt ${homeShirt})`);
  const kitLine = await p.evaluate(() => document.querySelector('#club .kit-line')?.textContent ?? '');
  ok(/Heimtrikot|Auswärtstrikot|Ausweichtrikot/.test(kitLine), `Trikotzeile am Spiel fehlt: „${kitLine}“`);
  const head = await p.textContent('#club .club-id h2');
  ok(head === 'FC Testhausen', `Vereinsname nicht übernommen: ${head}`);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')));
  const club = saved.clubs.find((c) => c.human);
  ok(club.short === 'FCT' && !!club.crest && !saved.founding, 'Kürzel/Wappen nicht gespeichert');
  ok(saved.verband === 'westfalen', `Verband nicht gespeichert (${saved.verband})`);
  ok(saved.cash === cash0, `Erstausstattung hat Geld gekostet (${cash0} → ${saved.cash})`);
  // Ehrenamt: Wirt aus dem Kader, Platzwart per Aushang.
  await click(p, '[data-action="area"][data-value="team"]');
  await p.waitForTimeout(300);
  await click(p, '[data-action="tab"][data-value="training"]');
  await p.waitForTimeout(300);
  await click(p, '[data-action="youthTab"][data-value="club"]');
  await p.waitForTimeout(300);
  await click(p, '[data-action="staffSquad"][data-value="wirt"]');
  await p.waitForTimeout(300);
  await click(p, '[data-action="staffOutside"][data-value="platzwart"]');
  await p.waitForTimeout(300);
  const staff = await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')).staff);
  ok(staff.wirt?.playing && staff.wirt.idx != null, 'Wirt aus dem Kader nicht besetzt');
  ok(staff.platzwart?.outside && staff.platzwart.fee === 80, 'Platzwart per Aushang nicht besetzt');
  ok(/80 €/.test(await p.textContent('#club li[data-role="platzwart"]')), 'Pauschale nicht angezeigt');
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

// Karrierestart „Nur Trainer" (ROADMAP 11.9): Auswahl im Editor (Touch ≥ 44 px, ohne seitliches Scrollen), kein Spielertyp,
// im Spielstand steht die Figur nicht im Kader, Vereinsheim öffnet, die Aufstellung hat elf/… Leute ohne ihn.
export async function managerOnly(b, shots = process.env.E2E_SHOTS) {
  const ok = checker('Karrierestart „Nur Trainer": Auswahl, kein Spielertyp, Figur nicht im Kader, Vereinsheim läuft');
  for (const size of ['port', 'desk']) {
    const p = await page(b, size, { query: '?notitle&debug' });
    await p.click('.career button');
    await p.waitForTimeout(500);
    ok((await p.$$('#creator [data-action="startMode"]')).length === 3, `${size}: drei Startrollen fehlen`);
    ok(await p.evaluate(() => document.querySelector('#creator [data-action="startMode"][data-value="player"]').getAttribute('aria-pressed') === 'true'), `${size}: Spielertrainer ist nicht Vorgabe`);
    if (shots) await p.screenshot({ path: `${shots}/choice-${size}-player.png` });
    await p.click('#creator [data-action="startMode"][data-value="coachOnly"]');
    await p.waitForTimeout(300);
    ok(!(await p.$('#creator button.style[data-action="style"]')), `${size}: Spielertyp trotz „Nur Trainer"`);
    ok(!(await hScroll(p)), `${size}: seitliches Scrollen im Editor`);
    if (SIZES_TOUCH.includes(size)) {
      const small = await smallTargets(p, '#creator button');
      ok(!small.length, `${size}: Editor-Knöpfe < 44 px: ${small.slice(0, 3).join(', ')}`);
    }
    if (shots) await p.screenshot({ path: `${shots}/choice-${size}-only.png` });
    await p.fill('#cc-first', 'Erika');
    await p.fill('#cc-last', 'Test');
    await p.click('#creator [data-action="done"]');
    await p.waitForTimeout(1500);
    await founding(p);
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')));
    const club = saved.clubs.find((c) => c.human);
    ok(saved.coach.mode === 'coachOnly' && saved.coach.idx != null && !club.squad.includes(saved.coach.idx), `${size}: Figur steht im Kader oder Modus fehlt`);
    ok(await visible(p, 'club'), `${size}: Vereinsheim öffnet nicht`);
    ok(!!(await p.$('[data-action="onCoach"]')), `${size}: Anpfiff-Knopf fehlt`);
    // Die Aufstellung zeigt nur Kaderspieler.
    await click(p, '[data-action="area"][data-value="team"]');
    await click(p, '[data-action="tab"][data-value="lineup"]');
    await p.waitForTimeout(300);
    ok((await p.$$('.lp-token')).length >= 4, `${size}: Aufstellung leer`);
    ok(!p.errors.length, `${size}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  return ok.done();
}

// Karrierestart als Präsident (ROADMAP 78): nach der Gründung gleich drei Bewerber, danach Präsidium und Platz auf der Tribüne.
export async function presidentStart(b, shots = process.env.E2E_SHOTS) {
  const ok = checker('Karrierestart als Präsident: Verein gründen, ersten Trainer einstellen, Spiel von der Tribüne');
  for (const size of ['port', 'land']) {
    const p = await page(b, size, { query: '?notitle&debug' });
    await p.click('.career button');
    await p.waitForTimeout(500);
    await p.click('#creator [data-action="startMode"][data-value="president"]');
    await p.waitForTimeout(300);
    ok(!(await p.$('#creator button.style[data-action="style"]')), `${size}: Spielertyp trotz „Präsident"`);
    ok(!(await hScroll(p)), `${size}: seitliches Scrollen im Editor`);
    await p.fill('#cc-first', 'Erika');
    await p.fill('#cc-last', 'Test');
    await p.click('#creator [data-action="done"]');
    await p.waitForTimeout(1500);
    await click(p, '[data-action="foundClub"]');
    await p.waitForTimeout(800);
    ok((await p.$$('.hire [data-action="talk"]')).length === 3, `${size}: nach der Gründung fehlen die drei Bewerber`);
    if (shots) await p.screenshot({ path: `${shots}/president-${size}.png` });
    await click(p, '.hire [data-action="talk"]');
    await click(p, '.hire [data-action="sign"]');
    await p.waitForTimeout(800);
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')));
    ok(saved.coach.office === 'president' && !!saved.hired?.name, `${size}: kein Präsident oder kein Trainer im Spielstand`);
    ok(/Tribüne/.test(await p.evaluate(() => document.querySelector('[data-action="onCoach"]')?.textContent ?? '')), `${size}: Knopf „von der Tribüne" fehlt`);
    ok(!p.errors.length, `${size}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  return ok.done();
}

// Als Präsident auf dem Handy: Nach dem Abpfiff (auch nach den besten Szenen in 3D) führt ein Knopf zurück ins Vereinsheim (Nutzerhinweis
// 2026-12-28: Er saß in der Trainerleiste, die es auf der Tribüne nicht gibt). Während des Spiels bleibt die Leiste weg.
export async function presidentEnd(b, shots = process.env.E2E_SHOTS) {
  const ok = checker('Präsident auf dem Handy: „Weiter“ nach dem Abpfiff, auch nach den besten Szenen (hoch und quer)');
  for (const [size, dauer] of [['port', 60], ['land', 60]]) {
    const p = await page(b, size, { query: `?notitle&debug&dauer=${dauer}` });
    await p.click('.career button');
    await p.waitForTimeout(500);
    await p.click('#creator [data-action="startMode"][data-value="president"]');
    await p.fill('#cc-first', 'Erika');
    await p.fill('#cc-last', 'Test');
    await p.click('#creator [data-action="done"]');
    await p.waitForTimeout(1500);
    await click(p, '[data-action="foundClub"]');
    await p.waitForTimeout(800);
    await click(p, '.hire [data-action="talk"]');
    await click(p, '.hire [data-action="sign"]');
    await p.waitForTimeout(800);
    if (await p.$('[data-tut="no"]')) await click(p, '[data-tut="no"]');
    await click(p, '[data-action="onCoach"]');
    await p.waitForTimeout(2500);
    ok(await p.evaluate(() => __sl.match.humanTeam === null && document.getElementById('shoutbar').hidden), `${size}: Trainerleiste auf der Tribüne`);
    await p.evaluate(() => {
      const { match: m, regie: r } = __sl;
      while (m.time < m.duration * 0.95 && m.phase !== 'ended') r.next().events.length = 0;
    });
    await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 120000 }).catch(() => {});
    if (await p.$('#end [data-scenes]')) {
      await click(p, '#end [data-scenes]');
      await p.waitForTimeout(1000);
      await click(p, '#replay button');
      await p.waitForTimeout(500);
    }
    if (shots) await p.screenshot({ path: `${shots}/president-end-${size}.png` });
    const go = p.locator('#shoutbar [data-tap="restart"]');
    ok(await go.isVisible(), `${size}: kein „Weiter“ auf dem Kreisblatt`);
    ok(!(await p.locator('#shoutbar [data-tap="menu"], #shoutbar [data-tap="plan"], #shoutbar [data-tap="sub"]').filter({ visible: true }).count()), `${size}: Trainerknöpfe auf dem Kreisblatt`);
    ok(!(await smallTargets(p, '#shoutbar button')).length, `${size}: „Weiter“ kleiner als 44 px`);
    await go.tap({ timeout: 5000 }).catch((e) => ok(false, `${size}: „Weiter“ lässt sich nicht antippen (${e.message.split('\n')[0]})`));
    await p.waitForFunction(() => !document.getElementById('club').hidden, null, { timeout: 30000 }).catch(() => ok(false, `${size}: „Weiter“ führt nicht ins Vereinsheim`));
    ok(!p.errors.length, `${size}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  return ok.done();
}
const SIZES_TOUCH = ['port', 'land', 'tiny'];

// Nach dem Traineramt (ROADMAP 11.9): Spielstand im Sommer nach dem Rücktritt laden, „Trainer verpflichten – du wirst
// Präsident", Bewerber ansehen, Gespräch führen, unterschreiben; danach Präsidium, Taktik/Aufstellung nur lesend,
// Spiel von der Tribüne bis zum Abpfiff, Trainer entlassen.
export async function presidentFlow(b, shots = process.env.E2E_SHOTS) {
  const ok = checker('Präsidium: Trainer verpflichten (Bewerber, Gespräch), Taktik lesend, Tribüne, entlassen');
  const save = createCareer({ seed: 77, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'coachOnly' } });
  save.round = save.fixtures.length;
  save.week = null; // am Saisonende gibt es keine Woche (startWeek)
  stepDown(save);
  save.cash = 600;
  for (const size of ['port', 'desk']) {
    const p = await page(b, size, { query: '?notitle&debug&dauer=20', store: { 'sunday-league:career': JSON.stringify(save) } });
    await click(p, '.career [data-c="continue"]');
    await p.waitForTimeout(1500);
    ok(await visible(p, 'club'), `${size}: Vereinsheim öffnet nicht`);
    ok(!!(await p.$('[data-action="successor"].new')), `${size}: „Trainer verpflichten" fehlt in der Nachfolge`);
    ok(await p.evaluate(() => /Präsident/.test(document.querySelector('.legacy')?.textContent ?? '')), `${size}: Hinweis auf Präsident fehlt`);
    await p.evaluate(() => [...document.querySelectorAll('[data-action="successor"].new')].find((x) => /Präsident/.test(x.textContent))?.click());
    await p.waitForTimeout(600);
    ok(await visible(p, 'hire'), `${size}: Bewerberbildschirm fehlt`);
    ok((await p.$$('#hire .cand')).length === 3, `${size}: nicht drei Bewerber`);
    ok(!(await hScroll(p)), `${size}: seitliches Scrollen bei den Bewerbern`);
    if (SIZES_TOUCH.includes(size)) {
      const small = await smallTargets(p, '#hire button');
      ok(!small.length, `${size}: Bewerber-Knöpfe < 44 px: ${small.slice(0, 3).join(', ')}`);
    }
    if (shots) await p.screenshot({ path: `${shots}/candidates-${size}.png` });
    await p.click('#hire [data-action="talk"][data-value="1"]');
    await p.waitForTimeout(300);
    for (const q of ['style', 'goal', 'money']) await click(p, `#hire [data-action="ask"][data-value="${q}"]`);
    await p.waitForTimeout(200);
    ok((await p.$$('#hire .say.them')).length === 3, `${size}: Antworten im Gespräch fehlen`);
    await click(p, '#hire [data-action="haggle"]');
    await p.waitForTimeout(200);
    ok(!(await p.$('#hire [data-action="haggle"]')), `${size}: Feilschen ist mehrfach möglich`);
    if (shots) await p.screenshot({ path: `${shots}/interview-${size}.png` });
    await click(p, '#hire [data-action="sign"]');
    await p.waitForTimeout(1500);
    ok(await visible(p, 'club') && !(await visible(p, 'hire')), `${size}: nach der Unterschrift kein Vereinsheim`);
    const c = await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')));
    ok(c.coach.office === 'president' && c.hired?.name, `${size}: Präsidium nicht gespeichert`);
    // Noch Sommerpause: Turnier auslassen, neue Saison beginnen (erst dann gibt es Aufstellung und Taktik).
    await click(p, '[data-action="area"][data-value="home"]');
    if (await p.$('[data-action="onCupSkip"]')) {
      await click(p, '[data-action="onCupSkip"]');
      await p.waitForTimeout(800);
    }
    if (await p.$('[data-action="onNewSeason"]')) {
      await click(p, '[data-action="onNewSeason"]');
      await p.waitForTimeout(1500);
    }
    // Taktik und Aufstellung nur lesend, Präsidium-Tab da.
    await click(p, '[data-action="area"][data-value="team"]');
    await click(p, '[data-action="tab"][data-value="lineup"]');
    await p.waitForTimeout(300);
    ok(!!(await p.$('.coach-note')) && !(await p.$('[data-action="tacticSystem"], [data-action="tacticStyle"], .m-tcard')), `${size}: Taktik nicht lesend`);
    if (shots) await p.screenshot({ path: `${shots}/tactic-readonly-${size}.png` });
    await click(p, '[data-action="tab"][data-value="lineup"]');
    await p.waitForTimeout(300);
    ok(!(await p.$('[data-action="slotPick"]')), `${size}: Aufstellung nicht lesend`);
    await click(p, '[data-action="area"][data-value="club"]');
    await click(p, '[data-action="tab"][data-value="me"]'); // Präsidium steht unter „Du" (flaches Menü)
    await p.waitForTimeout(400);
    await settle(p);
    ok(!!(await p.$('.office-coach')) && !!(await p.$('[data-action="presidentGoal"]')), `${size}: Präsidium zeigt Trainer/Saisonziel nicht`);
    ok(!(await hScroll(p)), `${size}: seitliches Scrollen im Präsidium`);
    if (SIZES_TOUCH.includes(size)) {
      const small = await smallTargets(p, '#club button');
      ok(!small.length, `${size}: Präsidium-Knöpfe < 44 px: ${small.slice(0, 3).join(', ')}`);
    }
    if (shots) await p.screenshot({ path: `${shots}/president-${size}.png` });
    // Zweistufig entlassen: erst Rückfrage, dann weg.
    await click(p, '[data-action="fireCoach"]');
    ok(await p.evaluate(() => document.querySelector('[data-action="fireCoach"]').classList.contains('danger')), `${size}: keine Rückfrage vor der Entlassung`);
    await click(p, '[data-action="fireCoach"]');
    await p.waitForTimeout(300);
    ok(!!(await p.$('.office .vacant [data-action="hireCoach"]')), `${size}: nach der Entlassung kein „Neuen Trainer verpflichten"`);
    if (shots) await p.screenshot({ path: `${shots}/vacant-${size}.png` });
    await click(p, '[data-action="hireCoach"]');
    await p.waitForTimeout(400);
    ok(await visible(p, 'hire') && (await p.$$('#hire .cand')).length === 3, `${size}: Ersatz-Bewerber fehlen`);
    await click(p, '#hire [data-action="talk"][data-value="0"]');
    await click(p, '#hire [data-action="sign"]');
    await p.waitForTimeout(1200);
    ok((await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')).hired?.name)) != null, `${size}: Ersatztrainer nicht gespeichert`);
    // Das erste Spiel der Saison: von der Tribüne bis zum Abpfiff, keine Zuruf-Leiste.
    if (size === 'desk') {
      await click(p, '[data-action="area"][data-value="home"]');
      await p.waitForSelector('[data-action="onCoach"]', { state: 'attached', timeout: 20000 });
      ok(!!(await p.$('[data-action="onQuickSim"]')) && !!(await p.$('[data-action="onSimulate"]')), `${size}: Ticker/Ergebnis-Knöpfe fehlen`);
      await click(p, '[data-action="onCoach"]');
      await p.waitForTimeout(2500);
      ok(await p.evaluate(() => !globalThis.__sl.match.manager && globalThis.__sl.match.humanTeam === null), `${size}: Tribünenspiel ist ein Trainer-Spiel`);
      ok(await p.evaluate(() => document.getElementById('shoutbar').hidden), `${size}: Zuruf-Leiste sichtbar`);
      if (shots) await p.screenshot({ path: `${shots}/stand-${size}.png` });
      ok(await toEnd(p, 600), `${size}: kein Abpfiff`); // drückt in der Halbzeit „Zurück zum Spiel“
      await p.waitForFunction(talkOrPaper, null, { timeout: 15000 }).catch(() => {}); // erst der Handschlag
      await skipTalk(p);
      ok(await visible(p, 'end'), `${size}: Endbildschirm fehlt`);
      await p.waitForTimeout(800);
      await p.keyboard.press('Enter');
      await p.waitForFunction(() => !document.getElementById('club').hidden, null, { timeout: 30000 });
    }
    ok(!p.errors.length, `${size}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  return ok.done();
}

// Handy: Nach der Entscheidung lässt sich die angeheftete Karte minimieren und ausblenden
// (sonst belegt sie die halbe Anzeige), im Hoch- und Querformat.
export async function eventFold(b) {
  const ok = checker('Handy: Entscheidung nach der Wahl minimieren und ausblenden (hoch und quer)');
  for (const size of ['port', 'land']) {
    const p = await page(b, size, { query: '?notitle&debug&seed=7' }); // Seed 7: gleich in Woche 1 eine Vereinsentscheidung
    await newCareer(p);
    await click(p, '[data-action="area"][data-value="phone"]');
    await p.waitForTimeout(500);
    if (await p.$('[data-action="phone-open"]')) {
      await click(p, '[data-action="phone-open"]');
      await p.waitForTimeout(500);
    }
    if (!(await p.$('.wa-pinned [data-action="event"]'))) {
      ok(false, `${size}: keine offene Entscheidung im Handy`);
      await p.context().close();
      continue;
    }
    const box = () => p.evaluate(() => {
      const w = document.querySelector('.wa-pinned')?.getBoundingClientRect();
      const s = document.querySelector('.m-screen').getBoundingClientRect();
      return w ? { h: w.height, w: w.width, sh: s.height, sw: s.width } : null;
    });
    await click(p, '.wa-pinned [data-action="event"]');
    await p.waitForTimeout(400);
    ok(!!(await p.$('.wa-pinned .reply.ok')), `${size}: Ergebnis nach der Wahl nicht sichtbar`);
    const open = await box();
    await click(p, '[data-action="eventFold"][data-value="mini"]');
    await p.waitForTimeout(400);
    const mini = await box();
    ok(mini && mini.h < open.h && mini.h <= 70, `${size}: minimiert nicht (${open?.h} → ${mini?.h})`);
    ok(mini && mini.w > mini.sw * 0.9, `${size}: minimierte Leiste nutzt nicht die volle Breite`);
    await click(p, '.event-card.mini [data-action="eventFold"][data-value="hidden"]');
    await p.waitForTimeout(400);
    ok(!(await box()), `${size}: lässt sich nicht ausblenden`);
    await click(p, '.wa-head [data-action="eventFold"]');
    await p.waitForTimeout(400);
    ok(!!(await p.$('.wa-pinned.mini')), `${size}: 📌 holt die Entscheidung nicht zurück`);
    ok(!p.errors.length, `${size}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  return ok.done();
}

// Länderspielpause (natquali.js): Qualifikationsspiel eines eigenen Spielers als Karte, im Stadion ansehen, Rest vorspulen.
export async function quali(b, shots = process.env.E2E_SHOTS) {
  const ok = checker('Länderspielpause: Qualifikationsspiel als Karte, im Stadion ansehen, Gruppentabelle, Rest vorspulen');
  const { createCareer, currentFixtures, finishRound, humanClub, nextSeason, seasonOver } = await import('../../src/career/career.js');
  const c = createCareer({ seed: 11 });
  const round = () => {
    for (const f of currentFixtures(c)) f.result ??= { home: 1, away: 1 };
    finishRound(c);
  };
  while (!seasonOver(c)) round();
  nextSeason(c); // 2027/28: Qualifikation zur Europameisterschaft 2028
  c.level = 12;
  c.pro = true;
  const idx = humanClub(c).squad[3];
  c.players[idx].delta = Object.fromEntries(['pace', 'stamina', 'technique', 'passing', 'shooting', 'tackling', 'heading', 'keeping'].map((k) => [k, 3]));
  (c.natLock ??= {})[idx] = 'ger';
  const w0 = c.natQuali.windows[0].round;
  while (c.round < w0) round();
  ok(c.natQuali.open === w0, 'Fenster nicht geöffnet');
  const p = await page(b, 'land', { query: '?notitle&debug&dauer=20', store: { 'sunday-league:career': JSON.stringify(c) } });
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  ok(!!(await p.waitForSelector('[data-testid="quali-card"]', { timeout: 15000 }).catch(() => null)), 'Karte der Länderspielpause fehlt');
  const card = await p.evaluate(() => document.querySelector('[data-testid="quali-card"]')?.innerText ?? '');
  ok(/Qualifikation zur Europameisterschaft 2028/.test(card) && /Deutschland/.test(card), `Karte ohne Wettbewerb/Land: ${card.slice(0, 160)}`);
  ok(!!(await p.$('[data-testid="quali-card"] details.nat-table')), 'Gruppentabelle fehlt');
  if (shots) await p.screenshot({ path: `${shots}/quali-card.png`, fullPage: true });
  await click(p, '[data-testid="quali-watch"]');
  await p.waitForTimeout(2500);
  await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 300000 }).catch(() => null);
  ok(await visible(p, 'end'), 'Länderspiel im Stadion endet nicht');
  await p.keyboard.press("Enter");
  await p.waitForTimeout(1500);
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  ok(!!(await p.waitForSelector('[data-testid="quali-card"]', { timeout: 15000 }).catch(() => null)), 'nach dem Länderspiel fehlt die Karte');
  const after = await p.evaluate(() => document.querySelector('[data-testid="quali-card"] .nat-log')?.innerText ?? '');
  ok(/\d+:\d+/.test(after), `Ergebnis fehlt auf der Karte: ${after.slice(0, 120)}`);
  if (await p.$('[data-testid="quali-finish"]')) {
    await click(p, '[data-testid="quali-finish"]');
    await p.waitForTimeout(800);
  }
  const done = await p.evaluate(() => document.querySelector('[data-testid="quali-card"]')?.innerText ?? '');
  ok(/Alle Spiele dieser Länderspielpause sind gespielt/.test(done), `Pause nicht abgeschlossen: ${done.slice(-120)}`);
  ok(!!(await p.$('[data-action="onSimulate"], [data-action="onCoach"]')), 'Ligaspiel fehlt nach der Länderspielpause');
  if (shots) await p.screenshot({ path: `${shots}/quali-done.png`, fullPage: true });
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

// Nationaltrainer im Nebenamt (natcoach.js): Anfrage annehmen, Kader wählen, Länderspiel an der Seitenlinie coachen.
export async function natCoach(b, shots = process.env.E2E_SHOTS) {
  const ok = checker('Nationaltrainer: Anfrage annehmen, Kader wählen, Länderspiel an der Seitenlinie (Team 0, Trainermodus)');
  const { createCareer, currentFixtures, finishRound, seasonOver } = await import('../../src/career/career.js');
  const fresh = () => {
    const c = createCareer({ seed: 11 });
    c.level = 12;
    c.pro = true;
    return c;
  };
  // 1) Anfrage im Vereinsheim, annehmen, Kader ändern.
  const c1 = fresh();
  c1.natOffer = { nid: 'ger', season: c1.season ?? 1, rep: 70 };
  let p = await page(b, 'desk', { query: '?notitle&debug&dauer=20', store: { 'sunday-league:career': JSON.stringify(c1) } });
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  ok(!!(await p.waitForSelector('[data-testid="natcoach-offer"]', { timeout: 15000 }).catch(() => null)), 'Anfrage-Karte fehlt');
  if (shots) await p.screenshot({ path: `${shots}/natcoach-offer.png` });
  await click(p, '[data-testid="natcoach-accept"]');
  await p.waitForTimeout(500);
  ok(!!(await p.$('[data-testid="natcoach-card"]')), 'Karte des Nationaltrainers fehlt nach dem Annehmen');
  ok(await p.evaluate(() => __sl.career.natCoach?.nid === 'ger'), 'Amt nicht angenommen');
  await p.evaluate(() => document.querySelector('[data-testid="natcoach-card"] details')?.setAttribute('open', ''));
  const before = await p.evaluate(() => document.querySelectorAll('.natcoach-pick button.active').length);
  await click(p, '.natcoach-pick button.active');
  await p.waitForTimeout(400);
  const after = await p.evaluate(() => document.querySelectorAll('.natcoach-pick button.active').length);
  ok(before === 26 && after === 25, `Kaderwahl: ${before} → ${after}`);
  ok(await p.evaluate(() => !!document.querySelector('[data-testid="natcoach-card"] details[open]')), 'Kaderliste schließt sich nach der Auswahl');
  if (shots) {
    await p.evaluate(() => document.querySelector('[data-testid="natcoach-card"]')?.scrollIntoView({ block: 'start' }));
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${shots}/natcoach-squad.png` });
  }
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  // 2) Erste Länderspielpause: das eigene Land an der Seitenlinie.
  const c2 = fresh();
  c2.natCoach = { nid: 'ger', since: 1, pick: null, w: 0, d: 0, l: 0 };
  const round = () => {
    for (const f of currentFixtures(c2)) f.result ??= { home: 1, away: 1 };
    finishRound(c2);
  };
  round();
  const w0 = c2.natQuali?.windows[0]?.round;
  while (!seasonOver(c2) && c2.round < w0) round();
  ok(c2.natQuali?.open === w0, 'Fenster nicht geöffnet');
  p = await page(b, 'desk', { query: '?notitle&debug&dauer=20', store: { 'sunday-league:career': JSON.stringify(c2) } });
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  ok(!!(await p.waitForSelector('[data-testid="quali-card"]', { timeout: 15000 }).catch(() => null)), 'Karte der Länderspielpause fehlt');
  const card = await p.evaluate(() => document.querySelector('[data-testid="quali-card"]')?.innerText ?? '');
  ok(/du coachst Deutschland/.test(card), `Karte ohne Hinweis aufs eigene Land: ${card.slice(0, 160)}`);
  ok(/An die Seitenlinie/.test(card), 'Knopf „An die Seitenlinie“ fehlt');
  if (shots) await p.screenshot({ path: `${shots}/natcoach-window.png` });
  await click(p, '[data-testid="quali-watch"]');
  await p.waitForTimeout(3000);
  const m = await p.evaluate(() => ({ manager: !!__sl.match?.manager, team: __sl.match?.coachTeam, name: __sl.match?.teams[0]?.name, sub: __sl.match?.subRule?.limit }));
  ok(m.manager && m.team === 0 && m.name === 'Deutschland' && m.sub === 5, `Trainermodus fehlt: ${JSON.stringify(m)}`);
  if (shots) await p.screenshot({ path: `${shots}/natcoach-match.png` });
  // Halbzeit im Trainermodus: Das Spiel wartet wie im Verein auf den Trainer.
  await p.waitForFunction(() => !document.getElementById('halfpanel').hidden || !document.getElementById('end').hidden, null, { timeout: 300000 }).catch(() => null);
  ok(await p.evaluate(() => !document.getElementById('halfpanel').hidden || !document.getElementById('end').hidden), 'Halbzeit im Trainermodus fehlt');
  await leaveHalftime(p);
  await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 300000 }).catch(() => null);
  ok(await visible(p, 'end'), 'Länderspiel an der Seitenlinie endet nicht');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(1500);
  const rec = await p.evaluate(() => __sl.career.natCoach);
  ok(rec.w + rec.d + rec.l >= 1, `Bilanz nicht gezählt: ${JSON.stringify(rec)}`);
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

// Vereinsheim „Heute": Raum ohne Fenster (seit 2026-11-08: Vitrine, Mannschaftsfoto oder große Tafeln, wechselbar) und klassische Kacheln.
export async function homeViews(b) {
  const ok = checker('Vereinsheim „Heute": Wand wechselbar (Vitrine, Mannschaftsfoto, große Tafeln), klassische Ansicht per Notizbuch');
  for (const size of ['port', 'desk']) {
    const p = await page(b, size, { query: '?notitle&debug' });
    await p.click('.career button');
    await p.waitForTimeout(500);
    await p.fill('#cc-first', 'Erika');
    await p.fill('#cc-last', 'Test');
    await p.click('#creator [data-action="done"]');
    await p.waitForTimeout(1500);
    await founding(p);
    await click(p, '[data-action="area"][data-value="home"]');
    await p.waitForTimeout(600);
    // Drei Wand-Varianten (Nutzerwunsch: wechselbar), durchgeschaltet mit ⇄: Vitrine → Mannschaftsfoto → Große Tafeln.
    const room = () => p.evaluate(() => {
      const wall = [...document.querySelectorAll('.cs-wall > .cs-obj')];
      const club = document.getElementById('club');
      return { wall: wall.map((e) => e.className.split(' ')[1]), window: !!document.querySelector('.cs-window'), see: club.classList.contains('see-through'), view: !!__sl.rig.camera.view?.enabled, magnets: document.querySelectorAll('.cs-whiteboard i').length, names: [...document.querySelectorAll('.cs-whiteboard em')].filter((e) => e.textContent.trim()).length, rows: document.querySelectorAll('.cs-cork .cs-row').length, dates: document.querySelectorAll('.cs-calsheet > i').length - 1, out: wall.filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).length, sw: Math.min(document.querySelector('.cs-switch')?.getBoundingClientRect().height ?? 0, document.querySelector('.cs-switch')?.getBoundingClientRect().width ?? 0) };
    });
    for (const [kind, first] of [['vitrine', 'cs-cabinet'], ['foto', 'cs-photo'], ['gross', null]]) {
      const r = await room();
      ok(JSON.stringify(r.wall) === JSON.stringify([...(first ? [first] : []), 'cs-board', 'cs-pin', 'cs-cal']) && !r.window && !r.see && !r.view && r.out === 0 && r.sw >= 44, `${size} ${kind}: Wand falsch (${JSON.stringify(r)})`);
      if (kind === 'gross') ok(r.magnets >= 4 && r.names === r.magnets && r.rows === 3 && r.dates >= 1, `${size} ${kind}: Tafeln unvollständig (${JSON.stringify(r)})`);
      else ok(r.names === 0 && r.rows === 0 && r.dates === 0, `${size} ${kind}: kleine Tafeln erwartet (${JSON.stringify(r)})`);
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/home-wall-${size}-${kind}.png` });
      await click(p, '.cs-switch');
      await p.waitForTimeout(300);
    }
    ok((await room()).wall[0] === 'cs-cabinet', `${size}: ⇄ führt nicht zurück zur Vitrine`);
    await click(p, '[data-action="area"][data-value="team"]');
    await p.waitForTimeout(400);
    // Klassisch einstellen (Notizbuch → Grafik)
    await click(p, '.club-tools [data-action="onSettings"]');
    await p.waitForTimeout(300);
    await click(p, '.nb-tabs [data-value="grafik"]');
    await click(p, '[data-action="homeview"][data-value="klassisch"]');
    await click(p, '.settings-panel [data-action="back"]');
    await p.waitForTimeout(500);
    await click(p, '[data-action="area"][data-value="home"]');
    await p.waitForTimeout(600);
    const cl = await p.evaluate(() => ({ tiles: document.querySelectorAll('.club-classic .cc-tile').length, window: !!document.querySelector('.cs-window'), see: document.getElementById('club').classList.contains('see-through'), h: Math.min(...[...document.querySelectorAll('.cc-tile')].map((e) => e.getBoundingClientRect().height)), view: !!__sl.rig.camera.view?.enabled }));
    ok(cl.tiles === 11 && !cl.window && !cl.see && !cl.view, `${size}: klassische Ansicht falsch (${JSON.stringify(cl)})`);
    ok(cl.h >= 44, `${size}: Kachel kleiner als 44 px (${cl.h})`);
    ok(!(await p.evaluate(() => document.scrollingElement.scrollWidth > innerWidth)), `${size}: seitliches Scrollen`);
    ok(!p.errors.length, `${size}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  return ok.done();
}

// Karrierespiel auf dem Handy (Hochformat): Das Ergebnis ist schon beim Abpfiff gespeichert.
// Wird die App auf dem Kreisblatt beendet (hier: neu laden), rechnet das Vereinsheim den
// Spieltag zu Ende – das Spiel wird nicht noch einmal angeboten. Dazu: kein toter Menü-Knopf,
// Spielstand in einer Zeile, Touch-Hinweis statt Tastatur-Hinweis.
export async function saveAtWhistle(b) {
  const ok = checker('Karriere (Handy): Ergebnis beim Abpfiff gespeichert, App-Abbruch auf dem Kreisblatt verliert nichts');
  const p = await page(b, 'port', { query: '?notitle&debug&dauer=20' });
  await newCareer(p);
  await p.waitForSelector('[data-action="onCoach"]', { state: 'attached', timeout: 60000 });
  await click(p, '[data-action="onCoach"]');
  await p.waitForTimeout(2500);
  await p.waitForFunction(() => !document.getElementById('halfpanel').hidden || !document.getElementById('end').hidden, null, { timeout: 300000 });
  await leaveHalftime(p);
  await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 300000 });
  await p.waitForTimeout(800);
  const end = await p.evaluate(() => {
    const shown = (el) => !!el && getComputedStyle(el).display !== 'none';
    const score = document.querySelector('#end .result b').getBoundingClientRect();
    const mast = document.querySelector('#end .masthead small').getBoundingClientRect();
    const paper = document.querySelector('#end .paper').getBoundingClientRect();
    return {
      menu: shown(document.querySelector('#shoutbar [data-tap="menu"]')),
      go: shown(document.querySelector('#shoutbar [data-tap="restart"]')),
      scoreLines: Math.round(score.height / 30),
      mastLines: Math.round(mast.height / 14),
      keys: shown(document.querySelector('#end .keys')),
      touchKeys: shown(document.querySelector('#end .keys-touch')),
      fill: paper.height / window.innerHeight,
    };
  });
  ok(!end.menu && end.go, `Endbildschirm Karriere: Menü ${end.menu ? 'sichtbar' : 'weg'}, Weiter ${end.go ? 'da' : 'fehlt'}`);
  ok(end.scoreLines <= 1, `Spielstand bricht um (${end.scoreLines} Zeilen)`);
  ok(end.mastLines <= 1, `„Sport am Montag" bricht um (${end.mastLines} Zeilen)`);
  ok(!end.keys && end.touchKeys, 'Touch: Tastatur-Hinweis statt Wisch-Hinweis');
  ok(end.fill > 0.75, `Kreisblatt nutzt die Höhe nicht (${Math.round(end.fill * 100)} %)`);
  await p.screenshot({ path: '/tmp/sl-end-port.png' });
  // App „abgeschossen", ohne Weiter zu drücken.
  await p.reload();
  await p.waitForTimeout(2000);
  ok(!!(await p.$('.career [data-c="continue"]')), 'nach Neustart kein „Karriere fortsetzen"');
  await click(p, '.career [data-c="continue"]');
  await p.waitForSelector('[data-action="onNextWeek"]', { state: 'attached', timeout: 60000 }).catch(() => null);
  ok(!!(await p.$('[data-action="onNextWeek"]')), 'Spieltag nach Neustart nicht zu Ende gerechnet');
  ok(!(await p.$('[data-action="onCoach"]')), 'gewertetes Spiel wird nach Neustart noch einmal angeboten');
  if (await p.$('[data-action="onNextWeek"]')) {
    await click(p, '[data-action="onNextWeek"]');
    await p.waitForTimeout(1500);
    ok(!!(await p.$('[data-action="onCoach"]')), 'nächste Woche ohne Anpfiff-Knopf');
  }
  ok(!p.errors.length, `Fehler: ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

// Aufstellung vor einem Hallenspiel (Nutzerhinweis 2026-11-09): Turnierkarte → „Aufstellung ändern“ → Bankspieler aufstellen →
// Spiel an der Seitenlinie: genau dieser Spieler läuft auf. Dazu Wechseln per Ziehen und Ablegen (Maus) in einem Testspiel.
export async function cupLineup(b) {
  const ok = checker('Aufstellung beim Hallenturnier, Wechsel per Ziehen');
  const { finishRound, currentFixtures } = await import('../../src/career/career.js');
  const { startTournament, winterRound } = await import('../../src/career/tournament.js');
  const c = createCareer({ seed: 31 });
  while (c.round < winterRound(c)) {
    for (const f of currentFixtures(c)) f.result = { home: 1, away: 1 };
    finishRound(c);
  }
  startTournament(c, 'halle');
  const p = await page(b, 'land', { query: '?notitle&debug', store: { 'sunday-league:career': JSON.stringify(c) } });
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  await click(p, '[data-action="tab"][data-value="cup"]').catch(() => {});
  await p.waitForTimeout(400);
  ok(!!(await p.$('[data-testid="cup-lineup"]')), 'Knopf „Aufstellung ändern“ fehlt auf der Turnierkarte');
  await click(p, '[data-testid="cup-lineup"]').catch(() => {});
  await p.waitForTimeout(500);
  const benchIdx = await p.evaluate(() => document.querySelector('.lp-bench')?.dataset.value);
  ok(!!benchIdx, 'keine Bank in der Aufstellung');
  await click(p, '.lp-token[data-value="1"]').catch(() => {});
  await p.waitForTimeout(150);
  await click(p, `.lp-bench[data-value="${benchIdx}"]`).catch(() => {});
  await p.waitForTimeout(300);
  ok(await p.evaluate((idx) => __sl.career.week.cupLineup?.includes(Number(idx)), benchIdx), 'Turnier-Aufstellung nicht gespeichert');
  ok(!!(await p.$('[data-testid="lineup-to-cup"]')), 'Knopf „Zurück zum Turnier“ fehlt in der Aufstellung');
  await click(p, '[data-testid="lineup-to-cup"]').catch(() => {});
  await p.waitForTimeout(400);
  await click(p, '[data-action="onCupCoach"][data-value="halle"]').catch(() => {});
  await p.waitForTimeout(2500);
  ok(await p.evaluate((idx) => __sl.match?.players.some((q) => q.poolIndex === Number(idx)), benchIdx), 'aufgestellter Spieler läuft im Hallenspiel nicht auf');
  ok(!p.errors.length, `Fehler: ${p.errors.join(' | ')}`);
  await p.context().close();

  const q = await page(b, 'desk', { query: '?venue=sportplatz&notitle&trainer&debug&dauer=120&seed=3' });
  await q.waitForTimeout(1200);
  await q.click('[data-tap="sub"]');
  await q.waitForTimeout(600);
  const outEl = q.locator('#subpanel [data-action="out"]').nth(2);
  const inEl = q.locator('#subpanel [data-action="in"]').nth(1);
  await outEl.scrollIntoViewIfNeeded();
  const ids = [await outEl.getAttribute('data-value'), await inEl.getAttribute('data-value')];
  const src = await inEl.boundingBox();
  const tgt = await outEl.boundingBox();
  await q.mouse.move(src.x + 20, src.y + 15);
  await q.mouse.down();
  await q.mouse.move(src.x + 60, src.y + 30, { steps: 5 });
  await q.mouse.move(tgt.x + 30, tgt.y + 15, { steps: 10 });
  ok(await q.evaluate(() => !!document.querySelector('.sub-ghost') && !!document.querySelector('.drop-target')), 'beim Ziehen fehlen Karte oder Ziel');
  await q.mouse.up();
  await q.waitForTimeout(300);
  ok(await q.evaluate(([o, i]) => { const li = document.querySelector('#subpanel .sub-queue li'); const n = (id) => __sl.match.players.concat(__sl.match.bench.flat()).find((x) => x.id === id)?.name; return !!li && li.textContent.includes(n(o)) && li.textContent.includes(n(i)); }, ids), 'abgelegtes Paar steht nicht in der Wechselliste');
  ok(!q.errors.length, `Fehler: ${q.errors.join(' | ')}`);
  await q.context().close();
  return ok.done();
}

// Privatleben des Trainers (privat.js): Seite „Privat“ unter Verein → Ich, Kauf wirkt auf Konto und Besitz, kein Querscrollen.
export async function privatLife(b) {
  let f = 0;
  for (const size of ['land', 'port']) {
    const ok = checker(`Privatleben (${size})`);
    const p = await page(b, size, { query: '?notitle&debug' });
    await newCareer(p);
    await p.waitForTimeout(800);
    await click(p, '[data-action="area"][data-value="club"]').catch(() => {});
    await p.waitForTimeout(300);
    await click(p, '[data-action="tab"][data-value="me"]').catch(() => {});
    await p.waitForTimeout(300);
    ok(!!(await p.$('[data-testid="privat"]')), 'Block „Privat“ fehlt');
    await p.evaluate(() => { __sl.career.coach.privat.wallet = 60000; });
    await click(p, '[data-action="tab"][data-value="me"]').catch(() => {});
    await p.waitForTimeout(300);
    // Angeboten wird je Bereich nur die nächste Stufe (eine hoch, eine runter): erst der Gebrauchte, dann der Neuwagen.
    ok(!(await p.$('[data-testid="priv-car-2"]')), 'übernächste Stufe wird schon angeboten');
    await click(p, '[data-testid="priv-car-1"]').catch(() => {});
    await p.waitForTimeout(300);
    await click(p, '[data-testid="priv-car-2"]').catch(() => {});
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => __sl.career.coach.privat.own.car === 2 && __sl.career.coach.privat.wallet === 21000), 'Autokauf wirkt nicht');
    ok(await p.evaluate(() => /21[.,]000/.test(document.querySelector('[data-testid="priv-wallet"]')?.textContent ?? '')), 'Kontostand wird nach dem Kauf nicht neu angezeigt');
    await click(p, '[data-testid="priv-heavy-off"]').catch(() => {});
    await p.waitForTimeout(200);
    ok(await p.evaluate(() => __sl.career.coach.privat.heavy === false), 'schwere Ereignisse lassen sich nicht abschalten');
    // Pendeln nach einem Wechsel in die Ferne: Hinweis und Knopf „Umziehen“ (privat.js moveHome).
    await p.evaluate(() => { Object.assign(__sl.career.coach.privat, { commute: true, salary: 1.2 }); });
    await click(p, '[data-action="tab"][data-value="me"]').catch(() => {});
    await p.waitForTimeout(300);
    ok(!!(await p.$('[data-testid="priv-salary"]')), 'ausgehandeltes Gehalt wird nicht angezeigt');
    await click(p, '[data-testid="priv-move"]').catch(() => {});
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => __sl.career.coach.privat.commute === false && __sl.career.coach.privat.wallet === 18000), 'Umzug wirkt nicht');
    ok(!(await p.$('[data-testid="priv-move"]')), 'Knopf „Umziehen“ bleibt nach dem Umzug stehen');
    // Schwierigkeitsgrad (difficulty.js): steht unter „Du“ und lässt sich umstellen.
    ok(await p.evaluate(() => (__sl.career.difficulty ?? 'normal') === 'normal'), 'neue Karriere startet nicht auf „normal“');
    await click(p, '[data-testid="difficulty-hart"]').catch(() => {});
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => __sl.career.difficulty === 'hart' && document.querySelector('[data-testid="difficulty-hart"]')?.classList.contains('primary') !== false), 'Schwierigkeitsgrad lässt sich nicht umstellen');
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'Seite scrollt quer');
    ok(!p.errors.length, `Fehler: ${p.errors.join(' | ')}`);
    await p.context().close();
    f += ok.done();
  }
  return f;
}

// Sicherung der Spielstände (career.js saveCareer/restoreBackup): Die Sicherung vom Saisonende steht auf der Karte des Platzes,
// „Dorthin zurück“ fragt nach und holt sie dann zurück.
export async function saveBackup(b) {
  let f = 0;
  const { createCareer, finishRound, nextSeason, seasonOver } = await import('../../src/career/career.js');
  const c = createCareer({ seed: 5 });
  while (!seasonOver(c)) {
    for (const x of c.fixtures[c.round]) x.result ??= { home: 1, away: 1 };
    finishRound(c);
  }
  const old = JSON.stringify(c);
  nextSeason(c);
  for (const size of ['land', 'port']) {
    const ok = checker(`Sicherung zurückholen (${size})`);
    const p = await page(b, size, { query: '?notitle&debug', store: { 'sunday-league:career': JSON.stringify(c), 'sunday-league:career:backup': old, 'sunday-league:career:meta': JSON.stringify({ season: c.season, seed: c.seed }) } });
    await click(p, '.saves-link');
    await p.waitForTimeout(600);
    ok(await visible(p, 'saves'), 'Spielstände öffnen nicht');
    const line = await p.evaluate(() => document.querySelector('[data-testid="slot-backup"]')?.innerText ?? '');
    ok(/Ende der 1\. Saison/.test(line), `Sicherung steht nicht auf der Karte: ${line.slice(0, 80)}`);
    ok(!(await hScroll(p)), 'Spielstände scrollen quer');
    await click(p, '#saves [data-action="restore"]');
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')).season === 2), 'Sicherung ohne Nachfrage zurückgeholt');
    await click(p, '#saves [data-action="restore"]');
    await p.waitForTimeout(400);
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('sunday-league:career')).season === 1), 'Sicherung wird nicht zurückgeholt');
    ok(/Saison 1/.test(await p.evaluate(() => document.querySelector('#saves .slot')?.innerText ?? '')), 'Karte zeigt nach dem Zurückholen nicht die 1. Saison');
    await click(p, '#saves [data-action="load"]');
    await p.waitForTimeout(1500);
    ok(await p.evaluate(() => __sl.career?.season === 1), 'geladener Stand ist nicht die Sicherung');
    ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
    f += ok.done();
  }
  return f;
}

// Großer Supercup (europa.js startSuper/playSuper): Karte auf der Startseite, ein Spiel im Liveticker, danach abgeschlossen
// und in der Vereinsgeschichte – ohne Fehler und ohne Heimspiel-Abrechnung (neutraler Ort).
export async function superCup(b) {
  const ok = checker('Großer Supercup: Karte, Spiel, Abschluss');
  const { createCareer } = await import('../../src/career/career.js');
  const { advancePokale } = await import('../../src/career/pokal.js');
  const c = createCareer({ seed: 7 });
  c.level = 12;
  c.pro = true;
  c.superQual = { season: c.season, from: 'eu1' };
  advancePokale(c);
  ok(!!c.pokale?.esc, 'Supercup wird für den Europapokalsieger nicht angesetzt');
  const p = await page(b, 'land', { query: '?notitle&debug', store: { 'sunday-league:career': JSON.stringify(c) } });
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  await click(p, '[data-action="area"][data-value="home"]').catch(() => {});
  ok(!!(await p.waitForSelector('.euro-card', { timeout: 15000 }).catch(() => null)), 'Supercup-Karte fehlt auf der Startseite');
  const card = await p.evaluate(() => document.querySelector('.euro-card')?.innerText ?? '');
  ok(/Supercup/i.test(card), `Karte nennt den Supercup nicht: ${card.slice(0, 120)}`);
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'Startseite scrollt quer');
  await click(p, '[data-action="onPokalSimulate"]');
  await p.waitForTimeout(1000);
  ok(await visible(p, 'ticker'), 'Liveticker fürs Supercup-Spiel öffnet nicht');
  for (let i = 0; i < 300 && (await visible(p, 'ticker')); i++) {
    await p.evaluate(() => document.querySelector('#ticker .decision button, #ticker [data-action="done"], #ticker [data-action="skip"]')?.click());
    await p.waitForTimeout(300);
  }
  const st = await p.evaluate(() => ({ done: !!__sl.career.pokale?.esc?.done, hist: (__sl.career.superHistory ?? []).length, home: (__sl.career.ledger ?? []).filter((l) => /Theke|Eintritt|Platzmiete|bar takings|gate/i.test(l.text ?? '')).length }));
  ok(st.done, 'Supercup nach dem Spiel nicht abgeschlossen');
  ok(st.hist === 1, `Supercup steht ${st.hist}-mal in der Geschichte`);
  ok(st.home === 0, `neutraler Ort: ${st.home} Heimspiel-Buchungen`);
  ok(!p.errors.length, `Fehler ${p.errors.slice(0, 2).join(' | ')}`);
  await p.context().close();
  return ok.done();
}

// Stadionsprecher (sim/announcer.js, main.js announce): Im Stadion kommen Begrüßung, Halbzeitstand, Zuschauerzahl und Endstand
// wirklich als Einblendung an (Halbzeit und Endstand gingen früher unter der großen Einblendung des Spiels verloren); auf dem
// kleinen Sportplatz ohne Anlage kommt nichts.
export async function announcer(b) {
  const ok = checker('Stadionsprecher');
  const watch = async (venue) => {
    const p = await page(b, 'land', { query: `?venue=${venue}&notitle&trainer&debug&dauer=30` });
    await p.evaluate(() => {
      window.__ann = [];
      new MutationObserver(() => {
        for (const el of document.querySelectorAll('#hud *')) {
          const t = el.childElementCount ? '' : el.textContent;
          if (/Stadionsprecher|Die Fans/.test(t) && !window.__ann.includes(t)) window.__ann.push(t);
        }
      }).observe(document.getElementById('hud'), { subtree: true, childList: true, characterData: true });
    });
    ok(await toEnd(p, 90), `${venue}: Spiel endet nicht`);
    await p.waitForTimeout(2500);
    const lines = await p.evaluate(() => window.__ann);
    const endLate = await p.evaluate(() => document.getElementById('end').hidden);
    await p.waitForTimeout(3500);
    await skipTalk(p);
    ok(await visible(p, 'end'), `${venue}: Spielbericht erscheint nicht`);
    ok(!p.errors.length, `${venue}: Fehler ${p.errors.join(' | ')}`);
    await p.context().close();
    return { lines, endLate };
  };
  const big = await watch('stadion');
  for (const [re, what] of [[/willkommen/i, 'Begrüßung'], [/Halbzeit/, 'Halbzeitstand'], [/Zuschauerzahl/, 'Zuschauerzahl'], [/Endstand/, 'Endstand']]) ok(big.lines.some((l) => re.test(l)), `Stadion: ${what} fehlt (${big.lines.length} Durchsagen)`);
  ok(big.endLate, 'Stadion: Der Spielbericht verdeckt den Endstand des Sprechers');
  const small = await watch('sportplatz');
  ok(small.lines.length === 0, `Sportplatz ohne Anlage: ${small.lines.length} Durchsagen`);
  return ok.done();
}

// Beste Szenen nach dem Abpfiff (ROADMAP 65): Knopf im Kreisblatt, Szenen in 3D, tippen (nächste), Knopf und Tasten (zurück), dann
// weiter. Das Spiel wird bis kurz vor Schluss vorgespult. Ohne Szenen gibt es keinen Knopf. Geometrien wachsen beim Ansehen nicht.
export async function bestScenes(b) {
  const ok = checker('Beste Szenen nach dem Abpfiff (Großfeld hoch, Parkplatz quer, Spiel ohne Szenen)');
  const state = (p) => p.evaluate(() => ({ end: !document.getElementById('end').hidden, scene: !document.getElementById('replay').hidden, title: document.querySelector('#replay b').textContent, button: !!document.querySelector('#end [data-scenes]'), geo: __sl.renderer.info.memory.geometries }));
  for (const [venue, size, seed, dauer, min] of [['grossfeld', 'port', 8, 300, 3], ['parkplatz', 'land', 9, 200, 3], ['hinterhof', 'port', 3, 12, 0]]) {
    const at = `${venue} ${size}`;
    const p = await page(b, size, { query: `?venue=${venue}&notitle&debug&dauer=${dauer}&seed=${seed}` });
    await p.evaluate(() => {
      const { match: m, regie: r } = __sl;
      while (m.time < m.duration * 0.95 && m.phase !== 'ended') r.next().events.length = 0;
    });
    await leaveHalftime(p);
    await p.waitForFunction(() => !document.getElementById('end').hidden, null, { timeout: 120000 }).catch(() => {});
    let s = await state(p);
    ok(s.end, `${at}: Kreisblatt erscheint nicht`);
    ok(s.button === min > 0, `${at}: Knopf „Beste Szenen“ ${s.button ? 'ohne Szenen da' : 'fehlt'}`);
    if (s.button) {
      await click(p, '#end [data-scenes]');
      await p.waitForTimeout(1500);
      s = await state(p);
      ok(s.scene && !s.end && / 1\/\d/.test(s.title), `${at}: erste Szene läuft nicht (${JSON.stringify(s)})`);
      const n = Number(s.title.split('/')[1]);
      ok(n >= min, `${at}: nur ${n} Szenen`);
      ok(!(await smallTargets(p, '#replay button')).length, `${at}: Knopf „Zum Kreisblatt“ kleiner als 44 px`);
      ok(!(await hScroll(p)), `${at}: seitliches Scrollen`);
      await p.mouse.click(120, 90);
      await p.waitForTimeout(600);
      s = await state(p);
      ok(s.scene && / 2\//.test(s.title), `${at}: Tippen führt nicht zur zweiten Szene (${s.title})`);
      await click(p, '#replay button');
      await p.waitForTimeout(500);
      s = await state(p);
      ok(s.end && !s.scene, `${at}: „Zum Kreisblatt“ führt nicht zurück`);
      const geo = s.geo; // erst nach dem ersten Ansehen: Manche Formen zeigt das Spiel dort zum ersten Mal
      await click(p, '#end [data-scenes]');
      await p.waitForTimeout(500);
      for (let i = 0; i < n && (await state(p)).scene; i++) {
        await p.keyboard.press('Enter');
        await p.waitForTimeout(300);
      }
      s = await state(p);
      ok(s.end && !s.scene, `${at}: Tasten führen nicht durch alle Szenen zurück`);
      ok(s.geo <= geo + 2, `${at}: Geometrien wachsen ${geo} → ${s.geo}`);
    }
    await p.keyboard.press('Enter');
    await p.waitForTimeout(800);
    ok(!(await state(p)).end, `${at}: nach dem Kreisblatt geht es nicht weiter`);
    ok(!p.errors.length, `${at}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
    await p.context().close();
  }
  return ok.done();
}

// Tor des Monats (ROADMAP 65): im Kreisblatt mit den Ergebnissen, alle vier Spieltage – aus dem alten Spielstand (Spieltag 6) heraus.
export async function goalMonth(b, file) {
  const ok = checker('Tor des Monats im Kreisblatt (alter Spielstand, hoch und quer; am sechsten Spieltag keins)');
  const { currentFixtures, finishRound, humanFixture, loadCareer, prepareMatch, recordResult, simulateSync } = await import('../../src/career/career.js');
  const c = loadCareer({ getItem: (k) => (k === 'sunday-league:career' ? readFileSync(file, 'utf8') : null) });
  const play = (f) => {
    const p = prepareMatch(c, f, { duration: 60 });
    simulateSync(p);
    recordResult(c, f, p);
  };
  for (const round of [5, 7]) {
    while (c.round < round) {
      currentFixtures(c).filter((f) => !f.result).forEach(play);
      finishRound(c);
    }
    play(humanFixture(c)); // eigenes Spiel gewertet: Den Rest des Spieltags rechnet das Spiel beim Fortsetzen
    for (const size of ['port', 'land']) {
      const p = await page(b, size, { query: '?notitle&debug&dauer=60', store: { 'sunday-league:career': JSON.stringify(c) } });
      await click(p, '.career [data-c="continue"]');
      ok(!!(await p.waitForSelector('.results-clip', { state: 'attached', timeout: 60000 }).catch(() => null)), `${size}: Ergebnisse fehlen`);
      const g = await p.evaluate(() => { const e = document.querySelector('.results-clip [data-testid="goal-month"]'); return e && { text: e.innerText, svg: e.querySelector('svg')?.getBoundingClientRect().height ?? 0 }; });
      ok(!!g === (round === 7), `${size}, Spieltag ${round + 1}: Tor des Monats ${g ? 'zu früh' : 'fehlt'}`);
      if (g) ok(g.svg > 80 && /Aus \d+ m|Per Kopf/.test(g.text), `${size}: Bild oder Satz fehlt (${g.text}, ${g.svg})`);
      ok(!(await hScroll(p)), `${size}: seitliches Scrollen`);
      if (process.env.E2E_SHOTS) await p.evaluate(() => (document.querySelector('.goal-month') ?? document.querySelector('.results-clip')).scrollIntoView({ block: 'center' })), await p.screenshot({ path: `${process.env.E2E_SHOTS}/kreisblatt-${round}-${size}.png` });
      ok(!p.errors.length, `${size}: Fehler ${p.errors.slice(0, 2).join(' | ')}`);
      await p.context().close();
    }
  }
  return ok.done();
}

export async function run() {
  const b = await launch();
  let f = 0;
  if (!ONLY || ONLY.has('title')) f += await title(b);
  if (!ONLY || ONLY.has('coachOnly')) f += await coachOnly(b);
  if (!ONLY || ONLY.has('qualities')) f += await qualities(b);
  if (!ONLY || ONLY.has('budget')) f += await budget(b);
  if (!ONLY || ONLY.has('variants')) f += await variants(b, `Wetter (${WEATHER.length})`, WEATHER, (w) => `?venue=rasenplatz&notitle&trainer&debug&dauer=30&wetter=${w}`);
  if (!ONLY || ONLY.has('variants')) f += await variants(b, `Tageszeiten (${TIMES.length})`, TIMES, (z) => `?venue=ascheplatz&notitle&trainer&debug&dauer=30&zeit=${z}`);
  if (!ONLY || ONLY.has('incidents')) f += await incidents(b);
  if (!ONLY || ONLY.has('shootout')) f += await shootout(b);
  if (!ONLY || ONLY.has('menus')) f += await menus(b);
  if (!ONLY || ONLY.has('english')) f += await english(b);
  if (!ONLY || ONLY.has('homeViews')) f += await homeViews(b);
  if (!ONLY || ONLY.has('clubSetup')) f += await clubSetup(b);
  if (!ONLY || ONLY.has('managerOnly')) f += await managerOnly(b);
  if (!ONLY || ONLY.has('presidentStart')) f += await presidentStart(b);
  if (!ONLY || ONLY.has('presidentFlow')) f += await presidentFlow(b);
  if (!ONLY || ONLY.has('presidentEnd')) f += await presidentEnd(b);
  if (!ONLY || ONLY.has('eventFold')) f += await eventFold(b);
  if (!ONLY || ONLY.has('saveAtWhistle')) f += await saveAtWhistle(b);
  if (!ONLY || ONLY.has('pokal')) f += await pokal(b);
  if (!ONLY || ONLY.has('euro')) f += await euro(b);
  if (!ONLY || ONLY.has('quali')) f += await quali(b);
  if (!ONLY || ONLY.has('natCoach')) f += await natCoach(b);
  if (!ONLY || ONLY.has('cupLineup')) f += await cupLineup(b);
  if (!ONLY || ONLY.has('privatLife')) f += await privatLife(b);
  if (!ONLY || ONLY.has('announcer')) f += await announcer(b);
  if (!ONLY || ONLY.has('superCup')) f += await superCup(b);
  if (!ONLY || ONLY.has('saveBackup')) f += await saveBackup(b);
  const save = process.env.E2E_OLD_SAVE ?? fileURLToPath(new URL('./fixtures/save-858e978.json', import.meta.url));
  if (!ONLY || ONLY.has('oldSave')) f += await oldSave(b, save);
  if (!ONLY || ONLY.has('bestScenes')) f += await bestScenes(b);
  if (!ONLY || ONLY.has('goalMonth')) f += await goalMonth(b, save);
  await b.close();
  return f;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = await run();
