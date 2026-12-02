// Profile relativ zum Niveau (Balancing-QA V7, docs/BALANCING-QA-19-V7-PROFILE.md).
import { afterEach, describe, expect, it } from 'vitest';
import { PROFILE_NIVEAU, profilesOf } from '../src/sim/profiles.js';
import { lifted } from '../src/sim/niveau.js';

const SAVED = { ...PROFILE_NIVEAU };
afterEach(() => Object.assign(PROFILE_NIVEAU, SAVED));

const base = { name: 'Testspieler Tor', position: 'mid', age: 26, traits: [], attrs: { pace: 0.5, stamina: 0.5, strength: 0.5, technique: 0.5, passing: 0.55, shooting: 0.4, tackling: 0.45, heading: 0.4, keeping: 0.1 } };
const fresh = (p) => ({ ...p, attrs: { ...p.attrs } });

describe('PROFILE_NIVEAU', () => {
  it('ist eingeschaltet', () => expect(PROFILE_NIVEAU.on).toBe(true));

  it('ein angehobener Spieler hat dieselben Profile wie ohne Aufschlag', () => {
    const own = profilesOf(fresh(base));
    expect(profilesOf(fresh(lifted(base, 8)))).toEqual(own);
    expect(profilesOf(fresh(lifted(base, 5)))).toEqual(own);
  });

  it('Schalter aus: Aufschlag macht ihn zum Spielmacher', () => {
    PROFILE_NIVEAU.on = false;
    expect(profilesOf(fresh(base))).not.toContain('spielmacher');
    expect(profilesOf(fresh(lifted(base, 8)))).toContain('spielmacher');
  });
});
