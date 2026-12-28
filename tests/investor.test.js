// Retortenclub und Fans der Rivalen (src/career/investor.js, ROADMAP Abschnitt 3).
import { afterEach, describe, expect, it } from 'vitest';
import { clubById, createCareer, humanClub, humanFixture, playerOf } from '../src/career/career.js';
import { eventView, resolveEvent } from '../src/career/events.js';
import { INVESTOR, nextSeason, RIVAL_EVENTS } from '../src/career/investor.js';
import { addRivalry, RIVAL, rivalPoints } from '../src/career/rivals.js';
import { setLang } from '../src/core/i18n.js';

afterEach(() => setLang('de'));
const strength = (c, club) => [...club.squad].map((i) => playerOf(c, i).rating).sort((a, b) => b - a).slice(0, 7).reduce((s, x) => s + x, 0) / 7;
// Spielstand in der Kreisklasse, bei dem in diesem Sommer ein Geldgeber einsteigt.
const rich = () => {
  for (let seed = 1; seed < 200; seed++) {
    const c = createCareer({ seed });
    c.level = 2;
    c.season = 2;
    c.pendingNews = [];
    const before = Object.fromEntries(c.clubs.map((k) => [k.id, strength(c, k)]));
    nextSeason(c);
    if (c.investor) return { c, before };
  }
  throw new Error('kein Geldgeber gefunden');
};

describe('Retortenclub', () => {
  it('kommt etwa in jeder achten Saison, nie in der Freizeitliga und nie in den Profiligen', () => {
    let n = 0;
    const c = createCareer({ seed: 3 });
    for (let seed = 1; seed <= 600; seed++) {
      for (const level of [1, 2, 9]) {
        const d = structuredClone(c);
        Object.assign(d, { seed, level, season: 2 });
        nextSeason(d);
        if (level === 2) n += !!d.investor;
        else expect(d.investor).toBeUndefined();
      }
    }
    expect(n / 600).toBeGreaterThan(INVESTOR.chance - 0.04);
    expect(n / 600).toBeLessThan(INVESTOR.chance + 0.04);
  });

  it('kauft ein, wird stärker und unbeliebt; nach dem Ausstieg sind die Teuren weg', () => {
    const { c, before } = rich();
    const club = clubById(c, c.investor.id);
    expect(club.human).toBeFalsy();
    const strong = strength(c, club);
    expect(strong).toBeGreaterThan(before[club.id]);
    for (const k of c.clubs) if (k !== club) expect(strength(c, k)).toBe(before[k.id]); // sonst ändert sich nichts
    expect(rivalPoints(c, club.id)).toBe(INVESTOR.dislike);
    expect(c.pendingNews.some((t) => t.includes(club.name))).toBe(true);
    const size = club.squad.length;
    while (c.investor) {
      c.season++;
      nextSeason(c);
      expect(c.season).toBeLessThan(12);
    }
    expect(strength(c, club)).toBeLessThan(strong);
    expect(club.squad).toHaveLength(size);
    const all = c.clubs.flatMap((k) => k.squad);
    expect(new Set(all).size).toBe(all.length); // niemand spielt bei zwei Vereinen
    for (const idx of all) expect(c.players[idx]).toBeTruthy();
    expect(club.squad.filter((i) => playerOf(c, i).position === 'gk').length).toBeGreaterThan(0);
  });

  it('endet, wenn der Verein aufsteigt oder man ihn selbst übernimmt', () => {
    const { c } = rich();
    const away = structuredClone(c);
    away.clubs = away.clubs.filter((k) => k.id !== away.investor.id);
    away.season++;
    nextSeason(away);
    expect(away.investor).toBeUndefined();
    expect(away.pendingNews.at(-1)).toContain('anderen Liga');
    c.clubs.find((k) => k.human).human = false;
    clubById(c, c.investor.id).human = true;
    c.season++;
    nextSeason(c);
    expect(c.investor).toBeUndefined();
  });
});

describe('Das Vereinsschild', () => {
  it('nur vor dem Spiel gegen einen Rivalen, einmal je Saison, nicht in den Profiligen; beide Sprachen', () => {
    const def = RIVAL_EVENTS.rivalen_schild;
    const base = createCareer({ seed: 31 });
    const f = humanFixture(base);
    const opp = f.home === humanClub(base).id ? f.away : f.home;
    expect(def.needs(base)).toBe(null);
    addRivalry(base, opp, RIVAL + 1, 'Test.');
    expect(def.needs(base)).toEqual({ id: opp });
    expect(def.needs({ ...base, level: 10 })).toBe(null);
    for (const lang of ['de', 'en']) {
      setLang(lang);
      for (const choice of [0, 1, 2]) {
        for (let seed = 1; seed <= 8; seed++) {
          const c = structuredClone(base);
          c.seed = seed;
          const pts = rivalPoints(c, opp);
          c.week.event = { id: 'rivalen_schild', ctx: { id: opp }, members: [], text: '', options: [], choice: null, result: null };
          expect(eventView(c, c.week.event).text).toContain(clubById(c, opp).name);
          expect(resolveEvent(c, choice)).not.toMatch(/undefined|NaN|\$\{/);
          expect(def.needs(c)).toBe(null);
          expect(Math.sign(rivalPoints(c, opp) - pts)).toBe([-1, 1, 0][choice]);
        }
      }
    }
  });
});
