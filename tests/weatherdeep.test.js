import { describe, expect, it } from 'vitest';
import { createCareer, humanClub, prepareMatch } from '../src/career/career.js';
import { facilities } from '../src/career/facilities.js';
import { applyWeather, deepGround, HEAVY_DRAIN, SNOW_DRAIN } from '../src/career/weather.js';
import { rollDistance, rollSpeedFor } from '../src/sim/ball.js';
import { PITCHES } from '../src/sim/pitch.js';
import { SURFACES } from '../src/sim/surfaces.js';

const rain = (month) => ({ id: 'regen', month, temp: 8, leaves: false, windDir: 1 });

describe('Tiefer Platz (ROADMAP 11.17 Punkt 9)', () => {
  it('Regen im Herbst und Winter auf Rasen: Ball bremst stärker, Laufen kostet mehr', () => {
    const p = applyWeather(PITCHES.rasenplatz, rain(11));
    expect(p.surface.deep).toBe(true);
    expect(p.surface.rollDecel).toBeGreaterThan(PITCHES.rasenplatz.surface.rollDecel);
    expect(p.heavy).toBe(HEAVY_DRAIN);
  });
  it('Regen im Spätsommer: nur nass, der Ball rutscht schneller', () => {
    const p = applyWeather(PITCHES.rasenplatz, rain(9));
    expect(p.surface.deep).toBeUndefined();
    expect(p.surface.rollDecel).toBeLessThan(PITCHES.rasenplatz.surface.rollDecel);
    expect(p.heavy).toBe(1);
  });
  it('nasser Boden: Pässe kommen schneller an als gedacht, der Boden wird nicht holpriger', () => {
    const dry = PITCHES.grossfeld.surface, wet = applyWeather(PITCHES.grossfeld, rain(9)).surface;
    expect(wet.wet).toBe(true);
    expect(wet.bumpiness).toBe(dry.bumpiness);
    expect(rollSpeedFor(20, 0, wet)).toBeCloseTo(rollSpeedFor(20, 0, dry), 6); // gleich fest geschlagen …
    expect(rollDistance(rollSpeedFor(20, 0, wet), 60, wet)).toBeGreaterThan(22); // … rollt aber weiter
  });
  it('Kunstrasen und Asphalt werden nicht tief', () => {
    expect(deepGround(rain(11), SURFACES.artificial.id)).toBe(false);
    expect(deepGround(rain(11), SURFACES.asphalt.id)).toBe(false);
    expect(deepGround(rain(11), SURFACES.ash.id)).toBe(true);
    expect(deepGround({ ...rain(11), id: 'sonne' }, SURFACES.grass.id)).toBe(false);
  });
});

describe('Schnee und Rasenheizung (Master-Test W1, W2)', () => {
  const winter = (id) => ({ id, month: 3, temp: -2, leaves: false, windDir: 1 });

  it('Schnee kostet beim Laufen mehr Kraft, Frost nicht', () => {
    expect(applyWeather(PITCHES.rasenplatz, winter('schnee')).heavy).toBe(SNOW_DRAIN);
    expect(applyWeather(PITCHES.rasenplatz, winter('frost')).heavy).toBe(1);
  });
  it('im Schnee geraten Pässe zu kurz: Die Spieler gleichen nur einen Teil der Extrabremsung aus', () => {
    const normal = PITCHES.grossfeld.surface, snow = applyWeather(PITCHES.grossfeld, winter('schnee')).surface;
    const reach = (surface) => rollDistance(rollSpeedFor(20, 0, surface), 60, surface);
    expect(reach(normal)).toBeCloseTo(20, 1);
    expect(reach(snow)).toBeGreaterThan(10);
    expect(reach(snow)).toBeLessThan(18);
  });
  it('mit Rasenheizung bleibt der Boden bei Schnee und Frost wie bei Sonne, es schneit trotzdem', () => {
    for (const id of ['schnee', 'frost']) {
      const p = applyWeather(PITCHES.grossfeld, winter(id), true);
      expect(p.surface).toEqual(PITCHES.grossfeld.surface);
      expect(p.heavy).toBe(1);
      expect(p.heated).toBe(true);
      expect(p.visual).toBe(id === 'schnee' ? 'snow' : 'frost');
    }
    expect(applyWeather(PITCHES.rasenplatz, rain(11), true).surface.deep).toBe(true); // gegen Regen hilft sie nicht
    expect(applyWeather(PITCHES.rasenplatz, rain(11), true).heated).toBe(false);
  });
  it('beheizt spielt, wer die Heizung gebaut hat, und jeder Gegner ab der 2. Liga', () => {
    const c = createCareer({ seed: 7 });
    const me = humanClub(c).id;
    const foe = c.clubs.find((x) => !x.human).id;
    c.week.weather = winter('schnee');
    const heated = (home, away) => prepareMatch(c, { home, away, result: null }).pitch.heated;
    expect(heated(me, foe)).toBe(false);
    expect(heated(foe, me)).toBe(false);
    c.level = 11;
    expect(heated(foe, me)).toBe(true);
    expect(heated(me, foe)).toBe(false);
    facilities(c).built.rasenheizung = c.season;
    expect(heated(me, foe)).toBe(true);
  });
});
