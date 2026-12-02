// Leere Kasse je nach Schwierigkeitsgrad (Balancing-QA V8, docs/BALANCING-QA-20-V8-KASSE.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createCareer, humanClub, table } from '../src/career/career.js';
import { CASH_RULE, cashRule, deductionOf, weeklyDebt } from '../src/career/debt.js';
import { facilities, hasFacility, weeklyFacilities } from '../src/career/facilities.js';
import { board } from '../src/career/pressure.js';
import { licenseNeeds } from '../src/career/license.js';

const SAVED = { ...CASH_RULE };
afterEach(() => Object.assign(CASH_RULE, SAVED));

const broke = (difficulty) => {
  const c = createCareer({ seed: 7 });
  c.difficulty = difficulty;
  const f = facilities(c);
  f.built.drittliga = 1; // Nebenkosten 300 je Woche
  f.built.duschen = 1;
  c.cash = 50;
  return c;
};
const pts = (c) => table(c).find((r) => r.club.id === humanClub(c).id).pts;

describe('CASH_RULE', () => {
  it('Regel je Schwierigkeitsgrad', () => {
    expect(cashRule(broke('leicht'))).toBe('stilllegen');
    expect(cashRule(broke('normal'))).toBe('vorstand');
    expect(cashRule(broke('hart'))).toBe('schulden');
    const old = broke('normal');
    old.pressure = 0;
    expect(cashRule(old)).toBe('stilllegen');
  });

  it('entspannt: teuerster Ausbau wird stillgelegt, Kasse bleibt im Plus, wieder in Betrieb mit Geld', () => {
    const c = broke('leicht');
    weeklyFacilities(c);
    expect(c.cash).toBeGreaterThanOrEqual(0);
    expect(hasFacility(c, 'drittliga')).toBe(false);
    expect(hasFacility(c, 'duschen')).toBe(true);
    c.cash = 10000;
    weeklyFacilities(c);
    expect(hasFacility(c, 'drittliga')).toBe(true);
  });

  it('normal: Vorstand gleicht aus, Vertrauen sinkt, nach free Zuschüssen Punktabzug', () => {
    const c = broke('normal');
    const t0 = board(c).trust;
    for (let k = 0; k < CASH_RULE.free; k++) weeklyFacilities(c);
    expect(c.cash).toBe(0);
    expect(board(c).trust).toBe(t0 - CASH_RULE.free * CASH_RULE.trustHit);
    expect(deductionOf(c, humanClub(c).id)).toBe(0);
    const before = pts(c);
    weeklyFacilities(c);
    expect(deductionOf(c, humanClub(c).id)).toBe(CASH_RULE.bailoutPoints);
    expect(pts(c)).toBe(before - CASH_RULE.bailoutPoints);
  });

  it('hart: Kasse im Minus, nach weeks Wochen Punktabzug', () => {
    const c = broke('hart');
    for (let k = 0; k < CASH_RULE.weeks; k++) {
      weeklyFacilities(c);
      weeklyDebt(c);
    }
    expect(c.cash).toBeLessThan(0);
    expect(deductionOf(c, humanClub(c).id)).toBe(CASH_RULE.debtPoints);
  });

  it('Schalter aus: Buchung ins Minus ohne Folge', () => {
    CASH_RULE.on = false;
    const c = broke('normal');
    weeklyFacilities(c);
    weeklyDebt(c);
    expect(c.cash).toBeLessThan(0);
    expect(deductionOf(c, humanClub(c).id)).toBe(0);
  });

  it('stillgelegt zählt nicht für die Zulassung (Nutzerentscheid „Stilllegen blockiert“)', () => {
    const c = broke('leicht');
    c.pro = 1;
    const f = facilities(c);
    f.built.flutlicht = 1;
    f.built.stadion = 1;
    f.dormant = { flutlicht: 1 };
    const light = licenseNeeds(c, 9).find((x) => x.id === 'flutlicht');
    expect(light.ok).toBe(false);
    expect(light.label).toMatch(/stillgelegt/);
    delete f.dormant.flutlicht;
    expect(licenseNeeds(c, 9).find((x) => x.id === 'flutlicht').ok).toBe(true);
  });
});
