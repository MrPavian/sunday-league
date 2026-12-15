// Torschuss: Zielwahl und Genauigkeit nach Schusswert (FIS 2.0 Folgeauftrag 6, Nutzerentscheid 2026-12-15). Schalter SHOT_AIM,
// aus = wie vorher (bitgleich: gleiche Zufallszüge).
// Diagnose (beide „ausgewogen“, 80 Spiele je Format, Schusswert-Drittel schwach/mittel/stark): Auf 5er/7er treffen starke Schützen
// nicht öfter (Tor je Schuss 5er 12,6/11,7/14,0 %, 7er 8,5/12,6/11,7 %), auf dem Großfeld deutlich (9,0/12,3/21,6 %). Die Richtung
// beim Abschuss liegt seitlich nur in 36–51 % im Rahmen, auf kleinen Plätzen fast unabhängig vom Wert. Ursache: Die KI zielt für jeden
// Schützen gleich auf 0,45–1,05 halbe Torbreiten (Ecke bis knapp daneben) – bei einem Zielpunkt am Pfosten geht die halbe Streuung
// ins Aus, egal wie klein sie ist; und die Streuung selbst unterscheidet sich zwischen schwach und stark nur um den Faktor 1,5.
//   aim   – Auswahl: Wer schlecht schießt, zielt sicherer (mehr zur Mitte), wer gut schießt, in die Ecke. Mitte des Zielbereichs
//           lo + k · Schusswert (Anteil der halben Torbreite), ± spread. Spielwerte.
//   factor – Ausführung (Nutzerentscheid „Streuung als Faktor“): Diagnose 5er (448 Schüsse): Formelstreuung im Median 13°, davon
//           Schusswert nur schwach 7,5° / stark 4,6° – Wucht, Müdigkeit und KI-Grundstreuung (zusammen etwa gleich groß) hängen nicht
//           am Wert. Mit factor skaliert der Schusswert die ganze Streuung: × clamp(1 + fk · (mid − Schusswert), fMin, fMax). Spielwerte.
//           Messung 160 Spiele, Tor je Schuss schwach/mittel/stark vorher → mit factor: 5er 11,2/11,9/13,7 → 7,7/11,3/15,9 %,
//           7er 10,1/10,1/10,7 → 8,1/10,3/13,3 %, 9er 7,4/7,9/9,8 → 8,0/10,1/12,7 %, Großfeld unverändert (8,4/11,7/18,6 %).
//           qa-fis: ausgewogen ohne Auffälligkeit; stark gegen schwach etwa +1 Tor je Spiel (GF 3,8 → 4,9, 9er 4,0 → 5,0) bei
//           gleichen Schüssen und xG – Nutzerentscheid „So einschalten“. aim und slope bleiben aus (80 Spiele: schwach/uneinheitlich).
//   slope – Ausführung: Streuung wächst stärker mit schwachem Schusswert (sig statt 0,16 je fehlendem Wertpunkt). Spielwert.
import { cap1, vs } from './skill.js';
import { clamp } from '../core/math.js';

export const SHOT_AIM = { on: true, aim: false, lo: 0.35, k: 0.5, spread: 0.15, slope: false, sig: 0.24, factor: true, mid: 0.5, fk: 2, fMin: 0.5, fMax: 1.6 };

// Zielpunkt seitlich (z) für einen KI-Schuss; lo/hi = bisheriger Bereich in halben Torbreiten.
export function aimZ(m, p, gw, lo, hi) {
  const side = m.rng.chance(0.5) ? 1 : -1;
  if (!SHOT_AIM.on || !SHOT_AIM.aim) return side * m.rng.range(gw * lo, gw * hi);
  const c = clamp(SHOT_AIM.lo + SHOT_AIM.k * cap1(vs(m, p, 'shooting')), 0.3, 0.9);
  return side * m.rng.range(gw * (c - SHOT_AIM.spread), gw * (c + SHOT_AIM.spread));
}

// Streuung je fehlendem Wertpunkt (actions.js shoot).
export const aimSlope = () => (SHOT_AIM.on && SHOT_AIM.slope ? SHOT_AIM.sig : 0.16);

// Faktor auf die ganze Schussstreuung (actions.js shoot).
export const aimFactor = (m, p) => (SHOT_AIM.on && SHOT_AIM.factor ? clamp(1 + SHOT_AIM.fk * (SHOT_AIM.mid - cap1(vs(m, p, 'shooting'))), SHOT_AIM.fMin, SHOT_AIM.fMax) : 1);

// Schussauswahl nach Schusswert (Folgeauftrag 6 Teil 2, Nutzerentscheid 2026-12-15 „alle drei nacheinander“). Schalter SHOT_PICK, aus =
// wie vorher (kein Zufallszug mehr oder weniger). Diagnose (60 Spiele je Format, Drittel innerhalb der Rolle): xG je Schuss schwach/stark
// gleich (5er 0,138/0,131, Großfeld 0,113/0,119) – die Schussweite hängt nur mit 5 m · Wert am Schusswert (± 1 m innerhalb einer Rolle),
// das Zurückhalten bei verstellter Bahn gar nicht. Bezug ist der Mittelwert der gleichen Rolle im Spiel: Mit dem Mittel aller Feldspieler
// lagen fast alle Schützen (Stürmer) darüber, und es gab mehr Schüsse (5er +23 %).
//   range – Meter Schussweite je Wertpunkt über/unter dem Mittel (mal Platzfaktor small). Spielwert.
//   hold  – Zurückhalten bei verstellter Bahn: Chance · (1 − hold · Abstand zum Mittel). Spielwert.
// Messung (60 Spiele, Schüsse schwach/mittel/stark, xG je Schuss): 5er 352/378/429 (0,136/0,138/0,130) → 308/348/572 (0,138/0,136/0,116),
// 7er 352/380/394 → 300/365/490, 9er 411/455/459 → 352/477/488, Großfeld fast gleich (Weite dort gedeckelt). Summe xG gleich.
// qa-fis: ausgewogen im Rauschen; stark gegen schwach auf 5er/7er etwa 3 Schüsse mehr fürs starke Team, xG/Tore nicht deutlich.
// Eingeschaltet (Nutzerentscheid 2026-12-15).
export const SHOT_PICK = { on: true, range: 20, hold: 2 };
const meanShoot = new WeakMap();
export function shootRel(m, p) {
  if (!SHOT_PICK.on) return 0;
  let means = meanShoot.get(m);
  if (!means) meanShoot.set(m, (means = new Map()));
  let v = means.get(p.role);
  if (v == null) {
    const f = m.players.filter((q) => q.role === p.role);
    v = f.reduce((s, q) => s + q.attrs.shooting, 0) / Math.max(1, f.length);
    means.set(p.role, v);
  }
  return p.attrs.shooting - v;
}
