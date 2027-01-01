// Unscharfe Kulisse in Wiederholungen (ROADMAP 72 e). Das Bild selbst prüft der Browser; hier, was ohne Grafik feststeht.
import { describe, expect, it } from 'vitest';
import { CameraRig } from '../src/render/CameraRig.js';
import { SOFT } from '../src/render/softbackdrop.js';
import { NET_DEPTH, PITCHES } from '../src/sim/pitch.js';

describe('Unscharfe Kulisse in Wiederholungen', () => {
  it('beginnt auf jedem Platz erst hinter dem Tornetz, auch an der Oberkante (dort zählt der Boden, den man durch das Netz sieht)', () => {
    const rig = new CameraRig();
    rig.setAngle(0.7, 1.5); // Winkel der Wiederholung (main.js REPLAY_CAM)
    for (const p of Object.values(PITCHES)) expect((p.goalDepth ?? NET_DEPTH) + (p.goalHeight * Math.abs(rig.offset.x)) / rig.offset.y, p.id).toBeLessThanOrEqual(SOFT.from);
    expect(SOFT.to).toBeGreaterThan(SOFT.from);
  });
  it('ist auf keiner Stufe so weit, dass zwischen den drei Abfragen je Seite ein Bildpunkt ausgelassen wird', () => {
    expect((SOFT.radius * 500) / 3).toBeLessThan(2); // 500 = größte interne Bildhöhe (quality.js)
  });
});
