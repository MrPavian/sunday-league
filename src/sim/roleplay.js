// Verhalten der Spielerrollen (FIS 2.0, ROADMAP „Verhalten der Spielerrollen und Positionen“, docs/FIS-2.0-27-ROLLENSPIEL.md).
// Schalter ROLE_PLAY, aus = wie vorher (bitgleich). Seit 2026-12-07 an mit layoff und six (Nutzerentscheid Teil C), Rest aus. Nutzt die Feinrollen aus roles.js (TW, IV, AV, 6, 8, 10, FL, MS, FS).
// Diagnose (docs/FIS-2.0-26-ROLLEN.md, Großfeld): Stürmer sind die Ballführenden – meiste Kontakte, Dribblings, Ballverluste, und sie
// passen öfter als Innenverteidiger (Premier League: IV fast viermal so viele Pässe wie Mittelstürmer, FA). 6 und 8 stehen gleich tief.
// Teilschalter (je einzeln messen):
//   layoff – Mittelstürmer (MS) in der gegnerischen Hälfte ohne Schuss: Steht ein Mitspieler frei neben oder hinter ihm (gap bis reach m,
//            kein Gegner < 2,5 m, Passweg frei), legt er mit Chance k ab, statt zu dribbeln (ai/decide.js aiDecide).
//   build  – Spielaufbau: Hält der eigene Torwart den Ball, kommen die IV breit an die Strafraumgrenze (bDepth m vor dem Tor, |z| =
//            bWide · halbe Breite, ai/support.js anchor), und der Torwart sucht kurze Anspielstationen bis gkReach m statt 16 m
//            (ai/keeper.js). Gemessen: TW 74 % der Pässe nach vorn, IV im Ballbesitz 32 m vor dem eigenen Tor.
//   dist   – Verteiler: IV und 6er in der eigenen Hälfte ohne Schuss spielen mit Chance kd auf den am weitesten vorn stehenden freien
//            Mitspieler (dGap bis dReach m, höchstens dBack m zurück, kein Gegner < 2,5 m, Passweg frei), statt den Ball nach vorn
//            zu tragen (ai/decide.js aiDecide). Gemessen: IV passen weniger als MS (echt etwa viermal so viel, FA).
//   fb     – Außenverteidiger: Ball in der gegnerischen Hälfte – der ballnahe AV rückt mit Anteil fbJ zum Ball auf (ai/support.js
//            overlap), auch ohne offensiven Stil. Gemessen: Im Stil „ausgewogen“ ist das Engagement etwa 0, der AV rückte nie auf und
//            flankte nie (0,00 je Spiel). Beim Aufrücken läuft er wie bei einem Lauf nach vorn (Sprint ab 3 m Rückstand statt Trab und
//            Sprint erst ab 9 m; ai/decide.js) – sonst hing er 15–25 m hinter seinem Laufziel.
//   six    – Der 6er steht sixBack m tiefer als sein Systemplatz ergäbe, im Ballbesitz wie gegen den Ball (ai/support.js anchor).
// Alle Werte Spielwerte.
import { teamRoles } from './roles.js';

export const ROLE_PLAY = { on: true, layoff: true, k: 0.6, gap: 4, reach: 16, six: true, sixBack: 6, build: false, bDepth: 16, bWide: 0.45, gkReach: 25, dist: false, kd: 0.7, dGap: 4, dReach: 25, dBack: 6, fb: false, fbJ: 0.7 };

// Feinrolle von p ('TW', 'IV', …) – je Spiel zwischengespeichert, alle 2 s neu (Wechsel, Systemwechsel).
export function roleOf(m, p) {
  const c = m.fineRoles;
  if (!c || m.time - c.t > 2 || m.time < c.t) m.fineRoles = { t: m.time, map: new Map([...teamRoles(m, 0), ...teamRoles(m, 1)]) };
  return m.fineRoles.map.get(p.id)?.role ?? null;
}
