// Gemessene Wirkung der Befehle im Taktik-Blatt (commands.js ORDER_EFFECT, docs/FIS-2.0-45-ANGRIFF-2.md Abschnitte 14–21).
import { describe, expect, it } from 'vitest';
import { ORDER_EFFECT, ORDERS, orderEffect, orderEffectText } from '../src/sim/commands.js';

describe('Befehlswirkung im Taktik-Blatt', () => {
  it('nur echte Befehle, nur bekannte Größen, Richtung ±1', () => {
    for (const [key, e] of Object.entries(ORDER_EFFECT)) {
      expect(ORDERS[key], key).toBeTruthy();
      for (const [k, v] of Object.entries(e)) {
        expect(['goals', 'against', 'shots', 'oppShots', 'poss', 'tire']).toContain(k);
        expect([1, -1]).toContain(v);
      }
    }
  });

  it('Hoch pressen: mehr Tore und Schüsse, kostet Kraft', () => {
    const list = orderEffect('press:hoch');
    expect(list.map((x) => [x.id, x.dir, x.good])).toEqual([['goals', 1, true], ['shots', 1, true], ['tire', 1, false]]);
    expect(orderEffectText('press:hoch')).toMatch(/↑.*↑.*↑/);
  });

  it('gemessen ohne Wirkung zeigt „kaum messbar“, nicht gemessen zeigt nichts', () => {
    expect(orderEffect('route:kombi')).toEqual([]);
    expect(orderEffectText('route:kombi')).not.toBe('');
    expect(orderEffect('side:left')).toBe(null);
    expect(orderEffectText('side:left')).toBe('');
  });
});
