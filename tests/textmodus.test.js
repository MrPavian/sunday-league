import { describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { answer, checkDecision, createTouchline, MOMENTS, RED_MOMENT } from '../src/sim/touchline.js';
import { orderOf } from '../src/sim/plan.js';
import { processSubs } from '../src/sim/squad.js';
import { stepMatch } from '../src/sim/match.js';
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

// Rest von ROADMAP 56: Wechsel nach Verletzung, Trinkpause, Zeitspiel. Jeder Schalter wird nur im Test umgelegt.
const withMoment = (key, fn) => {
  const was = MOMENTS[key];
  MOMENTS[key] = true;
  try {
    return fn();
  } finally {
    MOMENTS[key] = was;
  }
};
const throwIn = (m, team) => ({ type: 'setpiece', kind: 'throwin', team, playerId: redFor(m, team).id });

describe('Textmodus: Verletzter muss raus', () => {
  it('der Ersatz bleibt offen, bis der Trainer gewählt hat', () =>
    withMoment('hurt', () => {
      const { m, tl } = setup(0);
      const p = redFor(m, 0);
      p.mustLeave = true;
      processSubs(m);
      expect(m.players).toContain(p); // sonst käme hier schon der Automatik-Wechsel
      const d = checkDecision(tl, []);
      expect(d.id).toBe(`hurt:${p.id}`);
      expect(d.options.length).toBeGreaterThan(1);
      const names = m.bench[0].map((b) => b.name);
      answer(tl, 1);
      expect(m.players).not.toContain(p);
      const inn = m.players.find((q) => q.team === 0 && names.includes(q.name));
      expect(d.options[1].label).toContain(inn.name);
      expect(p.usedUp).toBe(true); // Verletzte kommen nicht zurück
      expect(checkDecision(tl, [])).toBeNull();
    }));

  it('die erste Antwort (Überspringen) ist der Wechsel, den die Automatik gemacht hätte', () => {
    const auto = setup(0);
    delete auto.m.askHurt; // Vergleich: die Automatik ohne Frage
    const p0 = redFor(auto.m, 0);
    p0.mustLeave = true;
    processSubs(auto.m);
    const chosen = auto.m.events.find((e) => e.type === 'sub').inId;
    withMoment('hurt', () => {
      const { m, tl } = setup(0);
      const p = redFor(m, 0);
      p.mustLeave = true;
      processSubs(m);
      checkDecision(tl, []);
      answer(tl, 0);
      expect(m.events.find((e) => e.type === 'sub').inId).toBe(chosen);
    });
  });

  it('Gegner und leere Bank: keine Frage, alles läuft von selbst', () =>
    withMoment('hurt', () => {
      const { m, tl } = setup(0);
      const opp = redFor(m, 1);
      opp.mustLeave = true;
      processSubs(m);
      expect(m.players).not.toContain(opp);
      const own = redFor(m, 0);
      own.mustLeave = true;
      m.bench[0].length = 0;
      processSubs(m);
      expect(m.players).not.toContain(own); // zu wenige auf der Bank: Unterzahl wie bisher
      expect(checkDecision(tl, [])).toBeNull();
    }));

  it('Schalter aus: Der Wechsel geht automatisch', () => {
    const { m, tl } = setup(0);
    const p = redFor(m, 0);
    p.mustLeave = true;
    const was = MOMENTS.hurt;
    MOMENTS.hurt = false;
    try {
      delete m.askHurt;
      processSubs(m);
      expect(m.players).not.toContain(p);
      expect(checkDecision(tl, [])).toBeNull();
    } finally {
      MOMENTS.hurt = was;
    }
  });
});

describe('Textmodus: Trinkpause bei Hitze', () => {
  const at = (m, share, half) => ((m.time = m.duration * share), (m.half = half));
  it('eine je Halbzeit, um die 30. und die 75. Minute, bei der nächsten Unterbrechung', () =>
    withMoment('drinks', () => {
      const { m, tl } = setup(0);
      m.pitch = { ...m.pitch, heat: 1.35 };
      at(m, 0.2, 1);
      expect(checkDecision(tl, [throwIn(m, 1)])).toBeNull(); // zu früh
      at(m, 0.42, 1);
      expect(checkDecision(tl, [])).toBeNull(); // Ball läuft
      expect(checkDecision(tl, [throwIn(m, 1)]).id).toBe('drinks');
      answer(tl, 0);
      expect(checkDecision(tl, [throwIn(m, 1)])).toBeNull(); // nur eine je Halbzeit
      at(m, 0.6, 2);
      expect(checkDecision(tl, [throwIn(m, 0)])).toBeNull();
      at(m, 0.86, 2);
      expect(checkDecision(tl, [throwIn(m, 0)]).id).toBe('drinks');
      answer(tl, 1);
      expect(orderOf(m, 0, 'tempo')).toBe('ruhig');
    }));

  it('ohne Hitze keine Trinkpause', () =>
    withMoment('drinks', () => {
      const { m, tl } = setup(0);
      at(m, 0.42, 1);
      expect(checkDecision(tl, [throwIn(m, 1)])).toBeNull();
    }));
});

describe('Textmodus: Zeitspiel', () => {
  const late = (score) => {
    const { m, tl } = setup(0);
    tl.asked.delete('finale');
    m.time = m.duration * 0.92;
    m.score = score;
    return { m, tl };
  };
  it('Führung kurz vor Schluss: Ball halten und Tempo raus stehen zur Wahl', () =>
    withMoment('clock', () => {
      const { m, tl } = late([1, 0]);
      const d = checkDecision(tl, []);
      expect(d.id).toBe('finale');
      const i = d.options.findIndex((o) => /Uhr/.test(o.label));
      expect(i).toBeGreaterThan(0); // nie die Antwort fürs Überspringen
      answer(tl, i);
      expect(orderOf(m, 0, 'build')).toBe('halten');
      expect(orderOf(m, 0, 'tempo')).toBe('ruhig');
    }));

  it('Rückstand: kein Zeitspiel', () =>
    withMoment('clock', () => {
      const { tl } = late([0, 1]);
      expect(checkDecision(tl, []).options.some((o) => /Uhr/.test(o.label))).toBe(false);
    }));

  it('der Ticker erzählt vom Trödeln, aber nur beim knapp führenden Team', () =>
    withMoment('clock', () => {
      const said = (score, team) => {
        const { m } = late(score);
        const c = createCommentator(m, 3);
        c.feed([]);
        const n = c.lines.length;
        c.feed([throwIn(m, team)]);
        c.feed([throwIn(m, team)]); // gleich noch einer: nicht zweimal hintereinander
        return c.lines.length - n;
      };
      expect(said([1, 0], 0)).toBe(1);
      expect(said([1, 0], 1)).toBe(0);
      expect(said([3, 0], 0)).toBe(0);
    }));
});

describe('Textmodus: neue Fragen im ganzen Spiel', () => {
  // Wer jede Frage überspringt (erste Antwort), bekommt auch mit „Verletzter muss raus“ einen Ersatz, und niemand bleibt hängen.
  it('Verletzte bleiben nie auf dem Platz stehen', { timeout: 60000 }, () =>
    withMoment('hurt', () => {
      for (const seed of [1, 2, 3]) {
        const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, duration: 120 });
        const tl = createTouchline(m, 0);
        const p = m.players.find((q) => q.team === 0 && q.role !== 'gk');
        let hurtAt = null;
        while (m.phase !== 'ended') {
          stepMatch(m, undefined, 1 / 60);
          if (hurtAt === null && m.time > 30 && m.phase === 'play') {
            p.mustLeave = true;
            m.knockStop = m.time + 3;
            hurtAt = m.time;
          }
          checkDecision(tl, m.events);
          while (tl.open) answer(tl, 0);
          m.events.length = 0;
          if (hurtAt !== null && m.time > hurtAt + 1) expect(m.players).not.toContain(p);
        }
      }
    }));
});
