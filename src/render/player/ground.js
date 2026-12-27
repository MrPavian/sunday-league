// Kein Körperteil im Boden: letzte Ebene, nachdem alle Posen gemischt sind (nur Darstellung; tests/ground_contact.test.js).
// Gemessen 2026-12-27 vorher: Grätsche 9 von 10 Bildern mit dem Unterschenkel bis 45 cm im Rasen, Hechtsprung Hand bis 36 cm.
// Aufrecht stellt sie den Fuß flach auf und hebt die Hüfte etwas an; am Boden legt sie Knöchel, Ellbogen und Hand auf den Rasen, das Knie
// beugt sich passend. Wer nirgends im Boden steckt, bleibt unverändert.
import { Quaternion, Vector3 } from 'three';
import { smooth } from './poses.js';

// Mindesthöhe der Gelenke (halbe Dicke des Körperteils, m): Knie, Knöchel, Ellbogen, Hand, Kopfmitte; toe: so tief darf die Schuhspitze.
const MIN = { knee: 0.05, ankle: 0.06, elbow: 0.05, hand: 0.04, head: 0.12, toe: -0.02 };
const HAND = 0.27; // Ellbogen → Handmitte (m)
const HEAD = 0.13; // Kopfgelenk → Kopfmitte
const TOE = [0, -0.08, 0.21]; // Schuhspitze und Ferse vom Knöchel aus (Maße wie poses.js clearGround)
const HEEL = [0, -0.08, -0.09];

const v = () => new Vector3();
const q = () => new Quaternion();
const [pHip, pSpine, pTop, pKnee, pEnd, a, b, u, w, t1, t2, side, pole, NONE] = Array.from({ length: 14 }, v);
const [qHip, qSpine, qUp, qLow, qEnd, d, inv] = Array.from({ length: 7 }, q);

// Rumpf: Lage von Hüfte und Oberkörper in Figur-Koordinaten.
function trunk(bn) {
  qHip.copy(bn.root.quaternion).multiply(bn.hips.quaternion);
  pHip.copy(bn.hips.position).applyQuaternion(bn.root.quaternion).add(bn.root.position);
  qSpine.copy(qHip).multiply(bn.spine.quaternion);
  pSpine.copy(bn.spine.position).applyQuaternion(qHip).add(pHip);
}

// Richtung dir (Länge len) so drehen, dass das Ende mindestens auf Höhe min liegt; Q dreht mit. from = Höhe des Anfangs. Zeigt sie fast
// senkrecht nach unten, weicht sie zur Seite aus, je tiefer, desto mehr (sonst klappte sie von Bild zu Bild um).
function raise(Q, dir, from, min, len, side) {
  const deep = min - from - dir.y;
  if (deep <= 0) return false;
  const y = Math.max(-len, Math.min(len, min - from)), r = Math.sqrt(Math.max(0, len * len - y * y));
  const x = dir.x + side.x * deep, z = dir.z + side.z * deep, flat = Math.hypot(x, z) || 1;
  w.set((x / flat) * r, y, (z / flat) * r);
  turn(Q, dir, w);
  dir.copy(w);
  return true;
}
const turn = (Q, from, to) => Q.premultiply(d.setFromUnitVectors(a.copy(from).normalize(), b.copy(to).normalize()));

function arm(bn, s) {
  const up = bn[`upperArm${s}`], low = bn[`lowerArm${s}`];
  side.set(s === 'L' ? 1 : -1, 0, 0).applyQuaternion(qHip);
  pTop.copy(up.position).applyQuaternion(qSpine).add(pSpine);
  qUp.copy(qSpine).multiply(up.quaternion);
  qLow.copy(qUp).multiply(low.quaternion);
  u.copy(low.position).applyQuaternion(qUp);
  let moved = raise(qUp, u, pTop.y, MIN.elbow, u.length(), side);
  pKnee.copy(pTop).add(u);
  moved = raise(qLow, u.set(0, -HAND, 0).applyQuaternion(qLow), pKnee.y, MIN.hand, HAND, side) || moved;
  if (!moved) return;
  up.quaternion.copy(inv.copy(qSpine).invert()).multiply(qUp);
  low.quaternion.copy(inv.copy(qUp).invert()).multiply(qLow);
}

// Tiefster Punkt des Schuhs unter dem Knöchel (qEnd).
const toeLow = () => Math.min(w.set(...TOE).applyQuaternion(qEnd).y, w.set(...HEEL).applyQuaternion(qEnd).y);

// Bein bis zum Knöchel: Lage der Gelenke (pTop, pKnee, pEnd) und Drehung der Teile (qUp, qLow, qEnd).
function reach(bn, s) {
  const up = bn[`upperLeg${s}`], low = bn[`lowerLeg${s}`], foot = bn[`foot${s}`];
  pTop.copy(up.position).applyQuaternion(qHip).add(pHip);
  qUp.copy(qHip).multiply(up.quaternion);
  qLow.copy(qUp).multiply(low.quaternion);
  qEnd.copy(qLow).multiply(foot.quaternion);
  pKnee.copy(low.position).applyQuaternion(qUp).add(pTop);
  pEnd.copy(foot.position).applyQuaternion(qLow).add(pKnee);
}

// Aufrecht (weight 1): Steckt die Spitze oder die Ferse im Rasen, stellt sich der Fuß flach auf, höchstens bis waagerecht. Kippt der Körper zur
// Seite (Hechtsprung), bleibt er, wie er ist.
function flat(bn, s, weight) {
  if (weight <= 0) return;
  reach(bn, s);
  const low = toeLow(), need = MIN.toe - pEnd.y - low;
  if (need <= 0) return;
  weight *= 1 - smooth(0.1, 0.4, Math.abs(w.set(1, 0, 0).applyQuaternion(qEnd).y));
  qUp.copy(qEnd);
  w.set(0, 0, 1).applyQuaternion(qEnd);
  if (Math.hypot(w.x, w.z) < 0.05) w.set(0, 1, 0).applyQuaternion(qEnd).multiplyScalar(-Math.sign(w.y)); // Fuß senkrecht: Richtung vom Spann
  qEnd.setFromAxisAngle(a.set(0, 1, 0), Math.atan2(w.x, w.z));
  const gain = toeLow() - low;
  if (gain <= 0) return;
  qUp.slerp(qEnd, Math.min(1, need / gain) * weight);
  bn[`foot${s}`].quaternion.copy(inv.copy(qLow).invert()).multiply(qUp);
}

// Bein: Knöchel senkrecht heben, bis der Schuh aufsetzt; das Knie beugt sich in seiner Richtung weiter, der Schuh behält seine Lage.
function leg(bn, s) {
  const up = bn[`upperLeg${s}`], low = bn[`lowerLeg${s}`], foot = bn[`foot${s}`], l1 = low.position.length(), l2 = foot.position.length();
  reach(bn, s);
  const ankle = Math.max(MIN.ankle, MIN.toe - toeLow()); // steht der Schuh auf der Spitze, ist der Knöchel höher
  if (pEnd.y >= ankle && pKnee.y >= MIN.knee) return;
  const thigh = t1.copy(pKnee).sub(pTop), shin = t2.copy(pEnd).sub(pKnee), deep = Math.max(0, ankle - pEnd.y);
  pEnd.y += deep;
  // Strecke Hüfte → Knöchel, Knie im Dreieck; Richtung des Knies wie bisher, bei fast gestrecktem Bein nach vorn.
  const line = side.copy(pEnd).sub(pTop), len = Math.min(l1 + l2 - 1e-4, Math.max(0.05, line.length()));
  line.normalize();
  pole.copy(thigh).addScaledVector(w.set(0, 0, 1).applyQuaternion(qUp), deep);
  pole.addScaledVector(line, -pole.dot(line)).normalize();
  const along = (l1 * l1 - l2 * l2 + len * len) / (2 * len), out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  pKnee.copy(pTop).addScaledVector(line, along).addScaledVector(pole, out);
  u.copy(pKnee).sub(pTop);
  turn(qUp, thigh, u);
  raise(qUp, u, pTop.y, MIN.knee, l1, NONE);
  pKnee.copy(pTop).add(u);
  u.copy(pEnd).sub(pKnee).setLength(l2);
  turn(qLow, shin, u);
  raise(qLow, u, pKnee.y, ankle, l2, NONE);
  up.quaternion.copy(inv.copy(qHip).invert()).multiply(qUp);
  low.quaternion.copy(inv.copy(qUp).invert()).multiply(qLow);
  foot.quaternion.copy(inv.copy(qLow).invert()).multiply(qEnd);
}

// Wie weit die Schuhe (OUT.sole) und Knie (OUT.knee) im Boden stecken (m, 0 = nirgends).
const OUT = { sole: 0, knee: 0 };
function deepest(bn) {
  OUT.sole = OUT.knee = 0;
  for (const s of ['L', 'R']) {
    reach(bn, s);
    OUT.knee = Math.max(OUT.knee, MIN.knee - pKnee.y);
    OUT.sole = Math.max(OUT.sole, MIN.toe - pEnd.y - toeLow());
  }
}

export function groundLayer({ bn, model }) {
  trunk(bn);
  const upright = smooth(0.45, 0.7, pHip.y), dip = model.rest.hips[1] - bn.hips.position.y; // so weit geht die Pose selbst in die Knie
  for (const s of ['L', 'R']) flat(bn, s, upright);
  // Kopf und Knie heben den ganzen Körper (auf allen vieren muss die Hüfte über die Knie), die Schuhe höchstens gut die Hälfte von dem, was
  // die Pose in die Knie geht: So federt eine Landung weiter ab, und beim Hineingrätschen knickt das Knie nicht schlagartig.
  deepest(bn);
  qUp.copy(qSpine).multiply(bn.head.quaternion);
  const head = pSpine.y + u.copy(bn.head.position).applyQuaternion(qSpine).y + w.set(0, HEAD, 0).applyQuaternion(qUp).y;
  const up = Math.max(0, MIN.head - head, OUT.knee, Math.min(OUT.sole, Math.max(0, dip * 0.6)) * smooth(0.1, 0.5, pHip.y));
  if (up > 0) {
    bn.hips.position.y += up;
    trunk(bn);
  }
  for (const s of ['L', 'R']) leg(bn, s), arm(bn, s);
}
