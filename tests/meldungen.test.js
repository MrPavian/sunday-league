// Einblendungen zum Nachlesen (ui/Hud.js, Barrierefreiheit ROADMAP 58): Die Spielinfo zeigt die letzten 12 mit Minute.
import { describe, expect, it } from 'vitest';
import { Hud } from '../src/ui/Hud.js';

function fakeHud(match) {
  const el = { textContent: '', hidden: true, classList: { toggle() {} } };
  const h = Object.create(Hud.prototype);
  Object.assign(h, { $: () => el, toastTimer: 0, toastPriority: 0, match, history: [] });
  return h;
}

describe('Meldungen zum Nachlesen', () => {
  it('jede Einblendung mit Minute, gleiche direkt hintereinander nur einmal, höchstens 12', () => {
    const match = { time: 0, duration: 600, half: 1, halves: 2 };
    const h = fakeHud(match);
    h.toast('Tor!');
    h.toastTimer = 0;
    h.toast('Tor!');
    expect(h.history).toHaveLength(1);
    expect(typeof h.history[0].minute).toBe('number');
    for (let i = 0; i < 20; i++) {
      h.toastTimer = 0;
      match.time = 10 + i * 20;
      h.toast(`Meldung ${i}`);
    }
    expect(h.history).toHaveLength(12);
    expect(h.history.at(-1).text).toBe('Meldung 19');
    expect(h.history.at(-1).minute).toBeGreaterThan(h.history[0].minute);
  });

  it('eine verdrängte Einblendung (wichtigere läuft) landet nicht im Verlauf', () => {
    const h = fakeHud({ time: 0, duration: 600, half: 1, halves: 2 });
    h.toast('Wichtig', 3, 5);
    h.toast('Unwichtig', 2, 1);
    expect(h.history.map((x) => x.text)).toEqual(['Wichtig']);
  });
});
