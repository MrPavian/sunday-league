// Abschlag aus der Hand (render/player/release.js, Roadmap 74 f): Er beginnt vorher, der Fuß trifft den fallenden Ball genau dann, wenn er losfliegt.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { MOTION } from '../src/render/player/motion.js';
import { dropTime, KICKS, planRelease } from '../src/render/player/release.js';

const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true });
globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} };
globalThis.window ??= { addEventListener() {} };
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { MatchView } = await import('../src/render/MatchView.js');

const DT = 1 / 60, was = MOTION.hands;
afterEach(() => (MOTION.hands = was));

// Ein Spiel in der Ansicht: je Abschlag Abstand Fuß – Ball im letzten Bild vor der Freigabe und größter Weg des gezeigten Balls je Bild (m).
function play(on) {
  MOTION.hands = on;
  const m = createMatch({ seed: 3, pitch: PITCHES.park, human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), log = [], kicks = [];
  let before = null, seen = null, open = null;
  for (let i = 0; i < 60 * 60; i++) {
    stepMatch(m, undefined, DT);
    log.push(m.ball.pos.x, m.ball.pos.y, m.ball.pos.z);
    view.handleEvents(m);
    m.events.length = 0;
    view.sync(m, DT);
    const ball = view.ball.getWorldPosition(new THREE.Vector3()), r = m.keeperRelease;
    if (r && r.time !== seen) {
      seen = r.time;
      if (r.lofted) kicks.push((open = { led: !!before.kind.get(r.id), foot: before.foot.get(r.id), way: 0, i }));
    }
    if (open && i - open.i < 20) open.way = Math.max(open.way, ball.distanceTo(before.ball) / Math.max(0.1, Math.hypot(m.ball.vel.x, m.ball.vel.y, m.ball.vel.z) * DT));
    before = { ball, foot: new Map(), kind: new Map() };
    for (const p of m.players) {
      if (p.role !== 'gk') continue;
      const md = view.models.get(p.id);
      md.group.updateMatrixWorld(true);
      before.kind.set(p.id, md.release?.kind);
      before.foot.set(p.id, Math.min(...['L', 'R'].map((s) => md.bones[`foot${s}`].localToWorld(new THREE.Vector3(0, -0.04, 0.09)).distanceTo(ball))));
    }
  }
  return { log, kicks };
}

describe('Abschlag aus der Hand', () => {
  it('der Fuß ist am Ball, wenn er losfliegt, und der Ball springt nicht mehr; das Spiel bleibt gleich', () => {
    const off = play(false), on = play(true), led = on.kicks.filter((k) => k.led);
    expect(on.log).toEqual(off.log);
    expect(led.length).toBeGreaterThan(1);
    for (const k of led) (expect(k.foot).toBeLessThan(0.3), expect(k.way).toBeLessThan(1.5));
    expect(Math.max(...off.kicks.map((k) => k.way))).toBeGreaterThan(2);
  });

  it('jede Art fällt so lange, wie ein Ball wirklich fällt; ohne vollen Vorlauf beginnt er nicht', () => {
    for (const K of Object.values(KICKS)) expect(dropTime(K)).toBeGreaterThan(0.25), expect(dropTime(K)).toBeLessThan(0.55);
    const see = (left, R = null) => planRelease(R, { plan: { left, mate: null }, since: 9, lofted: false, gap: 0, hash: 0, foot: 1 });
    expect(see(2)).toBeNull();
    expect(see(0.1)).toBeNull();
    const R = see(RELEASE_AT);
    expect(R.kind).toBe('volley');
    expect(see(RELEASE_AT - DT, R)).toBe(R);
    expect(see(1.5, R)).toBeNull(); // Gegner kommt näher: abgebrochen
  });
});
const RELEASE_AT = 0.22 + dropTime(KICKS.volley);
