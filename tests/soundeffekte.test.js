// Mehr Soundeffekte (audio/Sound.js, ROADMAP 60): Abseits-Doppelpfiff, geblockter Schuss, Ball an die Bande, Raunen bei
// Verletzung. Ein ganzes Spiel ohne Ton: Die Klänge kommen, aber nicht als Dauerfeuer.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

globalThis.window ??= { addEventListener() {} };
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { Sound } = await import('../src/audio/Sound.js');

// Klangmethoden zählen statt spielen.
function counting() {
  const s = new Sound();
  const calls = {};
  s.ctx = {};
  s.silent = () => false;
  s.setCrowd = () => {};
  for (const k of Object.getOwnPropertyNames(Sound.prototype)) {
    if (['constructor', 'handle', 'silent', 'setCrowd', 'update', 'start', 'gain', 'applyGain', 'setLevel', 'setVolume', 'toggleMute'].includes(k)) continue;
    s[k] = (...a) => {
      const key = k === 'whistle' ? `whistle:${a[0] ?? 'short'}` : k;
      calls[key] = (calls[key] ?? 0) + 1;
    };
  }
  return { s, calls };
}

function play(pitchId, seed) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = systemFormation(format, t0.system).map((f) => f.role);
  const m = createMatch({ seed, pitch, human: false, aiCoach: false,
    teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: generateTeam(createRng(seed + 1000 + k), TEAM_PRESETS[k], roles).players, tactic: { system: t0.system, style: 'ausgewogen' } })) });
  const { s, calls } = counting();
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    s.handle(m, 0);
    m.events.length = 0;
  }
  return calls;
}

describe('Soundeffekte', () => {
  it('Halle: Bande klopft, aber nicht bei jedem Schritt', () => {
    const c = play('halle', 3);
    expect(c.board ?? 0).toBeGreaterThan(0);
    expect(c.board).toBeLessThan(150);
  }, 120000);

  it('Großfeld: Abseits mit Doppelpfiff, Blocks dumpf; keine Bande', () => {
    let off = 0, block = 0, board = 0;
    for (const seed of [1, 2, 3]) {
      const c = play('grossfeld', seed);
      off += c['whistle:offside'] ?? 0;
      block += c.block ?? 0;
      board += c.board ?? 0;
    }
    expect(off).toBeGreaterThan(0);
    expect(block).toBeGreaterThan(0);
    expect(board).toBe(0);
  }, 240000);
});

describe('Ball im Fangzaun', () => {
  it('rasselt je nach Tempo, an der Bande klopft es, ohne Einschlag ist es still', () => {
    const { s } = counting(), noise = [];
    let board = 0;
    s.fence = Sound.prototype.fence;
    s.ctx = { currentTime: 0 };
    s.noise = (...a) => noise.push(a[4]);
    s.board = () => board++;
    s.ear = { x: 0, z: 0, half: 14 };
    s.fence(null);
    s.fence({ x: 30, z: 2, v: 1, flank: false }); // kullert nur dagegen
    expect([noise.length, board]).toEqual([0, 0]);
    s.fence({ x: 30, z: 2, v: 20, flank: false });
    const loud = Math.max(...noise.splice(0));
    s.fence({ x: 30, z: 2, v: 6, flank: false });
    expect(loud).toBeGreaterThan(Math.max(...noise) * 2);
    s.fence({ x: 3, z: 12, v: 8, flank: true });
    expect(board).toBe(1);
  });
});
