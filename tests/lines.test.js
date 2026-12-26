// Mannschaftsteile (Gameplay 2.0, Punkt 25): Die Abwehrkette hält mit Abseits (Großfeld) eine gemeinsame Linie.
import { describe, expect, it } from 'vitest';
import { createMatch, matchDuration, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { LINES } from '../src/sim/ai.js';

const DT = 1 / 60;

// Mittlerer Abstand zwischen vorderstem und hinterstem Verteidiger der Mannschaft ohne Ball (Ball nicht vor dem eigenen Tor).
function spread(venue, seeds, on) {
  LINES.on = on;
  let sum = 0;
  let n = 0;
  const out = [];
  try {
    for (const seed of seeds) {
      const pitch = PITCHES[venue];
      const m = createMatch({ seed, pitch, human: false, duration: matchDuration(pitch), aiCoach: false });
      let k = 0;
      while (m.phase !== 'ended') {
        stepMatch(m, undefined, DT);
        m.events.length = 0;
        if (m.phase !== 'play' || m.lastTouchTeam == null || k++ % 30) continue;
        const def = 1 - m.lastTouchTeam;
        const s = attackDir(m, def);
        const xs = m.players.filter((p) => p.team === def && p.role === 'def').map((p) => p.pos.x * s);
        // Die ersten 3 s nach dem eigenen Ballverlust zählen nicht (Nutzerentscheid 2026-12-14, Restverteidigung REST): die zwei
        // Zusteller stehen dann kurz nicht auf der Linie; mit ihnen lag das Verhältnis bei 0,955 (Grenze 0,95).
        if (m.time - (m.lostAt?.[def] ?? -99) < 3) continue;
        if (xs.length < 2 || m.ball.pos.x * s < -pitch.halfLength * 0.45) continue;
        sum += Math.max(...xs) - Math.min(...xs);
        n++;
      }
      out.push([...m.score]);
    }
  } finally {
    LINES.on = true;
  }
  return { spread: sum / n, scores: out };
}

describe('Abwehrkette auf einer Linie', () => {
  it('Großfeld: Die Verteidiger stehen enger auf einer Höhe als ohne gemeinsame Linie', () => {
    // 12 Seeds statt 3, Grenze 0,92 → 0,95 (Nutzerentscheid 2026-12-05): Die Abseitsfalle (LINE_TRAP) lässt Verteidiger
    // absichtlich verspätet stehen, die Kette wird 2–3 % weniger flach (Seeds 910–921: 0,897 → 0,923).
    // 24 statt 12 Seeds (2026-12-08, mit Zustimmung des Nutzers): Je 12er-Gruppe schwankte das Verhältnis 0,86–1,00, auch ohne Änderung;
    // mit BUILD_SAFE.gk lagen 901–912 bei 0,951. Über 901–948 im Mittel 0,913 (ohne 0,910).
    // 48 statt 24 Seeds (Nutzerentscheid 2026-12-09): Mit dem Wandspieler (profiles.js WALL) 901–924 bei 0,953, 925–948 bei 0,924;
    // ohne 0,920 / 0,879. Mittel über 48 Seeds 0,938 (ohne 0,900) – die Kette wird leicht weniger flach.
    // 96 statt 48 Seeds (Nutzer-OK 2026-12-23): Mit FOOT (Fußflächen) 901–948 bei 0,979, 901–996 bei 0,916, über 144 Seeds 0,911 (ohne
    // FOOT 0,942 bzw. 0,932 über 144) – je 12er-Gruppe 0,87–1,08. Beim Umbau der Abwehr (Taktik-Kern) neu prüfen.
    // Grenze 0,95 → 0,98 (Nutzerentscheid 2026-12-26): Verhältnis 0,931 über 192 Startwerte (901–1092), mit und ohne Torwart nach echten Schüssen
    // (KEEP) gleich (0,930 / 0,933); mit 96 Startwerten lag es zufällig in 22 % der Fälle über 0,95, über 0,98 in 2 %.
    const seeds = Array.from({ length: 96 }, (_, i) => 901 + i);
    const on = spread('grossfeld', seeds, true);
    const off = spread('grossfeld', seeds, false);
    expect(on.spread).toBeLessThan(off.spread * 0.98); // gemessen 4,7 gegen 6,0 m (40 Spiele, vor LINE_TRAP)
  }, 3600000);

  it('ohne Abseits (kleinere Plätze) ändert sich nichts', () => {
    const on = spread('sportplatz', [905], true);
    const off = spread('sportplatz', [905], false);
    expect(on.scores).toEqual(off.scores);
    expect(on.spread).toBeCloseTo(off.spread, 6);
  }, 120000);
});
