// Gesten im laufenden Spiel (Roadmap 74 g, render/talk.js): so oft wie bei der WM 2022, je nach Typ, nur Darstellung.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { MatchView } from '../src/render/MatchView.js';
import { MOTION } from '../src/render/player/motion.js';
import { createTalk, LAST, manner } from '../src/render/talk.js';

const dt = 1 / 60, was = MOTION.talk;
beforeAll(() => {
  const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 64 : k === 'data' ? new Uint8ClampedArray(4 * 64 * 64) : el()), apply: () => el(), set: () => true });
  vi.stubGlobal('document', { createElement: () => el() });
});
afterEach(() => void (MOTION.talk = was));
const hash = (i) => (Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(i + 7, 0x85ebca6b)) >>> 0;
const start = (seed, pitch = 'sportplatz') => createMatch({ seed, pitch: PITCHES[pitch], human: false, aiCoach: false, level: 9 });
const KIND = { deuten: 'tactic', call: 'tactic', raus: 'tactic', ruhig: 'tactic', daumen: 'tactic', eckeArm: 'tactic', klatschen: 'good', frust: 'bad', abwinken: 'bad', sorry: 'sorry' };

// Spiel ohne Bild: jede neu begonnene Geste zählen.
function count(m, seconds, talk = createTalk()) {
  const n = { tactic: 0, good: 0, bad: 0, sorry: 0 }, seen = new Map(), per = new Map();
  for (let i = 0; i < seconds * 60; i++) {
    stepMatch(m, undefined, dt);
    talk.feed(m, (p) => hash([...p.id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7)));
    m.events.length = 0;
    for (const p of m.players) {
      const w = talk.of(p.id);
      if (w && seen.get(p.id) !== w) (n[KIND[w.g]] += 1), per.set(p.id, (per.get(p.id) ?? 0) + 1);
      seen.set(p.id, w);
    }
  }
  return { n, per, min: (seconds / 60) * m.players.length };
}

describe('Gesten im laufenden Spiel (Roadmap 74 g)', () => {
  it('jeder zeigt etwas, so oft wie bei der WM 2022: taktisch rund 2, negativ 0,45, positiv 0,23 je Minute', () => {
    const all = [2, 3, 5].map((s) => count(start(s), 150)), sum = (k) => all.reduce((x, r) => x + r.n[k], 0) / all.reduce((x, r) => x + r.min, 0);
    expect(sum('tactic')).toBeGreaterThan(1.4);
    expect(sum('tactic')).toBeLessThan(2.7);
    expect(sum('bad')).toBeGreaterThan(0.1);
    expect(sum('bad')).toBeLessThan(0.6);
    expect(sum('good')).toBeGreaterThan(0.08);
    expect(sum('good')).toBeLessThan(0.4);
    for (const r of all) expect(r.per.size).toBeGreaterThan(14); // von 18
  });

  it('je nach Typ: Innenverteidiger und Kapitän zeigen mehr, Meckerer ärgern sich, Anführer loben; jeder ist anders', () => {
    const pitch = PITCHES.grossfeld, man = (o = {}) => ({ role: 'mid', home: { x: 0, z: 0 }, traits: [], captain: false, ...o });
    const mean = (o, k) => Array.from({ length: 2000 }, (_, i) => manner(man(o), hash(i), pitch)[k]).reduce((a, b) => a + b, 0) / 2000;
    expect(mean({ role: 'def' }, 'tactic') / mean({ role: 'fwd' }, 'tactic')).toBeCloseTo(3.05 / 1.79, 1);
    expect(mean({ captain: true }, 'tactic') / mean({}, 'tactic')).toBeCloseTo(1.2, 1);
    expect(mean({ traits: ['meckerer'] }, 'bad')).toBeGreaterThan(2 * mean({}, 'bad'));
    expect(mean({ traits: ['anfuehrer'] }, 'good')).toBeGreaterThan(1.5 * mean({}, 'good'));
    const own = Array.from({ length: 400 }, (_, i) => manner(man(), hash(i), pitch).tactic / 1.15), m = own.reduce((a, b) => a + b, 0) / 400;
    const cv = Math.sqrt(own.reduce((a, b) => a + (b - m) ** 2, 0) / 400) / m;
    expect(cv).toBeGreaterThan(0.35); // echt 0,48 (Tabellen 4 und 5, um den Zählfehler bereinigt)
    expect(cv).toBeLessThan(0.6);
  });

  it('wer am Ball ist, schießt, liegt oder sprintet, hat keine Hand frei', () => {
    const m = start(4), talk = createTalk();
    let shown = 0;
    for (let i = 0; i < 90 * 60; i++) {
      stepMatch(m, undefined, dt);
      talk.feed(m, (p) => hash(p.id.length));
      m.events.length = 0;
      for (const p of m.players) {
        if (!talk.of(p.id)) continue;
        shown++;
        expect(p.state).toBe('normal');
        expect(p.kickAnim > 0 || m.ball.holder === p.id).toBe(false);
        expect(Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z)).toBeGreaterThanOrEqual(2.2);
      }
    }
    expect(shown).toBeGreaterThan(500);
  });

  it('im Bild: Der Arm zeigt zum Ziel, das Spiel bleibt gleich', () => {
    const play = (on) => {
      MOTION.talk = on;
      const m = start(2), view = new MatchView(new THREE.Scene(), m), off = [], names = new Set();
      view.handleEvents(m);
      for (let i = 0; i < 60 * 60; i++) {
        stepMatch(m, undefined, dt);
        view.handleEvents(m);
        m.events.length = 0;
        view.sync(m, dt);
        for (const p of m.players) {
          const md = view.models.get(p.id), w = on && view.talk.of(p.id);
          if (md.gestName in LAST) names.add(md.gestName);
          if (!w || w.g !== 'deuten' || md.gestName !== 'deuten' || md.gestT < 0.5 || Math.abs(Math.atan2(Math.sin(md.aim), Math.cos(md.aim))) > 1.8) continue;
          md.group.updateMatrixWorld(true);
          const s = Math.sin(md.aim) < 0 ? 'L' : 'R', a = md.bones[`upperArm${s}`].getWorldPosition(new THREE.Vector3()), b = md.bones[`lowerArm${s}`].getWorldPosition(new THREE.Vector3());
          const d = Math.atan2(b.x - a.x, b.z - a.z) - Math.atan2(w.at.pos.x - md.group.position.x, w.at.pos.z - md.group.position.z);
          off.push(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))));
        }
      }
      return { off: off.sort((x, y) => x - y), names, end: JSON.stringify([m.time, m.score, m.ball.pos, m.players.map((p) => [p.pos, p.vel, p.facing])]) };
    };
    const a = play(true), b = play(false);
    expect(a.end).toBe(b.end);
    expect(b.names.has('deuten')).toBe(false);
    expect(a.names.size).toBeGreaterThan(4);
    expect(a.off.length).toBeGreaterThan(100);
    expect(a.off[Math.floor(a.off.length / 2)]).toBeLessThan(0.35); // Mitte: höchstens 20° daneben
  });
});
