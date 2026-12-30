// Dünner Rasen im Strafraum (render/textures.js, THIN): nur dort, wo die Studie ihn misst, der übrige Boden bleibt Pixel für Pixel gleich.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeLawnTexture, THIN } from '../src/render/textures.js';
import { createRng } from '../src/core/rng.js';
import { PITCHES } from '../src/sim/pitch.js';

const was = THIN.on;
afterEach(() => ((THIN.on = was), vi.unstubAllGlobals()));

const T = 12;
function pixels(pitch, on, arena = false) {
  let img;
  const ctx = { createImageData: (w, h) => (img = { data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
  THIN.on = on;
  const width = 2 * pitch.halfLength + 20, depth = 2 * pitch.halfWidth + 16;
  makeLawnTexture(createRng(5), { width, depth, pitch, texelsPerMeter: T, arena });
  return { data: img.data, W: Math.round(width * T), H: Math.round(depth * T), width, depth };
}
// Anteil veränderter Bildpunkte in einem Rechteck (Weltkoordinaten)
function changed(a, b, x0, x1, z0, z1) {
  let n = 0, all = 0;
  for (let y = Math.round((z0 + a.depth / 2) * T); y < (z1 + a.depth / 2) * T; y++)
    for (let x = Math.round((x0 + a.width / 2) * T); x < (x1 + a.width / 2) * T; x++, all++) {
      const i = (y * a.W + x) * 4;
      if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1]) n++;
    }
  return n / all;
}

describe('Dünner Rasen im Strafraum', () => {
  it('Großfeld: Strafraum am dünnsten, Torraum weniger, das übrige Feld bleibt genau gleich', () => {
    const p = PITCHES.grossfeld, hl = p.halfLength, a = pixels(p, false), b = pixels(p, true);
    for (const s of [-1, 1]) {
      const rect = (d0, d1, z) => changed(a, b, Math.min(s * (hl - d0), s * (hl - d1)), Math.max(s * (hl - d0), s * (hl - d1)), -z, z);
      const box = rect(6.5, 14, 9), goal = rect(1, 5, 8);
      expect(box).toBeGreaterThan(0.2);
      expect(box).toBeLessThan(0.5);
      expect(goal).toBeGreaterThan(0.05);
      expect(goal).toBeLessThan(box);
    }
    expect(changed(a, b, -(hl - 19), hl - 19, -p.halfWidth - 6, p.halfWidth + 6)).toBe(0);
    expect(changed(a, b, -hl, hl, 21, p.halfWidth + 6)).toBe(0);
  });
  it('Stadion: gepflegter, also weniger dünne Stellen', () => {
    const p = PITCHES.grossfeld, hl = p.halfLength, a = pixels(p, false), at = (o) => changed(a, o, hl - 14, hl - 6.5, -9, 9);
    expect(at(pixels(p, true, true))).toBeLessThan(0.6 * at(pixels(p, true)));
  });
});
