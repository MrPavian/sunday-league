// Schiedsrichter-Assistenten an der Linie und vierter Offizieller (sim/officials.js, Audit P2-12b/c) – nur Darstellung, ohne three.js
// (tests/gespann.test.js).
// Sie halten die Höhe des vorletzten Verteidigers: langsam im Seitschritt mit Blick aufs Feld, ab side m/s im Sprint nach vorn. Bei Abseits
// oder gemeldetem Foul bleiben sie stehen und heben die Fahne (flag s). top m/s, acc m/s². Spielwerte.
import { assistantSpot } from '../sim/officials.js';

export const ASSIST = { top: 6.5, acc: 7, side: 2.8, flag: 3 };
export const ASSIST_KIT = { shirt: 0x1c1c1c, shorts: 0x1c1c1c, socks: 0x1c1c1c };
const SKINS = [0xf1d0b5, 0xe6b894, 0xd29f7a, 0xb57c55, 0x8d5a3b];
const HAIRS = [0x2a1d14, 0x4a3222, 0x7a5230, 0x8a8a8a, 0x1a1a1a];

// Aussehen fest aus dem Spiel (kein Spielzufall).
export function assistantLook(match, i) {
  const h = (Math.imul((match.seed ?? 1) ^ (i * 7919 + 31), 0x9e3779b1) + 0x7f4a7c15) >>> 0;
  return { skin: SKINS[h % 5], hair: HAIRS[(h >>> 4) % 5], bald: (h >>> 8) % 10 < 2, beard: (h >>> 12) % 10 < 3, belly: 0.1 + ((h >>> 16) % 20) / 100, height: 0.97 + ((h >>> 20) % 7) / 100, flag: true };
}

// Ein Bild weiter: st { x, z, v, yaw } – Ort, Tempo längs der Linie, Drehung. Rückgabe: Fahne oben?
export function stepAssistant(st, match, i, dt) {
  const spot = assistantSpot(match, i), f = match.flag, up = f?.i === i && match.time - f.at < ASSIST.flag;
  if (st.x == null) (st.x = spot.x), (st.v = 0), (st.yaw = spot.z > 0 ? Math.PI : 0);
  st.z = spot.z;
  const dx = spot.x - st.x, want = up || Math.abs(dx) < 0.25 ? 0 : Math.sign(dx) * Math.min(ASSIST.top, Math.abs(dx) * 1.6);
  st.v += Math.max(-ASSIST.acc * dt, Math.min(ASSIST.acc * dt, want - st.v));
  st.x += st.v * dt;
  st.run = Math.abs(st.v) > ASSIST.side - (st.run ? 0.8 : 0);
  const to = st.run ? (st.v > 0 ? Math.PI / 2 : -Math.PI / 2) : Math.atan2(match.ball.pos.x - st.x, match.ball.pos.z - st.z);
  const turn = Math.atan2(Math.sin(to - st.yaw), Math.cos(to - st.yaw));
  st.yaw += Math.max(-7 * dt, Math.min(7 * dt, turn));
  return up;
}

// Vierter Offizieller: steht an der Mittellinie vor der Gegengerade. Er zeigt nacheinander jeden Wechsel (Rückennummern, rot raus, grün rein)
// und die Nachspielzeit; show s je Anzeige. Trainingsjacke und lange Hose. Spielwerte.
export const FOURTH_FIG = { out: 1.4, show: 3 };
export const FOURTH_KIT = { shirt: 0x1c1c1c, shorts: 0x23272d, socks: 0x1c1c1c, trousers: true };
// Ein Bild weiter: st { queue: [[Text, Farbe], …][], t }. Rückgabe: was gerade auf der Tafel steht, oder null.
export function stepBoardQueue(st, dt) {
  if (!st.queue.length) return null;
  st.t += dt;
  if (st.t >= FOURTH_FIG.show) (st.t = 0), st.queue.shift();
  return st.queue[0] ?? null;
}
export const boardSub = (out, inn) => [[String(out), '#ff4a3d'], [String(inn), '#4be06a']];
export const boardTime = (minutes) => [[`+${minutes}`, '#ffd23f']];
