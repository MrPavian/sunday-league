// Sprache: Deutsch oder Englisch. Jeder Text steht direkt neben seiner Übersetzung:
// tr('Deutsch', 'English'). Ohne Wahl (Tests, Node) ist Deutsch aktiv.
const KEY = 'sunday-league:lang';
export const LANGS = { de: 'Deutsch', en: 'English' };

function load() {
  try {
    const v = globalThis.localStorage?.getItem(KEY);
    return v === 'en' || v === 'de' ? v : null;
  } catch {
    return null;
  }
}

let chosen = load();
// Testschalter ?lang=en: gilt nur für diesen Aufruf und wird nicht gespeichert.
const forced = (() => {
  try {
    const v = new URLSearchParams(globalThis.location?.search ?? '').get('lang');
    return v === 'en' || v === 'de' ? v : null;
  } catch {
    return null;
  }
})();
let lang = forced ?? chosen ?? 'de';

export const getLang = () => lang;
export const langChosen = () => chosen !== null;

export function setLang(l) {
  lang = l === 'en' ? 'en' : 'de';
  chosen = lang;
  try {
    globalThis.localStorage?.setItem(KEY, lang);
  } catch {
    // egal – dann gilt die Wahl nur bis zum Neuladen
  }
  if (globalThis.document) document.documentElement.lang = lang;
}

export const tr = (de, en) => (lang === 'en' && en != null ? en : de);

// Zahlwort-Plural: plural(n, 'Woche', 'Wochen', 'week', 'weeks')
export const plural = (n, deOne, deMany, enOne, enMany) => (n === 1 ? tr(deOne, enOne) : tr(deMany, enMany));

// Ganze Zahl mit Tausendertrennung in der Schreibweise der Sprache (212.000 / 212,000).
export const num = (n) => Math.round(n).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE');

// Wörtliche Rede in den Anführungszeichen der Sprache.
export const quote = (s) => tr(`„${s}“`, `“${s}”`);

// Englische Ordnungszahl: 1st, 2nd, 3rd, 4th, 11th, 21st.
export const nth = (n) => `${n}${(n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10]) ?? 'th'}`;

// Euro-Beträge in der Schreibweise der Sprache.
export const euroFmt = (v) => {
  const n = Math.round(v * 100) / 100;
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return lang === 'en' ? `€${s}` : `${s.replace('.', ',')} €`;
};

if (globalThis.document) document.documentElement.lang = lang;
