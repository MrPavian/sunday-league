// Zwischen den Szenen (Roadmap 74 h, render/quiet.js): kleine Bewegungen weit weg vom Ball, je nach Wetter und Kraft, nur Darstellung.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { MatchView } from '../src/render/MatchView.js';
import { MOTION } from '../src/render/player/motion.js';
import { animatePlayer } from '../src/render/player/animate.js';
import { createPlayerModel } from '../src/render/player/model.js';
import { createQuiet, final, HABITS, QUIET, result, wishes } from '../src/render/quiet.js';

const dt = 1 / 60, was = MOTION.quiet;
beforeAll(() => {
  const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 64 : k === 'data' ? new Uint8ClampedArray(4 * 64 * 64) : el()), apply: () => el(), set: () => true });
  vi.stubGlobal('document', { createElement: () => el() });
});
afterEach(() => void (MOTION.quiet = was));
const start = (seed) => createMatch({ seed, pitch: PITCHES.grossfeld, human: false, aiCoach: false, level: 9 });

describe('Zwischen den Szenen (Roadmap 74 h)', () => {
  it('weit weg vom Ball, nie am Ball, beim Schuss oder im Sprint; die meisten Bewegungen werden fertig', () => {
    const m = start(3), q = createQuiet(), now = new Map(), log = [];
    let done = 0, count = 0;
    for (let i = 0; i < 180 * 60; i++) {
      stepMatch(m, undefined, dt);
      q.feed(m);
      m.events.length = 0;
      for (const p of m.players) {
        const g = q.of(p.id), a = now.get(p.id);
        if (g) {
          expect(p.state).toBe('normal');
          expect(m.ball.holder === p.id || p.kickAnim > 0).toBe(false);
          expect(Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z)).toBeGreaterThan(QUIET.near);
          expect(Math.hypot(p.vel.x, p.vel.z)).toBeLessThan(HABITS[g].still ? 1.01 : QUIET.fast);
        }
        if (g && a?.g !== g) count++, now.set(p.id, { g, i }), log.push(`${i} ${p.id} ${g}`);
        else if (!g && a) (done += (i - a.i) * dt > HABITS[a.g].last - 0.05), now.delete(p.id);
      }
    }
    const rate = count / (3 * m.players.length);
    expect(rate).toBeGreaterThan(0.5); // Spielwert: rund eine je Spieler und Minute
    expect(rate).toBeLessThan(1.5);
    expect(done / count).toBeGreaterThan(0.6);
    // Gleiches Spiel, gleiche Bewegungen.
    const m2 = start(3), q2 = createQuiet(), log2 = [], g2 = new Map();
    for (let i = 0; i < 60 * 60; i++) {
      stepMatch(m2, undefined, dt);
      q2.feed(m2);
      m2.events.length = 0;
      for (const p of m2.players) {
        const g = q2.of(p.id);
        if (g && g2.get(p.id) !== g) log2.push(`${i} ${p.id} ${g}`);
        g2.set(p.id, g);
      }
    }
    expect(log2.length).toBeGreaterThan(5);
    expect(log.slice(0, log2.length)).toEqual(log2);
  });

  it('Hitze: Schweiß und Luft ans Trikot; Frost: Hände reiben; ausgepumpt: Hände auf die Knie, frisch nie', () => {
    const p = { role: 'mid', traits: [], stamina: 1 }, w = (o, id, month = 9) => wishes({ ...p, ...o }, { weatherId: id, month });
    expect(w({}, 'hitze', 7).schweiss).toBeGreaterThan(3 * w({}, 'sonne').schweiss);
    expect(w({}, 'hitze', 7).zupfen).toBeGreaterThan(3 * w({}, 'sonne').zupfen);
    expect(w({}, 'frost', 1).reiben).toBeGreaterThan(w({}, 'frost', 1).trikot);
    expect(w({}, 'sonne').reiben).toBe(0);
    expect(w({}, 'sonne').puste).toBe(0);
    expect(w({ stamina: 0.25 }, 'sonne').puste).toBeGreaterThan(3);
    expect(w({ stamina: 0.25, traits: ['raucher'] }, 'sonne').puste).toBeGreaterThan(w({ stamina: 0.25 }, 'sonne').puste);
  });

  it('Abpfiff: Sieger jubeln, Verlierer nicht; Hinspiel und Elfmeterschießen zählen', () => {
    const all = (won) => new Set(Array.from({ length: 200 }, (_, i) => final(won, i / 200, { traits: [] })));
    expect(all(1).has('jubel') && !all(1).has('sad') && !all(1).has('haende')).toBe(true);
    expect(all(-1).has('sad') && !all(-1).has('jubel') && !all(-1).has('klatschen')).toBe(true);
    expect(all(0).has('jubel') || all(0).has('sad')).toBe(false);
    expect(final(-1, 0, { traits: ['meckerer'] })).toBe('abwinken');
    expect([0, 1].map((t) => result({ score: [2, 1] }, t))).toEqual([1, -1]);
    expect([0, 1].map((t) => result({ score: [2, 1], aggregate: [0, 1] }, t))).toEqual([0, 0]);
    expect([0, 1].map((t) => result({ score: [1, 1], shootout: { done: true, kicks: [[true], [false]] } }, t))).toEqual([1, -1]);
    const m = start(3), q = createQuiet();
    q.feed(m);
    (m.phase = 'ended'), (m.score = [3, 0]);
    for (let i = 0; i < 60; i++) q.feed(m);
    const of = (t) => m.players.filter((p) => p.team === t).map((p) => q.of(p.id));
    expect(of(0)).toContain('jubel');
    expect(of(1)).not.toContain('jubel');
  });

  it('die Hände sind da, wo sie hingehören, und beim Bücken bleiben die Füße stehen', () => {
    const at = (gesture, t, bone, x, y, z, side = 'R') => {
      const m = createPlayerModel(start(1).players[2].look, { shirt: 1, shorts: 2, socks: 3 }, { textured: false }), v = () => new THREE.Vector3(), step = (g) => animatePlayer(m, { speed: 0, dt, state: 'normal', gesture: g });
      for (let i = 0; i < 60; i++) step(null);
      const foot = (s) => (m.group.updateMatrixWorld(true), m.bones[`foot${s}`].getWorldPosition(v())), before = { L: foot('L'), R: foot('R') };
      let slip = 0;
      for (let i = 0; i < t * 60; i++) {
        step(gesture);
        for (const s of ['L', 'R']) slip = Math.max(slip, foot(s).distanceTo(before[s]));
      }
      const hand = m.bones[`lowerArm${side}`].localToWorld(v().set(0, -0.25, 0)), to = m.bones[bone].localToWorld(v().set(x, y, z));
      return { off: hand.distanceTo(to), slip };
    };
    for (const [g, ...rest] of [['stutzen', 0.4, 'lowerLegR', 0.06, -0.24, 0.09], ['stutzen', 1.6, 'lowerLegL', -0.06, -0.06, 0.1, 'L'], ['puste', 1, 'lowerLegR', 0.02, 0.02, 0.1]]) {
      const r = at(g, ...rest);
      expect(r.off).toBeLessThan(0.16);
      expect(r.slip).toBeLessThan(0.05);
    }
    expect(at('schweiss', 1.1, 'head', 0.18, 0.27, 0.12).off).toBeLessThan(0.08);
    expect(at('nacken', 1, 'head', 0.17, 0, 0).off).toBeLessThan(0.12);
  });

  it('im Bild zu sehen, das Spiel bleibt gleich', () => {
    const play = (on) => {
      MOTION.quiet = on;
      const m = start(3), view = new MatchView(new THREE.Scene(), m), names = new Set();
      view.handleEvents(m);
      for (let i = 0; i < 50 * 60; i++) {
        stepMatch(m, undefined, dt);
        view.handleEvents(m);
        m.events.length = 0;
        view.sync(m, dt);
        for (const p of m.players) if (view.models.get(p.id).gestName in HABITS) names.add(view.models.get(p.id).gestName);
      }
      return { names, end: JSON.stringify([m.time, m.score, m.ball.pos, m.players.map((p) => [p.pos, p.vel, p.facing])]) };
    };
    const a = play(true), b = play(false);
    expect(a.end).toBe(b.end);
    expect(a.names.size).toBeGreaterThan(2);
    expect(b.names.has('trikot') || b.names.has('nacken')).toBe(false);
  });
});
