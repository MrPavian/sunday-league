// Barrierefreiheit (ui/ds.js, ROADMAP Punkt 58): Textgröße und reduzierte Bewegung werden gemerkt und als Attribut gesetzt;
// der Gewitterblitz flackert nicht mehr.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { applyAccess, contrastHigh, motionReduced, setContrastHigh, setMotionReduced, setTextSize, textSize } from '../src/ui/ds.js';

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
afterEach(() => store.clear());

describe('Barrierefreiheit', () => {
  it('Textgröße und Bewegung: gemerkt, unbekannte Werte fallen auf normal zurück, Attribute am Wurzelelement', () => {
    const root = { dataset: {} };
    expect(textSize()).toBe('normal');
    expect(motionReduced()).toBe(false);
    setTextSize('sehrgross');
    setMotionReduced(true);
    applyAccess(root);
    expect(root.dataset).toEqual({ textsize: 'sehrgross', motion: 'reduced', contrast: 'normal' });
    setTextSize('riesig');
    expect(textSize()).toBe('normal');
  });

  it('Kontrast: gemerkt und als Attribut gesetzt; CSS hebt Nebentext und Linien an', () => {
    const root = { dataset: {} };
    expect(contrastHigh()).toBe(false);
    setContrastHigh(true);
    applyAccess(root);
    expect(root.dataset.contrast).toBe('hoch');
    const ds = readFileSync(new URL('../src/ds.css', import.meta.url), 'utf8');
    expect(ds).toMatch(/data-contrast="hoch"\] \{[^}]*--ink-2: rgba\(255, 255, 255, 0\.95\)/);
  });

  it('CSS: Vergrößerung für Menüs (ohne Navigationsleiste), reduzierte Bewegung auch per Einstellung, Blitz ohne Flackern', () => {
    const ds = readFileSync(new URL('../src/ds.css', import.meta.url), 'utf8');
    const style = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    expect(ds).toMatch(/data-textsize="gross"[^{]*\{ zoom: 1\.15; \}/);
    expect(ds).toMatch(/data-textsize="sehrgross"[^{]*\{ zoom: 1\.3; \}/);
    expect(ds).not.toMatch(/data-textsize="[a-z]+"\] :is\([^)]*#club,/);
    expect(ds).toMatch(/data-motion="reduced"\] \*[^{]*\{ animation-duration: 0\.01ms/);
    const kf = style.match(/@keyframes lightning \{([^}]*\}[^}]*)\}/)[1];
    expect((kf.match(/opacity/g) ?? []).length).toBe(2); // ein Aufhellen, kein zweiter Blitz
  });
});
