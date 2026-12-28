import { describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, currentLineup, finishRound, humanClub, migrateCareer, nextSeason, playerOf, prepareMatch, recordResult, seasonOver, simulateSync } from '../src/career/career.js';
import { board } from '../src/career/pressure.js';
import { takeOver } from '../src/career/clubchange.js';
import { DIFFICULTIES, setDifficulty } from '../src/career/difficulty.js';
import { legacy } from '../src/career/legacy.js';
import { isPresident } from '../src/career/personal.js';
import { appointCoach, canHire, coachApplicants, firstHire, vacant } from '../src/career/president.js';
import { CLUB_STEPS, startTutorial } from '../src/ui/Tutorial.js';

const input = (mode) => ({ first: 'Uwe', last: 'Brandt', age: 48, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode });
const start = (seed, mode = 'president') => createCareer({ seed, coach: input(mode) });
// Kurze Spiele: Geprüft wird der Ablauf der Karriere, nicht das Spiel.
function playWeek(c) {
  for (const f of currentFixtures(c)) {
    const p = prepareMatch(c, f, { duration: 20 });
    simulateSync(p);
    recordResult(c, f, p);
  }
  finishRound(c);
  return migrateCareer(JSON.parse(JSON.stringify(c)));
}

describe('Karriere als Präsident beginnen (ROADMAP 78)', () => {
  it('sitzt vom ersten Tag an im Präsidium, ohne Trainer, ohne Figur im Kader und ohne alte Ära', () => {
    const c = start(21);
    expect(isPresident(c)).toBe(true);
    expect(vacant(c) && firstHire(c)).toBe(true);
    expect(humanClub(c).squad).not.toContain(c.coach.idx);
    expect(playerOf(c, c.coach.idx).name).toBe('Uwe Brandt');
    expect(legacy(c).eras).toEqual([]);
    for (const mode of ['player', 'coachOnly']) expect(isPresident(start(21, mode))).toBe(false);
  });

  it('die Startkasse reicht in jedem Schwierigkeitsgrad für jeden Bewerber, die erste Einstellung kostet kein Handgeld', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const d of DIFFICULTIES) {
        const c = start(seed);
        setDifficulty(c, d);
        for (const cand of coachApplicants(c)) expect(canHire(c, cand)).toBe(true);
      }
    }
    const c = start(22), cash = c.cash;
    expect(appointCoach(c, coachApplicants(c)[0]).ok).toBe(true);
    expect(c.cash).toBe(cash);
  });

  it('der erste Trainer beendet keine Ära: keine Meldung „Ende einer Ära“, danach ist er ein gewöhnlicher Ersatz', () => {
    const c = start(23);
    const cand = coachApplicants(c)[1];
    appointCoach(c, cand);
    expect(c.hired.name).toBe(cand.name);
    expect(firstHire(c)).toBe(false);
    expect(legacy(c).eras).toEqual([]);
    expect(c.pendingNews.at(-1)).toContain('Präsident Uwe Brandt');
    expect(JSON.stringify([c.saga, c.pendingNews])).not.toMatch(/Ende einer Ära|gibt die Linie ab/);
    expect(humanClub(c).tactic.style).toBe(cand.style);
  });

  it('eine ganze Saison mit Speichern und Laden, danach die nächste: immer noch Präsident', () => {
    let c = start(24);
    appointCoach(c, coachApplicants(c)[0]);
    while (!seasonOver(c)) {
      expect(currentLineup(c).lineup).not.toContain(c.coach.idx);
      c = playWeek(c);
    }
    nextSeason(c);
    expect(c.season).toBe(2);
    expect(isPresident(c)).toBe(true);
    expect(humanClub(c).squad).not.toContain(c.coach.idx);
  });

  it('abgewählt: Wer als Präsident begonnen hat, wird es auch beim neuen Verein', () => {
    const c = start(25);
    appointCoach(c, coachApplicants(c)[0]);
    const neu = c.clubs.find((x) => !x.human);
    board(c).fired = { season: 1, round: 0, reason: 'president', from: humanClub(c).id, offers: [neu.id], away: [] };
    expect(takeOver(c, neu.id)).toBe(true);
    expect(humanClub(c).id).toBe(neu.id);
    expect(isPresident(c) && vacant(c)).toBe(true);
    for (const cand of coachApplicants(c)) expect(canHire(c, cand)).toBe(true);
  });

  it('die Einführung erklärt die Rolle: keine Hinweise für die Seitenlinie', () => {
    const c = start(26);
    startTutorial(c);
    expect(c.tutorial.match).toBe('done');
    expect(CLUB_STEPS(c).find((s) => s.id === 'go').text).toContain('Tribüne');
    expect(CLUB_STEPS(start(26, 'coachOnly')).find((s) => s.id === 'go').text).toContain('Seitenlinie');
  });
});
