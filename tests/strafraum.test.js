// Spiel in den Strafraum (src/sim/boxplay.js BOX_PLAY, Audit P1 7b, docs/TAKTIK-KERN-09-STRAFRAUM.md).
import { describe, expect, it } from 'vitest';
import { BOX_PLAY, boxOption, boxSpot, dropX, inArea, laneSpot } from '../src/sim/boxplay.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';

const pitch = PITCHES.grossfeld, H = pitch.halfLength;

// Stellung: alle weit weg, dann einzelne Spieler setzen. Koordinaten: m vor dem Tor, auf das Mannschaft 0 spielt, und seitlich.
function scene() {
  const m = createMatch({ seed: 5, pitch, human: false, aiCoach: false });
  const s = attackDir(m, 0);
  const put = (p, d, z) => { p.pos.x = (H - d) * s; p.pos.z = z; };
  m.players.forEach((p, i) => put(p, 80 + (i % 5), -25 + i * 2));
  const keeper = m.players.find((p) => p.team === 1 && p.role === 'gk');
  put(keeper, 1, 0);
  const of = (team, role) => m.players.filter((p) => p.team === team && p.role === role);
  const ball = (d, z) => { m.ball.pos.x = (H - d) * s; m.ball.pos.z = z; m.ball.vel.x = m.ball.vel.z = 0; };
  return { m, s, put, of, ball };
}

function withLayer(on, fn) {
  const keep = BOX_PLAY.on;
  BOX_PLAY.on = on;
  try { return fn(); } finally { BOX_PLAY.on = keep; }
}

describe('Spiel in den Strafraum (BOX_PLAY)', () => {
  it('findet den freien Mitspieler im Strafraum, nicht den gedeckten', () => {
    const { m, put, of } = scene();
    const [c, a, b] = [of(0, 'mid')[0], ...of(0, 'fwd')];
    put(c, 24, 12);
    put(a, 11, 0); // frei
    put(b, 10, -6); // zugestellt
    put(of(1, 'def')[0], 9.4, -5.6);
    put(of(1, 'def')[1], 11, -4.8);
    const o = boxOption(m, c, () => true);
    expect(o?.target).toBe(a);
    expect(boxOption(m, c, (t) => t !== a && t !== b)).toBe(null); // beide im Abseits, sonst keiner in Tornähe
  });

  it('besetzt den Strafraum, wenn der Ball in Tornähe ist, und lässt einen Zentralen draußen', () => {
    const { m, s, put, of, ball } = scene();
    ball(28, 22);
    const c = of(0, 'mid').find((p) => p.home.z * Math.sign(m.ball.pos.z) > 0) ?? of(0, 'mid')[0];
    put(c, 28, 22);
    m.ball.lastTouch = c.id;
    const runners = m.players.filter((p) => p.team === 0 && boxSpot(m, p, s));
    expect(runners.length).toBeGreaterThanOrEqual(2);
    expect(runners.length).toBeLessThanOrEqual(Math.max(...Object.values(BOX_PLAY.fillN)));
    expect(runners.some((p) => p.role === 'def' || p === c)).toBe(false);
    expect(of(0, 'mid').some((p) => p !== c && !runners.includes(p))).toBe(true);
    ball(70, 0);
    expect(m.players.some((p) => p.team === 0 && boxSpot(m, p, s))).toBe(false);
  });

  it('Abwehr fällt mit dem Ball zurück und stellt die Schussbahn zu', () => {
    const { m, of, ball } = scene();
    const s = attackDir(m, 1); // Blick der verteidigenden Mannschaft
    const d = of(1, 'def')[0];
    const line = (x) => H + x; // m vor der eigenen Torlinie
    ball(21, 0);
    expect(line(dropX(m, d, s))).toBeGreaterThan(11);
    expect(line(dropX(m, d, s))).toBeLessThan(13.5); // echt 12,6 m (StatsBomb 360, Ball 17–25 m)
    ball(30, 0);
    expect(line(dropX(m, d, s))).toBeLessThan(15); // echt 14,1 m
    ball(60, 0);
    expect(dropX(m, d, s)).toBe(null);
    ball(20, 10);
    const goal = { x: -s * H, z: 0 };
    const q = laneSpot(m, goal, { x: goal.x + s * 12, z: 0 });
    const t = (q.x - m.ball.pos.x) / (goal.x - m.ball.pos.x);
    expect(q.z).toBeCloseTo(m.ball.pos.z * (1 - t), 5); // auf der Linie Ball–Tormitte
    expect(Math.hypot(q.x - m.ball.pos.x, q.z - m.ball.pos.z)).toBeLessThanOrEqual(BOX_PLAY.laneMax + 1e-6);
  });

  // Anzahl je Spiel statt Anteil, 16 statt 8 Startwerte (Nutzerentscheid 2026-12-26): Mit dem Torwart nach echten Schüssen (keepreal.js KEEP)
  // schießen die Spieler auch ohne BOX_PLAY seltener von außen (7,3 → 2,7 je Spiel), der Anteil sagt nichts mehr aus. 96 Startwerte: 5,7 → 9,0
  // Schüsse aus dem Strafraum je Spiel, Anteil mit BOX_PLAY 61 % (echt 60).
  // 24 statt 16 Startwerte, Schwelle +20 → +15 % (Nutzer-OK 2026-12-26, Körperkontakt contact.js): 48 Spiele +30 %, ohne Körperkontakt +28 %.
  it('mehr Schüsse aus dem Strafraum (gemessen über 96 Spiele 5,7 → 9,0 je Spiel)', () => {
    const count = (on) => withLayer(on, () => {
      let inn = 0;
      for (let seed = 4500; seed < 4524; seed++) {
        const m = createMatch({ seed, pitch, human: false, aiCoach: false });
        while (m.phase !== 'ended') {
          stepMatch(m, undefined, 1 / 60);
          for (const e of m.events) {
            if (e.type !== 'shot') continue;
            const p = m.players.find((q) => q.id === e.playerId);
            if (!p) continue; // Schuss aus dem Abseits, im selben Schritt ausgewechselt (Startwert 4509)
            inn += inArea(m, p.pos, attackDir(m, p.team));
          }
          m.events.length = 0;
        }
      }
      return inn;
    });
    const off = count(false), on = count(true);
    expect(on).toBeGreaterThan(off * 1.15);
  }, 1440000);
});
