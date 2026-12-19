// Mannschaftsfoto jede Saison (ROADMAP Punkt 40): Zum Saisonende merkt sich der Verein Foto und Abschlusstabelle; das Museum
// zeigt die Fotowand, ein Tipp die Tabelle von damals.
import { describe, expect, it } from 'vitest';
import { createCareer, finishRound, humanClub, nextSeason, prepareMatch, recordResult, seasonOver, simulateSync } from '../src/career/career.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

describe('Fotowand', () => {
  it('nach einer Saison: Foto in den Vereinsfarben, Tabelle mit eigenem Platz, im Museum zu sehen', () => {
    const c = createCareer({ seed: 40 });
    const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
    h.career = c;
    expect(h.tab_museum()).not.toContain('data-testid="photo-wall"');
    while (!seasonOver(c)) {
      for (const f of c.fixtures[c.round]) {
        const prepared = prepareMatch(c, f, { duration: 40 });
        simulateSync(prepared);
        recordResult(c, f, prepared);
      }
      finishRound(c);
    }
    const kit = humanClub(c).kit.shirt;
    nextSeason(c);
    const last = c.history.at(-1);
    expect(last.photo.shirt).toBe(kit);
    expect(last.table).toHaveLength(6);
    expect(last.table.findIndex((r) => r.me) + 1).toBe(last.pos);
    const html = h.tab_museum();
    expect(html).toContain('data-testid="photo-wall"');
    expect(html).toContain('class="cs-teamphoto"');
    expect(html).toContain('class="photo-table"');
  }, 120000);
});
