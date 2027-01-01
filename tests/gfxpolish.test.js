// Grafik-Politur (ROADMAP 72 b): Abendlicht, Halme, Hallenglanz, Vordergrund. Aus heißt unverändert; an bleibt alles hell genug und billig.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createRng } from '../src/core/rng.js';
import { PITCHES } from '../src/sim/pitch.js';
import { LAMPS, MOODS, resolveLighting, TIME_IDS, VENUES } from '../src/render/lighting.js';
import { GLOSS, makeHallTexture, makeLawnTexture, makeParkGrassTexture, TURF } from '../src/render/textures.js';
import { FRONT, hallFront, yardFront } from '../src/render/venues/scenery.js';
import { QUALITY } from '../src/render/quality.js';

const before = [LAMPS, TURF, GLOSS, FRONT].map((s) => [s, s.on]);
afterEach(() => before.forEach(([s, on]) => (s.on = on)));
let image = null;
beforeAll(() => vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData: (img) => (image = img) }) }) }));

describe('Abendlicht nach Lichtart', () => {
  it('tagsüber und in der Halle ändert es nichts, aus bleibt es überall beim alten Licht', () => {
    for (const venue of Object.keys(VENUES)) for (const mood of Object.keys(MOODS)) for (const time of TIME_IDS) {
      LAMPS.on = false;
      const old = resolveLighting({ venue, mood, time });
      expect([old.floodBase, old.reach]).toEqual([null, 1]);
      LAMPS.on = true;
      if (time !== 'EVENING' || VENUES[venue].indoor) expect(resolveLighting({ venue, mood, time })).toEqual(old);
    }
  });
  it('auf dem Spielfeld nirgends unter 0,6 (Nutzerbefund „viel zu düster“), die Umgebung bleibt dunkler, Laternen sind warm', () => {
    for (const base of Object.values(LAMPS.base)) {
      expect(Math.min(...base)).toBeGreaterThan(0.6);
      base.forEach((v, i) => expect(v).toBeGreaterThan(LAMPS.night[i]));
    }
    for (const k of ['street', 'yard']) expect(LAMPS.pool[k][0] / LAMPS.pool[k][2]).toBeGreaterThan(1.5);
    expect(LAMPS.pool.stadium[2]).toBeGreaterThanOrEqual(LAMPS.pool.stadium[0]);
  });
});

describe('Bodentexturen', () => {
  const paint = (make, sw, on) => { sw.on = on; make(); return image.data.slice(); };
  const ratio = (a, b) => { let lo = 9, hi = 0, diff = 0; for (let i = 1; i < a.length; i += 4) { if (a[i] < 20 || a[i] > 200) continue; const q = b[i] / a[i]; lo = Math.min(lo, q); hi = Math.max(hi, q); if (Math.abs(q - 1) > 0.06) diff++; } return { lo, hi, share: diff / (a.length / 4) }; };
  const size = (pitch) => ({ width: pitch.halfLength * 2 + 6, depth: pitch.halfWidth * 2 + 6, pitch, goalX: pitch.halfLength });
  it('Halme ändern nur die Helligkeit, höchstens um ein Fünftel, und nur einen Teil der Texel', () => {
    for (const make of [() => makeLawnTexture(createRng(3), size(PITCHES.rasenplatz)), () => makeParkGrassTexture(createRng(3), size(PITCHES.park))]) {
      const r = ratio(paint(make, TURF, false), paint(make, TURF, true));
      expect(r.lo).toBeGreaterThan(0.78);
      expect(r.hi).toBeLessThan(1.22);
      expect(r.share).toBeGreaterThan(0.01);
      expect(r.share).toBeLessThan(0.35);
    }
  });
  it('Hallenglanz hellt nur auf, und zwar nur auf dem Parkett', () => {
    const make = () => makeHallTexture(createRng(3), size(PITCHES.halle)), a = paint(make, GLOSS, false), b = paint(make, GLOSS, true), W = image.width, H = image.height, { halfWidth } = PITCHES.halle;
    let lit = 0;
    for (let i = 0; i < a.length; i += 4) {
      expect(b[i] >= a[i]).toBe(true);
      if (b[i] === a[i]) continue;
      lit++;
      expect(Math.abs((Math.floor(i / 4 / W) / H - 0.5) * (halfWidth * 2 + 6))).toBeLessThan(halfWidth + 0.2);
    }
    expect(lit).toBeGreaterThan(0);
  });
});

describe('Vordergrund in Halle und Hinterhof', () => {
  it('liegt ganz vor dem Platz und ist je ein Objekt mit höchstens 800 Dreiecken', () => {
    const hw = { halle: PITCHES.halle.halfWidth, hinterhof: PITCHES.hinterhof.halfWidth };
    for (const [name, build] of [['halle', (r) => hallFront(r, 52, 15, hw.halle)], ['hinterhof', (r) => yardFront(r, hw.hinterhof + 3)]]) {
      const root = new THREE.Group();
      build(root);
      expect(root.children.length, name).toBe(1);
      const g = root.children[0].geometry;
      g.computeBoundingBox();
      expect(g.boundingBox.min.z, name).toBeGreaterThan(hw[name] + 1.5);
      expect(g.attributes.position.count / 3, name).toBeLessThan(800);
    }
  });
});

it('Spiegelungen nur auf starken Rechnern, nie auf dem Handy', () => {
  expect(Object.entries(QUALITY).filter(([, q]) => q.mirror).map(([id]) => id)).toEqual(['PC_HIGH', 'PC_ULTRA']);
});
