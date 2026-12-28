// Plätze für den Betreuerstab auf und an der Trainerbank (ROADMAP 17) – ohne three.js und DOM (tests/benchcrew.test.js).
// Rasen- und Ascheplatz: die Bank hinter dem Trainer (coaches.js). Sportplatz, Großfeld und Stadien: die überdachte Bank auf der
// Gegenseite (props.js makeSideline), dort steht auch der Trainer daneben – eine eigene Figur hat er auf diesen Plätzen nicht.
// Stehplätze neben der Bank nur im 11 gegen 11: Darunter gibt es kein bezahltes Trainerteam (coachteam.js), also höchstens drei Leute.
// Die Leute sind Teil der Zuschauer-Instanzen (crowd.js): kein zusätzlicher Draw Call. Abstände sind Spielwerte.
import { BENCH_BEHIND, coachSpots } from './coaches.js';

export const BENCH_TOP = 0.49; // Oberkante der Sitzfläche (props.js makeBench und makeSideline)
export const DUGOUT = { x: 5.5, out: 1.5, seat: -0.15, width: 2.6 }; // Mitte bei x = 5,5 m je 26 m halber Feldlänge
const STAND = 0.45; // Stehende: so weit neben der Bank, danach alle 0,6 m

export function benchSeats(pitch) {
  if (!pitch) return [];
  const near = coachSpots({ pitch });
  if (near)
    return near.flatMap(({ team, x, z }) => {
      const at = { team, z: z + Math.sign(z) * BENCH_BEHIND, facing: z > 0 ? Math.PI : 0 };
      return [-0.6, 0, 0.6].map((dx) => ({ ...at, x: x + dx, sitting: true }));
    });
  if ((pitch.format ?? 5) < 9) return [];
  return [0, 1].flatMap((team) => {
    const s = team ? 1 : -1, x = s * DUGOUT.x * (pitch.halfLength / 26), z = -pitch.halfWidth - DUGOUT.out, half = DUGOUT.width / 2;
    const at = { team, facing: 0 };
    return [
      { ...at, x: x - s * (half + STAND), z: z + 0.3, sitting: false, coach: true },
      ...[-0.9, -0.3, 0.3, 0.9].map((dx) => ({ ...at, x: x + dx, z: z + DUGOUT.seat, sitting: true })),
      ...(pitch.format >= 11 ? [0, 1, 2] : []).map((i) => ({ ...at, x: x + s * (half + STAND + i * 0.6), z, sitting: false })),
    ];
  });
}
