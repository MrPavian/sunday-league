// Mehr Vorrat für den frischen Schreibtisch (PM-10, ROADMAP 90 b, Schalter DESK.fresh in desk.js): Ein Anliegen ruht eine ganze Saison,
// also braucht jede Liga genug verschiedene. Ohne diese hier waren in den Profiligen nur 15 für 34 Wochen möglich (gemessen).
// Aufbau und Wirkungsgrößen wie deskmatters.js (Spielwerte), Beträge in deskprices.js. Als Funktion, weil sich die Dateien gegenseitig laden
// (nur über deskmatters.js einbinden).
import { tr } from '../core/i18n.js';
import { backing, earn, ground, happy, neighbors, supporters, team, youth } from './deskmatters.js';
import { adjustMood } from './events.js';
import { outcome } from './outcomes.js';
import { hasGround } from './platz.js';

const more = (area, m) => ({ part: 'fresh', area, needs: () => ({}), ...m });
const withGround = (c) => (hasGround(c) ? {} : null);

export function moreMatters() {
  return {
    // --- Platz ------------------------------------------------------------------------------------------------------------
    hunde: more('platz', {
      to: 8, needs: withGround,
      title: tr('Auf dem Platz wird Gassi gegangen', 'Your pitch is a dog walk'),
      text: () => tr('Jeden Morgen um sieben laufen fünf Hunde über den Rasen. Der Linksaußen hat am Sonntag gemerkt, dass einer davon krank war.', 'Every morning at seven five dogs run across the grass. On Sunday the left winger found out that one of them had been ill.'),
      options: [
        { label: tr('Eine Hundewiese nebenan abstecken', 'Mark out a dog meadow next door'), cost: 'hundewiese', lasts: 2, run: (c) => (ground(c, 0.05), neighbors(c, 1), tr('Die Hunde haben jetzt ein eigenes Feld. Mit Linien. Ein Dackel steht immer im Abseits.', 'The dogs now have a field of their own. With lines. One dachshund is always offside.')) },
        { label: tr('Um sieben selbst am Tor stehen', 'Stand at the gate yourself at seven'), run: outcome([
          { w: 6, run: (c) => (ground(c, 0.03), tr('Drei Morgen, fünf Gespräche, ein Kaffee aus der Thermoskanne. Seitdem bleiben sie am Zaun.', 'Three mornings, five chats, one coffee from a flask. They have stayed by the fence ever since.')) },
          { w: 4, run: (c) => (neighbors(c, -1), tr('Ein Mops hat dir ans Bein gepinkelt. Seine Besitzerin fand, du hättest angefangen.', 'A pug peed on your leg. Its owner felt that you had started it.')) },
        ]) },
        { label: tr('Ein Schild mit einem strengen Hund', 'A sign with a stern dog on it'), run: outcome([
          { w: 4, run: (c) => (ground(c, 0.02), tr('Das Schild wirkt. Vor allem auf den Zeugwart, der einen Umweg geht.', 'The sign works. Especially on the kit man, who now takes a detour.')) },
          { w: 6, run: (c) => (ground(c, -0.03), tr('Die Hunde können nicht lesen. Einer hat das Schild markiert.', 'The dogs cannot read. One of them has marked the sign.')) },
        ]) },
      ],
      ignore: (c) => (ground(c, -0.06), tr('Inzwischen sind es acht Hunde. Die Mannschaft läuft beim Aufwärmen mit gesenktem Blick.', 'There are eight dogs by now. The team warms up with lowered eyes.')),
    }),
    igel: more('platz', {
      to: 8, needs: withGround,
      title: tr('Ein Igel wohnt unter der Trainerbank', 'A hedgehog lives under the dugout'),
      text: () => tr('Er schläft tagsüber und schnarcht. Die Gäste haben sich schon zweimal beschwert, weil sie dachten, es sei der Trainer.', 'It sleeps during the day and snores. Visiting teams have complained twice, because they thought it was the manager.'),
      options: [
        { label: tr('Ein Igelhaus hinter die Hecke bauen', 'Build a hedgehog house behind the hedge'), cost: 'kuchen', run: (c) => (neighbors(c, 1), tr('Aus einer Weinkiste und Laub. Die Grundschule kommt zum Besichtigen, der Igel öffnet nicht.', 'Made from a wine crate and leaves. The primary school comes to visit; the hedgehog does not open.')) },
        { label: tr('Zum Glücksbringer erklären', 'Declare it a lucky charm'), run: outcome([
          { w: 6, run: (c) => (adjustMood(c, 0.03), supporters(c, 1), tr('Er heißt jetzt Libero, weil er hinten bleibt. Vor jedem Spiel klopft die Mannschaft auf die Bank.', 'He is now called Sweeper, because he stays at the back. Before every game the team knocks on the bench.')) },
          { w: 4, run: (c) => (adjustMood(c, -0.02), tr('Der Ersatztorwart hat sich auf ihn gesetzt. Beiden geht es gut, aber sie meiden sich.', 'The reserve goalkeeper sat on him. Both are fine, but they avoid each other.')) },
        ]) },
        { label: tr('Die Bank auf die andere Seite tragen', 'Carry the dugout to the other side'), run: (c) => (ground(c, -0.02), tr('Vier Mann, zwei Stunden, tiefe Spuren im Rasen. Der Igel ist mit umgezogen.', 'Four men, two hours, deep marks in the grass. The hedgehog moved with it.')) },
      ],
      ignore: (c) => (adjustMood(c, -0.02), tr('Der Igel hat Besuch bekommen. Unter der Bank wohnen jetzt vier, und die Ersatzspieler stehen lieber.', 'The hedgehog has had company. There are four under the dugout now, and the substitutes prefer to stand.')),
    }),
    drohne: more('platz', {
      from: 5,
      title: tr('Über dem Training summt etwas', 'Something is humming above training'),
      text: () => tr('Seit drei Einheiten steht eine Drohne über dem Platz. Immer, wenn Ecken geübt werden.', 'For three sessions a drone has been hovering over the pitch. Always when corners are being practised.'),
      options: [
        { label: tr('Absichtlich Unsinn einstudieren', 'Rehearse nonsense on purpose'), run: outcome([
          { w: 6, run: (c) => (adjustMood(c, 0.04), happy(c, 4), tr('Der nächste Gegner verteidigte eure Ecken zu neunt an der Mittellinie. Der Trainer weint vor Glück.', 'The next opponents defended your corners with nine men on the halfway line. The manager is in tears of joy.')) },
          { w: 4, run: (c) => (team(c, -0.01), tr('Der Unsinn war sehr eingängig. Am Sonntag hat ihn die eigene Mannschaft gespielt.', 'The nonsense was very catchy. On Sunday your own team played it.')) },
        ]) },
        { label: tr('Sichtschutz an den Zaun hängen', 'Hang screens on the fence'), cost: 'sichtschutz', lasts: 2, run: (c) => (happy(c, 3), team(c, 0.01), tr('Von der Seite sieht jetzt keiner mehr etwas. Von oben schon, aber die Drohne ist beleidigt abgezogen.', 'Nobody can see anything from the side now. From above they still can, but the drone has left in a huff.')) },
        { label: tr('Dem Piloten hinterhergehen', 'Follow it back to its pilot'), run: outcome([
          { w: 5, run: (c) => (youth(c, 0.02), tr('Am anderen Ende stand ein Zwölfjähriger aus eurer D-Jugend. Er wollte nur sehen, wie die Großen das machen.', 'At the other end stood a twelve-year-old from your own U13s. He only wanted to see how the grown-ups do it.')) },
          { w: 5, run: (c) => (adjustMood(c, -0.01), tr('Der Pilot war schneller. Er fuhr ein Fahrrad mit dem Wimpel des Nachbarvereins.', 'The pilot was faster. He rode a bicycle with the pennant of the club next door.')) },
        ]) },
      ],
      ignore: (c) => (happy(c, -4), team(c, -0.01), tr('Im Netz steht jetzt ein Film: „Alle Ecken, in Zeitlupe“. Er hat mehr Zuschauer als euer Heimspiel.', 'There is a film online now: "All their corners, in slow motion". It has more viewers than your home game.')),
    }),
    konzert: more('platz', {
      from: 9, needs: withGround,
      title: tr('Eine Band will euer Stadion mieten', 'A band wants to hire your stadium'),
      text: () => tr('Zwei Abende, eine Bühne im Strafraum und sehr viele Menschen, die springen. Der Platzwart hat sich hingesetzt.', 'Two evenings, a stage in the penalty area and a great many people jumping. The groundsman had to sit down.'),
      options: [
        { label: tr('Zusagen und Platten auf den Rasen legen', 'Agree and lay panels over the grass'), run: (c) => (earn(c, tr('Konzert im Stadion', 'Concert in the stadium'), 'konzert'), ground(c, -0.08), neighbors(c, -1), tr('Die Kasse klingelt, die Ohren auch. Unter den Platten ist der Rasen jetzt gelb wie eine Karte.', 'The till is ringing, and so are your ears. Under the panels the grass is now as yellow as a card.')) },
        { label: tr('Nur ein Abend, ohne Bässe nach zehn', 'One evening only, no bass after ten'), run: (c) => (earn(c, tr('Konzert im Stadion', 'Concert in the stadium'), 'konzertKlein'), ground(c, -0.03), tr('Um 22 Uhr spielte die Band ohne Strom weiter. Das war der beste Teil.', 'At ten the band carried on without power. That was the best part.')) },
        { label: tr('Absagen, der Rasen geht vor', 'Turn it down, the grass comes first'), run: (c) => (happy(c, 4), ground(c, 0.02), tr('Der Platzwart hat dir die Hand geschüttelt. Sehr lange.', 'The groundsman shook your hand. For a very long time.')) },
      ],
      ignore: (c) => (supporters(c, -1), tr('Die Band spielt jetzt beim Rivalen. Auf dem Plakat steht: „Hier geht noch was.“', 'The band is now playing at your rivals\'. The poster says: "Things still happen here."')),
    }),
    greenkeeper: more('platz', {
      from: 9, needs: withGround,
      title: tr('Ein Golfplatz wirbt um den Platzwart', 'A golf club is after your groundsman'),
      text: () => tr('Achtzehn Grüns, kein einziger Stollen, und mittags gibt es Lachs. Er sagt, er denke darüber nach, und schaut dabei auf den Anstoßkreis.', 'Eighteen greens, not a single stud, and salmon for lunch. He says he is thinking about it, and looks at the centre circle as he does.'),
      options: [
        { label: tr('Einen neuen Maschinenpark versprechen', 'Promise new machinery'), cost: 'maschinen', lasts: 2, run: (c) => (ground(c, 0.12), tr('Er bleibt. Der neue Mäher hat einen Becherhalter und Sitzheizung.', 'He is staying. The new mower has a cup holder and heated seats.')) },
        { label: tr('Ihm den Rasen offiziell widmen', 'Dedicate the pitch to him officially'), run: outcome([
          { w: 6, run: (c) => (ground(c, 0.04), adjustMood(c, 0.02), tr('Am Spielertunnel hängt ein kleines Messingschild mit seinem Namen. Er poliert es vor jedem Spiel.', 'A small brass plate with his name hangs by the tunnel. He polishes it before every match.')) },
          { w: 4, run: (c) => (ground(c, -0.04), tr('Gerührt war er schon. Dienstags ist er trotzdem auf dem Golfplatz, „nur zum Schauen“.', 'He was touched, no doubt. On Tuesdays he is at the golf club all the same, "just to look".')) },
        ]) },
        { label: tr('Ziehen lassen und neu ausschreiben', 'Let him go and advertise the job'), run: (c) => (ground(c, -0.06), tr('Der Neue hat Gartenbau studiert und redet mit den Halmen. Sie antworten noch nicht.', 'The new one has a degree in horticulture and talks to the grass. It does not answer yet.')) },
      ],
      ignore: (c) => (ground(c, -0.1), tr('Er ist weg. Die Linien sind seitdem etwas freier gezogen.', 'He has gone. The lines have been drawn rather more freely since.')),
    }),

    // --- Jugend -----------------------------------------------------------------------------------------------------------
    praktikum: more('jugend', {
      title: tr('Ein Schulpraktikum beim Verein', 'Work experience at the club'),
      text: () => tr('Neunte Klasse, zwei Wochen, und im Bewerbungsschreiben steht: „Ich kann alles außer früh aufstehen.“', 'Year nine, two weeks, and the application says: "I can do anything except get up early."'),
      options: [
        { label: tr('Beim Jugendtraining mithelfen lassen', 'Let them help with youth training'), run: outcome([
          { w: 7, run: (c) => (youth(c, 0.02), tr('Die Kleinen machen plötzlich alles mit. Im Zeugnis steht: „Kann früh aufstehen, wenn Fußball ist.“', 'Suddenly the little ones join in with everything. The report says: "Can get up early if there is football."')) },
          { w: 3, run: (c) => (youth(c, -0.01), tr('Die F-Jugend kennt jetzt vierzehn neue Wörter. Elf davon wollten die Eltern erklärt haben.', 'The under-9s now know fourteen new words. The parents wanted eleven of them explained.')) },
        ]) },
        { label: tr('Das Archiv sortieren lassen', 'Have the archive sorted'), run: outcome([
          { w: 6, run: (c) => (supporters(c, 1), tr('In Karton sieben lag das Foto der Gründungself. Es hängt jetzt im Vereinsheim, und alle suchen ihren Opa.', 'Box seven held a photo of the founding team. It now hangs in the clubhouse, and everybody is looking for their grandad.')) },
          { w: 4, run: () => tr('Die Ordner stehen jetzt nach Farben. Es sieht sehr schön aus, und niemand findet mehr etwas.', 'The folders are now arranged by colour. It looks lovely, and nobody can find anything.') },
        ]) },
        { label: tr('Absagen: Keiner hat Zeit dafür', 'Decline: nobody has time for it'), run: (c) => (youth(c, -0.01), tr('Die Schule versteht das. Das Praktikum läuft jetzt beim Bestatter, und dort war es „mega“.', 'The school understands. The placement is at the undertaker\'s now, and it was "awesome" there.')) },
      ],
      ignore: (c) => (backing(c, -1), tr('Am Montag stand ein Neuntklässler mit Brotdose vor verschlossener Tür. Die Mutter ist Mitglied.', 'On Monday a fourteen-year-old with a lunchbox stood outside a locked door. The mother is a member.')),
    }),
    kinderbrief: more('jugend', {
      title: tr('Ein Brief in Druckbuchstaben', 'A letter in capitals'),
      text: () => tr('„LIEBER VEREIN, WARUM SPIELT MEIN BRUDER IMER UND ICH NIE.“ Darunter eine Zeichnung: eine Bank, ein Kind, Regen.', '"DEAR CLUB, WHY DOES MY BROTHER ALLWAYS PLAY AND ME NEVER." Underneath, a drawing: a bench, a child, rain.'),
      options: [
        { label: tr('Jedes Kind spielt mindestens eine Halbzeit', 'Every child plays at least one half'), run: outcome([
          { w: 7, run: (c) => (youth(c, 0.03), supporters(c, 1), tr('Die Ergebnisse werden schlechter, die Kabine lauter. Drei Kinder, die aufhören wollten, sind geblieben.', 'The results get worse, the changing room gets louder. Three children who wanted to quit have stayed.')) },
          { w: 3, run: (c) => (youth(c, 0.01), backing(c, -1), tr('0:11 am Samstag. Ein Vater mit Strichliste hat um ein Gespräch gebeten.', 'Lost 11–0 on Saturday. A father with a tally sheet has asked for a word.')) },
        ]) },
        { label: tr('Zurückschreiben, auch in Druckbuchstaben', 'Write back, in capitals too'), run: (c) => (youth(c, 0.01), tr('Der Brief hängt jetzt über einem Kinderbett. Am nächsten Samstag durfte die Nummer 14 den Anstoß machen.', 'The letter now hangs above a child\'s bed. Next Saturday number 14 got to kick off.')) },
        { label: tr('Der Jugendleitung hinlegen', 'Pass it on to the youth officer'), run: outcome([
          { w: 5, run: (c) => (youth(c, 0.01), tr('Dort liegt er neben elf anderen. Immerhin hat sie jetzt einen Ordner dafür angelegt.', 'There it lies next to eleven others. At least they have a folder for them now.')) },
          { w: 5, run: (c) => (youth(c, -0.01), tr('Der Zettel kam zurück mit dem Vermerk: „Rechtschreibung üben.“', 'The note came back with a remark: "Practise spelling."')) },
        ]) },
      ],
      ignore: (c) => (youth(c, -0.02), tr('Es kam ein zweiter Brief. Nur die Zeichnung, diesmal ohne Kind auf der Bank.', 'A second letter came. Just the drawing, this time with no child on the bench.')),
    }),
    einlauf: more('jugend', {
      from: 6,
      title: tr('Wer darf an der Hand einlaufen?', 'Who gets to walk out hand in hand?'),
      text: () => tr('Elf Plätze für Einlaufkinder, sechzig Anmeldungen aus der eigenen Jugend. Und ein Sponsor, der „nur sechs“ für seine Kundschaft möchte.', 'Eleven places for mascots, sixty applications from your own youth teams. And a sponsor who would like "only six" for his customers.'),
      options: [
        { label: tr('Alle sechzig laufen ein', 'All sixty walk out'), run: outcome([
          { w: 6, run: (c) => (youth(c, 0.03), supporters(c, 1), tr('Die Mannschaft war zwischen den Kindern nicht zu finden. Der Anstoß kam zwölf Minuten zu spät und unter Applaus.', 'The team could not be found among the children. Kick-off was twelve minutes late, to applause.')) },
          { w: 4, run: (c) => (youth(c, 0.01), neighbors(c, -1), tr('Eines fehlte am Ende. Es saß auf der Ersatzbank der Gäste und hatte dort den ganzen Kuchen gegessen.', 'One was missing at the end. It was sitting on the visitors\' bench and had eaten all their cake.')) },
        ]) },
        { label: tr('Auslosen, der Sponsor bekommt zwei', 'Draw lots, the sponsor gets two'), run: (c) => (youth(c, 0.01), tr('Neun strahlende Kinder, zwei strahlende Kundinnen von acht Jahren. Der Sponsor hat kurz gezählt und dann genickt.', 'Nine beaming children and two beaming customers aged eight. The sponsor counted briefly and then nodded.')) },
        { label: tr('Die sechs Plätze verkaufen', 'Sell the six places'), run: (c) => (earn(c, tr('Einlaufkinder des Sponsors', 'The sponsor\'s mascots'), 'einlauf'), youth(c, -0.02), tr('Das Geld ist da. Am Zaun stehen fünfundfünfzig Kinder und schauen sehr genau zu.', 'The money is in. Fifty-five children stand at the fence and watch very closely.')) },
      ],
      ignore: (c) => (youth(c, -0.02), tr('Am Samstag liefen elf Erwachsene allein ein. Der Torwart hat sich an der Hand des Kapitäns festgehalten.', 'On Saturday eleven grown-ups walked out alone. The goalkeeper held the captain\'s hand.')),
    }),
    internat: more('jugend', {
      from: 10,
      title: tr('Das Internat streikt wegen Kohlrabi', 'The academy boarders are on strike over kohlrabi'),
      text: () => tr('Zum vierten Mal in dieser Woche. Zweiundzwanzig Talente sitzen vor vollen Tellern und haben ein Plakat gemalt.', 'For the fourth time this week. Twenty-two talents sit in front of full plates and have painted a banner.'),
      options: [
        { label: tr('Die Jugend plant einen Tag selbst', 'The kids plan one day themselves'), run: outcome([
          { w: 6, run: (c) => (youth(c, 0.02), tr('Es gab Nudeln mit Nudeln. Dafür wurde zum ersten Mal abgewaschen, und zwar freiwillig.', 'They had pasta with pasta. In return the dishes were done for the first time, and voluntarily.')) },
          { w: 4, run: (c) => (youth(c, -0.01), tr('Sieben Sorten Eis und ein Alibi-Apfel. Das Nachmittagstraining fand im Sitzen statt.', 'Seven kinds of ice cream and one apple for show. Afternoon training took place sitting down.')) },
        ]) },
        { label: tr('Eine neue Küchenleitung einstellen', 'Hire a new head of kitchen'), cost: 'koch', lasts: 2, run: (c) => (youth(c, 0.04), tr('Der Kohlrabi kommt jetzt als Pommes. Keiner hat es gemerkt, bis es im Zeugnis der Blutwerte stand.', 'The kohlrabi now comes as chips. Nobody noticed until the blood tests came back.')) },
        { label: tr('Gegessen wird, was auf den Tisch kommt', 'You eat what is put in front of you'), run: (c) => (youth(c, -0.03), tr('Der Lieferdienst kennt den Hintereingang des Internats inzwischen mit Namen.', 'The delivery riders know the academy\'s back door by name by now.')) },
      ],
      ignore: (c) => (youth(c, -0.03), tr('Ein Foto des Plakats steht in der Zeitung. Ein Kohlrabi-Bauer verlangt eine Gegendarstellung.', 'A photo of the banner is in the paper. A kohlrabi farmer is demanding a correction.')),
    }),

    // --- Nachbarn ---------------------------------------------------------------------------------------------------------
    wurst: more('nachbarn', {
      title: tr('Ein Antrag für den Grill', 'A motion for the grill'),
      text: () => tr('Vierzehn Unterschriften wünschen sich eine vegane Wurst am Spieltag. Der Mann am Grill hat den Zettel gelesen und die Zange hingelegt.', 'Fourteen signatures want a vegan sausage on matchdays. The man at the grill read the note and put down his tongs.'),
      options: [
        { label: tr('Einen zweiten Rost dazustellen', 'Put up a second grate'), cost: 'tombola', lasts: 2, run: (c) => (neighbors(c, 1), supporters(c, 1), tr('Zwei Roste, eine Schlange. Der Mann am Grill hat heimlich probiert und „nicht schlecht“ gesagt, aber sehr leise.', 'Two grates, one queue. The man at the grill secretly tried one and said "not bad", but very quietly.')) },
        { label: tr('Blind verkosten lassen', 'Hold a blind tasting'), run: outcome([
          { w: 6, run: (c) => (neighbors(c, 1), adjustMood(c, 0.01), tr('Neun von zehn lagen falsch. Der Zehnte war der Metzger, und der hat sich enthalten.', 'Nine out of ten got it wrong. The tenth was the butcher, and he abstained.')) },
          { w: 4, run: (c) => (supporters(c, -1), tr('Es kam zu einer Grundsatzdebatte am Senfeimer. Zwei Leute reden nicht mehr miteinander.', 'There was a debate about principles at the mustard bucket. Two people no longer speak to each other.')) },
        ]) },
        { label: tr('Ablehnen: Eine Wurst ist eine Wurst', 'Reject it: a sausage is a sausage'), run: (c) => (neighbors(c, -1), tr('Der Mann am Grill hat die Zange wieder aufgenommen. Vierzehn Leute bringen sich jetzt Brote mit.', 'The man at the grill has picked up his tongs again. Fourteen people now bring sandwiches.')) },
      ],
      ignore: (c) => (neighbors(c, -1), tr('Die vierzehn haben einen eigenen Stand vor dem Tor aufgemacht. Er läuft besser als eurer.', 'The fourteen have opened a stall of their own outside the gate. It does better than yours.')),
    }),
    glocken: more('nachbarn', {
      to: 8,
      title: tr('Der Anpfiff fällt in die Predigt', 'Kick-off falls during the sermon'),
      text: () => tr('Die Pfarrerin war da. Jeden Sonntag um halb elf ruft jemand „Hintermann!“, und in der dritten Bankreihe dreht sich die halbe Gemeinde um.', 'The vicar dropped by. Every Sunday at half past ten someone shouts "Man on!", and in the third pew half the congregation turns round.'),
      options: [
        { label: tr('Eine halbe Stunde später anfangen', 'Kick off half an hour later'), run: (c) => (neighbors(c, 1), adjustMood(c, 0.02), tr('Die Gemeinde kommt jetzt nach dem Segen herüber. Die Mannschaft hat eine halbe Stunde länger geschlafen und nennt es ein Wunder.', 'The congregation now comes over after the blessing. The team has had half an hour more sleep and calls it a miracle.')) },
        { label: tr('Zum Gottesdienst auf dem Platz einladen', 'Invite them to a service on the pitch'), run: outcome([
          { w: 7, run: (c) => (neighbors(c, 1), supporters(c, 1), tr('Die Kanzel stand am Elfmeterpunkt. Gepredigt wurde über zweite Chancen.', 'The pulpit stood on the penalty spot. The sermon was about second chances.')) },
          { w: 3, run: (c) => (neighbors(c, -1), tr('Mitten im Vaterunser ging der Rasensprenger an. Es war die vollste Taufe seit Jahren.', 'The sprinkler came on in the middle of the Lord\'s Prayer. It was the best-attended baptism in years.')) },
        ]) },
        { label: tr('Am Spielplan ist nichts zu machen', 'There is nothing to be done about the fixtures'), run: (c) => (neighbors(c, -1), tr('Seit Sonntag läuten die Glocken bei jedem eurer Eckbälle. Zufall, sagt der Küster.', 'Since Sunday the bells have rung at every one of your corners. Coincidence, says the sexton.')) },
      ],
      ignore: (c) => (neighbors(c, -1), tr('In der Predigt ging es um Lärm. Namen fielen nicht, aber alle haben herübergeschaut.', 'The sermon was about noise. No names were mentioned, but everyone looked over.')),
    }),
    strasse: more('nachbarn', {
      from: 5,
      title: tr('Eine Straße sucht einen Namen', 'A street needs a name'),
      text: () => tr('Die neue Zufahrt zum Platz soll heißen wie jemand aus dem Verein. Im Rathaus liegt ein Zettel, und jemand hat deinen Namen daraufgeschrieben. Mit Bleistift.', 'The new road to the ground is to be named after somebody from the club. There is a note at the town hall, and someone has written your name on it. In pencil.'),
      options: [
        { label: tr('Den ältesten Zeugwart vorschlagen', 'Suggest the oldest kit man'), run: (c) => (neighbors(c, 1), adjustMood(c, 0.03), tr('Er hat das Schild selbst enthüllt, mit einem Trikot als Tuch. Danach hat er es gewaschen.', 'He unveiled the sign himself, with a shirt as the cloth. Afterwards he washed it.')) },
        { label: tr('Die Mitglieder abstimmen lassen', 'Let the members vote'), run: outcome([
          { w: 6, run: (c) => (backing(c, 3), neighbors(c, 1), tr('Gewonnen hat „Am Abseits“. Die Post findet es, die Gäste nie.', 'The winner was "Offside Lane". The postman finds it, the visiting teams never do.')) },
          { w: 4, run: (c) => (backing(c, -1), tr('Platz eins: „Straße der verpassten Chancen“. Das Rathaus bittet um eine zweite Abstimmung.', 'First place: "Missed Chances Road". The town hall asks for a second vote.')) },
        ]) },
        { label: tr('Deinen Namen mit Kugelschreiber nachziehen', 'Go over your own name in pen'), run: (c) => (backing(c, -4), neighbors(c, -1), tr('Das Schild hängt. Jemand hat mit Edding „-Sackgasse“ dahintergeschrieben.', 'The sign is up. Somebody has added "dead end" in marker pen.')) },
      ],
      ignore: () => tr('Die Straße heißt jetzt „Planstraße B 7“. Es ist die einzige im Ort, die im Navi fehlt.', 'The street is now called "Planning Road B 7". It is the only one in town that is missing from the satnav.'),
    }),
    gaeste: more('nachbarn', {
      from: 9,
      title: tr('Gartenzwerge im Gästeblock', 'Garden gnomes in the away end'),
      text: () => tr('Nach dem letzten Heimspiel fehlen in der Siedlung neun Gartenzwerge. Sechs davon waren im Fernsehen zu sehen, in der Kurve der Gäste.', 'Nine garden gnomes have been missing from the estate since the last home game. Six of them were seen on television, in the away end.'),
      options: [
        { label: tr('Neue Zwerge kaufen, in Vereinsfarben', 'Buy new gnomes in the club colours'), cost: 'zwerge', run: (c) => (neighbors(c, 2), tr('Neun Zwerge mit Schal. Zwei Familien haben gefragt, ob sie auch bestohlen werden könnten.', 'Nine gnomes with scarves. Two families have asked whether they could be robbed as well.')) },
        { label: tr('Den anderen Verein um Herausgabe bitten', 'Ask the other club to return them'), run: outcome([
          { w: 6, run: (c) => (neighbors(c, 1), supporters(c, 1), tr('Sie kamen mit der Post zurück, einzeln, jeder mit einer Ansichtskarte.', 'They came back by post, one at a time, each with a picture postcard.')) },
          { w: 4, run: (c) => (neighbors(c, -1), tr('Sie schickten ein Foto: Die Zwerge stehen in deren Museum, mit einer kleinen Tafel.', 'They sent a photo: the gnomes are in their museum, with a little plaque.')) },
        ]) },
        { label: tr('Ordner in die Siedlung stellen', 'Post stewards on the estate'), cost: 'ordner', run: (c) => (neighbors(c, 1), tr('Beim nächsten Spiel fehlte nichts. Ein Ordner wurde zum Kaffee eingeladen und dort vergessen.', 'Nothing was missing after the next game. One steward was invited in for coffee and forgotten there.')) },
      ],
      ignore: (c) => (neighbors(c, -2), tr('Die Siedlung hat eine Bürgerwehr gegründet. Sie besteht aus Gartenschläuchen und sehr viel Zeit.', 'The estate has set up a neighbourhood watch. It consists of garden hoses and a great deal of time.')),
    }),

    // --- Verband ----------------------------------------------------------------------------------------------------------
    mitgliederliste: more('verband', {
      title: tr('Die Mitgliederliste hing am Schwarzen Brett', 'The membership list was on the notice board'),
      text: () => tr('Mit Geburtstagen, Telefonnummern und dem Vermerk „zahlt nie“. Jemand vom Datenschutz hat sehr höflich angerufen.', 'With birthdays, phone numbers and the remark "never pays". Somebody from data protection rang, very politely.'),
      options: [
        { label: tr('Sich bei allen entschuldigen', 'Apologise to everyone'), run: outcome([
          { w: 7, run: (c) => (backing(c, 2), tr('Die meisten nehmen es mit Humor. Drei haben auf einmal ihren Beitrag bezahlt.', 'Most of them take it with humour. Three suddenly paid their fees.')) },
          { w: 3, run: (c) => (backing(c, -2), tr('Einer, der nie zahlt, will jetzt Schadenersatz. Er hat ihn schon mit dem Beitrag verrechnet.', 'One who never pays now wants damages. He has already set them off against his fees.')) },
        ]) },
        { label: tr('Eine Schulung buchen', 'Book a training course'), cost: 'schulung', lasts: 3, run: (c) => (backing(c, 1), tr('Vier Stunden, neunzig Folien. Seitdem trägt die Mannschaftsliste nur noch Rückennummern.', 'Four hours, ninety slides. Since then the team sheet has shown shirt numbers only.')) },
        { label: tr('„War bestimmt die zweite Mannschaft“', '"It must have been the reserves"'), run: outcome([
          { w: 3, run: () => tr('Es war die zweite Mannschaft. Du bist selbst überrascht.', 'It was the reserves. You are surprised yourself.') },
          { w: 7, run: (c) => (backing(c, -3), tr('Auf dem Zettel klebte ein Notizblatt in deiner Handschrift.', 'There was a sticky note on the list, in your handwriting.')) },
        ]) },
      ],
      ignore: (c) => (backing(c, -3), tr('Der zweite Anruf war nicht mehr höflich. Die Liste hing übrigens immer noch.', 'The second call was no longer polite. The list, by the way, was still up.')),
    }),
    jubilar: more('verband', {
      title: tr('Fünfzig Jahre Mitglied, und keiner kennt ihn', 'Fifty years a member, and nobody knows him'),
      text: () => tr('Der Verband schickt eine goldene Ehrennadel für jemanden namens Werner. Er zahlt seit einem halben Jahrhundert pünktlich. Gesehen hat ihn noch niemand.', 'The association has sent a gold pin of honour for somebody called Werner. He has paid on time for half a century. Nobody has ever seen him.'),
      options: [
        { label: tr('Ihn zu Hause besuchen', 'Visit him at home'), run: outcome([
          { w: 7, run: (c) => (supporters(c, 1), backing(c, 2), tr('Er hat jedes Ergebnis seit 1976 in ein Heft geschrieben. Ihr habt bis Mitternacht darin gelesen.', 'He has written every result since 1976 in an exercise book. You read it together until midnight.')) },
          { w: 3, run: (c) => (backing(c, 1), tr('Er dachte, er sei im Kegelverein. Die Nadel gefällt ihm trotzdem.', 'He thought he was in the bowling club. He likes the pin all the same.')) },
        ]) },
        { label: tr('Vor dem Heimspiel ausrufen lassen', 'Have him called out before the home game'), run: outcome([
          { w: 5, run: (c) => (supporters(c, 1), adjustMood(c, 0.02), tr('Ganz hinten ging eine Hand hoch. Es wurde so laut, dass er beinahe wieder gegangen wäre.', 'A hand went up right at the back. It got so loud that he almost left again.')) },
          { w: 5, run: () => tr('Dreimal ausgerufen, keiner kam. Nach dem Spiel fehlte die Nadel, und auf dem Tisch lag ein Zettel: „Danke. W.“', 'Called three times, nobody came. After the game the pin was gone, and there was a note on the table: "Thanks. W."') },
        ]) },
        { label: tr('Die Nadel mit der Post schicken', 'Send the pin by post'), run: (c) => (backing(c, -1), tr('Sie kam an. Zurück kam eine Karte: „Ich wohne gegenüber vom Platz.“', 'It arrived. A card came back: "I live opposite the ground."')) },
      ],
      ignore: (c) => (backing(c, -2), tr('Die Nadel liegt in der Schublade mit den Ersatzpfeifen. Werner hat auch diesen Monat pünktlich gezahlt.', 'The pin is in the drawer with the spare whistles. Werner has paid on time this month too.')),
    }),
    anstoss: more('verband', {
      from: 9,
      title: tr('Anstoß am Montag um 20.45 Uhr', 'Kick-off on Monday at 8.45 pm'),
      text: () => tr('Das Fernsehen bittet darum. Die Fans haben schon ein Banner fertig, und es ist sehr lang.', 'Television has asked for it. The fans already have a banner ready, and it is very long.'),
      options: [
        { label: tr('Zusagen und das Geld nehmen', 'Agree and take the money'), run: (c) => (earn(c, tr('Spiel am Montagabend', 'Monday night game'), 'montag'), supporters(c, -2), backing(c, -2), tr('In der Kurve saßen in der ersten Halbzeit nur Tennisbälle. Auf dem Banner stand: „Ich muss morgen früh raus.“', 'In the first half there was nothing in the home end but tennis balls. The banner read: "I have to be up early tomorrow."')) },
        { label: tr('Ablehnen und es öffentlich machen', 'Refuse and go public'), run: outcome([
          { w: 6, run: (c) => (supporters(c, 2), backing(c, 3), tr('Die Kurve singt deinen Vornamen. Er hat zwei Silben, das hilft.', 'The home end is singing your first name. It has the right number of syllables, which helps.')) },
          { w: 4, run: (c) => (supporters(c, 1), backing(c, -1), tr('Gespielt wird trotzdem am Montag, nur ohne das Geld. Die Fans rechnen es dir an, der Kassenwart auch.', 'The game is on Monday anyway, just without the money. The fans give you credit for it, and so, differently, does the treasurer.')) },
        ]) },
        { label: tr('Zusagen, dafür Freibier bis zur Pause', 'Agree, with free beer until half-time'), cost: 'freibier', run: (c) => (earn(c, tr('Spiel am Montagabend', 'Monday night game'), 'montag'), supporters(c, 1), tr('Das Banner wurde zur Tischdecke. In der zweiten Halbzeit kannte niemand mehr den Wochentag.', 'The banner became a tablecloth. By the second half nobody knew what day it was.')) },
      ],
      ignore: (c) => (backing(c, -2), supporters(c, -1), tr('Entschieden hat dann der Verband: Montag, 20.45 Uhr. Das Banner gilt jetzt dir.', 'The association decided in the end: Monday, 8.45 pm. The banner is now about you.')),
    }),

    // --- Kabine -----------------------------------------------------------------------------------------------------------
    vereinslied: more('kabine', {
      title: tr('Sieben Strophen für den Verein', 'Seven verses for the club'),
      text: () => tr('Ein Mitglied hat ein Vereinslied geschrieben und gleich selbst gesungen. Es reimt sich „Sieg“ auf „Lieg“ und „Tor“ auf „Chor“. Der Chor ist auch darauf.', 'A member has written a club anthem and sung it too. It rhymes "goal" with "soul" and "team" with "dream". There is also a choir on it.'),
      options: [
        { label: tr('Vor dem nächsten Heimspiel abspielen', 'Play it before the next home game'), run: outcome([
          { w: 6, run: (c) => (supporters(c, 1), adjustMood(c, 0.02), tr('Ab Strophe drei haben alle mitgesungen. Den Refrain kriegt jetzt niemand mehr aus dem Kopf, auch der Schiedsrichter nicht.', 'From verse three everybody sang along. Nobody can get the chorus out of their head now, not even the referee.')) },
          { w: 4, run: (c) => (adjustMood(c, -0.01), tr('Strophe fünf lief noch, als das 0:1 fiel. Der Trainer bittet um eine Kurzfassung.', 'Verse five was still going when they scored. The manager asks for a short version.')) },
        ]) },
        { label: tr('Die Mannschaft singt es selbst ein', 'The team records it themselves'), cost: 'schnitzel', run: (c) => (adjustMood(c, 0.05), supporters(c, 1), tr('Aufgenommen in der Dusche, wegen des Halls. Der Torwart hat eine erstaunlich schöne Stimme und ist seitdem rot im Gesicht.', 'Recorded in the showers, for the echo. The goalkeeper has an astonishingly beautiful voice and has been blushing ever since.')) },
        { label: tr('Höflich um den Refrain bitten', 'Politely ask for the chorus only'), run: (c) => (adjustMood(c, 0.01), tr('Nach drei Gesprächen sind es noch vier Strophen. Der Refrain ist jetzt länger.', 'After three talks there are still four verses. The chorus is longer now.')) },
      ],
      ignore: (c) => (supporters(c, -1), tr('Das Lied läuft jetzt beim Nachbarverein. Sie mussten nur ein Wort ändern.', 'The song is now played at the club next door. They only had to change one word.')),
    }),
    fundkiste: more('kabine', {
      to: 9,
      title: tr('Die Fundkiste ist voll', 'The lost property box is full'),
      text: () => tr('Elf einzelne Schienbeinschoner, drei linke Schuhe, ein Ehering und etwas in einer Brotdose, das sich bewegt.', 'Eleven single shin pads, three left boots, a wedding ring, and something in a lunchbox that is moving.'),
      options: [
        { label: tr('Alles auf den Tisch, jeder holt sein Zeug', 'Everything on the table, everyone collects'), run: outcome([
          { w: 6, run: (c) => (adjustMood(c, 0.03), tr('Der Ring gehörte dem Innenverteidiger. Seine Frau wusste davon noch nichts, jetzt weiß sie es.', 'The ring belonged to the centre-back. His wife had not known. Now she does.')) },
          { w: 4, run: (c) => (adjustMood(c, -0.02), tr('Zwei streiten um denselben linken Schuh. Keiner von beiden hat den rechten.', 'Two of them are arguing over the same left boot. Neither has the right one.')) },
        ]) },
        { label: tr('Versteigern, für die Mannschaftskasse', 'Auction it off for the players\' kitty'), run: (c) => (earn(c, tr('Versteigerung der Fundsachen', 'Lost property auction'), 'eis'), adjustMood(c, 0.01), tr('Die Brotdose ging für das höchste Gebot weg. Keiner wollte sie geöffnet sehen.', 'The lunchbox fetched the highest bid. Nobody wanted to see it opened.')) },
        { label: tr('Die Kiste mit Handschuhen entsorgen', 'Dispose of the box, wearing gloves'), run: outcome([
          { w: 5, run: () => tr('Es riecht jetzt wieder nach Kabine statt nach Geschichte.', 'It smells like a dressing room again instead of like history.') },
          { w: 5, run: (c) => (adjustMood(c, -0.03), tr('Der Glücksschal des Kapitäns war auch darin. Ihr habt den Container zweimal durchsucht.', 'The captain\'s lucky scarf was in there too. You searched the skip twice.')) },
        ]) },
      ],
      ignore: (c) => (adjustMood(c, -0.02), tr('Die Brotdose ist leer. Niemand weiß, seit wann.', 'The lunchbox is empty. Nobody knows since when.')),
    }),
    spind: more('kabine', {
      from: 2,
      title: tr('Spind 13 ist seit Jahren zu', 'Locker 13 has been shut for years'),
      text: () => tr('Keiner hat den Schlüssel, keiner weiß, wem er gehört. Der Neue braucht einen Platz für seine Sachen und hängt sie so lange an den Feuerlöscher.', 'Nobody has the key, nobody knows whose it is. The new man needs somewhere to put his things and is using the fire extinguisher until then.'),
      options: [
        { label: tr('Aufbrechen', 'Break it open'), run: outcome([
          { w: 6, run: (c) => (adjustMood(c, 0.04), tr('Darin: ein Aufstiegstrikot, eine volle Flasche und ein Zettel: „Für das nächste Mal.“ Ihr habt beschlossen zu warten.', 'Inside: a promotion shirt, a full bottle and a note: "For the next time." You have decided to wait.')) },
          { w: 4, run: (c) => (adjustMood(c, -0.02), tr('Darin: ein Handtuch von 2009. Die Kabine ist bis Donnerstag gesperrt.', 'Inside: a towel from 2009. The dressing room is closed until Thursday.')) },
        ]) },
        { label: tr('Zu lassen und ein Geheimnis daraus machen', 'Leave it shut and make it a legend'), run: (c) => (adjustMood(c, 0.02), tr('Vor jedem Spiel klopft jetzt jeder einmal dagegen. Der Neue hat einen Haken bekommen und klopft am lautesten.', 'Everyone now knocks on it before each game. The new man has been given a hook and knocks the loudest.')) },
        { label: tr('Neue Spinde für alle', 'New lockers for everyone'), cost: 'spinde', lasts: 3, run: (c) => (adjustMood(c, 0.05), team(c, 0.01), tr('Mit Namen und Lüftung. Nummer 13 hat der Zeugwart nach Hause mitgenommen, ungeöffnet.', 'With names and ventilation. The kit man took number 13 home, unopened.')) },
      ],
      ignore: (c) => (adjustMood(c, -0.01), tr('Der Feuerlöscher trägt jetzt eine Trainingsjacke. Der Neue trainiert im Hemd.', 'The fire extinguisher is now wearing a tracksuit top. The new man trains in his shirt.')),
    }),
    autogramme: more('kabine', {
      from: 9,
      title: tr('Zehntausend Autogrammkarten mit Fehler', 'Ten thousand autograph cards with a mistake'),
      text: () => tr('Auf der Karte des Torwarts ist das Bild des Busfahrers. Der Torwart findet das nicht lustig. Der Busfahrer schon.', 'The goalkeeper\'s card has the bus driver\'s picture on it. The goalkeeper does not find it funny. The bus driver does.'),
      options: [
        { label: tr('Neu drucken lassen', 'Have them reprinted'), cost: 'druck', run: (c) => (adjustMood(c, 0.03), tr('Der Torwart hat jede einzelne nachgeprüft. Auf seiner neuen Karte lächelt er sogar.', 'The goalkeeper checked every single one. On his new card he is even smiling.')) },
        { label: tr('Verteilen: Das wird ein Sammlerstück', 'Hand them out: they will be collectors\' items'), run: outcome([
          { w: 6, run: (c) => (supporters(c, 2), adjustMood(c, -0.01), tr('Ausverkauft in einer Stunde. Der Busfahrer gibt jetzt auf dem Parkplatz Autogramme.', 'Gone within an hour. The bus driver now signs autographs in the car park.')) },
          { w: 4, run: (c) => (adjustMood(c, -0.04), tr('Der Torwart kam mit dem eigenen Auto zum Auswärtsspiel. Der Busfahrer hat unterwegs gehupt.', 'The goalkeeper drove to the away game in his own car. The bus driver tooted on the way.')) },
        ]) },
        { label: tr('Den Busfahrer ein Training lang ins Tor stellen', 'Put the bus driver in goal for one session'), run: outcome([
          { w: 7, run: (c) => (adjustMood(c, 0.05), tr('Er hat zwei Bälle gehalten und einen Elfmeter. Der Torwart hat als Erster geklatscht.', 'He saved two shots and a penalty. The goalkeeper was the first to applaud.')) },
          { w: 3, run: (c) => (adjustMood(c, 0.01), tr('Er hat sich den Finger gestaucht. Zum Auswärtsspiel fuhr der Zeugwart, sehr langsam.', 'He sprained a finger. The kit man drove to the away game, very slowly.')) },
        ]) },
      ],
      ignore: (c) => (adjustMood(c, -0.03), tr('Die Karten sind an die Fans gegangen. Der Torwart wird beim Bäcker jetzt nach dem Fahrplan gefragt.', 'The cards have gone out to the fans. At the bakery the goalkeeper now gets asked about the timetable.')),
    }),
  };
}
