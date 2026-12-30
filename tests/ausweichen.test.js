// Über die Grätsche springen (ROADMAP 57, render/reactions.js slideDodger, render/player/animate.js hopLayer): nur Darstellung.
import { describe, expect, it } from 'vitest';
import { animatePlayer, BONES, createPlayerModel } from '../src/render/PlayerModel.js';
import { slideDodger } from '../src/render/reactions.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02, belly: 0.3, bald: false, beard: false };
const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const base = { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', speed: 4 };

describe('Über die Grätsche springen', () => {
  it('nur bei verfehlter Grätsche mit Ausweichendem', () => {
    expect(slideDodger({ state: 'tackle', tackleWon: 'missed', tackleHits: [7] })).toBe(7);
    expect(slideDodger({ state: 'tackle', tackleWon: true, tackleHits: [] })).toBeNull();
    expect(slideDodger({ state: 'poke', tackleWon: 'missed', tackleHits: [7] })).toBeNull();
    expect(slideDodger({ state: 'tackle', tackleWon: false, tackleHits: [] })).toBeNull();
  });

  it('kommt in echten Spielen vor (gemessen 2026-12-22: 6 in 50 Spielen je 120 s; Rasenplatz Seed 143 nach 36 s)', () => {
    // Seed 124 statt 109 (Nutzer-OK 2026-12-22, Ermüdung Kurzformat); 129 statt 124 (Nutzer-OK 2026-12-22, FIRST_TOUCH an); 140 statt 129
    // (Nutzer-OK 2026-12-26, Körperkontakt contact.js: 9 in 60 Spielen); 143 statt 140 (Aufstellen lineup.js: 8 in 51 Spielen).
    const m = createMatch({ seed: 143, pitch: PITCHES.rasenplatz, human: false, aiCoach: false });
    let found = null;
    while (m.phase !== 'ended' && m.time < 120 && found == null) {
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
      found = m.players.map(slideDodger).find((id) => id != null) ?? null;
    }
    expect(found).not.toBeNull();
    expect(m.players.find((p) => p.id === found)?.state).toBe('normal'); // der Ausweichende steht und hüpft
  }, 120000);

  it('Pose: hebt ab, Knie angezogen, landet wieder; Knochen endlich', () => {
    const m = createPlayerModel(look, kit);
    animatePlayer(m, { ...base, speed: 0 });
    const stand = m.bones.hips.position.y;
    animatePlayer(m, { ...base, speed: 0, hop: 0.5 });
    for (const n of BONES) for (const v of [m.bones[n].rotation.x, m.bones[n].position.y]) expect(Number.isFinite(v)).toBe(true);
    expect(m.bones.hips.position.y).toBeGreaterThan(stand + 0.25);
    expect(m.bones.lowerLegL.rotation.x).toBeGreaterThan(1);
    animatePlayer(m, { ...base, speed: 0, hop: 0 });
    expect(m.bones.hips.position.y).toBeCloseTo(stand, 2);
  });
});
