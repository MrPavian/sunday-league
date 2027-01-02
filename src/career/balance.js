// Vermächtnis (PM-16, ROADMAP 90 b): Wer das Präsidium übergibt, bekommt eine ehrliche Bilanz in fünf Sätzen (Sport, Bauten, Jugend, Geld,
// Wort) und einen Namen aus dem, was am stärksten auffiel. Ein Name darf wehtun, eine Gesamtnote gibt es nicht. Was bleibt, steht dabei:
// ein Bild, ein Gebäude oder ein Jugendturnier mit dem Namen. Alles kommt aus dem Spielstand und verändert nichts am Spiel.
//   c.tenure = { s: erste Saison im Amt, late: Saison, ab der gezählt wird (nur laufende Karrieren), level, cash, built: [Ausbauten beim Amtsantritt],
//                kept, broken, kids: [eigene Kinder, die es in die Erste geschafft haben], minus: Jahre mit weniger Geld am Ende, last: Kasse im letzten Sommer,
//                sacked: entlassene Trainer, redone: Sanierungen }
//   c.legacy.eras[].book, nach einem Vereinswechsel c.pastClubs[].book = { who, from, to, lines: [fünf Sätze], name, stays: [Andenken] }
// Schalter aus = kein Zustand, Ären wie bisher. Alle Schwellen sind Spielwerte.
import { num, tr } from '../core/i18n.js';
import { humanClub, seasonOver, table } from './career.js';
import { FACILITIES } from './facilities.js';
import { isPresident } from './personal.js';
import { yearOf } from './sagas.js';
import { leagueTitle } from './verband.js';
import { condition } from './wear.js';

export const BALANCE = {
  on: false,
  big: 6, // ab so vielen Wochen Bauzeit ist es ein großer Bau
  house: 3, // so viele große Bauten: Ein Gebäude trägt den Namen
  named: ['nlz', 'trainingszentrum', 'internat', 'trainingshalle', 'geschaeftsstelle', 'trainingsplatz'], // das erste davon; das Stadion hat seinen eigenen Namen
  picture: 6, // so viele Saisons: ein Bild in der Reihe der Präsidenten
  cup: 8, // so viele eigene Kinder neu in der Ersten: Ein Jugendturnier heißt nach der Person
};
const euro = (v) => tr(`${num(v)} €`, `€${num(v)}`);
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

const active = (c) => BALANCE.on && isPresident(c);
const years = (c, s) => (c.history ?? []).filter((h) => h.season >= s);
// Laufende Karrieren: Liga, Bauten und Kinder stehen im Spielstand, Geld und Versprechen zählen ab dem Tag, an dem es die Bilanz gibt.
export function tenure(c) {
  if (c.tenure) return c.tenure;
  const s = Math.max(c.coach?.presidentSince ?? c.coach?.since ?? 1, c.coach?.clubSince ?? 1);
  const late = c.season > s;
  const level = (c.level ?? 1) - years(c, s).reduce((n, h) => n + (h.promoted ? 1 : 0) - (h.relegated ? 1 : 0), 0);
  const built = Object.entries(c.facilities?.built ?? {}).filter(([, season]) => !late || season < s).map(([id]) => id);
  const kids = late ? humanClub(c).squad.filter((idx) => c.players[idx]?.fromYouth && (c.players[idx].total?.apps ?? 0) > 0) : [];
  return (c.tenure = { s, ...(late && { late: c.season }), level, cash: c.cash, built, kept: 0, broken: 0, kids, minus: 0, last: c.cash, sacked: 0, redone: 0 });
}
// Zähler aus anderen Modulen: kept, broken (standing.js word), sacked (president.js), redone (wear.js).
export const tally = (c, key) => active(c) && tenure(c)[key]++;

export function startWeek(c) {
  if (active(c)) tenure(c);
}
// Nach jeder Woche: Wer aus der eigenen Jugend hat zum ersten Mal gespielt?
export function finishRound(c) {
  if (!active(c)) return;
  const t = tenure(c);
  for (const idx of humanClub(c).squad) if (c.players[idx]?.fromYouth && (c.players[idx].apps ?? 0) > 0 && !c.players[idx].total?.apps && !t.kids.includes(idx)) t.kids.push(idx);
}
export function nextSeason(c) {
  if (!active(c)) return;
  const t = tenure(c);
  if (c.cash < t.last) t.minus++;
  t.last = c.cash;
}

// Wer nach dem letzten Spieltag geht: Die Saison steht noch nicht in der Geschichte, der Titel zählt trotzdem (auch für die Ära, legacy.js).
export const lastYear = (c, club = humanClub(c).id) => (seasonOver(c) && !(c.history ?? []).some((h) => h.season === c.season) ? [{ season: c.season, pos: table(c).findIndex((r) => r.club.id === club) + 1 }] : []);

// Was in der Amtszeit geschah, als Zahlen.
export function facts(c, level = c.level ?? 1, club = humanClub(c).id, end = c.season) {
  const t = tenure(c);
  const games = [...years(c, t.s), ...lastYear(c, club)];
  const now = Object.keys(c.facilities?.built ?? {});
  const built = now.filter((id) => !t.built.includes(id) && FACILITIES[id]);
  return {
    seasons: Math.max(1, end - t.s + 1), since: t.late, from: t.level, to: level,
    titles: games.filter((h) => h.pos === 1).length, ups: games.filter((h) => h.promoted).length, downs: games.filter((h) => h.relegated).length,
    built: built.length, big: built.filter((id) => FACILITIES[id].weeks >= BALANCE.big), redone: t.redone, ruins: now.filter((id) => condition(c, id)?.id === 'marode'),
    kids: t.kids.length, seats: Object.values(c.assembly?.offices ?? {}).filter((o) => o?.home).length, cash: Math.round(c.cash - t.cash), minus: t.minus + (c.cash < t.last ? 1 : 0), kept: t.kept, broken: t.broken, sacked: t.sacked,
  };
}

// Fünf Sätze.
function lines(c, f) {
  const [a, b] = [leagueTitle(c, f.from), leagueTitle(c, f.to)];
  const sport = f.from === f.to ? tr(`Übernommen und übergeben in der ${a}`, `Taken over and handed on in the ${a}`) : tr(`Übernommen in der ${a}, übergeben in der ${b}`, `Taken over in the ${a}, handed on in the ${b}`);
  const shelf = f.titles ? tr(`, dazwischen ${count(f.titles, 'eine Meisterschaft', 'Meisterschaften')}`, `, with ${count(f.titles, 'one title', 'titles')} in between`) : '';
  const work = f.built ? count(f.built, tr('Ein neuer Bau', 'One new building'), tr('neue Bauten', 'new buildings')) : tr('Gebaut wurde nichts', 'Nothing was built');
  const fixed = f.redone ? tr(`, ${count(f.redone, 'eine Sanierung', 'Sanierungen')}`, `, ${count(f.redone, 'one renovation', 'renovations')}`) : '';
  const left = f.ruins.length ? tr(` Marode bleibt zurück: ${f.ruins.map((id) => FACILITIES[id].name).join(', ')}.`, ` Left behind run-down: ${f.ruins.map((id) => FACILITIES[id].name).join(', ')}.`) : '';
  const day = f.since ? tr(`im Jahr ${yearOf(c, f.since)}`, `in ${yearOf(c, f.since)}`) : tr('am ersten Tag', 'on day one');
  const seats = f.seats ? tr(` Im Präsidium ${f.seats === 1 ? 'sitzt heute eins davon' : `sitzen heute ${f.seats} davon`}.`, ` ${f.seats === 1 ? 'One of them now sits' : `${f.seats} of them now sit`} on the committee.`) : '';
  const all = f.kept + f.broken;
  return [
    `${sport}${shelf}.`,
    `${work}${fixed}.${left}`,
    f.kids ? tr(`${count(f.kids, 'Ein Kind', 'Kinder')} aus der eigenen Jugend ${f.kids === 1 ? 'schaffte' : 'schafften'} den Sprung in die Erste.`, `${count(f.kids, 'One child', 'children')} from the club's own youth section made it into the first team.`) + seats : tr('Aus der eigenen Jugend schaffte es niemand in die Erste.', 'Nobody from the youth section made the first team.'),
    `${!f.cash ? tr(`Genauso viel in der Kasse wie ${day}`, `Exactly as much in the till as ${day}`) : f.cash > 0 ? tr(`${euro(f.cash)} mehr in der Kasse als ${day}`, `${euro(f.cash)} more in the till than ${day}`) : tr(`${euro(-f.cash)} weniger in der Kasse als ${day}`, `${euro(-f.cash)} less in the till than ${day}`)}${f.minus ? tr(`, ${count(f.minus, 'ein Jahr', 'Jahre')} im Minus`, `, ${count(f.minus, 'one year', 'years')} at a loss`) : ''}.`,
    all === 1 ? (f.kept ? tr('Ein Versprechen, und es wurde gehalten.', 'One promise, and it was kept.') : tr('Ein Versprechen, und es wurde gebrochen.', 'One promise, and it was broken.'))
      : all ? tr(`Von ${all} Versprechen ${f.kept} gehalten.`, `${f.kept} of ${all} promises kept.`) : tr('Versprochen wurde nichts.', 'Nothing was promised.'),
  ];
}

// Der Name: was am weitesten über seiner Schwelle liegt, Gutes wie Schlechtes. Wer lange im Amt war, braucht mehr davon (per), sonst hieße nach
// zwanzig Jahren jeder „Der Bauhelm“. Reihenfolge = Vorrang bei Gleichstand.
const per = (f, least, rate) => Math.max(least, f.seasons * rate);
export const NICKNAMES = [
  { id: 'urgestein', name: tr('Das Urgestein', 'The Bedrock'), v: (f) => f.seasons / 25 },
  { id: 'treppe', name: tr('Die Treppe nach oben', 'The Stairway Up'), v: (f) => (f.to - f.from) / 3 },
  { id: 'rutsche', name: tr('Die Rutsche', 'The Slide'), v: (f) => (f.from - f.to) / 2 },
  { id: 'fahrstuhl', name: tr('Der Fahrstuhl', 'The Lift'), v: (f) => Math.min(f.ups, f.downs) / per(f, 2, 0.15) },
  { id: 'vitrine', name: tr('Die volle Vitrine', 'The Full Trophy Cabinet'), v: (f) => f.titles / per(f, 3, 0.25) },
  { id: 'bauhelm', name: tr('Der Bauhelm', 'The Hard Hat'), v: (f) => f.big.length / per(f, 4, 0.5) },
  { id: 'abrissbirne', name: tr('Die Abrissbirne', 'The Wrecking Ball'), v: (f) => f.ruins.length / 3 },
  { id: 'jugend', name: tr('Das Herz der Jugend', 'The Heart of the Youth Section'), v: (f) => f.kids / per(f, 6, 0.5) },
  { id: 'kasse', name: tr('Die eiserne Kasse', 'The Iron Till'), v: (f) => (f.seasons >= 4 && f.minus === 0 ? 1.1 : 0) },
  { id: 'geldbeutel', name: tr('Der lose Geldbeutel', 'The Loose Purse'), v: (f) => (f.cash < 0 && f.seasons >= 3 ? f.minus / (f.seasons * 0.5) : 0) },
  { id: 'wort', name: tr('Der Handschlag, der zählt', 'The Handshake That Counts'), v: (f) => (f.kept >= 5 ? f.kept / (f.kept + f.broken) / 0.8 : 0) },
  { id: 'luft', name: tr('Das leere Versprechen', 'The Empty Promise'), v: (f) => (f.broken >= 4 ? f.broken / (f.kept + f.broken) / 0.5 : 0) },
  { id: 'schleudersitz', name: tr('Der Schleudersitz', 'The Ejector Seat'), v: (f) => f.sacked / per(f, 3, 0.35) },
  { id: 'kurz', name: tr('Der kurze Besuch', 'The Short Visit'), v: (f) => (f.seasons <= 2 ? 1 : 0) },
];
export function nickname(f) {
  const best = NICKNAMES.map((n) => ({ ...n, v: n.v(f) })).reduce((a, b) => (b.v > a.v ? b : a));
  return best.v >= 1 ? best : { id: 'still', name: tr('Die ruhige Hand', 'The Steady Hand') };
}

// Was den Ort überdauert.
function stays(f, name, ousted) {
  const last = name.split(' ').slice(1).join(' ') || name;
  const house = f.big.length >= BALANCE.house && BALANCE.named.find((id) => f.big.includes(id));
  const what = house === 'trainingsplatz' ? tr('Trainingsplatz', 'training ground') : house && FACILITIES[house].name;
  return [
    house && tr(`Am Eingang hängt jetzt ein Schild: „${what} ${name}“.`, `There is now a sign at the entrance: "${name} ${what}".`),
    ousted ? tr('Das Bild in der Reihe der Präsidenten hängt trotzdem. Etwas schief.', 'The picture in the row of presidents hangs there all the same. Slightly crooked.') : f.seasons >= BALANCE.picture && tr('Ein Bild in der Reihe der Präsidenten.', 'A picture in the row of presidents.'),
    f.kids >= BALANCE.cup && tr(`Das Jugendturnier heißt jetzt „${last}-Cup“.`, `The youth tournament is now called the "${last} Cup".`),
  ].filter(Boolean);
}

// Beim Abschied (legacy.js succeed) und beim Vereinswechsel (clubchange.js): die Bilanz, oder null. Danach beginnt die Zählung neu.
// to: letzte Saison im Amt. Wer geht, bevor eine gespielt ist, bekommt keine.
export function closeBook(c, name, { ousted = false, level, club, to = c.season } = {}) {
  if (!active(c)) return null;
  const from = tenure(c).s;
  const f = facts(c, level, club, to);
  delete c.tenure;
  if (to < from) return null;
  const nick = nickname(f);
  return { who: name, from, to, lines: lines(c, f), name: nick.name, stays: stays(f, name, ousted) };
}
