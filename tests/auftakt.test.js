// Torwart (Roadmap 74 f, MOTION.alert): Grundstellung, sobald ein Gegner in Schussweite am Ball ist, und Auftaktsprung beim Schuss.
// Nur Darstellung (player/keeper.js ALERT, splitStep; MatchView.js alert).
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { MOTION } from '../src/render/player/motion.js';
import { SPLIT, SPLIT_T, splitStep } from '../src/render/player/keeper.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true });
globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} };
globalThis.window ??= { addEventListener() {} };
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { MatchView } = await import('../src/render/MatchView.js');

const DT = 1 / 60, was = MOTION.alert;
afterEach(() => (MOTION.alert = was));

// Beim Schuss: wie bereit ist der Torwart (0…1); danach: wie hoch geht er, solange er noch nicht zur Parade abspringt?
function shots(on, venue, seed, secs) {
  MOTION.alert = on;
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), ready = [], rise = [];
  let sum = 0;
  for (let i = 0; i < secs * 60; i++) {
    stepMatch(m, undefined, DT);
    view.handleEvents(m);
    const shot = m.events.find((e) => e.type === 'shot'), by = shot && m.players.find((p) => p.id === shot.playerId)?.team;
    m.events.length = 0;
    view.sync(m, DT);
    for (const p of m.players) sum += p.pos.x * 0.7 + p.pos.z;
    for (const p of m.players) {
      if (p.role !== 'gk') continue;
      const md = view.models.get(p.id);
      if (shot && p.team !== by && Math.hypot(p.vel.x, p.vel.z) < 2) ready.push(md.readyK ?? 0);
      if (md.split) rise.push(md.split);
    }
  }
  return { ready, rise, sum };
}

describe('Torwart: Grundstellung und Auftaktsprung', () => {
  it('Auftaktsprung: erst in die Knie, 0,2 s in der Luft, abfedern, ohne Sprung in der Bewegung', () => {
    let last = 0, top = 0, low = 0, air = 0;
    for (let t = 0; t <= SPLIT_T + 0.05; t += DT) {
      const y = splitStep(t);
      expect(Math.abs(y - last)).toBeLessThan(0.02);
      (last = y), (top = Math.max(top, y)), (low = Math.min(low, y)), (air += y > 0.002 ? DT : 0);
    }
    expect(last).toBe(0);
    expect(air).toBeGreaterThan(SPLIT.air - 0.05);
    expect(top - low).toBeGreaterThan(0.04); // Hub des Körpers, gemessen bei echten Torhütern 0,11 ± 0,07 m
    expect(top - low).toBeLessThan(0.18);
  });

  // Zwei Läufe, einzeln gerechnet: Zusammen liegen sie auf langsamen Rechnern zu nah am Zeitlimit.
  let off = null;
  it('Schalter aus: kein Auftaktsprung', () => {
    off = shots(false, 'rasenplatz', 1, 100);
    expect(off.rise).toEqual([]);
  });

  it('steht beim Schuss bereit und hüpft; das Spiel bleibt gleich', () => {
    const on = shots(true, 'rasenplatz', 1, 100), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    expect(on.sum).toBe(off.sum);
    expect(on.ready.length).toBeGreaterThan(3);
    expect(mean(on.ready)).toBeGreaterThan(mean(off.ready) + 0.3);
    expect(Math.max(...on.rise)).toBeGreaterThan(0.03);
    expect(Math.min(...on.rise)).toBeLessThan(-0.03);
  });
});
