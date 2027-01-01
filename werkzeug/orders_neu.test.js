import { describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { ORDER_EFFECTS, planMods, setOrder } from '../src/sim/plan.js';

// Gleiche Befehle in anderer Klickreihenfolge → gleiche Wirkung (feste Reihenfolge der Gruppen).
const mods = (list) => {
  const m = createMatch({ seed: 1, pitch: PITCHES.sportplatz, human: false });
  for (const o of list) setOrder(m, 0, ...o.split(':'));
  return planMods(m, 0);
};
const all = Object.entries(ORDER_EFFECTS).flatMap(([g, v]) => Object.keys(v).map((k) => `${g}:${k}`));

describe('Trainerbefehle kombinieren', () => {
  it('die Klickreihenfolge ändert nichts – für jedes Paar aus zwei Gruppen', () => {
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        if (all[i].split(':')[0] === all[j].split(':')[0]) continue;
        expect(mods([all[i], all[j]]), `${all[i]} + ${all[j]}`).toEqual(mods([all[j], all[i]]));
      }
  });

  it('der speziellere Befehl gewinnt: Tempo, Risiko und Form stehen über Aufbau und Angriffsweg', () => {
    expect(mods(['tempo:ruhig', 'route:konter']).tempo).toBeLessThan(1);
    expect(mods(['risk:aggressiv', 'build:halten']).risk).toBeGreaterThan(0);
    expect(mods(['shape:stuermer_fallen', 'route:konter']).fwdHold).toBe(0);
  });
});

describe('Befehle springen an', () => {
  // „Tempo raus“ spielt nicht mehr seltener ab (Nutzerentscheid 2026-12-18, TEMPO_ORDER.keepRate): seltener abspielen hieß mehr
  // Dribbling und mehr Ballverluste. Dass er ruhiger aufbaut (mehr Pässe je Ballbesitz), prüft tests/tempo.test.js im Spiel.
  it('„Tempo raus" spart Kraft und behält die Abspielrate, „Tempo rein" kostet Kraft und spielt mehr ab', () => {
    const base = mods([]);
    const ruhig = mods(['tempo:ruhig']);
    const schnell = mods(['tempo:schnell']);
    expect(ruhig.tire).toBeLessThan(base.tire);
    expect(ruhig.passRate).toBe(base.passRate);
    expect(schnell.tire).toBeGreaterThan(base.tire);
    expect(schnell.passRate).toBeGreaterThan(base.passRate);
  });

  it('„Stürmer lässt sich fallen" holt die Spitze deutlich näher an den Ball', async () => {
    const { stepMatch } = await import('../src/sim/match.js');
    const { attackDir } = await import('../src/sim/players.js');
    // Sportplatz statt Rasenplatz, nur die entgegenkommende Spitze: Den Befehl gibt es ab 9 gegen 9, die andere Spitze stößt in die Lücke (falsenine.js).
    // Gemessen (6 Spiele): 5,6 m vor → 3,2 m hinter dem Ball.
    const ahead = (order) => {
      let rel = 0;
      let n = 0;
      for (const seed of [701, 702, 703, 704, 705, 706]) { // größere Stichprobe (vorher 2 Seeds), gleiche Schwelle: mit Fouls und Standards ist das Ergebnis je Spiel streuender
        const m = createMatch({ seed, pitch: PITCHES.sportplatz, human: false });
        if (order) setOrder(m, 0, 'shape', order);
        for (let i = 0; i < 60 * 240; i++) {
          stepMatch(m, undefined, 1 / 60);
          m.events.length = 0;
          if (i % 60 || m.phase !== 'play' || m.log?.cur?.team !== 0) continue;
          const s = attackDir(m, 0);
          const f = m.players.filter((p) => p.team === 0 && p.role === 'fwd').sort((a, b) => Math.abs(a.home.z) - Math.abs(b.home.z) || b.attrs.passing - a.attrs.passing)[0];
          if (!f) continue;
          rel += (f.pos.x - m.ball.pos.x) * s;
          n++;
        }
      }
      return rel / n;
    };
    expect(ahead('stuermer_fallen')).toBeLessThan(ahead(null) * 0.7);
  }, 360000);
});
