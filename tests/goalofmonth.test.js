// Tor des Monats im Kreisblatt (career/goalofmonth.js, ROADMAP 65): Auswahl, Takt, Größe im Spielstand, alte Stände.
import { describe, expect, it } from 'vitest';
import { MONTH } from '../src/career/awards.js';
import { createCareer, currentFixtures, finishRound, humanClub, loadCareer, prepareMatch, recordResult, saveCareer, simulateSync } from '../src/career/career.js';
import { goalOfMonth, goalText, nextSeason, noteGoals } from '../src/career/goalofmonth.js';
import { homeScreens } from '../src/ui/clubhouse/home.js';

const memoryStorage = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = String(v)), removeItem: (k) => delete data[k] };
};
const paper = (c) => homeScreens.roundResults.call({ career: c, results: currentFixtures(c), miniTable: () => '' });

// Erfundenes Spiel mit einem Tor je Eintrag: { xg, x: Abstand zum Tor, … }.
function match(shots, { away = false, teams = ['Eigene', 'Gäste'] } = {}) {
  const players = [{ id: 'a', name: 'Rudi Test', team: 0 }, { id: 'b', name: 'Kalle Probe', team: 1 }];
  return {
    humanIsAway: away,
    match: {
      pitch: { id: 'park', halfLength: 30 }, duration: 600, half: 1, players, bench: [[], []], sentOff: [],
      teams: teams.map((name) => ({ name, short: name, kit: { shirt: 0xff0000 } })),
      stats: { goals: shots.map((s, i) => ({ team: s.team ?? 0, scorerId: s.scorerId ?? (s.team ? 'b' : 'a'), ownGoal: false, time: 11 + i * 20 })) },
      chances: { shots: shots.map((s, i) => ({ team: s.team ?? 0, id: s.team ? 'b' : 'a', name: s.team ? 'Kalle Probe' : 'Rudi Test', dir: 1, t: 10 + i * 20, xg: s.xg, head: false, penalty: !!s.penalty, result: s.result ?? 'goal', from: { x: 30 - s.x, z: 0 }, assist: null, players: [] })) },
    },
  };
}

describe('Tor des Monats', () => {
  it('nimmt das schönste Tor; Elfmeter, vergebene Chancen und Tore anderer Schützen zählen nicht', () => {
    const c = createCareer({ seed: 3 });
    noteGoals(c, match([{ xg: 0.3, x: 8 }, { xg: 0.1, x: 20 }, { xg: 0.2, x: 9 }]));
    expect(c.goalMonth).toMatchObject({ dist: 20, res: [2, 0], xg: 0.1, round: 0 });
    noteGoals(c, match([{ xg: 0.01, x: 28, penalty: true }, { xg: 0.01, x: 28, result: 'saved' }, { xg: 0.01, x: 28, scorerId: 'b' }]));
    expect(c.goalMonth.dist).toBe(20);
    noteGoals(c, match([{ xg: 0.05, x: 25, team: 1 }], { away: true })); // Team 0 ist der eigene Verein und spielt auswärts
    expect(c.goalMonth).toMatchObject({ dist: 25, res: [1, 0], team: 1 });
  });

  it('alter Spielstand und Spiele ohne Szenenliste: nichts zu wählen, kein Fehler', () => {
    const c = createCareer({ seed: 3 });
    delete c.goalMonth;
    const old = match([]);
    delete old.match.chances;
    noteGoals(c, old);
    c.round = MONTH - 1;
    expect(goalOfMonth(c)).toBe(null);
    expect(paper(c.fixtures[c.round].reduce((x, f) => ((f.result = { home: 0, away: 0 }), x), c))).not.toContain('goal-month');
    nextSeason(c);
    expect(c.goalMonth).toBeUndefined();
  });

  it('alle vier Spieltage im Kreisblatt und in der Gruppe, danach beginnt der neue Monat', () => {
    const c = createCareer({ seed: 7 });
    const news = () => c.week.chat.filter((x) => /Tor des Monats/.test(x.text));
    for (let r = 0; r < MONTH + 1; r++) {
      let best = null;
      for (const f of currentFixtures(c)) {
        const p = prepareMatch(c, f, { duration: 60 });
        simulateSync(p);
        recordResult(c, f, p);
        best = c.goalMonth ?? best;
      }
      const due = r === MONTH - 1;
      expect(paper(c).includes('goal-month')).toBe(due);
      if (due) {
        expect(JSON.stringify(best).length).toBeLessThan(900); // Spielstand klein halten
        const storage = memoryStorage();
        saveCareer(c, storage);
        expect(loadCareer(storage).goalMonth).toEqual(best);
        expect(paper(c)).toContain('<svg');
        expect(paper(c)).toContain(best.name);
        expect(goalText(best)).toContain(best.res.join(':'));
        expect(best.own).toBe(best.clubs[best.team] === humanClub(c).short);
      }
      finishRound(c);
      expect(news().length).toBe(due ? 1 : 0);
      if (due) expect(c.goalMonth).toBeUndefined();
    }
  }, 120000);
});
