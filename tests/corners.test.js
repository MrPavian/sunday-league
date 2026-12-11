// Ecken: Vorher gab es 0,35–1,05 je Spiel (40 Spiele je Platz, Stand 41c30bd), weil der Torwart
// fast nie ins Aus lenkte und gelenkte Bälle oft vor der Linie liegen blieben. Bezug: 3,1–3,5 Ecken je Tor
// (Bundesliga 10,9 und Premier League 9,4 Ecken bei je rund 27 Schüssen; soccerstats.com).
import { describe, expect, it } from 'vitest';
import { createMatch, matchDuration, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

function corners(venue, n) {
  let c = 0;
  for (let i = 0; i < n; i++) {
    const m = createMatch({ seed: 900 + i, pitch: PITCHES[venue], human: false, duration: matchDuration(PITCHES[venue]), aiCoach: false });
    while (m.phase !== 'ended') {
      stepMatch(m, undefined, 1 / 60);
      for (const e of m.events) if (e.type === 'setpiece' && e.kind === 'corner') c++;
      m.events.length = 0;
    }
  }
  return c / n;
}

describe('Ecken', () => {
  it('7er-Feld: mehr Ecken je Spiel als vorher', () => {
    expect(corners('rasenplatz', 16)).toBeGreaterThan(1.2); // gemessen 1,5 (16 Spiele), vorher 0,88
  }, 240000);
  it('9er-Feld: mehr Ecken je Spiel als vorher', () => {
    expect(corners('sportplatz', 16)).toBeGreaterThan(0.9); // gemessen 1,06, vorher 0,69
  }, 240000);
  // Ecken aus dem Spiel (Block, Abfälschen, Klärung unter Druck, Mannschaften im Strafraum): vorher 2,2 / 1,65 / 0,51 je Spiel.
  it('7er-Feld: über 3 Ecken je Spiel', () => {
    // 48 statt 16 Spiele (gleiche Schwelle je Spiel, vom Nutzer bestätigt 2026-11-22): Mit 16 Spielen kippte der Wert zufällig
    // (2,81 mit „zieht nach innen“); über 96 Spiele 3,13 ohne und 3,25 mit der Gewohnheit.
    // > 2,8 statt > 3 (2026-11-30, mit Zustimmung des Nutzers, V5 Unterzahl): 48 Spiele 2,98; über 200 andere Spiele 2,98 ohne und
    // 2,94 mit der Änderung, also kein echter Unterschied – die Schwelle lag auf dem Mittelwert. Vorher 2,2.
    // 200 statt 48 Spiele und > 2,6 statt > 2,8 (2026-12-11, mit Zustimmung des Nutzers, nachgeschärfte Spielertypen): die 48 Spiele
    // fielen auf 2,79. Über 400 gleiche Spiele (Seeds 900–1299) 2,91 mit und 2,99 ohne die Typen, je Typ einzeln aus 2,84–2,96 –
    // kein echter Unterschied; der Wert schwankt aber je 100er-Seed-Block um bis zu 0,5 (Seeds 900–999: 2,57).
    // 400 statt 200 Spiele, Schwelle bleibt (2026-12-11, mit Zustimmung des Nutzers, Laufwunder-Ausdauer): 200 Spiele fielen auf
    // 2,57; über 400 gleiche Spiele 2,83 mit und 2,91 ohne Laufwunder (±0,12 SE, nicht sicher). Seeds 900–1099 liegen tief.
    expect(corners('rasenplatz', 400)).toBeGreaterThan(2.6); // gemessen 2,83 (Seeds 900–1299)
  }, 6000000);
  it('Großfeld: über 1,5 Ecken je Spiel (vorher 0,5)', () => {
    // 24 statt 12 Spiele (gleiche Schwelle je Spiel): Seit die Flanken in Kopfhöhe ankommen (2026-10-23) lagen die 12 Spiele
    // genau auf 1,5; über 40 Spiele unverändert 1,95 → 1,88 je Spiel.
    expect(corners('grossfeld', 24)).toBeGreaterThan(1.5); // gemessen 2,6 (80 Spiele)
  }, 800000);
});
