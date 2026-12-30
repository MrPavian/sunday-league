// Kopie eines laufenden Spiels und Rekorder (sim/replay.js): Grundlage für Tor-Wiederholung und Höhepunkte (ROADMAP 64/65).
import { describe, expect, it } from 'vitest';
import { enableManager, shout } from '../src/sim/coach.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { copyMatch, createRecorder, STEP } from '../src/sim/replay.js';
import { unterwegs } from './aufgestellt.js';

const pose = (m) => JSON.stringify([m.time, m.phase, m.score, m.rng.state(), m.ball.pos, m.ball.vel, m.players.map((p) => [p.id, p.pos, p.vel, p.state, p.stamina]), m.referee?.pos]);
const key = (m) => pose(m) + JSON.stringify(m.events);
const step = (m) => {
  m.events.length = 0;
  stepMatch(m, undefined, STEP);
};
const game = (pitch, seed, opts = {}) => createMatch({ seed, pitch: PITCHES[pitch], human: false, ...opts });

// Lässt das Original bis zum Abpfiff laufen, zieht unterwegs Kopien (when(m, wie viele es schon gibt)) und vergleicht sie nach jedem
// Schritt mit ihm. Wichtig ist der Vergleich mit dem Original: Zwei Kopien hätten dieselben Lücken. Ergebnis: Zeitpunkte der ersten
// Abweichung (leer = keine), Zahl der Kopien und der Wechsel vor der letzten Kopie.
function compare(m, when) {
  const copies = [];
  const off = [];
  let subs = 0;
  let subsBefore = 0;
  while (m.phase !== 'ended') {
    if (when(m, copies.length)) {
      copies.push(copyMatch(m));
      subsBefore = subs;
    }
    step(m);
    subs += m.events.filter((e) => e.type === 'sub').length;
    copies.forEach((c, i) => {
      step(c);
      if (off[i] === undefined && key(c) !== key(m)) off[i] = m.time;
    });
  }
  return { off: off.filter((t) => t !== undefined), copies: copies.length, subsBefore };
}

describe('Kopie eines laufenden Spiels', () => {
  // Kopiert wird in beiden Hälften, auch nach Auswechslungen: Dann haben sich die Mannschaften verändert, und alles, was sich die
  // Simulation neben dem Spielstand gemerkt hat (core/sidemap.js), muss mitkommen.
  for (const [pitch, seed] of [['parkplatz', 3], ['halle', 9], ['park', 4]])
    it(`läuft auf ${pitch} bis zum Abpfiff bitgleich weiter, samt Ereignissen`, () => {
      const shares = [0.3, 0.7];
      const r = compare(game(pitch, seed), (m, n) => n < shares.length && m.time >= m.duration * shares[n]);
      expect(r.off).toEqual([]);
      expect(r.copies).toBe(2);
      expect(r.subsBefore).toBeGreaterThan(0);
    }, 60000);

  it('auch mitten in einem Vorfall', () => {
    const m = game('park', 7, { incidents: true });
    m.incidentPlan = { type: 'hund', at: 3 };
    let inside = 0;
    const r = compare(m, (x, n) => n === 0 && x.phase === 'incident' && ++inside === 90);
    expect(r.copies).toBe(1);
    expect(r.off).toEqual([]);
  }, 60000);

  it('auch mitten im Aufstellen vor einem Standard', () => {
    let inside = 0;
    const r = compare(game('park', 4), (x, n) => n < 3 && unterwegs(x) && ++inside % 90 === 60);
    expect(r.copies).toBe(3);
    expect(r.off).toEqual([]);
  }, 60000);

  it('ist unabhängig vom Original', () => {
    const m = game('parkplatz', 5);
    for (let i = 0; i < 300; i++) step(m);
    const before = key(m);
    const c = copyMatch(m);
    for (let i = 0; i < 300; i++) step(c);
    expect(key(m)).toBe(before);
    expect(c.players[0]).not.toBe(m.players[0]);
  });
});

describe('Rekorder', () => {
  const seconds = (s) => Math.round(s / STEP);
  it('stellt jeden Zeitpunkt der letzten Sekunden genau her und hebt nicht mehr auf als nötig', () => {
    const m = game('parkplatz', 3);
    const rec = createRecorder(m, { every: 3, back: 8 });
    const real = [];
    for (let i = 0; i < seconds(40); i++) {
      m.events.length = 0;
      rec.step();
      real[rec.n] = pose(m);
      expect(rec.shots.length).toBeLessThanOrEqual(4);
    }
    expect(rec.n).toBe(seconds(40));
    for (const back of [8, 7.9, 6, 3.1, 1, 0]) {
      const n = rec.n - seconds(back);
      const c = rec.at(n);
      expect(c.events).toEqual([]);
      expect(pose(c)).toBe(real[n]);
    }
    expect(rec.at(rec.n - seconds(20))).toBe(null);
  });

  // Eingriffe: Eine Kopie von davor wüsste nichts davon und liefe anders.
  it('reicht nach einem Eingriff nicht hinter ihn zurück', () => {
    for (const act of [
      (m, rec) => (shout(m, 'press'), rec.step()), // Zuruf vom Bildschirm: Ereignis liegt vor dem Schritt da
      (m, rec) => rec.step({ shout: 2 }), // Zuruf über die Eingabe
      (m, rec) => (rec.touch(), rec.step()), // Taktik-Blatt, Wechseltafel, Halbzeit
    ]) {
      const m = enableManager(createMatch({ seed: 3, pitch: PITCHES.parkplatz }));
      const rec = createRecorder(m, { every: 3, back: 8 });
      const run = (s) => {
        for (let i = 0; i < seconds(s); i++) {
          m.events.length = 0;
          rec.step();
        }
      };
      run(12);
      m.events.length = 0;
      act(m, rec);
      const n = rec.n;
      run(2);
      expect(rec.at(n - 1)).toBe(null);
      const c = rec.at(n);
      m.events.length = 0;
      for (let i = n; i < rec.n; i++) step(c);
      c.events.length = 0;
      expect(key(c)).toBe(key(m));
    }
  });
});
