// Jahresrechnung (PM-12, ROADMAP 90 b): Das Kassenbuch behält nur die letzten 60 Buchungen. Hier wird je Saison mitgezählt: Einnahmen, Ausgaben
// und der größte Posten auf jeder Seite. Zählt nur mit und ändert nichts an der Kasse. Lädt nichts aus dem Spiel, damit finances.js es
// benutzen kann.
//   c.bookYear = { s, in, out, by: { Stichwort: Betrag } }   läuft mit
//   c.books    = [{ s, in, out, up: [Stichwort, Betrag], down: [Stichwort, Betrag] }]   die letzten Jahre, das jüngste hinten
// years und bars sind Spielwerte. Beides hängt am Verein (CLUB_KEYS in clubchange.js).
export const BOOKS = { on: false, years: 30, bars: 10 };

// „Eintritt (312 Zuschauer)“ und „Fahrgeld für 5 gute Leute“ sind jede Woche derselbe Posten.
export const heading = (text) => text.split(/ \(| – |: | (?:für |for )?\d/)[0];

export function count(c, text, amount) {
  if (!BOOKS.on || !amount) return;
  if (c.bookYear && c.bookYear.s !== c.season) close(c);
  const y = (c.bookYear ??= { s: c.season, in: 0, out: 0, by: {} });
  if (amount > 0) y.in += amount;
  else y.out -= amount;
  const key = heading(text);
  y.by[key] = (y.by[key] ?? 0) + amount;
}

// Der größte Posten: sign 1 = Einnahmen, -1 = Ausgaben. Erst am Jahresende, weil sich Posten über die Saison aufsummieren.
function biggest(y, sign) {
  const [key, sum] = Object.entries(y.by).reduce((a, b) => (sign * b[1] > sign * a[1] ? b : a), ['', 0]);
  return key ? [key, Math.round(Math.abs(sum))] : null;
}

function close(c) {
  const y = c.bookYear;
  c.bookYear = undefined;
  (c.books ??= []).push({ s: y.s, in: Math.round(y.in), out: Math.round(y.out), up: biggest(y, 1), down: biggest(y, -1) });
  if (c.books.length > BOOKS.years) c.books.splice(0, c.books.length - BOOKS.years);
}

export function nextSeason(c) {
  if (BOOKS.on && c.bookYear && c.bookYear.s < c.season) close(c);
}

// Für die Anzeige: die letzten Jahre, das jüngste zuerst.
export const lastYears = (c) => (BOOKS.on ? (c.books ?? []).slice(-BOOKS.bars).reverse() : []);
export const thisYear = (c) => (BOOKS.on && c.bookYear?.s === c.season ? c.bookYear : null);
