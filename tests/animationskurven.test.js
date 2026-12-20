// Animationskurven (ROADMAP 59) und Trainer bei Großchancen (ROADMAP 57): nur Darstellung.
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { Hud } from '../src/ui/Hud.js';
import { COACH_CHANCES, coachCue } from '../src/render/coaches.js';

function fakeHud() {
  const cls = new Set();
  const el = { textContent: '', hidden: true, classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), has: (c) => cls.has(c) } };
  const h = Object.create(Hud.prototype);
  Object.assign(h, { $: () => el, toastTimer: 0, toastPriority: 0, match: null, history: [] });
  return { h, el, cls };
}

describe('Animationskurven der Meldungen', () => {
  it('Kurven nach easings.net als Tokens, Meldung erscheint mit ease-out, Tor mit „back“', () => {
    const ds = readFileSync('src/ds.css', 'utf8');
    expect(ds).toContain('--ease-out: cubic-bezier(0.33, 1, 0.68, 1)');
    expect(ds).toContain('--ease-in: cubic-bezier(0.32, 0, 0.67, 0)');
    expect(ds).toContain('--ease-back: cubic-bezier(0.34, 1.56, 0.64, 1)');
    const { h, cls } = fakeHud();
    h.toast('Ton aus', 1, 1);
    expect([...cls].sort()).toEqual(['pop']);
    h.toastTimer = 0;
    h.toast('TOR!', 3, 5);
    expect(cls.has('big')).toBe(true);
  });

  it('Verschwinden: erst Ausblend-Kurve, dann versteckt; neue Meldung bricht das ab', () => {
    vi.useFakeTimers();
    try {
      const { h, el, cls } = fakeHud();
      h.toast('A', 1, 1);
      h.hideToast();
      expect(cls.has('out')).toBe(true);
      expect(el.hidden).toBe(false);
      vi.advanceTimersByTime(200);
      expect(el.hidden).toBe(true);
      h.toast('B', 1, 1);
      h.hideToast();
      h.toast('C', 1, 1);
      vi.advanceTimersByTime(200);
      expect(el.hidden).toBe(false);
      expect(el.textContent).toBe('C');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Trainer reagieren auf Großchancen', () => {
  const teamOf = (id) => (id < 10 ? 0 : 1);
  it('Pfosten: Hände an den Kopf beim Trainer des Schützen, der andere bleibt ruhig', () => {
    expect(coachCue(0, { type: 'post' }, teamOf, 0, 0).gesture).toBe('haende');
    expect(coachCue(1, { type: 'bar' }, teamOf, 0, 0)).toBeNull();
  });
  it('Parade: Faust beim Trainer des Torwarts, Hände an den Kopf beim Schützen-Trainer', () => {
    expect(coachCue(1, { type: 'save', playerId: 11 }, teamOf, 0, 0).gesture).toBe('geballt');
    expect(coachCue(0, { type: 'save', playerId: 11 }, teamOf, 0, 0).gesture).toBe('haende');
    expect(coachCue(0, { type: 'save', playerId: 11 }, teamOf, 0, null)).toBeNull();
  });
  it('Tor schlägt die Chancen-Geste (Vorrang), Schalter aus: keine Geste', () => {
    expect(coachCue(0, { type: 'goal', team: 0 }, teamOf).prio).toBeGreaterThan(coachCue(0, { type: 'post' }, teamOf, 0, 0).prio);
    COACH_CHANCES.on = false;
    try {
      expect(coachCue(0, { type: 'post' }, teamOf, 0, 0)).toBeNull();
    } finally {
      COACH_CHANCES.on = true;
    }
  });
});
