import { STYLES } from './tactics.js';
import { attackDir } from './players.js';
// Flügelspiel auf dem Großfeld (I7/I14, docs/FIS-2.0-22-FLUEGEL.md). Schalter WING_PLAY, aus = wie vorher (bitgleich).
// Diagnose (200 Spiele, Großfeld N5): 8,4 Flanken je Spiel (Premier League 22,4 aus dem Spiel, Opta), nur 14,5 Ballbesitze je Spiel
// außen in den letzten 31 m – 31 % aller Ballbesitze dort. Mehr Flankenneigung (BIG_CROSS ×2,5) bringt nur 10,1 Flanken: Der Ball
// kommt zu selten auf den Flügel. Teilschalter (je einzeln messen):
//   pass  – Pass auf einen freien Mitspieler außen (|z| > WIDE_LANE) vorn (x > from · halbe Länge) zählt bonus mehr (options.js).
//   carry – Wer vorn außen den Ball hat, bleibt außen und geht zur Grundlinie, auch ohne Flügel-Stil (ai/decide.js carryIntent).
//   high  – Ball weiter vorn als at · halbe Länge (−: eigene Hälfte): Die Außen im Mittelfeld (Systemplatz |z| > 0,3 halbe Breite) stehen push m vor dem Ball
//           statt auf seiner Höhe (ai/support.js anchor; Abseitslinie wie bisher). Gemessen: nur in 23 % der Momente stand ein
//           Mitspieler außen vor dem Ball.
// Alle Werte Spielwerte.
export const WING_PLAY = { on: false, pass: true, carry: false, high: false, push: 8, at: -0.3, from: 0.2, bonus: 0.5, free: 3.5 };

export const wingOn = (m) => WING_PLAY.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld';
// Nur für Flügelteams (WING_TEAM, Spielwert-Schalter, aus): WING_PLAY galt für alle und kostete Tore (docs/FIS-2.0-34-FLANKE.md).
// Hier gelten die Teile von WING_PLAY (pass, high) nur für Mannschaften mit Stil „Flügelspiel“ (cross > 0,7) oder Befehl „Über außen“.
// Diagnose 2026-12-19 (40 Spiele Großfeld): Flügelteam führt den Ball außen im letzten Drittel 5,7 s je Spiel, ausgewogen 5,9 s.
export const WING_TEAM = { on: false };
export const wingFor = (m, st) => wingOn(m) || (WING_TEAM.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' && (st.cross > 0.7 || st.channel === 'wide'));

// Großer Umbau Flügelspiel (ROADMAP 54, Spielwert-Schalter, aus = bitgleich). Diagnose 2026-12-20 (40 Spiele Großfeld, Stil
// Flügelspiel gegen ausgewogen): 44,5 % der Flanken ohne Mitspieler im Strafraum (ausgewogen 9,8 %), 59 % aus 11–25 m vor der
// Grundlinie; Schuss in 4 s nach der Flanke 15,8 % (ausgewogen 28,8 %). Teile (je einzeln messen):
//   wait – Flügelteams (Flankenwert des Spielstils > 0,7; der Befehl „Über außen“ hat dafür WIDE_ROUTE.wait) flanken nur mit Abnehmer im Strafraum, wie beim Befehl „Über außen“ (decide.js crossTarget).
//   run  – Bei Flügelteams rückt der 8er in den Strafraum nach (Regel von midrun.js MID_RUN, dort für alle aus), damit bei der Flanke
//          mehr als ein Abnehmer da ist (gemessen: 1,2 Mitspieler im Strafraum je Flanke).
//   av   – Der ballseitige Außenverteidiger eines Flügelteams rückt bei Ball in der gegnerischen Hälfte auf seiner Seite bis avGap m an
//          den Ball heran (sonst bremst ihn die Absicherung in ai/team.js), damit das Hinterlaufen (offball.js) ankommt. Diagnose
//          (40 Spiele): bei Ballbesitz außen vorn stand er im Mittel 31 m hinter dem Ball, vor dem Ball nur in 2,3 % der Fälle.
//          sprint: dabei im Sprint (Auftrag „Lauf“) – im Trab hing er 20 m hinter seinem Zielpunkt.
//   release – Wer außen vorn länger als hold s den Ball führt, spielt zum freien Mitspieler. Diagnose (40 Spiele): 34 % der Ballbesitze
//          außen vorn gehen verloren, 46 % davon nach über 1,5 s am Ball, 30 % ins Aus; bei 59 % stand bei der Annahme einer frei.
export const WING_REBUILD = { on: true, wait: true, run: false, av: false, avGap: 6, sprint: true, release: false, hold: 1.2 };
// Ab 9 gegen 9 (Großfeld und Sportplatz, docs/TAKTIK-KERN-14-FLUEGEL-9ER.md); auf den kleineren Plätzen ohne gesicherte Wirkung.
export const wingRebuild = (m) => WING_REBUILD.on && (m.pitch.format ?? 5) >= 9;
// Flügelteam nach Spielstil (nicht nach Befehl – „Über außen“ hat WIDE_ROUTE).
export const wingStyle = (m, team) => (STYLES[m.plan?.[team]?.style]?.cross ?? 0) > 0.7;

// Rückt dieser Verteidiger als ballseitiger Außenverteidiger eines Flügelteams auf (WING_REBUILD.av)? Nur der äußerste seiner Seite.
export function wingFullbackUp(m, p) {
  if (!wingRebuild(m) || !WING_REBUILD.av || p.role !== 'def' || !wingStyle(m, p.team)) return false;
  if (m.ball.pos.x * attackDir(m, p.team) <= 0 || !m.ball.pos.z || Math.sign(p.home.z) !== Math.sign(m.ball.pos.z)) return false;
  return !m.players.some((q) => q.team === p.team && q.role === 'def' && q !== p && Math.sign(q.home.z) === Math.sign(p.home.z) && Math.abs(q.home.z) > Math.abs(p.home.z));
}
