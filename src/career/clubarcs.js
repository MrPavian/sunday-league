// Vereinskrisen und -chancen als kleine Geschichten (ROADMAP Punkt 43): drei Ketten über mehrere Wochen mit verschiedenen
// Ausgängen – Hauptsponsor will aussteigen, der Platz muss saniert werden, ein Talent aus dem Nachbardorf will kommen.
// Je Kette ein Auftakt und drei Wochen später ein Folge-Ereignis, dessen Text und Möglichkeiten von der ersten Antwort abhängen.
// Merker und Ketten wie localevents.js (c.flags.lev, c.flags.chain). Wirkungsgrößen wie dort: Stimmung ±0,02 … 0,12,
// Kasse ±15 … 150 €, Förderverein/Nachbarn ±1 … 2 (Spielwerte).
import { tr } from '../core/i18n.js';
import { real } from './etat.js';
import { addRumor } from './career.js';
import { adjustMood } from './events.js';
import { book } from './finances.js';
import { dueLink, doneThisSeason, followUp, local, neighbors, rounds, startChain, supporters, team } from './localevents.js';
import { outcome } from './outcomes.js';

const DELAY = 3; // Wochen bis zum Folge-Ereignis
const early = (c) => c.round >= 2 && c.round <= rounds(c) - 6;
// Der Sponsor, der am meisten zahlt (Hauptsponsor) – nur wenn es einen gibt.
const mainSponsor = (c) => (c.sponsors ?? []).reduce((a, s) => (!a || (s.weekly ?? 0) > (a.weekly ?? 0) ? s : a), null);
const sponsorById = (c, id) => (c.sponsors ?? []).find((s) => s.id === id) ?? null;

export const CLUB_ARCS = {
  // === Hauptsponsor will aussteigen ==============================================================================
  arc_sponsor_ausstieg: local('arc_sponsor_ausstieg', {
    weight: 3,
    needs: (c) => {
      const s = mainSponsor(c);
      return early(c) && s && !doneThisSeason(c, 'arc_sponsor_ausstieg') ? { id: s.id, name: s.name } : null;
    },
    text: (c, ctx) => tr(`${ctx.name} lässt durchblicken: Zum Saisonende ist Schluss. „Die Zeiten sind schwer, und ehrlich gesagt sieht man uns auf dem Trikot kaum.“ Noch ist nichts unterschrieben.`, `${ctx.name} drops a hint: at the end of the season they are out. "Times are hard, and frankly nobody notices us on the shirt." Nothing is signed yet.`),
    options: [
      { label: tr('Zum Gespräch einladen', 'Invite them for a talk'), effect: (c, ctx) => (startChain(c, 'arc_sponsor_folge', DELAY, { how: 'gespraech', id: ctx.id, name: ctx.name }), tr('Termin steht: in drei Wochen, im Vereinsheim, mit Kaffee und den guten Keksen.', 'Meeting set: in three weeks, in the clubhouse, with coffee and the good biscuits.')) },
      { label: tr('Mehr Werbung bieten: Banner am Zaun (25 €)', 'Offer more exposure: a banner on the fence (€25)'), effect: (c, ctx) => (book(c, tr('Werbebanner', 'Advertising banner'), -25), startChain(c, 'arc_sponsor_folge', DELAY, { how: 'banner', id: ctx.id, name: ctx.name }), tr('Das Banner hängt am Samstag. Groß, gelb, nicht zu übersehen.', 'The banner goes up on Saturday. Big, yellow, impossible to miss.')) },
      { label: tr('Schon mal nach Ersatz suchen', 'Start looking for a replacement'), effect: (c, ctx) => (startChain(c, 'arc_sponsor_folge', DELAY, { how: 'ersatz', id: ctx.id, name: ctx.name }), adjustMood(c, -0.02), tr('Der Kassenwart telefoniert die Gewerbeliste durch. Es spricht sich herum.', 'The treasurer phones his way through the local business list. Word gets around.')) },
    ],
  }),

  arc_sponsor_folge: followUp('arc_sponsor_folge', {
    needs: (c) => {
      const l = dueLink(c, 'arc_sponsor_folge');
      return l ? { how: l.how, id: l.id, name: l.name } : null;
    },
    text: (c, ctx) =>
      ctx.how === 'gespraech'
        ? tr(`Das Gespräch mit ${ctx.name}. Nach dem zweiten Kaffee: „Wenn die Mannschaft mal bei uns vorbeischaut und ein Foto macht – vielleicht.“`, `The talk with ${ctx.name}. After the second coffee: "If the team popped by and took a photo with us – maybe."`)
        : ctx.how === 'banner'
          ? tr(`${ctx.name} hat das Banner gesehen. Und die Leute im Laden auch: „Ihr seid doch die vom Sportplatz?“ Jetzt wollen sie reden.`, `${ctx.name} has seen the banner. So have the customers: "Aren't you the ones from the sports ground?" Now they want to talk.`)
          : tr(`Der Kassenwart hat zwei Interessenten gefunden – und ${ctx.name} hat davon erfahren. Am Telefon klingt es beleidigt.`, `The treasurer has found two interested firms – and ${ctx.name} has heard about it. On the phone they sound offended.`),
    options: [
      {
        label: tr('Fototermin mit der Mannschaft', 'Photo shoot with the team'),
        effect: outcome([
          { w: 3, run: (c, ctx) => { const s = sponsorById(c, ctx.id); if (s) s.weekly = (s.weekly ?? 0) + 2; adjustMood(c, 0.05); return tr(`${ctx.name} bleibt – und legt 2 € pro Spieltag drauf. Das Foto hängt jetzt an der Kasse.`, `${ctx.name} stays – and adds €2 per matchday. The photo now hangs by the till.`); } },
          { w: 1, run: (c, ctx) => (adjustMood(c, 0.02), tr(`${ctx.name} bleibt, zahlt aber nicht mehr. „Für das Foto hat es sich trotzdem gelohnt.“`, `${ctx.name} stays but pays no more. "The photo was worth it anyway."`)) },
          { w: 1, run: (c, ctx) => { c.sponsors = (c.sponsors ?? []).filter((x) => x.id !== ctx.id); adjustMood(c, -0.04); return tr(`Nette Bilder, trotzdem Schluss. ${ctx.name} steigt aus.`, `Nice pictures, still the end. ${ctx.name} pulls out.`); } },
        ]),
      },
      {
        label: tr('Einen Neuen suchen', 'Find someone new'),
        effect: outcome([
          { w: 2, run: (c, ctx) => { c.sponsors = (c.sponsors ?? []).filter((x) => x.id !== ctx.id); book(c, tr('Einstand neuer Sponsor', 'Signing fee from new sponsor'), 80); return tr(`${ctx.name} ist raus. Der Getränkehändler aus der Hauptstraße springt ein und zahlt 80 € Einstand.`, `${ctx.name} is out. The drinks wholesaler on the high street steps in with an €80 signing fee.`); } },
          { w: 1.5, run: (c, ctx) => { c.sponsors = (c.sponsors ?? []).filter((x) => x.id !== ctx.id); adjustMood(c, -0.03); return tr(`${ctx.name} ist raus, der Nachfolger will erst nach der Saison. Ein paar Wochen ohne.`, `${ctx.name} is out, the replacement only wants to start next season. A few weeks without.`); } },
        ]),
      },
      {
        label: tr('Abwarten', 'Wait and see'),
        effect: outcome([
          { w: 1.5, run: (c, ctx) => tr(`${ctx.name} sagt erst mal nichts mehr. Das Thema ist vertagt.`, `${ctx.name} goes quiet. The matter is postponed.`) },
          { w: 1, run: (c, ctx) => { c.sponsors = (c.sponsors ?? []).filter((x) => x.id !== ctx.id); adjustMood(c, -0.05); return tr(`Abwarten war zu wenig. ${ctx.name} kündigt per Brief.`, `Waiting was not enough. ${ctx.name} cancels by letter.`); } },
        ]),
      },
    ],
  }),

  // === Der Platz muss saniert werden ===========================================================================
  arc_platz_sanierung: local('arc_platz_sanierung', {
    weight: 3,
    needs: (c) => (early(c) && !doneThisSeason(c, 'arc_platz_sanierung') ? {} : null),
    text: () => tr(`Der Platzwart kommt mit einer Handvoll Erde ins Vereinsheim: „Die Drainage ist hin. Noch ein nasser Monat, und im Strafraum steht ein See.“ Eine Firma will ${real(150, 900)} € für die Sanierung.`, `The groundsman walks into the clubhouse with a handful of soil: "The drainage is gone. One more wet month and there will be a lake in the box." A firm wants €${real(150, 900)} to fix it.`),
    options: [
      { label: tr(`Firma beauftragen (${real(150, 900)} €)`, `Hire the firm (€${real(150, 900)})`), effect: (c) => (book(c, tr('Platzsanierung', 'Pitch repair'), -real(150, 900)), startChain(c, 'arc_platz_folge', DELAY, { how: 'firma' }), tr('Der Bagger kommt Dienstag. Training diese Woche auf dem Nebenplatz.', 'The digger comes on Tuesday. Training on the side pitch this week.')) },
      { label: tr('Arbeitseinsatz mit der Mannschaft', 'Work party with the squad'), effect: (c) => (book(c, tr('Kies und Rohre', 'Gravel and pipes'), -real(40, 250)), startChain(c, 'arc_platz_folge', DELAY, { how: 'selbst' }), team(c, -0.1), tr('Samstag, 9 Uhr, Schaufeln mitbringen. Die Beine sind am Sonntag schwer.', 'Saturday, 9am, bring a shovel. Legs are heavy on Sunday.')) },
      { label: tr('Erst mal flicken', 'Patch it up for now'), effect: (c) => (startChain(c, 'arc_platz_folge', DELAY, { how: 'flicken' }), tr('Ein paar Eimer Sand in die Senke. Sieht fast aus wie vorher.', 'A few buckets of sand in the dip. Looks almost like before.')) },
    ],
  }),

  arc_platz_folge: followUp('arc_platz_folge', {
    needs: (c) => {
      const l = dueLink(c, 'arc_platz_folge');
      return l ? { how: l.how } : null;
    },
    text: (c, ctx) =>
      ctx.how === 'firma'
        ? tr('Die Firma ist fertig. Der Rasen ist eben, das Wasser läuft ab – und der Bürgermeister fragt, ob er zum ersten Heimspiel ein paar Worte sagen darf.', 'The firm has finished. The pitch is level, the water drains – and the mayor asks if he may say a few words at the first home game.')
        : ctx.how === 'selbst'
          ? tr('Der Arbeitseinsatz hat gehalten. Beim Regen am Mittwoch stand nichts – und die Mannschaft ist stolz wie nach einem Derbysieg. Der Nachbar fragt, wer die Rohre verlegt hat.', 'The work party held up. In Wednesday\'s rain nothing flooded – and the squad is as proud as after a derby win. The neighbour asks who laid the pipes.')
          : tr('Nach dem Regen am Mittwoch: Im Strafraum steht ein See, der Platzwart steht daneben und sagt nichts. Jetzt wird es teurer.', 'After Wednesday\'s rain: a lake in the box, the groundsman standing next to it, saying nothing. Now it gets more expensive.'),
    options: [
      {
        label: tr('Kleines Fest zur Einweihung (30 €)', 'Small opening party (€30)'),
        effect: outcome([
          { w: 3, run: (c) => (book(c, tr('Einweihung Platz', 'Pitch opening'), -30), supporters(c, 1), adjustMood(c, 0.08), tr('Würstchen, Bürgermeister, Fotos fürs Kreisblatt. Einer tritt am selben Abend in den Förderverein ein.', 'Sausages, the mayor, photos for the paper. Someone joins the supporters\' club that same evening.')) },
          { w: 1, run: (c) => (book(c, tr('Einweihung Platz', 'Pitch opening'), -30), adjustMood(c, 0.04), neighbors(c, 1), tr('Kleines Fest, große Wirkung bei den Nachbarn: Keiner beschwert sich mehr über den Lärm.', 'Small party, big effect on the neighbours: nobody complains about the noise any more.')) },
        ]),
      },
      {
        label: tr(`Jetzt richtig sanieren lassen (${real(120, 1100)} €)`, `Have it properly fixed now (€${real(120, 1100)})`),
        effect: outcome([
          { w: 2, run: (c) => (book(c, tr('Platzsanierung', 'Pitch repair'), -real(120, 1100)), adjustMood(c, 0.03), tr('Jetzt hält es. Teurer als gedacht, aber endlich Ruhe.', 'Now it holds. Pricier than planned, but finally peace.')) },
          { w: 1, run: (c) => (book(c, tr('Platzsanierung', 'Pitch repair'), -real(120, 1100)), neighbors(c, -1), tr('Der Bagger rollt durch den Vorgarten des Nachbarn. Saniert ist es, beliebt sind wir nicht.', 'The digger rolls through the neighbour\'s front garden. Fixed it is, popular we are not.')) },
        ]),
      },
      {
        label: tr('So lassen', 'Leave it'),
        effect: outcome([
          { w: 2, run: (c) => (adjustMood(c, -0.04), tr('Alles bleibt, wie es ist. Bei Regen wird halt im Matsch gespielt.', 'Everything stays as it is. When it rains, it\'s mud football.')) },
          { w: 1, run: (c) => (adjustMood(c, 0.02), tr('Erstaunlich: Es hält. Der Platzwart nennt es „Glück mit System“.', 'Remarkably, it holds. The groundsman calls it "luck with a method".')) },
        ]),
      },
    ],
  }),

  // === Talent aus dem Nachbardorf ===============================================================================
  arc_talent_nachbardorf: local('arc_talent_nachbardorf', {
    weight: 3,
    needs: (c) => (early(c) && !doneThisSeason(c, 'arc_talent_nachbardorf') && c.week ? {} : null),
    text: () => tr('Im Nachbardorf spielt ein 19-Jähriger, über den alle reden. Sein Vater ruft an: „Er will mal was Neues sehen.“ Der Heimatverein ist darüber gar nicht glücklich.', 'In the next village there\'s a 19-year-old everyone is talking about. His father calls: "He wants to see something new." His home club is not happy about it at all.'),
    options: [
      { label: tr('Zum Probetraining einladen', 'Invite him for a trial'), effect: (c) => (startChain(c, 'arc_talent_folge', DELAY, { how: 'probe' }), tr('Probetraining in drei Wochen. Er kommt mit dem Rad und neuen Schuhen.', 'Trial in three weeks. He\'ll come by bike in new boots.')) },
      { label: tr('Erst mit seinem Verein reden', 'Talk to his club first'), effect: (c) => (startChain(c, 'arc_talent_folge', DELAY, { how: 'fair' }), neighbors(c, 1), tr('Der Vorsitzende drüben ist überrascht, dass jemand fragt. „Das gibt es selten.“', 'The chairman over there is surprised anyone asks. "That doesn\'t happen often."')) },
      { label: tr('Kein Interesse', 'Not interested'), effect: () => tr('Man sagt freundlich ab. Im Dorf nickt man anerkennend.', 'A polite no. In the village people nod approvingly.') },
    ],
  }),

  arc_talent_folge: followUp('arc_talent_folge', {
    needs: (c) => {
      const l = dueLink(c, 'arc_talent_folge');
      return l && c.week ? { how: l.how } : null;
    },
    text: (c, ctx) =>
      ctx.how === 'probe'
        ? tr('Das Probetraining: zwei Tore, ein Beinschuss gegen den Kapitän, und danach hilft er beim Tragen der Tore. Sein alter Verein schimpft im Kreisblatt über „Abwerbung“.', 'The trial: two goals, a nutmeg on the captain, and afterwards he helps carry the goals. His old club grumbles about "poaching" in the paper.')
        : tr('Sein Verein gibt grünes Licht – wenn ihr im Sommer zu einem Freundschaftsspiel kommt. Der Junge will.', 'His club gives the green light – if you come for a friendly in the summer. The lad wants to.'),
    options: [
      {
        label: tr('Ihm ein Angebot machen', 'Make him an offer'),
        effect: (c, ctx, rng) => {
          const r = addRumor(c, rng, tr('{first} aus dem Nachbardorf – nach dem Probetraining bereit für den Wechsel.', '{first} from the next village – ready to move after the trial.'));
          if (ctx.how === 'probe') neighbors(c, -1);
          adjustMood(c, 0.03);
          return r ? tr('Er steht jetzt auf dem Transfermarkt unter „Gerüchte“. Jetzt liegt es an dir.', 'He\'s now listed under "Rumours" in the transfer market. Over to you.') : tr('Am Ende entscheidet er sich doch für die Schule in der Stadt. Schade.', 'In the end he chooses school in the city after all. Shame.');
        },
      },
      {
        label: tr('Lieber nicht', 'Better not'),
        effect: outcome([
          { w: 2, run: (c) => (neighbors(c, 1), tr('Er bleibt drüben. Sein Verein schickt eine Kiste Bier als Dank.', 'He stays over there. His club sends a crate of beer as thanks.')) },
          { w: 1, run: (c) => (adjustMood(c, -0.02), tr('Zwei Wochen später spielt er für den Tabellenführer. Autsch.', 'Two weeks later he turns out for the league leaders. Ouch.')) },
        ]),
      },
    ],
  }),
};
// Ist ein Folge-Ereignis dieser Ketten fällig? Dann kommt es diese Woche sicher (events.js rollWeekEvent).
export function arcChainDue(c) {
  return Object.values(CLUB_ARCS).some((ev) => ev.followUp && ev.needs(c, { next: () => 0.5, pick: (l) => l[0] }));
}
