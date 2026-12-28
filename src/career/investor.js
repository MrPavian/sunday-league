// Retortenclub (ROADMAP Abschnitt 3, Rivalitäten): Bei einem Verein eurer Liga steigt ein Geldgeber ein. Der Verein kauft im Sommer
// neue Spieler, die Liga murrt, und die Rivalität mit euch wächst. Nach ein paar Jahren verliert der Geldgeber die Lust, dann gehen die
// teuren Leute wieder. Nur in der eigenen Liga; steigt der Verein auf oder wechselt man selbst die Liga, ist die Geschichte zu Ende.
// Dazu die Fans: Sind zwei Vereine Rivalen (rivals.js), verschwindet in der Woche vor dem Spiel schon einmal ein Vereinsschild.
// Alle Zahlen sind Spielwerte. Eigener Zufall, die bestehenden Zufallsströme bleiben.
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { clubById, humanClub, humanFixture, playerOf, proMap, squadPicker, takenIndices } from './career.js';
import { derbyRivalId } from './derby.js';
import { adjustMood } from './events.js';
import { book } from './finances.js';
import { outcome } from './outcomes.js';
import { addRivalry, isRival } from './rivals.js';

export const INVESTOR = {
  chance: 0.12, // je Sommer, wenn gerade keiner da ist
  levels: [2, 7], // Kreisklasse bis Verbandsliga; die Neuen kommen aus der Liga darüber
  years: [2, 4], signings: 4, more: 2, // Neue im ersten Sommer und in jedem weiteren
  tiers: { stark: 0.6, dorfstar: 0.4 }, left: { ok: 0.8, gut: 0.2 }, // Klasse der Neuen und derer, die nach dem Ausstieg kommen
  dislike: 2, grow: 1, // Rivalitätspunkte beim Einstieg und je weiterem Sommer
};
const FIRMS = [
  () => tr('ein Dönergroßhändler', 'a kebab wholesaler'),
  () => tr('ein Fertighausbauer', 'a prefab house builder'),
  () => tr('der Betreiber von drei Waschstraßen', 'the owner of three car washes'),
  () => tr('ein Händler für gebrauchte Baumaschinen', 'a dealer in used diggers'),
  () => tr('ein Hersteller von Energydrinks', 'an energy drink maker'),
];
const hashSeed = (...parts) => parts.reduce((h, p) => (Math.imul(h ^ p, 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x2f6e2b1);
const news = (c, text) => (c.pendingNews ??= []).push(`${tr('Kreisblatt', 'District Gazette')}: ${text}`);

// Spieler des Vereins werden Position für Position ersetzt, up = 1: durch Leute aus der Liga darüber. Gibt die Neuen zurück.
function swap(c, club, out, tiers, rng, up = 0) {
  const used = new Set([...Object.keys(c.players).map(Number), ...takenIndices(c)]);
  const pick = squadPicker(rng, used, (c.strength ?? 1) >= 3 ? (c.level ?? 1) + up : null, proMap(c));
  const fresh = pick(tiers, out.map((idx) => playerOf(c, idx).position));
  club.squad = club.squad.map((idx) => (out.includes(idx) ? fresh[out.indexOf(idx)] : idx));
  for (const idx of fresh) c.players[idx] ??= { apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0, injuryWeeks: 0, posXp: {} };
  return fresh;
}
const weakest = (c, club, n) => [...club.squad].sort((a, b) => playerOf(c, a).rating - playerOf(c, b).rating || a - b).slice(0, n);

// Hook (hooks.js): Sommer. Die Vereine der neuen Saison stehen schon.
export function nextSeason(c) {
  const rng = createRng(hashSeed(c.seed ?? 0, c.season ?? 1, 43));
  const x = c.investor;
  if (x) {
    const club = clubById(c, x.id);
    if (!club || club.human) {
      delete c.investor;
      if (!club && c.level === x.level) news(c, tr(`${x.name} spielt jetzt in einer anderen Liga. Das Geld ist mitgezogen.`, `${x.name} now play in another league. The money has moved with them.`));
    } else if (c.season >= x.until) {
      swap(c, club, club.squad.filter((idx) => x.bought.includes(idx)), INVESTOR.left, rng);
      delete c.investor;
      news(c, tr(`Der Geldgeber von ${x.name} ist ausgestiegen. Die teuren Spieler sind schon weg, und im Vereinsheim brennt kein Licht mehr.`, `The backer of ${x.name} has pulled out. The expensive players have already left, and there is no light on in the clubhouse.`));
    } else {
      x.bought.push(...swap(c, club, weakest(c, club, INVESTOR.more), INVESTOR.tiers, rng, 1));
      addRivalry(c, x.id, INVESTOR.grow, tr(`Haben im Sommer ${c.season} wieder eingekauft.`, `Went shopping again in the summer of ${c.season}.`));
      news(c, tr(`${x.name} hat wieder eingekauft. Zwei Neue, beide kamen im Leihwagen des Geldgebers.`, `${x.name} have been shopping again. Two new players, both arrived in the backer's hire car.`));
    }
    return;
  }
  const level = c.level ?? 1;
  if (level < INVESTOR.levels[0] || level > INVESTOR.levels[1] || !rng.chance(INVESTOR.chance)) return;
  const club = rng.pick(c.clubs.filter((k) => !k.human && k.id !== derbyRivalId(c)));
  const until = c.season + rng.int(...INVESTOR.years);
  c.investor = { id: club.id, name: club.name, level, until, bought: swap(c, club, weakest(c, club, INVESTOR.signings), INVESTOR.tiers, rng, 1) };
  const firm = rng.pick(FIRMS)();
  addRivalry(c, club.id, INVESTOR.dislike, tr(`Kaufen sich seit Saison ${c.season} ihre Mannschaft zusammen.`, `Have been buying themselves a team since season ${c.season}.`));
  news(c, tr(`Bei ${club.name} steigt ${firm} ein. Vier neue Spieler, neue Trikots, und auf dem Parkplatz stehen auf einmal andere Autos.`, `${firm[0].toUpperCase()}${firm.slice(1)} is backing ${club.name}. Four new players, new shirts, and suddenly there are different cars in the car park.`));
}

const rivalNext = (c) => {
  const f = humanFixture(c);
  const id = f && (f.home === humanClub(c).id ? f.away : f.home);
  return isRival(c, id) ? id : null;
};
const rivalName = (c, x) => clubById(c, x.id)?.name ?? '';
const cool = (c, id, d) => { const r = c.rivals?.[id]; if (r) r.pts = Math.max(0, Math.round((r.pts - d) * 10) / 10); };

export const RIVAL_EVENTS = {
  rivalen_schild: {
    weight: 4,
    needs: (c) => {
      const id = rivalNext(c);
      return id && (c.level ?? 1) <= INVESTOR.levels[1] && c.flags?.schild !== c.season ? { id } : null;
    },
    text: (c, x) => tr(`Euer Vereinsschild ist weg. Kurz darauf taucht ein Foto auf: Es hängt über dem Tresen von ${rivalName(c, x)}. Darunter steht: „Bis Sonntag!“`, `Your club sign is gone. Soon after, a photo turns up: it is hanging above the bar at ${rivalName(c, x)}. The caption reads: "See you on Sunday!"`),
    options: [
      {
        label: tr('Mit einem Kasten Bier hinfahren und es auslösen', 'Drive over with a crate of beer and buy it back'),
        effect: (c, x) => ((c.flags.schild = c.season), book(c, tr('Kasten Bier für das Vereinsschild', 'Crate of beer for the club sign'), -20), cool(c, x.id, 1), adjustMood(c, 0.03), tr('Aus dem Kasten werden drei. Nach Hause fahren euch zwei von denen, das Schild auf dem Schoß.', 'One crate turns into three. Two of their lot drive you home, the sign on your lap.')),
      },
      {
        label: tr('Nachts zurückholen und ihres gleich mitnehmen', 'Fetch it back at night and take theirs as well'),
        effect: outcome([
          { w: 2, run: (c, x) => ((c.flags.schild = c.season), addRivalry(c, x.id, 1, tr('Der Schilderklau.', 'The great sign theft.')), adjustMood(c, 0.06), tr('Zwei Schilder, eine Leiter, kein Wort. Am Sonntag hängt ihres an eurem Zaun, verkehrt herum.', 'Two signs, one ladder, not a word. On Sunday theirs is hanging on your fence, upside down.')) },
          { w: 1, run: (c, x) => ((c.flags.schild = c.season), addRivalry(c, x.id, 1, tr('Der missglückte Schilderklau.', 'The botched sign theft.')), adjustMood(c, -0.02), tr('Der Bewegungsmelder ist neu. Ihr steht im Flutlicht, mit der Leiter in der Hand, und alle filmen.', 'The motion sensor is new. You are standing in the floodlight, ladder in hand, and everyone is filming.')) },
        ]),
      },
      {
        label: tr('Die Jugend ein neues, größeres malen lassen', 'Have the youth teams paint a new, bigger one'),
        effect: (c) => ((c.flags.schild = c.season), book(c, tr('Farbe und Holz für das neue Schild', 'Paint and wood for the new sign'), -35), adjustMood(c, 0.04), tr('Es ist doppelt so groß, das Wappen hat Augen bekommen, und niemand will das alte zurück.', 'It is twice the size, the crest has been given eyes, and nobody wants the old one back.')),
      },
    ],
  },
};
