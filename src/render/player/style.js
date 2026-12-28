// Eigener Laufstil je Spieler (Roadmap 74 a; Schalter MOTION.style). Nur Darstellung, fest aus Aussehen, Nummer und Eigenschaften abgeleitet,
// nie gewürfelt: Man erkennt einen Spieler am Gang wieder. Dazu schwere Beine bei Müdigkeit und Humpeln mit Schürfwunde.
// Streuung zwischen Läufern: Schrittfrequenz ±5 %, Bodenkontakt ±7,5 % (115 Läufer, 9–13 km/h: Patoz u. a. 2022, PMC9760857, Tabelle 1),
// Rumpfneigung ±3,6° (24 Läufer, 3,4 m/s: Teng & Powers 2014, J Orthop Sports Phys Ther 44:785). Der Hub des Körpers folgt daraus (poses.js).
// Arme, Schulterdrehung, Knie, Fersen, Fußstellung, Müdigkeit, Humpeln und der Einfluss der Eigenschaften: Spielwerte.
import { MOTION } from './motion.js';

const SD = { f: 0.05, duty: 0.075, lean: 0.063, elbow: 0.2, swing: 0.22, out: 0.07, twist: 0.35, knee: 0.15, heel: 0.2, toe: 0.09, chin: 0.05 };
export const WORN = { from: 0.55, to: 0.3, duty: 0.08, elbow: 0.45, lean: 0.09, chin: 0.16, lift: 0.3, swing: 0.25 };
export const LIMP = 0.72; // Bodenkontakt des wunden Beins gegenüber dem gesunden

// Feste Zahl je Merkmal: gleichverteilt 0…1 oder normalverteilt, höchstens zwei Streuungen.
export const uniform = (h, n) => ((Math.imul((h ^ (n * 0x9e3779b1)) | 1, 0x85ebca6b) >>> 8) + 1) / 0x1000001;
export function normal(h, k) {
  return Math.max(-2, Math.min(2, Math.sqrt(-2 * Math.log(uniform(h, k + 20))) * Math.cos(2 * Math.PI * uniform(h, k + 40))));
}
const clamp = (x) => Math.max(-1, Math.min(1, x)), clamp2 = (x) => Math.max(-2, Math.min(2, x));

// a = Eigenschaften (0…1) oder nichts, belly = Bauch 0…0,9.
export function runStyle(h, a = null, belly = 0.2) {
  const z = (k) => normal(h, k);
  const fast = a ? clamp((a.pace - 0.5) * 3) : 0, neat = a ? clamp((a.technique - 0.5) * 3) : 0, heavy = clamp((belly - 0.25) * 2);
  const f = z(1);
  return {
    f: 1 + SD.f * clamp2(f + 0.4 * neat - 0.4 * heavy), // Techniker: kurze schnelle Schritte
    duty: 1 + SD.duty * clamp2(0.32 * f + 0.95 * z(2) - 0.4 * fast + 0.6 * heavy), // schnelle Leute federn, schwere bleiben länger am Boden (r = 0,32: dieselbe Studie)
    lean: SD.lean * z(3),
    elbow: SD.elbow * z(4) + 0.55 * Math.max(0, -neat), // Dorfkicker lassen die Arme hängen
    swing: 1 + SD.swing * z(5),
    out: Math.max(-0.05, SD.out * z(6) + 0.1 * Math.max(0, heavy)),
    twist: 1 + SD.twist * z(7),
    knee: 1 + SD.knee * clamp2(z(8) + 0.5 * fast),
    heel: 1 + SD.heel * clamp2(z(9) + 0.5 * fast - 0.5 * heavy),
    toe: Math.max(-0.05, 0.1 + SD.toe * z(10)), // nach außen gedreht, wenige nach innen
    chin: SD.chin * z(11),
  };
}

// Eigener Schussstil (Roadmap 74 c; Schalter MOTION.shot): Ausholen, Drehung und Durchschwung je Schütze; der Kontakt bleibt für alle gleich, damit der
// Fuß am Ball ist. Streuung zwischen Schützen: Kniebeugung beim Ausholen ±27 %, Beckendrehung ±44 %, Bein zur Seite ±8,4° (7 Hobbyspieler,
// Scurr & Hall 2009, J Sports Sci Med 8:230, Tabellen 2 und 3). Oberschenkel, Durchschwung, Arme und Einfluss der Eigenschaften: Spielwerte.
const SHOT = { knee: 0.27, twist: 0.44, tilt: 0.147, thigh: 0.2, follow: 0.2, arm: 0.3 };
export function kickStyle(h, a = null) {
  const z = (k) => normal(h, k), hard = a ? clamp(((a.shooting + (a.strength ?? 0.5)) / 2 - 0.5) * 3) : 0;
  const back = clamp2(z(16) + 0.5 * hard);
  return {
    knee: 1 + SHOT.knee * back,
    thigh: 1 + SHOT.thigh * clamp2(0.6 * back + 0.8 * z(17)),
    twist: Math.max(0.15, 1 + SHOT.twist * z(18)),
    tilt: SHOT.tilt * z(19),
    follow: 1 + SHOT.follow * clamp2(z(20) + 0.5 * hard),
    arm: 1 + SHOT.arm * z(21),
  };
}
const PLAIN = { knee: 1, thigh: 1, twist: 1, tilt: 0, follow: 1, arm: 1 };
export const shotStyle = (m) => (MOTION.shot && m.shot) || PLAIN;

// Schwere Beine 0…1 aus der Ausdauer (sim: 1 frisch, die Müdesten am Ende etwa 0,3).
export const worn = (stamina) => Math.max(0, Math.min(1, (WORN.from - stamina) / (WORN.from - WORN.to)));
// Laufstil dieser Figur (MatchView vergibt ihn) oder nichts: Standardfigur.
export const styled = (m) => (MOTION.style && m.style) || null;

// Hub des Körpers je Schritt (m) aus Schritten je s und Anteil am Boden, wie motion.js RISE (Sinusmodell der Bodenkraft, Morin u. a. 2005).
export function riseOf(f, duty) {
  const tk = (2 * duty) / f, tf = Math.max(0, 1 / f - tk), g = 9.81;
  return g * (((tf / tk + 1) * tk * tk) / (2 * Math.PI) - (tk * tk) / 8 + (tf * tf) / 8);
}
