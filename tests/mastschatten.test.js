import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { MASTS } from '../src/render/lighting.js';
import { MatchView } from '../src/render/MatchView.js';

// Mastschatten (Roadmap 72): Unter Flutlicht wirft jede Figur von jedem Mast einen schwachen Schatten, vom Mast weg.
const was = MASTS.on;
afterEach(() => (MASTS.on = was));
const view = () => {
  const v = Object.create(MatchView.prototype), list = [];
  Object.assign(v, { masts: [], blobIndex: 0, blobs: { setMatrixAt: (i, m) => (list[i] = m.clone()), instanceColor: { setX() {} } }, list });
  return v;
};
const heads = [[-60, 26, -40], [60, 26, -40], [0, 4, -20]];

describe('Mastschatten', () => {
  it('nur abends, nur von hohen Masten, nur mit Schalter', () => {
    const v = view();
    MASTS.on = true;
    v.setMasts({ flood: 1 }, { heads });
    expect(v.masts).toHaveLength(2);
    v.setMasts({ flood: 0 }, { heads });
    expect(v.masts).toHaveLength(0);
    MASTS.on = false;
    v.setMasts({ flood: 1 }, { heads });
    expect(v.masts).toHaveLength(0);
  });

  it('beginnt am Fuß, zeigt vom Mast weg und wird nicht länger als erlaubt', () => {
    MASTS.on = true;
    const v = view();
    v.setMasts({ flood: 1 }, { heads });
    v.blob({ lift: 0 }, 10, 5);
    expect(v.list).toHaveLength(3); // Kontaktfleck + zwei Masten
    v.masts.forEach(([mx, , mz], i) => {
      const a = new THREE.Vector3(-0.5, 0, 0).applyMatrix4(v.list[i + 1]), b = new THREE.Vector3(0.5, 0, 0).applyMatrix4(v.list[i + 1]);
      expect(Math.hypot(a.x - 10, a.z - 5)).toBeLessThan(1e-6);
      expect(a.distanceTo(b)).toBeLessThanOrEqual(MASTS.max + 1e-6);
      expect((b.x - a.x) * (10 - mx) + (b.z - a.z) * (5 - mz)).toBeGreaterThan(0);
    });
  });
});
