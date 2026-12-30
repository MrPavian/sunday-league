// Beste Szenen nach dem Abpfiff (sim/bestscenes.js, playBest in sim/highlights.js, ROADMAP 65).
import { describe, expect, it } from 'vitest';
import { BEST, createBestScenes } from '../src/sim/bestscenes.js';
import { enableManager } from '../src/sim/coach.js';
import { createDirector } from '../src/sim/highlights.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { STEP } from '../src/sim/replay.js';

const seconds = (s) => Math.round(s / STEP);
const at = (t, more = {}) => ({ n: seconds(t), from: { n: seconds(t - 5) }, ...more });
const goalAt = (t) => at(t, { goal: true });
const chanceAt = (t, xg) => at(t, { goal: false, xg });

describe('Auswahl', () => {
  it('Tore zuerst, dazu die besten Chancen, jeweils in der Reihenfolge des Spiels', () => {
    const b = createBestScenes();
    for (const s of [chanceAt(20, 0.2), goalAt(60), chanceAt(100, 0.5), chanceAt(140, 0.3), chanceAt(180, 0.4), goalAt(220)]) b.add(s);
    expect(b.list().map((s) => (s.goal ? 'Tor' : s.xg))).toEqual(['Tor', 'Tor', 0.5, 0.3, 0.4]);
  });
  it('keine Szene doppelt: Chance direkt vor dem Tor und dichte Chancen fallen zusammen', () => {
    const b = createBestScenes();
    for (const s of [chanceAt(58, 0.6), goalAt(60), chanceAt(100, 0.2), chanceAt(103, 0.5), chanceAt(105, 0.3)]) b.add(s);
    expect(b.list().map((s) => s.n)).toEqual([seconds(60), seconds(103)]);
  });
  it('bleibt klein: nie mehr als max Szenen, Tore gehen vor', () => {
    const b = createBestScenes();
    for (let i = 1; i <= 5; i++) b.add(chanceAt(i * 20, 0.2 + i / 100));
    for (let i = 6; i <= 20; i++) b.add(goalAt(i * 20));
    expect(b.list().length).toBe(BEST.max);
    expect(b.list().every((s) => s.goal)).toBe(true);
  });
  it('ein Eingriff beendet die Szene davor', () => {
    const b = createBestScenes();
    b.add(goalAt(60));
    b.cut(seconds(60.5));
    expect(b.list()[0].to).toBe(seconds(60.5));
  });
});

describe('Ansehen nach dem Abpfiff', () => {
  const finish = (pitch, seed, input = () => undefined, opts = {}) => {
    const m = enableManager(createMatch({ seed, pitch: PITCHES[pitch], incidents: true, ...opts }));
    const d = createDirector(m);
    for (let i = 0; m.phase !== 'ended'; i++) d.next(input(i)).events.length = 0;
    return { m, d };
  };
  const state = (m) => JSON.stringify([m.score, m.stats, m.time, m.rng.state(), m.log]);
  // Spielt alle Szenen ab; je Szene: { scene, goals, score am Ende }.
  const play = (d) => {
    const out = [];
    for (let clip = null; d.state === 'replay'; ) {
      if (d.clip !== clip) out.push({ scene: (clip = d.clip).scene, i: clip.i, n: clip.n, goals: 0 });
      const r = d.nextReplay();
      if (!r) continue;
      const o = out.at(-1);
      o.goals += r.events.filter((e) => e.type === 'goal').length;
      o.score = [...r.score];
      expect(r.phase).not.toBe('ended');
      r.events.length = 0;
    }
    return out;
  };

  // Parkplatz 3 statt 9 (Aufstellen lineup.js): In 9 fallen jetzt zwei Tore in 5 s, die zweite Szene zeigt dann beide.
  for (const [pitch, seed] of [['parkplatz', 3], ['grossfeld', 5]])
    it(`${pitch}: jedes Tor genau so, wie es fiel, und das Spiel bleibt unverändert`, () => {
      const plain = enableManager(createMatch({ seed, pitch: PITCHES[pitch], incidents: true }));
      while (plain.phase !== 'ended') {
        stepMatch(plain, undefined, STEP);
        plain.events.length = 0;
      }
      const { m, d } = finish(pitch, seed);
      expect(state(m)).toBe(state(plain));
      const before = state(m);
      expect(d.playBest()).toBe(true);
      const seen = play(d);
      expect(seen.map((x) => [x.i, x.n])).toEqual(seen.map((x, i) => [i + 1, d.bestCount()]));
      const goals = seen.filter((x) => x.scene.goal);
      expect(goals.length).toBe(Math.min(BEST.max, m.score[0] + m.score[1]));
      expect(seen.length).toBeGreaterThan(0);
      for (const x of seen) {
        expect(x.goals).toBe(x.scene.goal ? 1 : 0);
        if (x.scene.goal) expect(x.score).toEqual(x.scene.score);
      }
      expect([d.state, d.shown === m, d.clip]).toEqual(['live', true, null]);
      expect(state(m)).toBe(before);
      expect(d.playBest()).toBe(true); // geht auch ein zweites Mal
    }, 120000);

  it('auch wenn der Trainer ständig reinruft, zeigt jede Torszene das echte Tor', () => {
    const { d } = finish('parkplatz', 9, (i) => (i % 400 === 399 ? { shout: (i / 400) % 4 | 0 } : undefined));
    expect(d.playBest()).toBe(true);
    for (const x of play(d)) {
      if (x.scene.goal) expect(x.score).toEqual(x.scene.score);
      expect(x.goals).toBe(x.scene.goal ? 1 : 0);
    }
  }, 120000);

  it('überspringen: eine Szene oder alle; vor dem Abpfiff und ohne Szenen passiert nichts', () => {
    const { d } = finish('parkplatz', 9);
    d.playBest();
    expect(d.bestCount()).toBeGreaterThan(2);
    d.skip();
    expect([d.state, d.clip.i]).toEqual(['replay', 2]);
    d.skip(true);
    expect([d.state, d.clip]).toEqual(['live', null]);
    const m = createMatch({ seed: 1, pitch: PITCHES.park });
    const early = createDirector(m);
    expect(early.playBest()).toBe(false);
    m.phase = 'ended';
    expect([early.bestCount(), early.playBest(), early.state, early.clip]).toEqual([0, false, 'live', null]);
  }, 60000);
});
