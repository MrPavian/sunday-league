// Kunstrasen (career/kunstrasen.js, ROADMAP 73): etwa jeder zehnte Gegner, der eigene Platz nach dem Ausbau, ab der 3. Liga nie.
import { afterEach, describe, expect, it } from 'vitest';
import { clubById, createCareer, humanClub, nextPitch, startWeek } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { ARTIFICIAL, hasArtificial, turfOf } from '../src/career/kunstrasen.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { gamePuddles } from '../src/sim/ground.js';
import { PITCHES } from '../src/sim/pitch.js';

const was = ARTIFICIAL.on;
afterEach(() => (ARTIFICIAL.on = was));

function at(level) {
  const c = createCareer({ seed: 7 });
  moveTo(c, ensureLeagues(c)[level][3].id, level);
  startWeek(c);
  return c;
}

describe('Kunstrasen', () => {
  it('ungefähr jeder zehnte Verein, fest je Verein, im Pokal derselbe Platz', () => {
    ARTIFICIAL.on = true;
    const c = at(5), clubs = Array.from({ length: 2000 }, (_, i) => ({ id: `verein-${i}` })), with_ = clubs.filter((k) => hasArtificial(c, k, 5));
    expect(with_.length / clubs.length).toBeGreaterThan(0.08);
    expect(with_.length / clubs.length).toBeLessThan(0.12);
    expect(with_.every((k) => hasArtificial(c, { id: `pokal-kreis-${k.id}` }, 5))).toBe(true);
    expect(clubs.some((k) => hasArtificial(c, k, 10))).toBe(false); // ab der 3. Liga Naturrasen
  });

  it('der eigene Ausbau verändert den Boden im Spiel, nur wo Rasen liegt', () => {
    ARTIFICIAL.on = true;
    const c = at(6), me = humanClub(c), f = c.fixtures[0].find((x) => x.home === me.id || x.away === me.id);
    [f.home, f.away] = [me.id, f.home === me.id ? f.away : f.home];
    expect(nextPitch(c).surface.id).toBe('grass');
    c.facilities = { ...c.facilities, built: { ...c.facilities?.built, kunstrasen: true } };
    expect(nextPitch(c).surface.id).toBe('artificial');
    expect(nextPitch(c).surface.name).toMatch(/Kunstrasen|artificial/);
    expect(turfOf(c, me, PITCHES.ascheplatz).surface.id).toBe('ash');
    ARTIFICIAL.on = false;
    expect(nextPitch(c).surface.id).toBe('grass');
    expect(clubById(c, me.id)).toBe(me);
  });

  it('bei Regen keine Pfützen, die den Ball stoppen', () => {
    const wet = (surface) => gamePuddles({ ...PITCHES.rasenplatz, visual: 'rain', surface: { ...surface, wet: true } });
    expect(wet(PITCHES.rasenplatz.surface).length).toBeGreaterThan(0);
    expect(wet({ id: 'artificial' })).toEqual([]);
  });
});
