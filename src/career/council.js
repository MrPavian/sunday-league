// Spielerrat (ROADMAP Punkt 44 Teil B): die drei mit der größten Führungsstärke (captain.js leadership) sprechen für die Mannschaft.
// Zwei Ereignisse: ein Anliegen, wenn die Stimmung angespannt ist, und ein Kapitänsvorschlag, wenn der Rat einen anderen will.
// Je Saison höchstens einmal (Merker wie localevents.js). Wirkungsgrößen wie dort (Spielwerte).
import { tr } from '../core/i18n.js';
import { captainOf, leadership, setCaptain } from './captain.js';
import { humanClub } from './career.js';
import { adjustMood, mood } from './events.js';
import { book } from './finances.js';
import { doneThisSeason, local, rounds, team } from './localevents.js';
import { outcome } from './outcomes.js';
import { shortName } from './relations.js';
import { isCoach } from './personal.js';

const TENSE = -0.15; // ab hier „angespannt“ (events.js moodLabel)

// Der Rat: drei Spieler mit der größten Führungsstärke (ohne den spielenden Trainer).
export function council(c) {
  return humanClub(c).squad.filter((i) => !isCoach(c, i)).sort((a, b) => leadership(c, b) - leadership(c, a) || a - b).slice(0, 3);
}
const names = (c, list) => list.map((i) => shortName(c, i)).join(', ');

// Anliegen je nach Lage: zu viel Training (Absagen), zu wenig Spielzeit (Bank), Stimmung (Feier).
const ASKS = [
  { id: 'training', de: 'Das Training am Donnerstag ist zu hart, die Hälfte kommt kaputt zur Arbeit. Ob man es lockerer machen kann?', en: 'Thursday training is too hard, half the squad turns up to work shattered. Could it be eased off?' },
  { id: 'bank', de: 'Die Bank fühlt sich vergessen. Ob in den nächsten Spielen mehr gewechselt wird?', en: 'The bench feels forgotten. Could there be more changes in the next few games?' },
  { id: 'abend', de: 'Es fehlt ein Abend, an dem es nicht um Fußball geht. Grillen, Kegeln, irgendwas.', en: 'What\'s missing is an evening that isn\'t about football. A barbecue, bowling, anything.' },
];

export const COUNCIL_EVENTS = {
  rat_anliegen: local('rat_anliegen', {
    weight: 4,
    needs: (c) => {
      if (mood(c) > TENSE || doneThisSeason(c, 'rat_anliegen') || c.round < 2 || humanClub(c).squad.length < 6) return null;
      const r = council(c);
      return r.length === 3 ? { council: r, ask: ASKS[(c.season + c.round) % ASKS.length].id } : null;
    },
    text: (c, ctx) => {
      const a = ASKS.find((x) => x.id === ctx.ask);
      return tr(`Der Spielerrat (${names(c, ctx.council)}) bittet um fünf Minuten nach dem Training. „${a.de}“`, `The players' council (${names(c, ctx.council)}) asks for five minutes after training. "${a.en}"`);
    },
    options: [
      {
        label: tr('Zuhören und zusagen', 'Listen and agree'),
        effect: outcome([
          { w: 3, run: (c, ctx) => (adjustMood(c, 0.1), ctx.ask === 'abend' && book(c, tr('Mannschaftsabend', 'Team night'), -40), tr('Handschlag mit allen dreien. In der Kabine ist es am Sonntag spürbar lockerer.', 'A handshake with all three. On Sunday the dressing room feels noticeably lighter.')) },
          { w: 1, run: (c, ctx) => (adjustMood(c, 0.05), ctx.ask === 'abend' && book(c, tr('Mannschaftsabend', 'Team night'), -40), tr('Zusage gegeben. Einer aus dem Rat meint hinterher: „Hätten wir mal früher gefragt.“', 'Promise given. One of the council says afterwards: "We should have asked sooner."')) },
        ]),
      },
      {
        label: tr('Kompromiss anbieten', 'Offer a compromise'),
        effect: outcome([
          { w: 2, run: (c) => (adjustMood(c, 0.05), tr('Man trifft sich in der Mitte. Nicht alle sind glücklich, aber alle fühlen sich gehört.', 'You meet halfway. Not everyone is happy, but everyone feels heard.')) },
          { w: 1, run: (c) => (adjustMood(c, 0.01), tr('Der Kompromiss klingt nach Verwaltung. Der Rat nickt höflich.', 'The compromise sounds like admin. The council nods politely.')) },
        ]),
      },
      {
        label: tr('Ablehnen: Der Trainer entscheidet', 'Refuse: the coach decides'),
        effect: outcome([
          { w: 2, run: (c) => (adjustMood(c, -0.06), tr('Klare Ansage. Der Rat geht schweigend. Im Gruppenchat ist es danach still.', 'A clear message. The council walks off in silence. The group chat goes quiet.')) },
          { w: 1, run: (c) => (adjustMood(c, 0.02), team(c, 0.1), tr('Überraschung: Die klare Linie kommt an. „Endlich weiß man, woran man ist.“', 'Surprise: the clear line goes down well. "At last we know where we stand."')) },
        ]),
      },
    ],
  }),

  rat_kapitaen: local('rat_kapitaen', {
    weight: 1.5,
    needs: (c) => {
      if (doneThisSeason(c, 'rat_kapitaen') || c.round < 3 || c.round > rounds(c) - 2) return null;
      const r = council(c);
      const cap = captainOf(c);
      // Der Rat will den Führungsstärksten – nur wenn das nicht schon der Kapitän ist und er deutlich vorn liegt.
      const pick = r[0];
      if (pick == null || pick === cap || leadership(c, pick) < leadership(c, cap) + 0.1) return null;
      return { council: r, pick, cap };
    },
    text: (c, ctx) => tr(`Der Spielerrat (${names(c, ctx.council)}) hat abgestimmt: Die Mannschaft will ${shortName(c, ctx.pick)} als Kapitän. ${shortName(c, ctx.cap)} weiß noch nichts davon.`, `The players' council (${names(c, ctx.council)}) has voted: the team wants ${shortName(c, ctx.pick)} as captain. ${shortName(c, ctx.cap)} doesn't know yet.`),
    options: [
      {
        label: tr('Der Wahl folgen', 'Go with the vote'),
        effect: (c, ctx) => (setCaptain(c, ctx.pick), adjustMood(c, 0.06), tr(`${shortName(c, ctx.pick)} bekommt die Binde. Die Mannschaft klatscht, ${shortName(c, ctx.cap)} klatscht mit – etwas leiser.`, `${shortName(c, ctx.pick)} gets the armband. The team applauds, ${shortName(c, ctx.cap)} joins in – a little quieter.`)),
      },
      {
        label: tr('Der Kapitän bleibt', 'The captain stays'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (adjustMood(c, -0.04), tr(`${shortName(c, ctx.cap)} bleibt Kapitän. Der Rat nimmt es hin, begeistert ist keiner.`, `${shortName(c, ctx.cap)} stays captain. The council accepts it, nobody is thrilled.`)) },
          { w: 1, run: (c, ctx) => (adjustMood(c, 0.02), tr(`${shortName(c, ctx.cap)} hört von der Abstimmung und hält eine kurze Rede. Danach steht die Kabine hinter ihm.`, `${shortName(c, ctx.cap)} hears about the vote and gives a short speech. Afterwards the dressing room is behind him.`)) },
        ]),
      },
    ],
  }),
};
