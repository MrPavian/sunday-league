// Vereinsleben rund ums Vereinsheim: Mitgliederversammlung und Beitrag,
// Förderverein, Nachbarn, Kassenprüfung, Stromnachzahlung fürs Flutlicht,
// Flohmarkt und Weihnachtsfeier. Kleine Entscheidungen mit dauerhaften Folgen:
// Der Beitrag läuft jede Woche mit, Fördermitglieder zahlen, verärgerte Nachbarn
// rufen irgendwann das Ordnungsamt.
import { CAMPS } from './camps.js';
import { deskOn } from './desk.js';
import { tr } from '../core/i18n.js';
import { real } from './etat.js';
import { adjustForm, adjustMood } from './events.js';
import { book } from './finances.js';
import { hasFacility } from './facilities.js';
import { humanClub, playerOf } from './career.js';
import { first, leaveTeam, outcome } from './outcomes.js';
import { adjustEnergy, isCoach } from './personal.js';
import { travelCost } from './travel.js';
import { chronicle, chronicleOnce } from './sagas.js';
import { adjustRel } from './sponsors.js';

export function clubLife(c) {
  c.clubLife ??= { fee: 0, supporters: 0, neighbors: 0, treasurer: null, missing: 0, done: {} };
  return c.clubLife;
}
const once = (c, key) => clubLife(c).done[key] === c.season;
const mark = (c, key) => (clubLife(c).done[key] = c.season);
// Trainingslager: Der Verein zahlt seinen Zuschuss für alle Mitfahrer, nur wer dabei ist, wird fitter (Werte wie bisher in der
// Sportschule; Belek: länger, deshalb anderthalbmal so viel – Spielwert).
function camp(c, key, rng) {
  mark(c, 'lager');
  const k = travelCost(c, key);
  if (k.club) book(c, key === 'belek' ? tr(`Trainingslager Belek (${k.people} dabei)`, `Training camp in Belek (${k.people} going)`) : tr(`Trainingslager Sportschule (${k.people} dabei)`, `Training camp at the sports school (${k.people} going)`), -k.club);
  const list = squad(c);
  const going = [...list].sort(() => rng.next() - 0.5).slice(0, k.people);
  const gain = key === 'belek' ? 0.012 : 0.008;
  for (const idx of going) {
    const rec = c.players[idx];
    if (!rec) continue;
    rec.delta ??= {};
    for (const a of ['stamina', 'passing', 'technique']) rec.delta[a] = (rec.delta[a] ?? 0) + gain;
    adjustForm(c, idx, 0.15);
  }
  adjustMood(c, (key === 'belek' ? 0.1 : 0.08) * (k.people / Math.max(1, k.players)));
  const s = rng.pick(going.length ? going : list);
  const missing = k.players - k.people;
  const absent = missing > 0 ? tr(` ${missing} blieben zu Hause – zu teuer oder keinen Urlaub bekommen.`, ` ${missing} stayed at home – too expensive or no time off work.`) : '';
  return key === 'belek'
    ? tr(`Sechs Tage Sonne, zwei Einheiten am Tag, abends Buffet. ${first(c, s)} kommt braun gebrannt und mit Sonnenbrand im Nacken zurück.${absent}`, `Six days of sun, two sessions a day, buffet in the evening. ${first(c, s)} comes back tanned and with a sunburnt neck.${absent}`)
    : tr(`Drei Tage Laufen, Taktik, Kartenspielen bis Mitternacht. Alle kommen fitter zurück – ${first(c, s)} mit einem Muskelkater, über den er noch in Wochen redet.${absent}`, `Three days of running, tactics and cards until midnight. Everyone comes back fitter – ${first(c, s)} with aching muscles he will talk about for weeks.${absent}`);
}
const lake = (c) => (mark(c, 'lager'), book(c, tr('Mannschaftswochenende am Baggersee', 'Team weekend at the lake'), -40), adjustMood(c, 0.07), tr('Zelte, Grill, ein Ball und viel zu wenig Schlaf. Sportlich null, fürs Team Gold.', 'Tents, a barbecue, one ball and far too little sleep. Nothing for fitness, gold for the team.'));
const home = (c) => (mark(c, 'lager'), tr('Vorbereitung auf dem eigenen Platz. Günstig und ein bisschen öde.', 'Pre-season on your own pitch. Cheap and a bit dull.'));
const squad = (c) => humanClub(c).squad.filter((i) => !isCoach(c, i));
export const clampN = (v) => Math.max(-3, Math.min(3, v));
const neighbors = (c, d) => (clubLife(c).neighbors = clampN(clubLife(c).neighbors + d));
const supporters = (c, d) => (clubLife(c).supporters = Math.max(0, clubLife(c).supporters + d));

// Beitrag: −1 (Sozialtarif), 0, +1 (erhöht) Euro pro Spieler und Spieltag.
export const feeDelta = (c) => c.clubLife?.fee ?? 0;
export const FEE_NAMES = tr({ '-1': 'gesenkt', 0: 'normal', 1: 'erhöht' }, { '-1': 'reduced', 0: 'normal', 1: 'raised' });
export const neighborText = (v) =>
  v >= 2 ? tr('Nachbarn lieben euch', 'neighbours love you') : v >= 1 ? tr('Nachbarn freundlich', 'neighbours friendly') : v <= -2 ? tr('Nachbarn stinksauer', 'neighbours furious') : v <= -1 ? tr('Nachbarn genervt', 'neighbours annoyed') : tr('Nachbarn neutral', 'neighbours neutral');

// Jede Woche: Förderverein zahlt, der Beitrag wirkt auf die Stimmung, der
// unehrliche Kassenwart greift heimlich in die Kasse.
export function clubLifeWeek(c) {
  const l = clubLife(c);
  if (l.supporters > 0) book(c, tr(`Förderverein (${l.supporters} × 1 €)`, `Supporters' club (${l.supporters} × €1)`), l.supporters);
  if (l.fee > 0) adjustMood(c, -0.01);
  else if (l.fee < 0) adjustMood(c, 0.008);
  const t = l.treasurer;
  if (t && !t.honest && humanClub(c).squad.includes(t.idx) && (c.round + t.idx) % 3 === 0) {
    const x = 4 + ((c.round * 7 + t.idx) % 5);
    l.missing += x;
    c.cash -= x; // fällt erst bei der Kassenprüfung auf
  }
  if (t && !humanClub(c).squad.includes(t.idx)) l.treasurer = null;
}

// Wer sich um die Kasse kümmert – vom bestehenden Vorstands-Ereignis gesetzt.
export function appointTreasurer(c, idx, rng) {
  const job = playerOf(c, idx).profession;
  const trusty = /Bank|Steuer|Buchhalt|Versicherung|Beamt|Verwaltung/.test(job);
  clubLife(c).treasurer = { idx, honest: rng.chance(trusty ? 0.92 : 0.8), since: c.season };
  clubLife(c).missing = 0;
}

export const CLUBLIFE_EVENTS = {
  mitgliederversammlung: {
    weight: 6,
    calendar: (c) => c.round >= 1, // fester Termin im Vereinskalender
    needs: (c) => (c.round >= 1 && c.round <= 3 && !once(c, 'jhv') && !deskOn(c, 'assembly') ? {} : null), // der Präsident hält sie selbst ab (assembly.js)
    text: (c) => tr(`Jahreshauptversammlung im Vereinsheim. Punkt 4 der Tagesordnung: der Beitrag (derzeit ${FEE_NAMES[feeDelta(c)]}). Die Kasse zeigt ${Math.round(c.cash)} €.`, `Annual general meeting at the clubhouse. Item 4 on the agenda: membership fees (currently ${FEE_NAMES[feeDelta(c)]}). The kitty shows €${Math.round(c.cash)}.`),
    options: [
      {
        label: real(tr('Beitrag erhöhen (+1 € pro Spieltag)', 'Raise the fee (+€1 per matchday)'), tr('Beitrag erhöhen (+20 %)', 'Raise the fee (+20 %)')),
        effect: outcome([
          { w: 3, run: (c) => (mark(c, 'jhv'), (clubLife(c).fee = Math.min(1, feeDelta(c) + 1)), adjustMood(c, -0.06), tr('Knappe Mehrheit, lange Gesichter. „Früher hat das Bier 1,50 gekostet."', 'A narrow majority, long faces. "Beer used to cost 1.50."')) },
          { w: 1.5, run: (c) => (mark(c, 'jhv'), (clubLife(c).fee = Math.min(1, feeDelta(c) + 1)), adjustMood(c, -0.02), supporters(c, 1), tr('Angenommen. Opa Heinz tritt aus Solidarität gleich dem Förderverein bei.', 'Passed. Grandpa Heinz joins the supporters\' club in solidarity.')) },
          { w: 1, run: (c) => (mark(c, 'jhv'), adjustMood(c, -0.04), tr('Abgelehnt, 7 zu 5. Der Kassenwart seufzt hörbar.', 'Voted down, 7 to 5. The treasurer sighs audibly.')) },
        ]),
      },
      {
        label: tr('Alles bleibt, wie es ist', 'Leave everything as it is'),
        effect: outcome([
          { w: 3, run: (c) => (mark(c, 'jhv'), adjustMood(c, 0.02), tr('Nach 40 Minuten ist alles durch. Rekord. Danach Schnitzel für alle.', 'Done in 40 minutes. A record. Schnitzel for everyone afterwards.')) },
          { w: 1, run: (c) => (mark(c, 'jhv'), book(c, tr('Antrag: neue Tornetze', 'Motion: new goal nets'), -real(25, 140)), adjustMood(c, 0.04), tr(`Unter „Verschiedenes" wird spontan ein Antrag auf neue Tornetze angenommen. ${real(25, 140)} € weg, aber die Netze sind schön.`, `Under "any other business" a motion for new goal nets passes. €${real(25, 140)} gone, but the nets are lovely.`)) },
        ]),
      },
      {
        label: real(tr('Beitrag senken (−1 €)', 'Cut the fee (−€1)'), tr('Beitrag senken (−20 %)', 'Cut the fee (−20 %)')),
        effect: outcome([
          { w: 3, run: (c) => (mark(c, 'jhv'), (clubLife(c).fee = Math.max(-1, feeDelta(c) - 1)), adjustMood(c, 0.08), tr('Einstimmig! Einer beantragt, dass du öfter Versammlungen leitest.', 'Unanimous! Someone moves that you chair more meetings.')) },
          { w: 1, run: (c) => (mark(c, 'jhv'), (clubLife(c).fee = Math.max(-1, feeDelta(c) - 1)), adjustMood(c, 0.05), tr('Beschlossen. Der Kassenwart schreibt eine sehr lange Mail an den Vorstand.', 'Passed. The treasurer writes a very long e-mail to the committee.')) },
        ]),
      },
    ],
  },

  // Trainingslager je Liga (Nutzerentscheid 2026-10-29): unten Baggersee oder eigener Platz, ab der Bezirksliga die Sportschule
  // des Verbands, ab der Oberliga Belek. Preise je Person und Zuschuss: travel.js.
  trainingslager: {
    weight: 5,
    calendar: () => true,
    needs: (c) => (!CAMPS.on && c.round === 0 && !once(c, 'lager') ? {} : null), // sonst wählt man auf der Startseite (camps.js)
    text: (c) => {
      const lv = c.level ?? 1;
      const offer = (key, name) => {
        const k = travelCost(c, key);
        return tr(`${name}: ${k.per} € je Person, der Verein zahlt ${Math.round(k.share * 100)} % – ${k.people} von ${k.players} wären dabei.`, `${name}: €${k.per} per person, the club pays ${Math.round(k.share * 100)} % – ${k.people} of ${k.players} would come.`);
      };
      if (lv >= 8) return tr('Saisonvorbereitung: Andere Oberligisten fliegen ins Trainingslager. ', 'Pre-season: other clubs at this level fly to a training camp. ') + offer('belek', tr('Belek, sechs Tage mit Flug und Rasenplätzen', 'Belek, six days with flights and grass pitches')) + ' ' + offer('sportschule', tr('Oder die Sportschule des Verbands, zwei Nächte', 'Or the association\'s sports school, two nights'));
      if (lv >= 5) return tr('Saisonvorbereitung: Die Sportschule des Verbands hätte am langen Wochenende noch Zimmer frei – Vollpension, Rasenplatz, Kraftraum. ', 'Pre-season: the association\'s sports school has rooms free on the long weekend – full board, grass pitch, gym. ') + offer('sportschule', tr('Zwei Nächte', 'Two nights'));
      return tr('Saisonvorbereitung: Für eine Sportschule ist die Liga noch zu klein. Am Baggersee wäre am Wochenende Platz für die Zelte – oder ihr bleibt auf dem eigenen Platz.', 'Pre-season: the league is too small for a sports school. There is room for the tents at the lake at the weekend – or you stay on your own pitch.');
    },
    options: [
      { label: (c) => ((c.level ?? 1) >= 8 ? tr('Ab nach Belek', 'Off to Belek') : (c.level ?? 1) >= 5 ? tr('Ab in die Sportschule', 'Off to the sports school') : tr('Wochenende am Baggersee (40 €)', 'A weekend at the lake (€40)')), effect: (c, ctx, rng) => ((c.level ?? 1) >= 8 ? camp(c, 'belek', rng) : (c.level ?? 1) >= 5 ? camp(c, 'sportschule', rng) : lake(c)) },
      { label: (c) => ((c.level ?? 1) >= 8 ? tr('Lieber die Sportschule', 'The sports school instead') : (c.level ?? 1) >= 5 ? tr('Wochenende am Baggersee (40 €)', 'A weekend at the lake (€40)') : tr('Vorbereitung auf dem eigenen Platz', 'Pre-season on your own pitch')), effect: (c, ctx, rng) => ((c.level ?? 1) >= 8 ? camp(c, 'sportschule', rng) : (c.level ?? 1) >= 5 ? lake(c) : home(c)) },
      { label: tr('Kein Trainingslager', 'No training camp'), effect: (c) => home(c) },
    ],
  },


  kassenpruefung: {
    weight: 3,
    calendar: (c) => c.round >= (c.fixtures?.length ?? 10) - 3,
    needs: (c) => {
      const t = c.clubLife?.treasurer;
      return t && c.round >= 5 && !once(c, 'pruefung') && humanClub(c).squad.includes(t.idx) ? { idx: t.idx } : null;
    },
    text: (c, ctx) => tr(`Kassenprüfung. Die zwei Rentner vom Vorstand sitzen mit Lupe über den Belegen von Kassenwart ${first(c, ctx.idx)}.`, `The annual audit. The two pensioners from the committee pore over treasurer ${first(c, ctx.idx)}'s receipts with a magnifying glass.`),
    options: [
      {
        label: tr('Gründlich prüfen lassen', 'Let them audit thoroughly'),
        effect: (c, ctx, rng) => {
          mark(c, 'pruefung');
          const l = clubLife(c);
          if (l.treasurer.honest || l.missing === 0) {
            adjustMood(c, 0.04);
            return tr(`Alles auf den Cent. ${first(c, ctx.idx)} bekommt Applaus und eine Flasche Korn.`, `Correct to the cent. ${first(c, ctx.idx)} gets a round of applause and a bottle of schnapps.`);
          }
          const sum = l.missing;
          return outcome([
            { w: 2, run: () => (book(c, tr('Rückzahlung vom Kassenwart', 'Repayment from the treasurer'), sum), (l.missing = 0), (l.treasurer = null), (c.players[ctx.idx].grumpy = 3), adjustMood(c, -0.05), tr(`Es fehlen ${sum} €. ${first(c, ctx.idx)} zahlt alles zurück, gibt das Amt ab und redet zwei Wochen mit keinem.`, `€${sum} is missing. ${first(c, ctx.idx)} pays it all back, gives up the post and does not speak to anyone for two weeks.`)) },
            { w: 1, run: () => ((l.missing = 0), (l.treasurer = null), adjustMood(c, -0.08), leaveTeam(c, ctx.idx) ? tr(`Es fehlen ${sum} €. ${first(c, ctx.idx)} tritt noch am Abend aus. Das Geld ist weg, der Spieler auch.`, `€${sum} is missing. ${first(c, ctx.idx)} quits that same evening. The money is gone, and so is he.`) : tr(`Es fehlen ${sum} €. ${first(c, ctx.idx)} verspricht, es zurückzuzahlen. Irgendwann.`, `€${sum} is missing. ${first(c, ctx.idx)} promises to pay it back. At some point.`)) },
          ])(c, ctx, rng);
        },
      },
      {
        label: tr('Ach, der macht das schon', 'Oh, he knows what he is doing'),
        effect: (c, ctx) => {
          mark(c, 'pruefung');
          adjustMood(c, 0.02);
          return clubLife(c).treasurer.honest ? tr('Unterschrift drunter, ab zum Bier. Passt schon.', 'Signed off, off to the bar. It will be fine.') : tr(`Unterschrift drunter. ${first(c, ctx.idx)} wirkt sehr erleichtert. Verdächtig erleichtert.`, `Signed off. ${first(c, ctx.idx)} looks very relieved. Suspiciously relieved.`);
        },
      },
    ],
  },

  flohmarkt: {
    weight: 1.2,
    needs: (c) => (!once(c, 'floh') && c.round >= 3 ? {} : null),
    text: () => tr('Der Keller vom Vereinsheim quillt über: alte Trikots von 1994, drei kaputte Tornetze, eine Kiste Wimpel. Der Vorstand will entrümpeln.', 'The clubhouse cellar is overflowing: old shirts from 1994, three broken goal nets, a box of pennants. The committee wants a clear-out.'),
    options: [
      { label: tr('Flohmarkt mit Kuchenstand', 'Flea market with a cake stall'), effect: outcome([
        { w: 3, run: (c) => (mark(c, 'floh'), adjustEnergy(c, -2), book(c, tr('Vereinsflohmarkt', 'Club flea market'), 65), neighbors(c, 1), supporters(c, 1), tr('Die Trikots von 1994 sind plötzlich „Retro" und gehen für 8 € das Stück weg. 65 € in der Kasse.', 'The 1994 shirts are suddenly "retro" and go for €8 each. €65 in the kitty.')) },
        { w: 1, run: (c) => (mark(c, 'floh'), adjustEnergy(c, -2), book(c, tr('Vereinsflohmarkt', 'Club flea market'), 20), tr('Viel Kuchen verkauft, wenig Wimpel. 20 € und ein voller Bauch.', 'Lots of cake sold, few pennants. €20 and a full stomach.')) },
      ]) },
      { label: tr('Alles an einen Händler verkaufen', 'Sell the lot to a dealer'), effect: (c) => (mark(c, 'floh'), book(c, tr('Kellerinhalt an Händler', 'Cellar contents to a dealer'), 25), adjustMood(c, -0.02), tr('25 € für alles. Einer entdeckt später sein altes Meistertrikot bei eBay – für 60 €.', '€25 for the lot. Someone later spots his old title-winning shirt on eBay – for €60.')) },
      { label: tr('Behalten – das ist Vereinsgeschichte!', 'Keep it – this is club history!'), effect: (c) => (mark(c, 'floh'), adjustMood(c, 0.03), chronicleOnce(c, tr('Die alten Wimpel hängen jetzt im Vereinsheim.', 'The old pennants now hang in the clubhouse.'), 'fundstueck'), tr('Die Wimpel kommen an die Wand. Opa Heinz erzählt zu jedem eine Geschichte.', 'The pennants go up on the wall. Grandpa Heinz has a story for each one.')) },
    ],
  },

  nachbarn: {
    weight: 1.6,
    needs: (c) => (!once(c, 'nachbarn') && (hasFacility(c, 'flutlicht') || hasFacility(c, 'grill') || hasFacility(c, 'tribuene') || (c.clubLife?.neighbors ?? 0) < 0) ? {} : null),
    text: () => tr('Frau Köhler aus Nummer 12 klingelt: Das Gegröle nach dem Training, das Licht, die Autos auf dem Gehweg. „So geht das nicht weiter."', 'Mrs Köhler from number 12 rings the bell: the shouting after training, the lights, the cars on the pavement. "This cannot go on."'),
    options: [
      { label: tr('Mit einer Kiste Bier vorbeigehen (15 €)', 'Drop round with a crate of beer (€15)'), effect: outcome([
        { w: 3, run: (c) => (mark(c, 'nachbarn'), book(c, tr('Friedensangebot an die Nachbarn', 'Peace offering to the neighbours'), -15), neighbors(c, 2), tr('Herr Köhler trinkt Bier. Frau Köhler nicht, lächelt aber. Frieden.', 'Mr Köhler drinks beer. Mrs Köhler does not, but smiles. Peace.')) },
        { w: 1, run: (c) => (mark(c, 'nachbarn'), book(c, tr('Friedensangebot an die Nachbarn', 'Peace offering to the neighbours'), -15), neighbors(c, 1), supporters(c, 1), tr('Herr Köhler war früher Libero. Er tritt dem Förderverein bei.', 'Mr Köhler used to be a sweeper. He joins the supporters\' club.')) },
      ]) },
      { label: tr('Nachbarn zum Heimspiel einladen', 'Invite the neighbours to a home game'), effect: outcome([
        { w: 2, run: (c) => (mark(c, 'nachbarn'), neighbors(c, 1), adjustMood(c, 0.02), tr('Sie kommen tatsächlich, mit Klappstühlen. Nach dem 1:0 klatscht sogar Frau Köhler.', 'They actually come, with folding chairs. After the 1-0 even Mrs Köhler claps.')) },
        { w: 1, run: (c) => (mark(c, 'nachbarn'), neighbors(c, -1), tr('Sie kommen, bekommen einen Ball an den Kopf und gehen wieder.', 'They come, get hit by a ball and leave again.')) },
      ]) },
      { label: tr('Ignorieren, das ist ein Sportplatz', 'Ignore it, this is a sports ground'), effect: (c) => (mark(c, 'nachbarn'), neighbors(c, -1), adjustMood(c, 0.02), tr('Die Jungs finden die Haltung gut. Frau Köhler schreibt sich Kennzeichen auf.', 'The lads like the attitude. Mrs Köhler writes down number plates.')) },
    ],
  },

  ordnungsamt: {
    weight: 4,
    needs: (c) => ((c.clubLife?.neighbors ?? 0) <= -2 && !once(c, 'amt') ? {} : null),
    text: () => tr('Post vom Ordnungsamt: mehrere Beschwerden wegen Lärm und Falschparkern. Man bittet um eine Stellungnahme – oder 80 € Verwarnungsgeld.', 'A letter from the council: several complaints about noise and parking. They request a statement – or an €80 fine.'),
    options: [
      { label: tr('Zahlen und Ruhe haben (80 €)', 'Pay and be done with it (€80)'), effect: (c) => (mark(c, 'amt'), book(c, tr('Verwarnungsgeld Ordnungsamt', 'Council fine'), -80), neighbors(c, 1), tr('Bezahlt. Ab sofort Training nur bis 21 Uhr, sagt der Vorstand.', 'Paid. From now on training ends at 9pm, says the committee.')) },
      { label: tr('Stellungnahme schreiben und Ruhezeiten einführen', 'Write a statement and bring in quiet hours'), effect: outcome([
        { w: 2, run: (c) => (mark(c, 'amt'), neighbors(c, 2), adjustMood(c, -0.03), tr('Ruhezeiten, Parkordnung, Schild am Tor. Das Amt stellt ein. Die Jungs maulen.', 'Quiet hours, parking rules, a sign on the gate. The council drops it. The lads grumble.')) },
        { w: 1, run: (c) => (mark(c, 'amt'), book(c, tr('Verwarnungsgeld Ordnungsamt', 'Council fine'), -40), neighbors(c, 1), tr('Das Amt halbiert das Verwarnungsgeld. Immerhin.', 'The council halves the fine. Better than nothing.')) },
      ]) },
    ],
  },

  flutlicht_strom: {
    weight: 1.5,
    needs: (c) => (hasFacility(c, 'flutlicht') && !once(c, 'strom') && c.round >= 3 ? {} : null),
    text: () => tr('Die Stromabrechnung ist da. Das Flutlicht hat mehr gezogen als gedacht: 120 € Nachzahlung.', 'The electricity bill has arrived. The floodlights used more than expected: €120 extra to pay.'),
    options: [
      { label: tr('Aus der Kasse zahlen', 'Pay from the kitty'), effect: (c) => (mark(c, 'strom'), book(c, tr('Stromnachzahlung Flutlicht', 'Floodlight electricity bill'), -120), tr('Bezahlt. Der Kassenwart dreht ab jetzt nach dem Training persönlich das Licht aus.', 'Paid. From now on the treasurer switches the lights off personally after training.')) },
      { label: tr('Umlage: jeder legt 10 € drauf', 'Everyone chips in €10'), effect: outcome([
        { w: 2, run: (c) => (mark(c, 'strom'), book(c, tr('Umlage Flutlicht', 'Floodlight levy'), -120 + squad(c).length * 10), adjustMood(c, -0.06), tr('Gezahlt wird, gemault auch. „Dann spielen wir halt im Dunkeln."', 'They pay, and they moan. "Then we will just play in the dark."')) },
        { w: 1, run: (c, ctx, rng) => { mark(c, 'strom'); book(c, tr('Umlage Flutlicht', 'Floodlight levy'), -120 + (squad(c).length - 2) * 10); const s = rng.pick(squad(c)); c.players[s].grumpy = 2; adjustMood(c, -0.05); return tr(`Zwei zahlen nicht. ${first(c, s)} hält einen Vortrag über Energiepreise.`, `Two do not pay. ${first(c, s)} gives a lecture on energy prices.`); } },
      ]) },
      { label: tr('Einen Sponsor fragen', 'Ask a sponsor'), effect: (c) => {
        mark(c, 'strom');
        const s = (c.sponsors ?? []).slice().sort((a, b) => (b.rel ?? 50) - (a.rel ?? 50))[0];
        if (!s) return (book(c, tr('Stromnachzahlung Flutlicht', 'Floodlight electricity bill'), -120), tr('Kein Sponsor da, den man fragen könnte. Die Kasse zahlt.', 'No sponsor to ask. The kitty pays.'));
        if ((s.rel ?? 50) >= 55) return (adjustRel(s, -6), tr(`${s.name} übernimmt die Rechnung. „Aber dann hängt unser Banner auch am Mast."`, `${s.name} covers the bill. "But then our banner goes on the mast."`));
        return (adjustRel(s, -10), book(c, tr('Stromnachzahlung Flutlicht', 'Floodlight electricity bill'), -60), tr(`${s.name} gibt die Hälfte – und ist hörbar genervt.`, `${s.name} pays half – and is audibly annoyed.`));
      } },
    ],
  },

  // Flutlicht fällt aus (ROADMAP 11.18 Punkt 13, Spieltag als Erlebnis). Kosten des Elektrikers: Spielwert.
  flutlicht_ausfall: {
    weight: 1.2,
    needs: (c) => (hasFacility(c, 'flutlicht') && !once(c, 'lichtaus') && c.round >= 2 && squad(c).length >= 3 ? {} : null),
    text: () => tr('Donnerstag, Abschlusstraining. Ein Knall, dann ist die halbe Wiese dunkel: Ein Flutlichtmast ist ausgefallen. Sonntag ist Heimspiel.', 'Thursday, final training session. A bang, then half the pitch goes dark: one floodlight mast has failed. Home game on Sunday.'),
    options: [
      { label: tr('Den Elektriker rufen (150 €)', 'Call the electrician (€150)'), effect: (c) => (mark(c, 'lichtaus'), book(c, tr('Elektriker Flutlicht', 'Electrician, floodlights'), -150), tr('Freitag früh steht der Elektriker am Mast: ein durchgeschmortes Kabel. Sonntag brennt wieder alles.', 'First thing Friday the electrician is up the mast: a burnt-out cable. By Sunday everything is lit again.')) },
      {
        label: tr('Einer aus der Mannschaft soll es richten', 'Let someone from the team fix it'),
        effect: (c, ctx, rng) => {
          mark(c, 'lichtaus');
          const pro = squad(c).find((i) => /Elektriker/.test(playerOf(c, i).profession ?? ''));
          if (pro != null) {
            adjustMood(c, 0.03);
            return tr(`${first(c, pro)} ist Elektriker, holt den Werkzeugkasten aus dem Kofferraum und hat den Mast in einer halben Stunde wieder an. Die Jungs applaudieren.`, `${first(c, pro)} is an electrician, fetches his toolbox from the boot and has the mast back on in half an hour. The lads applaud.`);
          }
          if (rng.chance(0.4)) return adjustMood(c, 0.02), tr('Keiner vom Fach, aber einer hat ein Video gesehen. Sicherung raus, Sicherung rein – und es ist wieder hell. Glück gehabt.', 'Nobody qualified, but someone has watched a video. Fuse out, fuse in – and the lights are back. Lucky.');
          book(c, tr('Elektriker Flutlicht (Notdienst)', 'Electrician, floodlights (emergency call-out)'), -220);
          adjustMood(c, -0.02);
          return tr('Zwei Stunden Gefummel im Dunkeln, dann fliegt noch eine Sicherung. Am Ende kommt doch der Notdienst – teurer als vorher.', 'Two hours of fiddling in the dark, then another fuse blows. In the end the emergency electrician comes anyway – dearer than before.');
        },
      },
      // Lässt man ihn aus, liegt am Sonntag eine Hälfte des Platzes im Halbdunkel (Anstoß am Abend, career.js prepareMatch → match.mastOut,
      // render/MatchView.js mastShade) – nur beim Heimspiel dieser Woche.
      { label: tr('Im Halbdunkel weitertrainieren', 'Carry on training in the half-light'), effect: (c) => (mark(c, 'lichtaus'), ((c.flags ??= {}).mastOut = `${c.season}:${c.round}`), adjustMood(c, -0.04), tr('Die Hälfte der Pässe landet im Gebüsch, einer läuft gegen den Torpfosten. Am Sonntag ist der Mast immer noch aus – Anstoß ist am Abend, eine Hälfte des Platzes bleibt im Halbdunkel.', 'Half the passes end up in the bushes, someone runs into a goalpost. On Sunday the mast is still dark – kick-off is in the evening, and half the pitch stays in the half-light.')) },
    ],
  },

  foerderverein: {
    weight: 1.4,
    needs: (c) => ((c.clubLife?.supporters ?? 0) < 12 && c.round >= 3 && !once(c, 'werben') ? {} : null),
    text: (c) => tr(`Der Förderverein hat ${clubLife(c).supporters} Mitglieder. Jedes zahlt 1 € pro Woche. Der zweite Vorsitzende will werben.`, `The supporters' club has ${clubLife(c).supporters} members. Each pays €1 a week. The vice-chairman wants to recruit.`),
    options: [
      { label: tr('Flyer drucken und verteilen (10 €)', 'Print and hand out flyers (€10)'), effect: outcome([
        { w: 3, run: (c) => (mark(c, 'werben'), book(c, tr('Flyer Förderverein', 'Supporters\' club flyers'), -10), supporters(c, 3), tr('Drei neue Fördermitglieder, darunter der Bäcker von gegenüber.', 'Three new supporters, including the baker across the road.')) },
        { w: 1, run: (c) => (mark(c, 'werben'), book(c, tr('Flyer Förderverein', 'Supporters\' club flyers'), -10), supporters(c, 1), tr('Ein neues Mitglied. Die restlichen Flyer liegen im Kofferraum.', 'One new member. The rest of the flyers are in the boot.')) },
      ]) },
      { label: tr('Tag der offenen Tür', 'Open day'), effect: outcome([
        { w: 2, run: (c) => (mark(c, 'werben'), adjustEnergy(c, -4), supporters(c, 5), adjustMood(c, 0.04), neighbors(c, 1), tr('Kinderschminken, Torwandschießen, Kaffee und Kuchen. Fünf neue Fördermitglieder.', 'Face painting, a shooting wall, coffee and cake. Five new supporters.')) },
        { w: 1, run: (c) => (mark(c, 'werben'), adjustEnergy(c, -4), supporters(c, 2), tr('Es kommen hauptsächlich Eltern der A-Jugend. Zwei treten trotzdem bei.', 'Mostly U19 parents turn up. Two join anyway.')) },
      ]) },
      { label: tr('Kein Stress, lass mal', 'No stress, leave it'), effect: (c) => (mark(c, 'werben'), tr('Der zweite Vorsitzende nickt enttäuscht.', 'The vice-chairman nods, disappointed.')) },
    ],
  },

  putzdienst: {
    weight: 1.2,
    needs: (c) => (c.round >= 2 && !once(c, 'putz') ? {} : null),
    text: () => tr('Die Kabine sieht aus wie nach einem Abstiegskampf: Schlammsocken, leere Flaschen, ein Schienbeinschoner unbekannter Herkunft.', 'The dressing room looks like the aftermath of a relegation battle: muddy socks, empty bottles, a shin pad of unknown origin.'),
    options: [
      { label: tr('Putzplan mit Namen aushängen', 'Put up a cleaning rota with names'), effect: outcome([
        { w: 3, run: (c) => (mark(c, 'putz'), adjustMood(c, -0.02), tr('Es funktioniert. Meistens. Einer tauscht grundsätzlich.', 'It works. Mostly. One of them always swaps.')) },
        { w: 1, run: (c, ctx, rng) => { mark(c, 'putz'); const s = rng.pick(squad(c)); c.players[s].grumpy = 1; return tr(`${first(c, s)} fühlt sich bloßgestellt: „Ich war letzte Woche gar nicht da!"`, `${first(c, s)} feels called out: "I was not even there last week!"`); } },
      ]) },
      { label: tr('Wer Dreck macht, zahlt 2 € in die Kasse', 'Whoever makes a mess pays €2 into the kitty'), effect: (c) => (mark(c, 'putz'), book(c, tr('Kabinenstrafen', 'Dressing room fines'), 16), adjustMood(c, -0.01), tr('Nach einer Woche sind 16 € drin und die Kabine ist sauber. Kapitalismus.', 'After a week there is €16 in the tin and the room is clean. Capitalism.')) },
      { label: tr('Selbst putzen, mit gutem Beispiel voran', 'Clean it yourself, lead by example'), effect: (c) => (mark(c, 'putz'), adjustEnergy(c, -3), adjustMood(c, 0.05), tr('Du schrubbst zwei Stunden. Die Jungs sind beeindruckt und ein bisschen beschämt.', 'You scrub for two hours. The lads are impressed and a little ashamed.')) },
    ],
  },

  einbruch: {
    weight: 0.5,
    needs: (c) => (c.round >= 3 && !once(c, 'einbruch') ? {} : null),
    text: () => tr('Einbruch im Vereinsheim! Weg sind: zwölf Bälle, die Musikbox und – warum auch immer – die Eckfahnen.', 'Break-in at the clubhouse! Gone: twelve balls, the speaker and – for whatever reason – the corner flags.'),
    options: [
      { label: tr('Versicherung anrufen', 'Call the insurance'), effect: outcome([
        { w: 2, run: (c) => (mark(c, 'einbruch'), book(c, tr('Einbruch: Selbstbeteiligung', 'Break-in: excess'), -25), tr('Die Versicherung zahlt, bis auf 25 € Selbstbeteiligung. Und drei Formulare.', 'The insurance pays, apart from a €25 excess. And three forms.')) },
        { w: 1, run: (c) => (mark(c, 'einbruch'), book(c, tr('Einbruch: Ersatz', 'Break-in: replacements'), -90), tr('Die Police ist seit 2009 abgelaufen. Hat keiner gemerkt. 90 € für Ersatz.', 'The policy expired in 2009. Nobody noticed. €90 for replacements.')) },
      ]) },
      { label: tr('Spendenaufruf in der Nachbarschaft', 'Appeal for donations in the neighbourhood'), effect: outcome([
        { w: (c) => 2 + Math.max(0, clubLife(c).neighbors), run: (c) => (mark(c, 'einbruch'), book(c, tr('Spenden nach dem Einbruch', 'Donations after the break-in'), 40), supporters(c, 2), adjustMood(c, 0.05), tr('Die Nachbarschaft hält zusammen: Bälle, 40 € und zwei neue Fördermitglieder.', 'The neighbourhood pulls together: balls, €40 and two new supporters.')) },
        { w: (c) => 1 + Math.max(0, -clubLife(c).neighbors), run: (c) => (mark(c, 'einbruch'), book(c, tr('Einbruch: Ersatz', 'Break-in: replacements'), -60), tr('Frau Köhler kommentiert unter dem Aufruf: „Vielleicht war es ja ein Fan." Kaum Spenden.', 'Mrs Köhler comments under the appeal: "Maybe it was a fan." Hardly any donations.')) },
      ]) },
    ],
  },

  zapfanlage: {
    weight: 1,
    needs: (c) => ((hasFacility(c, 'grill') || c.staff?.wirt) && !once(c, 'zapf') ? {} : null),
    text: (c) => tr(`Die Zapfanlage streikt. ${c.staff?.wirt ? `${c.staff.wirt.name.split(' ')[0]} hinter der Theke ist ratlos.` : 'Hinter der Theke herrscht Ratlosigkeit.'} Heimspiel am Sonntag.`, `The beer tap has packed up. ${c.staff?.wirt ? `${c.staff.wirt.name.split(' ')[0]} behind the bar is at a loss.` : 'Nobody behind the bar knows what to do.'} Home game on Sunday.`),
    options: [
      { label: tr(`Fachfirma rufen (${real(90, 250)} €)`, `Call a technician (€${real(90, 250)})`), effect: (c) => (mark(c, 'zapf'), book(c, tr('Reparatur Zapfanlage', 'Beer tap repair'), -real(90, 250)), tr('Läuft wieder. Der Techniker bleibt zum Probetrinken.', 'Working again. The technician stays for a test pint.')) },
      { label: tr('Selbst reparieren', 'Fix it yourselves'), effect: outcome([
        { w: 2, run: (c, ctx, rng) => { mark(c, 'zapf'); const s = rng.pick(squad(c)); adjustMood(c, 0.04); return tr(`${first(c, s)} ist Hobbyschrauber. Nach einer Stunde zapft es wieder. Held der Woche.`, `${first(c, s)} is a keen tinkerer. An hour later it is pouring again. Hero of the week.`); } },
        { w: 1, run: (c) => (mark(c, 'zapf'), book(c, tr('Reparatur Zapfanlage (nach Selbstversuch)', 'Beer tap repair (after DIY attempt)'), -140), tr('Nach dem Selbstversuch steht die Theke unter Wasser. Die Fachfirma wird teurer.', 'After the DIY attempt the bar is flooded. The technician costs more now.')) },
      ]) },
      { label: tr('Sonntag gibt es Flaschenbier', 'Bottled beer on Sunday'), effect: (c) => (mark(c, 'zapf'), adjustMood(c, -0.03), tr('Flaschenbier. Die Alten am Zaun reden von einem Kulturverlust.', 'Bottled beer. The old boys at the fence speak of a cultural loss.')) },
    ],
  },

  weihnachtsfeier: {
    weight: 5,
    calendar: () => true,
    needs: (c) => {
      const half = Math.floor((c.fixtures?.length ?? 10) / 2);
      return c.round >= half - 1 && c.round <= half && !once(c, 'xmas') ? {} : null;
    },
    text: () => tr('Weihnachtsfeier steht an. Wichteln mit 5-€-Grenze ist gesetzt. Aber wo?', 'The Christmas party is coming up. Secret Santa with a €5 limit is a given. But where?'),
    options: [
      { label: tr('Im Vereinsheim mit Buffet (40 €)', 'At the clubhouse with a buffet (€40)'), effect: outcome([
        { w: 3, run: (c) => (mark(c, 'xmas'), book(c, tr('Weihnachtsfeier', 'Christmas party'), -40), adjustMood(c, 0.1), tr('Kartoffelsalat in fünf Varianten. Einer wichtelt ein Trikot des Derby-Rivalen. Großes Gelächter.', 'Potato salad in five varieties. Someone gives a shirt of the derby rivals as Secret Santa. Much laughter.')) },
        { w: 1, run: (c, ctx, rng) => { mark(c, 'xmas'); book(c, tr('Weihnachtsfeier', 'Christmas party'), -40); const s = rng.pick(squad(c)); adjustForm(c, s, -0.3); adjustMood(c, 0.08); return tr(`Schöner Abend. ${first(c, s)} verträgt den Glühwein nicht und verschläft das nächste Training.`, `Lovely evening. ${first(c, s)} cannot handle the mulled wine and oversleeps the next training session.`); } },
      ]) },
      { label: tr('Bowling mit allen (60 €)', 'Bowling with everyone (€60)'), effect: (c) => (mark(c, 'xmas'), book(c, tr('Weihnachtsfeier: Bowling', 'Christmas party: bowling'), -60), adjustMood(c, 0.12), tr('Der Torwart ist auch beim Bowling nicht zu schlagen. Die Stimmung ist bestens.', 'The keeper is unbeatable at bowling too. Spirits are high.')) },
      { label: tr('Ausfallen lassen', 'Skip it'), effect: (c) => (mark(c, 'xmas'), adjustMood(c, -0.08), tr('Keine Weihnachtsfeier. Im Chat werden traurige Tannenbaum-Emojis gepostet.', 'No Christmas party. Sad Christmas tree emojis appear in the chat.')) },
    ],
  },

  ehrung: {
    weight: 1.5,
    needs: (c) => {
      const honored = new Set(c.clubLife?.honored ?? []);
      const a = (c.alumni ?? []).find((x) => x.idx != null && !honored.has(x.idx) && (x.apps ?? 0) >= 30 && c.season > x.season);
      return a ? { idx: a.idx, name: a.name, apps: a.apps } : null;
    },
    text: (c, ctx) => tr(`${ctx.name} hat ${ctx.apps} Spiele für den Verein gemacht und steht seit dem Abschied jeden Sonntag am Zaun. Der Vorstand schlägt eine Ehrung vor.`, `${ctx.name} played ${ctx.apps} games for the club and has stood at the fence every Sunday since retiring. The committee suggests honouring him.`),
    options: [
      { label: tr('Ehrennadel und Foto an die Wand (10 €)', 'Badge of honour and a photo on the wall (€10)'), effect: (c, ctx) => {
        clubLife(c).honored = [...(clubLife(c).honored ?? []), ctx.idx];
        book(c, tr(`Ehrung ${ctx.name}`, `Honouring ${ctx.name}`), -10);
        supporters(c, 1);
        adjustMood(c, 0.06);
        chronicle(c, tr(`${ctx.name} erhält die Ehrennadel des Vereins.`, `${ctx.name} receives the club's badge of honour.`), 'ehrennadel', { [`p${ctx.idx}`]: ctx.name });
        return tr(`Beim Heimspiel gibt es Applaus. ${ctx.name.split(' ')[0]} hat Tränen in den Augen und tritt dem Förderverein bei.`, `Applause at the home game. ${ctx.name.split(' ')[0]} has tears in his eyes and joins the supporters' club.`);
      } },
      { label: tr('Später mal', 'Maybe later'), effect: (c, ctx) => ((clubLife(c).honored = [...(clubLife(c).honored ?? []), ctx.idx]), tr('Wird vertagt. Er steht trotzdem jeden Sonntag am Zaun.', 'Postponed. He still stands at the fence every Sunday.')) },
    ],
  },
};
