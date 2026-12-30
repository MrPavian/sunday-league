// Echte Ausbau-Preise mit Zuschüssen und der Haushalt des ganzen Vereins (ROADMAP 87, career/etat.js).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, finishRound, humanClub, seasonOver } from '../src/career/career.js';
import { bought, buildParts, ETAT, GRANT, members, monthlyFee, OWN_WORK, PER_MEMBER } from '../src/career/etat.js';
import { build, buildCost, buildWeeks, FACILITIES } from '../src/career/facilities.js';
import { kitCost, weeklyFinances } from '../src/career/finances.js';
import { clubLife } from '../src/career/clublife.js';
import { licenseNeeds } from '../src/career/license.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const SAVED = ETAT.on;
beforeEach(() => { ETAT.on = true; });
afterEach(() => { ETAT.on = SAVED; });
const at = (level) => Object.assign(createCareer({ seed: 5 }), { level, cash: 1e6, platz: {} });
const AMATEUR = Object.keys(FACILITIES).filter((id) => (FACILITIES[id].minLevel ?? 1) <= 8);
const sum = (c, re) => c.ledger.filter((e) => re.test(e.text)).reduce((s, e) => s + e.amount, 0);

describe('Ausbau mit Zuschüssen', () => {
  it('Schalter aus: Preise und Bauzeiten wie vorher', () => {
    ETAT.on = false;
    const c = at(1);
    expect(buildParts(c, 'flutlicht')).toBe(null);
    expect(buildCost(c, 'flutlicht')).toBe(500);
    expect(buildCost(c, 'flutlicht', 'einsatz')).toBe(250);
    expect(kitCost()).toBe(60);
  });

  it('jeder Ausbau bis zur Oberliga hat echte Baukosten; Zuschüsse und eigener Anteil ergeben zusammen die Summe', () => {
    const c = at(8);
    for (const id of AMATEUR) {
      const p = buildParts(c, id);
      expect(p, id).toBeTruthy();
      expect(p.club + p.lsb + p.town, id).toBe(p.total);
      expect(p.lsb, id).toBeLessThanOrEqual(GRANT.max);
      expect(Math.min(p.club, p.lsb, p.town), id).toBeGreaterThanOrEqual(0);
    }
    for (const id of ['grill', 'vereinsbus', 'fanshop', 'geschaeftsstelle']) expect(buildParts(c, id).club, id).toBe(buildParts(c, id).total);
    expect(buildParts(c, 'kunstrasen')).toMatchObject({ total: 650000, lsb: 100000 });
    expect(buildParts(c, 'arena')).toBe(null); // Profi-Ausbauten wie bisher
  });

  it('gebucht wird nur der eigene Anteil; ein geförderter Bau wartet eine Woche auf den Bescheid', () => {
    const c = at(1);
    expect(build(c, 'flutlicht')).toBeTruthy();
    expect(1e6 - c.cash).toBe(buildParts(c, 'flutlicht').club);
    expect(buildWeeks(c, 'flutlicht')).toBe(FACILITIES.flutlicht.weeks + 1);
    expect(buildWeeks(c, 'grill')).toBe(FACILITIES.grill.weeks);
  });

  it('Arbeitseinsatz: halber Anteil, bei großen Bauten höchstens so viel, wie Ehrenamtliche leisten können', () => {
    const c = at(8);
    c.platz.vertrag = { typ: 'eigen', von: 1, bis: 9999, mul: 1 }; // ohne Genehmigungsgebühr
    expect(buildCost(c, 'duschen', 'einsatz')).toBe(buildCost(c, 'duschen') / 2);
    expect(buildCost(c, 'stadion') - buildCost(c, 'stadion', 'einsatz')).toBe(OWN_WORK);
  });

  it('einen Bus kauft man: kein Arbeitseinsatz, ein Knopf, voller Preis', () => {
    const c = at(3);
    c.platz.vertrag = { typ: 'eigen', von: 1, bis: 9999, mul: 1 };
    c.facilities = { built: { kabine: 1 }, building: null, queue: [], note: null };
    const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
    h.career = c;
    const html = h.facilityBlock();
    expect(html).toContain('vereinsbus:handwerker');
    expect(html).not.toContain('vereinsbus:einsatz');
    expect(html).toContain('flutlicht:einsatz');
    expect(build(c, 'vereinsbus', 'einsatz')).toBeTruthy();
    expect(1e6 - c.cash).toBe(buildParts(c, 'vereinsbus').club);
    expect(c.facilities.building.mode).toBe('handwerker');
    ETAT.on = false;
    expect(bought('vereinsbus')).toBe(null);
  });

  it('gute Nachbarschaft hilft im Rat, schlechte schadet', () => {
    const c = at(4);
    const share = (n) => ((clubLife(c).neighbors = n), buildParts(c, 'flutlicht').club);
    expect(share(3)).toBeLessThan(share(0));
    expect(share(-3)).toBeGreaterThan(share(0));
    const van = (n) => ((clubLife(c).neighbors = n), buildParts(c, 'vereinsbus').club);
    expect(van(3)).toBe(van(-3));
  });

  it('der Weg in die Regionalliga bleibt bezahlbar: alle Pflichtbauten kosten zusammen weniger, als Bezirks- bis Oberliga abwerfen', () => {
    const c = at(8);
    expect(licenseNeeds({ ...c, pro: true }, 9).length).toBeGreaterThan(0);
    const path = ['grill', 'flutlicht', 'tribuene', 'sitzplaetze', 'tribdach', 'stadion'];
    expect(path.reduce((s, id) => s + buildParts(c, id).club, 0)).toBeLessThan(16000 + 26000 + 34000 + 50000); // Überschuss je Saison, gemessen
  });
});

describe('Haushalt des ganzen Vereins', () => {
  const season = (level) => {
    const c = at(level);
    c.ledger = [];
    let paid = 0, cost = 0, given = 0;
    while (!seasonOver(c)) {
      clubLife(c).fee = 0;
      c.ledger = [];
      weeklyFinances(c);
      paid += sum(c, /Mitgliedsbeiträge/);
      cost += sum(c, /Verein und Jugend/);
      given += sum(c, /Zuschüsse von Gemeinde|Spenden an den Verein/);
      for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 1 };
      c.round++;
    }
    return { c, paid, cost, given };
  };

  it('Bezirksliga: 335 Mitglieder zahlen im Jahr je 60 €, dazu Zuschüsse und Spenden, dagegen die Kosten der Jugend', () => {
    const { c, paid, cost, given } = season(5);
    expect(members(c)).toBe(335);
    expect(Math.abs(paid - 335 * 60)).toBeLessThan(c.fixtures.length);
    expect(Math.abs(cost + 335 * PER_MEMBER.cost)).toBeLessThan(c.fixtures.length);
    expect(given).toBe(Math.round(335 * PER_MEMBER.grant) + Math.round(335 * PER_MEMBER.gift));
  });

  it('Freizeitliga: nur der Kader zahlt, 10 € im Monat', () => {
    const { c, paid, cost } = season(1);
    expect(Math.abs(paid - humanClub(c).squad.length * 120)).toBeLessThan(c.fixtures.length);
    expect(cost).toBe(0);
  });

  it('der Beschluss der Versammlung hebt oder senkt den Beitrag um ein Fünftel', () => {
    for (const level of [1, 5]) {
      const c = at(level);
      const fee = (d) => ((clubLife(c).fee = d), monthlyFee(c));
      expect(fee(1) / fee(0)).toBeCloseTo(1.2);
      expect(fee(-1) / fee(0)).toBeCloseTo(0.8);
    }
  });

  it('Profiligen rechnen wie bisher', () => {
    const c = at(10);
    c.ledger = [];
    weeklyFinances(c);
    expect(sum(c, /Verein und Jugend/)).toBe(0);
    expect(c.ledger.some((e) => /Mitgliedsbeiträge \(\d+ × 3 €\)/.test(e.text))).toBe(true);
  });

  it('läuft eine Woche im Spiel mit und steht verständlich im Vereinsheim', () => {
    const c = at(3);
    finishRound(c);
    const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
    h.career = c;
    expect(h.clubLifeBlock()).toContain('220 Mitglieder');
    const html = h.facilityBlock();
    expect(html).toContain('Baukosten');
    expect(html).toContain('Sportbund');
    ETAT.on = false;
    expect(h.facilityBlock()).not.toContain('Baukosten');
    expect(h.clubLifeBlock()).toContain('pro Spieler und Spieltag');
  });
});
