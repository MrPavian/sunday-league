// Abstand der Spielkamera (Einstellung, ROADMAP 76): nah, normal, weit; Vorgabe normal; WIDE stellt große Bildschirme auf weit.
import { afterEach, describe, expect, it } from 'vitest';
import { CAMERA_RANGE, cameraViewHeight, setCameraRange } from '../src/render/quality.js';
import { cameraRange, setCameraRangePref, WIDE } from '../src/ui/prefs.js';

afterEach(() => {
  setCameraRange('normal');
  setCameraRangePref('normal');
  WIDE.on = false;
});

describe('Abstand der Kamera', () => {
  it('ohne Wahl normal, mit WIDE auf großen Bildschirmen quer weit, am Handy nie', () => {
    WIDE.on = false;
    expect(cameraRange(1280, 800)).toBe('normal');
    WIDE.on = true;
    expect(cameraRange(1280, 800)).toBe('weit');
    expect(cameraRange(800, 1280)).toBe('normal'); // hochkant
    expect(cameraRange(915, 412)).toBe('normal'); // Handy quer
    setCameraRangePref('nah');
    expect(cameraRange(1280, 800)).toBe('nah'); // die eigene Wahl geht vor
    setCameraRangePref('quatsch');
    expect(cameraRange(915, 412)).toBe('normal');
  });
  it('normal ändert nichts, weit zeigt am Tablet so viel Platz wie das Handy quer', () => {
    const normal = cameraViewHeight(15 + 3);
    setCameraRange('weit');
    const weit = cameraViewHeight(15 + 3);
    expect(weit / normal).toBeCloseTo(CAMERA_RANGE.weit, 6);
    expect((weit * 1280) / 800 / ((normal * 915) / 412)).toBeGreaterThan(0.95);
    setCameraRange('nah');
    expect(cameraViewHeight(18)).toBeLessThan(normal);
    setCameraRange('normal');
    expect(cameraViewHeight(18)).toBe(normal);
  });
});
