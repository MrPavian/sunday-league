// Plätze mit Wänden (sim/shelter.js WAY_OUT): Ausgewechselte und Ausgeschlossene gehen durch Tür, Pforte oder Lücke, nicht durch die Wand
// (Nutzerhinweis 2026-12-28: im Hinterhof liefen sie durch die Mauer). Nur Darstellung.
import { describe, expect, it } from 'vitest';
import { boardDoorTarget, subScene, walkOffStart, walkOffStep } from '../src/render/reactions.js';
import { PITCHES } from '../src/sim/pitch.js';
import { WAY_OUT } from '../src/sim/shelter.js';

const DT = 1 / 60, BODY = 0.25; // halbe Schulterbreite (m)
// Freier Durchgang vorn: Tür bzw. Pforte; Parkplatz: Autos 1,8 m breit alle 3,2 m ab x = −17,6 (render/venues/parkingLot.js, dort ±0,15 m).
const gap = (id) => (WAY_OUT[id].doorW ? [WAY_OUT[id].doorX - WAY_OUT[id].doorW / 2, WAY_OUT[id].doorX + WAY_OUT[id].doorW / 2] : [1.6 + 0.9 + 0.15, 4.8 - 0.9 - 0.15]);

describe('Raus geht es nur durch die Lücke', () => {
  for (const id of ['hinterhof', 'halle', 'parkplatz']) {
    const pitch = PITCHES[id], hw = pitch.halfWidth, [g0, g1] = gap(id), z = hw - 0.6;
    const through = (p) => {
      if (p.z > hw - 0.2) (expect(p.x - BODY).toBeGreaterThan(g0), expect(p.x + BODY).toBeLessThan(g1));
    };

    it(`${pitch.id}: drei Wechsel gleichzeitig, keiner geht durch die Wand oder durch einen Neuen`, () => {
      for (const i of [0, 1, 2]) {
        const sub = { x: i * 1.3, z, t: 0, way: WAY_OUT[id] };
        let last = null, open = 0;
        for (let k = 0; k < 900; k++) {
          const p = subScene(sub, DT);
          if (p.done) break;
          if (last) expect(Math.hypot(p.x - last.x, p.z - last.z)).toBeLessThan(0.04); // Gehtempo, kein Sprung
          through(p);
          for (const x of [0, 1.3, 2.6]) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(0.5);
          if (WAY_OUT[id].leaf) open = Math.max(open, boardDoorTarget([p], hw, WAY_OUT[id]));
          last = p;
        }
        expect(last.z).toBeGreaterThan(hw + 1.9); // ist wirklich draußen
        if (WAY_OUT[id].leaf) expect(open).toBe(1);
      }
    });

    it(`${pitch.id}: auch nach einem Platzverweis, von überall`, () => {
      for (const [x, z0] of [[-pitch.halfLength + 1, -hw + 1], [pitch.halfLength - 1, 0], [0, hw - 0.8], [WAY_OUT[id].x, 2]]) {
        const w = walkOffStart(pitch, { x, z: z0 }), out = {};
        for (let k = 0; k < 60 * 25 && !out.done; k++) (walkOffStep(w, DT, out), through(out));
        expect(out.done).toBe(true);
        expect(out.z).toBeGreaterThan(hw + 2);
      }
    });
  }

  it('offene Plätze: gerade über die Seitenlinie wie bisher', () => {
    expect(WAY_OUT.park).toBeUndefined();
    const sub = { x: 2, z: 10, t: 0, way: WAY_OUT.park };
    subScene(sub, 0.6);
    expect(subScene(sub, 1)).toMatchObject({ x: 2.55, z: 11.5, angle: 0 });
  });
});
