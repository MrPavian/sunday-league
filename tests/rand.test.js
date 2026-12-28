import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { around, benchCue, coachHabit, coachTemper, temperCue, TEMPERS, WAVE, waveTime } from '../src/render/edge.js';
import { buildCrowd, spectatorSlot } from '../src/render/crowd.js';
import { setCurrentQuality } from '../src/render/quality.js';
import { benchSeats } from '../src/render/bench.js';
import { coachCue } from '../src/render/coaches.js';
import { MOTION } from '../src/render/player/motion.js';
import { PITCHES } from '../src/sim/pitch.js';

// Leben am Rand (Roadmap 74 i): Trainertypen, Bank, Welle, Schals, Enttäuschung.
beforeAll(() => {
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, set fillStyle(v) {} }) }) };
});
const was = MOTION.edge;
afterEach(() => (MOTION.edge = was));
const TYPE = { idle: 0, clap: 1, cheer: 2, head: 6, sad: 12, scarf: 13, ola: 14 };
const names = Array.from({ length: 400 }, (_, i) => `Verein ${i}`);

// Ränge auf allen vier Seiten, 560 Leute, dazu beide Bänke.
function ring(on, cap = 560) {
  MOTION.edge = on;
  const root = new THREE.Group(), rng = createRng(5);
  for (let i = 0; i < 160; i++) for (const s of [-1, 1]) root.add(spectatorSlot(rng, { x: -56 + i * 0.7, z: s * 40, sitting: true, y: 0.5, rise: 0.4 }));
  for (let i = 0; i < 120; i++) for (const s of [-1, 1]) root.add(spectatorSlot(rng, { x: s * 60, z: -35 + i * 0.58, sitting: true, y: 0.5, rise: 0.4 }));
  return buildCrowd(root, 'stadion', cap, benchSeats(PITCHES.grossfeld));
}
const match = () => ({ seed: 3, crowd: 5000, homeTeam: 0, half: 1, phase: 'play', time: 0, duration: 480, score: [0, 0], teams: [{ name: 'A', kit: { shirt: 0xc0392b } }, { name: 'B', kit: { shirt: 0x2c4f8a } }], weather: null, pitch: PITCHES.grossfeld, ball: { pos: { x: 0, y: 0, z: 0 } }, players: [], bench: [[], []], events: [] });
const of = (c, type) => Array.from({ length: c.shown }, (_, i) => i).filter((i) => c.type[i] === type && c.until[i] > c.time);

describe('Rand', () => {
  it('Trainertypen: fest je Verein, alle kommen vor; ruhige sehen meist zu, tobende selten', () => {
    const n = {};
    for (const name of names) (n[coachTemper(name)] = (n[coachTemper(name)] ?? 0) + 1), expect(coachTemper(name)).toBe(coachTemper(name));
    for (const t of Object.keys(TEMPERS)) expect(n[t] / names.length).toBeCloseTo(TEMPERS[t].share, 1);
    const busy = (t) => names.reduce((a, name, i) => a + (coachHabit(t, name, i * 4.5 + 1).gesture && coachHabit(t, name, i * 4.5 + 1).gesture !== TEMPERS[t].stand ? 1 : 0), 0) / names.length;
    expect(busy('ruhig')).toBeLessThan(busy('dirigent'));
    expect(busy('dirigent')).toBeLessThan(busy('tobend'));
    for (const name of names) expect(Math.abs(coachHabit('tobend', name, 33).at)).toBeLessThanOrEqual(TEMPERS.tobend.pace);
  });

  it('nach dem Gegentor reagiert jeder Typ anders; der Zusammenstoß bleibt, wie er ist', () => {
    const goal = coachCue(0, { type: 'goal', team: 1 }, () => 1);
    expect(new Set(Object.keys(TEMPERS).map((t) => temperCue(t, goal).gesture)).size).toBe(4);
    const clash = coachCue(0, { type: 'coachclash' }, () => 0);
    for (const t of Object.keys(TEMPERS)) expect(temperCue(t, clash)).toBe(clash);
    expect(benchCue(0, { type: 'goal', team: 0 }, () => 0, 0, null)).toMatchObject({ kind: 'cheer', share: 1 });
    expect(benchCue(1, { type: 'goal', team: 0 }, () => 0, 0, null).kind).toBe('sad');
  });

  it('eigenes Tor: die ganze Bank springt auf, die andere sinkt zusammen', () => {
    const c = ring(true), m = match();
    c.setMatch(m);
    m.events = [{ type: 'goal', team: 0 }];
    c.handleEvents(m);
    const seats = c.slots.slice(0, c.crew).map((s, i) => ({ s, i })).filter(({ s }) => s.person);
    expect(seats.length).toBeGreaterThan(4);
    for (const { s, i } of seats) if (s.team === 0) expect(c.type[i]).toBe(TYPE.cheer);
    expect(seats.filter(({ s, i }) => s.team === 1 && c.type[i] === TYPE.sad).length).toBeGreaterThan(0);
    expect(of(c, TYPE.sad).length).toBeGreaterThan(c.shown * 0.1); // Anhänger des Gegners
  });

  it('Schals: zum Anpfiff nur, wer einen trägt', () => {
    const c = ring(true);
    c.setMatch(match());
    const up = of(c, TYPE.scarf);
    expect(up.length).toBeGreaterThan(20);
    for (const i of up) expect(c.scarf[i]).toBe(1);
    for (let k = 0; k < 30; k++) c.update(0.1);
    expect(up.some((i) => c.sit[i] > 9)).toBe(true);
  });

  it('Welle: läuft einmal mit 12 m/s um den Platz, nur ein schmaler Streifen steht, höchstens eine je Spiel', () => {
    const c = ring(true), m = match();
    c.setMatch(m);
    Object.assign(m, { half: 2, time: 460, score: [3, 0] });
    const at = [], seen = new Set();
    let most = 0;
    for (let t = 0; t < 45; t += 0.1) {
      c.update(0.1);
      const now = of(c, TYPE.ola);
      now.forEach((i) => seen.add(i));
      most = Math.max(most, now.length);
      if (c.wave) at.push([c.time, c.wave.k]);
    }
    const way = 4 * (60 + 40);
    expect(at.at(-1)[0] - at[0][0]).toBeGreaterThan((way / WAVE.speed) * 0.85);
    expect(at.at(-1)[0] - at[0][0]).toBeLessThan((way / WAVE.speed) * 1.15);
    expect(seen.size / (c.shown - c.crew)).toBeGreaterThan(0.75);
    expect(most / c.shown).toBeLessThan(0.08);
    expect(c.wave).toBe(null); // keine zweite
    expect(waveTime({ ...m, score: [1, 0] }, 80, 1)).toBe(false);
    expect(waveTime(m, 80, 0.3)).toBe(false);
    setCurrentQuality('ANDROID_LOW'); // zeigt weniger Leute – die Welle läuft trotzdem, bei fast leeren Rängen nicht
    for (const [crowd, runs] of [[5000, true], [100, false]]) {
      const d = ring(true), q = { ...match(), crowd };
      d.setMatch(q);
      Object.assign(q, { half: 2, time: 460, score: [3, 0] });
      for (let t = 0; t < 1; t += 0.1) d.update(0.1);
      expect(d.waved).toBe(runs);
    }
    setCurrentQuality('PC_HIGH');
    expect([around(10, 0, 10, 5), around(0, 5, 10, 5), around(-10, 0, 10, 5), around(0, -5, 10, 5)]).toEqual([5, 20, 35, 50]);
  });

  it('Schalter aus: nichts davon, dieselbe Geometrie wie vorher', () => {
    const c = ring(false), m = match(), n = c.body.geometry.attributes.position.count;
    c.setMatch(m);
    Object.assign(m, { half: 2, time: 460, score: [3, 0], events: [{ type: 'goal', team: 0 }] });
    c.handleEvents(m);
    for (let k = 0; k < 60; k++) c.update(0.1), Array.from(c.type).forEach((x) => expect(x).toBeLessThan(12));
    expect(ring(true).body.geometry.attributes.position.count).toBe(n); // volle Hütte: Den Schal zeigen die freien Unterschenkel, er kostet kein Dreieck
  });
});
