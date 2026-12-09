import { describe, expect, it } from 'vitest';
import { PRESSER, profilesOf } from '../src/sim/profiles.js';

// Pressingspezialist (profiles.js PRESSER): nur aus vorhandenen Werten abgeleitet, kein Torwart.
const mk = (attrs, extra = {}) => ({ name: 'Testspieler', position: 'mid', age: 26, attrs: { technique: 0.5, passing: 0.5, shooting: 0.5, tackling: 0.5, heading: 0.5, ...attrs }, traits: [], ...extra });

describe('Pressingspezialist', () => {
  it('ist eingeschaltet, ohne Bevorzugung im Pressing-Stil', () => {
    expect(PRESSER.on).toBe(true);
    expect(PRESSER.pull).toBe(0);
  });
  it('laufstark (Tempo + Ausdauer) wird Pressingspezialist, langsam nicht', () => {
    expect(profilesOf(mk({ pace: 0.7, stamina: 0.7 }))).toContain('presser');
    expect(profilesOf(mk({ pace: 0.4, stamina: 0.4 }))).not.toContain('presser');
  });
  it('Pferdelunge mit ordentlichem Tempo reicht', () => {
    expect(profilesOf(mk({ pace: 0.5, stamina: 0.4 }, { traits: ['pferdelunge'] }))).toContain('presser');
    expect(profilesOf(mk({ pace: 0.3, stamina: 0.4 }, { traits: ['pferdelunge'] }))).not.toContain('presser');
  });
  it('nie der Torwart; Schalter aus vergibt das Profil nicht', () => {
    expect(profilesOf(mk({ pace: 0.8, stamina: 0.8 }, { position: 'gk' }))).not.toContain('presser');
    PRESSER.on = false;
    try { expect(profilesOf(mk({ pace: 0.8, stamina: 0.8 }))).not.toContain('presser'); } finally { PRESSER.on = true; }
  });
});
