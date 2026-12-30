// Pixel-Symbole in den Menüs (ui/ds.js, ROADMAP 72 d)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { icon, ICON_NAMES, okSign, PIXEL, sign, starText, stars } from '../src/ui/ds.js';

const was = PIXEL.on;
afterEach(() => {
  PIXEL.on = was;
});
const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(`${dir}/${f}`).isDirectory() ? files(`${dir}/${f}`) : f.endsWith('.js') ? [`${dir}/${f}`] : []));

describe('Pixel-Symbole', () => {
  it('jedes Symbol ist gezeichnet, passt in sein Raster und wird irgendwo gebraucht', () => {
    const code = files('src/ui').filter((f) => !f.endsWith('StyleGuide.js')).map((f) => readFileSync(f, 'utf8').replace(/^const ICONS = \{[\s\S]*?^\};/m, '')).join('\n');
    for (const name of ICON_NAMES) {
      const svg = icon(name);
      const n = Number(svg.match(/viewBox="0 0 (\d+) \1"/)[1]);
      const cells = [...svg.matchAll(/<rect x="(\d+)" y="(\d+)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
      expect(cells.length, name).toBeGreaterThan(5);
      expect(Math.max(...cells.flat()), name).toBeLessThan(n);
      expect(code.includes(`'${name}'`), name).toBe(true);
    }
  });

  it('ausgeschaltet steht das alte Zeichen da, eingeschaltet das Symbol mit Text für Vorleseprogramme', () => {
    PIXEL.on = false;
    expect([sign('check', '✓'), sign('sun'), okSign(false), stars(3)]).toEqual(['✓', '', '✗', '★★★☆☆']);
    PIXEL.on = true;
    expect(sign('check', '✓')).toMatch(/^<svg .*aria-hidden="true"/);
    expect(okSign(true)).toContain('aria-label="erfüllt"');
    expect(okSign(false)).toContain('aria-label="fehlt"');
    expect(stars(3)).toContain('aria-label="3 von 5 Sternen"');
    expect(stars(3).match(/<svg/g)).toHaveLength(5);
    expect(starText(3)).toBe('★★★☆☆'); // Auswahllisten können nur Schrift
  });
});
