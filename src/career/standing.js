// Der Ruf des Präsidenten (PM-08, ROADMAP 90 b): eine Zahl von 0 bis 100 und bis zu drei Beinamen. Er gehört zur Person, nicht zum Verein:
// Nach einer Abwahl geht er mit, und von ihm hängt ab, wie viele Vereine noch anrufen (immer mindestens einer). Er wächst langsam und
// verblasst langsam. Er beschreibt, was war, und ist kein Bonuspaket: Jeder Beiname ändert genau eine Sache, und zwei davon schaden.
// Schalter: DESK.standing. Alle Zahlen sind Spielwerte.
//
// Zustand: c.standing = { v: 50, traits: ['haelt_wort'], kept: gehaltene Zusagen in Folge, black: gute Jahre in Folge, sacked: [Saisons],
//   builds: [Saisons], ousted: [Saisons], cash: letzte Saisonabrechnung }
import { tr } from '../core/i18n.js';
import { tally } from './balance.js';
import { farAbove } from './board.js';
import { seasonOver, table } from './career.js';
import { deskOn } from './desk.js';
import { facilities, FACILITIES } from './facilities.js';
import { annal } from './sagas.js';

export const STANDING = {
  start: 50,
  calm: 0.1, // je Saison geht so viel Abstand zur Mitte verloren
  kept: 1, broken: -2, // eine Zusage gehalten oder gebrochen (Versammlung, Runden, Trainer, Zukunftsplan)
  goal: 4, smash: 7, miss: -4, // Saisonziel
  first: 6, promoted: 5, relegated: -8,
  black: 2, help: -4, // Jahr mit Geld in der Kasse, Jahr mit Zuschuss vom Vorstand
  sacked: -4, build: 2, ousted: -10,
  offers: [[48, 3], [36, 2], [24, 1]], // so viele Angebote aus der eigenen Liga nach einer Abwahl, dazu eines aus der Liga darunter
  word: 8, // so viele gehaltene Zusagen in Folge: „Hält Wort“
  eater: [4, 3], // so viele Entlassungen in so vielen Saisons: „Trainerfresser“
  sober: 3, // so viele gute Jahre in Folge: „Sparfuchs“
  big: 6, builder: 5, // so viele Bauten ab sechs Wochen Bauzeit: „Baumeister“
  fallen: [2, 5], rise: 60, // so viele Abwahlen in so vielen Saisons: „Gescheitert“, bis der Ruf wieder so gut ist oder die Sache vergessen
  most: 3,
};
// Jeder Beiname mit seiner einen Wirkung (president.js, assembly.js, facilities.js, pressure.js).
export const TRAITS = {
  haelt_wort: { name: tr('Hält Wort', 'Keeps promises'), good: true, note: tr('Trainer verlangen ein Zehntel weniger, und deine Versprechen zählen in der Versammlung mehr', 'Managers ask for a tenth less, and your promises count for more at the annual meeting') },
  sparfuchs: { name: tr('Sparfuchs', 'Penny-pincher'), good: true, note: tr('Die Gemeinde traut dir: Bauten kosten ein Zwanzigstel weniger', 'The council trusts you: building costs a twentieth less') },
  baumeister: { name: tr('Baumeister', 'Master builder'), good: true, note: tr('Sponsoren zahlen bei Bauten ein Zwanzigstel mit', 'Sponsors pay a twentieth of building costs') },
  trainerfresser: { name: tr('Trainerfresser', 'Manager-eater'), good: false, note: tr('Die besten Trainer sagen ab', 'The best managers turn you down') },
  gescheitert: { name: tr('Gescheitert', 'Failed'), good: false, note: tr('Nach einer Abwahl melden sich nur noch Vereine aus der Liga darunter', 'After being voted out, only clubs from the league below call') },
};

export const standingOn = (c) => deskOn(c, 'standing');
export const standing = (c) => (c.standing ??= { v: STANDING.start, traits: [], kept: 0, black: 0, sacked: [], builds: [], ousted: [] });
export const standingWord = (v) => (v >= 75 ? tr('ein Name in der ganzen Region', 'a household name in the region') : v >= 60 ? tr('geachtet', 'respected') : v >= 40 ? tr('unauffällig', 'unremarkable') : v >= 25 ? tr('umstritten', 'controversial') : tr('verbrannt', 'burnt'));
// Je höher der Ruf, desto weniger hebt ihn noch etwas und desto tiefer fällt er, und umgekehrt: Ganz oben oder unten bleibt niemand von allein.
const move = (c, d) => { const s = standing(c); s.v = Math.max(0, Math.min(100, s.v + (d * (d > 0 ? 100 - s.v : s.v)) / 50)); };

function grant(c, id) {
  const s = standing(c);
  if (s.traits.includes(id)) return;
  s.traits.push(id);
  // Höchstens drei: Ein schlechter Name verdrängt einen guten, sonst fällt der älteste weg.
  if (s.traits.length > STANDING.most) s.traits.splice(TRAITS[id].good ? 0 : Math.max(0, s.traits.findIndex((t) => TRAITS[t].good)), 1);
  const text = tr(`In der Region nennt man dich jetzt „${TRAITS[id].name}“.`, `Around here they now call you "${TRAITS[id].name}".`);
  c.week?.chat?.push({ from: null, text, time: 'Mo 10:10' });
  annal(c, tr(`Der Präsident hat einen Beinamen: „${TRAITS[id].name}“.`, `The president has a nickname: "${TRAITS[id].name}".`), 'beiname');
}
const lose = (c, id) => (standing(c).traits = standing(c).traits.filter((t) => t !== id));
// Hat der amtierende Präsident diesen Beinamen?
export const named = (c, id) => standingOn(c) && !!c.standing?.traits.includes(id);

// --- Was den Ruf bewegt -----------------------------------------------------------------------------------------------
// Eine Zusage wurde gehalten oder gebrochen.
export function word(c, ok) {
  tally(c, ok ? 'kept' : 'broken');
  if (!standingOn(c)) return;
  const s = standing(c);
  move(c, ok ? STANDING.kept : STANDING.broken);
  s.kept = ok ? s.kept + 1 : 0;
  if (s.kept >= STANDING.word) grant(c, 'haelt_wort');
  else if (!ok) lose(c, 'haelt_wort');
}
const recent = (c, list, n) => list.filter((s) => c.season - s < n).length;
export function sacking(c) {
  tally(c, 'sacked');
  if (!standingOn(c)) return;
  move(c, STANDING.sacked);
  standing(c).sacked.push(c.season);
  if (recent(c, standing(c).sacked, STANDING.eater[1]) >= STANDING.eater[0]) grant(c, 'trainerfresser');
}
// Abgewählt: erst der Schaden, dann die Anrufe. Liefert, wie viele Vereine der eigenen Liga noch wollen (null = Regel aus).
export function outvoted(c, level = c.level ?? 1) {
  if (!standingOn(c)) return null;
  const s = standing(c);
  const again = s.ousted.includes(c.season);
  s.ousted.push(c.season);
  move(c, STANDING.ousted);
  if (recent(c, s.ousted, STANDING.fallen[1]) >= STANDING.fallen[0] && s.v < STANDING.rise) grant(c, 'gescheitert');
  const n = s.traits.includes('gescheitert') ? 0 : STANDING.offers.find(([from]) => s.v >= from)?.[1] ?? 0;
  // Mindestens einer ruft immer an: unter der untersten Liga kommt nichts mehr, zweimal im selben Jahr fällt niemand eine Liga tiefer, und nach dem
  // letzten Spieltag kann niemand mehr die Liga wechseln (pressure.js lowerOffers).
  return level > 1 && !again && !seasonOver(c) ? n : Math.max(1, n);
}
// Anteil, den der Verein an einem Bau selbst zahlt.
export const buildShare = (c) => (named(c, 'sparfuchs') ? 0.95 : 1) * (named(c, 'baumeister') ? 0.95 : 1);

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
// Nach dem letzten Spieltag: Saisonziel, Meisterschaft, Kasse.
export function finishRound(c) {
  if (!standingOn(c) || !seasonOver(c) || standing(c).done === c.season) return;
  const s = standing(c);
  s.done = c.season;
  const pos = table(c).findIndex((r) => r.club.human) + 1;
  const g = c.goal;
  if (g?.season === c.season) move(c, pos <= g.target - farAbove(c) ? STANDING.smash : pos <= g.target ? STANDING.goal : STANDING.miss);
  if (pos === 1) move(c, STANDING.first);
  const help = c.debt?.season === c.season && c.debt.bailouts > 0;
  const ok = !help && c.cash > 0;
  move(c, help ? STANDING.help : ok ? STANDING.black : 0);
  s.black = ok ? s.black + 1 : 0;
  if (s.black >= STANDING.sober) grant(c, 'sparfuchs');
  else if (!ok) lose(c, 'sparfuchs');
}
export function nextSeason(c, summary) {
  if (!standingOn(c)) return;
  const s = standing(c);
  const last = c.season - 1;
  if (summary?.promoted) move(c, STANDING.promoted);
  if (summary?.relegated) move(c, STANDING.relegated);
  // Große Bauten der abgelaufenen Saison; im ersten Jahr steht dort nur, was der Verein schon hatte (clubchange.js).
  if ((c.coach?.clubSince ?? 1) !== last) {
    const built = Object.entries(facilities(c).built).filter(([id, year]) => year === last && FACILITIES[id]?.weeks >= STANDING.big).length;
    for (let i = 0; i < built; i++) s.builds.push(last);
    move(c, built * STANDING.build);
    if (s.builds.length >= STANDING.builder) grant(c, 'baumeister');
  }
  s.sacked = s.sacked.filter((x) => c.season - x < STANDING.eater[1]);
  if (s.sacked.length < STANDING.eater[0]) lose(c, 'trainerfresser');
  s.ousted = s.ousted.filter((x) => c.season - x < STANDING.fallen[1]);
  if (s.v >= STANDING.rise || s.ousted.length < STANDING.fallen[0]) lose(c, 'gescheitert');
  move(c, (STANDING.start - s.v) * STANDING.calm);
}
