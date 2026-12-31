import { smooth } from './poses.js';
import { BALL_VISUAL_RADIUS } from '../BallModel.js';

// Ballführen (Roadmap 74 d; Schalter MOTION.lead). Nur Darstellung. Die Simulation stößt den Ball an, sobald er nah genug ist und die Sperrzeit
// abgelaufen ist – egal, wo die Füße gerade sind. Im Bild geht deshalb das Bein, das gerade nach vorn schwingt, mit der Spitze an den Ball:
// zum Zeitpunkt der Berührung, höchstens so weit verschoben, dass es noch vor dem Aufsetzen trifft. Wer mit ruhendem Ball steht, stellt die Sohle darauf.
// q = zweite Hälfte des Schwungs 0…1 (1 = setzt auf): Kontakt zwischen from und to, rise vorher geht der Fuß hin, hold bleibt er dran. late: eine
// Berührung kurz nach dem Aufsetzen übernimmt noch dieses Bein. near: So nah stößt die Simulation ihn an (sim/actions.js REACH · 0,8).
// sole: ruhender Ball (m/s) seit wait s im Bereich far/wide vor dem Körper; on/off s hinauf und herunter. Spielwerte.
export const LEAD = { near: 0.6, from: 0.4, to: 0.88, rise: 0.35, hold: 0.05, late: 1.15, run: 0.6, sole: { still: 0.35, wait: 0.3, far: [0.12, 0.5], wide: 0.3, on: 0.2, off: 0.12 } };
export const newLead = () => ({ side: 1, x: 0, z: 0, w: 0, sole: false, phase: 0, rate: 0, cool: 0, since: 9, at: NaN, hit: false, rest: 0 });

// Platz für die Beine (Schalter MOTION.room): Die Simulation lässt den Ball unter dem Körper durchrollen, im Bild liefen die Beine durch ihn hindurch.
// Gezeigt wird er deshalb vor oder neben den Beinen: Im Feld |x| < wide, −back < z < front (Figur, m) bleibt ein Ball, der von vorn kommt (z > ahead), vor den
// Füßen, einer von hinten (nach einer Drehung) rollt seitlich vorbei – dabei bleibt es, bis er das Feld verlässt. rate – so schnell weicht er aus (m/s). Spielwerte.
export const ROOM = { wide: 0.34, front: 0.45, back: 0.5, ahead: 0.2, rate: 3 };
export const newRoom = () => ({ way: 0, x: 0, z: 0 }); // x, z = Versatz in der Welt; way: 2 vorn, ±1 Seite

// Versatz in der Figur für einen Ball bei x, z → AWAY.
const AWAY = { x: 0, z: 0 };
export function roomAt(o, x, z) {
  AWAY.x = AWAY.z = 0;
  if (Math.abs(x) >= ROOM.wide || z >= ROOM.front || z <= -ROOM.back) return AWAY;
  AWAY.way = o.way || (z > ROOM.ahead ? 2 : x < 0 ? -1 : 1);
  if (AWAY.way === 2) AWAY.z = ROOM.front - z;
  else AWAY.x = AWAY.way * ROOM.wide - x;
  return AWAY;
}

// Ein Bild weiter. b = { x, z } Ball in der Figur, angle ihr Blick; null = niemand führt den Ball.
export function stepRoom(o, b, angle, dt) {
  let x = 0, z = 0;
  if (b) {
    const a = roomAt(o, b.x, b.z), c = Math.cos(angle), n = Math.sin(angle);
    o.way = a.x || a.z ? a.way : 0;
    (x = a.x * c + a.z * n), (z = a.z * c - a.x * n);
  } else o.way = 0;
  const d = Math.hypot(x - o.x, z - o.z), k = d > 1e-6 ? Math.min(1, (ROOM.rate * dt) / d) : 1;
  (o.x += (x - o.x) * k), (o.z += (z - o.z) * k);
  return o;
}

// Zeit bis zur nächsten Berührung (s): Sperrzeit vorbei und Ball nah genug (x, z, vx, vz relativ zum Spieler, in der Figur).
export function nextTouch(cool, x, z, vx, vz) {
  const at = (t) => Math.hypot(x + vx * t, z + vz * t);
  if (at(cool) <= LEAD.near) return cool;
  const v2 = vx * vx + vz * vz, b = (x * vx + z * vz) / (v2 || 1), c = (x * x + z * z - LEAD.near ** 2) / (v2 || 1), d = b * b - c;
  return v2 > 0.01 && d > 0 && -b - Math.sqrt(d) > cool ? -b - Math.sqrt(d) : Infinity;
}

// b = { own (sein Ball, flach, niemand schießt), cool (Sperrzeit), x, z, vx, vz, speed, phase (Laufphase) }
export function stepLead(R, b, dt) {
  const d = b.phase - R.phase, S = LEAD.sole;
  if (dt > 0) R.rate = d >= 0 && d < 1.5 ? d / dt : 0;
  R.phase = b.phase;
  R.since = b.own && b.cool > R.cool ? 0 : R.since + dt; // Sperrzeit springt hoch: gerade berührt
  R.cool = b.cool;
  const calm = b.own && b.speed < S.still && Math.hypot(b.vx, b.vz) < S.still && b.z > S.far[0] && b.z < S.far[1] && Math.abs(b.x) < S.wide;
  R.rest = calm ? R.rest + dt : 0;
  if (R.sole || R.rest > S.wait) {
    if (!R.sole) (R.sole = true), (R.w = 0), (R.side = b.x >= 0 ? 1 : -1);
    if (R.rest > 0) (R.x = b.x), (R.z = b.z);
    R.w = Math.max(0, Math.min(1, R.w + (R.rest > 0 ? dt / S.on : -dt / S.off)));
    if (R.w === 0) (R.sole = false), (R.at = NaN);
    return R;
  }
  const per = ((R.phase / Math.PI) % 2 + 2) % 2, q = per % 1, side = per >= 1 ? -1 : 1, k = R.rate / Math.PI; // k: Schwunghälften je Sekunde
  if (side !== R.side) (R.side = side), (R.at = NaN), (R.hit = false), (R.w = 0);
  if (!b.own || b.speed < LEAD.run || k < 0.5) return (R.w = Math.max(0, R.w - dt / 0.06)), (R.at = NaN), R;
  if (!R.hit) {
    const last = q - k * R.since, next = q + k * nextTouch(b.cool, b.x, b.z, b.vx, b.vz);
    const at = last >= LEAD.late - 1 ? Math.max(q, LEAD.from) : next <= LEAD.late ? Math.max(LEAD.from, Math.min(LEAD.to, next)) : NaN;
    R.at = at <= LEAD.to ? at : NaN;
    const t = R.at >= q ? (R.at - q) / k : 0;
    (R.x = b.x + b.vx * t), (R.z = b.z + b.vz * t);
    if (b.room) roomAt(b.room, R.x, R.z), (R.x += AWAY.x), (R.z += AWAY.z);
    if (R.at <= q + 0.001) R.hit = true;
  }
  const want = !(R.at >= 0) ? 0 : R.hit ? 1 - smooth(R.at + LEAD.hold, 1, q) : smooth(R.at - LEAD.rise, R.at, q);
  R.w += Math.max(-dt / 0.05, Math.min(dt / 0.05, want - R.w));
  return R;
}

// Knöchel und Drehung des Fußes (Figur-Koordinaten, m): Spitze hinter dem Ball, so weit nach innen oder außen gedreht, dass der Knöchel
// möglichst in seiner Spur bleibt (hip = seitlicher Abstand des Hüftgelenks) – so ergibt sich Spann, Innen- oder Außenseite von selbst.
const TIP = 0.21, IN = 0.45, OUT = 0.7, BACK = -0.3, FRONT = 0.5;
const AT = { x: 0, z: 0, yaw: 0 };
export function leadFoot(R, hip, sc) {
  const D = (TIP + BALL_VISUAL_RADIUS / sc) * 0.97, out = Math.sign(hip), bx = R.x / sc, bz = R.z / sc;
  const s = out * Math.max(-Math.sin(IN), Math.min(Math.sin(OUT), (out * (bx - hip)) / D));
  AT.yaw = Math.asin(s);
  AT.x = bx - D * s;
  AT.z = Math.max(BACK, Math.min(FRONT, bz - D * Math.cos(AT.yaw)));
  return AT;
}
