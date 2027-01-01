// Texte für die Runde am Moderatorentisch (render/tvtable.js). Platzhalter: {h} Heim, {a} Gast, {s} Ergebnis, {me} eigener Verein, {opp} Gegner, {pm}/{po} ihre
// Plätze, {t} gemeinte Mannschaft, {u} die andere, {p} Spieler, {n} Zahl, {x}/{y} erwartete Tore von {t} und {u}, {min} Spielminute.
import { tr } from '../core/i18n.js';

// Vor dem Spiel: Begrüßung je Anlass.
export const WELCOME = {
  derby: [
    tr('Derbyzeit! {h} gegen {a}, und auf den Rängen knistert es schon.', 'Derby time! {h} against {a}, and the stands are already crackling.'),
    tr('Heute zählt die Tabelle nur halb, denn es ist Derby: {h} gegen {a}.', 'The table only half matters today, because it is derby day: {h} against {a}.'),
  ],
  spitze: [
    tr('{me} gegen {opp}, Platz {pm} gegen Platz {po}. Mehr Spitzenspiel geht kaum.', '{me} against {opp}, place {pm} against place {po}. It hardly gets bigger than this.'),
    tr('Ganz oben wird es eng: Platz {pm} gegen Platz {po}. Willkommen am Spielfeldrand!', 'It is tight at the top: place {pm} against place {po}. Welcome to the touchline!'),
  ],
  keller: [
    tr('Platz {pm} gegen Platz {po}: Abstiegskampf. Gezaubert wird hier heute nicht.', 'Place {pm} against place {po}: a relegation battle. Nobody is here to entertain today.'),
    tr('Für {me} und {opp} geht es heute um den Klassenerhalt. Schön, dass Sie dabei sind.', 'For {me} and {opp} it is all about staying up today. Good to have you with us.'),
  ],
  auftakt: [tr('Die Pause ist vorbei! {h} gegen {a}, die neue Saison beginnt.', 'The break is over! {h} against {a}, and the new season begins.')],
  derbyfinale: [tr('Letzter Spieltag, und dann auch noch Derby: {h} gegen {a}. Was will man mehr?', 'Final matchday, and it is a derby too: {h} against {a}. What more could you want?')],
  finale: [tr('Der letzte Spieltag. {h} gegen {a}, danach wird abgerechnet.', 'The final matchday. {h} against {a}, and then we count the points.')],
  pokal: [
    tr('Pokalzeit! {h} gegen {a}. Wer verliert, ist raus.', 'Cup time! {h} against {a}. Whoever loses is out.'),
    tr('Ein Spiel, ein Sieger: {h} gegen {a} im Pokal. Herzlich willkommen!', 'One game, one winner: {h} against {a} in the cup. Welcome!'),
  ],
  europa: [tr('Europapokal! {h} gegen {a}. Für solche Abende spielt man Fußball.', 'European football! {h} against {a}. You play the game for nights like this.')],
  relegation: [tr('Relegation! {h} gegen {a}. Mehr Druck gibt es im Fußball nicht.', 'The play-off! {h} against {a}. There is no more pressure than this in football.')],
};
// Die Einschätzung der beiden Experten: was Tabelle und letzte Spiele hergeben.
export const OUTLOOK = {
  lauf: [
    tr('{t} hat {n} Spiele am Stück gewonnen. Mit so einem Lauf denkt man nicht, man spielt.', '{t} have won {n} in a row. On a run like that you do not think, you just play.'),
    tr('{n} Siege hintereinander für {t}. Irgendwann reißt das. Die Frage ist nur, wann.', '{n} straight wins for {t}. It ends at some point. The only question is when.'),
  ],
  krise: [
    tr('{t} hat {n} Spiele in Folge verloren. Da hilft kein schöner Fußball, da hilft ein Sieg.', '{t} have lost {n} in a row. Pretty football will not help, a win will.'),
    tr('Nach {n} Niederlagen am Stück sind die Beine schwer. {t} braucht ein frühes Erfolgserlebnis.', 'After {n} straight defeats the legs are heavy. {t} need something to go right early.'),
  ],
  gefaelle: [
    tr('Auf dem Papier ist {t} klar besser. Aber auf Papier wird heute nicht gespielt.', 'On paper {t} are clearly better. But nobody is playing on paper today.'),
    tr('Alle erwarten einen Sieg von {t}. Genau das macht es für {t} unangenehm.', 'Everyone expects {t} to win. That is exactly what makes it awkward for them.'),
  ],
  hinspiel: [
    tr('Das Hinspiel ging mit {s} an {t}. So etwas vergisst eine Kabine nicht.', 'The first meeting went to {t}, {s}. A dressing room does not forget that.'),
    tr('{s} für {t} im Hinspiel. Da hat heute jemand etwas gutzumachen.', '{s} to {t} the first time round. Somebody has something to put right today.'),
  ],
  hinremis: [tr('{s} im Hinspiel. Die beiden kennen sich, da überrascht keiner mehr den anderen.', '{s} in the first meeting. They know each other, nobody is springing a surprise here.')],
  angriff: [
    tr('{n} Tore hat {t} schon geschossen, mehr als jeder andere in der Liga.', '{t} have scored {n} goals, more than anyone else in the league.'),
    tr('Der beste Angriff der Liga steht heute auf dem Platz: {t}, {n} Tore.', 'The best attack in the league is on the pitch today: {t}, {n} goals.'),
  ],
  abwehr: [
    tr('Nur {n} Gegentore, das ist der beste Wert der Liga. An {t} muss man erst mal vorbei.', 'Only {n} goals conceded, the best record in the league. You have to get past {t} first.'),
  ],
  eng: [
    tr('{d} die beiden in der Tabelle. Ein Sieg heute zählt doppelt.', '{d} between them in the table. A win today counts double.'),
  ],
  offen: [
    tr('Ich sehe keinen Favoriten. Das entscheidet heute eine Kleinigkeit.', 'I see no favourite. Something small will decide this today.'),
    tr('Die Anfangsphase wird wichtig. Wer gut reinkommt, hat hier einen Vorteil.', 'The opening spell will matter. Whoever starts well has the edge here.'),
  ],
};
export const ASK_STAR = [tr('Auf wen achten wir heute besonders?', 'Who should we keep an eye on today?'), tr('Wer kann dieses Spiel entscheiden?', 'Who can decide this game?')];
export const STAR = {
  torjaeger: [
    tr('{p} von {t}. Schon {n} Tore in dieser Saison, das ist kein Zufall mehr.', '{p} of {t}. {n} goals this season already, that is no coincidence any more.'),
    tr('Ganz klar: {p}. {n} Saisontore, da darf man keinen Meter Platz lassen.', 'No doubt: {p}. {n} goals this season, you cannot give away a yard of space there.'),
  ],
  keiner: [
    tr('Auf die Torhüter. Solche Spiele werden hinten gewonnen.', 'The goalkeepers. Games like this are won at the back.'),
    tr('Auf die Bank. Wer gut wechselt, hat am Ende die frischeren Beine.', 'The bench. Make good changes and you have the fresher legs at the end.'),
  ],
};
export const KICKOFF = [tr('Genug geredet. Gleich rollt der Ball!', 'Enough talking. The ball is about to roll!'), tr('Die Mannschaften sind bereit, wir auch. Los geht es!', 'The teams are ready and so are we. Here we go!')];

// Nach dem Spiel: Frage an den Experten und sein Urteil nach den Zahlen des Spiels.
export const ASK_VERDICT = [
  tr('{h} gegen {a}, Endstand {s}. Was bleibt von diesem Spiel hängen?', '{h} against {a}, final score {s}. What will we remember about this game?'),
  tr('Schlusspfiff, es steht {s}. Wie lautet das Urteil?', 'Full time, and it is {s}. What is the verdict?'),
];
export const VERDICT = {
  elfer: [tr('Nach so einem Elfmeterschießen verbietet sich jedes Urteil. Nerven und Glück, mehr ist das nicht.', 'You cannot pass judgement after a shoot-out like that. Nerve and luck, nothing more.')],
  rot: [
    tr('Der Platzverweis für {t} hat alles verändert. Danach war es ein anderes Spiel.', 'The red card for {t} changed everything. After that it was a different game.'),
    tr('Ohne die Rote Karte für {t} reden wir hier über ein anderes Spiel.', 'Without the red card for {t} we would be talking about a different game.'),
  ],
  spaet: [
    tr('Das Tor in der {min}. Minute erzählt die ganze Geschichte: {t} hat einfach nicht aufgehört.', 'The goal in minute {min} tells the whole story: {t} simply did not stop.'),
    tr('So spät noch zu treffen, ist auch Qualität. Für {u} ist das brutal.', 'Scoring that late is quality too. For {u} it is brutal.'),
  ],
  glueck: [
    tr('{x} zu {y} erwartete Tore, und {t} gewinnt trotzdem. Das war auch Glück.', '{x} to {y} expected goals, and {t} still win. There was some luck in that.'),
    tr('Nach Chancen muss {u} das gewinnen. Aber Chancen stehen nicht an der Anzeigetafel.', 'On chances {u} should win that. But chances do not go up on the scoreboard.'),
  ],
  klar: [
    tr('{t} war in allen Belangen besser. Da gibt es nichts zu diskutieren.', '{t} were better in every department. There is nothing to argue about.'),
    tr('So deutlich gewinnt man nur, wenn der Gegner irgendwann aufgibt. {u} muss darüber reden.', 'You only win that clearly when the opponent gives up at some point. {u} need to talk about that.'),
  ],
  held: [
    tr('{n} Paraden von {p}. Ohne diese Hände geht das Spiel anders aus.', '{n} saves from {p}. Without those hands this game ends differently.'),
    tr('Mein Spieler des Tages steht im Tor: {p}, {n} Paraden.', 'My player of the day is in goal: {p}, {n} saves.'),
  ],
  ballbesitz: [
    tr('{t} hatte {n} Prozent Ballbesitz und gewinnt nicht. Den Ball zu haben, ist kein Tor.', '{t} had {n} per cent of the ball and did not win. Having the ball is not a goal.'),
    tr('{n} Prozent Ballbesitz für {t}, aber zu selten wurde es gefährlich.', '{n} per cent possession for {t}, but it was not dangerous often enough.'),
  ],
  verdient: [
    tr('{x} zu {y} erwartete Tore für {t}: Der Sieg geht in Ordnung.', '{x} to {y} expected goals in favour of {t}: the win is deserved.'),
    tr('{t} hatte die besseren Chancen. So einfach ist Fußball manchmal.', '{t} had the better chances. Sometimes football is that simple.'),
  ],
  torlos: [
    tr('Null zu null kann auch gut sein. Dieses hier war eher fleißig als schön.', 'Nil-nil can be good too. This one was more hard-working than beautiful.'),
    tr('Beide Abwehrreihen haben ihren Job gemacht. Die Stürmer weniger.', 'Both defences did their job. The strikers, not so much.'),
  ],
  eng: [
    tr('Ein Spiel auf Augenhöhe. Das hätte in beide Richtungen kippen können.', 'An even game. It could have gone either way.'),
    tr('Entschieden haben das Kleinigkeiten: ein Zweikampf hier, ein zweiter Ball da.', 'Small things decided it: a tackle here, a second ball there.'),
  ],
};
export const GOODBYE = [
  tr('Danke für das Gespräch. Das war es vom Spielfeldrand, kommen Sie gut nach Hause!', 'Thank you for talking to us. That is all from the touchline, get home safely!'),
  tr('Vielen Dank. Die Zeitungen von morgen schreiben schon, wir sagen auf Wiedersehen.', 'Many thanks. Tomorrow\'s papers are being written already, and we say goodbye.'),
];
