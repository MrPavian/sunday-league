// tvtext.mjs <Repo>: Texte der TV-Runde und der Medien über viele Spiele und Anlässe: Lücken, Länge, Verteilung
const [, , R] = process.argv, at = (p) => import(`${R}/src/${p}`);
const { createMatch, stepMatch } = await at('sim/match.js'), { PITCHES } = await at('sim/pitch.js'), I = await at('render/interview.js'), T = await at('render/tvtable.js'), { MEDIA } = await at('data/media.js');
const D = await at('data/tvtalk.js'), Q = await at('data/interviews.js');
const count = (o, k) => (o[k] = (o[k] ?? 0) + 1), topics = {}, bad = [];
let longest = '';
for (let seed = 1; seed <= 12; seed++) {
  const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false, aiCoach: false, duration: 480 });
  while (m.phase !== "ended") { stepMatch(m, undefined, 1 / 60); m.events.length = 0; }
  const [k] = T.verdict(m); count(topics, k);
  const lines = T.reviewLines(m, I.pickGuest(m, 0));
  for (const l of lines) { if (/[{}]|undefined|NaN/.test(l.text)) bad.push(l.text); if (l.text.length > longest.length) longest = l.text; }
  if (seed <= 3) console.log(m.score.join(':'), k, '\n  ' + lines.map((l) => `${l.by} ${l.text}`).join('\n  '));
}
console.log('Themen', topics, 'Lücken', bad, 'längster Satz', longest.length, longest);
const who = {}; for (const level of [1, 4, 6, 8, 9, 10, 11, 12]) { const o = (who[level] = {}); for (let s = 1; s <= 400; s++) count(o, I.mediumFor({ seed: s }, level).id); }
console.log(who, 'Pokal 12:', (() => { const o = {}; for (let s = 1; s <= 400; s++) count(o, I.mediumFor({ seed: s }, 12, { cup: true }).id); return o; })(), 'Tisch', [...Array(600)].filter((_, s) => T.tableToday({ seed: s + 1 }, 12, null)).length / 600);
const all = [...Object.values(D).flatMap((v) => (Array.isArray(v) ? v : Object.values(v).flat())), ...Object.values(Q.BY_TONE).flatMap((t) => Object.values(t).flat(2))];
console.log('Texte', all.length, 'länger als 99:', all.filter((t) => t.length > 99));
