// Vereinsrekorde zum Jagen (career/records.js, ROADMAP Punkt 39): Meldung, sobald einer fällt; Museum zeigt sie.
import { describe, expect, it } from 'vitest';
import { createCareer, humanClub } from '../src/career/career.js';
import { museum } from '../src/career/museum.js';
import { matchRecords } from '../src/career/records.js';

const input = { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'coachOnly' };
const career = () => createCareer({ seed: 39, coach: input });
// Ein Spiel wie in career.js: erst Rekorde prüfen, dann in c.meetings eintragen.
const play = (c, gf, ga) => {
  const news = matchRecords(c, gf, ga, 'FC Test');
  (c.meetings[c.clubs[1].id] ??= []).push({ season: c.season, gf, ga });
  return news;
};

describe('Vereinsrekorde', () => {
  it('Siegserie: gemeldet einmal, sobald sie den Rekord bricht (ab 4); eine Niederlage beendet sie', () => {
    const c = career();
    c.meetings = {};
    const news = [];
    for (let i = 0; i < 6; i++) news.push(...play(c, 2, 1));
    expect(news.filter((t) => /Siege in Folge|wins in a row/.test(t))).toHaveLength(1);
    expect(c.records.bestWinRun.n).toBe(6);
    play(c, 0, 1);
    expect(c.records.winRun).toBe(0);
    expect(c.records.unbeaten).toBe(0);
    expect(museum(c).records.some((r) => /Siegserie|winning run/.test(r.label))).toBe(true);
  });

  it('höchster Sieg: erst gemeldet, wenn es schon einen Sieg gab, er übertroffen wird und mindestens drei Tore Unterschied hat; nur einmal', () => {
    const c = career();
    c.meetings = {};
    const big = (gf, ga) => play(c, gf, ga).some((t) => /höchste Sieg|biggest win/.test(t));
    expect(big(1, 0)).toBe(false);
    expect(big(2, 0)).toBe(false);
    expect(big(2, 0)).toBe(false);
    expect(big(5, 1)).toBe(true);
    expect(big(5, 1)).toBe(false);
  });

  it('Saisontore: neuer Rekord eines anderen Spielers wird gemeldet (ab 8 Toren), landet in der Wochenmeldung', () => {
    const c = career();
    c.meetings = {};
    const [a, b] = humanClub(c).squad;
    c.players[a].goals = 9;
    matchRecords(c, 1, 0, 'FC Test'); // Grundstand: a hält den Rekord, ohne Meldung
    c.pendingNews = [];
    c.players[b].goals = 10;
    const news = matchRecords(c, 1, 0, 'FC Test');
    expect(news.some((t) => /Saisontore|goals this season/.test(t))).toBe(true);
    expect(c.pendingNews).toEqual(expect.arrayContaining(news));
  });
});
