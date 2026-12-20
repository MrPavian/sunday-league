import { describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { answer, checkDecision, createTouchline, RED_MOMENT } from '../src/sim/touchline.js';
import { createCommentator } from '../src/sim/commentary.js';

// Textmodus (ROADMAP 56): Platzverweis als Frage an der Linie, geblockte Schüsse im Ticker.
function setup(team) {
  const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false, duration: 120 });
  const tl = createTouchline(m, team);
  m.time = m.duration * 0.5;
  m.half = 2;
  for (const id of ['start', 'halftime', 'sub1', 'sub2', 'finale']) tl.asked.add(id);
  return { m, tl };
}
const redFor = (m, team) => m.players.find((p) => p.team === team && p.role !== 'gk');

describe('Textmodus: Rote Karte als Entscheidungsmoment', () => {
  it('eigene Rote Karte: Frage nach der Umstellung, Antwort setzt die Grundhaltung', () => {
    const { m, tl } = setup(0);
    const p = redFor(m, 0);
    const d = checkDecision(tl, [{ type: 'card', color: 'red', playerId: p.id }]);
    expect(d.id).toBe('red-own');
    expect(d.options.length).toBe(3);
    answer(tl, 0);
    expect(m.mentality).toBe('defensive');
  });

  it('Gelb-Rot beim Gegner: Frage nach der Überzahl', () => {
    const { m, tl } = setup(0);
    const d = checkDecision(tl, [{ type: 'card', color: 'yellowred', playerId: redFor(m, 1).id }]);
    expect(d.id).toBe('red-opp');
    answer(tl, 0);
    expect(m.mentality).toBe('offensive');
  });

  it('Schalter aus: keine Frage', () => {
    const { m, tl } = setup(0);
    RED_MOMENT.on = false;
    try {
      expect(checkDecision(tl, [{ type: 'card', color: 'red', playerId: redFor(m, 0).id }])).toBeNull();
    } finally {
      RED_MOMENT.on = true;
    }
  });
});

describe('Textmodus: geblockter Schuss im Ticker', () => {
  it('Schuss, dann Block: eine Zeile mit dem Namen des Blockers', () => {
    const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false, duration: 120 });
    const c = createCommentator(m, 3);
    const shooter = m.players.find((p) => p.team === 0 && p.role !== 'gk');
    const blocker = m.players.find((p) => p.team === 1 && p.role !== 'gk');
    c.feed([]);
    const before = c.lines.length;
    c.feed([{ type: 'shot', playerId: shooter.id }]);
    c.feed([{ type: 'block', playerId: blocker.id }]);
    const added = c.lines.slice(before).map((l) => l.text).join(' ');
    expect(added).toContain(blocker.name.split(' ').slice(-1)[0]);
  });
});

describe('Textmodus: Stimmen am Platz und Wetter', () => {
  const lines = (m, c) => c.lines.map((l) => l.text).join(' | ');
  it('Wetter steht beim Anpfiff im Ticker', () => {
    const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false, duration: 120 });
    m.weather = 'rain';
    const c = createCommentator(m, 3);
    c.feed([]);
    expect(lines(m, c)).toMatch(/regnet/);
  });

  it('spätes Tor: Zuschauerzeile folgt immer; Schalter aus: keine', async () => {
    const { VOICES } = await import('../src/sim/commentary.js');
    const run = () => {
      const m = createMatch({ seed: 5, pitch: PITCHES.rasenplatz, human: false, duration: 120 });
      m.time = m.duration * 0.95;
      m.half = 2;
      const c = createCommentator(m, 3);
      c.feed([]);
      const n = c.lines.length;
      const p = m.players.find((q) => q.team === 0 && q.role !== 'gk');
      c.feed([{ type: 'goal', team: 0, scorerId: p.id }]);
      return c.lines.length - n;
    };
    expect(run()).toBeGreaterThanOrEqual(2);
    VOICES.on = false;
    try {
      expect(run()).toBe(1);
    } finally {
      VOICES.on = true;
    }
  });
});
