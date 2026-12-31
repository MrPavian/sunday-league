// Alle Aufnahmen des Stadionsprechers als JSON für sprecher.py: { Gruppe: [[Text im Spiel, Text für das Modell], ...] }.
// Aufruf: node sprechertexte.mjs <de|en>
const lang = process.argv[2];
globalThis.location = { search: `?lang=${lang}` }; // englische Vereinsnamen (core/i18n.js)
const load = (f) => import(`../../src/${f}`);
const { getPool, setNameEdition } = await load('career/career.js'), { REGION_NAMES } = await load('data/regionalnames.js'), { NATIONS } = await load('data/nations.js');
const { outsideClubs, realClubs } = await load('career/realleagues.js'), { EURO_POOL } = await load('career/europadata.js');
const { MORE_STEMS, REGION_STYLE, STEMS } = await load('career/verband.js'), { fixedClips } = await load('audio/speakertext.js');
const { readable } = await import('./aussprache.mjs');

const first = new Set(), last = new Set(), clubs = new Set();
for (const edition of lang === 'en' ? [5, 12] : [1, 2, 4, 9, 11]) {
  setNameEdition(edition);
  for (const p of getPool().everyone()) {
    const [a, ...b] = p.name.split(' ');
    first.add(a), last.add(b.join(' '));
  }
}
if (lang === 'de') for (const g of Object.values(REGION_NAMES)) g.first.forEach((n) => first.add(n)), g.last.forEach((n) => last.add(n));
for (let l = 1; l <= 12; l++) for (const c of [...realClubs(l), ...(l <= 9 ? outsideClubs(l) : [])]) clubs.add(c.name);
for (const c of EURO_POOL) clubs.add(c.name);
for (const n of Object.values(NATIONS)) clubs.add(n[lang]);

const list = (texts, end = '') => [...texts].map((t) => [t, readable(t, lang) + end]);
const styles = Object.values(REGION_STYLE), uniq = (a) => [...new Set(a)].filter(Boolean);
const out = { ...Object.fromEntries(Object.entries(fixedClips(lang)).map(([g, texts]) => [g, list(texts)])), vor: list(first), nach: list(last, '.'), ruf: list(first, '!'), chor: [...list(fixedClips(lang).chor), ...list(last, '!')], verein: list(clubs, '.') };
// Regionale Vereine gibt es nur mit deutschen Ortsnamen: Stamm und Endung werden aus ganzen Wörtern geschnitten („Schleusen-hausen“, „Kanal-hofen“).
if (lang === 'de') Object.assign(out, { form: list(uniq(styles.flatMap((s) => [...s.forms, ...s.extra]))), stamm: uniq([...STEMS, ...MORE_STEMS]).map((s) => [s, `${s}-hausen`]), endung: uniq(styles.flatMap((s) => s.endings)).map((e) => [e, `Kanal-${e}`]) });
console.log(JSON.stringify(out));
