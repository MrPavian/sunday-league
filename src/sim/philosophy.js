// Spielphilosophie (FIS 2.0 Folgeauftrag 2, Team Intelligence; Nutzerentscheid 2026-12-12 „Ballbesitz-Philosophie“).
// Schalter PHIL, aus = wie vorher (bitgleich). Der Stil wird zur Mannschaftsabsicht mit dem Ball: Er lenkt Passwahl und Risiko,
// keine starren Bewegungsbefehle und kein Erfolgsbonus.
// Diagnose (qa-fis, gleiche Kader und Seeds, Stil gegen „ausgewogen“): Kurzpass hat 50 % Ballbesitz wie „ausgewogen“ und eine um
// 2–7 Punkte schlechtere Passquote. Ursache: Kurzpass spielt öfter ab (passRate 1,6), aber ohne Risikowert (risk 0 wie „ausgewogen“)
// und mit mehr Zug nach vorn (forward 0,065 statt 0,05) – also öfter und genauso riskant. Konter hält den Ball kaum kürzer (−1,5 bis
// −2,4 Punkte Ballbesitz).
// Wirkung je Stil (Spielwerte), je Teil einzeln messbar:
//   risk – Passrisiko wie der Befehl „sicher“/„aggressiv“ (plan.js NEUTRAL.risk, −1 … +1): Gefahr im Passweg und am Empfänger
//          zählt bei der Passwahl mehr (options.js riskK) und unter Druck wird weniger abgespielt (ai/decide.js).
//   fwd  – Faktor auf den Zug nach vorn bei der Passwahl (STYLES.forward): Kurzpass spielt eher quer und zurück, Konter eher steil.
//   keep – sicherer Pass statt Dribbling in den Gegner, wenn vorn kein Raum ist (possess.js POSSESS.keep), nur für diesen Stil.
import { STYLES } from './tactics.js';

// Gemessen (100 gepaarte Spiele je Format und Stil, Test B gegen „ausgewogen“):
//   risk + fwd – Kurzpass Ballbesitz +1,0 bis +2,0 Punkte, aber Schüsse −1,6 bis −2,7 und xG −0,22 bis −0,35 (passiv);
//                Konter ohne Gewinn, Passquote 7er/Großfeld −1,4/−1,8. Bleiben aus.
//   keep       – Chance 1,0, Raum 9 m: Pässe je Ballbesitz +0,15 bis +0,57 (sicher), Ballbesitz +0,5 bis +3,0 Punkte,
//                Passquote 5er +7,7, Chancen fast gleich. Eingeschaltet (Nutzerentscheid 2026-12-12).
// Diagnose danach (60 Spiele je Format, flache Pässe von Kurzpass): 45–50 % gehen durch einen Passweg mit Gegner < 1,5 m, davon
// 31–33 % abgefangen (freier Weg 7–12 %); auf einen gedeckten Mitspieler (Gegner < 3 m) 33–36 % abgefangen; Annahme 5–8 % verloren.
// Zwei weitere Teile (Nutzerentscheid „Beides, einzeln gemessen“), Spielwerte:
//   offer – Freilaufen (ai/support.js supportSpot): die offerN Mitspieler, die dem Ballführenden am nächsten sind, suchen sich
//           eine Anspielstation höchstens offerDist m vom Ball, mit offerK-fach stärkerer Strafe für Gegner am Platz und im Passweg.
//   safe  – Passwahl (options.js): Passweg mit Gegner < 1,5 m und Ziel mit Gegner < 3 m kosten je safeK Punkte zusätzlich; gibt es
//           eine freie Station, wird sie gewählt, sonst bleibt die Wahl wie vorher (alle Optionen gleich teurer).
// Gemessen (100 gepaarte Spiele je Format, nur Kurzpass): offer 2/2 und safe 0,6 kaum Wirkung; safe 2 Ballbesitz +0,6 bis +2,3
// Punkte, offer 3/4 Pässe je Ballbesitz +0,12 bis +0,34; beide zusammen Ballbesitz +0,8 bis +3,5 Punkte (sicher), Pässe je
// Ballbesitz +0,13 bis +0,35, Passquote +0,9 bis +2,4, Chancen etwas weniger (nicht sicher). Beide an (Nutzerentscheid 2026-12-12).
export const PHIL = {
  on: true,
  risk: false, fwd: false, keep: true, keepK: 1, keepSpace: 9, // keepK/keepSpace wie POSSESS.k/space, hier je Stil schärfbar
  offer: true, offerN: 3, offerDist: 12, offerK: 4, safe: true, safeK: 2,
  styles: {
    kurzpass: { risk: -0.7, fwd: 0.6, keep: true, offer: true, safe: true },
    konter: { risk: 0.5, fwd: 1.4, keep: false },
    positionsspiel: { risk: -0.7, fwd: 0.6, keep: true, offer: true, safe: true }, // newstyles.js
  },
};

// Grundwerte des Stils mit Philosophie (für plan.js planMods/planTarget). Ohne Schalter unverändert.
export function philBase(style, base) {
  const ph = PHIL.on ? PHIL.styles[style] : null;
  if (!ph) return base;
  const out = { ...base };
  if (PHIL.risk && ph.risk != null) out.risk = ph.risk;
  if (PHIL.fwd && ph.fwd != null) out.forward = (STYLES[style]?.forward ?? base.forward) * ph.fwd;
  return out;
}

// Befehl „Sicher“ / „Ball halten“ (SAFE_ORDER, Spielwerte): Wirkungstabelle Großfeld (200 Paare, Befehl das ganze Spiel) –
// „Sicher“ änderte Passquote und Schüsse nicht, Ballverluste +0,9 (gesichert); „Ball halten“ nur Ballbesitz +0,9 Punkte.
// Mit dem Schalter bekommen diese Befehle die Werkzeuge des Kurzpass-Stils (keep, offer, safe), je Teil einzeln messbar;
// orders = welche Befehle das auslösen. Aus = wie vorher (bitgleich). Gemessen (alle Teile): „Sicher“ Passquote +4,0, Ballbesitz +2,4,
// Ballverluste −1,5, Schüsse Gegner −1,4; „Ball halten“ Passquote +4,8, Ballbesitz +3,1 (je gesichert). An (Nutzerentscheid „Einschalten“).
export const SAFE_ORDER = { on: true, keep: true, offer: true, safe: true, orders: ['risk:sicher', 'build:halten'] };
// Befehl „Tempo raus“ (TEMPO_ORDER, Spielwerte): Wirkungstabelle Großfeld (200 Paare) – Pässe −6,8, Pässe je Ballbesitz −0,14,
// Ballverluste +1,0 (je gesichert): seltener abspielen (passRate × 0,7) hieß mehr Dribbling, nicht ruhiger Aufbau. keepRate: Abspielrate
// bleibt (plan.js); calm: dazu die Werkzeuge von „Sicher“ (SAFE_ORDER keep/offer/safe). Aus = wie vorher (bitgleich).
export const TEMPO_ORDER = { on: true, keepRate: true, calm: true };
// Befehl „Tief stehen“ (DEEP_SAFE, Spielwert-Schalter): Wirkungstabelle Großfeld (200 Paare) – Linie nur 2 m tiefer, Gegentore +0,15,
// Konterschüsse gegen +0,74*. Diagnose (100 Paare): Gegner-Schüsse fast nur aus schnellen Ballgewinnen ≤ 10 s, vor allem in unserem
// Drittel (2,4 → 3,1 je Spiel); unsere Ballverluste dort meist ohne Pass < 3 s nach dem Gewinn, letzte Aktion flacher Pass (1,27 → 1,55).
// Tiefere Linie oder zusammengeschobener Block (deepblock.js DEEP) machten es schlechter. Mit Schalter spielt die Mannschaft mit dem
// Befehl sicher heraus: die Werkzeuge von „Sicher“ (SAFE_ORDER keep/offer/safe). Aus = wie vorher (bitgleich).
export const DEEP_SAFE = { on: true };
// Befehl „Tempo rein“ (TEMPO_UP, Spielwert, an, Nutzerentscheid „Nur Tiefe“ 2026-12-19): Wirkungstabelle Großfeld (200 Paare) –
// Pässe +3,4, sonst kaum Wirkung (Tore +0,04, Schüsse +0,28): schneller entscheiden hieß nur schneller quer spielen. Jetzt mit
// Lust auf den Pass in die Tiefe (mind. 0,25): Schüsse +0,99*, Tore +0,23, Gegentore −0,16, Steilpässe +5,6*, Ballbesitz mit
// Strafraum +3,1*, Passquote −1,1*. Gemessen ohne Nutzen und entfernt: Zug nach vorn (forward +0,03; Tore ±0, Passquote −1,1*).
export const TEMPO_UP = { on: true };
export const safeOrder = (m, team, part) => SAFE_ORDER.on && SAFE_ORDER[part] && !!m.orders?.[team] && (SAFE_ORDER.orders.some((o) => { const [g, v] = o.split(':'); return m.orders[team][g] === v; }) || (TEMPO_ORDER.on && TEMPO_ORDER.calm && m.orders[team].tempo === 'ruhig') || (DEEP_SAFE.on && m.orders[team].press === 'tief'));

// Spielt diese Mannschaft nach ihrer Philosophie sicher statt ins Dribbling, wenn vorn kein Raum ist?
export const philKeep = (m, team) => PHIL.on && PHIL.keep && (!!PHIL.styles[m.plan?.[team]?.style]?.keep || safeOrder(m, team, 'keep'));

// Teil offer/safe für diese Mannschaft an?
export const philOn = (m, team, part) => PHIL.on && PHIL[part] && (!!PHIL.styles[m.plan?.[team]?.style]?.[part] || safeOrder(m, team, part));

// Ist p eine der offerN nächsten Anspielstationen am eigenen Ballführenden (Feldspieler, nicht der Ballführende)?
export function philOffer(m, p) {
  if (!philOn(m, p.team, 'offer') || p.role === 'gk') return false;
  const ball = m.ball, holder = ball.lastTouch;
  if (m.lastTouchTeam !== p.team || holder === p.id) return false;
  const d = Math.hypot(p.pos.x - ball.pos.x, p.pos.z - ball.pos.z);
  if (d > PHIL.offerDist * 2) return false;
  let closer = 0;
  for (const q of m.players) {
    if (q.team !== p.team || q === p || q.id === holder || q.role === 'gk' || q.state !== 'normal') continue;
    if (Math.hypot(q.pos.x - ball.pos.x, q.pos.z - ball.pos.z) < d && ++closer >= PHIL.offerN) return false;
  }
  return true;
}
