import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, humanFixture, migrateCareer } from '../src/career/career.js';
import { addRivalry } from '../src/career/rivals.js';
import { canInvite, canVisit, finishRound, freeSlots, hunt, invite, MEET, meetLeft, startWeek, visit, waysFor } from '../src/career/sponsormeet.js';
import { acceptSponsor, closeSponsors, fulfillWish, makeOffers, onTable, paySponsors, SPONSORS } from '../src/career/sponsors.js';
import { argsFor, argue, cleanDeal, derbyBoard, favoursFor, limitFor, openTalk, propose, rivals, signTalk, TALK } from '../src/career/sponsortalk.js';
import { WISHES } from '../src/career/sponsorwish.js';
import { eveningsLost, trainingGrowth } from '../src/career/teamtraining.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

// Sponsorengespräch in Runden und Termine mit Sponsoren (ROADMAP 83).
const was = { talk: TALK.on, meet: MEET.on };
beforeEach(() => ((TALK.on = true), (MEET.on = true)));
afterEach(() => ((TALK.on = was.talk), (MEET.on = was.meet)));

function club(seed = 3, offer = {}) {
  const c = createCareer({ seed });
  c.sponsors = [];
  c.offers = [{ ...SPONSORS[0], slot: 'trikot', weekly: 100, bonus: 200, goal: { type: 'wins', n: 3 }, rel: 50, seasons: 0, ...offer }];
  c.cash = 5000;
  return c;
}
const base = (o) => ({ weekly: o.weekly, term: 1, bonus: o.bonus, wish: null, exclusive: false });

describe('Sponsorengespräch', () => {
  it('beginnt mit seinem Angebot, und das erste Angebot nimmt er immer an', () => {
    for (const trait of ['treu', 'ehrgeizig', 'knauserig', 'grosszuegig']) {
      const c = club(5, { trait });
      const t = openTalk(c, 0);
      expect(t.offer).toEqual(base(c.offers[0]));
      expect(t.log).toHaveLength(2);
      expect(propose(c, 0, base(c.offers[0]))).toBe('yes');
      expect(signTalk(c, 0)).toBe(true);
      expect(c.sponsors[0]).toMatchObject({ weekly: 100, term: 1, bonus: 200 });
      expect(c.sponsors[0].talk).toBeUndefined();
    }
  });

  it('passende, belegte Argumente bringen mehr als schwache; mehr als zwei hört er sich nicht an', () => {
    const c = club(5, { trait: 'grosszuegig' });
    c.mood = 0.8;
    openTalk(c, 0);
    const before = limitFor(c, c.offers[0], base(c.offers[0]));
    expect(argue(c, 0, 'heimat')).toBe('good');
    const good = limitFor(c, c.offers[0], base(c.offers[0]));
    expect(good).toBeGreaterThan(before);
    argue(c, 0, 'zuschauer'); // noch keine Heimspiele, und Zuschauer sind ihm egal
    expect(limitFor(c, c.offers[0], base(c.offers[0]))).toBeLessThan(good);
    expect(argue(c, 0, 'sport')).toBeNull();
    expect(argsFor(c.offers[0])).not.toContain('treue');
    expect(argsFor({ ...c.offers[0], renew: true })).toContain('treue');
  });

  it('wer überzieht, verbraucht die Geduld – am Ende steht das letzte Wort oder das Angebot ist weg', () => {
    const ends = new Set();
    for (let seed = 1; seed <= 12; seed++) for (const trait of ['treu', 'knauserig']) {
      const c = club(seed, { trait });
      const o = c.offers[0];
      const weekly = trait === 'treu' ? 122 : 170; // etwas zu viel oder unverschämt
      openTalk(c, 0);
      let r = 'counter';
      let n = 0;
      while (r === 'counter' && n++ < 10) {
        r = propose(c, 0, { ...base(o), weekly });
        if (r !== 'gone') expect(o.talk.offer.weekly).toBeLessThan(weekly);
      }
      ends.add(r);
      expect(n).toBeLessThanOrEqual(TALK.patience[trait]);
      if (r === 'gone') expect(c.offers).toHaveLength(0);
      else expect(signTalk(c, 0)).toBe(true);
    }
    expect([...ends].sort()).toEqual(['gone', 'last']);
  });

  it('lange Laufzeit, Zusage und Konkurrenzschutz sind Verhandlungsmasse, ein höherer Bonus kostet Wochengeld', () => {
    const c = club(7, { trait: 'treu' });
    const o = c.offers[0];
    openTalk(c, 0);
    const limit = (d) => limitFor(c, o, { ...base(o), ...d });
    expect(limit({ wish: favoursFor(c, o)[0] })).toBeGreaterThan(limit({}));
    expect(limit({ exclusive: true })).toBeGreaterThan(limit({}));
    expect(limit({ bonus: 400 })).toBeLessThan(limit({}));
    expect(limit({ term: 2 })).toBeGreaterThan(100 * 0.92); // zwei Jahre: Abschlag kleiner als beim direkten Unterschreiben
    expect(cleanDeal(c, o, { weekly: 1e9, term: 7, bonus: 1e9, wish: 'quatsch', exclusive: 1 })).toMatchObject({ term: 1, bonus: 400, wish: null, exclusive: true });
  });

  it('Neuladen ändert nichts: gleicher Vorschlag, gleiche Antwort; der Stand des Gesprächs wird mitgespeichert', () => {
    const c = club(9, { trait: 'ehrgeizig' });
    openTalk(c, 0);
    argue(c, 0, 'sport');
    const copy = migrateCareer(JSON.parse(JSON.stringify(c)));
    const d = { ...base(c.offers[0]), weekly: 125 };
    expect(propose(copy, 0, d)).toBe(propose(c, 0, d));
    expect(copy.offers[0].talk).toEqual(c.offers[0].talk);
  });

  it('zugesagte Gegenleistung: gehalten ist alles gut, gebrochen geht Geld zurück und er ist sauer', () => {
    const run = (keep) => {
      const c = club(11, { trait: 'treu', branche: 'auto' });
      const o = c.offers[0];
      openTalk(c, 0);
      const wish = favoursFor(c, o).find((k) => WISHES[k].kind === 'tat');
      expect(propose(c, 0, { ...base(o), wish })).toBe('yes');
      signTalk(c, 0);
      expect(c.sponsors[0].wish).toMatchObject({ kind: wish, promised: true, done: false });
      if (keep) fulfillWish(c, 0);
      const cash = c.cash;
      const notes = closeSponsors(c, { wins: 0, goals: 0, rank: 8, cards: 30 });
      return { diff: c.cash - cash, notes };
    };
    expect(run(true).diff).toBe(0);
    const broken = run(false);
    expect(broken.diff).toBeLessThan(0);
    expect(broken.notes.join(' ')).toMatch(/zugesagt|Vertrag/);
  });

  it('Konkurrenz am Ort und Rivalen: ein zweiter aus der Branche ärgert den ersten, eine Firma vom Rivalen die Fans', () => {
    const c = club(13);
    c.sponsors = [{ ...SPONSORS.find((s) => s.branche === c.offers[0].branche && s.id !== c.offers[0].id), slot: 'bande', weekly: 10, bonus: 10, goal: { type: 'wins', n: 3 }, rel: 60 }];
    expect(rivals(c, c.offers[0])).toHaveLength(1);
    openTalk(c, 0);
    expect(cleanDeal(c, c.offers[0], { ...base(c.offers[0]), exclusive: true }).exclusive).toBe(false);
    signTalk(c, 0);
    expect(c.sponsors[0].rel).toBe(60 + TALK.rival);
    expect(derbyBoard(c, SPONSORS[3])).toBeNull(); // ohne Rivalen keine Bande beim Rivalen
    const foe = c.clubs.find((x) => !x.human);
    addRivalry(c, foe.id, 6, 'Test');
    const both = SPONSORS.filter((s) => derbyBoard(c, s));
    expect(both.length).toBeGreaterThan(3);
    expect(both.length).toBeLessThan(SPONSORS.length / 2);
    const mood = c.mood;
    c.offers = [{ ...both[0], slot: 'ball', weekly: 10, bonus: 10, goal: { type: 'wins', n: 3 }, rel: 50, seasons: 0 }];
    openTalk(c, 0);
    signTalk(c, 0);
    expect(c.mood).toBeLessThan(mood);
  });
});

describe('Termine mit Sponsoren', () => {
  it('für die Brust kommen Anfragen von selbst, die kleineren Flächen bleiben manchmal frei', () => {
    let free = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const c = createCareer({ seed });
      c.sponsors = [];
      makeOffers(c, 3);
      expect(c.offers.filter((o) => o.slot === 'trikot')).toHaveLength(2);
      free += ['aermel', 'bande', 'ball'].filter((s) => !c.offers.some((o) => o.slot === s)).length;
    }
    expect(free).toBeGreaterThan(6);
    expect(free).toBeLessThan(35);
  });

  it('drei Termine vor der Saison, einer je Woche; gefundene Firmen kann man auch mitten in der Saison unterschreiben', () => {
    const c = club(17);
    c.offers = [];
    expect(meetLeft(c)).toBe(3);
    c.round = 4;
    expect(meetLeft(c)).toBe(1);
    let found = 0;
    for (let r = 4; r < 9; r++) {
      c.round = r;
      startWeek(c);
      const slot = freeSlots(c)[0];
      if (!slot) break;
      const way = waysFor(c, slot).sort((a, b) => b.p - a.p)[0];
      const res = hunt(c, way.id, slot);
      expect(typeof res).toBe('boolean');
      expect(hunt(c, 'klinken', slot)).toBeNull(); // nur ein Termin je Woche
      if (!res) continue;
      found++;
      const i = c.offers.findIndex((o) => o.slot === slot && o.hunted);
      openTalk(c, i);
      expect(signTalk(c, i)).toBe(true);
    }
    expect(found).toBeGreaterThan(0);
    expect(c.sponsors).toHaveLength(found);
    expect(c.sponsors[0].hunted).toBeUndefined();
    const cash = c.cash;
    paySponsors(c);
    expect(c.cash).toBeGreaterThan(cash);
  });

  it('ein gefundenes Angebot wartet nicht ewig, alte Angebote von vor der Saison liegen nicht mehr auf dem Tisch', () => {
    const c = club(19);
    c.offers.push({ ...SPONSORS[4], slot: 'bande', weekly: 5, bonus: 10, goal: { type: 'wins', n: 3 }, hunted: true, until: 3 });
    c.round = 2;
    expect(onTable(c, c.offers[0])).toBe(false);
    expect(acceptSponsor(c, 0)).toBe(false);
    startWeek(c);
    expect(c.offers).toHaveLength(1);
    c.round = 4;
    startWeek(c);
    expect(c.offers).toHaveLength(0);
  });

  it('Besuch und Einladung: kosten einen Termin, das Heimspiel entscheidet über die Laune', () => {
    const c = club(23);
    acceptSponsor(c, 0);
    const s = c.sponsors[0];
    expect(visit(c, 0)).toBe(true);
    expect(s.rel).toBe(50 + MEET.coffee);
    expect(canVisit(c, s)).toBe(false); // einmal je Halbserie
    const me = c.clubs.find((x) => x.human).id;
    c.round = c.fixtures.findIndex((r) => r.some((f) => f.home === me));
    c.meets = null;
    expect(canInvite(c, s)).toBe(true);
    expect(invite(c, 0)).toBe(true);
    humanFixture(c).result = { home: 3, away: 1 };
    c.round++;
    finishRound(c);
    expect(s.rel).toBe(50 + MEET.coffee + MEET.guest.win);
    expect(c.sponsorNote).toContain('3:1');
  });

  it('eine Autogrammstunde kostet einen Trainingsabend – aber nur mit Sponsorengespräch', () => {
    for (const on of [true, false]) {
      TALK.on = on;
      const c = club(29);
      c.sponsors = [{ ...c.offers[0], wish: { kind: 'autogramm', n: 0, count: 0, done: false } }];
      const before = trainingGrowth(c);
      expect(fulfillWish(c, 0)).toBe(true);
      expect(eveningsLost(c) > 0).toBe(on);
      expect(trainingGrowth(c) < before).toBe(on);
    }
  });
});

describe('Oberfläche in der Kasse', () => {
  const house = (c) => {
    const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
    h.career = c;
    return h;
  };
  it('Gespräch öffnen, vorschlagen, unterschreiben; Termine stehen darunter', () => {
    const c = club(31, { trait: 'treu' });
    const h = house(c);
    const list = h.tab_cash();
    expect(list).toContain('data-action="talkOpen"');
    expect(list).toContain('data-testid="sponsor-meet"');
    expect(list).not.toContain('data-action="negotiate"');
    h.talkAction('talkOpen', c.offers[0].id);
    const talk = h.tab_cash();
    expect(talk).toContain('data-testid="sponsor-talk"');
    expect(talk).not.toContain('talk-propose'); // erst etwas ändern
    h.talkAction('deal', 'weekly:1');
    h.talkAction('deal', `wish:${favoursFor(c, c.offers[0])[0]}`);
    expect(h.tab_cash()).toContain('talk-propose');
    h.talkAction('talkPropose');
    h.talkAction('talkSign');
    expect(c.sponsors).toHaveLength(1);
    expect(h.tab_cash()).not.toContain('data-testid="sponsor-talk"');
  });
  it('ohne die Schalter bleibt alles beim Alten', () => {
    TALK.on = MEET.on = false;
    const html = house(club(31)).tab_cash();
    expect(html).toContain('data-action="negotiate"');
    expect(html).not.toContain('talkOpen');
    expect(html).not.toContain('sponsor-meet');
  });
});
