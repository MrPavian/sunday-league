// Torjubel und Gesten mit Übergängen (motion.js joy): Die Arme gehen sichtbar hoch und wieder herunter, gehüpft wird aus den Knien, der
// Knierutscher geht zu Boden und steht wieder auf. Nur Darstellung.
// Vorher sprang die Haltung beim Jubel im ersten Bild um 150° (Median, 38 Jubel), bei den 39 Gesten um 53° am Anfang und 88° am Ende (Karte und
// Fahne 174°); die Hüfte wippte mit steifen Beinen, auch im Lauf.
import { B } from './bones.js';
import { habit } from './motion.js';
import { lerp, mixPose, smooth, snapPose } from './poses.js';

// Spielwerte: Übergang (s) bei Jubel und Gesten und beim Gegentor, höchste Wartezeit (s, jeder reagiert etwas anders), zu Boden und wieder hoch (s).
export const JOY = { blend: 0.3, sad: 0.6, wait: 0.35, down: 0.3, up: 0.6 };
// Hüpfen: Höhe (m, wie bisher) und Takt der Arme (Hüpfer je halber Schwingung, gestures.js). Bodenkontakt CONTACT s (Spielwert), Flugzeit
// und Kniebeuge hergeleitet (freier Fall; die Hüfte federt so tief, dass sie mit der Absprunggeschwindigkeit abhebt).
const HOP = { faust: [0.06, 3], tanz: [0.12, 4], umarmen: [0.09, 6], schrei: [0.07, 6] }, CONTACT = 0.25, G = 9.81;
// Bücken mit festen Füßen (quiet.js): so tief geht die Hüfte (m, Spielwert).
const DIP = { stutzen: 0.24, puste: 0.12 };
const UPPER = ['spine', 'head', 'upperArmL', 'lowerArmL', 'upperArmR', 'lowerArmR'];
const LEGS = new Set(['wade', 'klettern', 'schuh', 'dehnenL', 'dehnenR', 'kreisen', 'hopser']); // Gesten mit den Beinen: ganze Figur überblenden
// Armkreisen zählt über die volle Drehung hinaus: eine Runde abziehen, sonst dreht der Übergang sie zurück.
const turn = (a) => (a < -3.5 ? a + 2 * Math.PI : a > 3.5 ? a - 2 * Math.PI : a);

// Vor resetPose: Die Knochen zeigen noch das letzte Bild. gesture = Geste, die gerade gezeigt wird; busy = Hände werden gebraucht (Hecht, Foul):
// kein Übergang. → welcher Jubel gezeigt wird (null = noch keiner).
export function joyNow(m, { celebrate, sad, gesture, busy, speed, dt }) {
  const fresh = !m.joy; // neue Figur: keine Haltung davor, sie steht sofort in der Geste
  const J = (m.joy ??= { name: null, on: false, s: 9, T: JOY.blend, t: 0, wait: 0, hop: 0, dip: 0, y: 0, knee: 0, legs: false, from: null });
  J.wait = celebrate ? J.wait + dt : 0;
  const show = celebrate && (fresh || J.on || J.wait > JOY.wait * habit(m.hash ?? 0).out * 4) ? celebrate : null;
  const name = show ?? (sad && !celebrate ? 'sad' : (gesture ?? null));
  if (name !== J.name) {
    (J.from ??= new Float32Array(snapPose(m).length)).set(snapPose(m));
    J.legs = LEGS.has(name) || (LEGS.has(J.name) && speed < 0.5);
    if (!J.on) J.t = 0;
    (J.name = name), (J.on = !!show), (J.s = fresh ? 9 : 0), (J.T = name === 'sad' ? JOY.sad : JOY.blend);
  }
  (J.t += dt), (J.s += busy ? 9 : dt);
  // Knierutscher: herunter bei Tempo, wieder hoch, wenn er steht oder der Jubel endet.
  const kneel = name === 'rutscher' && speed > (J.knee > 0 ? 0.3 : 2.5);
  J.knee = Math.max(0, Math.min(1, J.knee + (kneel ? dt / JOY.down : -dt / JOY.up)));
  // Hüpfen nur im Stand, weich ein und aus. y < 0 Knie beugen, > 0 in der Luft.
  const h = HOP[name]?.[0] ?? 0;
  J.hop += ((m.fp?.idle ? h : 0) - J.hop) * Math.min(1, dt * 6);
  J.y = 0;
  if (h && J.hop > 0.004) {
    const v = Math.sqrt(2 * G * h), T = CONTACT + (2 * v) / G, c = J.t % T, k = J.hop / h;
    J.y = k * (c < CONTACT ? -((v * CONTACT) / Math.PI) * Math.sin((Math.PI * c) / CONTACT) : v * (c - CONTACT) - (G / 2) * (c - CONTACT) ** 2);
  }
  J.dip += ((m.fp?.idle ? (DIP[name] ?? 0) : 0) - J.dip) * Math.min(1, dt * 7);
  if (J.dip > 0.002) J.y -= J.dip;
  return show;
}

// Zeit für die Bewegungen des Jubels: im Takt des Hüpfens, sonst wie die Figur im Stand atmet (vorher lief sie mit den Schritten, im Lauf
// fünf Faustschläge je Sekunde).
export function joyTime(J, name) {
  const H = HOP[name];
  return H ? (Math.PI * J.t) / (H[1] * (CONTACT + 2 * Math.sqrt((2 * H[0]) / G))) : J.t * 2.57;
}

// Von der Haltung davor in die neue überblenden (nur den Oberkörper, damit die Füße weiterlaufen; bei Gesten mit den Beinen alles).
export function joyBlend(m) {
  const J = m.joy;
  if (J.s >= J.T) return;
  const w = smooth(0, 1, J.s / J.T);
  if (J.legs) return mixPose(m, J.from, w);
  for (const n of UPPER) {
    const r = m.bones[n].rotation, i = B[n] * 3;
    r.set(lerp(turn(J.from[i]), turn(r.x), w), lerp(J.from[i + 1], r.y, w), lerp(J.from[i + 2], r.z, w));
  }
}
