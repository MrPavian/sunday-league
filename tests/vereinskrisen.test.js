// Vereinskrisen und -chancen als kleine Geschichten (career/clubarcs.js, ROADMAP Punkt 43): drei Ketten mit Auftakt und
// Folge-Ereignis drei Wochen später; Text und Ausgang hängen von der ersten Antwort ab.
import { describe, expect, it } from 'vitest';
import { createCareer } from '../src/career/career.js';
import { arcChainDue, CLUB_ARCS } from '../src/career/clubarcs.js';
import { rolledEventIds } from '../src/career/events.js';
import { createRng } from '../src/core/rng.js';

const CHAINS = { arc_sponsor_ausstieg: 'arc_sponsor_folge', arc_platz_sanierung: 'arc_platz_folge', arc_talent_nachbardorf: 'arc_talent_folge' };
function scene() {
  const c = createCareer({ seed: 43 });
  c.round = 2;
  c.sponsors = [{ id: 'baeckerei', name: 'Bäckerei Korn', weekly: 10 }, { id: 'kiosk', name: 'Kiosk Eck', weekly: 4 }];
  return c;
}

describe('Vereinskrisen und -chancen', () => {
  it('alle sechs werden wöchentlich gezogen', () => {
    const ids = rolledEventIds();
    for (const id of Object.keys(CLUB_ARCS)) expect(ids, id).toContain(id);
  });

  for (const [start, follow] of Object.entries(CHAINS)) {
    it(`${start}: jede Antwort startet die Kette (außer „kein Interesse“), drei Wochen später ist ${follow} fällig`, () => {
      CLUB_ARCS[start].options.forEach((opt, i) => {
        const c = scene();
        const ctx = CLUB_ARCS[start].needs(c, createRng(1));
        expect(ctx, start).toBeTruthy();
        expect(CLUB_ARCS[start].text(c, ctx).length).toBeGreaterThan(40);
        const res = opt.effect(c, ctx, createRng(i + 1));
        expect(typeof res).toBe('string');
        expect(CLUB_ARCS[start].needs(c, createRng(1)), 'einmal je Saison').toBe(null);
        const started = !!c.flags?.chain?.[follow];
        if (!started) return; // „Kein Interesse“: Geschichte endet hier
        expect(arcChainDue(c)).toBe(false);
        c.round += 3;
        expect(arcChainDue(c)).toBe(true);
        const fctx = CLUB_ARCS[follow].needs(c, createRng(1));
        expect(fctx.how).toBeTruthy();
        const text = CLUB_ARCS[follow].text(c, fctx);
        expect(text.length).toBeGreaterThan(40);
        for (const [j, o] of CLUB_ARCS[follow].options.entries()) {
          const c2 = structuredClone(c);
          const out = o.effect(c2, fctx, createRng(j + 7));
          expect(typeof out).toBe('string');
          expect(c2.flags.chain[follow], 'Kette beendet').toBeUndefined();
        }
      });
    });
  }

  it('je nach erster Antwort ein anderer Folgetext', () => {
    const texts = new Set(CLUB_ARCS.arc_platz_sanierung.options.map((opt, i) => {
      const c = scene();
      opt.effect(c, {}, createRng(i + 1));
      c.round += 3;
      return CLUB_ARCS.arc_platz_folge.text(c, CLUB_ARCS.arc_platz_folge.needs(c, createRng(1)));
    }));
    expect(texts.size).toBe(3);
  });
});
