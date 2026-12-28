// Betreuerstab an der Trainerbank (ROADMAP 17): Ämter Masseur, Zeugwart und Mannschaftsarzt (career/) und ihre Plätze im Spiel (render/bench.js, crowd.js).
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, humanClub, migrateCareer, playerOf, prepareMatch } from '../src/career/career.js';
import { hireTeam, TEAM_FROM, teamInjuryWeeksMul, teamSalary } from '../src/career/coachteam.js';
import { EVENTS, weeklyMood } from '../src/career/events.js';
import { endCareer } from '../src/career/injuries.js';
import { appointStaff, benchCrew, EHRENAMT_MONTH, holderOf, holders, outsideCandidate, releaseStaff, squadCandidates } from '../src/career/staff.js';
import { masseurInjuryMul, ZEUGWART_MOOD } from '../src/career/youth.js';
import { benchSeats } from '../src/render/bench.js';
import { buildCrowd, crowdRow } from '../src/render/crowd.js';
import { crewAt, CREW_ORDER, crewsOf } from '../src/sim/benchcrew.js';
import { BUND_PITCHES, PITCHES } from '../src/sim/pitch.js';

beforeAll(() => {
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, set fillStyle(v) {} }) }) };
});
const deps = (c) => ({ playerOf, squad: humanClub(c).squad });
const roles = (l) => l.map((p) => p.role);

describe('Betreuerstab: Ämter', () => {
  it('Masseur und Zeugwart: aus dem Kader umsonst, per Aushang für die Ehrenamtspauschale; jeder nur ein Amt', () => {
    const c = createCareer({ seed: 5 });
    const [a] = squadCandidates(c, 'masseur', deps(c));
    expect(appointStaff(c, 'masseur', { idx: a.idx }, deps(c))).toBe(true);
    expect(holders(c).has(a.idx)).toBe(true);
    expect(squadCandidates(c, 'zeugwart', deps(c)).some((x) => x.idx === a.idx)).toBe(false);
    c.cash = 1000;
    expect(outsideCandidate(c, 'zeugwart').fee).toBe(EHRENAMT_MONTH);
    expect(appointStaff(c, 'zeugwart', 'outside', deps(c))).toBe(true);
    expect(holderOf(c, 'zeugwart')).toMatchObject({ outside: true, fee: EHRENAMT_MONTH });
    expect(releaseStaff(c, 'zeugwart')).toBe(true);
    expect(holderOf(c, 'zeugwart')).toBe(null);
  });

  it('Wirkung: weniger Verletzungen, bessere Stimmung, kein Waschunfall; der Arzt verkürzt die Ausfallzeit', () => {
    const c = createCareer({ seed: 5 });
    expect(masseurInjuryMul(c)).toBe(1);
    c.staff.masseur = { idx: null, name: 'Kim Test' };
    expect(masseurInjuryMul(c)).toBe(0.95);
    expect(EVENTS.trikots_eingelaufen.needs(c)).toBeTruthy();
    const mood = () => ((c.mood = 0), weeklyMood(c), c.mood);
    for (const i of humanClub(c).squad) playerOf(c, i).traits = [];
    const before = mood();
    c.staff.zeugwart = { idx: null, name: 'Uli Test' };
    expect(mood() - before).toBeCloseTo(ZEUGWART_MOOD, 6);
    expect(EVENTS.trikots_eingelaufen.needs(c)).toBeFalsy();
    c.level = 10;
    c.cash = 1e6;
    const w = teamInjuryWeeksMul(c);
    expect(hireTeam(c, 'arzt', 1)).toBe(true);
    expect(teamInjuryWeeksMul(c) / w).toBeCloseTo(1 - 0.1 * c.coachTeam.arzt.quality, 6);
    expect(teamSalary(10, 'arzt', 0.5)).toBe(1880); // 1875 € (hergeleitet, coachteam.js), auf 10 € gerundet
  });

  it('wer nach dem Karriereende „Betreuer“ wird, ist Zeugwart; alte Stände mit Betreuer bekommen das Amt nachgetragen', () => {
    const c = createCareer({ seed: 5 });
    const idx = humanClub(c).squad.find((i) => i !== c.coach?.idx);
    const name = playerOf(c, idx).name;
    expect(endCareer(c, idx, 'betreuer')).toBe('Betreuer und Zeugwart');
    expect(c.staff.zeugwart).toMatchObject({ idx, name });
    const old = createCareer({ seed: 5 });
    old.flags.betreuer = 'Horst Alt';
    const loaded = migrateCareer(JSON.parse(JSON.stringify(old)));
    expect(loaded.staff.zeugwart).toEqual({ idx: null, name: 'Horst Alt' });
    expect(loaded.flags.betreuer).toBeUndefined();
  });
});

describe('Betreuerstab: Trainerbank', () => {
  it('im eigenen Spiel sitzt, wer angestellt ist und nicht gerade mitspielt; der Gegner nach der Liga', () => {
    const c = createCareer({ seed: 5 });
    expect(benchCrew(c, { playerOf })).toEqual([]);
    c.staff.zeugwart = { idx: null, name: 'Uli Test' };
    const mine = currentFixtures(c).find((f) => [f.home, f.away].includes(humanClub(c).id));
    const p = prepareMatch(c, mine, { duration: 60 });
    const at = p.match.players.find((q) => q.team === 0 && q.poolIndex !== c.coach?.idx).poolIndex;
    expect(roles(p.match.benchCrew[0])).toEqual(['zeugwart']);
    expect(p.match.benchCrew[1]).toEqual(crewAt(c.level));
    c.staff.cotrainer = { idx: at, name: 'Co', playing: true };
    expect(roles(benchCrew(c, { playerOf }))).toEqual(['cotrainer', 'zeugwart']);
    expect(roles(benchCrew(c, { playerOf, playing: new Set([at]) }))).toEqual(['zeugwart']);
  });

  it('je höher die Liga, desto mehr Leute; ohne Karriere nach der Platzgröße', () => {
    for (let l = 2; l <= 12; l++) expect(crewAt(l).length).toBeGreaterThanOrEqual(crewAt(l - 1).length);
    expect(crewAt(1)).toEqual([]);
    expect(crewAt(12).length).toBe(7);
    expect(crewsOf({ pitch: PITCHES.grossfeld })[0].length).toBeGreaterThan(crewsOf({ pitch: PITCHES.rasenplatz })[0].length);
  });

  it('Plätze nur, wo eine Trainerbank steht; jede Mannschaft auf ihrer Seite, außerhalb des Feldes, niemand im anderen', () => {
    for (const id of ['hinterhof', 'parkplatz', 'park', 'halle']) expect(benchSeats(PITCHES[id]), id).toEqual([]);
    for (const pitch of [PITCHES.rasenplatz, PITCHES.ascheplatz, PITCHES.sportplatz, PITCHES.grossfeld, ...Object.values(BUND_PITCHES)]) {
      const seats = benchSeats(pitch);
      // Platz für alle, die es dort geben kann: im 11 gegen 11 sieben und der Trainer, darunter nur die drei Ehrenämter.
      for (const team of [0, 1]) expect(seats.filter((s) => s.team === team && !s.coach).length, pitch.id).toBeGreaterThanOrEqual(pitch.format >= 11 ? CREW_ORDER.length : crewAt(TEAM_FROM - 1).length);
      for (const s of seats) {
        expect(Math.sign(s.x)).toBe(s.team ? 1 : -1);
        expect(Math.abs(s.z)).toBeGreaterThan(pitch.halfWidth + 1);
        for (const o of seats) if (o !== s) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThan(0.5);
      }
    }
  });

  it('gehört nicht zum Publikum: immer da, besetzte Plätze sichtbar, leere nicht, kein zusätzliches Mesh', () => {
    const pitch = PITCHES.grossfeld;
    const root = new THREE.Group();
    for (const o of crowdRow(3, { x0: -20, x1: 20, z: -40, n: 20 })) root.add(o);
    const crowd = buildCrowd(root, 'grossfeld', undefined, benchSeats(pitch));
    const crew = [{ role: 'arzt', name: 'Dr. Test' }];
    const match = { crowd: 5, homeTeam: 0, pitch, teams: [{ kit: { shirt: 0xc0392b } }, { kit: { shirt: 0x2c4f8a } }], benchCrew: [crew, []], events: [], score: [0, 0], players: [], ball: { pos: { x: 0, z: 0 } } };
    crowd.setMatch(match);
    let meshes = 0;
    root.traverse((o) => o.isMesh && meshes++);
    expect(meshes).toBe(2);
    expect(crowd.stats.shown).toBe(5);
    expect(crowd.shown).toBe(crowd.crew + 5);
    const seen = crowd.slots.slice(0, crowd.crew).filter((s, i) => crowd.scale[i] > 0);
    expect(seen.map((s) => [s.team, s.person.role])).toEqual([[0, 'trainer'], [0, 'arzt'], [1, 'trainer']]);
    // Spielertrainer auf dem Platz: draußen steht niemand.
    match.playerCoach = { team: 0, idx: 7 };
    match.players = [{ team: 0, poolIndex: 7 }];
    crowd.update(1);
    expect(crowd.scale[0]).toBe(0);
  });
});
