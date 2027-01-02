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
  versammlung: 1, wahl: 2, ruecktritt: 2, eigenes_amt: 3, beiname: 3, versprechen_gehalten: 2, versprechen_gebrochen: 2, plan: 2, plan_ende: 3,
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
// Jahresüberblick: Was sich in einer Saison wiederholt, wird beim Anzeigen zu einer Zeile („… wurde dreimal Trainer des Monats“).
// Gespeichert bleibt jede Zeile, darum klappt es auch mit alten Ständen. Jede Regel gibt es je Sprache (alte Zeilen stehen in der Sprache
// von damals): Muster, Satz für mehrere, Bindewort, Wort für „und 7 weitere“. ONE zählt denselben Menschen, MANY zählt verschiedene Namen auf.
const TIMES = ['', '', 'zweimal', 'dreimal', 'viermal', 'fünfmal', 'sechsmal', 'siebenmal', 'achtmal', 'neunmal'];
const mal = (n) => TIMES[n] ?? `${n}-mal`;
const times = (n) => (n === 2 ? 'twice' : `${n} times`);
const ONE = [
  [/^(.+) ist Trainer des Monats\.$/, (x, n) => `${x} wurde ${mal(n)} Trainer des Monats.`],
  [/^(.+) is Manager of the Month\.$/, (x, n) => `${x} was Manager of the Month ${times(n)}.`],
  [/^(.+) ist Spieler des Monats \(.*\)\.$/, (x, n) => `${x} wurde ${mal(n)} Spieler des Monats.`],
  [/^(.+) is Player of the Month \(.*\)\.$/, (x, n) => `${x} was Player of the Month ${times(n)}.`],
  [/^(.+) schießt das Tor des Monats im Kreisblatt\.$/, (x, n) => `${x} schoss ${mal(n)} das Tor des Monats im Kreisblatt.`],
  [/^(.+) scores the District Gazette's Goal of the Month\.$/, (x, n) => `${x} scored the District Gazette's Goal of the Month ${times(n)}.`],
];
const MANY = [
  [/^(.+) hat uns jetzt drei Tore eingeschenkt\. Ein echter Angstgegner\.$/, (x) => `Angstgegner mit jetzt je drei Toren gegen uns: ${x}.`, 'und', 'weitere'],
  [/^(.+) has now put three past us\. A proper bogeyman\.$/, (x) => `Bogeymen, now with three goals each against us: ${x}.`, 'and', 'more'],
  [/^Ausgerechnet (.+): Der Ex trifft gegen seinen alten Verein\.$/, (x) => `Ehemalige treffen gegen uns: ${x}.`, 'und'],
  [/^Of all people, (.+): the old boy scores against his former club\.$/, (x) => `Old boys score against us: ${x}.`, 'and'],
  [/^(.+) ist ein Star der Liga\.$/, (x) => `${x} sind Stars der Liga.`, 'und'],
  [/^(.+) is a star of the league\.$/, (x) => `${x} are stars of the league.`, 'and'],
  [/^(.+) geht nach Vertragsende ablösefrei\.$/, (x) => `${x} gehen nach Vertragsende ablösefrei.`, 'und'],
  [/^(.+) leaves on a free at the end of his contract\.$/, (x) => `${x} leave on a free at the end of their contracts.`, 'and'],
  [/^(.+) fertig\.$/, (x) => `Fertig gebaut: ${x}.`],
  [/^(.+) finished\.$/, (x) => `Finished: ${x}.`],
  [/^Die (.+) wird Kreismeister!$/, (x) => `${x} werden Kreismeister!`, 'und'],
  [/^The (.+) become district champions!$/, (x) => `${x} become district champions!`, 'and'],
];
const list = (names, and, more) => {
  const all = more && names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} ${more}`] : names;
  return and ? `${all.slice(0, -1).join(', ')} ${and} ${all.at(-1)}` : all.join(', ');
};
export function digest(rows) {
  const groups = new Map();
  for (const e of rows) {
    const many = MANY.find(([re]) => re.test(e.text));
    const key = JSON.stringify([e.season, e.club, many ? MANY.indexOf(many) : ONE.some(([re]) => re.test(e.text)) ? e.text.replace(/ \(.*$/, '') : e.text]);
    groups.set(key, [...(groups.get(key) ?? []), { ...e, many }]);
  }
  return [...groups.values()].map((g) => {
    const { many, ...first } = g[0], n = g.length;
    if (n === 1) return first;
    const one = ONE.find(([re]) => re.test(first.text));
    const names = many ? g.map((e) => many[0].exec(e.text)[1]) : [];
    const who = [...new Set(names)].map((x) => [x, names.filter((y) => y === x).length]).map(([x, k]) => (k > 1 ? `${x} (${k}×)` : x));
    const text = one ? one[1](one[0].exec(first.text)[1], n) : who.length > 1 ? many[1](list(who, many[2], many[3])) : `${first.text.replace(/[.!]$/, '')} – ${tr(mal(n), times(n))}.`;
    const p = Object.assign({}, ...g.map((e) => e.p));
    return { ...first, text, ...(Object.keys(p).length && { p }) };
  });
}

// Name zu einer Kennung, auch wenn es den Datensatz nicht mehr gibt.
export const nameOf = (c, id) => recall(c, { p: id })[0]?.p[id] ?? tr('jemand aus dem Verein', 'someone from the club');
