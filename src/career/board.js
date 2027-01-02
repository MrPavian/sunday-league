// Saisonziel vom Vorstand: vor der Saison eine Ansage (je nach Kaderstärke im
// Vergleich zur Liga), zur Winterpause ein Zwischenzeugnis, am Ende die Bilanz –
// mit Folgen für Stimmung und Kasse.
import { tr } from '../core/i18n.js';
import { humanClub, playerOf, table } from './career.js';
import { maxLevel } from './clubs.js';
import { EURO_QUAL_REAL } from './europadata.js';
import { adjustMood } from './events.js';
import { book, upperScale } from './finances.js';
import { edges, isReal, zones } from './realleagues.js';
import { chronicle } from './sagas.js';

const BOARD = tr('Vorstand (Erwin)', 'Chairman (Erwin)');

// Namen der Ziele: In der obersten Liga gibt es keinen Aufstieg, in der echten Ligagröße steigen mehrere ab (goalName).
export const GOALS = {
  aufstieg: { name: tr('Aufstieg', 'Promotion'), text: tr('Oben mitspielen, am besten aufsteigen.', 'Challenge at the top, ideally go up.') },
  obere: { name: tr('Obere Tabellenhälfte', 'Top half'), text: tr('Obere Tabellenhälfte. Mehr verlangt keiner.', 'Top half of the table. Nobody asks for more.') },
  erhalt: { name: tr('Nicht Letzter werden', 'Avoid finishing last'), text: tr('Bloß nicht Letzter werden. Und Spaß haben.', 'Just do not finish bottom. And have fun.') },
};

const strength = (c, club) => {
  const r = club.squad.map((idx) => playerOf(c, idx)?.rating ?? 40).sort((a, b) => b - a).slice(0, 7);
  return r.reduce((s, x) => s + x, 0) / Math.max(1, r.length);
};

export function goalName(c, type) {
  const level = c.level ?? 1;
  if (type === 'aufstieg' && level >= maxLevel(c)) return isReal(c) && c.pro ? tr('Europapokal', 'European football') : tr('Oben mitspielen', 'Challenge at the top');
  return type === 'erhalt' && isReal(c) && level > 1 ? tr('Klassenerhalt', 'Avoid relegation') : GOALS[type].name;
}
function goalText(c, type) {
  const level = c.level ?? 1;
  if (type === 'aufstieg' && level >= maxLevel(c)) return isReal(c) && c.pro ? tr('Unter die ersten sechs, in den Europapokal.', 'Finish in the top six and play in Europe.') : tr('Oben mitspielen.', 'Challenge at the top.');
  return type === 'erhalt' && isReal(c) && level > 1 ? tr('Die Klasse halten. Und Spaß haben.', 'Stay up. And have fun.') : GOALS[type].text;
}

// Zielplatz: ab welchem Platz gilt das Ziel als erreicht? Echte Ligagröße: Aufstieg oder Relegation, 1. Liga die sechs Plätze im
// Europapokal, Klassenerhalt ohne Relegation.
export function targetPos(c, type) {
  const n = c.clubs.length;
  const e = edges(zones(c));
  if (type === 'aufstieg') return isReal(c) && c.pro && (c.level ?? 1) >= maxLevel(c) ? Object.keys(EURO_QUAL_REAL).length : e.top;
  return type === 'obere' ? Math.ceil(n / 2) : isReal(c) && (c.level ?? 1) > 1 ? e.low - 1 : n - 1;
}
// „Deutlich besser als das Ziel“: drei Plätze, in großen Ligen ein Viertel der Tabelle.
export const farAbove = (c) => Math.max(3, Math.round(c.clubs.length / 4));

export function setSeasonGoal(c) {
  const me = humanClub(c);
  const ranked = [...c.clubs].sort((a, b) => strength(c, b) - strength(c, a));
  const rank = ranked.findIndex((x) => x.id === me.id) + 1;
  const n = c.clubs.length;
  const type = rank <= targetPos(c, 'aufstieg') ? 'aufstieg' : rank <= Math.ceil(n / 2) ? 'obere' : 'erhalt';
  c.goal = { season: c.season, type, target: targetPos(c, type), rank, mid: false };
  c.week?.chat.splice(1, 0, { from: null, text: `${BOARD}: ${tr('Saisonziel', 'Season target')} – ${goalText(c, type)} ${tr(`Laut Papier seid ihr die Nummer ${rank} der Liga.`, `On paper you are number ${rank} in the league.`)}`, time: 'Mo 08:30', press: true });
  return c.goal;
}

const posNow = (c) => table(c).findIndex((r) => r.club.human) + 1;

// Prämien des Vorstands: euro × Ligastufe. Mit scale (an, Nutzer-OK 2027-01-02) wachsen sie ab der Landesliga mit den Zuschauerzahlen
// (finances.js upperScale, hergeleitet) statt nur mit der Ligastufe; sonst gibt es in der 1. Liga 960 € für ein weit übertroffenes Ziel
// (Fund F-07).
export const BOARD_BONUS = { scale: true };
const bonus = (c, euro) => {
  const level = c.level ?? 1;
  return Math.round(euro * (BOARD_BONUS.scale && level > 5 ? 5 * upperScale(level) : level));
};

// Zur Halbzeit der Saison: Zwischenzeugnis.
export function midSeasonReport(c) {
  const g = c.goal;
  if (!g || g.season !== c.season || g.mid || c.round < Math.floor(c.fixtures.length / 2)) return null;
  g.mid = true;
  const pos = posNow(c);
  let text;
  if (pos <= g.target - farAbove(c) + 1 || (pos === 1 && g.target > 1)) {
    adjustMood(c, 0.06);
    book(c, tr('Vorstand spendiert neue Bälle', 'Board pays for new balls'), bonus(c, 20));
    text = tr(`Zwischenzeugnis: Platz ${pos} – besser als erwartet! Der Vorstand spendiert neue Bälle.`, `Half-term report: place ${pos} – better than expected! The board buys new balls.`);
  } else if (pos <= g.target) text = tr(`Zwischenzeugnis: Platz ${pos}, alles im Plan. Weitermachen.`, `Half-term report: place ${pos}, on track. Keep going.`);
  else {
    adjustMood(c, -0.04);
    text = tr(`Zwischenzeugnis: Platz ${pos}. Das Ziel war ein anderes. Der Vorstand „macht sich Gedanken".`, `Half-term report: place ${pos}. That was not the plan. The board is "thinking about things".`);
  }
  c.week?.chat.splice(1, 0, { from: null, text: `${BOARD}: ${text}`, time: 'Mo 08:30', press: true });
  return text;
}

// Saisonende: Ziel erreicht? Liefert eine Notiz für die neue Saison.
export function seasonGoalVerdict(c, pos) {
  const g = c.goal;
  if (!g || g.season !== c.season) return null;
  let text;
  if (pos <= g.target - farAbove(c) || (g.type !== 'aufstieg' && pos <= 2)) {
    adjustMood(c, 0.12);
    book(c, tr('Prämie vom Vorstand', 'Board bonus'), bonus(c, 80));
    text = tr(`Saisonziel (${goalName(c, g.type)}) weit übertroffen: Platz ${pos}! Der Vorstand zahlt eine Prämie und schmeißt eine Runde.`, `Season target (${goalName(c, g.type)}) smashed: place ${pos}! The board pays a bonus and buys a round.`);
  } else if (pos <= g.target) {
    adjustMood(c, 0.05);
    book(c, tr('Prämie vom Vorstand', 'Board bonus'), bonus(c, 30));
    text = tr(`Saisonziel (${goalName(c, g.type)}) erreicht: Platz ${pos}. Kleine Prämie.`, `Season target (${goalName(c, g.type)}) reached: place ${pos}. A small bonus.`);
  } else {
    adjustMood(c, -0.08);
    text = tr(`Saisonziel (${goalName(c, g.type)}) verfehlt: Platz ${pos}. Beim Sommerfest wird getuschelt.`, `Season target (${goalName(c, g.type)}) missed: place ${pos}. People whisper at the summer party.`);
  }
  chronicle(c, text, 'saisonziel');
  return text;
}
