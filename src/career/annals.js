// Vereinsgedächtnis (PM-02, ROADMAP 90 b): Jede Chronikzeile bekommt eine Art, daraus ein Gewicht, und die Menschen, um die es geht.
// Gespeichert wird in der Liste, die es schon gibt (c.saga.chronicle, nach einem Wechsel c.pastClubs[].chronicle):
//   { season, text, k: Art, p: { Kennung: Name } } – Kennung p123 = Spieler und Ehemalige (idx), h4 = eingestellter Trainer (c.hired.id).
// Alte Zeilen haben weder Art noch Personen. Sie bleiben, wie sie sind, und verfallen nie.
// Die Gewichte und Fristen sind Spielwerte. Lädt bewusst nichts aus career.js (Dateiring, ARC-01).
import { tr } from '../core/i18n.js';

export const ANNALS = {
  on: false, // Vereinsgedächtnis (PM-02): Art, Gewicht und Personen je Zeile, „Wichtig“ und „Alles“, Vereinswechsel behält den Lebenslauf
  keep: { 1: 5, 2: 25 }, // so viele Saisons bleiben Zeilen mit Gewicht 1 und 2; Gewicht 3 bleibt immer
  veteran: 50, // ab so vielen Spielen ist ein Abgang oder Karriereende eine Zeile wert
};
// 3 = Meilenstein („Wichtig“), 2 = gehört zur Geschichte eines Menschen oder einer Saison, 1 = Alltag.
export const KINDS = {
  meister: 3, aufstieg: 3, abstieg: 3, pokalsieg: 3, europapokal: 3, weltmeister: 3, finale: 2, pokal: 2, titel_klein: 2, derbysieg: 2, saisonziel: 2, relegation: 2, strafe: 2, turnier: 2,
  amt: 3, abwahl: 3, misstrauen: 3, verein_neu: 3, nationaltrainer: 3, trainer_neu: 3, trainer_entlassen: 3, trainer_weg: 3, trainer_vertrag: 1,
  versammlung: 1, versprechen_gehalten: 2, versprechen_gebrochen: 2, plan: 2, plan_ende: 3,
  bau: 3, bau_klein: 2, grundstueck: 3, pacht: 2, platz_kampf: 2, platz_ende: 3, namensrecht: 3, wappen: 2, gruendung: 3, fusion: 3, jubilaeum: 3, erbe: 3, meilenstein: 2, geschichte: 2,
  legende: 3, tod: 3, profi: 3, rueckkehr: 2, karriereende: 2, spieler_weg: 2, spieler_neu: 1, familie: 2, ehrennadel: 2, star: 2, spieler_saison: 2, trainer_saison: 2, traum: 2, nlz: 2,
  auswahl: 1, alte_herren: 1, spieler_monat: 1, trainer_monat: 1, tor_monat: 1, ausgerechnet: 1, rudel: 1, sponsor: 1, sponsor_weg: 2, fest: 1, fundstueck: 1, fahrt: 1, sommerpokal: 1,
};
// Alte Zeilen ohne Art: Was im Alltag ständig vorkam, steht unter „Alles“, der Rest unter „Wichtig“.
const SMALL = /Angstgegner|bogeyman|des Monats|of the Month|Ausgerechnet|Of all people|Ex-Verein|his old club|alten Verein|Saison zusammen|together|Mitgliederversammlung:|Annual meeting:|Rudelbildung|melee|Neuzugang|New signing|Stützpunkt|verlängert als Trainer|extends as manager|alten Wimpel|old pennants/;
export const weightOf = (e) => KINDS[e.k] ?? (e.k || SMALL.test(e.text) ? 1 : 3);

// Die Zeile zum Saisonende, wenn es eine wert ist (h = Eintrag aus c.history).
export function seasonLine(h) {
  if (h.pos === 1) return { k: 'meister', text: h.promoted ? tr(`Meister der ${h.league} und aufgestiegen.`, `${h.league} champions and promoted.`) : tr(`Meister der ${h.league}.`, `${h.league} champions.`) };
  if (h.promoted) return { k: 'aufstieg', text: tr(`Aufstieg aus der ${h.league} (Platz ${h.pos}).`, `Promoted from the ${h.league} (place ${h.pos}).`) };
  if (h.relegated) return { k: 'abstieg', text: tr(`Abstieg aus der ${h.league}.`, `Relegated from the ${h.league}.`) };
  return null;
}

// Saisonwechsel: Alltag verblasst. Nur Zeilen mit Art – alte Zeilen bleiben.
export function fade(list, season) {
  return list.filter((e) => !e.k || season - e.season < (ANNALS.keep[weightOf(e)] ?? Infinity));
}
// Kurzfassung für einen Verein, den man verlässt: Meilensteine und was Menschen erlebt haben. Alte Zeilen bleiben.
export const brief = (list) => list.filter((e) => !e.k || weightOf(e) === 3 || (weightOf(e) === 2 && e.p));

// Erinnern, das Neueste zuerst, über alle Vereine der Karriere: k = Art oder Liste, p = Kennung, w = Mindestgewicht, age = mindestens so viele Saisons her.
export function recall(c, { k = null, p = null, w = 1, age = 0 } = {}) {
  const now = (c.clubs ?? []).find((x) => x.human);
  const of = (list, club) => (list ?? []).map((e) => ({ ...e, club: club?.id, clubName: club?.name }));
  const all = [...(c.pastClubs ?? []).flatMap((q) => of(q.chronicle, q)), ...of(c.saga?.chronicle, now)].reverse();
  const name = p == null ? null : all.find((e) => e.p?.[p])?.p[p]; // Spielernummern werden neu vergeben (renewal.js): Es zählt, wer sie zuletzt trug.
  return all.filter((e) => (k == null || [k].flat().includes(e.k)) && (p == null || (name && e.p?.[p] === name)) && weightOf(e) >= w && c.season - e.season >= age);
}
// Name zu einer Kennung, auch wenn es den Datensatz nicht mehr gibt.
export const nameOf = (c, id) => recall(c, { p: id })[0]?.p[id] ?? tr('jemand aus dem Verein', 'someone from the club');
