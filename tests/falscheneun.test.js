// Falsche Neun (falsenine.js, Schalter FALSE_NINE) und Wirkung der Befehle je Platzgröße (commands.js ORDER_EFFECT_BY).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FALSE_NINE } from '../src/sim/falsenine.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { ORDER_GROUPS, orderFits, setOrder } from '../src/sim/plan.js';
import { attackDir } from '../src/sim/players.js';
import { detectSituations } from '../src/sim/situations.js';
import { ORDER_EFFECT, ORDER_EFFECT_BY, orderEffect, ORDERS } from '../src/sim/commands.js';

const was = FALSE_NINE.on;
beforeEach(() => { FALSE_NINE.on = true; });
afterEach(() => { FALSE_NINE.on = was; });

describe('Falsche Neun', () => {
  it('den Befehl gibt es ab 9 gegen 9, aus = überall', () => {
    expect([5, 7, 9, 11].map((f) => orderFits(f, 'shape', 'stuermer_fallen'))).toEqual([false, false, true, true]);
    expect(setOrder(createMatch({ seed: 1, pitch: PITCHES.rasenplatz, human: false }), 0, 'shape', 'stuermer_fallen')).toBe(false);
    FALSE_NINE.on = false;
    expect(orderFits(7, 'shape', 'stuermer_fallen')).toBe(true);
  });

  it('der Co-Trainer schlägt nur vor, was es auf dem Platz gibt', () => {
    // Protokoll einer Mannschaft, deren Spitze vorn allein hängt (situations.js STRIKER_ISOLATED)
    const values = (pitch) => {
      const m = createMatch({ seed: 1, pitch: PITCHES[pitch], human: false });
      m.log = {
        poss: Array.from({ length: 6 }, () => ({ t: m.time, team: 0 })), passes: [], turnovers: [],
        samples: Array.from({ length: 30 }, () => ({ t: m.time, poss: 0, fwdGap: [0.6, 0.2], line: [0, 0], stam: [1, 1] })),
      };
      return detectSituations(m, 0).find((s) => s.type === 'STRIKER_ISOLATED').options.map((o) => o.value);
    };
    expect(values('rasenplatz')).toEqual(['aufruecken', 'kombi']);
    expect(values('sportplatz')).toEqual(['aufruecken', 'kombi', 'stuermer_fallen']);
  });

  it('eine Spitze kommt hinter den Ball, die andere bleibt an der letzten Linie', () => {
    // Gemessen (Sportplatz, 6 Spiele): Neun 5,6 m vor → 3,2 m hinter dem Ball; zweite Spitze 5,6 m vor der letzten Linie, ohne Schalter 13 m.
    let nine = 0, gap = 0, n = 0;
    for (const seed of [701, 702, 703]) {
      const m = createMatch({ seed, pitch: PITCHES.sportplatz, human: false });
      setOrder(m, 0, 'shape', 'stuermer_fallen');
      const [a, b] = m.players.filter((p) => p.team === 0 && p.role === 'fwd').sort((p, q) => Math.abs(p.home.z) - Math.abs(q.home.z) || q.attrs.passing - p.attrs.passing);
      for (let i = 0; i < 60 * 180; i++) {
        stepMatch(m, undefined, 1 / 60);
        m.events.length = 0;
        const s = attackDir(m, 0);
        if (i % 60 || m.phase !== 'play' || m.log?.cur?.team !== 0 || !m.defLine || m.ball.pos.x * s < -m.pitch.halfLength / 3) continue;
        nine += (a.pos.x - m.ball.pos.x) * s;
        gap += (m.defLine[1] - b.pos.x) * s;
        n++;
      }
    }
    expect(n).toBeGreaterThan(60);
    expect(nine / n).toBeLessThan(1);
    expect(gap / n).toBeLessThan(10);
  });
});

describe('Wirkung der Befehle je Platzgröße', () => {
  it('nur echte Befehle, die es dort gibt, nur bekannte Größen, Richtung ±1', () => {
    for (const [format, table] of Object.entries(ORDER_EFFECT_BY)) {
      for (const [key, e] of Object.entries(table)) {
        const [group, value] = key.split(':');
        expect(ORDERS[key], key).toBeTruthy();
        expect(ORDER_GROUPS).toContain(group);
        expect(orderFits(Number(format), group, value), `${key} auf ${format}`).toBe(true);
        for (const [k, v] of Object.entries(e)) {
          expect(['goals', 'against', 'shots', 'oppShots', 'poss', 'tire']).toContain(k);
          expect([1, -1]).toContain(v);
        }
      }
    }
  });

  it('jeder Platz zeigt seine eigenen Werte: „Tempo raus“ kostet klein Schüsse, groß nicht', () => {
    const dirs = (format) => Object.fromEntries(orderEffect('tempo:ruhig', format).map((x) => [x.id, x.dir]));
    expect(dirs(5).shots).toBe(-1);
    expect(dirs(4)).toEqual(dirs(5));
    expect(dirs(11)).toEqual(ORDER_EFFECT['tempo:ruhig']);
    expect(orderEffect('tempo:ruhig')).toEqual(orderEffect('tempo:ruhig', 11));
  });
});
