// Einlaufen bei Ecken (sim/ai.js CORNER_RUN, setpieces.js lineUpCorner): Die Angreifer warten vor ihrer Zone und laufen mit der
// Ausführung ein; die Deckung steht schon in der Zone.
import { describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { cornerSpots, cornerStart, CORNER_RUN } from '../src/sim/ai.js';
import { dist2d } from '../src/core/math.js';
import { unterwegs } from './aufgestellt.js';

describe('Einlaufen bei Ecken', () => {
  it('Startpunkt liegt CORNER_RUN.back Meter weiter vom Tor weg als die Zone', () => {
    const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false });
    for (const sp of cornerSpots(m, 0)) {
      const st = cornerStart(m, 0, sp);
      expect(Math.abs(st.x)).toBeLessThan(Math.abs(sp.x));
      expect(Math.abs(sp.x) - Math.abs(st.x)).toBeGreaterThanOrEqual(CORNER_RUN.back - 1e-9);
    }
  });

  it('im Spiel: vor der Ausführung stehen die Angreifer vor der Zone, kurz nach dem Schuss sind sie näher dran', () => {
    let checked = 0;
    let vorher = 0, danach = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false });
      let before = null;
      while (m.phase !== 'ended' && checked < 6) {
        stepMatch(m, undefined, 1 / 60);
        m.events.length = 0; // wie im Spiel nach jedem Schritt geleert – sonst zählt jeder Schritt alle alten Ereignisse neu (86 statt 6 s je Spiel)
        const sp = m.setPiece;
        if (!sp || sp.type !== 'corner') continue;
        if (!sp.taken && m.phase === 'setpiece' && !before && !unterwegs(m)) {
          const zones = cornerSpots(m, sp.team);
          before = { sp, zones, d: (ps) => ps.map((p) => Math.min(...zones.map((z) => dist2d(p.pos, z)))) };
          before.att = m.players.filter((p) => p.team === sp.team && p.role !== 'gk' && p.id !== sp.takerId && Math.min(...zones.map((z) => dist2d(p.pos, z))) < 6);
          before.start = before.d(before.att);
        }
        if (before && before.sp === sp && sp.taken && m.time - sp.takenAt > 0.5) {
          if (before.att.length) {
            const now = before.d(before.att);
            const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
            expect(mean(before.start)).toBeGreaterThan(1.5); // gewartet wird vor der Zone
            vorher += mean(before.start);
            danach += mean(now);
            checked++;
          }
          before = null;
        }
        if (before && before.sp !== sp) before = null;
      }
    }
    expect(checked).toBeGreaterThan(0);
    // und dann eingelaufen – im Schnitt der geprüften Ecken statt bei jeder einzelnen (Nutzer-OK 2026-12-27: bei 1–2 % der Ecken fehlen ein paar cm)
    expect(danach).toBeLessThan(vorher);
  }, 450000); // 450 statt 300 s (V5 Unterzahl, Nutzerfreigabe 2026-11-30), vorher 120 s (V2 LONG_FREE): weniger Ecken in den ersten Seeds, daher mehr Spiele bis 6 Prüfungen

  // Der Test oben misst den Abstand zur nächstbesten Zone; der sinkt auch, wenn das Einlaufen fehlt (Gegenprobe mit CORNER_RUN.window 0). Hier
  // zählt der eigene Platz (57 Ecken: 1 s nach der Ausführung im Schnitt 4,5 → 2,4 m, ohne Einlaufen 4,4 m).
  it('im Spiel: jeder läuft auf seinen eigenen Platz ein', () => {
    let checked = 0;
    for (let seed = 1; seed <= 6 && checked < 3; seed++) {
      const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false });
      let c = null;
      while (m.phase !== 'ended' && checked < 3) {
        stepMatch(m, undefined, 1 / 60);
        m.events.length = 0;
        const sp = m.setPiece;
        if (sp?.type !== 'corner' || !sp.runs) continue;
        const gap = (spots) => sp.runs.reduce((sum, id, i) => sum + dist2d(m.players.find((p) => p.id === id).pos, spots[i]), 0) / sp.runs.length;
        if (!sp.taken) c = { sp, spots: cornerSpots(m, sp.team) };
        else if (c?.sp === sp) {
          c.start ??= gap(c.spots);
          if (m.time - sp.takenAt > 1) {
            expect(gap(c.spots)).toBeLessThan(c.start * 0.75);
            checked++;
            c = null;
          }
        }
      }
    }
    expect(checked).toBe(3);
  }, 300000);
});
