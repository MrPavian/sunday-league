// Torwart in Bereitschaft (render/player/stride.js GUARD, Roadmap 74 f): kleine Schritte statt über den Rasen zu gleiten. Nur Darstellung.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { MOTION } from '../src/render/player/motion.js';

const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true });
globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} };
globalThis.window ??= { addEventListener() {} };
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { MatchView } = await import('../src/render/MatchView.js');
const { animatePlayer, createPlayerModel } = await import('../src/render/PlayerModel.js');

const DT = 1 / 60, was = MOTION.keeper;
afterEach(() => (MOTION.keeper = was));

// Ein Spiel in der Ansicht: Wie oft gleiten beide Füße des bereiten Torwarts (Tempo 0,3 bis 2 m/s) mit mehr als 0,25 m/s, wie tief steht er?
function play(on) {
  MOTION.keeper = on;
  const m = createMatch({ seed: 1, pitch: PITCHES.park, human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), last = new Map();
  const log = [], slide = [], deep = [], was = new Set();
  let stiff = 0, free = 0;
  for (let i = 0; i < 45 * 60; i++) {
    stepMatch(m, undefined, DT);
    log.push(m.ball.pos.x, m.ball.pos.z);
    view.handleEvents(m);
    m.events.length = 0;
    view.sync(m, DT);
    for (const p of m.players) {
      if (p.role !== 'gk') continue;
      const md = view.models.get(p.id), v = Math.hypot(p.vel.x, p.vel.z), old = last.get(p.id);
      if (md.readyK > 0.7) was.add(p.id);
      else if (was.has(p.id)) (stiff += md.readyK > 0 && md.readyK < 0.01), (free += md.readyK === 0);
      md.group.updateMatrixWorld(true);
      const f = ['L', 'R'].map((s) => md.bones[`foot${s}`].getWorldPosition(new THREE.Vector3()));
      last.set(p.id, { i, f });
      if (old?.i !== i - 1 || !(md.readyK > 0.7) || p.state !== 'normal' || md.save?.up || m.ball.holder === p.id) continue;
      deep.push(md.rest.hips[1] - md.bones.hips.position.y);
      if (v > 0.3 && v < 2) slide.push(Math.min(...f.map((x, k) => Math.hypot(x.x - old.f[k].x, x.z - old.f[k].z))) / DT > 0.25);
    }
  }
  return { log, stiff, free, n: slide.length, share: slide.filter(Boolean).length / slide.length, deep: deep.reduce((a, b) => a + b, 0) / deep.length };
}

describe('Torwart in Bereitschaft', () => {
  it('ein Fuß steht, statt dass beide gleiten; er bleibt so tief wie bisher, das Spiel bleibt gleich', () => {
    const off = play(false), on = play(true);
    expect(on.log).toEqual(off.log);
    expect(off.n).toBeGreaterThan(60);
    expect(off.share).toBeGreaterThan(0.8);
    expect(on.share).toBeLessThan(0.35);
    expect(on.deep).toBeGreaterThan(off.deep - 0.05);
    // Danach klingt die Haltung ganz aus: Ein winziger Rest hielt die Beine sonst für den Rest des Spiels steif.
    expect(off.stiff).toBe(0);
    expect(off.free).toBeGreaterThan(300);
  });

  it('macht er sich im Stand breit, setzt er beide Füße nach außen und danach wieder zurück', () => {
    MOTION.keeper = true;
    const m = createPlayerModel({ skin: 0xe0b090, hair: 0x3a2a1a, height: 1, belly: 0 }, { shirt: 1, shorts: 1, socks: 1, pattern: 'uni' }, { keeper: true });
    const stand = (o) => {
      for (let i = 0; i < 45; i++) animatePlayer(m, { dt: DT, speed: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', ...o });
      m.mesh.updateMatrixWorld(true);
      const [l, r] = ['L', 'R'].map((s) => m.bones[`foot${s}`].getWorldPosition(new THREE.Vector3()));
      return Math.hypot(l.x - r.x, l.z - r.z);
    };
    const ready = stand({ ready: 1 }), wide = stand({ ready: 1, wide: 1 }), back = stand({ ready: 1 });
    expect(wide).toBeGreaterThan(ready + 0.15);
    expect(Math.abs(back - ready)).toBeLessThan(0.11);
  });
});
