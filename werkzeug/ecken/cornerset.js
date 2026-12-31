// Ecken wie im echten Spiel (Audit, Abwehr bei Ecken). Schalter CORNER_SET, nur Großfeld, aus = wie vorher (bitgleich).
// Diagnose: Im Strafraum standen 3 Angreifer und 4 Verteidiger, echt 5,5 und 9,0 (Metrica Sports, 15 weite Ecken in 2 Spielen); der Ball
// zielte 2–3,5 m vor die Torlinie, echt im Median 5,5 m (StatsBomb, 895 Ecken). Die Abwehr war nur bei 15 % zuerst am Ball (echt 54 %).
//   place – 6 Angreifer laufen ein, darunter die backs kopfballstärksten Verteidiger; jedem steht ein Verteidiger gegenüber, 3 weitere decken
//           Räume vor dem Tor.
//   aim   – hohe Ecken der KI: Zielorte und Häufigkeit nach den echten Landepunkten (erster Pfosten 35 %, Mitte 47 %, langer Pfosten 18 %).
//   guard – die Raumdecker bleiben bis zum ersten Kontakt in ihrem Raum und greifen den Ball an, wenn er höchstens go m daneben herunterkommt;
//           sonst geht der Schnellste der ganzen Mannschaft zum Ball. Der Torwart läuft Ecken nur bis claim m vor der Linie entgegen.
//           duel: Kopfball der Angreifer im Gedränge (sonst HEAD_DUEL.factor 0,6). Spielwert: Mit 0,6 fiel nach 3,6 % der hohen Ecken ein Tor (echt
//           3,5 %), bei nur 1,9 statt 7,5 hohen Ecken je Spiel aber 0,07 statt 0,26 Tore je Spiel.
// Orte: m vor der Torlinie, m zur Seite der Ecke hin. Zahlen aus den Daten oben, Raumdecker und Laufwege Spielwerte.
import { attackDir } from './players.js';

export const CORNER_SET = { on: false, minFormat: 11, place: true, aim: true, guard: true, go: 4, claim: 3.5, duel: 0.8,
  backs: 2,
  runs: [[6, 1], [9, 3], [5, 5], [6.5, -4], [9.5, -2], [11.5, 0]], zones: [[2.5, 3.5], [6.5, -1.5], [7, -6.5]],
  target: { near: [5, 5], mid: [5.5, 1.5], far: [6.5, -4] } };
export const cornerOn = (m, part) => CORNER_SET.on && CORNER_SET[part] && (m.pitch.format ?? 5) >= CORNER_SET.minFormat;

// Orte [m vor der Torlinie, m zur Eckenseite] für die Ecke des Teams team von der Seite side.
export const cornerPoints = (m, team, side, list) => list.map(([d, z]) => ({ x: attackDir(m, team) * (m.pitch.halfLength - d), z: side * z }));

// Zielzone der KI aus einer Zufallszahl r: 80 % hoch (wie vorher), sonst kurz.
export const cornerChoice = (r) => (r < 0.28 ? 'near' : r < 0.66 ? 'mid' : r < 0.8 ? 'far' : 'short');
