import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { BUND_PITCHES, PITCHES } from '../src/sim/pitch.js';
import { benchSeats } from '../src/render/bench.js';
import { buildCrowd, crowdRow } from '../src/render/crowd.js';
import { warmupSpot } from '../src/render/reactions.js';
import { rimCount, rimKit, rimSpots, rimThere, stepRim, RIM_RUN } from '../src/render/rim.js';
import { rimGear } from '../src/render/rimGear.js';

// Leute am Spielfeldrand (ROADMAP 80) – nur Darstellung.
const VEREIN = [PITCHES.ascheplatz, PITCHES.rasenplatz, PITCHES.sportplatz, PITCHES.grossfeld, ...Object.values(BUND_PITCHES)];
const zahl = (spots, role) => spots.filter((s) => s.rim === role && !s.derby).length;
const spiel = (pitch, more = {}) => ({ pitch, seed: 5, time: 100, half: 1, phase: 'play', score: [0, 0], homeTeam: 0, crowd: 5, events: [], players: [], ball: { pos: { x: 0, y: 0, z: 0 } }, teams: [{ name: 'A', kit: { shirt: 0xc0392b } }, { name: 'B', kit: { shirt: 0x2c4f8a } }], ...more });

describe('Leute am Spielfeldrand', () => {
  beforeAll(() => {
    const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  });

  it('je höher die Liga, desto mehr Leute: zwei Ordner im Verbandsspiel, acht Balljungen ab der 3. Liga, Medien nur bei den Profis', () => {
    for (let l = 2; l <= 12; l++) for (const [role, n] of Object.entries(rimCount(l))) expect(n, role).toBeGreaterThanOrEqual(rimCount(l - 1)[role]);
    expect(rimSpots(PITCHES.grossfeld, 1)).toEqual([]);
    for (const pitch of [PITCHES.ascheplatz, PITCHES.rasenplatz, PITCHES.sportplatz]) expect(rimSpots(pitch, 4).map((s) => s.rim), pitch.id).toEqual(['ordner', 'ordner']);
    for (const l of [10, 11, 12]) expect(zahl(rimSpots(PITCHES.grossfeld, l), 'ballkind')).toBe(8);
    expect(zahl(rimSpots(PITCHES.grossfeld, 6), 'kamera')).toBe(0);
    expect(zahl(rimSpots(PITCHES.grossfeld, 11), 'kamera')).toBe(3);
    for (const id of ['hinterhof', 'parkplatz', 'park', 'halle']) expect(rimSpots(PITCHES[id], 12), id).toEqual([]);
    expect(rimSpots(PITCHES.grossfeld, 12, 0.4).length).toBeLessThan(rimSpots(PITCHES.grossfeld, 12).length * 0.55); // schwache Handys
    expect(rimSpots(PITCHES.grossfeld, 12).filter((s) => !rimThere(s, {})).map((s) => s.rim)).toEqual(['ordner', 'ordner', 'polizei', 'polizei']);
  });

  it('niemand steht im Weg: außerhalb des Feldes und der Bahn der Assistenten, frei von Bank, Aufwärmbahn und voneinander', () => {
    for (const pitch of VEREIN) {
      const { halfLength: hl, halfWidth: hw } = pitch, spots = rimSpots(pitch, 12), bench = benchSeats(pitch);
      for (const s of spots) {
        expect(Math.abs(s.x) > hl + 2 || Math.abs(s.z) > hw + 1.5, `${pitch.id} ${s.rim} ${s.x} ${s.z}`).toBe(true);
        for (const o of [...spots, ...bench]) if (o !== s) expect(Math.hypot(o.x - s.x, o.z - s.z), `${pitch.id} ${s.rim}/${o.rim ?? 'bank'}`).toBeGreaterThan(0.55);
        for (const team of [0, 1]) {
          const w = warmupSpot({ pitch, officials: { assistants: true } }, team, 0);
          if (w && s.x > w.x0 && s.x < w.x1) expect(Math.abs(s.z - w.z), `${pitch.id} ${s.rim} Aufwärmen`).toBeGreaterThan(0.7);
        }
      }
    }
  });

  it('der nächste Balljunge läuft zum Einwurf, reicht den Ball an und geht zurück', () => {
    const pitch = PITCHES.grossfeld, spots = rimSpots(pitch, 12), m = spiel(pitch, { phase: 'setpiece', setPiece: { type: 'throwin' } });
    m.ball.pos = { x: 31, y: 0, z: pitch.halfWidth };
    const st = spots.map(() => ({})), memo = {}, acts = new Set();
    const lauf = (n) => { for (let k = 0; k < n; k++) spots.forEach((s, i) => (stepRim(spots, i, st[i], m, 0.05, memo), s.rim === 'ballkind' && acts.add(st[i].act))); };
    lauf(60);
    const weg = spots.map((s, i) => i).filter((i) => !st[i].home);
    expect(weg.length).toBe(1);
    expect(st[weg[0]].x).toBeCloseTo(31, 1);
    expect(st[weg[0]].z).toBeGreaterThan(pitch.halfWidth + 1.5);
    expect(acts.has('reicht')).toBe(true);
    (m.phase = 'play'), (m.setPiece = null);
    lauf(200);
    expect(st.every((s) => s.home)).toBe(true);
  });

  it('Sanitäter laufen zum Verletzten, der nicht weiterspielen kann – weit drinnen nur bis an die Linie', () => {
    const pitch = PITCHES.grossfeld, spots = rimSpots(pitch, 12), idx = spots.map((s, i) => i).filter((i) => spots[i].rim === 'sani');
    for (const [z, rein] of [[-pitch.halfWidth + 8, true], [10, false]]) {
      const p = { id: 1, state: 'down', mustLeave: true, knock: { out: true }, pos: { x: 30, z } }, m = spiel(pitch, { players: [p] });
      const st = spots.map(() => ({})), memo = {};
      for (let k = 0; k < 80; k++) for (const i of idx) stepRim(spots, i, st[i], m, 0.05, memo);
      const da = idx.filter((i) => !st[i].home);
      expect(da.length).toBe(2); // nur die Bank seiner Hälfte
      for (const i of da) expect(Math.abs(st[i].z - (rein ? z : -pitch.halfWidth - 0.9))).toBeLessThan(0.01);
      if (rein) for (const i of da) expect([+Math.abs(st[i].x - 30).toFixed(3), st[i].act]).toEqual([RIM_RUN.gap, 'hilft']);
      p.state = 'normal';
      for (let k = 0; k < 400; k++) for (const i of idx) stepRim(spots, i, st[i], m, 0.05, memo);
      expect(idx.every((i) => st[i].home)).toBe(true);
    }
  });

  it('gehört zur Menge: kein zusätzliches Mesh, zählt nicht als Publikum, Zusatzkräfte nur beim Derby, jubelt nicht mit', () => {
    const pitch = PITCHES.grossfeld, root = new THREE.Group(), spots = rimSpots(pitch, 12);
    for (const o of crowdRow(3, { x0: -20, x1: 20, z: -40, n: 20 })) root.add(o);
    const crowd = buildCrowd(root, 'grossfeld', undefined, [...benchSeats(pitch), ...spots]);
    const seen = () => crowd.slots.filter((s, i) => s.rim && crowd.scale[i] > 0).length;
    crowd.setMatch(spiel(pitch));
    let meshes = 0;
    root.traverse((o) => o.isMesh && meshes++);
    expect(meshes).toBe(2);
    expect(crowd.stats.shown).toBe(5);
    expect(seen()).toBe(spots.filter((s) => !s.derby).length);
    crowd.match.events = [{ type: 'goal', team: 0 }];
    crowd.handleEvents(crowd.match);
    crowd.slots.forEach((s, i) => s.rim && expect(crowd.until[i]).toBe(0));
    crowd.update(0.2);
    crowd.setMatch(spiel(pitch, { derby: true }));
    expect(seen()).toBe(spots.length);
  });

  it('Ausrüstung steht vor ihren Leuten, jede Aufgabe hat ihre Kleidung', () => {
    const spots = rimSpots(PITCHES.grossfeld, 12), g = rimGear(spots);
    expect(g.children.length).toBe(spots.filter((s) => ['kamera', 'foto', 'sani', 'kommentar'].includes(s.rim)).length);
    for (const role of Object.keys(rimCount(12))) if (role !== 'derby') for (const k of ['top', 'trim', 'bottom', 'scarf']) expect(rimKit(role, 0x123456)[k], `${role} ${k}`).toBeTypeOf('number');
  });
});
