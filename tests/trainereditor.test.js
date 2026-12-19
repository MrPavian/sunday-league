// Trainer-Editor (ROADMAP Punkt 45): Frisur, Größe und Statur wählbar; die Figur zeigt die gewählte Frisur.
import { describe, expect, it } from 'vitest';
import { createCoachPlayer } from '../src/career/personal.js';
import { createPlayerModel } from '../src/render/PlayerModel.js';

const kit = { shirt: 0xf2efe6, shorts: 0x1c1c1c, socks: 0xf2efe6, pattern: 'uni' };
const base = { skin: 0xe0b090, hair: 0x3a2a1a, bald: false, beard: false };
const verts = (look) => createPlayerModel(look, kit, {}).mesh.geometry.attributes.position.count;

describe('Trainer-Editor', () => {
  it('gewählte Frisur, Größe und Statur kommen beim Spielertrainer an', () => {
    const p = createCoachPlayer({ first: 'Erika', last: 'Test', age: 32, style: 'spielmacher', look: { ...base, style: 'afro', height: 1.05, belly: 0.75 } }, 7);
    expect(p.look).toMatchObject({ style: 'afro', height: 1.05, belly: 0.75 });
    // Die Frisur ändert keine Werte; Größe und Statur gehen wie bei allen Spielern in „Körper“ ein (sim/strength.js).
    const noStyle = createCoachPlayer({ first: 'Erika', last: 'Test', age: 32, style: 'spielmacher', look: { ...base, height: 1.05, belly: 0.75 } }, 7);
    expect(noStyle.look.style).toBeUndefined();
    expect(noStyle.attrs).toEqual(p.attrs);
    const small = createCoachPlayer({ first: 'Erika', last: 'Test', age: 32, style: 'spielmacher', look: { ...base, height: 0.95, belly: 0.75 } }, 7);
    expect(p.attrs.strength).toBeGreaterThan(small.attrs.strength);
  });

  it('die Figur zeigt die gewählte Frisur; ohne Wahl bleibt der Würfel', () => {
    const afro = verts({ ...base, style: 'afro' });
    const buzz = verts({ ...base, style: 'buzz' });
    expect(afro).not.toBe(buzz);
    expect(verts({ ...base, style: 'gibtsnicht' })).toBe(verts(base));
  });
});
