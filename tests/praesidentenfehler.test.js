// Die sieben Fehler aus der Gesamtprüfung des Präsidentenmodus (docs/PRESIDENT_MODE/01, F-01 bis F-07; ROADMAP 90 b, PM-04).
// F-01, F-06 und F-07 ändern die Kasse und hängen an Schaltern (an seit 2027-01-02): COACH_WAGE.top, CASH_RULE.cap, BOARD_BONUS.scale.
import { afterEach, describe, expect, it } from 'vitest';
import { BOARD_BONUS, seasonGoalVerdict, setSeasonGoal } from '../src/career/board.js';
import { moveTo } from '../src/career/clubchange.js';
import { CLUBLIFE_EVENTS } from '../src/career/clublife.js';
import { createCareer, humanClub, migrateCareer } from '../src/career/career.js';
import { CASH_RULE, balanceTill, weeklyDebt } from '../src/career/debt.js';
import { homeUnit, upperScale } from '../src/career/finances.js';
import { MIN_TERM, platz, platzNewSeason, renew, termLeft } from '../src/career/platz.js';
import { board } from '../src/career/pressure.js';
import { COACH_WAGE, SALARY_BASE, coachApplicants } from '../src/career/president.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { FULL_REVIEWS, trimReviews } from '../src/career/review.js';
import { chronicle } from '../src/career/sagas.js';

const SAVED = [[CASH_RULE, { ...CASH_RULE }], [COACH_WAGE, { ...COACH_WAGE }], [BOARD_BONUS, { ...BOARD_BONUS }]];
afterEach(() => SAVED.forEach(([rule, old]) => Object.assign(rule, old)));

const at = (level, seed = 90) => {
  const c = createCareer({ seed, leagueSize: 20 });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][2].id, level);
  return c;
};
const lines = (c, re) => c.saga.chronicle.filter((e) => re.test(e.text)).length;

describe('F-01: Trainerlohn ab der Regionalliga', () => {
  it('mit der ganzen Liste wächst der Lohn bis zur 1. Liga, bis zur Oberliga bleibt er gleich', () => {
    for (const level of [1, 5, 8, 9, 12]) {
      const c = at(level);
      COACH_WAGE.top = 8;
      const old = coachApplicants(c);
      COACH_WAGE.top = 12;
      const neu = coachApplicants(c);
      expect(neu.map((a) => a.name)).toEqual(old.map((a) => a.name));
      const factor = SALARY_BASE[level] / SALARY_BASE[Math.min(8, level)];
      neu.forEach((a, i) => expect(Math.abs(a.salary - old[i].salary * factor)).toBeLessThanOrEqual(factor));
    }
  });
});

describe('F-02: Wimpel', () => {
  it('hängen nur einmal in der Chronik, auch wenn der Keller jedes Jahr wieder voll ist', () => {
    const c = at(1);
    const keep = CLUBLIFE_EVENTS.flohmarkt.options[2];
    for (let s = 1; s <= 3; s++) {
      c.season = s;
      keep.effect(c, {});
    }
    expect(lines(c, /Wimpel|pennants/)).toBe(1);
  });
});

describe('F-03: Chronik beim Vereinswechsel', () => {
  it('geht mit in die früheren Vereine, der neue Verein beginnt von vorn', () => {
    const c = at(1);
    chronicle(c, 'Der Hund hat den Elfmeter gehalten.');
    moveTo(c, ensureLeagues(c)[3][2].id, 3);
    expect(c.pastClubs.at(-1).chronicle.some((e) => /Hund/.test(e.text))).toBe(true);
    expect(lines(c, /Hund/)).toBe(0);
  });
});

describe('F-04: Pachtangebot', () => {
  it('liegt vor, sobald die Restlaufzeit fürs Bauen nicht mehr reicht; wer verlängert, baut ohne Pause weiter', () => {
    const c = at(3);
    platz(c).vertrag = { typ: 'pacht', von: 1, bis: 5, mul: 1 };
    for (let s = 2; s <= 30; s++) {
      c.season = s;
      platzNewSeason(c);
      expect(!!platz(c).angebot).toBe(termLeft(c) < MIN_TERM);
      if (platz(c).angebot) renew(c);
      expect(termLeft(c)).toBeGreaterThanOrEqual(MIN_TERM);
    }
  });
});

describe('F-05: Spielstand wächst nicht endlos', () => {
  const foreign = (season) => ({ kind: 'month', season, round: 4, idx: 1, club: { id: 'x', short: 'X', name: 'X', human: false }, name: 'Wer', avg: 2 });
  it('fremde Auszeichnungen fallen nach einer Saison weg, eigene bleiben; auch in alten Spielständen', () => {
    const c = at(1);
    c.season = 20;
    c.awards = [foreign(3), foreign(19), foreign(20), { ...foreign(3), club: { id: 'me', human: true } }];
    c.coachAwards = [{ kind: 'season', season: 4, human: false }, { kind: 'season', season: 4, human: true }, { kind: 'month', season: 20, human: false }];
    migrateCareer(c);
    expect(c.awards.map((a) => [a.season, a.club.human])).toEqual([[19, false], [20, false], [3, true]]);
    expect(c.coachAwards.map((a) => [a.season, a.human])).toEqual([[4, true], [20, false]]);
  });
  it('alte Sonderhefte behalten Schlagzeile, Texte und Tabelle, verlieren Spielliste und Kader', () => {
    const c = at(1);
    c.season = 30;
    c.reviews = Array.from({ length: 29 }, (_, i) => ({ season: i + 1, headline: 'H', items: [], table: [{}], results: [{}], squad: [{}] }));
    trimReviews(c);
    expect(c.reviews).toHaveLength(29);
    expect(c.reviews.every((r) => r.headline && r.table && r.items)).toBe(true);
    expect(c.reviews.filter((r) => r.results && r.squad).map((r) => r.season)).toEqual([21, 22, 23, 24, 25, 26, 27, 28, 29]);
    expect(FULL_REVIEWS).toBe(10);
  });
});

describe('F-06: Zuschuss vom Vorstand', () => {
  const broke = (cash) => {
    const c = at(9);
    c.difficulty = 'normal';
    c.pressure = 1;
    c.debt = null;
    c.cash = cash;
    return c;
  };
  it('mit Grenze: höchstens so viele mittlere Heimspiele je Saison, danach bleibt das Minus mit Folgen stehen', () => {
    CASH_RULE.cap = 6;
    const most = 6 * homeUnit(9);
    const c = broke(-most + 1000);
    balanceTill(c, true);
    expect(c.cash).toBe(0);
    c.round++;
    c.cash = -5000;
    balanceTill(c, true);
    expect(c.cash).toBe(-4000);
    expect(c.week.chat.at(-1).text).toMatch(/Mehr ist diese Saison nicht drin/); // nicht „ausgeglichen“, es fehlt ja noch etwas
    const trust = board(c).trust;
    weeklyDebt(c);
    expect(board(c).trust).toBe(trust - CASH_RULE.debtTrust);
    expect(c.debt.minusWeeks).toBe(1);
    c.round++;
    balanceTill(c, true); // nichts mehr zu holen: kein Zuschuss, kein zweiter Vertrauensabzug dafür
    expect(c.cash).toBe(-4000);
    c.season++; // neue Saison, neue Kraft
    balanceTill(c, true);
    expect(c.cash).toBe(0);
    weeklyDebt(c);
    expect(c.debt.paid).toBe(4000);
  });
  it('unter der Regionalliga gilt keine Grenze', () => {
    for (const level of [1, 5, 8]) {
      const c = Object.assign(broke(-50 * homeUnit(level)), { level });
      balanceTill(c, true);
      expect(c.cash).toBe(0);
    }
  });
  it('ohne Grenze (aus): wie bisher', () => {
    CASH_RULE.cap = 0;
    const c = broke(-900000);
    balanceTill(c, true);
    expect(c.cash).toBe(0);
  });
});

describe('F-07: Prämien des Vorstands', () => {
  const won = (level) => {
    const c = at(level);
    setSeasonGoal(c);
    c.goal.target = 5;
    c.goal.type = 'erhalt';
    const before = c.cash;
    seasonGoalVerdict(c, 5);
    return c.cash - before;
  };
  it('wachsen mit Schalter ab der Landesliga mit den Zuschauern, darunter bleiben sie gleich', () => {
    BOARD_BONUS.scale = false;
    const old = [3, 5, 9, 12].map(won);
    expect(old).toEqual([90, 150, 270, 360]);
    BOARD_BONUS.scale = true;
    expect([3, 5, 9, 12].map(won)).toEqual([90, 150, Math.round(150 * upperScale(9)), Math.round(150 * upperScale(12))]);
  });
});
