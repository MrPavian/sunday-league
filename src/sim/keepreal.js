// Torwart nach echten Schüssen (Audit P1 Punkt 9, docs/TAKTIK-KERN-17-TORWART.md). Schalter KEEP, aus = wie vorher (bitgleich). Nur Großfeld.
//   stand – Stellung: auf der Linie Ball–Tormitte, out m vor der Torlinie (nah am Tor höchstens der Anteil outK des Wegs), near m zur
//           kurzen Ecke (ab nearAt Grad voll). Echt: 1,6–2,4 m vor der Linie, 0,0–0,5 m zur kurzen Ecke (4.160 Fußschüsse, StatsBomb Open Data).
//   judge – Ob ein Schuss reingeht, hängt davon ab, wie weit der Torwart beim Abschuss neben der Schussbahn steht (gap, je Meter) und wie weit
//           der Ball bis auf seine Höhe fliegt (way, je Meter); hohe Bälle über highAt m (high) und Kopfbälle (head) mit Zuschlag. Logistisches
//           Modell, hergeleitet aus 1.604 echten Schüssen aufs Tor (466 Tore; WM 2022, EM 2024, Premier League 2015/16).
//           skill – Torwartwert gegen Schusswert auf derselben Skala (Spielwert). Bälle klar neben das Tor lässt er durch (wide m, Spielwert).
//           head  – Zuschlag für Kopfbälle: echt −1,44; Spielwert −0,7, weil Kopfbälle im Spiel aus 9,6 statt 7,0 m kommen (Quote aufs Tor
//           sonst 22 % statt echt 33–41 %).
//   aim, miss – Zielbereich und Streuung der Schützen, Faktoren (Spielwerte, eingemessen auf gleich viele Tore wie vorher).
import { clamp } from '../core/math.js';
import { cap1 } from './skill.js';

export const KEEP = {
  on: true,
  stand: true, out: 2, outK: 0.5, near: 0.4, nearAt: 20,
  judge: true, base: -0.321, gap: 2.01, way: -0.253, high: 0.997, highAt: 1.7, head: -0.7, skill: 1.5, wide: 0.4,
  aim: 0.7, miss: 1.3,
};
const AVG = 0.61; // Torwartspiel heutiger Torhüter im Schnitt (actions.js keeperSaves)
export const keepOn = (m, part) => KEEP.on && KEEP[part] && !!m.pitch.keeperSweep;

// Stellung für einen Ball bei pos: Abstand vor der Torlinie und seitlich.
export function keeperSpot(pitch, pos) {
  const dx = Math.max(0.1, pitch.halfLength - Math.abs(pos.x)), z = pos.z;
  const out = Math.min(KEEP.out, dx * KEEP.outK);
  const near = KEEP.near * Math.min(1, ((Math.atan2(Math.abs(z), dx) * 180) / Math.PI) / KEEP.nearAt);
  return { out, z: clamp((z * out) / dx + Math.sign(z) * near, -pitch.goalHalfWidth, pitch.goalHalfWidth) };
}

// Beim Abschuss: Wo stand der Torwart (actions.js shoot, headerTouch)?
export function noteKeeper(m, team) {
  if (!keepOn(m, 'judge')) return;
  const gk = m.players.find((q) => q.team !== team && q.role === 'gk');
  m.shotKeeper = gk ? { x: gk.pos.x, z: gk.pos.z, t: m.time } : null;
}

// Chance, dass der Schuss am Torwart vorbeigeht; null = keine Angabe (alte Rechnung), -1 = Ball geht klar vorbei, er lässt ihn durch.
export function goalChance(m, p, { goalX, lineZ, lineY, edge, extra = 0 }) {
  const k = m.shotKeeper, from = m.shotFrom;
  if (!k || !from || k.t !== m.shotTime || m.time - k.t > 3) return null;
  if (Math.abs(lineZ) > m.pitch.goalHalfWidth + KEEP.wide) return -1;
  const dx = goalX - from.x, dz = lineZ - from.z, L = Math.hypot(dx, dz) || 1;
  const gap = Math.abs((k.x - from.x) * dz - (k.z - from.z) * dx) / L, way = Math.max(0, ((k.x - from.x) * dx + (k.z - from.z) * dz) / L);
  const x = KEEP.base + KEEP.gap * gap + KEEP.way * way + (lineY > KEEP.highAt ? KEEP.high : 0) + (m.ball.lastAction === 'header' ? KEEP.head : 0) - KEEP.skill * (cap1(p.attrs.keeping) - AVG + edge) + extra;
  return 1 / (1 + Math.exp(-x));
}
