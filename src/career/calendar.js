// Vereinskalender: Datum eines Spieltags – abgeleitet, nicht erfunden. Das Spiel kennt schon das
// Saisonjahr (Chronik: Saison 1 = 2026/27) und den Monat jedes Spieltags (Wetter: monthOf).
// Der n-te Spieltag in einem Monat liegt auf dem n-ten Sonntag; Anstoß wie auf der Spielkarte 10:30.
// Lange Saisons (echte Ligagrößen, 30 bis 38 Spieltage) haben mehr Spieltage als diese Monate Sonntage: Dort wird jede Woche
// gespielt (longDate), und der Monat folgt aus dem Datum statt umgekehrt.
import { tr } from '../core/i18n.js';
import { yearOf } from './sagas.js';
import { MONTHS, monthOf } from './weather.js';

// Erster Sonntag eines Monats (1–7). month: 1–12.
function firstSunday(year, month) {
  const dow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0 = Sonntag
  return 1 + ((7 - dow) % 7);
}

const daysIn = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

// Lange Saison: Hinrunde ab dem dritten Sonntag im August (mit 38 Spieltagen eine Woche früher) ohne Pause bis in den Dezember,
// Rückrunde ohne Pause bis zum letzten Sonntag im Mai, in den landesweiten Ligen bis zum dritten. HERGELEITET aus den echten
// Rahmenterminen: 1. und 2. Liga Ende August bis Mitte Dezember und Januar bis Mitte Mai, 3. Liga ab Anfang August, Amateure Mitte
// August bis Ende November und Ende Februar bis Ende Mai (https://www.dfb.de/news/rahmenterminkalender-fuer-saison-2026/2027-festgelegt).
// Eigene Wochen für Länderspiele gibt es nicht.
export const isLong = (c) => (c.fixtures?.length ?? 0) > 24;
const WEEK = 7 * 24 * 3600 * 1000;
function longDate(c, round) {
  const n = c.fixtures.length;
  const half = Math.floor(n / 2);
  const year = yearOf(c);
  const sunday = (y, month, nth) => Date.UTC(y, month - 1, firstSunday(y, month) + 7 * (nth - 1));
  const last = firstSunday(year + 1, 5) + 28 <= 31 ? 5 : 4;
  const t = new Date(round < half ? sunday(year, 8, half > 17 ? 2 : 3) + round * WEEK : sunday(year + 1, 5, (c.level ?? 1) >= 9 ? 3 : last) - (n - 1 - round) * WEEK);
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

// { year, month, day } für einen Spieltag (round 0-basiert).
export function matchDate(c, round = c.round) {
  if (isLong(c)) return longDate(c, round);
  const month = monthOf(c, round);
  const year = yearOf(c) + (month <= 7 ? 1 : 0); // August–Dezember im ersten, Januar–Juli im zweiten Jahr
  let nth = 0;
  for (let r = 0; r < round; r++) if (monthOf(c, r) === month) nth++;
  const first = firstSunday(year, month);
  const last = daysIn(year, month);
  // Sollte ein Monat mehr Spieltage haben als Sonntage, bleibt es beim letzten Sonntag.
  let day = first + 7 * nth;
  while (day > last) day -= 7;
  return { year, month, day };
}

// „So., 13. Sept." bzw. „Sun 13 Sep" – kurz für Kalenderblatt und Spielkarte.
const SHORT = () => tr(['', 'Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'], ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);
export function dateLabel(d, { year = false } = {}) {
  return tr(`So., ${d.day}. ${SHORT()[d.month]}${year ? ` ${d.year}` : ''}`, `Sun ${d.day} ${SHORT()[d.month]}${year ? ` ${d.year}` : ''}`);
}
export const monthLabel = (d) => `${MONTHS[d.month]} ${d.year}`;

// Termine unter der Woche (Europapokal): Dienstag und Donnerstag vor dem Spieltag (Sonntag − 5 bzw. − 3 Tage).
const BEFORE_SUNDAY = { tue: 5, wed: 4, thu: 3, sat: 1 };
export function weekdayDate(c, round, wd) {
  const d = matchDate(c, round);
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day - (BEFORE_SUNDAY[wd] ?? 0)));
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}
export function weekdayLabel(d, wd) {
  const W = { tue: tr('Di.', 'Tue'), wed: tr('Mi.', 'Wed'), thu: tr('Do.', 'Thu'), sat: tr('Sa.', 'Sat') }[wd];
  return tr(`${W}, ${d.day}. ${SHORT()[d.month]}`, `${W} ${d.day} ${SHORT()[d.month]}`);
}
