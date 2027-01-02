// Vereinsgedächtnis: Wer ist im Streit gegangen, wo spielt er jetzt, wer hat uns
// schon wie oft eingeschenkt? Daraus werden Vorberichte im Chat, Rückblenden im
// Ticker und Einträge in die Chronik – „ausgerechnet der".
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { humanClub, playerOf, takenIndices } from './career.js';
import { chronicle } from './sagas.js';

const surname = (c, idx) => playerOf(c, idx)?.name.split(' ').slice(-1)[0] ?? '?';
const firstName = (c, idx) => playerOf(c, idx)?.name.split(' ')[0] ?? '?';

// Abgang merken (vor dem Löschen des Datensatzes aufrufen).
export function rememberDeparture(c, idx) {
  c.formers ??= {};
  const rec = c.players[idx] ?? {};
  c.formers[idx] = { season: c.season, round: c.round, apps: (rec.total?.apps ?? 0) + (rec.apps ?? 0), goals: (rec.total?.goals ?? 0) + (rec.goals ?? 0), club: null, grumpy: (rec.grumpy ?? 0) > 0, name: playerOf(c, idx)?.name };
}

export function rememberNewClub(c, idx, clubId) {
  if (c.formers?.[idx]) c.formers[idx].club = clubId;
}

// Zugang von einem Gegner (etwa nach der Grilleinladung).
export function rememberArrival(c, idx) {
  const from = c.clubs.find((cl) => !cl.human && cl.squad.includes(idx));
  if (!from) return;
  c.joinedFrom ??= {};
  c.joinedFrom[idx] = { club: from.id, season: c.season };
}

// Saisonstart: Ehemalige ohne Verein kommen bei der Konkurrenz unter.
export function placeFormers(c) {
  const rng = createRng((c.seed * 131 + c.season * 17 + 3) >>> 0);
  const others = c.clubs.filter((cl) => !cl.human);
  // Wer schon irgendwo spielt (auch Alte Herren, Nachbarligen, Jugend), bleibt dort – vorher stand ein Ehemaliger, der zu den
  // Alten Herren gegangen war, zugleich im Kader eines Gegners (Langzeitlauf Regionalliga, 2026-11-07).
  const taken = takenIndices(c);
  for (const [k, f] of Object.entries(c.formers ?? {})) {
    const idx = Number(k);
    if (f.pro) continue; // Profi geworden – kommt nicht mehr in die Kreisliga
    if (f.club && others.some((cl) => cl.id === f.club && cl.squad.includes(idx))) continue;
    if (c.clubs.some((cl) => cl.squad.includes(idx)) || taken.has(idx)) continue;
    if (!others.length || !rng.chance(0.45)) continue;
    const club = rng.pick(others);
    // Er verdrängt dort einen – bevorzugt auf seiner Position –, damit die Kader nicht wachsen.
    const pos = playerOf(c, idx)?.position;
    const same = club.squad.filter((x) => playerOf(c, x)?.position === pos && !c.formers?.[x]);
    const out = rng.pick(same.length ? same : club.squad.filter((x) => !c.formers?.[x]));
    if (out != null) {
      club.squad = club.squad.map((x) => (x === out ? idx : x));
      delete c.players[out];
    } else club.squad.push(idx);
    c.players[idx] ??= { apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0, injuryWeeks: 0 };
    f.club = club.id;
  }
}

// Vor dem Anpfiff: Ehemalige, Angstgegner und eigene Ex-Gegner markieren.
export function tagStories(c, club, players) {
  const human = club.human;
  for (const p of players) {
    const idx = p.poolIndex;
    if (idx == null) continue;
    const story = {};
    if (!human && c.formers?.[idx]) story.former = true;
    if (!human && (c.nemesis?.[idx] ?? 0) >= 2) story.nemesis = c.nemesis[idx];
    if (human && c.joinedFrom?.[idx]) story.exClub = c.joinedFrom[idx].club;
    if (Object.keys(story).length) p.story = story;
  }
  return players;
}

// Nach dem Spiel: Tore gegen uns zählen, „ausgerechnet"-Momente in die Chronik.
export function memoryAfterMatch(c, prepared) {
  const m = prepared.match;
  const me = humanClub(c);
  const meTeam = m.teams.findIndex((t) => t.name === me.name);
  if (meTeam < 0) return [];
  const oppName = m.teams[1 - meTeam].name;
  const notes = [];
  c.nemesis ??= {};
  for (const g of m.stats.goals) {
    if (g.ownGoal) continue;
    const scorer = [...m.players, ...m.bench.flat(), ...(m.sentOff ?? [])].find((p) => p.id === g.scorerId);
    if (!scorer || scorer.poolIndex == null) continue;
    if (g.team !== meTeam) {
      c.nemesis[scorer.poolIndex] = (c.nemesis[scorer.poolIndex] ?? 0) + 1;
      if (scorer.story?.former) notes.push(tr(`Ausgerechnet ${scorer.name}: Der Ex trifft gegen seinen alten Verein.`, `Of all people, ${scorer.name}: the old boy scores against his former club.`));
      else if (c.nemesis[scorer.poolIndex] === 3) notes.push(tr(`${scorer.name} (${oppName}) hat uns jetzt drei Tore eingeschenkt. Ein echter Angstgegner.`, `${scorer.name} (${oppName}) has now put three past us. A proper bogeyman.`));
    } else if (scorer.story?.exClub) {
      notes.push(tr(`${scorer.name} trifft gegen seinen Ex-Verein. Die Grillwurst hat sich gelohnt.`, `${scorer.name} scores against his old club. That barbecue invite paid off.`));
    }
  }
  const unique = [...new Set(notes)];
  for (const n of unique) chronicle(c, n, 'ausgerechnet');
  return unique;
}

// Text-Variante ohne Zufallsstrom: aus Spieler, Saison und Runde abgeleitet, damit der Spielablauf gleich bleibt.
const spin = (list, ...n) => list[Math.abs([...n.join('|')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7)) % list.length];
function reunion(c, idx, opponent, f) {
  const n = firstName(c, idx);
  const g = f.goals;
  const de = [
    `Sonntag gibt's ein Wiedersehen: ${n} spielt jetzt bei ${opponent.short}. ${g ? `${g} Tore hat er für uns gemacht.` : 'Getroffen hat er bei uns nie.'}`,
    `${n} läuft Sonntag für ${opponent.short} auf. ${g ? `${g} Tore für uns, mal sehen, ob er sich benimmt.` : 'Bei uns hat er nie getroffen, bei denen bestimmt auch nicht.'}`,
    `Na, wer kommt Sonntag mit ${opponent.short}? ${n}. ${g ? `Der hat uns ${g} Tore geschossen.` : 'Der hat bei uns nie getroffen.'}`,
    `Alter Bekannter: ${n} ist jetzt bei ${opponent.short}. ${g ? `${g} Tore für uns, jetzt gegen uns.` : 'Ohne Tor für uns, aber mit großer Klappe.'}`,
  ];
  const en = [
    `A reunion on Sunday: ${n} plays for ${opponent.short} now. ${g ? `He scored ${g} for us.` : 'Never scored for us.'}`,
    `${n} turns out for ${opponent.short} on Sunday. ${g ? `${g} goals for us, let's see if he behaves.` : 'Never scored for us, probably will not for them either.'}`,
    `Guess who comes with ${opponent.short} on Sunday? ${n}. ${g ? `He scored ${g} for us.` : 'Never scored for us.'}`,
    `An old acquaintance: ${n} is at ${opponent.short} now. ${g ? `${g} goals for us, now against us.` : 'No goals for us, but a big mouth.'}`,
  ];
  return tr(spin(de, idx, c.season, c.round), spin(en, idx, c.season, c.round));
}

// Wochenbeginn: Vorbericht im Chat, wenn Geschichte im Spiel ist.
export function preMatchMemories(c, opponent, chat) {
  if (!opponent) return;
  const formers = opponent.squad.filter((idx) => c.formers?.[idx]);
  const nemesis = opponent.squad.filter((idx) => (c.nemesis?.[idx] ?? 0) >= 2).sort((a, b) => c.nemesis[b] - c.nemesis[a]);
  const ours = humanClub(c).squad.filter((idx) => c.joinedFrom?.[idx]?.club === opponent.id);
  const talker = humanClub(c).squad.find((idx) => c.week?.availability[idx] === 'yes' && c.coach?.idx !== idx);
  if (talker == null) return;
  if (formers.length) {
    const idx = formers[0];
    const f = c.formers[idx];
    chat.push({ from: talker, text: f.grumpy ? tr(`Wisst ihr, wer bei ${opponent.short} spielt? ${firstName(c, idx)}. Der ist damals im Streit gegangen. Dem zeigen wir's.`, `Guess who plays for ${opponent.short}? ${firstName(c, idx)}. Left us after a row. Let's show him.`) : reunion(c, idx, opponent, f), time: 'Mi 19:12', memory: true });
  } else if (nemesis.length && (c.nemesisSaid?.[nemesis[0]] ?? 0) < c.nemesis[nemesis[0]]) {
    // Nur wenn er seit der letzten Warnung wieder getroffen hat (gezählt: sonst stand derselbe Satz fast jede zweite Woche im Chat).
    const idx = nemesis[0];
    (c.nemesisSaid ??= {})[idx] = c.nemesis[idx];
    const n = c.nemesis[idx];
    const say = tr(
      [`Achtung: ${surname(c, idx)} von ${opponent.short} hat uns schon ${n} Dinger eingeschenkt. Einer klebt Sonntag an ihm.`, `${surname(c, idx)} schon wieder. ${n} Tore gegen uns – der kriegt Sonntag einen Schatten.`, `Wer nimmt ${surname(c, idx)}? Der hat uns ${n}-mal getroffen. Ich hab keine Lust auf Nummer ${n + 1}.`],
      [`Heads up: ${surname(c, idx)} from ${opponent.short} has put ${n} past us. Someone stays glued to him on Sunday.`, `${surname(c, idx)} again. ${n} goals against us – he gets a shadow on Sunday.`, `Who's taking ${surname(c, idx)}? He's scored ${n} against us. I don't fancy number ${n + 1}.`],
    );
    chat.push({ from: talker, text: say[(n + (c.round ?? 0)) % say.length], time: 'Mi 19:12', memory: true });
  }
  if (ours.length) chat.push({ from: ours[0], text: tr(`Gegen meinen Ex-Verein. Ich bin heiß.`, `Against my old club. I'm fired up.`), time: 'Do 07:40', memory: true });
}
