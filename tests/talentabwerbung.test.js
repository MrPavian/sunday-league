// Ein Talent wird hochgezogen, während die Abwerbung noch offen ist (events.js resolveEvent, academy.js abwerbung).
// Vorher verlor ein Spieler im Kader seinen Datensatz, und keine Woche ließ sich mehr abschließen.
import { describe, expect, it } from 'vitest';
import { ACADEMY_EVENTS } from '../src/career/academy.js';
import { createCareer, humanClub, migrateCareer, startWeek } from '../src/career/career.js';
import { resolveEvent } from '../src/career/events.js';
import { promoteProspect } from '../src/career/youth.js';

const offer = (club) => {
  const c = createCareer({ seed: 31 });
  const p = c.youth.prospects[0];
  const def = ACADEMY_EVENTS.abwerbung;
  const ctx = { p, club: club ? c.clubs.find((x) => !x.human).id : null };
  c.week.event = { id: 'abwerbung', ctx, members: [], text: def.text(c, ctx), options: def.options.map(() => ''), choice: null };
  return { c, p, n: def.options.length };
};

describe('Abwerbung eines Talents', () => {
  it('hochgezogen, bevor geantwortet wurde: die Sache ist erledigt, der Spieler bleibt ganz', () => {
    for (const club of [false, true]) {
      for (let choice = 0; choice < offer(club).n; choice++) {
        // Der Ausgang einer Antwort hängt am Spieltag.
        for (let round = 0; round < 12; round++) {
          const { c, p } = offer(club);
          expect(promoteProspect(c, p, 99)).toBe(true);
          c.round = round;
          expect(resolveEvent(c, choice)).toMatch(/Hat sich erledigt/);
          expect(c.players[p]).toBeTruthy();
          expect(c.clubs.filter((x) => x.squad.includes(p))).toHaveLength(1);
        }
      }
    }
  });

  it('noch in der A-Jugend: die Abwerbung wirkt wie bisher', () => {
    const { c, p, n } = offer(false);
    const results = new Set();
    for (let choice = 0; choice < n; choice++) {
      const k = structuredClone(c);
      results.add(resolveEvent(k, choice));
      expect(k.youth.prospects.includes(p)).toBe(!!k.players[p]);
    }
    expect([...results].join()).not.toMatch(/Hat sich erledigt/);
  });

  it('ein Spielstand mit fehlendem Datensatz lässt sich laden und weiterspielen', () => {
    const c = createCareer({ seed: 32 });
    const idx = humanClub(c).squad.find((i) => i !== c.coach?.idx);
    delete c.players[idx];
    const k = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(k.players[idx]).toBeTruthy();
    expect(() => startWeek(k)).not.toThrow();
  });

  it('fehlt einem Verein der ganze Kader, lässt sich der Stand trotzdem einlesen (Hauptmenü bietet „Fortsetzen“ an)', () => {
    const c = JSON.parse(JSON.stringify(createCareer({ seed: 33 })));
    c.clubs.find((x) => !x.human).squad = null;
    expect(() => migrateCareer(c)).not.toThrow();
  });
});
