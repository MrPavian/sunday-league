import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { ABOUT_GUEST, ABOUT_RESULT } from '../src/data/interviews.js';
import { conversation, createInterview, interviewSpot, outcome, pickGuest, readTime } from '../src/render/interview.js';
import { animatePlayer } from '../src/render/player/animate.js';
import { createPlayerModel } from '../src/render/player/model.js';

// Interview nach dem Spiel (ROADMAP 80): erst das Gespräch an der Seitenlinie, dann das Kreisblatt. Nur Darstellung.
const match = (venue = 'rasenplatz', seed = 1) => createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, duration: 20 });
function played(venue, seed) {
  const m = match(venue, seed);
  while (m.phase !== 'ended') stepMatch(m, undefined, 1 / 60), (m.events.length = 0); // wie im Spiel: sonst zählt die Statistik jedes Ereignis in jedem Schritt noch einmal
  return m;
}
const goal = (m, p, time, via = 'shoot') => m.stats.goals.push({ team: p.team, scorerId: p.id, assistId: null, ownGoal: false, via, time });
const only = (m, p) => m.players.filter((q) => q.team === p.team && q !== p).forEach((q) => (q.injury = { type: 'zerrung' }));

describe('Interview nach dem Spiel', () => {
  it('der Ausgang zählt aus Sicht der eigenen Mannschaft, auch nach dem Elfmeterschießen', () => {
    const m = match();
    const of = (a, b, team = 0) => ((m.score = [a, b]), outcome(m, team));
    expect([of(0, 0), of(1, 1), of(2, 1), of(4, 1), of(1, 2), of(0, 3)]).toEqual(['torlos', 'remis', 'sieg', 'hoch', 'niederlage', 'klatsche']);
    expect(of(0, 3, 1)).toBe('hoch');
    m.score = [1, 1];
    m.shootout = { done: true, kicks: [[true, true], [true, false]] };
    expect([outcome(m, 0), outcome(m, 1)]).toEqual(['punktsieg', 'punktpech']);
  });

  it('gefragt wird nach dem, was der Gast wirklich gemacht hat', () => {
    const topic = (change, score = [1, 0]) => {
      const m = match('rasenplatz', 3), p = m.players.find((q) => q.team === 0 && q.role !== 'gk');
      (m.score = score), (p.captain = false), only(m, p), change(m, p);
      const g = pickGuest(m, 0);
      expect(g.p).toBe(p);
      return [g.topic[0], conversation(m, g).map((l) => l.text).join(' ')];
    };
    const end = (m) => m.duration;
    expect(topic((m, p) => goal(m, p, end(m) * 0.3))[0]).toBe('tor');
    expect(topic((m, p) => goal(m, p, end(m) * 0.3, 'header'))[0]).toBe('kopf');
    expect(topic((m, p) => goal(m, p, end(m) * 0.97))[0]).toBe('spaet');
    expect(topic((m, p) => goal(m, p, end(m) * 0.97), [3, 0])[0]).toBe('tor'); // nicht entscheidend
    expect(topic((m, p) => goal(m, p, end(m) * 0.3), [1, 2])[0]).toBe('trost');
    expect(topic((m, p) => [0.1, 0.2].forEach((t) => goal(m, p, end(m) * t)), [2, 0])[0]).toBe('doppel');
    const [kind, text] = topic((m, p) => [0.1, 0.2, 0.3, 0.4].forEach((t) => goal(m, p, end(m) * t)), [4, 0]);
    expect(kind).toBe('dreier');
    expect(text).toContain('4 Tore in einem Spiel');
    expect(topic((m, p) => (p.captain = true))[0]).toBe('kapitaen');
    expect(topic(() => {})[0]).toBe('weiter');
  });

  it('wer verletzt ist oder fehlt, kommt nicht; ist keiner da, gibt es kein Interview', () => {
    const m = match('halle', 2);
    for (const p of m.players) if (p.team === 0) p.injury = { type: 'zerrung' };
    expect(createInterview(m, { team: 0 })).toBe(null);
    expect(createInterview(m, { team: 1 })).not.toBe(null);
  });

  it('kein Satz hat eine offene Lücke, jeder ist kurz genug für das Schild', () => {
    const all = [ABOUT_RESULT, ABOUT_GUEST].flatMap((t) => Object.values(t).flat(2));
    expect(all.length).toBeGreaterThan(50);
    for (const text of all) expect(text.length, text).toBeLessThan(100);
    for (const [venue, seed] of [['halle', 1], ['rasenplatz', 2], ['sportplatz', 3]]) {
      const m = played(venue, seed);
      for (const team of [0, 1]) {
        const lines = conversation(m, pickGuest(m, team));
        expect(lines.map((l) => l.gast)).toEqual([false, true, false, true]);
        for (const l of lines) expect(l.text).not.toMatch(/[{}]|undefined|NaN/);
      }
    }
  });

  it('gleiches Spiel, gleiches Gespräch; die Simulation bleibt, wie sie ist', () => {
    const m = played('rasenplatz', 4), before = JSON.stringify([m.players.map((p) => p.pos), m.score, m.stats]);
    const say = () => { const t = createInterview(m, { team: 0 }), out = []; while (!t.over) out.push(t.now.who, t.now.text), t.skip(false); return out; };
    expect(say()).toEqual(say());
    expect(JSON.stringify([m.players.map((p) => p.pos), m.score, m.stats])).toBe(before);
  });

  it('läuft von allein durch, Tippen springt einen Satz weiter, der Knopf beendet alles', () => {
    const m = played('rasenplatz', 5), t = createInterview(m, { team: 0 });
    let s = 0;
    while (!t.over && s < 60) t.update(1 / 60), (s += 1 / 60);
    const lines = conversation(m, pickGuest(m, 0));
    expect(s).toBeCloseTo(lines.reduce((a, l) => a + readTime(l.text), 0), 0);
    expect(s).toBeLessThan(30);
    const u = createInterview(m, { team: 0 }), first = u.now.text;
    u.skip(false);
    expect(u.now.text).not.toBe(first);
    u.skip(true);
    expect(u.over).toBe(true);
    expect(u.of(u.guest)).not.toBe(null); // er bleibt beim Reporter stehen, bis das Spiel verlassen wird
    expect(u.of('niemand')).toBe(null);
  });

  it('der Platz liegt im Feld an der Gegengerade und nicht zwischen anderen', () => {
    for (const venue of Object.keys(PITCHES)) {
      const p = PITCHES[venue], mid = { x: 0, z: -p.halfWidth + 1 };
      const at = interviewSpot(p, [mid]);
      expect(Math.abs(at.x)).toBeLessThan(p.halfLength);
      expect(at.z).toBeGreaterThan(-p.halfWidth);
      expect(Math.hypot(at.x - mid.x, at.z - mid.z), venue).toBeGreaterThan(2.5);
    }
  });

  it('das Mikrofon ist vor dem Mund dessen, der spricht', () => {
    const look = { skin: 0xf1d0b5, hair: 0x2a1d14, belly: 0.1, height: 1 }, kit = { shirt: 1, shorts: 2, socks: 3 };
    const m = played('halle', 1), talk = createInterview(m, { team: 0 });
    const rep = createPlayerModel({ ...look, mic: 0xc0392b }, kit, { textured: false }), guest = createPlayerModel(look, kit, { textured: false }), g = talk.of(talk.guest);
    rep.group.position.set(talk.reporter.x, 0, talk.reporter.z), (rep.group.rotation.y = talk.reporter.yaw);
    guest.group.position.set(g.x, 0, g.z), (guest.group.rotation.y = g.yaw);
    const gap = (k) => {
      rep.mic = k;
      for (let i = 0; i < 60; i++) animatePlayer(rep, { speed: 0, dt: 1 / 60, state: 'normal', gesture: 'mikro' }), animatePlayer(guest, { speed: 0, dt: 1 / 60, state: 'normal', gesture: k ? 'reden' : 'zuhoeren' });
      for (const o of [rep, guest]) o.group.updateMatrixWorld(true);
      const head = rep.bones.lowerArmR.localToWorld(new THREE.Vector3(0, -0.28, 0.185)), mouth = (k ? guest : rep).bones.head.localToWorld(new THREE.Vector3(0, 0.06, 0.2));
      return head.distanceTo(mouth);
    };
    expect(gap(0)).toBeLessThan(0.3);
    expect(gap(1)).toBeLessThan(0.3);
  });
});
