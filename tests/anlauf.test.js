// Anlauf bei Standards und Schussstile (Roadmap 74 c; render/player/runup.js, style.js kickStyle): nur Darstellung, das Spiel bleibt gleich.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { MatchView } from '../src/render/MatchView.js';
import { MOTION } from '../src/render/player/motion.js';
import { KINDS, planRun, RUNUP } from '../src/render/player/runup.js';
import { kickStyle } from '../src/render/player/style.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { penaltySpot, startSetPiece } from '../src/sim/setpieces.js';
import { startShootout } from '../src/sim/shootout.js';
import { unterwegs } from './aufgestellt.js';

const before = { ...MOTION }, dt = 1 / 60, deg = 180 / Math.PI;
beforeAll(() => {
  const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 64 : k === 'data' ? new Uint8ClampedArray(4 * 64 * 64) : el()), apply: () => el(), set: () => true });
  vi.stubGlobal('document', { createElement: () => el() });
});
afterEach(() => Object.assign(MOTION, before));

const hash = (i) => Math.imul(i + 1, 0x9e3779b1) ^ 0x51f15e;
const sd = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
const taker = () => ({ id: 'a', pos: { x: 41, z: 0 }, vel: { x: 0, z: 0 }, facing: { x: 1, z: 0 } });
const plan = (h, time = 60, left = 1.8, use = 'penalty') => planRun({ time, ball: { pos: { x: 41.5, z: 0 } }, pitch: PITCHES.grossfeld, players: [] }, taker(), { key: 1, left, use }, h, 1);

function setup(on, seed = 4) {
  MOTION.runup = MOTION.shot = on;
  const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false, aiCoach: false, level: 9 }), view = new MatchView(new THREE.Scene(), m);
  const step = () => (stepMatch(m, undefined, dt), view.handleEvents(m), (m.events.length = 0), view.sync(m, dt));
  view.handleEvents(m);
  for (let i = 0; i < 30; i++) step();
  return { m, view, step };
}
// Schuss des Spielers id abwarten: weitester Abstand der Figur von ihrem Platz davor; Abstand und Fuß–Ball beim Schuss.
function shoot({ m, view, step }, id) {
  const ball = { ...(m.setPiece?.lineup?.spot ?? m.ball.pos) }, p = m.players.find((q) => q.id === id), r = { far: 0, jump: 0, walk: 0 }; // walk: noch beim Aufstellen, jump: im Anlauf
  let last = null;
  for (let i = 0; i < 200; i += unterwegs(m) ? 0 : 1) {
    const part = unterwegs(m) ? 'walk' : 'jump', at = { ...p.pos }; // Platz vor dem Schuss: Beim Elfmeterschießen rückt ihn die Simulation mit dem Schuss 10 cm vor
    step();
    const md = view.models.get(id), off = Math.hypot(md.group.position.x - at.x, md.group.position.z - at.z);
    r.kind ??= md.runup?.kind;
    if (last) r[part] = Math.max(r[part], Math.hypot(md.group.position.x - last.x, md.group.position.z - last.z));
    if (p.kickAnim > 0) {
      md.group.updateMatrixWorld(true);
      const f = md.bones[md.kickSide > 0 ? 'footR' : 'footL'].localToWorld(new THREE.Vector3(0, -0.04, 0.09));
      return Object.assign(r, { off, foot: Math.hypot(f.x - ball.x, f.z - ball.z), high: f.y });
    }
    if (last || off > 0.05) last = { x: md.group.position.x, z: md.group.position.z };
    if (part === 'jump') r.far = Math.max(r.far, off); // vorher geht er noch hin
  }
  return r;
}
function penalties(on, n) {
  const g = setup(on), { m } = g, out = [];
  for (let i = 0; i < n; i++) {
    const team = i % 2, side = m.players.filter((p) => p.team === team && p.role !== 'gk');
    m.phase = 'play';
    for (const p of m.players) (p.state = 'normal'), (p.mood = null);
    startSetPiece(m, { type: 'penalty', team, spot: penaltySpot(m, team), takerId: side[i % side.length].id });
    out.push(shoot(g, m.setPiece.takerId));
    for (let k = 0; k < 20; k++) g.step();
  }
  return { out, end: JSON.stringify([m.time, m.score, m.ball.pos, m.players.map((p) => [p.pos, p.vel, p.facing])]) };
}

describe('Anlauf bei Standards und Schussstile (Roadmap 74 c)', () => {
  it('Elfmeter: Schrittzahl, Pausen und Winkel streuen wie in echt', () => {
    const all = Array.from({ length: 4000 }, (_, i) => plan(hash(i))), part = (f) => (100 * all.filter(f).length) / all.length;
    const steps = (r) => r.steps.filter((q) => q.l > 0.15).length; // Trippeln auf der Stelle zählt nicht als Schritt
    // Bundesliga, 220 Elfmeter (Pinheiro & Feber 2024): 1–3 Schritte 50 %, 4–5 42 %, mehr 8 %, mit Unterbrechung 35 %, schnell 26 %
    expect(Math.abs(part((r) => steps(r) <= 3) - 50)).toBeLessThan(4);
    expect(Math.abs(part((r) => steps(r) === 4 || steps(r) === 5) - 42)).toBeLessThan(4);
    expect(Math.abs(part((r) => steps(r) > 5) - 8)).toBeLessThan(2);
    expect(Math.abs(part((r) => ['stopp', 'stotter', 'hopser', 'trippel'].includes(r.kind)) - 35)).toBeLessThan(3);
    expect(Math.abs(part((r) => ['lang', 'weit'].includes(r.kind)) - 26)).toBeLessThan(3);
    expect(new Set(all.map((r) => r.kind)).size).toBe(Object.keys(KINDS).length);
    expect(sd(all.map((r) => r.a)) * deg).toBeGreaterThan(12); // echt 30° ± 15°
    expect(sd(all.map((r) => r.a)) * deg).toBeLessThan(17);
  });

  it('Jeder hat seine Variante, von Schuss zu Schuss etwas anders', () => {
    const kicks = Array.from({ length: 200 }, (_, i) => plan(hash(3), 60 + i)), own = kicks.filter((r) => r.kind === kicks.map((k) => k.kind).sort((a, b) => kicks.filter((r) => r.kind === b).length - kicks.filter((r) => r.kind === a).length)[0]);
    expect(own.length / kicks.length).toBeGreaterThan(1 - RUNUP.each.other - 0.05);
    expect(new Set(own.map((r) => r.len.toFixed(3))).size).toBeGreaterThan(own.length / 2);
    expect(plan(hash(3))).toEqual(plan(hash(3)));
  });

  it('Kurze Pause oder kein Platz: weniger Schritte, zur Not gar kein Anlauf', () => {
    for (let i = 0; i < 200; i++) {
      const r = plan(hash(i), 60, 0.7);
      expect(r.run).toBeLessThanOrEqual(0.7);
      expect(plan(hash(i), 60, 0.2)).toBe(null);
    }
    const eng = { ...PITCHES.grossfeld, wallX: 41.5, boundary: 'lines', halfWidth: 0 }; // rundum kein Platz
    expect(planRun({ time: 60, ball: { pos: { x: 41.5, z: 0 } }, pitch: { ...eng, wallX: 0 }, players: [] }, taker(), { key: 1, left: 1.8, use: 'penalty' }, hash(1), 1)).toBe(null);
  });

  // Zwei Tests statt einem: Zusammen brauchten beide Durchgänge auf GitHub 13 bis 22 s (Grenze 20 s).
  let with8 = null;
  const on8 = () => (with8 ??= penalties(true, 8));
  it('Im Spiel: läuft von hinten an, ist genau beim Schuss am Ball und trifft ihn mit dem Fuß', () => {
    const on = on8();
    expect(new Set(on.out.map((r) => r.kind)).size).toBeGreaterThan(2);
    for (const r of on.out) {
      expect(r.far).toBeGreaterThan(0.5);
      expect(r.off).toBeLessThan(0.05);
      expect(r.jump).toBeLessThan(0.12); // m je Bild: höchstens 7 m/s
      expect(r.walk).toBeLessThan(0.15); // zum Ball: höchstens 9 m/s (schnellster Lauf)
      expect(r.foot).toBeLessThan(0.22);
      expect(r.high).toBeLessThan(0.15);
    }
  });

  it('Im Spiel, Anlauf aus: niemand läuft an; die Simulation bleibt gleich', () => {
    const off = penalties(false, 8);
    expect(on8().end).toBe(off.end);
    for (const r of off.out) expect(r.far).toBeLessThan(0.05);
  });

  it('Auch im Elfmeterschießen', () => {
    const g = setup(true);
    startShootout(g.m);
    const r = shoot(g, g.m.shootout.shooterId);
    expect(r.kind).toBeDefined();
    expect(r.far).toBeGreaterThan(0.5);
    expect(r.off).toBeLessThan(0.05);
    expect(r.foot).toBeLessThan(0.22);
  });

  it('Schussstil: fest je Spieler, streut wie gemessen, im Mittel die Standardfigur', () => {
    const attrs = { shooting: 0.5, technique: 0.5, power: 0.5 }, all = Array.from({ length: 2000 }, (_, i) => kickStyle(hash(i), attrs)), mean = (k) => all.reduce((s, z) => s + z[k], 0) / all.length;
    expect(kickStyle(hash(7), attrs)).toEqual(kickStyle(hash(7), attrs));
    expect(Math.abs(mean('knee') - 1)).toBeLessThan(0.05);
    expect(Math.abs(mean('twist') - 1)).toBeLessThan(0.05);
    expect(sd(all.map((z) => z.knee))).toBeGreaterThan(0.2); // Scurr & Hall 2009: Kniebeugung 68,1° ± 18,6°
    expect(sd(all.map((z) => z.knee))).toBeLessThan(0.3);
    expect(sd(all.map((z) => z.twist))).toBeGreaterThan(0.35); // Beckendrehung 26,6° ± 11,7°
    expect(sd(all.map((z) => z.twist))).toBeLessThan(0.48);
  });
});
