// Abspiel aus dem Spiel heraus (render/player/strike.js, Roadmap 74 d): Die Figur holt sichtbar aus, der Fuß trifft den gezeigten Ball, der Ball holt
// seine echte Bahn ein. Nur Darstellung.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { BALL_RADIUS } from '../src/sim/ball.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { MOTION } from '../src/render/player/motion.js';
import { startStrike, stepStrike, STRIKE, toHit } from '../src/render/player/strike.js';

const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true });
globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} };
globalThis.window ??= { addEventListener() {} };
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { MatchView } = await import('../src/render/MatchView.js');
const { Sound } = await import('../src/audio/Sound.js');

const DT = 1 / 60, on = MOTION.strike;
afterEach(() => (MOTION.strike = on));
const player = (yaw, surf = 'spann') => ({ facing: { x: Math.sin(yaw), z: Math.cos(yaw) }, vel: { x: 0, z: 0 }, kickSurf: surf });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Ein Spiel in der Ansicht: je Abspiel der kleinste Abstand Fuß–gezeigter Ball, dazu der Rückstand des gezeigten Balls 0,5 s danach (nur wenn ihn
// bis dahin niemand weitergespielt hat: Dann holt er schon das nächste Abspiel ein, in 6 Spielen bis 1,4 m, sonst 0).
function play(strike, seed = 1, secs = 40) {
  MOTION.strike = strike;
  const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  const kicks = [], lag = [], log = [], was = new Map();
  view.handleEvents(m);
  m.events.length = 0;
  for (let i = 0; i < secs * 60; i++) {
    stepMatch(m, undefined, DT);
    log.push(m.ball.pos.x, m.ball.pos.z);
    view.handleEvents(m);
    m.events.length = 0;
    view.sync(m, DT);
    view.ball.getWorldPosition(P);
    for (const p of m.players) {
      const md = view.models.get(p.id);
      if (p.kickAnim > (was.get(p.id) ?? 0) + 0.05 && p.state === 'normal' && p.role !== 'gk' && p.kickSurf && p.kickSurf !== 'hacke' && !md.runup && m.ball.pos.y < 0.4) kicks.push({ i, id: p.id, md, gap: 9 });
      was.set(p.id, p.kickAnim);
    }
    for (const k of kicks) {
      if (i - k.i === 30 && !kicks.some((q) => q.i > k.i)) lag.push(Math.hypot(P.x - m.ball.pos.x, P.z - m.ball.pos.z));
      if (i - k.i > 9 || k.gone) continue;
      k.gone = m.ball.lastTouch !== k.id;
      k.md.group.updateMatrixWorld(true);
      const foot = k.md.bones[k.md.kickSide > 0 ? 'footR' : 'footL'];
      foot.localToWorld(A.set(0, -0.035, -0.085));
      foot.localToWorld(B.set(0, -0.035, 0.21)).sub(A);
      P.y = Math.max(BALL_RADIUS, P.y);
      const u = Math.max(0, Math.min(1, P.clone().sub(A).dot(B) / B.lengthSq()));
      k.gap = Math.min(k.gap, Math.max(0, A.addScaledVector(B, u).distanceTo(P) - BALL_RADIUS - 0.05));
    }
  }
  return { gaps: kicks.filter((k) => !k.gone).map((k) => k.gap), lag, log };
}

describe('Abspiel', () => {
  it('holt aus, trifft nach back + swing und gibt den Ball im Bild danach frei', () => {
    const S = startStrike(player(0), { x: 0.1, y: BALL_RADIUS, z: 0.5 }, 0, 1, 0, 0, 0);
    let t = 0, prep = 0;
    while (!S.hit) {
      stepStrike(S, 0, 0, DT), (t += DT);
      expect(S.prep).toBeGreaterThan(prep);
      prep = S.prep;
      expect(S.out).toBe(false);
    }
    expect(prep).toBe(2);
    expect(t).toBeLessThan(STRIKE.back + STRIKE.swing + DT);
    expect(toHit(S)).toBe(0);
    expect(S.bz).toBeGreaterThanOrEqual(STRIKE.far[0]);
    expect(stepStrike(S, 0, 0, DT).out).toBe(true);
    const ready = startStrike(player(0), { x: 0.1, y: BALL_RADIUS, z: 0.5 }, 1, 1, 0, 0, 0); // schon ausgeholt: nur noch der Schwung
    expect(toHit(ready)).toBeCloseTo(STRIKE.swing, 5);
  });

  it('hohe und zu weit entfernte Bälle bleiben wie bisher', () => {
    expect(startStrike(player(0), { x: 0, y: STRIKE.high + 0.1, z: 0.5 }, 0, 1, 0, 0, 0)).toBeNull();
    expect(startStrike(player(0), { x: 0, y: 0.1, z: 2 }, 0, 1, 0, 0, 0)).toBeNull();
  });

  it('dreht sich gleichmäßig zum Ziel, höchstens um STRIKE.turn; der Ball dreht sich vor dem Körper mit', () => {
    for (const aim of [-3, -1.5, -0.4, 0.4, 1.5, 3]) {
      const S = startStrike(player(aim), { x: 0, y: BALL_RADIUS, z: 0.5 }, 0, 1, 0, 0, 0);
      let last = 0;
      while (!S.hit) {
        stepStrike(S, 0, 0, DT);
        expect(Math.abs(S.yaw - last)).toBeLessThan(STRIKE.turn / 3);
        last = S.yaw;
        expect(S.bx * Math.sin(S.yaw) + S.bz * Math.cos(S.yaw)).toBeGreaterThan(0.4); // nie durch die Beine
      }
      expect(Math.abs(S.yaw)).toBeLessThanOrEqual(STRIKE.turn);
      expect(Math.abs(wrap(aim - S.yaw))).toBeLessThan(Math.abs(aim) + 0.01);
    }
  });

  it('hat ihn schon ein anderer, ist der Ball sofort frei', () => {
    const S = startStrike(player(0), { x: 0, y: BALL_RADIUS, z: 0.5 }, 0, 1, 0, 0, 0);
    stepStrike(S, 0, 0, DT);
    expect(stepStrike(S, 0, 0, DT, true).out).toBe(true);
  });

  // Dasselbe Spiel mit Schalter aus und an, auf zwei Tests verteilt (je rund 4 s).
  const runs = {}, run = (strike) => (runs[strike] ??= play(strike)), near = (r) => r.gaps.filter((g) => g < 0.06).length / r.gaps.length;
  it('im Spiel: Der Fuß ist am gezeigten Ball', () => {
    expect(run(true).gaps.length).toBeGreaterThan(8);
    expect(near(run(true))).toBeGreaterThan(0.8);
  });
  it('ohne Schalter trifft er seltener; nach einer halben Sekunde rollt der Ball auf der echten Bahn, die Simulation bleibt gleich', () => {
    const a = run(false), b = run(true);
    expect(b.log).toEqual(a.log);
    expect(near(b)).toBeGreaterThan(near(a) + 0.2);
    expect(Math.max(...b.lag)).toBeLessThan(Math.max(...a.lag) + 0.05);
  });

  // Browserprüfung 2026-12-28: Abspiel ohne vorgemerkten Fuß (kein Ausholen gesehen, Simulation nennt keinen) brach die Anzeige ab.
  it('ohne vorgemerkten Fuß nimmt er den, der zum Ball passt', () => {
    MOTION.strike = true;
    const m = createMatch({ seed: 3, pitch: PITCHES.park, human: false, aiCoach: false }), view = new MatchView(new THREE.Scene(), m);
    for (let i = 0; i < 30; i++) stepMatch(m, undefined, DT), view.handleEvents(m), (m.events.length = 0), view.sync(m, DT);
    const p = m.players.find((q) => q.role !== 'gk' && q.state === 'normal'), md = view.models.get(p.id), x = p.pos.x, z = p.pos.z;
    for (const side of [1, -1]) {
      Object.assign(p, { kickSide: undefined, kickSurf: 'spann', acro: null });
      Object.assign(md, { kickOn: false, strike: null, runup: null, inSince: null, footPref: 1 });
      md.clock.kickAnim = 0.3;
      view.ball.position.set(x + p.facing.x * 0.3 + p.facing.z * 0.5 * side, view.ball.position.y, z + p.facing.z * 0.3 - p.facing.x * 0.5 * side); // 0,5 m neben ihm
      view.played = p.id;
      view.strike(p, md, m, x, z, DT);
      expect(md.strike).toBeTruthy();
      expect(md.kickSide).toBe(side);
    }
  });
  it('der Schuss klingt erst beim Treffer', () => {
    const s = new Sound(), at = [];
    s.ctx = { currentTime: 5 };
    s.out = () => ({});
    s.tone = (...a) => at.push(a[6]);
    s.noise = (...a) => at.push(a[6]);
    MOTION.strike = false;
    s.kick(0.5);
    MOTION.strike = true;
    s.kick(0.5);
    expect(at).toEqual([5, 5, 5 + STRIKE.sound, 5 + STRIKE.sound]);
    expect(STRIKE.sound).toBeGreaterThanOrEqual(STRIKE.swing);
    expect(STRIKE.sound).toBeLessThanOrEqual(STRIKE.back + STRIKE.swing);
  });
});
