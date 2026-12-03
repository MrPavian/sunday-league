// FIS 2.0 Schritt 4: Feinrollen aus der Formation (sim/roles.js) für jedes System jedes Formats.
import { describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setSystem } from '../src/sim/plan.js';
import { teamRoles } from '../src/sim/roles.js';
import { SYSTEMS } from '../src/sim/tactics.js';

const pitchFor = { 4: 'hinterhof', 5: 'parkplatz', 7: 'rasenplatz', 9: 'sportplatz', 11: 'grossfeld' };
const rolesOf = (format, system) => {
  const m = createMatch({ seed: 7, pitch: PITCHES[pitchFor[format]], human: false });
  if (system !== Object.keys(SYSTEMS[format])[0]) setSystem(m, 0, system);
  const r = teamRoles(m, 0);
  const list = m.players.filter((p) => p.team === 0).map((p) => r.get(p.id));
  return list.map((x) => x.role).sort().join(' ');
};

describe('Feinrollen', () => {
  it('Großfeld: 4-4-2, 4-3-3, 4-2-3-1, 3-5-2', () => {
    expect(rolesOf(11, '4-4-2')).toBe('8 8 AV AV FL FL IV IV MS MS TW');
    expect(rolesOf(11, '4-3-3')).toBe('6 8 8 AV AV FS FS IV IV MS TW');
    expect(rolesOf(11, '4-2-3-1')).toBe('10 6 6 AV AV FL FL IV IV MS TW');
    expect(rolesOf(11, '3-5-2')).toBe('6 8 8 FL FL IV IV IV MS MS TW');
  });

  it('jedes System jedes Formats: alle Spieler haben eine Rolle, genau ein Torwart', () => {
    const known = new Set(['TW', 'IV', 'AV', '6', '8', '10', 'FL', 'MS', 'FS']);
    for (const [format, systems] of Object.entries(SYSTEMS)) {
      if (!pitchFor[format]) continue;
      for (const system of Object.keys(systems)) {
        const roles = rolesOf(+format, system).split(' ');
        expect(roles.length, `${format} ${system}`).toBe(+format);
        expect(roles.filter((r) => r === 'TW').length).toBe(1);
        for (const r of roles) expect(known.has(r), `${format} ${system} ${r}`).toBe(true);
      }
    }
  });

  it('Seiten: links und rechts gespiegelt, Mitte in der Mitte', () => {
    const m = createMatch({ seed: 7, pitch: PITCHES.grossfeld, human: false });
    const r = teamRoles(m, 0);
    const av = m.players.filter((p) => p.team === 0 && r.get(p.id).role === 'AV').map((p) => r.get(p.id).side).sort();
    expect(av).toEqual(['L', 'R']);
    expect(r.get(m.players.find((p) => p.team === 0 && p.role === 'gk').id).side).toBe('C');
  });
});
