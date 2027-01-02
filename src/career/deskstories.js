// Geschichten über mehrere Wochen für den Präsidenten (ROADMAP 89 a, Schalter DESK.stories in desk.js): Eine Entscheidung kommt Wochen
// später mit Folgen zurück. Jeder Abschnitt ist ein Anliegen wie in deskmatters.js; die Antwort bestimmt, welcher Abschnitt wann folgt
// (later). Höchstens DESK.tales Geschichten laufen gleichzeitig, jede kommt frühestens nach DESK.taleRest Saisons wieder.
// Alle Wartezeiten, Chancen und Wirkungen sind Spielwerte in der Größe der übrigen Anliegen; Beträge in deskprices.js.
// Als Funktion, weil sich die Dateien gegenseitig laden (nur über deskmatters.js einbinden).
import { tr } from '../core/i18n.js';
import { paperOf } from '../data/media.js';
import { matchDate } from './calendar.js';
import { backing, earn, ground, happy, neighbors, pay, supporters, team, youth } from './deskmatters.js';
import { adjustMood } from './events.js';
import { outcome } from './outcomes.js';
import { hasGround } from './platz.js';
import { chronicle } from './sagas.js';

// Den nächsten Abschnitt in so vielen Wochen auf den Schreibtisch legen.
const later = (c, id, weeks, x) => (c.desk.due ??= []).push({ id, in: weeks, ctx: x });
const KIDS = ['Ben', 'Emre', 'Jonas', 'Luan', 'Mika', 'Noah', 'Tarek', 'Finn'];
const PATRONS = ['Brockhoff', 'Tiemann', 'Lüders', 'Kampmann'];
const FUNDS = ['Fjordhal Invest', 'Quandoro Holding', 'Vesterlund Partners'];
const kid = (c, rng) => ({ kid: rng.pick(KIDS) });

// make: wer vorkommt (bleibt die ganze Geschichte gleich), when: kann sie gerade beginnen und weitergehen?, still: stimmt es später noch?
const tale = (name, { area, from, to, make = () => ({}), when = () => true, still }, steps) =>
  Object.fromEntries(Object.entries(steps).map(([id, s], step) => [id, { part: 'stories', tale: name, step, area, from, to, still, ...s, needs: (c, rng) => (when(c, step) ? make(c, rng) : null) }]));

export const storyMatters = () => ({
  ...tale(tr('Das Talent', 'The talent'), { area: 'jugend', to: 8, make: kid }, {
    talent: {
      title: tr('Ein Leistungszentrum will euer Talent', 'An academy wants your talent'),
      text: (c, x) => tr(`Ein Mann mit Klemmbrett stand dreimal am Zaun. Jetzt liegt ein Brief da: ${x.kid}, 13 Jahre, soll ins Leistungszentrum eines Profivereins wechseln.`, `A man with a clipboard stood at the fence three times. Now there is a letter: ${x.kid}, 13, is to move to a professional club's academy.`),
      options: [
        { label: tr('Ziehen lassen und die Ausbildungsentschädigung verlangen', 'Let him go and claim the training compensation'), run: (c, x) => (youth(c, -0.01), later(c, 'talent_geld', 4, x), tr(`${x.kid} packt. Du füllst ein Formular aus, das länger ist als sein Vertrag.`, `${x.kid} packs. You fill in a form that is longer than his contract.`)) },
        { label: tr('Mit der Familie reden: noch ein Jahr hier', 'Talk to the family: one more year here'), run: outcome([
          { w: 6, run: (c, x) => (youth(c, 0.02), later(c, 'talent_bleibt', 6, x), tr('Zwei Stunden am Küchentisch. Am Ende sagt er selbst: „Ich will mit meinen Freunden spielen.“', 'Two hours at the kitchen table. In the end he says it himself: "I want to play with my friends."')) },
          { w: 4, run: (c, x) => (youth(c, -0.02), later(c, 'talent_weg', 5, x), tr('Die Familie hat das Zimmer dort schon ausgemessen. Er geht.', 'The family has already measured his room there. He is going.')) },
        ]) },
        { label: tr('Dort trainieren, hier spielen: Der Verein fährt ihn', 'Train there, play here: the club drives him'), cost: 'fahrdienst', run: (c, x) => (youth(c, 0.02), later(c, 'talent_beides', 5, x), tr('Zweimal die Woche sechzig Kilometer. Der Fahrer kennt jetzt alle seine Hörspiele.', 'Sixty kilometres twice a week. The driver now knows all his audio dramas.')) },
      ],
      ignore: (c, x) => (youth(c, -0.03), later(c, 'talent_weg', 5, x), tr(`Der Brief lag eine Woche da. Die Familie hat allein entschieden: ${x.kid} ist weg.`, `The letter lay there for a week. The family decided on their own: ${x.kid} has gone.`)),
    },
    talent_geld: {
      title: tr('Das Leistungszentrum rechnet nach', 'The academy does its sums'),
      text: (c, x) => tr(`Es geht um die Ausbildungsentschädigung für ${x.kid}. Man habe die Jahre gezählt und komme auf weniger als ihr.`, `It is about the compensation for ${x.kid}. They have counted the years and arrive at less than you do.`),
      options: [
        { label: tr('Auf der vollen Summe bestehen', 'Insist on the full amount'), run: outcome([
          { w: 6, run: (c, x) => (earn(c, tr('Ausbildungsentschädigung', 'Training compensation'), 'ausbildung'), later(c, 'talent_ruhm', 12, x), tr('Der Jugendleiter hat jeden Spielberichtsbogen seit der G-Jugend aufgehoben. Sie zahlen.', 'The youth officer has kept every team sheet since the under-7s. They pay.')) },
          { w: 4, run: (c, x) => (earn(c, tr('Ausbildungsentschädigung, Vergleich', 'Training compensation, settlement'), 'ausbildungHalb'), later(c, 'talent_ruhm', 12, x), tr('Es geht vor die Schlichtung. Man trifft sich in der Mitte und im Regen.', 'It goes to arbitration. You meet halfway, and in the rain.')) },
        ]) },
        { label: tr('Die Hälfte nehmen und ein Testspiel verlangen', 'Take half and demand a friendly'), run: (c, x) => (earn(c, tr('Ausbildungsentschädigung, Vergleich', 'Training compensation, settlement'), 'ausbildungHalb'), youth(c, 0.02), later(c, 'talent_ruhm', 12, x), tr('Ihre U14 kommt mit dem großen Bus. Es geht 0:14 aus, und eure Kinder reden von nichts anderem.', 'Their under-14s arrive in the big coach. It ends 0–14, and your children talk of nothing else.')) },
        { label: tr('Statt Geld: Trainingstage für eure Jugendtrainer', 'Instead of money: coaching days for your youth coaches'), run: (c, x) => (youth(c, 0.05), later(c, 'talent_ruhm', 12, x), tr('Eure Trainer kommen mit Mappen zurück. Und mit Jacken, die sie nicht mehr ausziehen.', 'Your coaches come back with folders. And with jackets they no longer take off.')) },
      ],
      ignore: (c) => (backing(c, -2), tr('Die Frist ist verstrichen. Das Leistungszentrum bedankt sich für die Großzügigkeit.', 'The deadline has passed. The academy thanks you for your generosity.')),
    },
    talent_bleibt: {
      title: tr('Das Talent ist geblieben', 'The talent has stayed'),
      text: (c, x) => tr(`${x.kid} schießt die C-Jugend allein nach vorn. Sein Vater fragt, ob das jetzt alles gewesen ist.`, `${x.kid} is carrying the under-15s on his own. His father asks whether this is all there is.`),
      options: [
        { label: tr('Bei den Älteren mitspielen lassen', 'Let him play with the older ones'), run: outcome([
          { w: 7, run: (c, x) => (youth(c, 0.04), later(c, 'talent_ruhm', 10, x), tr('Sie sind zwei Köpfe größer. Er spielt zwischen ihnen durch.', 'They are two heads taller. He plays between them.')) },
          { w: 3, run: (c, x) => (youth(c, -0.01), later(c, 'talent_ruhm', 14, x), tr('Ein Zusammenprall, drei Wochen Gips. Alle haben unterschrieben, auch der Gegner.', 'A collision, three weeks in plaster. Everyone has signed it, including the opponents.')) },
        ]) },
        { label: tr('Einmal die Woche mit dem Trainer der Ersten', 'Once a week with the first-team manager'), if: (c) => !!c.hired, run: (c, x) => (youth(c, 0.03), happy(c, -4), later(c, 'talent_ruhm', 10, x), tr('Der Trainer brummt. Nach drei Wochen brummt er, wenn der Junge nicht kommt.', 'The manager grumbles. After three weeks he grumbles when the boy does not come.')) },
        { label: tr('Geduld: Er ist 13', 'Patience: he is 13'), run: outcome([
          { w: 6, run: (c, x) => (youth(c, 0.02), later(c, 'talent_ruhm', 14, x), tr('Der Vater schluckt. Der Junge ist sehr erleichtert und geht Eis essen.', 'The father swallows hard. The boy is very relieved and goes for an ice cream.')) },
          { w: 4, run: (c, x) => (youth(c, -0.02), later(c, 'talent_weg', 4, x), tr('Der Vater hat woanders angerufen. Zum Monatsende wechselt er.', 'The father has rung someone else. He moves at the end of the month.')) },
        ]) },
      ],
      ignore: (c, x) => (youth(c, -0.02), later(c, 'talent_weg', 3, x), tr('Der Vater hat das Schweigen verstanden. Er hat das Klemmbrett zurückgerufen.', 'The father understood the silence. He rang the man with the clipboard.')),
    },
    talent_weg: {
      title: tr('Ein Anruf aus dem Internat', 'A call from the boarding school'),
      text: (c, x) => tr(`${x.kid} ruft an. Es ist schön dort, sagt er. Er fragt dreimal, wer bei euch gerade im Tor steht.`, `${x.kid} is on the phone. It is nice there, he says. He asks three times who is in goal for you at the moment.`),
      options: [
        { label: tr('Am Wochenende hinfahren', 'Drive over at the weekend'), cost: 'fahrgeld', run: (c, x) => (youth(c, 0.02), backing(c, 2), later(c, 'talent_ruhm', 12, x), tr('Mit der halben C-Jugend und einem Kuchen. Der Hausvater sagt, so still sei es noch nie gewesen, als ihr wieder weg wart.', 'With half the under-15s and a cake. The housemaster says it has never been as quiet as after you left.')) },
        { label: tr('Sagen, dass die Tür offen ist', 'Tell him the door is open'), run: outcome([
          { w: 4, run: (c, x) => (youth(c, 0.05), chronicle(c, tr(`${x.kid} kommt aus dem Leistungszentrum zurück. Er hat seine Freunde mehr vermisst als den Kunstrasen.`, `${x.kid} comes back from the academy. He missed his friends more than the artificial pitch.`), 'geschichte'), tr('Drei Wochen später steht er mit der Tasche am Platz. Keiner fragt. Einer passt ihm den Ball zu.', 'Three weeks later he is standing at the pitch with his bag. Nobody asks. Someone passes him the ball.')) },
          { w: 6, run: (c, x) => (supporters(c, 1), later(c, 'talent_ruhm', 12, x), tr('Er lacht. Am nächsten Tag schießt er dort sein erstes Tor und schickt euch das Video. Siebenmal.', 'He laughs. The next day he scores his first goal there and sends you the video. Seven times.')) },
        ]) },
      ],
      ignore: (c) => (backing(c, -1), tr('Du hast nicht zurückgerufen. Der Zeugwart schon, er hat eine Stunde telefoniert.', 'You did not ring back. The kit man did, and talked for an hour.')),
    },
    talent_beides: {
      title: tr('Zwei Trainer, ein Talent', 'Two coaches, one talent'),
      text: (c, x) => tr(`${x.kid} trainiert dort und spielt hier. Beide Trainer haben ihm erklärt, wie man richtig läuft. Jetzt stolpert er.`, `${x.kid} trains there and plays here. Both coaches have explained to him how to run properly. Now he trips.`),
      options: [
        { label: tr('Beide Trainer an einen Tisch', 'Both coaches round one table'), run: outcome([
          { w: 6, run: (c, x) => (youth(c, 0.04), later(c, 'talent_ruhm', 10, x), tr('Sie einigen sich auf einen Satz: „Lauf, wie du willst.“', 'They agree on one sentence: "Run however you like."')) },
          { w: 4, run: (c, x) => (youth(c, -0.01), later(c, 'talent_weg', 4, x), tr('Sie einigen sich auf nichts. Das Leistungszentrum will ihn jetzt ganz.', 'They agree on nothing. The academy now wants him full-time.')) },
        ]) },
        { label: tr('Zwei Wochen Pause für das Kind', 'Two weeks off for the boy'), run: (c, x) => (youth(c, 0.03), later(c, 'talent_ruhm', 12, x), tr('Er geht schwimmen und vergisst alles. Danach läuft er wieder wie früher, nur schneller.', 'He goes swimming and forgets everything. Afterwards he runs as he used to, only faster.')) },
      ],
      ignore: (c, x) => (youth(c, -0.02), later(c, 'talent_weg', 3, x), tr('Er hat selbst entschieden und trainiert jetzt nur noch dort.', 'He has made up his own mind and now trains only there.')),
    },
    talent_ruhm: {
      title: tr('Eine Berufung und eine alte Jacke', 'A call-up and an old jacket'),
      text: (c, x) => tr(`In der Zeitung steht: ${x.kid} ist in die Landesauswahl berufen. Auf dem Foto trägt er eure Trainingsjacke. Die alte, mit dem Loch.`, `The paper says ${x.kid} has been called up for the regional squad. In the photo he is wearing your training jacket. The old one, with the hole.`),
      options: [
        { label: tr('Das Foto ins Vereinsheim hängen', 'Hang the photo in the clubhouse'), run: (c, x) => (supporters(c, 2), backing(c, 2), chronicle(c, tr(`${x.kid} aus unserer Jugend wird in die Landesauswahl berufen.`, `${x.kid} from our youth section is called up for the regional squad.`), 'geschichte'), tr('Es hängt über der Theke. Jeder erzählt, er habe es schon immer gewusst.', 'It hangs above the bar. Everyone says they always knew.')) },
        { label: tr('Einen Talenttag ausrufen', 'Announce a talent day'), cost: 'talenttag', run: (c, x) => (youth(c, 0.05), chronicle(c, tr(`${x.kid} wird in die Landesauswahl berufen. Zum Talenttag kommen sechzig Kinder.`, `${x.kid} is called up for the regional squad. Sixty children come to the talent day.`), 'geschichte'), tr('Sechzig Kinder, und jedes zweite heißt auf dem Rücken wie er.', 'Sixty children, and every other one has his name on the back.')) },
        { label: tr('Kein Aufhebens machen', 'Make no fuss'), run: (c) => (youth(c, 0.025), tr('Seine Eltern bedanken sich dafür mehr als für alles andere.', 'His parents thank you for that more than for anything else.')) },
      ],
      ignore: (c) => (supporters(c, -1), tr('Alle haben gratuliert, nur der Verein nicht. Das Loch in der Jacke ist geflickt, mit einem anderen Wappen.', 'Everyone sent congratulations except the club. The hole in the jacket has been patched, with a different badge.')),
    },
  }),

  ...tale(tr('Die Spielgemeinschaft', 'The joint youth team'), { area: 'jugend', to: 6, make: (c, rng) => ({ club: rng.pick(c.clubs.filter((k) => !k.human)).name }) }, {
    jsg: {
      title: tr('Nur noch sieben Kinder in der C-Jugend', 'Only seven children left in the under-15s'),
      text: (c, x) => tr(`Sieben Kinder, davon zwei Torhüter. Auch ${x.club} hat nur noch acht. Der Jugendleiter sagt das Wort, das keiner hören will: Spielgemeinschaft.`, `Seven children, two of them goalkeepers. ${x.club} are down to eight as well. The youth officer says the words nobody wants to hear: a joint team.`),
      options: [
        { label: tr('Mit dem Nachbarn zusammengehen', 'Join up with the neighbours'), run: (c, x) => (youth(c, 0.02), later(c, 'jsg_farben', 3, x), tr('Fünfzehn Kinder, zwei Trainer, ein Team. Nur die Eltern stehen noch auf zwei Seiten.', 'Fifteen children, two coaches, one team. Only the parents still stand on two sides.')) },
        { label: tr('In der Schule um Kinder werben', 'Recruit at the school'), run: outcome([
          { w: 4, run: (c) => (youth(c, 0.04), tr('Du jonglierst in der Aula. Dreimal. Trotzdem melden sich sechs Kinder an.', 'You do keepy-uppies in the assembly hall. Three. Six children sign up all the same.')) },
          { w: 6, run: (c, x) => (youth(c, -0.01), later(c, 'jsg', 3, x), tr('Zwei kommen, drei gehen zum Handball. Die Frage kommt wieder.', 'Two join, three leave for handball. The question will come back.')) },
        ]) },
        { label: tr('Die Mannschaft abmelden', 'Withdraw the team'), run: (c) => (youth(c, -0.05), supporters(c, -1), tr('Sieben Kinder geben ihre Trikots zurück, gewaschen und gefaltet.', 'Seven children hand back their shirts, washed and folded.')) },
      ],
      ignore: (c) => (youth(c, -0.04), tr('Am Samstag standen fünf Kinder auf dem Platz. Sie haben sich selbst abgemeldet.', 'On Saturday five children were on the pitch. They withdrew themselves.')),
    },
    jsg_farben: {
      title: tr('Und welche Farbe haben die Trikots?', 'And what colour are the shirts?'),
      text: (c, x) => tr(`Die Spielgemeinschaft mit ${x.club} gewinnt. Gestritten wird trotzdem: über die Trikots. Ein Großvater hat mit Austritt gedroht, er ist in keinem der beiden Vereine.`, `The joint team with ${x.club} is winning. There is an argument all the same: about the shirts. A grandfather has threatened to resign; he is a member of neither club.`),
      options: [
        { label: tr('Halb und halb', 'Half and half'), cost: 'trikots', run: (c, x) => (youth(c, 0.03), later(c, 'jsg_name', 4, x), tr('Links ihr, rechts die anderen. Schön ist es nicht. Die Kinder finden es großartig.', 'Left you, right them. It is not pretty. The children think it is brilliant.')) },
        { label: tr('Deren Farben, dafür die Heimspiele hier', 'Their colours, but the home games here'), run: outcome([
          { w: 6, run: (c, x) => (youth(c, 0.02), supporters(c, 1), later(c, 'jsg_name', 4, x), tr('Der Grill läuft bei euch. Das war der bessere Teil des Geschäfts.', 'The barbecue is at your place. That was the better half of the deal.')) },
          { w: 4, run: (c, x) => (backing(c, -3), youth(c, 0.02), later(c, 'jsg_name', 4, x), tr('Im Vereinsheim sagt jemand „Verrat“ und bestellt noch ein Bier.', 'In the clubhouse someone says "treason" and orders another beer.')) },
        ]) },
        { label: tr('Die Kinder entscheiden lassen', 'Let the children decide'), run: (c, x) => (youth(c, 0.025), later(c, 'jsg_name', 4, x), tr('Sie wählen Neongrün. Einstimmig.', 'They choose neon green. Unanimously.')) },
      ],
      ignore: (c, x) => (youth(c, -0.01), later(c, 'jsg_name', 4, x), tr('Keiner hat entschieden. Die Hälfte spielt in Blau, die andere Hälfte auch, aber in einem anderen Blau.', 'Nobody decided. Half of them play in blue, and so does the other half, but in a different blue.')),
    },
    jsg_name: {
      title: tr('Die Mannschaft braucht einen Namen', 'The team needs a name'),
      text: (c, x) => tr(`Auf dem Spielberichtsbogen steht bisher „diverse“. ${x.club} schlägt vor, den eigenen Namen zuerst zu nennen. Alphabetisch, sagen sie.`, `So far the team sheet says "various". ${x.club} suggest putting their own name first. Alphabetical order, they say.`),
      options: [
        { label: tr('Alphabetisch ist alphabetisch', 'Alphabetical is alphabetical'), run: (c, x) => (neighbors(c, 1), youth(c, 0.02), later(c, 'jsg_ende', 7, x), tr('Niemand fragt, in welcher Sprache. Der Frieden hält.', 'Nobody asks in which language. The peace holds.')) },
        { label: tr('Einen ganz neuen Namen', 'A completely new name'), run: outcome([
          { w: 6, run: (c, x) => (youth(c, 0.03), later(c, 'jsg_ende', 7, x), tr('„Die Füchse“. Alle sind zufrieden, auch der Fuchs, der nachts die Eckfahnen holt.', '"The Foxes". Everyone is happy, including the fox who takes the corner flags at night.')) },
          { w: 4, run: (c, x) => (youth(c, 0.01), backing(c, -1), later(c, 'jsg_ende', 7, x), tr('Nach drei Sitzungen heißt sie „Spielgemeinschaft Mitte-West (ehem. Ost)“.', 'After three meetings it is called "Joint Team Centre-West (formerly East)".')) },
        ]) },
      ],
      ignore: (c, x) => (youth(c, -0.01), later(c, 'jsg_ende', 7, x), tr('Der Verband hat einen Namen eingetragen: „N. N.“', 'The association has registered a name: "To be confirmed".')),
    },
    jsg_ende: {
      title: tr('Aus zwei halben Mannschaften ist eine geworden', 'Two half teams have become one'),
      text: (c, x) => tr(`Abschlussgrillen mit ${x.club}. Die Eltern stehen zum ersten Mal auf derselben Seite des Platzes. Der Jugendleiter fragt: War das alles oder machen wir weiter?`, `End-of-year barbecue with ${x.club}. For the first time the parents stand on the same side of the pitch. The youth officer asks: was that it, or do we carry on?`),
      options: [
        { label: tr('Auch die B-Jugend zusammenlegen', 'Merge the under-17s as well'), run: (c, x) => (youth(c, 0.06), chronicle(c, tr(`Die Jugend spielt ab jetzt gemeinsam mit ${x.club}.`, `From now on the youth teams play together with ${x.club}.`), 'geschichte'), tr('Dreißig Kinder, ein Bus. Der Großvater ist jetzt in beiden Vereinen Mitglied.', 'Thirty children, one bus. The grandfather is now a member of both clubs.')) },
        { label: tr('Bei dieser einen Mannschaft belassen', 'Leave it at this one team'), run: (c) => (youth(c, 0.03), neighbors(c, 1), tr('Eine Mannschaft, die funktioniert, fasst man nicht an.', 'You do not touch a team that works.')) },
        { label: tr('Wieder eigene Wege gehen', 'Go separate ways again'), run: outcome([
          { w: 4, run: (c) => (youth(c, 0.03), tr('Es haben sich genug Kinder gemeldet. Zum Abschied gibt es Tränen und einen Tausch der Trikots.', 'Enough children have signed up. There are tears at the farewell, and a swapping of shirts.')) },
          { w: 6, run: (c) => (youth(c, -0.04), tr('Die Hälfte der Kinder geht mit den anderen mit. Es sind jetzt ihre Freunde.', 'Half the children go with the others. They are friends now.')) },
        ]) },
      ],
      ignore: (c) => (youth(c, 0.01), tr('Die Kinder haben einfach weitergespielt. Zusammen.', 'The children simply carried on playing. Together.')),
    },
  }),

  ...tale(tr('Die Getränkekasse', 'The drinks money'), { area: 'verband', to: 6 }, {
    getraenke: {
      title: tr('Die Getränkekasse stimmt nicht', 'The drinks money does not add up'),
      text: () => tr('Laut Strichliste wurden 214 Getränke verkauft, bezahlt sind 171. Laut Kühlschrank fehlen 230.', 'According to the tally 214 drinks were sold and 171 were paid for. According to the fridge 230 are missing.'),
      options: [
        { label: tr('Den Thekendienst einzeln befragen', 'Question the bar staff one by one'), run: outcome([
          { w: 5, run: (c, x) => (later(c, 'getraenke_spur', 2, x), tr('Alle sagen dasselbe, sogar mit denselben Worten. Das macht dich stutzig.', 'They all say the same thing, even in the same words. That makes you wonder.')) },
          { w: 5, run: (c, x) => (supporters(c, -1), later(c, 'getraenke_spur', 3, x), tr('Zwei sind beleidigt und legen den Schlüssel auf den Tresen. Einer schaut sehr lange auf seine Schuhe.', 'Two are offended and put their keys on the counter. One looks at his shoes for a very long time.')) },
        ]) },
        { label: tr('Eine Woche selbst hinter die Theke', 'Work behind the bar yourself for a week'), run: (c, x) => (backing(c, 2), later(c, 'getraenke_spur', 2, x), tr('Du zapfst schief, aber du siehst alles. Vor allem siehst du, wer anschreiben lässt.', 'You pull a poor pint but you see everything. Above all you see who puts things on the slate.')) },
        { label: tr('Die Lücke ausgleichen und schweigen', 'Make up the gap and keep quiet'), cost: 'theke', run: (c, x) => (later(c, 'getraenke_wieder', 4, x), tr('Die Kasse stimmt. Für diesen Monat.', 'The till adds up. For this month.')) },
      ],
      ignore: (c, x) => (backing(c, -2), later(c, 'getraenke_wieder', 3, x), tr('Im Vereinsheim wird gerechnet. Jeder kommt auf einen anderen Verdächtigen.', 'People in the clubhouse are doing sums. Everyone arrives at a different suspect.')),
    },
    getraenke_wieder: {
      title: tr('Wieder fehlen dreiundvierzig Getränke', 'Forty-three drinks are missing again'),
      text: () => tr('Die Lücke ist zurück, auf die Flasche genau. Der Kassenwart hat ein Diagramm gezeichnet. Es sieht aus wie eine Treppe.', 'The gap is back, to the bottle. The treasurer has drawn a chart. It looks like a staircase.'),
      options: [
        { label: tr('Eine Kasse mit Schloss und zwei Schlüsseln', 'A till with a lock and two keys'), cost: 'geldkassette', run: outcome([
          { w: 5, run: (c) => (backing(c, 2), tr('Ab sofort stimmt alles. Wer es war, erfährst du nie. Einer trinkt jetzt Leitungswasser.', 'From then on everything adds up. You never find out who it was. One man now drinks tap water.')) },
          { w: 5, run: (c, x) => (later(c, 'getraenke_spur', 2, x), tr('Die Kasse stimmt, der Kühlschrank nicht. Es ging nie um das Geld.', 'The till adds up, the fridge does not. It was never about the money.')) },
        ]) },
        { label: tr('Jetzt doch nachfragen', 'Ask questions after all'), run: (c, x) => (later(c, 'getraenke_spur', 2, x), tr('Du fragst leise. Die Antwort kommt noch leiser, von ganz hinten am Stammtisch.', 'You ask quietly. The answer comes even more quietly, from the far end of the regulars\' table.')) },
      ],
      ignore: (c) => (backing(c, -4), supporters(c, -1), tr('Das Diagramm hängt jetzt am Schwarzen Brett. Die Treppe ist länger geworden.', 'The chart is now on the notice board. The staircase has got longer.')),
    },
    getraenke_spur: {
      title: tr('Der alte Zeugwart schreibt für andere an', 'The old kit man pays for others'),
      text: () => tr('Er war es, seit Jahren. Wer gerade kein Geld hat, trinkt bei ihm trotzdem: zwei Arbeitslose, eine Witwe, die halbe B-Jugend. Er sagt: „Ich wollte es immer zurücklegen.“', 'It was him, for years. Anyone who is short of money still gets a drink from him: two men out of work, a widow, half the under-17s. He says: "I always meant to put it back."'),
      options: [
        { label: tr('Einen Topf dafür einrichten, ganz offen', 'Set up a fund for it, quite openly'), cost: 'theke', run: (c) => (backing(c, 5), supporters(c, 2), chronicle(c, tr('Im Vereinsheim gibt es ab jetzt das „Getränk für später“: Wer kann, zahlt eins mehr.', 'The clubhouse now has the "drink for later": those who can pay for one extra.'), 'geschichte'), tr('Auf dem Glas steht „Für später“. Nach einer Woche ist mehr drin, als je gefehlt hat.', 'The jar says "For later". After a week there is more in it than was ever missing.')) },
        { label: tr('Ihm verzeihen und die Theke abnehmen', 'Forgive him and take the bar off him'), run: outcome([
          { w: 5, run: (c) => (backing(c, 1), tr('Er gibt dir den Schlüssel. Am nächsten Tag steht er wieder da, zum Gläserspülen.', 'He gives you the key. The next day he is there again, washing glasses.')) },
          { w: 5, run: (c) => (supporters(c, -2), adjustMood(c, -0.03), tr('Er kommt nicht mehr. Erst jetzt merken alle, wer immer die Trikots gefaltet hat.', 'He no longer comes. Only now does everyone notice who always folded the shirts.')) },
        ]) },
        { label: tr('Ab jetzt nur noch bar, ohne Ausnahme', 'Cash only from now on, no exceptions'), run: (c) => (earn(c, tr('Getränkekasse ohne Lücke', 'Drinks money without gaps'), 'theke'), backing(c, -2), tr('Die Kasse stimmt auf den Cent. Der Stammtisch ist kürzer geworden.', 'The till is right to the cent. The regulars\' table has got shorter.')) },
      ],
      ignore: (c) => (backing(c, -2), adjustMood(c, -0.02), tr('Alle wissen es, keiner redet. Der Zeugwart zahlt jetzt jede Woche fünf Euro ein, aus der Rente.', 'Everyone knows, nobody speaks. The kit man now pays in five euros a week from his pension.')),
    },
  }),

  ...tale(tr('Der junge Schiedsrichter', 'The young referee'), { area: 'verband', from: 2, to: 9 }, {
    schiri: {
      title: tr('Der Schiedsrichter war sechzehn', 'The referee was sixteen'),
      text: () => tr('Beim Spiel der B-Jugend hat ein Vater den Schiedsrichter angebrüllt, bis der Junge weinte und abbrach. Der Bericht liegt beim Verband. Der Vater ist Mitglied bei euch.', 'At the under-17s game a father shouted at the referee until the boy cried and called the match off. The report is with the association. The father is a member of your club.'),
      options: [
        { label: tr('Den Vater vorladen, Platzverbot bis auf Weiteres', 'Summon the father and ban him for now'), run: (c, x) => (backing(c, -1), youth(c, 0.02), later(c, 'schiri_vater', 3, x), tr('Er sagt, er habe „nur seine Meinung gesagt“. Die Liste der Wörter ist zwei Seiten lang.', 'He says he "only gave his opinion". The list of words is two pages long.')) },
        { label: tr('Beim Jungen und seinen Eltern entschuldigen', 'Apologise to the boy and his parents'), run: (c, x) => (backing(c, 2), later(c, 'schiri_urteil', 3, x), tr('Du sitzt auf einem Sofa zwischen zwei Katzen. Der Junge sagt: „Ich weiß noch nicht.“', 'You sit on a sofa between two cats. The boy says: "I do not know yet."')) },
        { label: tr('Abwarten, was der Verband schreibt', 'Wait for the association'), run: (c, x) => (backing(c, -2), later(c, 'schiri_urteil', 2, x), tr('Der Verband schreibt schnell. Die Zeitung auch.', 'The association writes quickly. So does the paper.')) },
      ],
      ignore: (c, x) => (backing(c, -3), later(c, 'schiri_urteil', 2, x), tr('Der Vater stand am Samstag wieder am Zaun. Diesmal gab es keinen Schiedsrichter, den man anbrüllen konnte. Es kam keiner.', 'On Saturday the father was at the fence again. This time there was no referee to shout at. None had come.')),
    },
    schiri_urteil: {
      title: tr('Post vom Sportgericht', 'Mail from the sports tribunal'),
      text: () => tr('Das Spiel ist verloren gewertet, dazu eine Geldstrafe. Im letzten Absatz steht, ein eigener Vorschlag des Vereins könne berücksichtigt werden.', 'The match is awarded against you, plus a fine. The last paragraph says that a proposal from the club itself could be taken into account.'),
      options: [
        { label: tr('Zahlen und einen Ordner an jedes Jugendspiel stellen', 'Pay and put a steward at every youth game'), cost: 'sportgericht', run: (c, x) => (youth(c, 0.03), later(c, 'schiri_zurueck', 6, x), tr('Der Ordner ist 71 und hat drei Kinder großgezogen. Ein Blick genügt.', 'The steward is 71 and has raised three children. One look is enough.')) },
        { label: tr('Statt Geld einen Tag für Schiedsrichter anbieten', 'Offer a referees\' day instead of money'), run: outcome([
          { w: 6, run: (c, x) => (youth(c, 0.03), supporters(c, 1), later(c, 'schiri_zurueck', 5, x), tr('Zwanzig Eltern pfeifen je zehn Minuten. Danach ist es sehr still am Zaun.', 'Twenty parents referee ten minutes each. After that it is very quiet at the fence.')) },
          { w: 4, run: (c, x) => (pay(c, tr('Geldstrafe des Sportgerichts', 'Fine from the sports tribunal'), 'sportgericht'), later(c, 'schiri_zurueck', 6, x), tr('Das Gericht findet die Idee gut. Die Strafe findet es auch gut.', 'The tribunal likes the idea. It likes the fine as well.')) },
        ]) },
        { label: tr('Einspruch einlegen', 'Appeal'), run: outcome([
          { w: 3, run: (c) => (backing(c, -1), tr('Die Strafe wird halbiert, das Kopfschütteln verdoppelt.', 'The fine is halved, the head-shaking doubled.')) },
          { w: 7, run: (c) => (pay(c, tr('Geldstrafe des Sportgerichts', 'Fine from the sports tribunal'), 'sportgericht'), pay(c, tr('Verfahrenskosten', 'Costs of the proceedings'), 'gefehlt'), backing(c, -3), tr('Abgelehnt. In der Begründung steht das Wort „ausgerechnet“.', 'Rejected. The ruling contains the word "of all clubs".')) },
        ]) },
      ],
      ignore: (c) => (pay(c, tr('Geldstrafe des Sportgerichts', 'Fine from the sports tribunal'), 'sportgericht'), pay(c, tr('Verfahrenskosten', 'Costs of the proceedings'), 'gefehlt'), backing(c, -2), tr('Keine Antwort ist auch eine Antwort. Das Gericht hat sie berechnet.', 'No answer is an answer too. The tribunal has put a price on it.')),
    },
    schiri_vater: {
      title: tr('Der Vater will mit dir reden', 'The father wants to talk to you'),
      text: () => tr('Er steht vor der Tür, ohne Jacke. „Ich habe das Video gesehen“, sagt er. „Ich habe mich nicht erkannt.“', 'He is at the door without a coat. "I have seen the video," he says. "I did not recognise myself."'),
      options: [
        { label: tr('Er soll selbst pfeifen lernen', 'He should learn to referee himself'), cost: 'lehrgang', run: outcome([
          { w: 7, run: (c, x) => (youth(c, 0.05), later(c, 'schiri_zurueck', 5, x), tr('Er pfeift die E-Jugend. Nach zehn Minuten entschuldigt er sich bei allen Schiedsrichtern der Welt.', 'He referees the under-11s. After ten minutes he apologises to every referee in the world.')) },
          { w: 3, run: (c, x) => (youth(c, 0.01), later(c, 'schiri_zurueck', 6, x), tr('Er fällt durch die Prüfung, an der Abseitsregel. Er ist jetzt sehr still, wenn andere pfeifen.', 'He fails the exam, on the offside rule. He is now very quiet when others referee.')) },
        ]) },
        { label: tr('Entschuldigung beim Jungen, dann ist es gut', 'An apology to the boy, then it is settled'), run: (c, x) => (backing(c, 2), later(c, 'schiri_zurueck', 4, x), tr('Er fährt hin. Er bleibt zwei Stunden. Die Katzen mögen ihn.', 'He drives over. He stays for two hours. The cats like him.')) },
        { label: tr('Das Platzverbot bleibt', 'The ban stands'), run: (c, x) => (backing(c, 1), youth(c, 0.01), later(c, 'schiri_zurueck', 6, x), tr('Er nickt. Samstags steht er jetzt hinter der Hecke und klatscht, für beide Seiten.', 'He nods. On Saturdays he now stands behind the hedge and claps, for both sides.')) },
      ],
      ignore: (c) => (backing(c, -2), tr('Er hat eine Stunde gewartet und einen Zettel dagelassen. Darauf steht „Entschuldigung“. Er hat ausgetreten.', 'He waited an hour and left a note. It says "Sorry". He has left the club.')),
    },
    schiri_zurueck: {
      title: tr('Er hat sich wieder für euch eingeteilt', 'He has put himself down for you again'),
      text: () => tr('Der junge Schiedsrichter pfeift am Samstag bei euch. Freiwillig. Seine Eltern stehen am Zaun, und alle schauen, was der Verein jetzt macht.', 'The young referee has your game on Saturday. Voluntarily. His parents are at the fence, and everyone is watching what the club does now.'),
      options: [
        { label: tr('Ein Spalier vor dem Anpfiff', 'A guard of honour before kick-off'), run: (c) => (youth(c, 0.03), supporters(c, 2), chronicle(c, tr('Ein junger Schiedsrichter kommt zurück, und der ganze Verein steht Spalier.', 'A young referee returns and the whole club forms a guard of honour.'), 'geschichte'), tr('Zweiundzwanzig Spieler klatschen. In der dritten Minute pfeift er Elfmeter gegen euch. Keiner sagt ein Wort.', 'Twenty-two players clap. In the third minute he gives a penalty against you. Nobody says a word.')) },
        { label: tr('Einen erfahrenen Paten an seine Seite stellen', 'Give him an experienced mentor'), run: (c) => (youth(c, 0.04), backing(c, 2), tr('Ein alter Hase steht jedes Spiel am Rand und nickt. Zwei weitere Jugendliche melden sich zum Lehrgang.', 'An old hand stands on the touchline every game and nods. Two more youngsters sign up for the course.')) },
        { label: tr('Ganz normal behandeln', 'Treat him like anyone else'), run: outcome([
          { w: 7, run: (c) => (youth(c, 0.02), tr('Ein ruhiges Spiel. Genau das hatte er sich gewünscht.', 'A quiet game. That is exactly what he had wished for.')) },
          { w: 3, run: (c) => (backing(c, -1), tr('Ein ruhiges Spiel. Seine Eltern hätten sich einen Satz gewünscht.', 'A quiet game. His parents would have liked a sentence.')) },
        ]) },
      ],
      ignore: (c) => (backing(c, -1), tr('Er hat gepfiffen, und er hat gut gepfiffen. Vom Vorstand war niemand da.', 'He refereed, and he refereed well. Nobody from the board was there.')),
    },
  }),

  ...tale(tr('Die Lehrerin von gegenüber', 'The teacher across the road'), { area: 'nachbarn' }, {
    spende: {
      title: tr('Eine Nachbarin ist schwer krank', 'A neighbour is seriously ill'),
      text: () => tr('Die Lehrerin von gegenüber hat Blutkrebs und braucht eine Stammzellspende. Ihr Kollegium fragt, ob es im Vereinsheim nach Spendern suchen darf. Ein Wattestäbchen, fünf Minuten.', 'The teacher across the road has blood cancer and needs a stem cell donation. Her colleagues ask whether they may look for donors in the clubhouse. One cotton swab, five minutes.'),
      options: [
        { label: tr('Ja, und der Verein zahlt die ersten Registrierungen', 'Yes, and the club pays for the first registrations'), cost: 'registrierung', run: (c, x) => (neighbors(c, 1), backing(c, 3), later(c, 'spende_tag', 3, x), tr('Die Lehrer haben Plakate gemalt. Auf jedem ist ein Fußball, obwohl keiner von ihnen Fußball mag.', 'The teachers have painted posters. There is a football on each, although none of them likes football.')) },
        { label: tr('Ja, die ganze Mannschaft macht mit', 'Yes, the whole team will take part'), run: (c, x) => (neighbors(c, 1), adjustMood(c, 0.03), later(c, 'spende_tag', 3, x), tr('Der Kapitän trägt sich als Erster ein. Hinter ihm stehen alle, auch der mit der Angst vor Wattestäbchen.', 'The captain signs up first. Everyone is behind him, including the one who is scared of cotton swabs.')) },
        { label: tr('Leider kein freier Termin', 'Sorry, no free date'), run: (c) => (neighbors(c, -1), backing(c, -3), tr('Sie nehmen die Turnhalle. Die halbe Mannschaft geht trotzdem hin.', 'They use the gymnasium. Half the team goes anyway.')) },
      ],
      ignore: (c) => (neighbors(c, -1), backing(c, -3), tr('Das Kollegium hat keine Antwort bekommen. Der Hausmeister der Schule hat an einem Nachmittag geschafft, was ihr nicht geschafft habt.', 'The teachers got no answer. In one afternoon the school caretaker managed what you did not.')),
    },
    spende_tag: {
      title: tr('Die Schlange reicht bis zum Elfmeterpunkt', 'The queue reaches the penalty spot'),
      text: () => tr('Heute ist der Tag der Registrierung. Im Vereinsheim riecht es nach Kaffee. Draußen stehen Leute, die noch nie auf einem Sportplatz waren.', 'Today is registration day. The clubhouse smells of coffee. Outside are people who have never been to a football ground before.'),
      options: [
        { label: tr('Selbst in der Schlange stehen und mit allen reden', 'Stand in the queue and talk to everyone'), run: outcome([
          { w: 4, run: (c, x) => (supporters(c, 3), neighbors(c, 1), later(c, 'spende_treffer', 9, x), tr('Zwei Stunden, hundert Gespräche, ein Wattestäbchen. Drei treten nebenbei in den Förderverein ein.', 'Two hours, a hundred conversations, one cotton swab. Three people join the supporters\' club along the way.')) },
          { w: 6, run: (c, x) => (supporters(c, 3), neighbors(c, 1), later(c, 'spende_brief', 9, x), tr('Zwei Stunden, hundert Gespräche, ein Wattestäbchen. Drei treten nebenbei in den Förderverein ein.', 'Two hours, a hundred conversations, one cotton swab. Three people join the supporters\' club along the way.')) },
        ]) },
        { label: tr('Den Gegner vom Sonntag dazuholen', 'Bring in Sunday\'s opponents'), run: outcome([
          { w: 5, run: (c, x) => (neighbors(c, 1), adjustMood(c, 0.03), later(c, 'spende_treffer', 9, x), tr('Sie kommen mit zwei Bussen. Zum ersten Mal stellt sich jemand freiwillig hinter euch an.', 'They come in two coaches. For the first time someone queues up behind you of their own accord.')) },
          { w: 5, run: (c, x) => (neighbors(c, 1), adjustMood(c, 0.03), later(c, 'spende_brief', 9, x), tr('Sie kommen mit zwei Bussen. Zum ersten Mal stellt sich jemand freiwillig hinter euch an.', 'They come in two coaches. For the first time someone queues up behind you of their own accord.')) },
        ]) },
      ],
      ignore: (c, x) => (backing(c, -1), later(c, 'spende_brief', 9, x), tr('Der Tag lief auch ohne dich. Gefragt haben trotzdem alle, wo du bist.', 'The day went well without you. Everyone asked where you were all the same.')),
    },
    spende_treffer: {
      title: tr('Einer von euch passt', 'One of you is a match'),
      text: () => tr('Nicht für die Lehrerin, für sie fand sich jemand aus Portugal. Aber ein Mitglied aus eurer Zweiten passt zu einem Menschen, den hier keiner kennt. Er soll in zwei Wochen spenden.', 'Not for the teacher; a donor in Portugal was found for her. But a member of your second team is a match for someone nobody here knows. He is to donate in two weeks.'),
      options: [
        { label: tr('Ihn hinfahren und dabeibleiben', 'Drive him there and stay with him'), cost: 'fahrgeld', run: (c) => (backing(c, 4), supporters(c, 2), chronicle(c, tr('Ein Spieler der Zweiten spendet Stammzellen für einen Unbekannten.', 'A second-team player donates stem cells to a stranger.'), 'geschichte'), tr('Vier Stunden, ein Pflaster, ein Käsebrot. Auf dem Heimweg sagt er: „Das war mein wichtigstes Spiel.“', 'Four hours, one plaster, one cheese sandwich. On the way home he says: "That was my most important game."')) },
        { label: tr('Der ganze Verein schreibt eine Karte', 'The whole club signs a card'), run: (c) => (neighbors(c, 1), adjustMood(c, 0.04), chronicle(c, tr('Ein Spieler der Zweiten spendet Stammzellen für einen Unbekannten.', 'A second-team player donates stem cells to a stranger.'), 'geschichte'), tr('Die Karte darf keine Namen enthalten. Darauf steht jetzt: „Von elf Leuten und einem Ball.“', 'The card must not contain names. It now says: "From eleven people and a ball."')) },
      ],
      ignore: (c) => (backing(c, -2), tr('Er ist allein hingefahren und hat am Sonntag erzählt, wie es war. Ihr habt zugehört. Spät.', 'He went on his own and told you about it on Sunday. You listened. Late.')),
    },
    spende_brief: {
      title: tr('Ein Brief von gegenüber', 'A letter from across the road'),
      text: () => tr('Es hat sich ein Spender gefunden, nicht hier, sondern in Portugal. Die Lehrerin schreibt, sie sieht vom Krankenzimmer aus keinen Sportplatz und vermisst sogar die Tröte.', 'A donor has been found, not here but in Portugal. The teacher writes that she cannot see a football pitch from her hospital room and even misses the horn.'),
      options: [
        { label: tr('Die Tröte aufnehmen und ihr schicken', 'Record the horn and send it to her'), run: (c) => (neighbors(c, 2), adjustMood(c, 0.03), tr('Zwölf Sekunden Tröte, dazu der Torjubel von Sonntag. Sie spielt es jeden Abend ab. Die Station hat sich beschwert.', 'Twelve seconds of horn plus Sunday\'s goal celebration. She plays it every evening. The ward has complained.')) },
        { label: tr('Eine Jahreskarte für die Zeit danach', 'A season ticket for afterwards'), run: (c) => (neighbors(c, 1), supporters(c, 1), chronicle(c, tr('Die Lehrerin von gegenüber ist wieder gesund. Beim Heimspiel hat sie einen festen Platz.', 'The teacher across the road is well again. She has a seat of her own at home games.'), 'geschichte'), tr('Im Frühjahr sitzt sie da, mit Decke und Strichliste. Beim ersten Tor ist sie lauter als die Tröte.', 'In spring she is there with a blanket and a tally sheet. At the first goal she is louder than the horn.')) },
      ],
      ignore: (c) => (neighbors(c, -1), tr('Der Brief lag unter dem Haushaltsplan. Der Platzkassierer hat geantwortet, in deinem Namen.', 'The letter was under the budget. The gateman answered it, in your name.')),
    },
  }),

  ...tale(tr('Der Gönner', 'The patron'), { area: 'verband', from: 4, to: 9, make: (c, rng) => ({ name: rng.pick(PATRONS) }) }, {
    goenner: {
      title: tr('Ein Herr mit einem Umschlag', 'A man with an envelope'),
      text: (c, x) => tr(`Bauunternehmer ${x.name} will die Erste bezahlen: jeden Monat ein Umschlag, ohne Vertrag. „Ich will nur ein bisschen mitreden.“`, `Builder ${x.name} wants to pay for the first team: an envelope every month, no contract. "I only want a little say."`),
      options: [
        { label: tr('Nur mit Vertrag und fester Summe', 'Only with a contract and a fixed sum'), run: outcome([
          { w: 7, run: (c, x) => (earn(c, tr(`Spende ${x.name}`, `Donation ${x.name}`), 'goenner'), backing(c, 2), later(c, 'goenner_rede', 4, x), tr('Er liest jede Zeile, unterschreibt und steckt den Kugelschreiber ein. Deinen.', 'He reads every line, signs and pockets the pen. Yours.')) },
          { w: 3, run: (c) => (backing(c, 2), tr('„Dann eben nicht.“ Der Umschlag verschwindet wieder in der Jacke. Man sah, dass er dick war.', '"Then forget it." The envelope goes back into his jacket. You could see it was thick.')) },
        ]) },
        { label: tr('Den Umschlag nehmen', 'Take the envelope'), run: (c, x) => (earn(c, tr(`Umschlag ${x.name}`, `Envelope ${x.name}`), 'goennerVoll'), backing(c, -3), later(c, 'goenner_rede', 3, x), tr('Der Kassenwart fragt, wie er das verbuchen soll. Du sagst: „Unter Umschlag.“', 'The treasurer asks how to enter it. You say: "Under envelope."')) },
        { label: tr('Ablehnen', 'Decline'), run: (c) => (supporters(c, 2), backing(c, 1), adjustMood(c, -0.02), tr('Die Mitglieder klatschen. Die Erste klatscht etwas leiser.', 'The members applaud. The first team applauds a little more quietly.')) },
      ],
      ignore: (c) => (adjustMood(c, -0.03), tr('Er hat den Umschlag dem Nachbarverein gegeben. Dort gibt es jetzt neue Trainingsanzüge.', 'He gave the envelope to the club next door. They now have new tracksuits.')),
    },
    goenner_rede: {
      title: tr('Der Gönner hat eine Aufstellung geschickt', 'The patron has sent a line-up'),
      text: (c, x) => tr(`Auf kariertem Papier, mit Pfeilen. Im Sturm spielt der Neffe von ${x.name}. Er hat noch nie Fußball gespielt, aber er hat Schuhe.`, `On squared paper, with arrows. Up front is ${x.name}'s nephew. He has never played football, but he has boots.`),
      options: [
        { label: tr('Dem Trainer weitergeben', 'Pass it on to the manager'), if: (c) => !!c.hired, run: (c, x) => (earn(c, tr(`Spende ${x.name}`, `Donation ${x.name}`), 'goenner'), happy(c, -14), adjustMood(c, -0.04), later(c, 'goenner_ende', 5, x), tr('Der Trainer faltet daraus ein Flugzeug. Es fliegt weit, bis in die Zeitung.', 'The manager folds it into a paper plane. It flies a long way, as far as the newspaper.')) },
        { label: tr('Freundlich zurückgeben', 'Hand it back politely'), run: outcome([
          { w: 6, run: (c, x) => (happy(c, 6), later(c, 'goenner_ende', 7, x), tr('Er lacht. „Einen Versuch war es wert.“ Der Neffe ist sehr erleichtert.', 'He laughs. "It was worth a try." The nephew is very relieved.')) },
          { w: 4, run: (c) => (happy(c, 6), adjustMood(c, -0.02), tr('Er ist beleidigt und geht. Die Umschläge gehen mit.', 'He is offended and leaves. The envelopes leave with him.')) },
        ]) },
        { label: tr('Ihm ein Amt geben: Grillmeister', 'Give him an office: master of the grill'), run: (c, x) => (supporters(c, 2), happy(c, 3), later(c, 'goenner_ende', 7, x), tr('Mit Schürze und Schild. Am Grill redet ihm keiner rein, und er keinem auf dem Platz.', 'With an apron and a sign. Nobody tells him what to do at the grill, and he tells nobody what to do on the pitch.')) },
      ],
      ignore: (c, x) => (happy(c, -8), later(c, 'goenner_ende', 5, x), tr('Keiner hat Nein gesagt. Am Sonntag stand der Neffe umgezogen in der Kabine.', 'Nobody said no. On Sunday the nephew was in the dressing room, changed and ready.')),
    },
    goenner_ende: {
      title: tr('Diesen Monat kommt kein Umschlag', 'No envelope this month'),
      text: (c, x) => tr(`Auf zwei Baustellen von ${x.name} stehen die Kräne still. Er geht nicht ans Telefon. In der Kabine fragt man nach der Prämie.`, `The cranes on two of ${x.name}'s building sites have stopped. He is not answering the phone. In the dressing room they are asking about the bonus.`),
      options: [
        { label: tr('Die Prämien übernimmt der Verein', 'The club pays the bonuses'), cost: 'praemie', run: (c) => (adjustMood(c, 0.05), backing(c, 1), tr('Die Mannschaft weiß das zu schätzen. Der Kassenwart weiß, was es gekostet hat.', 'The team appreciates it. The treasurer knows what it cost.')) },
        { label: tr('Der Mannschaft reinen Wein einschenken', 'Tell the team the truth'), run: outcome([
          { w: 6, run: (c) => (adjustMood(c, 0.03), backing(c, 2), tr('Kurze Stille. Dann sagt der Kapitän: „Wir spielen ja nicht für Umschläge.“ Zwei schauen zur Decke.', 'A short silence. Then the captain says: "We do not play for envelopes." Two men look at the ceiling.')) },
          { w: 4, run: (c) => (adjustMood(c, -0.06), tr('Drei haben schon einen Urlaub gebucht. Sie buchen ihn im Training um.', 'Three have already booked holidays. They rebook them during training.')) },
        ]) },
        { label: tr('Hinfahren und fragen, wie es ihm geht', 'Drive over and ask how he is'), run: (c, x) => (backing(c, 3), supporters(c, 2), chronicle(c, tr(`${x.name} gibt kein Geld mehr, aber jeden Samstag Würstchen.`, `${x.name} no longer gives money, but sausages every Saturday.`), 'geschichte'), tr('Nicht gut. Aber am Samstag steht er am Grill. Er sagt, das sei das erste Mal, dass ihn jemand ohne Rechnung besucht.', 'Not well. But on Saturday he is at the grill. He says it is the first time anyone has visited him without an invoice.')) },
      ],
      ignore: (c) => (adjustMood(c, -0.06), backing(c, -2), tr('Die Prämie kam nicht, die Erklärung auch nicht. In der Kabine hängt jetzt ein leerer Umschlag.', 'The bonus did not come, nor did an explanation. An empty envelope now hangs in the dressing room.')),
    },
  }),

  ...tale(tr('Der Investor', 'The investor'), { area: 'verband', from: 10, make: (c, rng) => ({ firm: rng.pick(FUNDS) }) }, {
    investor: {
      title: tr('Vier Anzüge und ein Laptop', 'Four suits and a laptop'),
      text: (c, x) => tr(`${x.firm} will Anteile an der Profiabteilung kaufen. Die Mehrheit der Stimmen muss beim Verein bleiben, so steht es in den Regeln. „Das lässt sich gestalten“, sagt einer.`, `${x.firm} want to buy a stake in the professional section. The rules say that the majority of votes must stay with the club. "That can be arranged," says one of them.`),
      options: [
        { label: tr('Die Unterlagen prüfen lassen', 'Have the papers checked'), cost: 'agentur', run: (c, x) => (later(c, 'investor_papier', 4, x), tr('Drei Aktenkoffer wandern in ein Büro im vierten Stock. Dort wird jetzt gelesen.', 'Three briefcases travel to an office on the fourth floor. Someone is reading there now.')) },
        { label: tr('Zuerst die Mitglieder fragen', 'Ask the members first'), run: (c, x) => (backing(c, 2), later(c, 'investor_votum', 4, x), tr('Die vier Anzüge fragen, wie viele Mitglieder das sind. Dann fragen sie, ob das ernst gemeint ist.', 'The four suits ask how many members there are. Then they ask whether you are serious.')) },
        { label: tr('Absagen: Der Verein gehört den Mitgliedern', 'Decline: the club belongs to its members'), run: (c) => (backing(c, 4), supporters(c, 2), happy(c, -4), tr('In der Kurve hängt ein Spruchband mit deinem Satz. Der Trainer hätte gern zwei Außenverteidiger gehabt.', 'There is a banner with your sentence in the end. The manager would have liked two full backs.')) },
      ],
      ignore: (c) => (backing(c, -2), tr('Die vier Anzüge haben ihre eigene Pressekonferenz gegeben. Vor eurem Stadion.', 'The four suits held their own press conference. Outside your ground.')),
    },
    investor_papier: {
      title: tr('Auf Seite 61 steht es', 'It is on page 61'),
      text: (c, x) => tr(`Das Gutachten ist da. ${x.firm} will in Wahrheit das letzte Wort beim Trainer, beim Wappen und bei den Anstoßzeiten. Steht klein gedruckt, im Anhang C.`, `The report has arrived. What ${x.firm} really want is the last word on the manager, the badge and the kick-off times. In small print, in Appendix C.`),
      options: [
        { label: tr('Nachverhandeln, rote Linien auf den Tisch', 'Renegotiate, red lines on the table'), run: outcome([
          { w: 6, run: (c, x) => (backing(c, 2), later(c, 'investor_votum', 4, x), tr('Anhang C fliegt raus. Der vierte Anzug auch, er hatte ihn geschrieben.', 'Appendix C is out. So is the fourth suit, who had written it.')) },
          { w: 4, run: (c) => (backing(c, 2), tr('Die Gegenseite klappt den Laptop zu. Sie kaufen jetzt einen Eishockeyverein.', 'The other side closes the laptop. They are buying an ice hockey club instead.')) },
        ]) },
        { label: tr('Abbrechen und das Gutachten veröffentlichen', 'Break it off and publish the report'), run: (c) => (backing(c, 4), supporters(c, 2), tr('Seite 61 wird in der Kurve vorgelesen. Im Chor.', 'Page 61 is read aloud in the end. In chorus.')) },
        { label: tr('Trotzdem unterschreiben', 'Sign it anyway'), run: (c, x) => (earn(c, `${tr('Einstieg', 'Investment')} ${x.firm}`, 'investor'), backing(c, -14), supporters(c, -5), happy(c, 6), later(c, 'investor_idee', 6, x), tr('Der Sekt ist noch nicht warm, da stehen schon dreihundert Leute vor der Geschäftsstelle. Nicht zum Anstoßen.', 'The sparkling wine is not yet warm when three hundred people are outside the office. Not to raise a glass.')) },
      ],
      ignore: (c) => (backing(c, -3), tr('Das Gutachten lag auf deinem Tisch. Jemand hat es kopiert, und jetzt lesen es alle.', 'The report lay on your desk. Somebody copied it and now everyone is reading it.')),
    },
    investor_votum: {
      title: tr('Die Mitglieder stimmen ab', 'The members vote'),
      text: (c, x) => tr(`Außerordentliche Versammlung, volle Halle, ein Tagesordnungspunkt: ${x.firm}. Alle warten darauf, was du sagst.`, `An extraordinary meeting, a full hall, one item on the agenda: ${x.firm}. Everyone is waiting to hear what you say.`),
      options: [
        { label: tr('Für den Einstieg werben', 'Argue for the deal'), run: outcome([
          { w: 5, run: (c, x) => (earn(c, `${tr('Einstieg', 'Investment')} ${x.firm}`, 'investor'), backing(c, -4), later(c, 'investor_idee', 6, x), tr('52 Prozent dafür. Zwei Ehrenmitglieder geben ihre Nadel zurück, eines davon aus Versehen.', '52 per cent in favour. Two honorary members hand back their pins, one of them by mistake.')) },
          { w: 5, run: (c) => (backing(c, -7), tr('48 Prozent dafür. Jemand stimmt die Vereinshymne an, und du singst mit, was sollst du machen.', '48 per cent in favour. Someone starts the club anthem and you sing along, what else can you do.')) },
        ]) },
        { label: tr('Die Zahlen zeigen und neutral bleiben', 'Show the figures and stay neutral'), run: outcome([
          { w: 4, run: (c, x) => (earn(c, `${tr('Einstieg', 'Investment')} ${x.firm}`, 'investor'), backing(c, 1), later(c, 'investor_idee', 6, x), tr('Knapp dafür, ohne Pfiffe. Das Protokoll ist elf Seiten lang und unterschrieben.', 'Narrowly in favour, without boos. The minutes are eleven pages long, and signed.')) },
          { w: 6, run: (c) => (backing(c, 3), tr('Dagegen. Man dankt dir für die klaren Zahlen und lehnt sie ab.', 'Against. They thank you for the clear figures and reject them.')) },
        ]) },
        { label: tr('Davon abraten', 'Advise against it'), run: (c) => (backing(c, 5), supporters(c, 2), chronicle(c, tr('Die Mitglieder lehnen einen Investor ab.', 'The members turn down an investor.'), 'geschichte'), tr('91 Prozent dagegen. Die restlichen neun hatten die Karte falsch herum gehalten.', '91 per cent against. The other nine were holding their cards upside down.')) },
      ],
      ignore: (c) => (backing(c, -6), tr('Der Präsident fehlte. Die Versammlung hat vertagt und darüber abgestimmt, wie sie das findet.', 'The president was missing. The meeting adjourned and voted on what it thought of that.')),
    },
    investor_idee: {
      title: tr('Der Investor hat Ideen', 'The investor has ideas'),
      text: (c, x) => tr(`${x.firm} schlägt vor: eine Halbzeitshow mit Feuerwerk, ein Maskottchen mit eigener Marke und ein Heimspiel in Übersee.`, `${x.firm} suggest a half-time show with fireworks, a mascot with its own brand and a home game overseas.`),
      options: [
        { label: tr('Nein, so steht es im Vertrag', 'No, that is what the contract says'), run: outcome([
          { w: 6, run: (c) => (backing(c, 5), tr('Sie lesen nach. Es steht tatsächlich da. Der dritte Anzug ruft den vierten an.', 'They look it up. It really does say so. The third suit rings the fourth.')) },
          { w: 4, run: (c) => (backing(c, 2), happy(c, -4), tr('Sie fügen sich und streichen dafür das Wintertrainingslager.', 'They give in and cancel the winter training camp in return.')) },
        ]) },
        { label: tr('Die Halbzeitshow, mehr nicht', 'The half-time show, no more'), run: outcome([
          { w: 5, run: (c) => (earn(c, tr('Halbzeitshow', 'Half-time show'), 'show'), backing(c, -1), tr('Sieben Minuten Nebel. In der 50. Minute fällt ein Tor, das niemand gesehen hat.', 'Seven minutes of smoke. In the 50th minute there is a goal that nobody saw.')) },
          { w: 5, run: (c) => (earn(c, tr('Halbzeitshow', 'Half-time show'), 'show'), ground(c, -0.05), backing(c, -3), tr('Die Kurve pfeift lauter, als die Anlage kann. Das Feuerwerk hat den Elfmeterpunkt getroffen.', 'The end boos louder than the sound system can play. The fireworks hit the penalty spot.')) },
        ]) },
        { label: tr('Alles machen', 'Do it all'), run: (c) => (earn(c, tr('Spiel in Übersee', 'Game overseas'), 'uebersee'), backing(c, -9), supporters(c, -3), team(c, -0.03), tr('Elf Stunden Flug für neunzig Minuten. In der Heimkurve hängt ein Spruchband: „Gute Reise.“', 'An eleven-hour flight for ninety minutes. In the home end hangs a banner: "Have a nice trip."')) },
      ],
      ignore: (c) => (backing(c, -5), tr('Der Investor hat das Schweigen als Zusage gewertet. Das Maskottchen heißt jetzt „Scoory“.', 'The investor took silence for a yes. The mascot is now called "Scoory".')),
    },
  }),

  ...tale(tr('Der Plauderer', 'The leak'), { area: 'kabine', from: 5 }, {
    plauderer: {
      title: tr('Aus der Kabine steht alles in der Zeitung', 'Everything from the dressing room is in the paper'),
      text: (c) => tr(`„${paperOf(c.level ?? 1).name}“ druckt die Aufstellung vom Sonntag. Mit der Begründung des Trainers. Wörtlich, samt Räuspern.`, `"${paperOf(c.level ?? 1).name}" prints Sunday's line-up. With the manager's reasoning. Word for word, including the cough.`),
      options: [
        { label: tr('Eine Falle stellen: jedem etwas anderes erzählen', 'Set a trap: tell everyone something different'), run: (c, x) => (later(c, 'plauderer_falle', 3, x), tr('Dem Physio sagst du, ihr spielt mit fünf Stürmern. Dem Busfahrer, der Torwart höre auf. Jetzt heißt es warten.', 'You tell the physio that you will play five strikers. You tell the bus driver that the goalkeeper is retiring. Now you wait.')) },
        { label: tr('Offen in der Kabine ansprechen', 'Raise it openly in the dressing room'), run: outcome([
          { w: 5, run: (c) => (adjustMood(c, 0.03), happy(c, 4), tr('Einer meldet sich: Er telefoniert nach dem Training immer mit seiner Mutter. Seine Mutter telefoniert auch gern.', 'One man owns up: he always rings his mother after training. His mother likes ringing people too.')) },
          { w: 5, run: (c, x) => (adjustMood(c, -0.04), later(c, 'plauderer_falle', 4, x), tr('Keiner sagt etwas. Auch das steht am nächsten Tag in der Zeitung.', 'Nobody says a word. That is in the paper the next day too.')) },
        ]) },
        { label: tr('Mit der Redaktion reden', 'Talk to the newsroom'), run: outcome([
          { w: 5, run: (c) => (happy(c, 3), backing(c, 2), tr('Ihr einigt euch: ein Interview im Monat, dafür keine Aufstellung vor Samstag.', 'You agree: one interview a month in return for no line-up before Saturday.')) },
          { w: 5, run: (c, x) => (happy(c, -3), later(c, 'plauderer_falle', 3, x), tr('„Quellenschutz.“ Man bietet dir Kekse an und ein Abo.', '"We protect our sources." They offer you biscuits and a subscription.')) },
        ]) },
      ],
      ignore: (c, x) => (happy(c, -6), adjustMood(c, -0.03), later(c, 'plauderer_falle', 4, x), tr('Diese Woche stand auch die Ansprache in der Zeitung. Der Trainer redet jetzt nur noch mit Handzeichen.', 'This week the team talk was in the paper as well. The manager now speaks only in hand signals.')),
    },
    plauderer_falle: {
      title: tr('Die Falle ist zugeschnappt', 'The trap has sprung'),
      text: () => tr('In der Zeitung steht, ihr spielt am Sonntag mit fünf Stürmern. Das wusste nur einer: der Physio. Seine Schwägerin arbeitet in der Redaktion.', 'The paper says you will play five strikers on Sunday. Only one person knew that: the physio. His sister-in-law works in the newsroom.'),
      options: [
        { label: tr('Unter vier Augen reden', 'Talk in private'), run: outcome([
          { w: 7, run: (c) => (happy(c, 5), adjustMood(c, 0.03), tr('Er wird rot. Beim Sonntagsbraten sei ihm das immer so herausgerutscht. Ab jetzt redet er dort über das Wetter.', 'He blushes. It always slipped out over Sunday lunch. From now on he will talk about the weather.')) },
          { w: 3, run: (c) => (adjustMood(c, -0.03), tr('Er kündigt, gekränkt. Die Schwägerin schreibt darüber einen sehr genauen Artikel.', 'He resigns, hurt. His sister-in-law writes a very precise article about it.')) },
        ]) },
        { label: tr('Ihn ab jetzt gezielt füttern', 'Feed him on purpose from now on'), run: outcome([
          { w: 5, run: (c) => (team(c, 0.02), adjustMood(c, 0.03), tr('Der Gegner bereitet sich auf fünf Stürmer vor. Es kommen zwei. Ihr habt selten so viel Platz gehabt.', 'The opponents prepare for five strikers. Two turn up. You have rarely had so much space.')) },
          { w: 5, run: (c) => (happy(c, -3), tr('Der Trainer verliert den Überblick, was stimmt. Am Sonntag stehen vier Stürmer in der Kabine und ein Torwart zu wenig.', 'The manager loses track of what is true. On Sunday there are four strikers in the dressing room and one goalkeeper too few.')) },
        ]) },
        { label: tr('Vor allen zur Rede stellen', 'Confront him in front of everyone'), run: (c) => (adjustMood(c, -0.04), backing(c, 2), tr('Die Kabine ist sehr still. Massieren lassen will sich in dieser Woche keiner.', 'The dressing room is very quiet. Nobody wants a massage this week.')) },
      ],
      ignore: (c) => (happy(c, -6), tr('Der Physio weiß, dass du es weißt. Jetzt steht auch das in der Zeitung.', 'The physio knows that you know. Now that is in the paper too.')),
    },
  }),

  ...tale(tr('Die Steuerprüfung', 'The tax audit'), { area: 'verband', from: 4, to: 9 }, {
    steuer: {
      title: tr('Das Finanzamt kündigt sich an', 'The tax office announces a visit'),
      text: () => tr('Prüfung in vier Wochen. Gefragt sind alle Belege der letzten drei Jahre: Fahrgeld, Festzelt und, in Anführungszeichen, „sonstige Umschläge“.', 'An audit in four weeks. They want every receipt from the last three years: travel money, the beer tent and, in quotation marks, "other envelopes".'),
      options: [
        { label: tr('Eine Steuerberaterin beauftragen', 'Hire a tax adviser'), cost: 'steuerberater', run: (c, x) => (backing(c, 1), later(c, 'steuer_besuch', 4, x), tr('Sie öffnet den ersten Karton und sagt: „Aha.“ Beim zweiten sagt sie nichts mehr.', 'She opens the first box and says: "I see." At the second she says nothing any more.')) },
        { label: tr('Selbst sortieren, mit dem Kassenwart', 'Sort it out yourself with the treasurer'), run: outcome([
          { w: 5, run: (c, x) => (later(c, 'steuer_besuch', 4, x), tr('Zwei Nächte, drei Schuhkartons, 614 Belege. Es passt, bis auf ein Karussell.', 'Two nights, three shoeboxes, 614 receipts. It adds up, except for one merry-go-round.')) },
          { w: 5, run: (c, x) => (later(c, 'steuer_luecke', 4, x), tr('Der dritte Karton ist voller Schuhe.', 'The third box is full of shoes.')) },
        ]) },
        { label: tr('Vorher alles offenlegen', 'Come clean beforehand'), cost: 'steuerKlein', run: (c, x) => (backing(c, 3), later(c, 'steuer_besuch', 4, x), tr('Man bedankt sich für die Offenheit und schickt eine kleine Rechnung. Die Prüfung kommt trotzdem, aber mit Keksen.', 'They thank you for your openness and send a small bill. The audit still takes place, but with biscuits.')) },
      ],
      ignore: (c, x) => (later(c, 'steuer_luecke', 3, x), tr('Der Brief lag unter der Platzbelegung. Das Finanzamt hat den Termin vorgezogen.', 'The letter was under the pitch schedule. The tax office has brought the date forward.')),
    },
    steuer_besuch: {
      title: tr('Die Prüferin ist da', 'The auditor is here'),
      text: () => tr('Sie trinkt keinen Kaffee. Sie blättert. Nach zwei Stunden fragt sie: „Was ist ein Karussell zu Trainingszwecken?“', 'She does not drink coffee. She turns pages. After two hours she asks: "What is a merry-go-round for training purposes?"'),
      options: [
        { label: tr('Die Wahrheit sagen: Es war für die Kinder', 'Tell the truth: it was for the children'), run: outcome([
          { w: 7, run: (c, x) => (backing(c, 2), later(c, 'steuer_ordnung', 5, x), tr('Sie lächelt zum ersten Mal. „Jugendarbeit“, schreibt sie an den Rand. Keine Beanstandung.', 'She smiles for the first time. "Youth work", she writes in the margin. No objections.')) },
          { w: 3, run: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back tax'), 'steuerKlein'), later(c, 'steuer_ordnung', 5, x), tr('Sie lächelt und berechnet trotzdem etwas. Es ist weniger als das Karussell.', 'She smiles and charges you something anyway. It is less than the merry-go-round.')) },
        ]) },
        { label: tr('Auf die Gemeinnützigkeit verweisen', 'Point to your charitable status'), run: outcome([
          { w: 4, run: (c, x) => (earn(c, tr('Steuererstattung', 'Tax refund'), 'steuerKlein'), later(c, 'steuer_ordnung', 5, x), tr('Sie schlägt nach und findet etwas: Ihr habt zu viel gezahlt. Der Kassenwart braucht einen Stuhl.', 'She looks it up and finds something: you have paid too much. The treasurer needs a chair.')) },
          { w: 6, run: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back tax'), 'steuerKlein'), later(c, 'steuer_ordnung', 5, x), tr('„Gemeinnützig heißt nicht beleglos.“ Der Satz hängt jetzt im Büro.', '"Charitable does not mean without receipts." The sentence now hangs in the office.')) },
        ]) },
      ],
      ignore: (c) => (pay(c, tr('Steuernachzahlung, geschätzt', 'Back tax, estimated'), 'steuerNach'), backing(c, -2), tr('Sie stand vor einer verschlossenen Tür. Dann wird eben geschätzt, und zwar großzügig.', 'She stood in front of a locked door. So it is an estimate, and a generous one.')),
    },
    steuer_luecke: {
      title: tr('Für die Umschläge fehlen die Belege', 'There are no receipts for the envelopes'),
      text: () => tr('Die Prüferin hat alles gefunden, auch das, was ihr nicht gesucht habt. Auf dem Bescheid steht eine Zahl. Der Kassenwart liest sie zweimal vor.', 'The auditor found everything, including what you had not been looking for. There is a figure on the notice. The treasurer reads it out twice.'),
      options: [
        { label: tr('Nachzahlen', 'Pay up'), cost: 'steuerNach', run: (c, x) => (backing(c, 1), later(c, 'steuer_ordnung', 5, x), tr('Überwiesen. Der Kassenwart rahmt den Beleg ein. Es ist der erste vollständige.', 'Transferred. The treasurer frames the receipt. It is the first complete one.')) },
        { label: tr('Bei den Spielern nach Quittungen fragen', 'Ask the players for receipts'), run: outcome([
          { w: 5, run: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back tax'), 'steuerKlein'), adjustMood(c, -0.02), later(c, 'steuer_ordnung', 5, x), tr('Der Ersatztorwart hat alles aufgehoben, in einem Ordner mit Register. Ausgerechnet der.', 'The reserve goalkeeper has kept everything, in a folder with dividers. He of all people.')) },
          { w: 5, run: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back tax'), 'steuerNach'), adjustMood(c, -0.04), later(c, 'steuer_ordnung', 5, x), tr('Zwei Quittungen kommen zurück. Eine ist vom Zoo.', 'Two receipts come back. One is from the zoo.')) },
        ]) },
        { label: tr('Widerspruch einlegen', 'Object'), run: outcome([
          { w: 3, run: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back tax'), 'steuerKlein'), later(c, 'steuer_ordnung', 5, x), tr('Ein Rechenfehler, auf Seiten des Amts. Man entschuldigt sich in einem Formular.', 'A miscalculation, on the part of the tax office. They apologise on a form.')) },
          { w: 7, run: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back tax'), 'steuerNach'), pay(c, tr('Säumniszuschlag', 'Late fee'), 'saeumnis'), backing(c, -2), later(c, 'steuer_ordnung', 5, x), tr('Abgelehnt, mit Zinsen. Das Amt hat auch dafür ein Formular.', 'Rejected, with interest. The office has a form for that too.')) },
        ]) },
      ],
      ignore: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back tax'), 'steuerNach'), pay(c, tr('Säumniszuschlag', 'Late fee'), 'saeumnis'), backing(c, -3), later(c, 'steuer_ordnung', 5, x), tr('Das Amt hat abgebucht. Ohne zu fragen, aber mit Beleg.', 'The office has debited your account. Without asking, but with a receipt.')),
    },
    steuer_ordnung: {
      title: tr('Nie wieder Schuhkartons', 'No more shoeboxes'),
      text: () => tr('Der Kassenwart hat einen Vorschlag. Er hat ihn getippt. Er hat ihn gelocht. Er heißt „Ordnung, Teil 1 von 7“.', 'The treasurer has a proposal. He has typed it. He has punched holes in it. It is called "Order, part 1 of 7".'),
      options: [
        { label: tr('Ein Kassenprogramm anschaffen', 'Buy accounting software'), cost: 'kassenprogramm', lasts: 4, run: (c) => (backing(c, 4), tr('Jeder Beleg wird fotografiert. Auch der vom Zoo.', 'Every receipt gets photographed. Even the one from the zoo.')) },
        { label: tr('Keine Umschläge mehr, alles über das Konto', 'No more envelopes, everything by bank transfer'), run: outcome([
          { w: 6, run: (c) => (backing(c, 3), adjustMood(c, -0.01), tr('Zwei Spieler sehen zum ersten Mal eine Lohnabrechnung. Einer hält sie für eine Mahnung.', 'Two players see a payslip for the first time. One takes it for a reminder.')) },
          { w: 4, run: (c) => (backing(c, 2), adjustMood(c, -0.04), tr('Drei wollen lieber „wie früher“. Einer wechselt deswegen ins Dartteam.', 'Three would rather have it "the old way". One of them switches to the darts team over it.')) },
        ]) },
        { label: tr('Die Schuhkartons beschriften', 'Label the shoeboxes'), run: (c) => (backing(c, -1), tr('„Wichtig“, „Sehr wichtig“ und „Schuhe“. Der Kassenwart geht kurz an die frische Luft.', '"Important", "Very important" and "Shoes". The treasurer steps outside for some fresh air.')) },
      ],
      ignore: (c) => (backing(c, -1), tr('Teil 2 bis 7 liegen jetzt auch auf deinem Tisch. Gelocht.', 'Parts 2 to 7 are now on your desk as well. Punched.')),
    },
  }),

  ...tale(tr('Die Scherbe', 'The shard'), { area: 'platz', to: 7, when: (c) => hasGround(c) }, {
    fund: {
      title: tr('Beim Graben kam eine Scherbe hoch', 'Digging turned up a shard'),
      text: () => tr('Für den neuen Pfosten am Ballfang habt ihr ein Loch gegraben. In sechzig Zentimetern Tiefe lag eine Scherbe. Der Platzwart sagt: Blumentopf. Ein Rentner mit Lupe sagt: Bronzezeit.', 'You dug a hole for the new post of the ball net. Sixty centimetres down lay a shard. The groundsman says: flowerpot. A pensioner with a magnifying glass says: Bronze Age.'),
      options: [
        { label: tr('Das Denkmalamt anrufen', 'Ring the heritage office'), run: (c, x) => (backing(c, 1), later(c, 'fund_grabung', 2, x), tr('Sie sagen „Nichts anfassen“ und sind in vierzig Minuten da. So schnell war noch kein Amt.', 'They say "do not touch anything" and are there in forty minutes. No office has ever been that quick.')) },
        { label: tr('Zuschütten, es war ein Blumentopf', 'Fill it in, it was a flowerpot'), run: outcome([
          { w: 5, run: () => tr('Der Pfosten steht. Der Rentner mit der Lupe schaut dich seitdem sehr traurig an.', 'The post is up. The pensioner with the magnifying glass has looked at you very sadly ever since.') },
          { w: 5, run: (c, x) => (later(c, 'fund_aerger', 3, x), tr('Der Pfosten steht. Der Rentner hat allerdings fotografiert.', 'The post is up. The pensioner took photographs, though.')) },
        ]) },
        { label: tr('Die Scherbe im Vereinsheim ausstellen', 'Put the shard on show in the clubhouse'), run: (c, x) => (supporters(c, 1), later(c, 'fund_aerger', 4, x), tr('„Ältester Blumentopf des Kreises“. Sie steht neben dem Kreispokal und bekommt mehr Besuch.', '"Oldest flowerpot in the district". It stands next to the district cup and gets more visitors.')) },
      ],
      ignore: (c, x) => (later(c, 'fund_aerger', 3, x), tr('Das Loch ist offen geblieben. Der Rentner gräbt jetzt selbst, mit einem Teelöffel.', 'The hole stayed open. The pensioner is now digging himself, with a teaspoon.')),
    },
    fund_aerger: {
      title: tr('Das Denkmalamt hat davon gehört', 'The heritage office has heard about it'),
      text: () => tr('Zwei Leute in Gummistiefeln stehen am Platz. Funde muss man melden, sagen sie. Und ob sie bitte den Löffel sehen könnten.', 'Two people in wellingtons are standing at the pitch. Finds must be reported, they say. And could they please see the spoon.'),
      options: [
        { label: tr('Entschuldigen und aufgraben lassen', 'Apologise and let them dig'), run: (c, x) => (ground(c, -0.04), later(c, 'fund_grabung', 2, x), tr('Sie nehmen es sportlich. Sie nehmen auch den halben Strafraum.', 'They take it in good part. They also take half the penalty area.')) },
        { label: tr('Das Bußgeld zahlen und die Scherbe abgeben', 'Pay the penalty and hand over the shard'), cost: 'denkmal', run: (c) => (backing(c, -1), tr('Die Scherbe kommt in eine Schachtel, die Schachtel in ein Regal. Es war vermutlich ein Blumentopf.', 'The shard goes into a box and the box onto a shelf. It was probably a flowerpot.')) },
      ],
      ignore: (c, x) => (pay(c, tr('Bußgeld: Fund nicht gemeldet', 'Penalty: find not reported'), 'denkmal'), later(c, 'fund_grabung', 2, x), tr('Das Amt hat selbst angefangen. Mit einem Bagger, und mit einer Rechnung.', 'The office has started on its own. With a digger, and with a bill.')),
    },
    fund_grabung: {
      title: tr('Flatterband an der Eckfahne', 'Barrier tape at the corner flag'),
      text: () => tr('Drei Leute mit Pinseln knien am Strafraum. Zwei Wochen, sagen sie. Das sagten sie schon vor zwei Wochen.', 'Three people with brushes are kneeling by the penalty area. Two weeks, they say. They said that two weeks ago as well.'),
      options: [
        { label: tr('Die Mannschaft hilft beim Sieben', 'The team helps with the sieving'), run: (c, x) => (adjustMood(c, 0.04), ground(c, -0.02), later(c, 'fund_ergebnis', 5, x), tr('Der Linksverteidiger findet einen Knochen. Huhn. Er ist trotzdem stolz.', 'The left back finds a bone. Chicken. He is proud all the same.')) },
        { label: tr('Führungen am Bauzaun anbieten', 'Offer tours at the fence'), run: (c, x) => (earn(c, tr('Führungen an der Grabung', 'Tours of the dig'), 'fuehrung'), neighbors(c, 1), later(c, 'fund_ergebnis', 5, x), tr('Der Rentner mit der Lupe führt. Er erzählt jedes Mal etwas mehr Bronzezeit dazu.', 'The pensioner with the magnifying glass is the guide. Each time he adds a little more Bronze Age.')) },
        { label: tr('Auf Tempo drängen', 'Push for speed'), run: outcome([
          { w: 4, run: (c, x) => (ground(c, 0.02), later(c, 'fund_ergebnis', 3, x), tr('Sie sind zwei Wochen früher fertig und haben den Rasen wieder eingesetzt. Besser als vorher.', 'They finish two weeks early and have put the turf back. Better than before.')) },
          { w: 6, run: (c, x) => (team(c, -0.02), later(c, 'fund_ergebnis', 6, x), tr('„Die Bronzezeit hatte auch keine Eile.“ Ecken werden vorerst nur von rechts getreten.', '"The Bronze Age was in no hurry either." For now corners are taken only from the right.')) },
        ]) },
      ],
      ignore: (c, x) => (ground(c, -0.05), later(c, 'fund_ergebnis', 5, x), tr('Das Flatterband ist weitergewandert. Es steht jetzt am Anstoßkreis.', 'The barrier tape has moved on. It is now at the centre circle.')),
    },
    fund_ergebnis: {
      title: tr('Das Gutachten hat vierzehn Seiten', 'The report runs to fourteen pages'),
      text: () => tr('Es ist keine Bronzezeit. Es ist ein Kaffeegeschirr für zwölf Personen, vermutlich nach einem Streit vergraben. Nur ganz unten lag eine Münze, und die ist wirklich alt.', 'It is not the Bronze Age. It is a coffee set for twelve, probably buried after an argument. Only right at the bottom was a coin, and that really is old.'),
      options: [
        { label: tr('Eine Vitrine bauen', 'Build a display case'), cost: 'vitrine', run: (c) => (supporters(c, 3), backing(c, 2), chronicle(c, tr('Unter dem Strafraum liegt ein Kaffeegeschirr für zwölf Personen. Es steht jetzt in der Vitrine.', 'A coffee set for twelve is found under the penalty area. It is now in the display case.'), 'geschichte'), tr('Zwölf Tassen, elf Unterteller. Der Rentner steht daneben und zeigt auf die Münze.', 'Twelve cups, eleven saucers. The pensioner stands beside it and points to the coin.')) },
        { label: tr('Beim nächsten Fest daraus Kaffee trinken', 'Use it for coffee at the next party'), run: (c) => (neighbors(c, 1), adjustMood(c, 0.04), tr('Eine alte Dame aus der Straße erkennt das Muster. Und wird sehr still. Und lacht dann lange.', 'An old lady from the street recognises the pattern. She goes very quiet. Then she laughs for a long time.')) },
        { label: tr('Die Münze dem Museum schenken', 'Give the coin to the museum'), run: (c) => (backing(c, 4), chronicle(c, tr('Der Verein schenkt dem Museum eine alte Münze aus dem eigenen Strafraum.', 'The club gives the museum an old coin from its own penalty area.'), 'geschichte'), tr('Auf dem Schild steht „Fundort: Strafraum“. Die Stadt schickt eine Urkunde.', 'The label says "Found in: penalty area". The council sends a certificate.')) },
      ],
      ignore: (c) => (supporters(c, -1), tr('Das Geschirr ging an das Amt zurück. Dort trinkt man jetzt Kaffee daraus.', 'The crockery went back to the office. They drink their coffee from it now.')),
    },
  }),

  ...tale(tr('Der Trainerschein', 'The coaching badge'), { area: 'kabine', to: 8, make: (c) => ({ name: c.hired.name }), when: (c) => !!c.hired, still: (c, x) => c.hired?.name === x.name }, {
    lizenz: {
      title: tr('Der Trainer will auf die Schulbank', 'The manager wants to go back to school'),
      text: (c, x) => tr(`${x.name} will den nächsten Trainerschein machen: Lehrgang an den Wochenenden, Prüfung am Ende. „Ich will nicht nur schreien, ich will wissen, warum.“`, `${x.name} wants to take the next coaching badge: a weekend course with an exam at the end. "I do not just want to shout, I want to know why."`),
      options: [
        { label: tr('Den Lehrgang bezahlen', 'Pay for the course'), cost: 'trainerschein', run: (c, x) => (happy(c, 10), later(c, 'lizenz_worte', 3, x), tr('Er hat sich einen Block gekauft. Und einen zweiten, falls der erste voll ist.', 'He has bought a notepad. And a second one in case the first is full.')) },
        { label: tr('Halbe-halbe', 'Split the cost'), cost: 'trainerscheinHalb', run: (c, x) => (happy(c, 4), later(c, 'lizenz_worte', 3, x), tr('Er nickt. Seine Hälfte zahlt er in Zwanzigern, aus einer Keksdose.', 'He nods. He pays his half in twenties from a biscuit tin.')) },
        { label: tr('Nicht mitten in der Saison', 'Not in mid-season'), run: outcome([
          { w: 5, run: (c) => (happy(c, -6), tr('Er schluckt es. Im Trainerzimmer liegt das Anmeldeformular, ausgefüllt.', 'He swallows it. The application form is in the coaches\' room, filled in.')) },
          { w: 5, run: (c, x) => (happy(c, -3), later(c, 'lizenz_worte', 4, x), tr('Er meldet sich selbst an, auf eigene Rechnung. Das Training beginnt jetzt freitags etwas später.', 'He signs up himself, at his own expense. Training now starts a little later on Fridays.')) },
        ]) },
      ],
      ignore: (c) => (happy(c, -7), tr('Der Anmeldeschluss ist vorbei. Er hat den Kalender an die Wand gehängt, offen auf dem Tag.', 'The closing date has passed. He has hung the calendar on the wall, open at that day.')),
    },
    lizenz_worte: {
      title: tr('Der Trainer redet jetzt anders', 'The manager talks differently now'),
      text: (c, x) => tr(`Seit dem zweiten Lehrgangswochenende heißen Hütchen bei ${x.name} „Bezugspunkte“, und der Ball wird „bespielt“. Die Mannschaft nickt. Keiner versteht ihn.`, `Since the second weekend of the course ${x.name} calls cones "reference points", and the ball is "put into play-relation". The team nods. Nobody understands him.`),
      options: [
        { label: tr('Ihn machen lassen', 'Let him get on with it'), run: outcome([
          { w: 6, run: (c, x) => (team(c, 0.025), happy(c, 3), later(c, 'lizenz_pruefung', 4, x), tr('Nach zwei Wochen verschiebt die Abwehr zum ersten Mal gleichzeitig. Aus Versehen, aber sie merkt es sich.', 'After two weeks the defence shifts across together for the first time. By accident, but they remember it.')) },
          { w: 4, run: (c, x) => (adjustMood(c, -0.03), later(c, 'lizenz_pruefung', 4, x), tr('„Diametral abkippen!“, ruft er. Zwei Spieler gehen duschen.', '"Drop off diametrically!" he shouts. Two players go and take a shower.')) },
        ]) },
        { label: tr('Um eine Übersetzung bitten', 'Ask for a translation'), run: (c, x) => (adjustMood(c, 0.04), happy(c, -2), later(c, 'lizenz_pruefung', 4, x), tr('Der Kapitän führt ein Wörterbuch. „Gegenpressing: sofort hinterher.“ Es hilft beiden Seiten.', 'The captain keeps a dictionary. "Counter-pressing: straight after it." It helps both sides.')) },
        { label: tr('Selbst beim Training zuschauen', 'Watch training yourself'), run: (c, x) => (happy(c, 4), team(c, 0.01), later(c, 'lizenz_pruefung', 4, x), tr('Du stehst im Regen neben ihm und verstehst die Hälfte. Er freut sich über beides.', 'You stand beside him in the rain and understand half of it. He is glad of both.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.03), later(c, 'lizenz_pruefung', 4, x), tr('In der Kabine hängt jetzt ein Plakat mit sieben Pfeilen. Jemand hat ein Gesicht dazugemalt.', 'There is now a poster with seven arrows in the dressing room. Someone has drawn a face on it.')),
    },
    lizenz_pruefung: {
      title: tr('Mittwoch, neun Uhr: Lehrprobe', 'Wednesday, nine o\'clock: the practical exam'),
      text: (c, x) => tr(`${x.name} braucht für die Prüfung eine Mannschaft. Mittwochmorgen. Die meisten Menschen arbeiten mittwochmorgens.`, `${x.name} needs a team for the exam. On Wednesday morning. Most people work on Wednesday mornings.`),
      options: [
        { label: tr('Die Erste soll sich frei nehmen', 'Ask the first team to take the day off'), run: outcome([
          { w: 7, run: (c, x) => (team(c, 0.05), happy(c, 8), chronicle(c, tr(`${x.name} besteht die Trainerprüfung.`, `${x.name} passes the coaching exam.`), 'geschichte'), tr('Alle sind da, einer im Blaumann. Bestanden. Der Prüfer fragt, wo es die Bratwurst gibt.', 'Everyone is there, one in overalls. He passes. The examiner asks where he can get a sausage.')) },
          { w: 3, run: (c) => (happy(c, 2), adjustMood(c, -0.02), tr('Sieben kommen, drei davon müde von der Nachtschicht. Er muss in zwei Monaten noch einmal ran.', 'Seven come, three of them tired from the night shift. He has to try again in two months.')) },
        ]) },
        { label: tr('Die Alten Herren fragen', 'Ask the veterans'), run: outcome([
          { w: 6, run: (c, x) => (team(c, 0.04), happy(c, 6), supporters(c, 1), chronicle(c, tr(`${x.name} besteht die Trainerprüfung, mit den Alten Herren als Lehrmannschaft.`, `${x.name} passes the coaching exam with the veterans as his team.`), 'geschichte'), tr('Thema „Tempodribbling“, Durchschnittsalter 61. Der Prüfer wertet den Mut. Bestanden.', 'The topic is "dribbling at pace", the average age is 61. The examiner gives marks for courage. He passes.')) },
          { w: 4, run: (c) => (happy(c, -2), supporters(c, 1), tr('Nach zehn Minuten sitzen alle im Vereinsheim, auch der Prüfer. Nicht bestanden, aber ein schöner Vormittag.', 'After ten minutes everyone is in the clubhouse, the examiner included. He fails, but it was a lovely morning.')) },
        ]) },
        { label: tr('Er muss das selbst regeln', 'He has to sort that out himself'), run: outcome([
          { w: 4, run: (c, x) => (team(c, 0.03), chronicle(c, tr(`${x.name} besteht die Trainerprüfung.`, `${x.name} passes the coaching exam.`), 'geschichte'), tr('Er holt die Spaziergänger vom Kanal. Bestanden. Zwei davon wollen jetzt in die Zweite.', 'He rounds up the walkers from the canal. He passes. Two of them now want to join the second team.')) },
          { w: 6, run: (c) => (happy(c, -8), tr('Er stand mit vier Hütchen allein auf dem Platz. Die Hütchen haben zu wenig verschoben.', 'He stood alone on the pitch with four cones. The cones did not shift across enough.')) },
        ]) },
      ],
      ignore: (c) => (happy(c, -8), tr('Die Prüfung fiel aus, weil keiner kam. Auch das steht jetzt in seinem Block.', 'The exam was called off because nobody came. That is in his notepad now too.')),
    },
  }),

  ...tale(tr('Das Wappen', 'The badge'), { area: 'nachbarn', from: 8 }, {
    wappen: {
      title: tr('Das Wappen soll schlanker werden', 'The badge is to be slimmed down'),
      text: () => tr('Eine Agentur hat den Verein „neu gedacht“. Aus Schild, Ball und Jahreszahl wird ein Strich. „Der Strich“, sagt sie, „ist der Verein.“', 'An agency has "rethought" the club. Shield, ball and year become a line. "The line", they say, "is the club."'),
      options: [
        { label: tr('Den Strich beauftragen', 'Commission the line'), cost: 'agentur', run: (c, x) => (later(c, 'wappen_sturm', 2, x), tr('Der Strich wird am Dienstag vorgestellt. Die Agentur hat Häppchen bestellt, ebenfalls sehr schlank.', 'The line will be presented on Tuesday. The agency has ordered canapés, also very slim.')) },
        { label: tr('Die Fans Entwürfe zeichnen lassen', 'Let the fans draw designs'), run: (c, x) => (supporters(c, 1), later(c, 'wappen_wahl', 4, x), tr('Nach einer Woche liegen 212 Entwürfe im Flur. Auf 140 davon ist ein Löwe. Ihr hattet nie einen Löwen.', 'After a week there are 212 designs in the corridor. There is a lion on 140 of them. You never had a lion.')) },
        { label: tr('Das Wappen bleibt, wie es ist', 'The badge stays as it is'), run: (c) => (backing(c, 2), tr('Die Agentur nimmt ihren Strich wieder mit. Ein anderer Verein sieht ihm neuerdings ähnlich.', 'The agency takes its line away again. Another club has started to look a lot like it.')) },
      ],
      ignore: (c) => (backing(c, -1), tr('Die Agentur hat den Strich schon einmal auf das Briefpapier gedruckt. Man hält ihn für einen Druckfehler.', 'The agency has already printed the line on the letterhead. People take it for a printing error.')),
    },
    wappen_sturm: {
      title: tr('Viertausend Unterschriften gegen einen Strich', 'Four thousand signatures against a line'),
      text: () => tr('Auf dem Zaun vor der Geschäftsstelle hängt das alte Wappen, gestickt, drei Meter breit. Daneben ein Strich aus Klebeband mit einem Fragezeichen.', 'The old badge hangs on the fence outside the office, embroidered, three metres wide. Next to it a line of sticky tape with a question mark.'),
      options: [
        { label: tr('Zurücknehmen und sich entschuldigen', 'Withdraw it and apologise'), run: outcome([
          { w: 7, run: (c) => (backing(c, 4), supporters(c, 1), tr('Applaus am Zaun. Das gestickte Wappen hängt jetzt im Vereinsheim, es passt genau nicht durch die Tür.', 'Applause at the fence. The embroidered badge now hangs in the clubhouse; it only just did not fit through the door.')) },
          { w: 3, run: (c) => (backing(c, -1), tr('Man nimmt die Entschuldigung an und hebt den Strich auf. Für später, falls du wieder Ideen hast.', 'The apology is accepted and the line is kept. For later, in case you have more ideas.')) },
        ]) },
        { label: tr('Die Mitglieder abstimmen lassen', 'Let the members vote'), run: (c, x) => (backing(c, 2), later(c, 'wappen_wahl', 4, x), tr('Der Zaun wird ruhiger. Jetzt wird gezeichnet statt geklebt.', 'The fence calms down. People are drawing now instead of taping.')) },
        { label: tr('Durchziehen', 'Push it through'), run: (c) => (earn(c, tr('Verkauf neuer Fanartikel', 'Sales of new merchandise'), 'fanartikel'), backing(c, -9), supporters(c, -4), tr('Der Strich ist auf Tassen, Schals und Mützen. Gekauft werden vor allem die alten, zum doppelten Preis.', 'The line is on mugs, scarves and hats. What people mostly buy are the old ones, at twice the price.')) },
      ],
      ignore: (c) => (backing(c, -5), tr('Am Samstag blieb die Kurve zehn Minuten leer. Danach war sie voller Striche.', 'On Saturday the end stayed empty for ten minutes. After that it was full of lines.')),
    },
    wappen_wahl: {
      title: tr('Drei Entwürfe, eine Wahlurne', 'Three designs, one ballot box'),
      text: () => tr('Zur Wahl stehen das alte Wappen, der Strich und der Entwurf einer Achtjährigen: ein Drache, der einen Ball ausbrütet. Du hast das Schlusswort.', 'The choice is between the old badge, the line and the design of an eight-year-old girl: a dragon hatching a ball. You have the last word.'),
      options: [
        { label: tr('Für das alte Wappen sprechen', 'Speak for the old badge'), run: (c) => (backing(c, 4), chronicle(c, tr('Die Mitglieder stimmen ab: Das Wappen bleibt.', 'The members vote: the badge stays.'), 'geschichte'), tr('83 Prozent. Der Stickverein bietet an, das auch zu sticken.', '83 per cent. The embroidery circle offers to embroider that as well.')) },
        { label: tr('Den Drachen auf das Ausweichtrikot', 'Put the dragon on the third shirt'), run: (c) => (earn(c, tr('Verkauf des Drachentrikots', 'Sales of the dragon shirt'), 'fanartikel'), supporters(c, 3), youth(c, 0.01), chronicle(c, tr('Eine Achtjährige entwirft das Ausweichtrikot: ein Drache, der einen Ball ausbrütet.', 'An eight-year-old designs the third shirt: a dragon hatching a ball.'), 'geschichte'), tr('Das Trikot ist nach zwei Tagen ausverkauft. Die Künstlerin verlangt als Honorar ein Meerschweinchen.', 'The shirt sells out in two days. The artist asks for a guinea pig as her fee.')) },
        { label: tr('Noch einmal für den Strich werben', 'Make the case for the line once more'), run: (c) => (backing(c, -4), tr('Vier Prozent. Zwei davon waren die Agentur.', 'Four per cent. Two of those were the agency.')) },
      ],
      ignore: (c) => (backing(c, -1), tr('Ohne Schlusswort wurde zweimal gezählt. Das alte Wappen bleibt, der Drache bekommt eine Ehrenurkunde.', 'Without a last word they counted twice. The old badge stays, and the dragon gets a certificate of honour.')),
    },
  }),

  ...tale(tr('Das Nest', 'The nest'), { area: 'platz', from: 3, when: (c, step) => hasGround(c) && (step > 0 || [2, 3, 4].includes(matchDate(c).month)) }, {
    nest: {
      title: tr('Ein Nest auf dem Trainingsplatz', 'A nest on the training pitch'),
      text: () => tr('Vier gefleckte Eier im Mittelkreis, darauf ein Kiebitz. Er steht unter Schutz und brütet bis zu 29 Tage. Der Trainer hat gefragt, ob man ihn umsetzen kann. Kann man nicht.', 'Four speckled eggs in the centre circle with a lapwing on top. It is protected and sits for up to 29 days. The manager asked whether it could be moved. It cannot.'),
      options: [
        { label: tr('Einen Zaun ziehen und woanders trainieren', 'Put up a fence and train elsewhere'), cost: 'zaun', run: (c, x) => (neighbors(c, 1), team(c, -0.01), later(c, 'nest_kueken', 4, x), tr('Ein Schild, ein Zaun, ein Fernglas an der Kette. Der Kiebitz hat mehr Zuschauer als die Zweite.', 'A sign, a fence, a pair of binoculars on a chain. The lapwing has more spectators than the second team.')) },
        { label: tr('Auf der anderen Hälfte weitertrainieren', 'Carry on in the other half'), run: outcome([
          { w: 6, run: (c, x) => (adjustMood(c, 0.02), later(c, 'nest_kueken', 4, x), tr('Fünf gegen fünf, und keiner schießt in Richtung Mittelkreis. Das Kurzpassspiel war nie besser.', 'Five-a-side, and nobody shoots towards the centre circle. The short passing has never been better.')) },
          { w: 4, run: (c) => (neighbors(c, -1), pay(c, tr('Bußgeld: Brut gestört', 'Penalty: nest disturbed'), 'naturschutz'), tr('Ein Querschläger, zwei Meter daneben. Der Vogel gibt das Nest auf. Den Brief vom Amt liest du leise vor.', 'A stray shot, two metres wide. The bird abandons the nest. You read the letter from the office out quietly.')) },
        ]) },
        { label: tr('Die Naturschützer um Rat fragen', 'Ask the conservation people for advice'), run: (c, x) => (neighbors(c, 1), team(c, -0.02), later(c, 'nest_kueken', 4, x), tr('Sie kommen mit vier Leuten und einem Zelt. Einer trägt ein Trikot von euch.', 'Four of them come with a tent. One is wearing your shirt.')) },
      ],
      ignore: (c, x) => (team(c, -0.03), later(c, 'nest_kueken', 4, x), tr('Der Kiebitz hat selbst entschieden und verteidigt jetzt den ganzen Platz. Erfolgreicher als ihr.', 'The lapwing made its own decision and now defends the whole pitch. More successfully than you.')),
    },
    nest_kueken: {
      title: tr('Vier Küken suchen einen Namen', 'Four chicks in need of names'),
      text: () => tr('Seit heute laufen vier Küken über den Platz, schneller als eure Abwehr und besser gestaffelt. Die halbe Stadt will wissen, wie sie heißen.', 'Since this morning four chicks have been running across the pitch, faster than your defence and better organised. Half the town wants to know what they are called.'),
      options: [
        { label: tr('Die Namen verlosen', 'Raffle the names'), run: (c) => (earn(c, tr('Verlosung der Kükennamen', 'Raffle for the chicks\' names'), 'tombola'), supporters(c, 1), tr('Flanke, Abseits, Latte und Herbert. Herbert hat zwanzig Lose gekauft.', 'Cross, Offside, Crossbar and Herbert. Herbert bought twenty tickets.')) },
        { label: tr('Die Viererkette danach benennen', 'Name them after the back four'), run: (c) => (adjustMood(c, 0.05), tr('Der Innenverteidiger ist gerührt. Sein Küken ist das, das immer stehen bleibt.', 'The centre back is moved. His chick is the one that always stands still.')) },
        { label: tr('Jedes Jahr im Frühling eine Ecke frei lassen', 'Leave a corner free every spring'), run: (c) => (neighbors(c, 1), backing(c, 3), chronicle(c, tr('Auf dem Trainingsplatz schlüpfen vier Kiebitze. Ab jetzt bleibt im Frühling eine Ecke frei.', 'Four lapwings hatch on the training pitch. From now on a corner stays free in spring.'), 'geschichte'), tr('Die Stadt stellt ein Schild auf. Der Kiebitz nickt. Kiebitze nicken immer, aber trotzdem.', 'The council puts up a sign. The lapwing nods. Lapwings always nod, but still.')) },
      ],
      ignore: (c) => (supporters(c, -1), tr('Die Küken sind ausgeflogen, ohne Namen. Im Mittelkreis liegt noch eine Feder.', 'The chicks have flown without names. There is still a feather in the centre circle.')),
    },
  }),

  ...tale(tr('Talent oder Zeugnis', 'Talent or school'), { area: 'jugend', from: 8, make: kid }, {
    schule: {
      title: tr('Ein Talent steht in Mathe auf Fünf', 'A talent is failing maths'),
      text: (c, x) => tr(`${x.kid}, 17, trainiert sechsmal die Woche. Die Schule will ihn nicht länger freistellen. Der Jugendtrainer sagt, er sei der Beste seit zehn Jahren. Der Mathelehrer sagt dasselbe, aber umgekehrt.`, `${x.kid}, 17, trains six times a week. The school will not release him any longer. The youth coach says he is the best in ten years. The maths teacher says the same, but the other way round.`),
      options: [
        { label: tr('Nachhilfe bezahlen', 'Pay for tuition'), cost: 'nachhilfe', run: (c, x) => (youth(c, 0.02), later(c, 'schule_zeugnis', 6, x), tr('Der dritte Torwart studiert Mathematik. Er erklärt Parabeln am Freistoß.', 'The third goalkeeper studies mathematics. He explains parabolas with free kicks.')) },
        { label: tr('Weniger Training bis zu den Zeugnissen', 'Less training until the reports are out'), run: (c, x) => (youth(c, -0.01), backing(c, 2), later(c, 'schule_zeugnis', 6, x), tr('Der Jugendtrainer leidet. Der Junge auch, aber im Klassenzimmer.', 'The youth coach suffers. So does the boy, but in the classroom.')) },
        { label: tr('Fußball geht vor', 'Football comes first'), run: (c, x) => (youth(c, 0.02), backing(c, -2), later(c, 'schule_pause', 6, x), tr('Er strahlt. Seine Mutter nicht.', 'He beams. His mother does not.')) },
      ],
      ignore: (c, x) => (youth(c, -0.01), later(c, 'schule_pause', 5, x), tr('Keiner hat entschieden, also hat er es getan. Er geht nicht mehr zu Mathe.', 'Nobody decided, so he did. He no longer goes to maths.')),
    },
    schule_zeugnis: {
      title: tr('Eine Vier plus und ein Wunsch', 'A pass mark and a request'),
      text: (c, x) => tr(`${x.kid} hat bestanden. Der Mathelehrer hat unter die Arbeit geschrieben: „Flugbahn richtig, Rechtschreibung nicht.“ Er hätte gern ein Trikot.`, `${x.kid} has passed. Under the test the maths teacher wrote: "Trajectory correct, spelling not." He would like a shirt.`),
      options: [
        { label: tr('Das Trikot persönlich vorbeibringen', 'Deliver the shirt in person'), run: (c) => (youth(c, 0.02), neighbors(c, 1), tr('Mit allen Unterschriften. Der Lehrer trägt es zur Zeugniskonferenz.', 'With all the signatures. The teacher wears it to the staff meeting.')) },
        { label: tr('Ein Lernzimmer für alle einrichten', 'Set up a study room for everyone'), cost: 'lernzimmer', lasts: 4, run: (c) => (youth(c, 0.06), backing(c, 2), chronicle(c, tr('Die Jugend bekommt ein Lernzimmer.', 'The youth section gets a study room.'), 'geschichte'), tr('Acht Tische, eine Tafel, kein Tischkicker. Der Tischkicker war der längste Streit.', 'Eight desks, a blackboard, no table football. The table football was the longest argument.')) },
        { label: tr('Loben und wieder voll trainieren', 'Praise him and back to full training'), run: outcome([
          { w: 7, run: (c) => (youth(c, 0.04), tr('Er trifft im ersten Spiel zweimal. Beide Male hat er vorher den Winkel berechnet, sagt er.', 'He scores twice in his first game. Both times he had worked out the angle beforehand, he says.')) },
          { w: 3, run: (c) => (youth(c, 0.01), tr('In Englisch sieht es jetzt auch nicht gut aus.', 'English is not looking too good now either.')) },
        ]) },
      ],
      ignore: (c) => (youth(c, 0.005), tr('Das Trikot kam nie an. Der Mathelehrer geht jetzt zum Handball.', 'The shirt never arrived. The maths teacher now goes to the handball.')),
    },
    schule_pause: {
      title: tr('Kreuzbandriss und kein Abschluss', 'A torn ligament and no qualification'),
      text: (c, x) => tr(`${x.kid} fällt ein halbes Jahr aus. In der Schule war er zuletzt vor sechs Wochen. Er fragt, was er jetzt machen soll, und meint nicht nur das Knie.`, `${x.kid} is out for six months. He was last at school six weeks ago. He asks what he should do now, and he does not just mean the knee.`),
      options: [
        { label: tr('Schule nachholen, der Verein zahlt den Unterricht', 'Catch up on school, the club pays for lessons'), cost: 'nachhilfe', run: (c) => (youth(c, 0.04), backing(c, 3), tr('Reha am Morgen, Unterricht am Nachmittag. Nach drei Monaten ist beides gerade.', 'Rehab in the morning, lessons in the afternoon. After three months both are straight.')) },
        { label: tr('Bei einem Sponsor nach einer Lehrstelle fragen', 'Ask a sponsor about an apprenticeship'), run: outcome([
          { w: 6, run: (c) => (youth(c, 0.03), supporters(c, 1), tr('Er lernt Orthopädietechnik. Er baut jetzt Schienen für Knie.', 'He trains as an orthopaedic technician. He now builds knee braces.')) },
          { w: 4, run: (c) => (youth(c, -0.01), tr('Der Sponsor hat nur eine Stelle im Maskottchen.', 'The sponsor only has a vacancy inside the mascot.')) },
        ]) },
        { label: tr('Erst gesund werden, dann sehen wir weiter', 'Get fit first, then we will see'), run: (c) => (youth(c, -0.03), backing(c, -3), tr('Er nickt. Die Eltern der anderen Jugendspieler haben zugehört.', 'He nods. The parents of the other youth players were listening.')) },
      ],
      ignore: (c) => (youth(c, -0.04), backing(c, -3), tr('Er hat sein Zimmer im Internat ausgeräumt. Auf dem Schreibtisch lag ein Mathebuch, ungeöffnet.', 'He has cleared out his room. On the desk lay a maths book, unopened.')),
    },
  }),
});
