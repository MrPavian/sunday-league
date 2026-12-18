// Restverteidigung (FIS 2.0 Folgeauftrag 5, Nutzerentscheid 2026-12-13 „1 und 2“). Schalter REST, aus = wie vorher (bitgleich).
// Diagnose (60 Spiele je Format, Mannschaft 0 press:tief gegen „ausgewogen“): Die Gegner-Schüsse entstehen fast alle aus schnellen
// Ballbesitzen < 10 s nach einem Ballverlust (7er 6,8, 9er 9,3, Großfeld 5,7 je Spiel) und nach Standards (2,7–5,0); aus aufgebautem
// Ballbesitz (≥ 10 s) nur 0,1–1,5. Ein kompakterer Block (deepblock.js DEEP) änderte daran nichts.
// Mit Schalter: Bei eigenem Ballbesitz stellen sich die n tiefsten Verteidiger (nach Systemplatz) torseitig gap m vor die n am weitesten
// vorn stehenden Gegner-Feldspieler (Konter-Abnehmer), seitlich zu side Anteil ihrer Breite, höchstens behind m hinter dem Ball
// bleibend – statt nur auf einer festen Höhe hinter dem Ball zu stehen. Spielwerte.
import { attackDir, clampToPitch } from './players.js';

// Erste Fassung (60 Spiele je Format): Großfeld Gegnerschüsse aus schnellen Ballbesitzen 5,75 → 4,80, Gegentore 1,27 → 0,93;
// 5er/7er neutral; 9er schlechter (Gegner-xG 1,56 → 2,03, Gegentore 1,43 → 1,92) – zwei von drei Verteidigern liefen mit, die Mitte
// war offen. Nachgeschärft: keepMid – bei ungerader Kette bleibt der zentrale Verteidiger im Raum.
// 9er danach weiter schlechter (Gegner-xG 1,56 → 1,92). Ursache (Schussherkunft 9er): mehr Gegnerschüsse nach Standards/Anstößen
// (5,4 → 6,6, Tore 0,33 → 0,60) und aus 11–18 m (3,7 → 6,7) – die Zusteller standen bei Spielunterbrechungen hoch, fern der Kette.
// Nachgeschärft: play – nur im laufenden Spiel (nicht vor der Ausführung eines Standards; m.setPiece bleibt danach gesetzt); maxX – höchstens bis maxX · halbe Länge (0 = Mittellinie).
// Mannschaftswerte (qa-fis) damit: Block gegen den Ball viel länger (Großfeld 44 → 57 m, 9er 31 → 37 m), eigene Passquote Großfeld
// −6 … −9 Punkte, weniger Steilpässe und Schüsse – die Zusteller blieben tief bei den Gegnerstürmern. Nachgeschärft: maxBack – höchstens
// maxBack · halbe Länge hinter dem Ball (Spielwert).
// Mit maxBack 0,45 (60 Spiele je Format): 7er Gegner-xG 1,62 → 1,36 (sicher), Gegnerschüsse 12,8 → 11,4; 5er/9er/Großfeld neutral,
// Block höchstens +1,7 m. qa-fis: mehr Druck nach Ballverlust (+7 … +14 Punkte), weniger Gegner-xG in mehreren Tests; dafür eigene
// Passquote in einigen Stilen −3 … −4 Punkte, Konterabschlüsse ≤ 10 s 7er 40,6 → 35,5 %, 9er 32,2 → 27,1 %.
// Eingeschaltet (Nutzerentscheid 2026-12-14).
// spread (Folgeauftrag 8, Klumpen): Stehen die zwei vordersten Gegner nah beieinander, landeten beide Zusteller fast am selben Fleck
// (7er Verteidiger-Paare < 5 m je Probe 0,02 → 0,37, Großfeld 0,02 → 0,26). Mit spread > 0 halten die zwei Zusteller quer mindestens
// spread · halbe Breite Abstand, jeder auf der Seite seines Systemplatzes. Spielwert, 0 = aus (bitgleich).
// Gemessen (10 Spiele je Format, Klumpen-Paare < 5 m je Probe, 0 / 0,3 / 0,5): 5er 0,58/0,45/0,28, 7er 0,62/0,46/0,28, 9er 0,89/0,72/0,45,
// Großfeld 0,42/0,28/0,23 (Ausgangsstand 02dff2b 0,13–0,18). qa-fis 0,5: nur die Abwehr breiter (5er +0,5 m, ≥ 3 SE), Gegner-xG gleich,
// 7er Tore ausgewogen 1,13 → 1,87 (z 2,2, xG +0,18). Eingeschaltet mit 0,5 (Nutzerentscheid 2026-12-16).
export const REST = { on: true, n: 2, gap: 2, side: 0.8, behind: 4, keepMid: true, play: true, maxX: 0, maxBack: 0.45, spread: 0.5 };

// Befehl „Konter absichern“ (GUARD_ORDER, Spielwert-Schalter): Wirkungstabelle Großfeld (200 Paare) – Gegentore −0,16, Gegner-Schüsse
// −0,55, Konterschüsse gegen −0,08 (alles Rauschen). Der Befehl setzte nur rest 2 (ai/support.js staysBack: zwei Verteidiger rücken
// außen nicht mit); die Restverteidigung stellt aber für jede Mannschaft schon zwei Zusteller. Mit dem Befehl stellen extra weitere
// Verteidiger zu. Aus = wie vorher (bitgleich).
export const GUARD_ORDER = { on: true, extra: 1 };

// Zusteller und vorderste Gegner je Team, einmal je Schritt: restSpot läuft nur in updateTactics (support.js supportSpot), dort
// bewegt sich niemand; m.tactics wird je Schritt neu angelegt und dient als Schlüssel. Nur schneller, gleiches Ergebnis.
const LISTS = new WeakMap();
function lists(m, team, s) {
  let c = m.tactics ? LISTS.get(m.tactics) : [null, null]; // ohne m.tactics (Einzeltest): ohne Zwischenspeicher
  if (!c) LISTS.set(m.tactics, (c = [null, null]));
  if (c[team]) return c[team];
  let defs = m.players.filter((q) => q.team === team && q.role === 'def' && q.state === 'normal').sort((a, b) => a.home.x * s - b.home.x * s);
  // Ungerade Kette (z. B. 9er mit drei Verteidigern): der zentrale bleibt im Raum, nur die übrigen stellen zu (keepMid).
  if (REST.keepMid && defs.length % 2 === 1 && defs.length >= 3) {
    const mid = defs.reduce((a, b) => (Math.abs(a.home.z) <= Math.abs(b.home.z) ? a : b));
    defs = defs.filter((q) => q !== mid);
  }
  // gegnerische Feldspieler, die am weitesten Richtung unseres Tores stehen
  const opps = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.state === 'normal').sort((a, b) => a.pos.x * s - b.pos.x * s);
  const n = REST.n + (GUARD_ORDER.on && m.orders?.[team]?.guard === 'konter' ? GUARD_ORDER.extra : 0);
  return (c[team] = { chosen: defs.slice(0, n), opps });
}

// Platz für den Verteidiger p bei eigenem Ballbesitz oder null.
export function restSpot(m, p) {
  if (!REST.on || p.role !== 'def' || p.state !== 'normal' || (REST.play && (m.phase !== 'play' || (m.setPiece && !m.setPiece.taken)))) return null;
  const s = attackDir(m, p.team), { ball, pitch } = m;
  const { chosen, opps } = lists(m, p.team, s);
  const i = chosen.indexOf(p);
  if (i < 0) return null;
  const o = opps[i];
  if (!o) return null;
  const x = Math.max(Math.min(o.pos.x * s - REST.gap, ball.pos.x * s - REST.behind, pitch.halfLength * REST.maxX), ball.pos.x * s - pitch.halfLength * REST.maxBack);
  let z = o.pos.z * REST.side;
  if (REST.spread && chosen.length === 2 && opps.length >= 2) {
    const partner = chosen[1 - i], pz = opps[1 - i].pos.z * REST.side, min = REST.spread * pitch.halfWidth;
    if (Math.abs(z - pz) < min) z = (z + pz) / 2 + (p.home.z < partner.home.z ? -0.5 : 0.5) * min;
  }
  return { ...clampToPitch(pitch, x * s, z, 1), rest: true };
}
