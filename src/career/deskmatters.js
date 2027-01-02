// Was auf dem Schreibtisch des Präsidenten landet (ROADMAP 84 a): Platz, Jugend, Nachbarn, Verband, Kabine, dazu drei Themen nur für
// Profivereine. Jedes Anliegen hat zwei oder drei Wege und eine Folge, wenn es liegen bleibt.
//
// QUELLEN für die Themen: Vorsitzende reiner Fußballvereine geben 40,4 Stunden Arbeit im Monat für ihr Amt an (Sportentwicklungsbericht,
// zitiert bei drweb.de/ehrenamt-fussball-wert-lohnsumme); 6,5 Stunden je Woche gehen für Bürokratie drauf (dfb.de, FAQ Ehrenamt); Trainer
// zu finden und zu halten nennen 83 % als größte sportliche Aufgabe (dfb.de, Amateurfußball-Barometer).
// Was etwas kostet, steht in deskprices.js; alle Wirkungen sind Spielwerte.
import { tr } from '../core/i18n.js';
import { clampN, clubLife } from './clublife.js';
import { humanClub, playerOf } from './career.js';
import { balanceTill } from './debt.js';
import { deskOn } from './desk.js';
import { chainMatters } from './deskchains.js';
import { leagueMatters } from './deskleagues.js';
import { moreMatters } from './deskmore.js';
import { euros } from './deskprices.js';
import { storyMatters } from './deskstories.js';
import { adjustMood } from './events.js';
import { book, OPS_COST } from './finances.js';
import { outcome } from './outcomes.js';
import { hasGround, landState, platz } from './platz.js';
import { board, weight } from './pressure.js';
import { SALARY_BASE } from './president.js';
import { adjustRel } from './sponsors.js';
import { predecessor } from './succession.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Betrag in Euro: ein Schlüssel aus deskprices.js oder eine Zahl von „Einheiten“ für laufende Kosten wie im Haushaltsplan. Eine Einheit
// ist ein üblicher Trainer-Wochenlohn der Liga (president.js); in der 2. und 1. Liga sind die Umsätze so viel größer als der Trainerlohn,
// dass ein Teil des Spielbetriebs zählt (share, finances.js OPS_COST).
const unit = (c, share) => {
  const level = clamp(c.level ?? 1, 1, 12);
  return Math.max(SALARY_BASE[level], share * OPS_COST[level]);
};
// Beträge auf glatte Zahlen: 12 → 12, 137 → 140, 4 812 → 4 800.
export function price(c, k, share = 0.02) {
  if (typeof k === 'string') return euros(k, c.level ?? 1);
  const v = k * unit(c, share);
  const step = v < 50 ? 1 : v < 500 ? 5 : 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.max(1, Math.round(v / step) * step);
}
export const pay = (c, text, k) => (book(c, text, -price(c, k)), balanceTill(c));
export const earn = (c, text, k) => book(c, text, price(c, k));
export const neighbors = (c, d) => (clubLife(c).neighbors = clampN(clubLife(c).neighbors + d));
export const supporters = (c, d) => (clubLife(c).supporters = Math.max(0, clubLife(c).supporters + d));
export const ground = (c, d) => hasGround(c) && (platz(c).cond = clamp(platz(c).cond + d, 0, 1));
// Rückhalt bei den Mitgliedern (pressure.js). In der untersten Liga gibt es keinen Druck, dort zählt nur die Stimmung.
export const backing = (c, d) => (weight(c) ? (board(c).trust = clamp(board(c).trust + d, 0, 100)) : null);
export const happy = (c, d) => c.hired && (c.hired.happy = clamp(c.hired.happy + d, 0, 100));
// Wirkung auf die Entwicklung der Spieler bis zum Saisonende, gesammelt auf einem Konto (desk.js growthOf).
export function grow(c, key, d) {
  const g = (c.desk.growth ??= { youth: 0, team: 0 });
  g[key] = clamp(g[key] + d, -0.2, 0.2);
}
// Einzelne Entscheidungen: In langen Saisons kommen mehr davon, also zählt jede weniger (gemessen an zwölf Spieltagen). Fortschritt
// braucht länger als Rückschritt.
const once = (c, key, d) => grow(c, key, d * Math.min(1, 12 / Math.max(1, c.fixtures?.length ?? 12)) * (d > 0 ? 0.5 : 1));
export const youth = (c, d) => once(c, 'youth', d);
export const team = (c, d) => once(c, 'team', d);

const first = (c, idx) => playerOf(c, idx).name.split(' ')[0];
const pair = (c, rng) => {
  const list = [...humanClub(c).squad];
  if (list.length < 6) return null;
  const a = rng.pick(list);
  return { a, b: rng.pick(list.filter((i) => i !== a)) };
};
const elder = (x) => x.name ?? tr('Dein Vorgänger', 'Your predecessor');
const both = (c, x) => [first(c, x.a), first(c, x.b)];
const amateur = { to: 8 };
const ok = () => ({});
// Damit ist so viele Saisons Ruhe (desk.js roll). Optionen mit lasts machen das beim Kauf von selbst.
export const rest = (c, id, seasons) => (c.desk.seen[id] = ((c.season ?? 1) + seasons) * 100);

export const AREAS = {
  platz: tr('Platz', 'Pitch'),
  jugend: tr('Jugend', 'Youth'),
  nachbarn: tr('Nachbarn', 'Neighbours'),
  verband: tr('Verband', 'Association'),
  kabine: tr('Kabine', 'Dressing room'),
};

export const MATTERS = {
  maeher: {
    area: 'platz', ...amateur, needs: (c) => (hasGround(c) ? {} : null),
    title: tr('Der Rasenmäher ist hin', 'The mower has had it'),
    text: () => tr('Der alte Aufsitzmäher hat mitten auf der Mittellinie aufgegeben. Es riecht nach Öl und nach Geld.', 'The old ride-on mower gave up right on the halfway line. It smells of oil and of money.'),
    options: [
      { label: tr('Einen neuen kaufen', 'Buy a new one'), cost: 'maeherNeu', lasts: 4, run: (c) => (ground(c, 0.15), tr('Der Neue schnurrt. Der Platz sieht aus wie im Prospekt, und das für Jahre.', 'The new one purrs. The pitch looks like a brochure, and will for years.')) },
      { label: tr('Einen gebrauchten kaufen', 'Buy a used one'), cost: 'maeherAlt', lasts: 2, run: (c) => (ground(c, 0.1), tr('Zehn Jahre alt, ein Vorbesitzer, Garage. Er mäht, und er mäht gerade.', 'Ten years old, one owner, garaged. It mows, and it mows straight.')) },
      { label: tr('Selbst schrauben', 'Fix it yourselves'), cost: 'maeherTeile', run: outcome([
        { w: 5, run: (c) => (ground(c, 0.05), tr('Drei Mann, zwei Kisten, ein Keilriemen: Er läuft wieder.', 'Three men, two crates, one fan belt: it runs again.')) },
        { w: 5, run: (c) => (ground(c, -0.08), tr('Eine Schraube blieb übrig. Der Mäher jetzt auch.', 'One screw was left over. So is the mower now.')) },
      ]) },
      { label: tr('Schafe vom Nachbarhof ausleihen', 'Borrow sheep from the farm next door'), run: outcome([
        { w: 4, run: (c) => (ground(c, 0.03), neighbors(c, 1), tr('Zwölf Schafe, kein Tropfen Benzin. Die halbe Straße kommt zum Gucken.', 'Twelve sheep, no petrol. Half the street comes to watch.')) },
        { w: 6, run: (c) => (ground(c, -0.07), tr('Die Schafe haben den Elfmeterpunkt gefressen. Und die Eckfahne.', 'The sheep ate the penalty spot. And the corner flag.')) },
      ]) },
    ],
    ignore: (c) => (ground(c, -0.12), tr('Der Mäher steht noch immer auf der Mittellinie, das Gras steht knöchelhoch.', 'The mower is still on the halfway line and the grass is ankle-deep.')),
  },
  wildschweine: {
    area: 'platz', ...amateur, needs: (c) => (hasGround(c) ? {} : null),
    title: tr('Wildschweine im Strafraum', 'Wild boar in the box'),
    text: () => tr('Heute früh war der Strafraum umgepflügt. Die Spuren führen zum Wald und wieder zurück.', 'This morning the penalty area had been ploughed up. The tracks lead to the woods and back again.'),
    options: [
      { label: tr('Einen Elektrozaun ziehen', 'Put up an electric fence'), cost: 'zaun', lasts: 2, run: (c) => (ground(c, 0.02), tr('Der Zaun steht. Die Schweine schauen jetzt von draußen zu, wie zahlende Gäste.', 'The fence is up. The boar now watch from outside, like paying guests.')) },
      { label: tr('Nachtwache mit den Fans', 'Night watch with the fans'), run: outcome([
        { w: 5, run: (c) => (supporters(c, 1), tr('Thermoskanne, Taschenlampe, Trommel. Seitdem ist Ruhe.', 'Flask, torch, drum. It has been quiet ever since.')) },
        { w: 5, run: (c) => (ground(c, -0.1), tr('Alle eingeschlafen. Die Schweine nicht.', 'Everyone fell asleep. The boar did not.')) },
      ]) },
      { label: tr('Den Jagdpächter anrufen', 'Ring the gamekeeper'), cost: 'jaeger', run: outcome([
        { w: 7, run: () => tr('Der Jagdpächter kennt die Rotte beim Namen und stellt Vergrämungsmittel auf. Es stinkt, aber es hilft.', 'The gamekeeper knows the herd by name and puts out repellent. It stinks, but it works.') },
        { w: 3, run: (c) => (neighbors(c, -1), tr('Es knallt um drei Uhr nachts. Zweimal. Die Nachbarn sind wach, die Schweine weg.', 'There is a bang at three in the morning. Twice. The neighbours are awake, the boar are gone.')) },
      ]) },
    ],
    ignore: (c) => (ground(c, -0.15), tr('Die Wildschweine waren wieder da. Diesmal in beiden Strafräumen.', 'The boar were back. In both penalty areas this time.')),
  },
  platzzeiten: {
    area: 'platz', to: 8, needs: (c) => (hasGround(c) && landState(c) === 'pacht' ? {} : null),
    title: tr('Die Stadt will Platzzeiten streichen', 'The council wants to cut pitch time'),
    text: () => tr('Brief vom Sportamt: Der Donnerstag soll an die neue Bogensport-Abteilung gehen. „Wir bitten um Ihr Verständnis.“', 'Letter from the council: Thursdays are to go to the new archery section. "We ask for your understanding."'),
    options: [
      { label: tr('Hinfahren und verhandeln', 'Go there and negotiate'), run: outcome([
        { w: 6, run: (c) => (backing(c, 2), tr('Zwei Stunden, drei Kaffee: Der Donnerstag bleibt. Die Bogenschützen gehen in die Halle.', 'Two hours, three coffees: Thursdays stay. The archers go to the sports hall.')) },
        { w: 4, run: (c) => (team(c, -0.02), tr('Kompromiss: Jeder zweite Donnerstag fällt aus.', 'Compromise: every other Thursday is off.')) },
      ]) },
      { label: tr('Platzzeit bezahlen', 'Pay for the slot'), cost: 'platzzeit', run: () => tr('Gegen Gebühr geht alles. Der Donnerstag bleibt, bis zur Winterpause.', 'Anything goes for a fee. Thursdays stay, until the winter break.') },
      { label: tr('Mit den Bogenschützen teilen', 'Share with the archers'), run: (c) => (team(c, -0.015), supporters(c, 1), tr('Halber Platz, volle Aufmerksamkeit. Zwei Bogenschützen treten dem Förderverein bei.', 'Half a pitch, full attention. Two archers join the supporters\' club.')) },
    ],
    ignore: (c) => (team(c, -0.04), tr('Der Donnerstag ist weg. Auf dem Platz stehen jetzt Zielscheiben.', 'Thursdays are gone. There are targets on the pitch now.')),
  },
  duschen: {
    area: 'platz', needs: (c) => ((c.level ?? 1) >= 2 && (c.level ?? 1) <= 8 ? {} : null),
    title: tr('Kein warmes Wasser', 'No hot water'),
    text: () => tr('Der Boiler in der Umkleide macht Geräusche, aber kein warmes Wasser.', 'The boiler in the changing room makes noises but no hot water.'),
    options: [
      { label: tr('Den Installateur rufen', 'Call the plumber'), cost: 'installateur', lasts: 3, run: (c) => (adjustMood(c, 0.05), tr('Warm. Zum ersten Mal seit Jahren sogar in allen vier Duschen.', 'Hot. For the first time in years even in all four showers.')) },
      { label: tr('In der Mannschaft herumfragen', 'Ask around in the squad'), run: outcome([
        { w: 4, run: (c) => (adjustMood(c, 0.02), tr('Einer kennt einen, der einen kennt. Kostet einen Kasten.', 'Someone knows someone who knows someone. It costs a crate.')) },
        { w: 6, run: (c) => (adjustMood(c, -0.04), tr('Jetzt macht der Boiler keine Geräusche mehr. Warm ist es auch nicht.', 'Now the boiler makes no noises. It is not hot either.')) },
      ]) },
      { label: tr('Kalt duschen härtet ab', 'Cold showers toughen you up'), run: (c) => (adjustMood(c, -0.04), tr('Die Mannschaft duscht jetzt zu Hause. Und redet darüber.', 'The team now showers at home. And talks about it.')) },
    ],
    ignore: (c) => (adjustMood(c, -0.05), tr('Eine Woche kaltes Wasser. In der Kabine wird gemurrt.', 'A week of cold water. There is grumbling in the dressing room.')),
  },

  jugendtrainer: {
    area: 'jugend', weight: 1.6, needs: ok, // Trainer finden und halten: die größte Aufgabe (Barometer, oben)
    title: tr('Die E-Jugend hat keinen Trainer mehr', 'The under-11s have lost their coach'),
    text: () => tr('Der Jugendtrainer zieht um. Vierzehn Kinder, dreizehn Bälle, kein Trainer.', 'The youth coach is moving away. Fourteen children, thirteen balls, no coach.'),
    options: [
      { label: tr('Eltern durchtelefonieren', 'Ring round the parents'), run: outcome([
        { w: 5, run: (c) => (youth(c, 0.02), tr('Eine Mutter, früher selbst Stürmerin, übernimmt. Die Kinder rennen ab jetzt Schleifen.', 'A mother who used to play up front takes over. The children are running loops from now on.')) },
        { w: 5, run: (c) => (youth(c, -0.025), tr('Neun Absagen, einmal Mailbox. Vorerst macht es jede Woche jemand anderes.', 'Nine refusals and a voicemail. For now someone different does it every week.')) },
      ]) },
      { label: tr('Eine Aufwandsentschädigung anbieten', 'Offer an allowance'), cost: 'jugendtrainer', lasts: 1, run: (c) => (youth(c, 0.05), tr('Für das Spritgeld kommt ein junger Mann mit Lizenz aus dem Nachbarort.', 'For petrol money a young man with a licence comes over from the next village.')) },
      { label: tr('Der Trainer der Ersten soll einspringen', 'The first-team manager should step in'), if: (c) => !!c.hired, run: (c) => (youth(c, 0.02), happy(c, -7), tr('Er macht es. Er sagt aber auch, was er davon hält.', 'He does it. He also says what he thinks of it.')) },
    ],
    ignore: (c) => (youth(c, -0.04), tr('Drei Kinder sind zum Nachbarverein gewechselt, der hat einen Trainer.', 'Three children have moved to the club next door, which has a coach.')),
  },
  eltern: {
    area: 'jugend', needs: ok,
    title: tr('Ein Vater hat eine Strichliste', 'A father has kept a tally'),
    text: () => tr('Sein Sohn spielt in der C-Jugend 14 Minuten pro Spiel, andere 40. Er hat es aufgeschrieben. Er hat es ausgedruckt.', 'His son plays 14 minutes a game in the under-15s, others 40. He has written it down. He has printed it out.'),
    options: [
      { label: tr('Zum Elternabend einladen', 'Call a parents\' evening'), run: outcome([
        { w: 6, run: (c) => (youth(c, 0.02), tr('Am Ende steht ein Fahrdienst-Plan und der Vater ist Zeugwart der C-Jugend.', 'It ends with a lift rota and the father as kit man of the under-15s.')) },
        { w: 4, run: (c) => (youth(c, -0.02), tr('Drei Stunden, vier Lager. Der Jugendleiter braucht jetzt selbst einen Abend frei.', 'Three hours, four camps. The youth officer now needs an evening off himself.')) },
      ]) },
      { label: tr('Dem Jugendtrainer den Rücken stärken', 'Back the youth coach'), run: outcome([
        { w: 6, run: (c) => (youth(c, 0.01), tr('Der Trainer bedankt sich. Der Vater auch, aber anders.', 'The coach says thank you. So does the father, in his own way.')) },
        { w: 4, run: (c) => (backing(c, -2), tr('Der Vater erzählt es im ganzen Ort.', 'The father tells the whole village.')) },
      ]) },
      { label: tr('Mehr Spielzeit anordnen', 'Order more playing time'), run: (c) => (youth(c, -0.025), backing(c, 1), tr('Der Sohn spielt. Am nächsten Tag stehen drei neue Väter mit Listen da.', 'The son plays. The next day three new fathers turn up with lists.')) },
    ],
    ignore: (c) => (youth(c, -0.02), backing(c, -1), tr('Die Strichliste hängt jetzt im Schaukasten.', 'The tally is now up on the notice board.')),
  },
  camp: {
    area: 'jugend', weight: 0.8, yearly: true, needs: ok,
    title: tr('Fußballcamp in den Ferien?', 'A holiday football camp?'),
    text: () => tr('Die Grundschule fragt, ob der Verein in den Ferien ein Fußballcamp macht. Fünfzig Kinder hätten Lust, dreißig Eltern auch.', 'The primary school asks whether the club will run a holiday camp. Fifty children are keen, and thirty parents even more so.'),
    options: [
      { label: tr('Selbst organisieren', 'Run it yourselves'), run: outcome([
        { w: 7, run: (c) => (earn(c, tr('Überschuss aus dem Fußballcamp', 'Profit from the football camp'), 'camp'), youth(c, 0.03), tr('Drei Tage Trubel, fünfzig müde Kinder, zwei echte Talente.', 'Three days of bustle, fifty tired children, two real talents.')) },
        { w: 3, run: (c) => (youth(c, 0.015), pay(c, tr('Fußballcamp: Geld zurück', 'Football camp: refunds'), 'campRegen'), tr('Es regnet drei Tage. Im Vereinsheim lernen alle Tischfußball.', 'It rains for three days. In the clubhouse everyone learns table football.')) },
      ]) },
      { label: tr('Nur Platz und Bälle stellen', 'Just lend pitch and balls'), run: (c) => (youth(c, 0.01), neighbors(c, 1), tr('Die Schule macht es, der Verein schaut zu. Vier Bälle fehlen danach.', 'The school runs it, the club looks on. Four balls are missing afterwards.')) },
      { label: tr('Absagen', 'Decline'), run: () => tr('„Vielleicht nächstes Jahr.“ Die Schule fragt den Handballverein.', '"Maybe next year." The school asks the handball club.') },
    ],
    ignore: (c) => (youth(c, -0.01), tr('Die Grundschule hat keine Antwort bekommen und macht jetzt Handball.', 'The primary school got no reply and is doing handball now.')),
  },
  trikots: {
    area: 'jugend', ...amateur, needs: ok,
    title: tr('Die Jugend spielt in Trikots von 1998', 'The youth team plays in shirts from 1998'),
    text: () => tr('Die D-Jugend trägt Größe XL. Zwei Kinder passen in ein Trikot. Sie haben es ausprobiert.', 'The under-13s wear size XL. Two children fit into one shirt. They have tried.'),
    options: [
      { label: tr('Neue Trikots kaufen', 'Buy new shirts'), cost: 'trikots', lasts: 4, run: (c) => (youth(c, 0.035), tr('Neue Trikots, neue Haltung. Die D-Jugend verliert nur noch 1:4.', 'New shirts, new attitude. The under-13s only lose 1–4 now.')) },
      { label: tr('Eine Tombola veranstalten', 'Hold a raffle'), run: outcome([
        { w: 6, run: (c) => (youth(c, 0.02), rest(c, 'trikots', 4), earn(c, tr('Tombola der Jugend', 'Youth raffle'), 'tombola'), tr('Hauptgewinn: ein Schinken. Es reicht für Trikots und sogar für Stutzen.', 'First prize: a ham. There is enough for shirts and even socks.')) },
        { w: 4, run: (c) => (supporters(c, 1), tr('Der Hauptgewinn bleibt übrig, die Trikots auch. Aber es war ein netter Abend.', 'First prize is left over, and so are the old shirts. But it was a nice evening.')) },
      ]) },
      { label: tr('Die Mütter und Väter nähen lassen', 'Let the parents take them in'), run: (c) => (youth(c, 0.005), tr('Jetzt passt nur noch ein Kind in jedes Trikot. Die Nummern sind kürzer geworden.', 'Now only one child fits into each shirt. The numbers have got shorter.')) },
    ],
    ignore: (c) => (youth(c, -0.015), tr('Die D-Jugend ist zu neunt in fünf Trikots aufgelaufen.', 'Nine of the under-13s turned out in five shirts.')),
  },

  laerm: {
    area: 'nachbarn', needs: (c) => (clubLife(c).neighbors < 3 ? {} : null),
    title: tr('Beschwerde wegen Lärm', 'Noise complaint'),
    text: () => tr('Die Nachbarin von gegenüber hat ein Protokoll geführt: Flutlicht bis 22:40 Uhr, „Humba“ bis 23:15 Uhr, eine Tröte.', 'The neighbour opposite has kept a log: floodlights until 10.40 pm, singing until 11.15 pm, one horn.'),
    options: [
      { label: tr('Mit Kuchen vorbeigehen', 'Go round with cake'), cost: 'kuchen', run: outcome([
        { w: 7, run: (c) => (neighbors(c, 1), tr('Käsekuchen wirkt. Sie war früher selbst Torhüterin.', 'Cheesecake works. She used to be a goalkeeper herself.')) },
        { w: 3, run: () => tr('Sie nimmt den Kuchen. Das Protokoll führt sie weiter.', 'She takes the cake. She keeps the log going.') },
      ]) },
      { label: tr('Ab 22 Uhr ist Schluss', 'Lights out at ten'), run: (c) => (neighbors(c, 1), adjustMood(c, -0.03), tr('Die Mannschaft singt jetzt flüsternd. Es klingt schlimmer.', 'The team now sings in a whisper. It sounds worse.')) },
      { label: tr('Hart bleiben: Der Platz war zuerst da', 'Stand firm: the pitch was here first'), run: (c) => (neighbors(c, -1), adjustMood(c, 0.02), tr('Applaus in der Kabine, ein neues Schreiben im Briefkasten.', 'Applause in the dressing room, another letter in the post.')) },
    ],
    ignore: (c) => (neighbors(c, -1), tr('Die Nachbarin hat das Protokoll ans Ordnungsamt geschickt.', 'The neighbour has sent her log to the council.')),
  },
  parken: {
    area: 'nachbarn', needs: (c) => (clubLife(c).neighbors < 3 ? {} : null),
    title: tr('Alle Einfahrten zugeparkt', 'Every driveway blocked'),
    text: () => tr('Beim letzten Heimspiel stand ein Kombi quer vor drei Garagen. Die Anwohner wollen eine Lösung, und zwar vor Sonntag.', 'At the last home game an estate car stood across three garages. The residents want a solution, and before Sunday.'),
    options: [
      { label: tr('Einweiser aus dem Förderverein stellen', 'Use stewards from the supporters\' club'), run: outcome([
        { w: 5, run: (c) => (neighbors(c, 1), tr('Zwei Rentner mit Warnweste. Sonntag parkt niemand mehr falsch, nie mehr.', 'Two pensioners in hi-vis. No one parks badly on Sunday, ever again.')) },
        { w: 5, run: (c) => (supporters(c, -1), tr('Einer der Einweiser hat sich mit einem Schiedsrichter angelegt. Um dessen Parkplatz.', 'One of the stewards picked a fight with a referee. Over his parking space.')) },
      ]) },
      { label: tr('Eine Wiese als Parkplatz mieten', 'Rent a field for parking'), cost: 'wiese', run: (c) => (neighbors(c, 1), supporters(c, 1), tr('Platz für alle. Bei Regen auch für den Traktor, der alle herauszieht.', 'Room for everyone. And when it rains, for the tractor that pulls them all out.')) },
      { label: tr('Zettel an die Scheiben', 'Notes on the windscreens'), run: outcome([
        { w: 4, run: (c) => (neighbors(c, 1), tr('Die Zettel wirken. Wohl wegen der Ausrufezeichen.', 'The notes work. Probably the exclamation marks.')) },
        { w: 6, run: () => tr('Der Kombi steht wieder da. Mit einem Zettel zurück.', 'The estate car is back. With a note of its own.') },
      ]) },
    ],
    ignore: (c) => (neighbors(c, -1), pay(c, tr('Abschleppkosten nach dem Heimspiel', 'Towing after the home game'), 'abschleppen'), tr('Am Sonntag kam der Abschlepper. Er hat das Auto des Kassenwarts erwischt. Der Verein zahlt die Hälfte.', 'The tow truck came on Sunday. It took the treasurer\'s car. The club pays half.')),
  },
  strassenfest: {
    area: 'nachbarn', weight: 0.8, ...amateur, needs: ok,
    title: tr('Einladung zum Straßenfest', 'Invitation to the street party'),
    text: () => tr('Die Anwohner feiern und fragen, ob der Verein etwas beiträgt. Letztes Jahr kam niemand. Das wissen sie noch.', 'The residents are having a party and ask whether the club will contribute. Last year no one came. They remember.'),
    options: [
      { label: tr('Hingehen und eine Torwand aufbauen', 'Go and set up a shooting wall'), run: (c) => (neighbors(c, 1), tr('Die Torwand ist der Renner. Sechs von sechs trifft nur die Apothekerin.', 'The shooting wall is a hit. Only the pharmacist scores six out of six.')) },
      { label: tr('Ein Fass spenden', 'Donate a barrel'), cost: 'fass', run: (c) => (neighbors(c, 1), supporters(c, 1), tr('Das Fass wird gelobt. Lange und zuletzt sehr laut.', 'The barrel is praised. At length, and in the end very loudly.')) },
      { label: tr('Mit Bedauern absagen', 'Decline with regret'), run: (c) => (neighbors(c, -1), tr('„Wie letztes Jahr“, sagt die Straße.', '"Same as last year," says the street.')) },
    ],
    ignore: (c) => (neighbors(c, -1), tr('Beim Straßenfest stand ein leerer Tisch mit dem Vereinsnamen.', 'At the street party there was an empty table with the club\'s name on it.')),
  },

  schirisoll: {
    area: 'verband', yearly: true, needs: (c) => ((c.level ?? 1) >= 2 ? {} : null),
    title: tr('Zu wenige Schiedsrichter gemeldet', 'Too few referees registered'),
    text: (c) => tr(`Der Verband zählt nach: Der Verein stellt einen Schiedsrichter zu wenig. Bis Freitag melden, sonst ${price(c, 'schirisoll')} € Ordnungsgeld.`, `The association has done the sums: the club is one referee short. Register one by Friday or pay a fine of €${price(c, 'schirisoll')}.`),
    options: [
      { label: tr('Jemanden überreden', 'Talk someone into it'), run: outcome([
        { w: 4, run: (c) => (backing(c, 1), tr('Der Platzkassierer sagt zu. Er pfeift ohnehin schon bei jeder Kleinigkeit.', 'The gateman says yes. He already blows up for everything anyway.')) },
        { w: 6, run: (c) => (pay(c, tr('Ordnungsgeld: Schiedsrichter fehlt', 'Fine: referee missing'), 'schirisoll'), tr('Alle haben Rücken. Das Ordnungsgeld wird fällig.', 'Everybody has a bad back. The fine is due.')) },
      ]) },
      { label: tr('Einem Jugendspieler den Lehrgang zahlen', 'Pay for a youth player\'s course'), cost: 'lehrgang', run: (c) => (youth(c, 0.01), tr('Bestanden. Jetzt zeigt er zu Hause seinem Bruder Gelb.', 'Passed. Now he shows his brother yellow cards at home.')) },
      { label: tr('Das Ordnungsgeld zahlen', 'Pay the fine'), cost: 'schirisoll', run: () => tr('Überwiesen. Der Verband bedankt sich mit einem Formular.', 'Transferred. The association says thank you with a form.') },
    ],
    ignore: (c) => (pay(c, tr('Ordnungsgeld: Schiedsrichter fehlt', 'Fine: referee missing'), 'schirisoll'), pay(c, tr('Mahngebühr', 'Reminder fee'), 'mahnung'), tr('Frist verpasst: Der Verband bucht das Ordnungsgeld ab, mit Mahngebühr.', 'Deadline missed: the association takes the fine, plus a reminder fee.')),
  },
  papierkram: {
    area: 'verband', weight: 1.3, needs: ok,
    title: tr('Ein Stapel Formulare', 'A stack of forms'),
    text: () => tr('Bestandsmeldung, Zuschussantrag, Datenschutz, drei Anlagen. Abgabe am Freitag. Es liegt ein Kugelschreiber dabei, er schreibt nicht.', 'Membership return, grant application, data protection, three appendices. Due on Friday. A pen is enclosed; it does not work.'),
    options: [
      { label: tr('Einen Abend lang durcharbeiten', 'Work through it for an evening'), run: (c) => (earn(c, tr('Zuschuss des Sportbundes', 'Grant from the sports association'), 'sportbund'), tr('Um Mitternacht ist alles ausgefüllt, und in Anlage 3 steckt ein Zuschuss.', 'By midnight everything is filled in, and Appendix 3 turns out to contain a grant.')) },
      { label: tr('Dem Kassenwart auf den Tisch legen', 'Leave it on the treasurer\'s desk'), run: outcome([
        { w: 6, run: (c) => (earn(c, tr('Zuschuss des Sportbundes', 'Grant from the sports association'), 'sportbundHalb'), tr('Der Kassenwart macht es. Mit Lineal.', 'The treasurer does it. With a ruler.')) },
        { w: 4, run: (c) => (pay(c, tr('Säumniszuschlag', 'Late fee'), 'saeumnis'), tr('Der Kassenwart dachte, das sei Altpapier.', 'The treasurer thought it was for recycling.')) },
      ]) },
    ],
    ignore: (c) => (pay(c, tr('Säumniszuschlag', 'Late fee'), 'saeumnis'), tr('Die Frist für die Formulare ist vorbei. Es gibt einen Säumniszuschlag.', 'The deadline for the forms has passed. There is a late fee.')),
  },
  staffeltag: {
    area: 'verband', weight: 0.8, ...amateur, needs: (c) => ((c.level ?? 1) >= 2 ? {} : null),
    title: tr('Sitzung beim Verband', 'Meeting at the association'),
    text: () => tr('Tagesordnung mit 19 Punkten, Punkt 20 ist „Verschiedenes“. Anwesenheit wird erwartet, Schnittchen werden gereicht.', 'An agenda of 19 items; item 20 is "any other business". Attendance is expected, sandwiches are provided.'),
    options: [
      { label: tr('Selbst hinfahren', 'Go yourself'), run: outcome([
        { w: 6, run: (c) => (backing(c, 3), tr('Du sprichst zu Punkt 14 und bekommst Beifall. Im Verein erzählt man es weiter.', 'You speak on item 14 and are applauded. Word gets round at the club.')) },
        { w: 4, run: (c) => (backing(c, 1), tr('Vier Stunden. Bei Punkt 17 sind die Schnittchen alle.', 'Four hours. By item 17 the sandwiches have run out.')) },
      ]) },
      { label: tr('Jemanden mit Sitzfleisch schicken', 'Send someone with staying power'), cost: 'fahrgeld', run: () => tr('Opa Heinz fährt hin, stimmt immer mit Nein und hat einen schönen Abend.', 'Grandpa Heinz goes, votes no every time and has a lovely evening.') },
    ],
    ignore: (c) => (pay(c, tr('Ordnungsgeld: unentschuldigt gefehlt', 'Fine: absent without excuse'), 'gefehlt'), tr('Unentschuldigt gefehlt beim Verband: kleines Ordnungsgeld.', 'Absent from the association meeting without excuse: a small fine.')),
  },

  streit: {
    area: 'kabine', weight: 1.4, needs: (c, rng) => (c.hired ? pair(c, rng) : null),
    title: tr('Zwei Spieler wollen über den Trainer reden', 'Two players want to talk about the manager'),
    text: (c, x) => tr(`${both(c, x)[0]} und ${both(c, x)[1]} stehen vor der Tür. „Unter uns, Präsident: Der Trainer hört nicht zu.“`, `${both(c, x)[0]} and ${both(c, x)[1]} are at the door. "Between us, president: the manager does not listen."`),
    options: [
      { label: tr('Hinter dem Trainer stehen', 'Stand behind the manager'), run: (c) => (happy(c, 8), adjustMood(c, -0.04), tr('Der Trainer hat es gehört und geht zwei Zentimeter größer. Die beiden nicht.', 'The manager heard and walks an inch taller. The two do not.')) },
      { label: tr('Den Spielern recht geben', 'Agree with the players'), run: (c) => (happy(c, -12), adjustMood(c, 0.05), tr('Die Kabine jubelt. Der Trainer erfährt es beim Bäcker.', 'The dressing room cheers. The manager hears about it at the baker\'s.')) },
      { label: tr('Alle an einen Tisch', 'Everyone round one table'), run: outcome([
        { w: 6, run: (c) => (happy(c, 4), adjustMood(c, 0.04), tr('Nach einer Stunde reden sie über Eckbälle. Das ist ein gutes Zeichen.', 'After an hour they are talking about corners. That is a good sign.')) },
        { w: 4, run: (c) => (happy(c, -5), adjustMood(c, -0.03), tr('Nach einer Stunde reden sie nicht mehr miteinander.', 'After an hour they are not talking to each other any more.')) },
      ]) },
    ],
    ignore: (c) => (happy(c, -5), adjustMood(c, -0.03), tr('Der Ärger zwischen Kabine und Trainer schwelt weiter.', 'The trouble between the dressing room and the manager is still smouldering.')),
  },
  material: {
    area: 'kabine', needs: (c) => (c.hired ? {} : null),
    title: tr('Der Trainer hat eine Einkaufsliste', 'The manager has a shopping list'),
    text: (c) => tr(`${c.hired?.name ?? 'Der Trainer'} braucht neue Bälle, Hürden und „diese kleinen Hütchen, aber die guten“.`, `${c.hired?.name ?? 'The manager'} needs new balls, hurdles and "those little cones, but the good ones".`),
    options: [
      { label: tr('Alles bestellen', 'Order the lot'), cost: 'material', lasts: 1, run: (c) => (happy(c, 8), team(c, 0.03), tr('Die guten Hütchen sind da. Der Trainer hat sie sofort aufgestellt, auf dem Parkplatz.', 'The good cones have arrived. The manager set them out at once, in the car park.')) },
      { label: tr('Gebraucht zusammensuchen', 'Round up second-hand stuff'), cost: 'materialAlt', run: (c) => (happy(c, 2), team(c, 0.01), tr('Sieben Bälle, fünf davon rund.', 'Seven balls, five of them round.')) },
      { label: tr('Diese Saison nicht', 'Not this season'), run: (c) => (happy(c, -7), tr('Der Trainer trainiert jetzt mit Schuhen als Hütchen.', 'The manager now trains with shoes for cones.')) },
    ],
    ignore: (c) => (happy(c, -8), tr('Der Trainer wartet noch immer auf eine Antwort zu seiner Einkaufsliste.', 'The manager is still waiting for an answer about his shopping list.')),
  },
  // Nur nach einer Amtsübergabe im Präsidium (succession.js): Der alte Präsident lässt nicht los, einmal im Jahr.
  ehrenpraesident: {
    area: 'kabine', weight: 2, yearly: true, needs: (c) => (c.hired && predecessor(c) ? { name: predecessor(c).name } : null),
    title: tr('Besuch aus dem Ehrenvorsitz', 'A visit from the honorary president'),
    text: (c, x) => tr(`${elder(x)} sitzt seit sieben Uhr in der Kabine und erklärt ${c.hired?.name ?? 'dem Trainer'} die Aufstellung von früher. Mit Bierdeckeln.`, `${elder(x)} has been in the dressing room since seven, explaining the old line-up to ${c.hired?.name ?? 'the manager'}. With beer mats.`),
    options: [
      { label: tr('Ausreden lassen', 'Hear it out'), run: (c, x) => (happy(c, -4), backing(c, 2), tr(`Fünfzig Minuten. Die Alten nicken, der Trainer schaut auf die Uhr. ${elder(x)} geht zufrieden nach Hause.`, `Fifty minutes. The old guard nod, the manager looks at the clock. ${elder(x)} goes home content.`)) },
      { label: tr('Um Hilfe bei den Sponsoren bitten', 'Ask for help with the sponsors'), run: outcome([
        { w: 6, run: (c, x) => (supporters(c, 1), c.sponsors.forEach((s) => adjustRel(s, 4)), tr(`${elder(x)} ruft drei Leute an, die seit Jahren nicht ans Telefon gegangen sind. Sie gehen ran.`, `${elder(x)} rings three people who have not answered the phone for years. They answer.`)) },
        { w: 4, run: (c, x) => (c.sponsors.forEach((s) => adjustRel(s, -3)), tr(`${elder(x)} erzählt jedem Sponsor, früher sei alles billiger gewesen. Jetzt wollen sie es auch billiger.`, `${elder(x)} tells every sponsor that everything used to be cheaper. Now they want it cheaper too.`)) },
      ]) },
      { label: tr('Freundlich an die Tür bringen', 'Show the way out, politely'), run: (c, x) => (happy(c, 5), backing(c, -3), tr(`Ein Handschlag, ein Mantel, eine Tür. ${elder(x)} sagt am Tresen, was davon zu halten ist.`, `A handshake, a coat, a door. ${elder(x)} tells the bar what to make of it.`)) },
    ],
    ignore: (c, x) => (happy(c, -5), tr(`${elder(x)} war jetzt viermal da. Der Trainer hat die Bierdeckel versteckt.`, `${elder(x)} has been in four times now. The manager has hidden the beer mats.`)),
  },
  abwerbung: {
    area: 'kabine', weight: 0.7, needs: (c) => (c.hired && c.hired.reputation >= 40 && c.hired.happy < 75 ? {} : null),
    title: tr('Ein anderer Verein ruft den Trainer an', 'Another club is ringing the manager'),
    text: (c) => tr(`${c.hired?.name ?? 'Der Trainer'} sagt es offen: „Die haben angerufen. Ich habe noch nichts gesagt.“`, `${c.hired?.name ?? 'The manager'} is open about it: "They rang. I have not said anything yet."`),
    options: [
      { label: tr('Zehn Prozent mehr Lohn', 'Ten per cent more pay'), run: (c) => ((c.hired.salary = Math.round(c.hired.salary * 1.1)), happy(c, 14), tr('Er ruft den anderen Verein zurück. Aus deinem Büro, auf laut.', 'He rings the other club back. From your office, on loudspeaker.')) },
      { label: tr('An die Ehre appellieren', 'Appeal to his honour'), run: outcome([
        { w: 5, run: (c) => (happy(c, 6), tr('„Ich lasse die Jungs nicht hängen.“ Handschlag.', '"I am not leaving the lads in the lurch." A handshake.')) },
        { w: 5, run: (c) => (happy(c, -8), tr('„Ehre zahlt keine Winterreifen“, sagt er.', '"Honour does not pay for winter tyres," he says.')) },
      ]) },
      { label: tr('Reisende soll man nicht aufhalten', 'Never stop someone who wants to go'), run: (c) => (happy(c, -15), tr('Er schluckt. Das hatte er sich anders vorgestellt.', 'He swallows hard. That is not how he had pictured it.')) },
    ],
    ignore: (c) => (happy(c, -10), tr('Der Trainer hat dem anderen Verein gesagt, er denke darüber nach.', 'The manager has told the other club he is thinking about it.')),
  },
  praemie: {
    area: 'kabine', needs: (c, rng) => pair(c, rng),
    title: tr('Die Mannschaft möchte etwas anstoßen', 'The team would like to raise something'),
    text: (c, x) => tr(`${both(c, x)[0]} spricht für alle: „Eine kleine Prämie für die nächsten Spiele, Präsident. Nur als Zeichen.“`, `${both(c, x)[0]} speaks for everyone: "A small bonus for the next games, president. Just as a gesture."`),
    options: [
      { label: tr('Eine Prämie zahlen', 'Pay a bonus'), cost: 'praemie', run: (c) => (adjustMood(c, 0.07), tr('Das Zeichen ist angekommen. Es wurde nachgezählt.', 'The gesture has been received. It was counted.')) },
      { label: tr('Einen gemeinsamen Abend ausgeben', 'Pay for an evening together'), cost: 'schnitzel', run: (c) => (adjustMood(c, 0.04), tr('Schnitzel für alle. Der Torwart nimmt zwei.', 'Schnitzel for everyone. The goalkeeper has two.')) },
      { label: tr('Nein: Erst liefern, dann reden', 'No: deliver first, then talk'), run: outcome([
        { w: 4, run: (c) => (adjustMood(c, 0.02), tr('„Alles klar, Chef.“ Im Training kracht es wieder.', '"Fair enough, boss." There is some bite in training again.')) },
        { w: 6, run: (c) => (adjustMood(c, -0.04), tr('Lange Gesichter. Einer sagt „typisch“.', 'Long faces. Someone says "typical".')) },
      ]) },
    ],
    ignore: (c) => (adjustMood(c, -0.04), tr('Die Mannschaft hat auf ihre Frage nach der Prämie keine Antwort bekommen.', 'The team got no answer to its question about a bonus.')),
  },

  fanvertreter: {
    area: 'kabine', from: 9, needs: ok,
    title: tr('Die Fanvertreter bitten um ein Gespräch', 'The fan representatives ask for a meeting'),
    text: () => tr('Es geht um eine große Choreografie, Stehplatzpreise und einen Zaun. Vor allem um den Zaun.', 'It is about a big display, terrace prices and a fence. Mostly the fence.'),
    options: [
      { label: tr('Einen Abend zuhören', 'Listen for an evening'), run: (c) => (backing(c, 3), supporters(c, 1), tr('Am Ende gibt es eine Zusage für die Choreografie und eine offene Frage zum Zaun.', 'It ends with a yes to the display and an open question about the fence.')) },
      { label: tr('Die Choreografie bezahlen', 'Pay for the display'), cost: 'choreo', run: (c) => (backing(c, 2), adjustMood(c, 0.03), tr('Die Kurve ist ein einziges Bild. Man erkennt darauf sogar den Zaun.', 'The end is one big picture. You can even make out the fence.')) },
      { label: tr('Auf die Stadionordnung verweisen', 'Point to the ground regulations'), run: (c) => (backing(c, -3), tr('Am Samstag hängt ein Spruchband. Die Stadionordnung kommt darin vor.', 'There is a banner on Saturday. The ground regulations feature in it.')) },
    ],
    ignore: (c) => (backing(c, -3), tr('Die Fanvertreter haben vergeblich gewartet und erzählen es der Presse.', 'The fan representatives waited in vain and are telling the press.')),
  },
  sicherheit: {
    area: 'verband', from: 9, needs: (c) => (deskOn(c, 'council') && deskOn(c, 'safety') ? null : {}), // sonst tagt die Sicherheitsrunde (councils.js)
    title: tr('Sicherheitsgespräch vor dem Heimspiel', 'Security briefing before the home game'),
    text: () => tr('Polizei, Feuerwehr, Ordnungsdienst und Verkehrsbetriebe sitzen im großen Raum. Alle schauen auf den Verein.', 'Police, fire service, stewards and transport company are in the big room. They are all looking at the club.'),
    options: [
      { label: tr('Mehr Ordner einsetzen', 'Use more stewards'), cost: 'ordner', run: (c) => (neighbors(c, 1), tr('Alles ruhig. Am auffälligsten ist ein Ordner, der eine Bratwurst verteidigt.', 'All quiet. The most notable incident is a steward defending a sausage.')) },
      { label: tr('Am bisherigen Plan festhalten', 'Stick to the existing plan'), run: outcome([
        { w: 6, run: () => tr('Es reicht. Knapp, aber es reicht.', 'It is enough. Just about, but enough.') },
        { w: 4, run: (c) => (pay(c, tr('Verbandsstrafe: Ordnungsdienst', 'Association fine: stewarding'), 'pyro'), tr('Pyrotechnik im Gästeblock, Post vom Verband.', 'Flares in the away end, a letter from the association.')) },
      ]) },
    ],
    ignore: (c) => (pay(c, tr('Verbandsstrafe: kein Sicherheitskonzept', 'Association fine: no security plan'), 'keinKonzept'), tr('Der Verein fehlte beim Sicherheitsgespräch. Der Verband schickt eine Rechnung.', 'The club missed the security briefing. The association sends a bill.')),
  },
  aufsichtsrat: {
    area: 'verband', from: 9, needs: ok,
    title: tr('Der Aufsichtsrat möchte Zahlen sehen', 'The supervisory board wants to see figures'),
    text: () => tr('Vierzig Folien sind gewünscht. „Gern auch mit einem Diagramm.“', 'Forty slides are requested. "With a diagram, if you like."'),
    options: [
      { label: tr('Selbst vortragen', 'Present it yourself'), run: outcome([
        { w: 6, run: (c) => (backing(c, 4), tr('Folie 7 überzeugt alle. Es war das Diagramm.', 'Slide 7 convinces everyone. It was the diagram.')) },
        { w: 4, run: (c) => (backing(c, 1), tr('Nachfrage zu Folie 31. Niemand weiß, was auf Folie 31 steht.', 'A question about slide 31. No one knows what is on slide 31.')) },
      ]) },
      { label: tr('Eine Agentur beauftragen', 'Hire an agency'), cost: 'agentur', run: (c) => (backing(c, 2), tr('Sehr schöne Folien. Der Verein heißt darauf fast richtig.', 'Very nice slides. The club\'s name is almost right.')) },
    ],
    ignore: (c) => (backing(c, -4), tr('Der Aufsichtsrat hat keine Zahlen bekommen und macht sich jetzt eigene Gedanken.', 'The supervisory board got no figures and is now thinking for itself.')),
  },
};
// Dazu die eigenen Anliegen je Ligastufe, die Geschichten über mehrere Wochen und der zusätzliche Vorrat; gezogen werden sie nur mit ihrem Schalter (desk.js, part).
Object.assign(MATTERS, leagueMatters(), storyMatters(), moreMatters(), chainMatters());
