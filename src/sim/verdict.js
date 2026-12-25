// Ein Satz zum Spiel (ROADMAP Punkt 52/51): warum gewonnen, verloren oder Remis – aus Sicht der eigenen Mannschaft, nur aus dem
// Spielprotokoll (matchlog.js): Schüsse, Großchancen, wie die Tore entstanden. Liest nur, kein Zufall.
import { tr } from '../core/i18n.js';
import { chanceStats } from './report.js';

const QUICK = 8; // s vom Ballgewinn zum Tor: Konter (wie trace.js)
const SET_PIECE = 10; // s nach einem Standard vor dem Tor

// Wie entstand das Tor? 'counter' | 'press' | 'setpiece' | 'buildup' | null (aus Sicht des Torschützenteams).
function origin(m, goal) {
  const poss = [...m.log.poss].reverse().find((p) => p.team === goal.team && p.start <= goal.time + 0.01);
  if (!poss || goal.ownGoal) return null;
  const dt = goal.time - poss.start;
  const won = poss.how === 'tackle' || poss.how === 'intercept';
  if (poss.how === 'restart' && poss.startThird === 'att' && dt < SET_PIECE) return 'setpiece';
  if (won && poss.startThird === 'att') return 'press'; // weit vorn erobert = beim Gegner im Aufbau
  if (dt < QUICK && poss.startThird !== 'att' && (won || poss.how === 'loose' || poss.how === 'keeper')) return 'counter';
  return 'buildup';
}

const n = (k, one, many) => (k === 1 ? one : many.replace('{n}', k));

export function matchVerdict(m, team) {
  if (team == null || !m.log || !m.stats) return '';
  const us = chanceStats(m, team), them = chanceStats(m, 1 - team);
  const diff = m.score[team] - m.score[1 - team];
  const goals = m.stats.goals ?? [];
  const kinds = (t) => goals.filter((g) => g.team === t).map((g) => origin(m, g));
  const ours = kinds(team), theirs = kinds(1 - team);
  const count = (list, k) => list.filter((x) => x === k).length;
  const shots = tr(`Schüsse ${us.shots}:${them.shots}`, `shots ${us.shots}-${them.shots}`);
  const reasons = [];
  // Wie fielen die Gegentore, wie unsere?
  const againstPress = count(theirs, 'press'), againstCounter = count(theirs, 'counter'), againstSet = count(theirs, 'setpiece');
  const forPress = count(ours, 'press'), forCounter = count(ours, 'counter'), forSet = count(ours, 'setpiece');
  if (diff <= 0) {
    if (againstPress) reasons.push(n(againstPress, tr('ein Gegentor nach Ballverlust im Aufbau', 'a goal conceded after losing the ball at the back'), tr('{n} Gegentore nach Ballverlusten im Aufbau', '{n} goals conceded after losing the ball at the back')));
    if (againstCounter) reasons.push(n(againstCounter, tr('ein Gegentor nach Konter', 'a goal conceded on the counter'), tr('{n} Gegentore nach Kontern', '{n} goals conceded on the counter')));
    if (againstSet) reasons.push(n(againstSet, tr('ein Gegentor nach Standard', 'a goal conceded from a set piece'), tr('{n} Gegentore nach Standards', '{n} goals conceded from set pieces')));
  }
  if (diff >= 0) {
    if (forPress) reasons.push(n(forPress, tr('ein Tor nach Ballgewinn vorn', 'a goal from winning it high'), tr('{n} Tore nach Ballgewinnen vorn', '{n} goals from winning it high')));
    if (forCounter) reasons.push(n(forCounter, tr('ein Tor nach Konter', 'a goal on the counter'), tr('{n} Tore nach Kontern', '{n} goals on the counter')));
    if (forSet) reasons.push(n(forSet, tr('ein Tor nach Standard', 'a goal from a set piece'), tr('{n} Tore nach Standards', '{n} goals from set pieces')));
  }
  const more = us.shots >= them.shots * 1.3 + 1, less = them.shots >= us.shots * 1.3 + 1;
  let lead;
  if (diff > 0) lead = more ? tr(`Verdient gewonnen – ${shots}`, `A deserved win – ${shots}`) : less ? tr(`Effizient gewonnen – weniger Schüsse (${us.shots}:${them.shots}), aber die Chancen genutzt`, `An efficient win – fewer shots (${us.shots}-${them.shots}), but the chances were taken`) : tr(`Gewonnen – ${shots}`, `Won – ${shots}`);
  else if (diff < 0) lead = more ? tr(`Mehr vom Spiel, trotzdem verloren – ${shots}, vorn fehlte die Kaltschnäuzigkeit`, `More of the game, still lost – ${shots}, too wasteful up front`) : less ? tr(`Der Gegner war besser – ${shots}`, `The opponent were better – ${shots}`) : diff === -1 ? tr(`Knapp verloren – ${shots}`, `Narrowly beaten – ${shots}`) : tr(`Klar verloren – ${shots}`, `Well beaten – ${shots}`);
  else lead = more ? tr(`Mehr vom Spiel, aber nur ein Remis – ${shots}`, `More of the game, but only a draw – ${shots}`) : less ? tr(`Glücklicher Punkt – ${shots}`, `A lucky point – ${shots}`) : tr(`Ein gerechtes Remis – ${shots}`, `A fair draw – ${shots}`);
  if (!reasons.length && (us.big || them.big) && Math.abs(us.big - them.big) >= 2) reasons.push(tr(`Großchancen ${us.big}:${them.big}`, `big chances ${us.big}-${them.big}`));
  return `${lead}${reasons.length ? `; ${reasons.slice(0, 2).join(', ')}` : ''}.`;
}
