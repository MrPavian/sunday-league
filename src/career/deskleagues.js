// Eigene Anliegen je Ligastufe (ROADMAP 89 a, Schalter DESK.leagues in desk.js): In der Freizeitliga geht es um Kindergeburtstage und
// Trikotwäsche, in der 1. Liga um Lampen für den Rasen und Fernsehgeld. Fünf Stufen, je Stufe eines aus jedem Gebiet.
// Aufbau und Wirkungsgrößen wie deskmatters.js (Spielwerte), Beträge in deskprices.js. Als Funktion, weil sich die Dateien gegenseitig laden
// (nur über deskmatters.js einbinden).
import { tr } from '../core/i18n.js';
import { backing, earn, ground, happy, neighbors, pay, price, supporters, team, youth } from './deskmatters.js';
import { adjustMood } from './events.js';
import { outcome } from './outcomes.js';
import { hasGround } from './platz.js';

const BANDS = { freizeit: { from: 1, to: 1 }, kreis: { from: 2, to: 4 }, bezirk: { from: 5, to: 7 }, ober: { from: 8, to: 9 }, profi: { from: 10 } };
const own = (band, area, m) => ({ part: 'leagues', weight: 2, area, ...BANDS[band], needs: () => ({}), ...m });
const withGround = (c) => (hasGround(c) ? {} : null);

export function leagueMatters() {
  return {
    // --- Freizeitliga ---------------------------------------------------------------------------------------------------
    geburtstag: own('freizeit', 'platz', {
      title: tr('Ein Kindergeburtstag auf eurem Platz', 'A children\'s party on your pitch'),
      text: () => tr('Für Sonntag haben sich zwei Gruppen angekündigt: ihr und zwölf Siebenjährige mit Topfschlagen. Die Siebenjährigen waren zuerst da.', 'Two groups have announced themselves for Sunday: you and twelve seven-year-olds with party games. The seven-year-olds were first.'),
      options: [
        { label: tr('Zusammen feiern: Halbzeit mit Kuchen', 'Celebrate together: half-time with cake'), run: (c) => (neighbors(c, 1), adjustMood(c, 0.02), tr('Topfschlagen in der Pause. Der Torwart gewinnt und behält den Preis.', 'Party games at the break. The goalkeeper wins and keeps the prize.')) },
        { label: tr('Eis für alle, wenn sie umziehen', 'Ice cream for everyone if they move'), cost: 'eis', run: (c) => (supporters(c, 1), tr('Zwölf Kinder mit Eis stehen am Rand und feuern euch an. Laut, und nicht immer die Richtigen.', 'Twelve children with ice cream stand on the touchline and cheer you on. Loudly, and not always the right team.')) },
        { label: tr('Auf den Belegungsplan zeigen', 'Point to the booking schedule'), run: outcome([
          { w: 4, run: () => tr('Die Eltern sehen es ein. Der Plan hängt jetzt tiefer, damit ihn auch Siebenjährige lesen können.', 'The parents accept it. The schedule now hangs lower so that seven-year-olds can read it too.') },
          { w: 6, run: (c) => (neighbors(c, -1), tr('Ein weinendes Geburtstagskind ist ein starkes Argument. Die Straße ist auf seiner Seite.', 'A crying birthday child is a strong argument. The street is on its side.')) },
        ]) },
      ],
      ignore: (c) => (adjustMood(c, -0.03), tr('Am Sonntag standen beide Gruppen auf dem Platz. Ihr habt auf halbem Feld gespielt, zwischen Luftballons.', 'On Sunday both groups were on the pitch. You played on half of it, among balloons.')),
    }),
    knirpse: own('freizeit', 'jugend', {
      title: tr('Drei Sechsjährige wollen mitmachen', 'Three six-year-olds want to join in'),
      text: () => tr('Sie stehen jede Woche hinter dem Tor und holen die Bälle. Jetzt haben sie einen Zettel geschrieben: „Wir sint auch im Ferein.“', 'They stand behind the goal every week and fetch the balls. Now they have written a note: "We are in the klub too."'),
      options: [
        { label: tr('Eine Kindergruppe aufmachen', 'Start a children\'s group'), run: outcome([
          { w: 6, run: (c) => (youth(c, 0.04), tr('Nach zwei Wochen sind es neun. Einer kann schon bis zum Tor schießen, wenn es näher kommt.', 'After two weeks there are nine. One of them can already reach the goal when it comes closer.')) },
          { w: 4, run: (c) => (youth(c, 0.01), tr('Es sind neun Kinder und neun Meinungen. Das Training heißt jetzt „Fangen“.', 'There are nine children and nine opinions. Training is now called "tag".')) },
        ]) },
        { label: tr('Zu Ehrenballkindern ernennen', 'Make them honorary ball kids'), run: (c) => (supporters(c, 1), youth(c, 0.01), tr('Mit Urkunde und Trillerpfeife. Die Trillerpfeife war ein Fehler.', 'With a certificate and a whistle. The whistle was a mistake.')) },
        { label: tr('In ein paar Jahren gern', 'Happily, in a few years'), run: (c) => (youth(c, -0.01), tr('Sie nicken ernst. Einer fragt, wie viele Tage das sind.', 'They nod seriously. One asks how many days that is.')) },
      ],
      ignore: (c) => (youth(c, -0.02), tr('Die drei haben einen eigenen Verein gegründet. Er hat schon mehr Mitglieder als Bälle.', 'The three have founded a club of their own. It already has more members than balls.')),
    }),
    baelle: own('freizeit', 'nachbarn', {
      to: 3,
      title: tr('Vierzehn Bälle hinter dem Zaun', 'Fourteen balls behind the fence'),
      text: () => tr('Der Nachbar gibt keinen Ball mehr heraus. Er hat sie nach Größe sortiert und in den Carport gehängt.', 'The neighbour is not giving any more balls back. He has sorted them by size and hung them in his carport.'),
      options: [
        { label: tr('Klingeln und um Verzeihung bitten', 'Ring the bell and apologise'), run: outcome([
          { w: 6, run: (c) => (neighbors(c, 1), tr('Er gibt alle zurück, aufgepumpt. Er wollte nur, dass mal einer klingelt.', 'He gives them all back, pumped up. He only wanted someone to ring the bell for once.')) },
          { w: 4, run: () => tr('Er gibt sieben zurück. Die anderen sieben „für die Rosen“.', 'He gives seven back. The other seven are "for the roses".') },
        ]) },
        { label: tr('Ein Netz hinter das Tor hängen', 'Hang a net behind the goal'), cost: 'ballnetz', lasts: 2, run: (c) => (neighbors(c, 1), tr('Das Netz hält. Der Nachbar vermisst die Bälle ein bisschen.', 'The net holds. The neighbour misses the balls a little.')) },
        { label: tr('Nachts über den Zaun', 'Over the fence at night'), run: outcome([
          { w: 3, run: (c) => (adjustMood(c, 0.04), tr('Vierzehn Bälle, ein Gartenzwerg. Den Zwerg bringt ihr morgen zurück.', 'Fourteen balls and a garden gnome. You will take the gnome back tomorrow.')) },
          { w: 7, run: (c) => (neighbors(c, -1), tr('Der Bewegungsmelder geht an. Der Nachbar steht im Bademantel da und filmt.', 'The motion sensor lights up. The neighbour is standing there in his dressing gown, filming.')) },
        ]) },
      ],
      ignore: (c) => (neighbors(c, -1), adjustMood(c, -0.02), tr('Jetzt hängen sechzehn Bälle im Carport. Beim Training spielt ihr mit einem Tennisball.', 'There are sixteen balls in the carport now. You train with a tennis ball.')),
    }),
    eintrag: own('freizeit', 'verband', {
      to: 2,
      title: tr('Seid ihr überhaupt ein Verein?', 'Are you a club at all?'),
      text: () => tr('Die Stadt fragt nach der Nummer im Vereinsregister. Ihr habt eine Trikotnummer, eine Hausnummer und keine Satzung. Sieben Gründungsmitglieder braucht es, sagt das Gesetz.', 'The council is asking for your number in the register of associations. You have a shirt number, a house number and no statutes. The law says it takes seven founding members.'),
      options: [
        { label: tr('Zum Notar und ordentlich eintragen', 'Go to a notary and register properly'), cost: 'eintrag', lasts: 90, run: (c) => (backing(c, 4), supporters(c, 1), tr('Jetzt steht „e. V.“ am Briefkasten. Der Schriftführer hat vor dem Notar geweint.', 'It now says "registered association" on the letterbox. The secretary cried in front of the notary.')) },
        { label: tr('Eine Satzung auf Bierdeckel schreiben', 'Write statutes on beer mats'), run: outcome([
          { w: 4, run: (c) => (adjustMood(c, 0.03), tr('Neunzehn Bierdeckel, sieben Unterschriften. Die Stadt sagt: „Vorläufig.“', 'Nineteen beer mats, seven signatures. The council says: "Provisionally."')) },
          { w: 6, run: (c) => (neighbors(c, -1), tr('Paragraf 4 ist durchgeweicht. Die Stadt bittet um ein anderes Format.', 'Section 4 is soaked through. The council asks for a different format.')) },
        ]) },
        { label: tr('Sagen, man sei eine Bewegung', 'Say that you are a movement'), run: (c) => (supporters(c, 1), tr('Die Sachbearbeiterin sucht das Formular für Bewegungen. Sie sucht noch.', 'The clerk is looking for the form for movements. She is still looking.')) },
      ],
      ignore: (c) => (neighbors(c, -1), tr('Die Stadt führt euch jetzt als „unklare Personengruppe mit Ball“.', 'The council now lists you as "unclear group of persons with ball".')),
    }),
    waschen: own('freizeit', 'kabine', {
      to: 2,
      title: tr('Wer wäscht die Trikots?', 'Who washes the shirts?'),
      text: () => tr('Die Tasche mit den Trikots steht seit Sonntag im Flur. Sie steht inzwischen von allein.', 'The bag with the shirts has been in the hall since Sunday. By now it is standing up by itself.'),
      options: [
        { label: tr('Einen Waschplan aushängen', 'Put up a washing rota'), run: outcome([
          { w: 6, run: (c) => (adjustMood(c, 0.03), tr('Jede Woche ein anderer. Seitdem riecht man den Gegner zuerst.', 'Someone different every week. Since then you smell the opponents first.')) },
          { w: 4, run: (c) => (adjustMood(c, -0.02), tr('Der Zweite auf dem Plan hat bei 90 Grad gewaschen. Ihr spielt jetzt in Rosa und eine Nummer kleiner.', 'The second man on the rota washed them at 90 degrees. You now play in pink and one size smaller.')) },
        ]) },
        { label: tr('In die Wäscherei geben', 'Take them to the laundry'), cost: 'waescherei', run: (c) => (adjustMood(c, 0.04), tr('Gebügelt. Einer traut sich nicht mehr zu grätschen.', 'Ironed. One player no longer dares to slide.')) },
        { label: tr('Selbst waschen', 'Wash them yourself'), run: (c) => (backing(c, 1), adjustMood(c, 0.02), tr('Der Präsident hängt Trikots auf. Zwei Nachbarn fotografieren es.', 'The president is hanging up shirts. Two neighbours take a photo.')) },
      ],
      ignore: (c) => (adjustMood(c, -0.04), tr('Am Sonntag wollte niemand die Tasche öffnen. Gespielt wurde in Unterhemden.', 'On Sunday nobody wanted to open the bag. They played in vests.')),
    }),

    // --- Kreisklasse und Kreisliga --------------------------------------------------------------------------------------
    gastspiel: own('kreis', 'platz', {
      to: 6, needs: withGround,
      title: tr('Ein Zirkus braucht eine Wiese', 'A circus needs a field'),
      text: (c) => tr(`Die Wiese am Ortsrand steht unter Wasser. Der Zirkusdirektor fragt, ob er fünf Tage auf euren Platz darf. Er zahlt ${price(c, 'zirkus')} € und hat ein Lama dabei.`, `The field at the edge of town is under water. The circus director asks whether he can have your pitch for five days. He pays €${price(c, 'zirkus')} and has a llama with him.`),
      options: [
        { label: tr('Zusagen, mit Platten unter dem Zelt', 'Agree, with boards under the tent'), run: outcome([
          { w: 6, run: (c) => (earn(c, tr('Platzmiete vom Zirkus', 'Pitch rent from the circus'), 'zirkus'), neighbors(c, 1), ground(c, -0.05), tr('Fünf ausverkaufte Abende. Im Mittelkreis riecht es nach Popcorn, im Strafraum nach Lama.', 'Five sold-out evenings. The centre circle smells of popcorn, the penalty area of llama.')) },
          { w: 4, run: (c) => (earn(c, tr('Platzmiete vom Zirkus', 'Pitch rent from the circus'), 'zirkus'), ground(c, -0.12), tr('Es hat geregnet. Das Zelt steht noch zwei Tage länger, weil der Lastwagen feststeckt.', 'It rained. The tent stays two days longer because the lorry is stuck.')) },
        ]) },
        { label: tr('Nur den Parkplatz anbieten', 'Offer only the car park'), run: (c) => (earn(c, tr('Stellplatz für den Zirkus', 'Parking space for the circus'), 'zirkusHalb'), tr('Das Zelt passt knapp. Der Seiltänzer läuft bis zum Kassenhäuschen.', 'The tent just about fits. The tightrope walker goes as far as the ticket booth.')) },
        { label: tr('Absagen: Der Rasen ist heilig', 'Decline: the grass is sacred'), run: (c) => (ground(c, 0.02), happy(c, 2), tr('Der Platz bleibt heil. Das Lama schaut lange zurück.', 'The pitch stays intact. The llama looks back for a long time.')) },
      ],
      ignore: (c) => (ground(c, -0.06), tr('Der Zirkus hat das Schweigen als Ja verstanden. Abgebaut ist, bezahlt ist nicht.', 'The circus took silence for a yes. It has packed up; it has not paid.')),
    }),
    altpapier: own('kreis', 'jugend', {
      yearly: true,
      title: tr('Ein Container für die Jugendkasse', 'A container for the youth fund'),
      text: () => tr('Die Jugend will Altpapier sammeln. Ein Container, drei Anhänger, ein ganzer Ort voller Zeitungen. Es fehlt nur jemand mit Traktor.', 'The youth section wants to collect waste paper. One container, three trailers, a whole town full of newspapers. All that is missing is someone with a tractor.'),
      options: [
        { label: tr('Selbst mitfahren und einsammeln', 'Go along and collect it yourself'), run: outcome([
          { w: 7, run: (c) => (earn(c, tr('Altpapiersammlung der Jugend', 'Youth waste paper collection'), 'altpapier'), youth(c, 0.02), tr('Der Container ist voll. Die C-Jugend hat unterwegs ein Sofa gefunden und behalten.', 'The container is full. The under-15s found a sofa on the way and kept it.')) },
          { w: 3, run: (c) => (youth(c, 0.01), tr('Es regnet. Nasses Papier ist schwer, aber nicht teuer.', 'It is raining. Wet paper is heavy but not worth much.')) },
        ]) },
        { label: tr('Die Feuerwehr um Hilfe bitten', 'Ask the fire brigade for help'), run: (c) => (earn(c, tr('Altpapiersammlung, geteilt mit der Feuerwehr', 'Waste paper collection, shared with the fire brigade'), 'altpapierHalb'), neighbors(c, 1), youth(c, 0.01), tr('Mit Blaulicht durch den Ort. Halber Erlös, doppelter Spaß.', 'Through the town with blue lights. Half the proceeds, twice the fun.')) },
        { label: tr('Dieses Jahr nicht', 'Not this year'), run: (c) => (youth(c, -0.01), tr('Die Zeitungen stapeln sich in vierzig Garagen. Bis nächstes Jahr.', 'The newspapers are piling up in forty garages. Until next year.')) },
      ],
      ignore: (c) => (youth(c, -0.015), neighbors(c, -1), tr('Der ganze Ort hat sein Papier an die Straße gestellt. Niemand kam. Es war windig.', 'The whole town put its paper out on the street. Nobody came. It was windy.')),
    }),
    kirmes: own('kreis', 'nachbarn', {
      to: 5, yearly: true,
      title: tr('Die Kirmes ist am Heimspieltag', 'The fair is on match day'),
      text: () => tr('Der Autoscooter steht hundert Meter neben dem Platz. Der Festausschuss fragt, ob ihr später anpfeift. Die Kapelle spielt ab drei.', 'The dodgems are a hundred metres from the pitch. The fair committee asks whether you could kick off later. The band plays from three.'),
      options: [
        { label: tr('Später anpfeifen', 'Kick off later'), run: (c) => (neighbors(c, 1), adjustMood(c, -0.01), tr('Anpfiff nach der Kapelle. Zwei Spieler hatten vorher Zuckerwatte.', 'Kick-off after the band. Two players had candyfloss beforehand.')) },
        { label: tr('Einen eigenen Stand auf der Kirmes', 'Run your own stall at the fair'), cost: 'stand', run: outcome([
          { w: 7, run: (c) => (earn(c, tr('Stand auf der Kirmes', 'Stall at the fair'), 'kirmes'), neighbors(c, 1), tr('Bratwurst bis Mitternacht. Der Stand war voller als das Spiel.', 'Sausages until midnight. The stall was busier than the match.')) },
          { w: 3, run: (c) => (supporters(c, 1), tr('Genau neben der Achterbahn hat kaum jemand Hunger. Zwei neue Mitglieder gibt es trotzdem, eines davon ist blass.', 'Right next to the roller coaster hardly anyone is hungry. There are new members all the same, one of them pale.')) },
        ]) },
        { label: tr('Es bleibt beim Anpfiff', 'The kick-off stands'), run: (c) => (neighbors(c, -1), adjustMood(c, 0.01), tr('Der Schiedsrichter verwechselt zweimal die Hupe vom Autoscooter mit dem Abseits.', 'The referee twice mistakes the dodgems\' horn for offside.')) },
      ],
      ignore: (c) => (neighbors(c, -1), tr('Kapelle und Anpfiff kamen gleichzeitig. Beide Seiten fanden die andere zu laut.', 'Band and kick-off came at the same time. Each side thought the other too loud.')),
    }),
    zweite: own('kreis', 'verband', {
      to: 6,
      title: tr('Die Zweite kriegt keine Mannschaft zusammen', 'The second team cannot raise a side'),
      text: (c) => tr(`Hochzeit, Rücken, Hochzeit, Schicht: Die Zweite ist am Sonntag zu sechst. Wer nicht antritt, zahlt ${price(c, 'nichtantritt')} € Ordnungsgeld.`, `A wedding, a bad back, a wedding, a shift: the second team has six men for Sunday. Not turning up costs a fine of €${price(c, 'nichtantritt')}.`),
      options: [
        { label: tr('Selbst die Alten Herren anrufen', 'Ring the veterans yourself'), run: outcome([
          { w: 6, run: (c) => (supporters(c, 1), tr('Fünf Mann, zusammen 260 Jahre. Sie verlieren 1:6 und reden drei Wochen von dem einen.', 'Five men, 260 years between them. They lose 1–6 and talk about the one for three weeks.')) },
          { w: 4, run: (c) => (pay(c, tr('Ordnungsgeld: nicht angetreten', 'Fine: failure to appear'), 'nichtantritt'), tr('Alle sagen ab, einer mit ärztlichem Attest von 2019. Das Ordnungsgeld wird fällig.', 'Everyone declines, one with a doctor\'s note from 2019. The fine is due.')) },
        ]) },
        { label: tr('Zwei Leute aus der Ersten abstellen', 'Lend two men from the first team'), run: (c) => (adjustMood(c, -0.03), happy(c, -4), team(c, 0.005), tr('Die Zweite gewinnt. Die beiden haben am nächsten Tag Muskelkater und eine Meinung.', 'The second team wins. The two have sore muscles and an opinion the next day.')) },
        { label: tr('Rechtzeitig absagen und zahlen', 'Call it off in time and pay'), cost: 'nichtantritt', run: () => tr('Der Gegner bedankt sich für den freien Sonntag. Der Verband bedankt sich für das Geld.', 'The opponents say thank you for the free Sunday. The association says thank you for the money.') },
      ],
      ignore: (c) => (pay(c, tr('Ordnungsgeld: nicht angetreten', 'Fine: failure to appear'), 'nichtantritt'), backing(c, -1), tr('Der Gegner stand allein auf dem Platz und hat sich selbst 3:0 geschlagen.', 'The opponents stood alone on the pitch and beat themselves 3–0.')),
    }),
    mitfahrer: own('kreis', 'kabine', {
      title: tr('Niemand will mehr fahren', 'Nobody wants to drive any more'),
      text: () => tr('Zum Auswärtsspiel fahren seit Monaten dieselben drei. Sie haben jetzt eine Gewerkschaft gegründet.', 'The same three have been driving to away games for months. They have now formed a union.'),
      options: [
        { label: tr('Spritgeld aus der Vereinskasse', 'Petrol money from the club'), cost: 'spritgeld', lasts: 1, run: (c) => (adjustMood(c, 0.05), tr('Die Gewerkschaft löst sich auf und lädt zur Abschlussfahrt ein.', 'The union dissolves and invites everyone to a farewell trip.')) },
        { label: tr('Reihum fahren, Liste am Spind', 'Take turns, list on the locker'), run: outcome([
          { w: 5, run: (c) => (adjustMood(c, 0.03), tr('Es klappt. Zum ersten Mal kommen alle an, und zwar am selben Ort.', 'It works. For the first time everyone arrives, and at the same place.')) },
          { w: 5, run: (c) => (adjustMood(c, -0.02), tr('Der Dritte auf der Liste hat keinen Führerschein. Er sagt es an der Autobahn.', 'The third man on the list has no driving licence. He mentions it on the motorway.')) },
        ]) },
        { label: tr('Mit der Bahn', 'Take the train'), run: (c) => (adjustMood(c, 0.01), team(c, -0.005), tr('Umsteigen in zwei Orten, die keiner kennt. Man lernt sich besser kennen.', 'Two changes in places nobody has heard of. You get to know each other better.')) },
      ],
      ignore: (c) => (adjustMood(c, -0.04), tr('Beim Auswärtsspiel kamen vier Leute zur zweiten Halbzeit an. Auf einem Mofa.', 'Four men arrived for the second half of the away game. On one moped.')),
    }),

    // --- Bezirksliga bis Verbandsliga -----------------------------------------------------------------------------------
    linien: own('bezirk', 'platz', {
      to: 8, needs: withGround,
      title: tr('Die Mittellinie hat einen Knick', 'The halfway line has a kink'),
      text: () => tr('Der Schiedsrichter hat es in den Bericht geschrieben: „Strafraum links größer als Strafraum rechts.“ Der Platzwart sagt, das sei der Wind.', 'The referee put it in his report: "Left penalty area larger than right penalty area." The groundsman says that is the wind.'),
      options: [
        { label: tr('Einen Markierroboter mieten', 'Rent a line-marking robot'), cost: 'roboter', lasts: 1, run: (c) => (ground(c, 0.03), backing(c, 1), tr('Der Roboter zieht Linien wie ein Lineal. Der Platzwart geht neben ihm her und sagt nichts.', 'The robot draws lines like a ruler. The groundsman walks beside it and says nothing.')) },
        { label: tr('Schnur, Pflöcke und ein Samstagmorgen', 'String, pegs and a Saturday morning'), run: outcome([
          { w: 7, run: (c) => (ground(c, 0.02), tr('Alles gerade. Nur der Elfmeterpunkt ist jetzt ein Zwölfmeterpunkt, aber das merkt keiner.', 'All straight. Only the penalty spot is now a twelve-metre spot, but nobody notices.')) },
          { w: 3, run: (c) => (ground(c, -0.02), tr('Jetzt gibt es zwei Mittellinien. Man einigt sich auf die linke.', 'There are two halfway lines now. Everyone agrees on the left one.')) },
        ]) },
        { label: tr('Dem Platzwart den Rücken stärken', 'Back the groundsman'), run: (c) => (supporters(c, 1), backing(c, -1), tr('Er zieht die Linien weiter mit Gefühl. Man erkennt euren Platz jetzt aus dem Flugzeug.', 'He goes on drawing lines by feel. Your pitch can now be recognised from a plane.')) },
      ],
      ignore: (c) => (pay(c, tr('Ordnungsgeld: Platzaufbau', 'Fine: pitch markings'), 'mahnung'), ground(c, -0.02), tr('Der Verband hat nachgemessen. Mit einem eigenen Maßband, für das ihr bezahlt.', 'The association has measured it. With its own tape measure, which you are paying for.')),
    }),
    hallenturnier: own('bezirk', 'jugend', {
      to: 8, yearly: true,
      title: tr('Ein Hallenturnier mit zwanzig Mannschaften', 'An indoor tournament with twenty teams'),
      text: () => tr('Der Jugendleiter hat schon die Halle gebucht. Jetzt braucht er vierzig Helfer, sechs Pokale und dich am Mikrofon.', 'The youth officer has already booked the sports hall. Now he needs forty helpers, six cups and you at the microphone.'),
      options: [
        { label: tr('Groß aufziehen', 'Make it big'), cost: 'hallenturnier', run: outcome([
          { w: 7, run: (c) => (earn(c, tr('Hallenturnier der Jugend', 'Youth indoor tournament'), 'hallenErloes'), youth(c, 0.03), tr('Zwei Tage, 74 Spiele, 300 Waffeln. Am Mikrofon warst du nach Spiel 20 heiser und danach besser.', 'Two days, 74 games, 300 waffles. At the microphone you were hoarse after game 20 and better from then on.')) },
          { w: 3, run: (c) => (youth(c, 0.02), tr('Sechs Mannschaften sagen ab, die Waffeln nicht. Die Kinder hatten trotzdem den besten Tag des Winters.', 'Six teams cancel, the waffles do not. The children still had the best day of the winter.')) },
        ]) },
        { label: tr('Klein: nur die Nachbarvereine', 'Small: only the clubs next door'), run: (c) => (youth(c, 0.015), neighbors(c, 1), tr('Acht Mannschaften, zwei Kannen Kaffee, kein einziger Streit. Fast unheimlich.', 'Eight teams, two pots of coffee, not one argument. Almost eerie.')) },
        { label: tr('Die Halle wieder abbestellen', 'Cancel the hall'), run: (c) => (youth(c, -0.015), tr('Der Jugendleiter sagt „verstehe“. Er meint etwas anderes.', 'The youth officer says "I see". He means something else.')) },
      ],
      ignore: (c) => (youth(c, -0.02), pay(c, tr('Hallenmiete ohne Turnier', 'Hall rent without a tournament'), 'mahnung'), tr('Zwanzig Mannschaften standen vor einer verschlossenen Halle. Der Schlüssel lag auf deinem Schreibtisch.', 'Twenty teams stood outside a locked hall. The key was on your desk.')),
    }),
    wahlkampf: own('bezirk', 'nachbarn', {
      to: 9,
      title: tr('Ein Kandidat möchte ein Foto', 'A candidate would like a photo'),
      text: () => tr('In vier Wochen wird der Stadtrat gewählt. Ein Kandidat will mit der Mannschaft aufs Plakat. Die Gegenkandidatin hat auch schon angerufen.', 'The town council will be elected in four weeks. One candidate wants the team on his poster. His opponent has rung as well.'),
      options: [
        { label: tr('Beide einladen, mit Torwandschießen', 'Invite both, with a shooting wall'), run: outcome([
          { w: 6, run: (c) => (neighbors(c, 1), supporters(c, 1), tr('Nach zwölf Schüssen steht es 0:0. Zum ersten Mal sind sie sich einig: Die Löcher sind zu klein.', 'It is 0–0 after twelve shots. For the first time they agree: the holes are too small.')) },
          { w: 4, run: (c) => (backing(c, 1), tr('Sie trifft dreimal, er nicht. Er fordert eine Nachzählung.', 'She scores three, he scores none. He demands a recount.')) },
        ]) },
        { label: tr('Absagen: Der Verein ist neutral', 'Decline: the club is neutral'), run: (c) => (backing(c, 2), tr('Beide sind ein bisschen beleidigt. Gleich viel, das ist wichtig.', 'Both are a little offended. Equally, which is important.')) },
        { label: tr('Zusagen, wenn er etwas für den Platz tut', 'Agree if he does something for the pitch'), run: outcome([
          { w: 4, run: (c) => (earn(c, tr('Spende für den Platz', 'Donation for the pitch'), 'wahlspende'), backing(c, -2), tr('Die Spende kommt, das Plakat auch. Der Torwart ist darauf größer als der Kandidat.', 'The donation arrives, and so does the poster. The goalkeeper looks bigger on it than the candidate.')) },
          { w: 6, run: (c) => (backing(c, -4), neighbors(c, -1), tr('Er verspricht viel, verliert und grüßt nicht mehr. Die Gewinnerin merkt sich das Plakat.', 'He promises a lot, loses and no longer says hello. The winner remembers the poster.')) },
        ]) },
      ],
      ignore: (c) => (backing(c, -2), tr('Das Plakat hängt trotzdem, mit einem alten Mannschaftsfoto. Drei darauf spielen längst woanders.', 'The poster is up anyway, with an old team photo. Three of the men in it left long ago.')),
    }),
    kamera: own('bezirk', 'verband', {
      to: 8,
      title: tr('Eine Kamera, die von allein mitfilmt', 'A camera that films on its own'),
      text: () => tr('Ein Anbieter stellt einen Mast auf, die Kamera folgt dem Ball. Jedes Heimspiel im Netz. Beim Probelauf folgte sie der Glatze des Linienrichters.', 'A provider puts up a mast and the camera follows the ball. Every home game online. In the trial it followed the linesman\'s bald head.'),
      options: [
        { label: tr('Für diese Saison buchen', 'Book it for this season'), cost: 'kamera', lasts: 1, run: outcome([
          { w: 6, run: (c) => (supporters(c, 2), team(c, 0.015), tr('Achtzig Leute schauen zu, davon elf aus Übersee. Der Trainer zeigt den Spielern jetzt ihre Wege.', 'Eighty people watch, eleven of them from overseas. The manager now shows the players their runs.')) },
          { w: 4, run: (c) => (supporters(c, 1), adjustMood(c, -0.01), tr('Der beste Clip der Saison ist ein Eigentor. 40.000 Aufrufe.', 'The best clip of the season is an own goal. 40,000 views.')) },
        ]) },
        { label: tr('Den Enkel vom Platzkassierer filmen lassen', 'Let the gateman\'s grandson film'), run: (c) => (supporters(c, 1), youth(c, 0.005), tr('Er filmt gut. Er filmt vor allem seine Freundin auf der Tribüne.', 'He films well. Mostly he films his girlfriend in the stand.')) },
        { label: tr('Nein: Wer zusehen will, soll kommen', 'No: if you want to watch, come along'), run: (c) => (backing(c, 1), tr('Die Kassiererin nickt. Die elf aus Übersee wissen nichts davon.', 'The lady at the gate nods. The eleven overseas know nothing of it.')) },
      ],
      ignore: (c) => (supporters(c, -1), tr('Der Mast steht jetzt beim Nachbarverein. Man sieht eure Auswärtsniederlage von dort in guter Auflösung.', 'The mast is now at the club next door. Your away defeat there can be seen in high resolution.')),
    }),
    anfahrt: own('bezirk', 'kabine', {
      to: 8,
      title: tr('Drei aus der Großstadt wollen Fahrgeld', 'Three from the city want travel money'),
      text: () => tr('Drei Spieler fahren zweimal die Woche zwanzig Kilometer zum Training und zwanzig zurück. Jetzt haben sie nachgerechnet. Die anderen hören genau zu.', 'Three players drive twenty kilometres to training and twenty back, twice a week. Now they have done the sums. The others are listening carefully.'),
      options: [
        { label: tr('Fahrgeld nach Kilometern, für alle gleich', 'Mileage for everyone, same rate'), cost: 'kilometer', lasts: 1, run: (c) => (adjustMood(c, 0.05), tr('Eine Liste, ein Satz, keine Ausnahmen. Der Linksverteidiger bekommt 0,90 € und rahmt sie ein.', 'One list, one rate, no exceptions. The left back gets €0.90 and frames it.')) },
        { label: tr('Ein Training in der Mitte', 'One session halfway'), run: outcome([
          { w: 6, run: (c) => (adjustMood(c, 0.02), team(c, 0.005), tr('Ein Kunstrasen an der Autobahn. Laut, aber alle sind pünktlich.', 'An artificial pitch by the motorway. Noisy, but everyone is on time.')) },
          { w: 4, run: (c) => (happy(c, -5), team(c, -0.015), tr('Jetzt fahren alle, und der Trainer am weitesten.', 'Now everyone is driving, and the manager furthest of all.')) },
        ]) },
        { label: tr('Nein sagen', 'Say no'), run: (c) => (adjustMood(c, -0.04), backing(c, 1), tr('Einer kommt jetzt nur noch donnerstags. Er nennt es Streik, der Trainer nennt es Schonung.', 'One of them now only comes on Thursdays. He calls it a strike, the manager calls it rest.')) },
      ],
      ignore: (c) => (adjustMood(c, -0.05), tr('Die drei sind am Donnerstag an der Ausfahrt vorbeigefahren.', 'On Thursday the three drove straight past the exit.')),
    }),

    // --- Oberliga und Regionalliga --------------------------------------------------------------------------------------
    ausweichplatz: own('ober', 'platz', {
      yearly: true,
      title: tr('Wo spielt ihr, wenn es hier nicht geht?', 'Where do you play if you cannot play here?'),
      text: () => tr('Der Verband will bis Freitag ein Ausweichstadion genannt haben. Der nächste passende Platz gehört dem Verein, mit dem ihr seit elf Jahren nicht redet.', 'The association wants the name of an alternative ground by Friday. The nearest suitable one belongs to the club you have not spoken to for eleven years.'),
      options: [
        { label: tr('Hinfahren und fragen', 'Drive over and ask'), run: outcome([
          { w: 6, run: (c) => (neighbors(c, 1), backing(c, 1), tr('Keiner weiß mehr, worum es vor elf Jahren ging. Der Vertrag passt auf eine Seite.', 'Nobody remembers what it was about eleven years ago. The contract fits on one page.')) },
          { w: 4, run: (c) => (backing(c, -1), tr('Doch, einer weiß es noch. Er hat einen Ordner.', 'Actually, one man does remember. He has a folder.')) },
        ]) },
        { label: tr('Einen Platz weiter weg mieten', 'Rent a ground further away'), cost: 'ausweich', run: () => tr('Neunzig Kilometer, aber mit Flutlicht. Man hofft auf trockenes Wetter.', 'Ninety kilometres, but with floodlights. Everyone hopes for dry weather.') },
        { label: tr('Den eigenen Platz besser entwässern', 'Improve your own drainage'), cost: 'draenage', lasts: 2, run: (c) => (ground(c, 0.1), backing(c, 1), tr('Ein Bagger, ein Kieslaster, ein trockener Strafraum. Der Verband nimmt es zu Protokoll.', 'A digger, a lorry of gravel, a dry penalty area. The association takes note.')) },
      ],
      ignore: (c) => (pay(c, tr('Ordnungsgeld: kein Ausweichstadion', 'Fine: no alternative ground'), 'ausweichStrafe'), tr('Ihr habt kein Ausweichstadion genannt. Der Verband nennt jetzt einen Betrag.', 'You did not name an alternative ground. The association has now named a sum.')),
    }),
    jugendbus: own('ober', 'jugend', {
      title: tr('Der Jugendbus hat keinen TÜV mehr', 'The youth minibus has failed its inspection'),
      text: () => tr('Neun Sitze, 312.000 Kilometer, zwei Türen, von denen eine aufgeht. Am Samstag fährt die U17 damit zum Auswärtsspiel.', 'Nine seats, 312,000 kilometres, two doors, one of which opens. On Saturday the under-17s are taking it to an away game.'),
      options: [
        { label: tr('Reparieren lassen', 'Have it repaired'), cost: 'busTuev', lasts: 1, run: (c) => (youth(c, 0.02), tr('Die zweite Tür geht auch. Keiner wusste, dass dahinter ein Sitz ist.', 'The second door works too. Nobody knew there was a seat behind it.')) },
        { label: tr('Eltern um Fahrdienst bitten', 'Ask the parents to drive'), run: outcome([
          { w: 6, run: (c) => (youth(c, 0.01), tr('Sieben Autos, ein Korso. Der Gegner hält es für einen Autokorso und gratuliert.', 'Seven cars in convoy. The opponents take it for a victory parade and congratulate you.')) },
          { w: 4, run: (c) => (youth(c, -0.02), tr('Zwei Autos finden den Platz nicht. Gespielt wird zu neunt.', 'Two cars cannot find the ground. They play with nine.')) },
        ]) },
        { label: tr('Ein Autohaus um einen Leihwagen bitten', 'Ask a car dealer for a loan vehicle'), run: outcome([
          { w: 5, run: (c) => (youth(c, 0.02), supporters(c, 1), tr('Ein neuer Bus für ein Foto mit der U17. Alle neun Sitze, alle Türen.', 'A new minibus in return for a photo with the under-17s. All nine seats, all doors.')) },
          { w: 5, run: () => tr('Das Autohaus bietet ein Cabrio an. Es hat zwei Sitze.', 'The dealer offers a convertible. It has two seats.') },
        ]) },
      ],
      ignore: (c) => (youth(c, -0.03), tr('Die U17 stand am Samstag vor einem Bus, der nicht fahren durfte. Das Spiel ist verloren gewertet.', 'On Saturday the under-17s stood in front of a bus that was not allowed to drive. The match has been awarded against them.')),
    }),
    baeckerei: own('ober', 'nachbarn', {
      title: tr('Achthundert Gästefans und eine Bäckerei', 'Eight hundred away fans and a bakery'),
      text: () => tr('Der Weg vom Bahnhof zum Stadion führt an der Bäckerei vorbei. Die Bäckerin fragt: zumachen oder mehr backen?', 'The way from the station to the ground leads past the bakery. The baker asks: close up or bake more?'),
      options: [
        { label: tr('Mehr backen, der Verein nimmt den Rest ab', 'Bake more, the club buys what is left'), cost: 'broetchen', run: outcome([
          { w: 7, run: (c) => (neighbors(c, 2), tr('Um halb zwei ist alles ausverkauft. Die Gästefans singen ein Lied über Streuselkuchen.', 'By half past one everything is sold out. The away fans sing a song about crumble cake.')) },
          { w: 3, run: (c) => (neighbors(c, 1), adjustMood(c, 0.02), tr('Der Sonderzug hat Verspätung. Die Mannschaft frühstückt bis Mittwoch Mohnschnecken.', 'The special train is late. The team has poppy seed buns for breakfast until Wednesday.')) },
        ]) },
        { label: tr('Zwei Ordner vor die Tür stellen', 'Put two stewards at the door'), run: (c) => (neighbors(c, 1), tr('Nichts passiert. Beide Ordner haben zugenommen.', 'Nothing happens. Both stewards have put on weight.')) },
        { label: tr('Eine andere Strecke ausschildern', 'Signpost a different route'), run: outcome([
          { w: 5, run: (c) => (neighbors(c, 1), tr('Achthundert Leute laufen durch das Gewerbegebiet. Ein Baumarkt macht den Umsatz seines Lebens.', 'Eight hundred people walk through the industrial estate. A DIY store has the best day of its life.')) },
          { w: 5, run: (c) => (neighbors(c, -1), tr('Ein Pfeil zeigt in die falsche Richtung. Achthundert Leute stehen im Kleingarten.', 'One arrow points the wrong way. Eight hundred people are standing in the allotments.')) },
        ]) },
      ],
      ignore: (c) => (neighbors(c, -1), tr('Die Bäckerin hatte zu, die Gästefans hatten Hunger. Jetzt hat sie eine Scheibe weniger.', 'The bakery was shut and the away fans were hungry. It now has one window fewer.')),
    }),
    ueberlast: own('ober', 'verband', {
      title: tr('Das Ehrenamt ist am Limit', 'The volunteers are at their limit'),
      text: () => tr('Spielberechtigungen, Sicherheitskonzept, Lizenzunterlagen: Deine Schriftführerin macht das nachts. Gestern hat sie dir um 3:12 Uhr ein Komma geschickt.', 'Player registrations, security plan, licence papers: your secretary does it all at night. Yesterday at 3.12 am she sent you a comma.'),
      options: [
        { label: tr('Eine Bürokraft für ein paar Wochen', 'An office temp for a few weeks'), cost: 'buero', run: (c) => ((c.desk.spent = Math.max(0, c.desk.spent - 2)), backing(c, 2), tr('Die Stapel schrumpfen. Du hast diese Woche einen Abend mehr, die Schriftführerin eine ganze Nacht.', 'The piles are shrinking. You have one more evening this week, and your secretary a whole night.')) },
        { label: tr('Die Arbeit auf vier Leute verteilen', 'Share the work among four people'), run: outcome([
          { w: 5, run: (c) => (backing(c, 3), supporters(c, 1), tr('Vier Rentner, vier Ordner, ein Kaffeekränzchen mit Protokoll. Es läuft.', 'Four pensioners, four folders, one coffee morning with minutes. It works.')) },
          { w: 5, run: (c) => (backing(c, -1), tr('Jetzt sucht jeder den Ordner, den ein anderer hat.', 'Now everyone is looking for the folder that someone else has.')) },
        ]) },
        { label: tr('Blumen und ein freies Wochenende', 'Flowers and a weekend off'), cost: 'blumen', run: (c) => (backing(c, 2), tr('Sie freut sich wirklich. Am Montag kommt ein Semikolon.', 'She is really pleased. On Monday a semicolon arrives.')) },
      ],
      ignore: (c) => (backing(c, -4), pay(c, tr('Säumniszuschlag', 'Late fee'), 'saeumnis'), tr('Die Schriftführerin hat drei Wochen Urlaub eingereicht. Handschriftlich, mit allen Kommas.', 'Your secretary has asked for three weeks off. By hand, with every comma.')),
    }),
    schichten: own('ober', 'kabine', {
      needs: (c) => (c.hired ? {} : null),
      title: tr('Die halbe Mannschaft arbeitet noch', 'Half the team still has a job'),
      text: (c) => tr(`${c.hired?.name ?? 'Der Trainer'} will vormittags trainieren. Der Innenverteidiger steht vormittags am Hochregal, der Zehner unterrichtet Erdkunde.`, `${c.hired?.name ?? 'The manager'} wants to train in the mornings. In the mornings the centre back is in a warehouse and the number ten teaches geography.`),
      options: [
        { label: tr('Mit den Arbeitgebern reden', 'Talk to the employers'), run: outcome([
          { w: 5, run: (c) => (happy(c, 6), team(c, 0.03), tr('Das Hochregal hat ein Herz für Fußball. Die Schule auch, aber nur mittwochs.', 'The warehouse has a heart for football. So has the school, but only on Wednesdays.')) },
          { w: 5, run: (c) => (happy(c, -3), tr('„Wer vertritt ihn dann? Sie?“ Du kannst kein Erdkunde.', '"And who will cover for him? You?" You are no good at geography.')) },
        ]) },
        { label: tr('Verdienstausfall bezahlen', 'Pay for lost earnings'), cost: 'ausfall', lasts: 1, run: (c) => (happy(c, 8), team(c, 0.04), adjustMood(c, 0.02), tr('Zweimal die Woche vormittags. Der Zehner korrigiert Klausuren im Entmüdungsbecken.', 'Twice a week in the morning. The number ten marks tests in the recovery pool.')) },
        { label: tr('Es bleibt beim Abend', 'Training stays in the evening'), run: (c) => (happy(c, -7), adjustMood(c, 0.03), tr('Die Mannschaft ist erleichtert. Der Trainer zeichnet jetzt nachts Übungen.', 'The team is relieved. The manager now draws up drills at night.')) },
      ],
      ignore: (c) => (happy(c, -5), team(c, -0.02), tr('Am Dienstagvormittag stand der Trainer mit sechs Leuten da. Zwei davon waren Torhüter.', 'On Tuesday morning the manager had six men. Two of them were goalkeepers.')),
    }),

    // --- 3. Liga bis 1. Liga --------------------------------------------------------------------------------------------
    lampen: own('profi', 'platz', {
      title: tr('Der Rasen braucht Sonne', 'The grass needs sunshine'),
      text: () => tr('Hinter der neuen Tribüne ist der Strafraum von Oktober bis März im Schatten. Der Greenkeeper hätte gern Lampen. Er sagt, er schläft schlecht, der Rasen auch.', 'Behind the new stand the penalty area is in the shade from October to March. The groundsman would like lamps. He says he sleeps badly, and so does the grass.'),
      options: [
        { label: tr('Wachstumslampen mieten', 'Rent growth lamps'), cost: 'lampen', lasts: 1, run: (c) => (ground(c, 0.15), tr('Nachts leuchtet das Stadion rosa. Drei Anwohner halten es für eine Landung, der Rasen für Juni.', 'At night the stadium glows pink. Three residents take it for a landing, the grass takes it for June.')) },
        { label: tr('Einen schattenfesten Rasen säen', 'Sow shade-tolerant grass'), cost: 'saat', run: outcome([
          { w: 6, run: (c) => (ground(c, 0.08), tr('Er wächst. Etwas dunkler, etwas dichter, der Linksaußen sagt: etwas langsamer.', 'It grows. A little darker, a little denser and, the left winger says, a little slower.')) },
          { w: 4, run: (c) => (ground(c, 0.01), tr('Die Amseln finden den neuen Samen hervorragend.', 'The blackbirds find the new seed excellent.')) },
        ]) },
        { label: tr('Die Spieler sollen im Hellen ausrutschen', 'Let them slip in daylight'), run: (c) => (ground(c, -0.06), happy(c, -3), tr('Der Strafraum wird im Dezember zur Rutschbahn. Beide Torhüter unterschreiben dieselbe Beschwerde.', 'In December the penalty area turns into a slide. Both goalkeepers sign the same complaint.')) },
      ],
      ignore: (c) => (ground(c, -0.1), tr('Der Strafraum ist braun. Im Fernsehen sieht er aus wie Asche, und die Experten sagen es auch.', 'The penalty area is brown. On television it looks like cinders, and the pundits say so.')),
    }),
    pruefung: own('profi', 'jugend', {
      yearly: true,
      title: tr('Die Jugendarbeit wird geprüft', 'The youth programme is being inspected'),
      text: () => tr('Zwei Tage, drei Prüfer, 250 Kriterien. Kriterium 114: „Werden die Spieler nach ihrer Meinung gefragt?“ Die Spieler sagen, sie wurden noch nie gefragt.', 'Two days, three inspectors, 250 criteria. Criterion 114: "Are the players asked for their opinion?" The players say nobody has ever asked them.'),
      options: [
        { label: tr('Die Lücken vorher schließen', 'Close the gaps beforehand'), cost: 'zertifikat', run: (c) => (youth(c, 0.05), backing(c, 2), tr('Bestanden, mit Auszeichnung. Kriterium 114 hängt jetzt gerahmt im Flur.', 'Passed with distinction. Criterion 114 now hangs framed in the corridor.')) },
        { label: tr('Alles zeigen, wie es ist', 'Show everything as it is'), run: outcome([
          { w: 6, run: (c) => (youth(c, 0.03), tr('„Selten so ehrliche Trainer gesehen.“ Zwei Auflagen, drei Sterne.', '"We have rarely seen such honest coaches." Two conditions, three stars.')) },
          { w: 4, run: (c) => (youth(c, -0.02), backing(c, -2), tr('Ein Prüfer öffnet die falsche Tür. Dahinter steht das Maskottchen und raucht.', 'An inspector opens the wrong door. Behind it the mascot is having a cigarette.')) },
        ]) },
        { label: tr('Die U15 führt die Prüfer herum', 'Let the under-15s show the inspectors round'), run: outcome([
          { w: 7, run: (c) => (youth(c, 0.035), supporters(c, 1), tr('Die Kinder zeigen alles, auch das Loch im Zaun. Die Prüfer sind begeistert, vom Loch weniger.', 'The children show them everything, including the hole in the fence. The inspectors are delighted, less so with the hole.')) },
          { w: 3, run: (c) => (youth(c, 0.005), tr('Die Kinder zeigen vor allem den Getränkeautomaten.', 'The children mostly show them the vending machine.')) },
        ]) },
      ],
      ignore: (c) => (youth(c, -0.04), backing(c, -2), tr('Die Prüfer standen vor dem Tor. Der Pförtner hielt sie für Scouts.', 'The inspectors stood at the gate. The porter took them for scouts.')),
    }),
    letzterbus: own('profi', 'nachbarn', {
      title: tr('Nach dem Abpfiff fährt kein Bus mehr', 'No bus after the final whistle'),
      text: () => tr('Abendspiel, Abpfiff um 22:25 Uhr, der letzte Bus fährt um 22:20 Uhr. Die Anwohner erzählen von Leuten, die in ihren Hecken schlafen.', 'An evening game, final whistle at 10.25 pm, last bus at 10.20 pm. The residents tell of people sleeping in their hedges.'),
      options: [
        { label: tr('Sonderbusse bestellen', 'Order special buses'), cost: 'busse', run: (c) => (neighbors(c, 2), supporters(c, 1), tr('Die Busse fahren im Fünf-Minuten-Takt. Ein Fahrer hupt den Fangesang mit.', 'The buses run every five minutes. One driver honks along to the chants.')) },
        { label: tr('Mit den Verkehrsbetrieben verhandeln', 'Negotiate with the transport company'), run: outcome([
          { w: 5, run: (c) => (neighbors(c, 1), backing(c, 2), tr('Der letzte Bus wartet jetzt auf den Abpfiff. Bei Verlängerung auch. Der Fahrer ist Fan.', 'The last bus now waits for the final whistle. Extra time included. The driver is a fan.')) },
          { w: 5, run: (c) => (backing(c, -1), tr('„Der Fahrplan ist der Fahrplan.“ Man reicht dir einen Fahrplan.', '"The timetable is the timetable." They hand you a timetable.')) },
        ]) },
        { label: tr('Die Kneipe im Stadion länger öffnen', 'Keep the stadium bar open longer'), run: (c) => (earn(c, tr('Längerer Ausschank nach dem Spiel', 'Longer bar hours after the game'), 'ausschank'), neighbors(c, -1), tr('Niemand will mehr weg. Um eins auch nicht.', 'Nobody wants to leave any more. Not at one o\'clock either.')) },
      ],
      ignore: (c) => (neighbors(c, -1), backing(c, -2), tr('Nach dem Abendspiel liefen viertausend Leute durch die Siedlung. Singend, und mit guter Kondition.', 'After the evening game four thousand people walked through the estate. Singing, and with good stamina.')),
    }),
    verteilung: own('profi', 'verband', {
      yearly: true,
      title: tr('Die Vereine streiten um das Fernsehgeld', 'The clubs are arguing over the television money'),
      text: () => tr('Ligaversammlung, Punkt 3: Bekommt jeder gleich viel, oder die Großen mehr? Deine Stimme könnte den Ausschlag geben. Das sagen sie allen.', 'League meeting, item 3: does everyone get the same, or the big clubs more? Your vote could decide it. They tell everyone that.'),
      options: [
        { label: tr('Für gleiche Anteile stimmen', 'Vote for equal shares'), run: outcome([
          { w: 5, run: (c) => (earn(c, tr('Nachzahlung Fernsehgeld', 'Television money, back payment'), 'tvanteil'), backing(c, 2), tr('Angenommen mit einer Stimme Mehrheit. Siebzehn Präsidenten sagen, es war ihre.', 'Carried by one vote. Seventeen presidents say it was theirs.')) },
          { w: 5, run: (c) => (backing(c, 2), tr('Abgelehnt. In der Kurve hängt trotzdem ein Spruchband mit deinem Namen, und es ist nett gemeint.', 'Rejected. Even so, there is a banner with your name in the end, and it is meant kindly.')) },
        ]) },
        { label: tr('Für mehr Leistungsgeld stimmen', 'Vote for more merit money'), run: outcome([
          { w: 5, run: (c) => (earn(c, tr('Nachzahlung Fernsehgeld', 'Television money, back payment'), 'tvanteil'), backing(c, -2), tr('Angenommen. Der Meister schickt Blumen. Die Karte ist größer als der Strauß.', 'Carried. The champions send flowers. The card is bigger than the bunch.')) },
          { w: 5, run: (c) => (backing(c, -3), tr('Abgelehnt. Im Protokoll steht, wie du gestimmt hast.', 'Rejected. The minutes record how you voted.')) },
        ]) },
        { label: tr('Einen Kompromiss vorschlagen', 'Propose a compromise'), run: outcome([
          { w: 6, run: (c) => (backing(c, 3), tr('Nach sechs Stunden heißt der Kompromiss wie du. Keiner versteht ihn, alle stimmen zu.', 'After six hours the compromise bears your name. Nobody understands it, everybody agrees.')) },
          { w: 4, run: (c) => (backing(c, 1), tr('Vertagt. Die Schnittchen waren besser als in der Kreisliga.', 'Adjourned. The sandwiches were better than in the district league.')) },
        ]) },
      ],
      ignore: (c) => (backing(c, -2), tr('Dein Stuhl blieb leer. Die Abstimmung ging 17 zu 17 aus.', 'Your chair stayed empty. The vote ended 17 to 17.')),
    }),
    extrawurst: own('profi', 'kabine', {
      title: tr('Ein Spieler will seinen Koch mitbringen', 'A player wants to bring his own chef'),
      text: () => tr('Und den Friseur. Und einen Parkplatz für beide. Die Mannschaft hat schon eine Strichliste, wer als Nächster etwas will.', 'And his barber. And a parking space for both. The team already has a tally of who wants something next.'),
      options: [
        { label: tr('Eine Regel für alle', 'One rule for everyone'), run: (c) => (adjustMood(c, 0.03), happy(c, 3), tr('Keine Köche, keine Friseure. Der Spieler kommt am Montag mit einem Topfschnitt, aus Protest.', 'No chefs, no barbers. On Monday the player turns up with a pudding-basin haircut, in protest.')) },
        { label: tr('Der Koch darf, wenn er für alle kocht', 'The chef may come if he cooks for everyone'), cost: 'koch', run: outcome([
          { w: 7, run: (c) => (adjustMood(c, 0.06), team(c, 0.01), tr('Zum ersten Mal kommen alle pünktlich: zum Mittagessen.', 'For the first time everyone is on time: for lunch.')) },
          { w: 3, run: (c) => (adjustMood(c, 0.01), tr('Der Koch und die Kantinenchefin reden nicht miteinander. Es gibt jetzt zwei Suppen.', 'The chef and the canteen manager are not speaking. There are two soups now.')) },
        ]) },
        { label: tr('Alles genehmigen, er schießt die Tore', 'Approve it all, he scores the goals'), run: (c) => (adjustMood(c, -0.05), happy(c, -6), tr('Der Ersatztorwart bringt am nächsten Tag seinen Hund mit. Mit demselben Argument.', 'The next day the reserve goalkeeper brings his dog. With the same argument.')) },
      ],
      ignore: (c) => (adjustMood(c, -0.04), tr('Der Koch stand einfach in der Kantine. Der Friseur in der Dusche.', 'The chef simply turned up in the canteen. The barber in the showers.')),
    }),
  };
}
