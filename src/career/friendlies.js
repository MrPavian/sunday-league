// Testspiele vor der Saison (ROADMAP 67): bis zum ersten Spieltag bis zu drei Gegner auf dem eigenen Platz – einer aus der Liga darunter, einer aus
// der eigenen, einer aus der Liga darüber. Sie zählen nirgends. Wozu: Die eingestellte Spielweise wird geübt wie in einer Trainingswoche
// (playidea.js), und wer aus der A-Jugend bei der Ersten mittrainiert (bridge.js), spielt von Anfang an und sammelt Reife. Risiko:
// Verletzungen wie in jedem Spiel. Kraft kostet es nicht – bis zum nächsten Spiel vergeht eine Woche. Karten haben keine Folgen.
// Zustand in c.friendlies, fehlt bei ausgeschaltetem Schalter und in alten Spielständen.
// Spielwerte: drei Spiele (keine belastbare Quelle zur Anzahl gefunden), young.
import { quote, tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { createMatch, MATCH, matchDuration, setVenueHome } from '../sim/match.js';
import { BUND_PITCHES, PITCHES } from '../sim/pitch.js';
import { gradePlayers } from '../sim/stats.js';
import { subRuleFor } from '../sim/squad.js';
import { REIFE_WEEKS, trainingUp } from './bridge.js';
import { buildLineup, clubById, humanClub, humanFixture, leagueOf, lineupOf, playerOf, proMap, resolveKits, seasonOver, SQUAD_SHAPES, squadPicker, takenIndices, teamForMatch } from './career.js';
import { LEAGUES } from './clubs.js';
import { kitOf } from './europa.js';
import { TOP_FIN, UPPER_FANS } from './finances.js';
import { INJURIES, rollInjuries } from './injuries.js';
import { applyPlatz } from './platz.js';
import { rehearse } from './playidea.js';
import { membersOf } from './pyramid.js';
import { summerCupRunning } from './tournament.js';
import { applyWeather } from './weather.js';
import { turfOf } from './kunstrasen.js';

export const FRIENDLY = { on: true, young: 2 }; // young: so viele Wochen Reife bringt ein Spiel mit der Ersten

const fresh = () => ({ apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0, injuryWeeks: 0 });
const rngFor = (c, salt) => createRng((c.seed * 263 + c.season * 577 + salt * 7919) >>> 0);
const open = (c) => !!c.week && !seasonOver(c) && c.round === 0 && !humanFixture(c)?.result;
// Gilt je Saison, Verein und Liga: Wer vor dem ersten Spieltag den Verein wechselt, bekommt neue Gegner.
const keyOf = (c) => `${c.season}|${c.level ?? 1}|${humanClub(c).id}`;

export const friendlyDue = (c) => FRIENDLY.on && open(c) && !summerCupRunning(c);
export const friendlyClub = (c, game) => clubById(c, game.id) ?? c.friendlies.guests.find((g) => g.id === game.id);

// Die Gegner der Saison (ganz unten und ganz oben nur zwei): fest aus dem Spielstand, kein Würfeln beim Öffnen. Gäste aus anderen Ligen bekommen ihren Kader erst jetzt.
export function friendlyGames(c) {
  if (c.friendlies?.key === keyOf(c)) return c.friendlies.games;
  cleanup(c);
  const rng = rngFor(c, 1), used = takenIndices(c), own = c.level ?? 1;
  for (const x of c.week?.rumors ?? []) used.add(x.idx); // über wen gerade ein Gerücht läuft, der spielt nicht beim Gegner
  const guests = [], games = [];
  for (const level of [own - 1, own, own + 1]) {
    if (level === own) {
      games.push({ id: rng.pick(c.clubs.filter((x) => !x.human)).id, level, result: null });
      continue;
    }
    const members = membersOf(c, level); // leer unter der Freizeitliga und über der höchsten Liga
    if (!members.length) continue;
    const def = rng.pick(members);
    const squad = squadPicker(rng, used, (c.strength ?? 1) >= 3 ? level : null, proMap(c))(def.tiers, SQUAD_SHAPES[LEAGUES[level].squadShape]);
    for (const idx of squad) c.players[idx] ??= fresh();
    guests.push({ ...def, id: `test-${def.id}`, human: false, squad });
    games.push({ id: `test-${def.id}`, level, result: null });
  }
  c.friendlies = { key: keyOf(c), guests, games };
  return games;
}

// Werbereise nach Übersee (camps.js): dazu Spiele im fremden Stadion gegen erfundene Vereine auf dem Niveau der 3. oder 2. Liga (Spielwert).
// Sie üben nichts ein. Die Gegner stehen mit in der Liste, damit Anpfiff, Ticker und Ergebnis denselben Weg nehmen.
export const tourGames = (c) => (c.friendlies?.games ?? []).filter((g) => g.tour);
export function bookTour(c, clubs) {
  const games = friendlyGames(c), rng = rngFor(c, 2), used = takenIndices(c);
  for (const x of c.week?.rumors ?? []) used.add(x.idx);
  clubs.forEach(([name, short], n) => {
    const level = rng.int(10, 11), { tiers } = rng.pick(LEAGUES[level].clubs), id = `test-reise-${n}`;
    const squad = squadPicker(rng, used, (c.strength ?? 1) >= 3 ? level : null, proMap(c))(tiers, SQUAD_SHAPES.xxl);
    for (const idx of squad) c.players[idx] ??= fresh();
    c.friendlies.guests.push({ id, name, short, kit: kitOf(name), keeperKit: { shirt: 0xe0b020, shorts: 0x1c1c1c, socks: 0xe0b020 }, venue: 'grossfeld', human: false, tiers, squad });
    games.push({ id, level, name, tour: true, result: null });
  });
}

// Die Gäste fahren heim: Ihre Datensätze verschwinden, sobald die Saison läuft.
function cleanup(c) {
  if (!c.friendlies?.guests.length) return;
  const guests = c.friendlies.guests;
  c.friendlies.guests = [];
  const used = takenIndices(c);
  for (const idx of guests.flatMap((g) => g.squad)) if (!used.has(idx)) delete c.players[idx], delete c.proNiv?.[idx];
}
export const startWeek = (c) => void (FRIENDLY.on && open(c) && friendlyGames(c));
export const finishRound = cleanup;
// Der Haken läuft nach dem ersten startWeek der neuen Saison: Gäste neu ziehen, falls sich dazwischen Liga oder Verein geändert haben.
export const nextSeason = (c) => {
  cleanup(c);
  if (c.friendlies) c.friendlies.key = null;
  startWeek(c);
};

// Unsere Elf: wie eingestellt, dazu die Mittrainierenden aus der A-Jugend auf ihrer Position (nie zwei auf demselben Platz).
function ownLineup(c, club, format, availability, young) {
  const { lineup } = buildLineup(c, club, format, availability, rngFor(c, 5), lineupOf(c));
  const roles = lineup.map((idx) => playerOf(c, idx).position);
  const taken = new Set();
  for (const idx of young) {
    const pos = playerOf(c, idx).position;
    const fits = (i) => !taken.has(i) && (roles[i] === 'gk') === (pos === 'gk');
    const slot = [roles.findIndex((r, i) => r === pos && fits(i)), roles.findIndex((_, i) => fits(i))].find((i) => i >= 0);
    if (slot == null) continue;
    lineup[slot] = idx;
    taken.add(slot);
  }
  return lineup;
}

export function prepareFriendly(c, n, { human = false, duration } = {}) {
  const game = friendlyGames(c)[n];
  const rng = rngFor(c, 11 + n);
  const home = humanClub(c), away = friendlyClub(c, game);
  const league = leagueOf(c), base = PITCHES[home.venue];
  const pitch = game.tour ? applyWeather({ ...BUND_PITCHES.stadion, name: `${away.name} Stadium`, format: 11, referee: true }, { id: 'sonne' }, true) : applyWeather(applyPlatz({ ...turfOf(c, home, base), format: league.format ?? base.format, referee: league.referee || !!base.referee }, c, home), c.week?.weather);
  const young = trainingUp(c).filter((idx) => !(c.players[idx].injuryWeeks > 0));
  const kits = resolveKits(home, away);
  const mine = { ...c.week.availability, ...Object.fromEntries(young.map((idx) => [idx, 'yes'])) };
  const club = { ...kits.home, squad: [...home.squad, ...young] };
  const teamHome = teamForMatch(c, club, pitch.format, mine, rng, ownLineup(c, club, pitch.format, mine, young));
  const theirs = Object.fromEntries(away.squad.map((idx) => [idx, (c.players[idx]?.injuryWeeks ?? 0) > 0 || rng.chance(0.12) ? 'no' : 'yes'])); // wie im Pokal
  const teamAway = teamForMatch(c, kits.away, pitch.format, theirs, rng);
  const match = createMatch({ seed: rng.int(1, 1e9), pitch, teams: [teamHome, teamAway], human, duration: duration ?? matchDuration(pitch), incidents: true });
  match.subRule = subRuleFor(MATCH.subs); // Testspiel: fliegend wechseln
  if (game.tour) match.crowd = rng.int(...UPPER_FANS[TOP_FIN]), setVenueHome(match, null);
  return { match, humanIsAway: false, pitch, home, away, friendly: n, young, tour: !!game.tour };
}

export function recordFriendly(c, prepared) {
  const { match: m, friendly: n, young, away } = prepared;
  const game = c.friendlies.games[n];
  if (game.result) return;
  game.result = { home: m.score[0], away: m.score[1] };
  const grades = gradePlayers(m);
  const seen = [...m.players, ...m.bench[0]].filter((p) => p.team === 0 && young.includes(p.poolIndex) && m.stats.players[p.id]?.seconds > 0);
  game.young = seen.map((p) => ({ idx: p.poolIndex, name: p.name, grade: grades[p.id] ?? null, goals: m.stats.players[p.id].goals }));
  for (const y of game.young) c.players[y.idx].reife = Math.min(1, (c.players[y.idx].reife ?? 0) + FRIENDLY.young / REIFE_WEEKS);
  const idea = game.tour ? null : rehearse(c);
  const hurt = rollInjuries(c, prepared, 230 + n);
  c.week.chat.push({ from: null, text: report(c, game, away, idea, hurt), time: 'Sa 17:45' });
}

const gradeText = (g) => (g == null ? '' : tr(`Note ${g.toFixed(1).replace('.', ',')}`, `grade ${g.toFixed(1)}`));
export const youngText = (y) => `${y.name}${y.grade == null ? '' : ` (${gradeText(y.grade)}${y.goals ? tr(`, ${y.goals} ${y.goals === 1 ? 'Tor' : 'Tore'}`, `, ${y.goals} ${y.goals === 1 ? 'goal' : 'goals'}`) : ''})`}`;

function report(c, game, away, idea, hurt) {
  const { home: a, away: b } = game.result;
  return [
    game.tour ? tr(`Werbereise: ${a}:${b} gegen ${away.name}.`, `Promotional tour: ${a}-${b} against ${away.name}.`) : tr(`Testspiel gegen ${away.name}: ${a}:${b}.`, `Friendly against ${away.name}: ${a}:${b}.`),
    game.young.length ? tr(`Aus der A-Jugend dabei: ${game.young.map(youngText).join(', ')}.`, `From the under-19s: ${game.young.map(youngText).join(', ')}.`) : '',
    idea ? tr(`${quote(idea.label)} sitzt jetzt zu ${idea.to} % (vorher ${idea.from} %).`, `${quote(idea.label)} is now ${idea.to}% settled (was ${idea.from}%).`) : '',
    ...hurt.map((h) => tr(`${playerOf(c, h.idx).name} hat sich verletzt: ${INJURIES[h.type].label}, etwa ${h.weeks} ${h.weeks === 1 ? 'Woche' : 'Wochen'}.`, `${playerOf(c, h.idx).name} got injured: ${INJURIES[h.type].label}, about ${h.weeks} ${h.weeks === 1 ? 'week' : 'weeks'}.`)),
  ].filter(Boolean).join(' ');
}
