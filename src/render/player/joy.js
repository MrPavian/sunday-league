// Torjubel mit Übergängen (motion.js joy): Die Arme gehen sichtbar hoch und wieder herunter, gehüpft wird aus den Knien, der Knierutscher geht
// zu Boden und steht wieder auf. Nur Darstellung.
// Vorher sprang die Haltung im ersten Bild um 150° (Median, 38 Jubel) und am Ende um 88°; die Hüfte wippte mit steifen Beinen, auch im Lauf.
import { habit } from './motion.js';
import { lerp, smooth } from './poses.js';

// Spielwerte: Übergang (s) beim Jubel und beim Gegentor, höchste Wartezeit (s, jeder reagiert etwas anders), zu Boden und wieder hoch (s).
export const JOY = { blend: 0.3, sad: 0.6, wait: 0.35, down: 0.3, up: 0.6 };
// Hüpfen: Höhe (m, wie bisher) und Takt der Arme (Hüpfer je halber Schwingung, gestures.js). Bodenkontakt CONTACT s (Spielwert), Flugzeit
// und Kniebeuge hergeleitet (freier Fall; die Hüfte federt so tief, dass sie mit der Absprunggeschwindigkeit abhebt).
const HOP = { faust: [0.06, 3], tanz: [0.12, 4], umarmen: [0.09, 6], schrei: [0.07, 6] }, CONTACT = 0.25, G = 9.81;
const UPPER = ['spine', 'head', 'upperArmL', 'lowerArmL', 'upperArmR', 'lowerArmR'];

// Vor resetPose: Die Knochen zeigen noch das letzte Bild. → welcher Jubel gezeigt wird (null = noch keiner).
export function joyNow(m, celebrate, sad, speed, dt) {
  const J = (m.joy ??= { name: null, s: 9, T: JOY.blend, t: 0, wait: 0, hop: 0, y: 0, knee: 0, from: new Float32Array(18) });
  J.wait = celebrate ? (J.wait ?? 0) + dt : 0;
  const show = celebrate && (J.name && J.name !== 'sad' ? true : J.wait > JOY.wait * habit(m.hash ?? 0).out * 4) ? celebrate : null, name = show ?? (sad && !celebrate ? 'sad' : null);
  if (name !== J.name) {
    let i = 0;
    for (const n of UPPER) for (const k of ['x', 'y', 'z']) J.from[i++] = m.bones[n].rotation[k];
    if (!J.name || J.name === 'sad') J.t = 0;
    (J.name = name), (J.s = 0), (J.T = name === 'sad' ? JOY.sad : JOY.blend);
  }
  (J.t += dt), (J.s += dt);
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
  return show;
}

// Zeit für die Bewegungen des Jubels: im Takt des Hüpfens, sonst wie die Figur im Stand atmet (vorher lief sie mit den Schritten, im Lauf
// fünf Faustschläge je Sekunde).
export function joyTime(J, name) {
  const H = HOP[name];
  return H ? (Math.PI * J.t) / (H[1] * (CONTACT + 2 * Math.sqrt((2 * H[0]) / G))) : J.t * 2.57;
}

// Oberkörper von der Haltung davor in die neue überblenden.
export function joyBlend(m) {
  const J = m.joy;
  if (J.s >= J.T) return;
  const w = smooth(0, 1, J.s / J.T);
  let i = 0;
  for (const n of UPPER) for (const k of ['x', 'y', 'z']) m.bones[n].rotation[k] = lerp(J.from[i++], m.bones[n].rotation[k], w);
}
