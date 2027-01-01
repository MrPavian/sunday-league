// Fragen und Antworten der Presserunden für den Präsidenten (career/pressroom.js, ROADMAP 89 b).
// needs = stellt sich die Frage gerade? (Rückgabe: wer oder was vorkommt)  hot = drängt sich vor  from = ab dieser Liga
// Antwort: say (Zitat), run (wirkt sofort), word (was man damit verspricht, siehe WORDS), frank = ehrlich (+1), ausgewichen (−1): So merkt es sich
// das Medium.  good/bad = Schlagzeile, je nachdem, wie gut es mit dem Medium steht. Alle Wirkungen sind Spielwerte.
import { tr } from '../core/i18n.js';
import { clubById, humanClub, humanFixture, playerOf, seasonOver, table } from '../career/career.js';
import { derbyThisWeek } from '../career/derby.js';
import { backing, earn, happy, neighbors, pay, price, supporters, youth } from '../career/deskmatters.js';
import { adjustForm, adjustMood } from '../career/events.js';
import { facilities } from '../career/facilities.js';
import { hasGround, platz } from '../career/platz.js';
import { recentResults } from '../career/presse.js';
import { trustOf } from '../career/pressure.js';

export const placeOf = (c) => table(c).findIndex((r) => r.club.human) + 1;
const size = (c) => table(c).length;
const run = (c, v) => { const r = recentResults(c, 9); let n = 0; while (n < r.length && v(r[n])) n++; return n; };
const lastScore = (c) => {
  const me = humanClub(c).id;
  const f = (c.fixtures[(c.round ?? 0) - 1] ?? []).find((x) => x.result && (x.home === me || x.away === me));
  return f ? (f.home === me ? [f.result.home, f.result.away] : [f.result.away, f.result.home]) : null;
};
const star = (c) => [...humanClub(c).squad].sort((a, b) => playerOf(c, b).rating - playerOf(c, a).rating)[0];
const late = (c) => (c.round ?? 0) >= (c.fixtures?.length ?? 0) / 2;
const builtCount = (c) => Object.keys(facilities(c).built).length;
const opponent = (c) => { const f = humanFixture(c); return f && clubById(c, f.home === humanClub(c).id ? f.away : f.home); };

export const QUESTIONS = {
  trainer: {
    hot: true,
    needs: (c) => (c.hired && run(c, (v) => v < 1) >= 3 ? { name: c.hired.name, n: run(c, (v) => v < 1) } : null),
    text: (c, x) => tr(`„${x.n} Spiele ohne Sieg. Ist ${x.name} noch der richtige Trainer?“`, `"${x.n} games without a win. Is ${x.name} still the right manager?"`),
    answers: [
      { say: tr('Der Trainer hat mein volles Vertrauen.', 'The manager has my full confidence.'), run: (c) => happy(c, 9), word: 'vertrauen', frank: 1,
        good: tr('Rückendeckung statt Rauswurf', 'Support instead of the sack'), bad: tr('„Volles Vertrauen“: Wie lange noch?', '"Full confidence": for how much longer?') },
      { say: tr('Wir schauen von Woche zu Woche.', 'We take it week by week.'), run: (c) => happy(c, -6), frank: 0,
        good: tr('Der Präsident behält die Ruhe', 'The president stays calm'), bad: tr('Trainer auf Abruf', 'Manager on notice') },
      { say: tr('Ergebnisse müssen her, und zwar am Sonntag.', 'We need results, and we need them on Sunday.'), run: (c) => (happy(c, -11), backing(c, 2), adjustMood(c, 0.02)), frank: 1,
        good: tr('Klare Worte aus dem Präsidium', 'Plain words from the top'), bad: tr('Ultimatum! Das letzte Spiel des Trainers?', 'Ultimatum! The manager\'s last game?') },
    ],
  },
  neu: {
    hot: true,
    needs: (c) => (c.hired && c.presse?.fresh ? { name: c.hired.name } : null),
    text: (c, x) => tr(`„Warum gerade ${x.name}?“`, `"Why ${x.name}, of all people?"`),
    answers: [
      { say: tr('Mein Wunschkandidat. Es gab keinen anderen.', 'My first choice. There was nobody else.'), run: (c) => happy(c, 6), frank: 0,
        good: tr('Der Wunschtrainer ist da', 'The dream manager has arrived'), bad: tr('„Keinen anderen“: Hat sich sonst niemand beworben?', '"Nobody else": did no one else apply?') },
      { say: tr('Von allen Bewerbern war er am pünktlichsten.', 'Of all the applicants he was the most punctual.'), run: (c) => (supporters(c, 1), happy(c, -2)), frank: 1,
        good: tr('Ein Präsident mit Humor', 'A president with a sense of humour'), bad: tr('Trainer wurde nach der Uhr ausgesucht', 'Manager chosen by the clock') },
      { say: tr('In zehn Wochen wissen wir, ob es passt.', 'In ten weeks we will know whether it works.'), run: (c) => (happy(c, -4), backing(c, 2)), frank: 1,
        good: tr('Nüchterner Start mit neuem Trainer', 'A sober start with the new manager'), bad: tr('Neuer Trainer schon auf Probe', 'New manager already on trial') },
    ],
  },
  vakant: {
    hot: true,
    needs: (c) => (c.hired ? null : {}),
    text: () => tr('„Wer trainiert die Mannschaft eigentlich am Dienstag?“', '"Who is actually taking training on Tuesday?"'),
    answers: [
      { say: tr('In drei Wochen stelle ich Ihnen jemanden vor.', 'In three weeks I will introduce someone to you.'), run: (c) => adjustMood(c, 0.02), word: 'nachfolger', frank: 1,
        good: tr('Der neue Trainer kommt bald', 'The new manager is on his way'), bad: tr('Drei Wochen ohne Plan', 'Three weeks without a plan') },
      { say: tr('Die Mannschaft ist alt genug.', 'The team is old enough.'), run: (c) => adjustMood(c, -0.03), frank: 0,
        good: tr('Der Kapitän übernimmt das Kommando', 'The captain takes command'), bad: tr('Training ohne Trainer', 'Training without a trainer') },
      { say: tr('Ich habe noch eine Pfeife zu Hause.', 'I have still got a whistle at home.'), run: (c) => (supporters(c, 1), backing(c, -2)), frank: 1,
        good: tr('Der Präsident pfeift selbst', 'The president blows the whistle himself'), bad: tr('Aus dem letzten Loch: Der Präsident will trainieren', 'Scraping the barrel: president wants to coach') },
    ],
  },
  oben: {
    needs: (c) => ((c.round ?? 0) >= 5 && !seasonOver(c) && placeOf(c) <= 3 && (c.level ?? 1) < 12 ? { p: placeOf(c) } : null),
    text: (c, x) => tr(`„Platz ${x.p}. Sagen Sie heute das Wort, das sich keiner traut?“`, `"${['', 'First', 'Second', 'Third'][x.p]} place. Will you say the word today that nobody dares to say?"`),
    answers: [
      { say: tr('Wir wollen aufsteigen.', 'We want to go up.'), run: (c) => (adjustMood(c, 0.04), supporters(c, 2)), word: 'aufstieg', frank: 1,
        good: tr('Er hat es gesagt: Aufstieg!', 'The word is out: promotion!'), bad: tr('Großes Mundwerk im kleinen Vereinsheim', 'Big mouth in a small clubhouse') },
      { say: tr('Welches Wort meinen Sie?', 'Which word do you mean?'), run: () => null, frank: -1,
        good: tr('Keiner sagt es, alle wissen es', 'Nobody says it, everybody knows it'), bad: tr('Das Wort mit A: Der Präsident weicht aus', 'The P-word: president dodges the question') },
      { say: tr('Erst einmal nicht absteigen.', 'First of all let us not go down.'), run: (c) => (backing(c, 2), adjustMood(c, -0.01)), frank: 0,
        good: tr('Oben dabei und bescheiden geblieben', 'Near the top and still modest'), bad: tr('Der Präsident glaubt nicht an den Aufstieg', 'President does not believe in promotion') },
    ],
  },
  unten: {
    hot: true,
    needs: (c) => ((c.level ?? 1) > 1 && late(c) && !seasonOver(c) && placeOf(c) > size(c) - 3 ? { p: placeOf(c) } : null),
    text: (c, x) => tr(`„Platz ${x.p}. Planen Sie schon für die Liga darunter?“`, `"Number ${x.p} in the table. Are you already planning for the league below?"`),
    answers: [
      { say: tr('Wir bleiben drin. Das können Sie drucken.', 'We are staying up. You can print that.'), run: (c) => (adjustMood(c, 0.04), supporters(c, 1)), word: 'drin', frank: 1,
        good: tr('„Wir bleiben drin!“', '"We are staying up!"'), bad: tr('Durchhalteparolen vom Präsidenten', 'President issues rallying cries') },
      { say: tr('Wir planen für beide Fälle. Alles andere wäre leichtsinnig.', 'We are planning for both. Anything else would be reckless.'), run: (c) => (backing(c, 3), adjustMood(c, -0.02)), frank: 1,
        good: tr('Vorbereitet, so oder so', 'Prepared, one way or the other'), bad: tr('Verein plant schon den Abstieg', 'Club already planning for relegation') },
      { say: tr('Sie halten die Tabelle falsch herum.', 'You are holding the table upside down.'), run: (c) => supporters(c, 1), frank: -1,
        good: tr('Galgenhumor im Tabellenkeller', 'Gallows humour at the bottom'), bad: tr('Der Präsident kann die Tabelle nicht lesen', 'President cannot read the table') },
    ],
  },
  kasse: {
    hot: true,
    needs: (c) => ((c.cash ?? 0) < 3 * price(c, 1) ? {} : null),
    text: () => tr('„Man hört, die Kasse sei leer. Können Sie die Trikotwäsche noch bezahlen?“', '"We hear the till is empty. Can you still afford to wash the shirts?"'),
    answers: [
      { say: tr('Die Kasse ist gesund.', 'Our finances are sound.'), run: (c) => adjustMood(c, 0.02), word: 'kasse', frank: -1,
        good: tr('Entwarnung: Der Verein ist flüssig', 'All clear: the club is solvent'), bad: tr('„Gesund“: Und warum brennt dann kein Licht?', '"Sound": so why are the lights off?') },
      { say: tr('Wir müssen sparen. Ich fange bei mir an.', 'We have to save. I will start with myself.'), run: (c) => (backing(c, 3), adjustMood(c, -0.01)), frank: 1,
        good: tr('Der Präsident spart zuerst bei sich', 'President cuts his own costs first'), bad: tr('Sparkurs! Gibt es bald keine Würstchen mehr?', 'Austerity! No more sausages?') },
      { say: tr('Wer spenden will: Die Nummer steht am Aushang.', 'If you want to donate: the number is on the notice board.'), run: (c) => (earn(c, tr('Spenden nach der Presserunde', 'Donations after the press round'), 'spendenaufruf'), backing(c, -2)), frank: 1,
        good: tr('Leser sammeln für den Verein', 'Readers raise money for the club'), bad: tr('Der Klingelbeutel geht um', 'The begging bowl goes round') },
    ],
  },
  rueckhalt: {
    hot: true,
    needs: (c) => ((trustOf(c) ?? 100) < 35 ? {} : null),
    text: () => tr('„Mitglieder fordern Ihren Rücktritt. Was sagen Sie denen?“', '"Members are calling for you to resign. What do you say to them?"'),
    answers: [
      { say: tr('Kommt am Freitag ins Vereinsheim. Ich bin da.', 'Come to the clubhouse on Friday. I will be there.'), run: (c) => backing(c, 5), frank: 1,
        good: tr('Der Präsident stellt sich', 'President faces the members'), bad: tr('Krisengipfel an der Theke', 'Crisis summit at the bar') },
      { say: tr('Wer genau? Ich hätte gern die Namen.', 'Who exactly? I would like names.'), run: (c) => backing(c, -5), frank: -1,
        good: tr('Der Präsident fragt nach', 'President asks a question of his own'), bad: tr('Führt der Präsident eine Liste?', 'Is the president keeping a list?') },
      { say: tr('Ich habe Fehler gemacht. Nicht alle davon allein.', 'I have made mistakes. Not all of them on my own.'), run: (c) => (backing(c, 3), happy(c, -4)), frank: 1,
        good: tr('Ehrliche Worte in schwerer Zeit', 'Honest words in hard times'), bad: tr('Der Präsident zeigt auf andere', 'President points the finger') },
    ],
  },
  klatsche: {
    hot: true,
    needs: (c) => { const s = lastScore(c); return s && s[1] - s[0] >= 4 ? { e: `${s[0]}:${s[1]}` } : null; },
    text: (c, x) => tr(`„${x.e}. Haben Sie bis zum Schluss zugesehen?“`, `"${x.e}. Did you watch until the end?"`),
    answers: [
      { say: tr('Ja. Und ich entschuldige mich bei allen, die es auch getan haben.', 'Yes. And I apologise to everyone else who did.'), run: (c) => (supporters(c, 2), adjustMood(c, -0.01)), frank: 1,
        good: tr('Größe in der Niederlage', 'Gracious in defeat'), bad: tr('Der Präsident entschuldigt sich für seine Mannschaft', 'President says sorry for his own team') },
      { say: tr('Fragen Sie den Schiedsrichter, der hat es entschieden.', 'Ask the referee, he decided it.'), run: (c) => (supporters(c, 1), pay(c, tr('Ordnungsgeld: Schelte für den Schiedsrichter', 'Fine: criticising the referee'), 'schelte')), frank: -1,
        good: tr('Wut nach strittigen Pfiffen', 'Anger over disputed decisions'), bad: tr('Schuld ist immer der andere', 'It is always someone else\'s fault') },
      { say: tr('Zur Halbzeit musste ich die Würstchen wenden.', 'I had to turn the sausages at half-time.'), run: (c) => supporters(c, 1), frank: 0,
        good: tr('Wenigstens die Wurst war gut', 'At least the sausages were good'), bad: tr('Präsident am Grill, Mannschaft verbrannt', 'President at the grill, team burnt') },
    ],
  },
  serie: {
    needs: (c) => (run(c, (v) => v === 1) >= 3 ? { n: run(c, (v) => v === 1) } : null),
    text: (c, x) => tr(`„${x.n} Siege in Folge. Wessen Verdienst ist das?“`, `"${x.n} wins in a row. Who deserves the credit?"`),
    answers: [
      { say: tr('Das der Mannschaft und des Trainers. Ich habe nur aufgeschlossen.', 'The team and the manager. I only unlocked the door.'), run: (c) => (happy(c, 8), adjustMood(c, 0.02)), frank: 1,
        good: tr('Ein Präsident, der teilen kann', 'A president who shares the credit'), bad: tr('Der Hausmeister-Präsident', 'The caretaker president') },
      { say: tr('Meins. Ich trage seit drei Wochen dieselben Socken.', 'Mine. I have worn the same socks for three weeks.'), run: (c) => supporters(c, 2), frank: 0,
        good: tr('Das Geheimnis sind die Socken', 'The secret is in the socks'), bad: tr('Stinkt der Erfolg?', 'The sweet smell of success?') },
      { say: tr('Notieren Sie: Am Sonntag verlieren wir auch nicht.', 'Write this down: we will not lose on Sunday either.'), run: (c) => (adjustMood(c, 0.03), supporters(c, 1)), word: 'sonntag', frank: 1,
        good: tr('Die Ansage für Sonntag steht', 'The promise for Sunday is made'), bad: tr('Hochmut vor dem Sonntag', 'Pride comes before Sunday') },
    ],
  },
  derby: {
    hot: true,
    needs: (c) => (derbyThisWeek(c) && opponent(c) ? { name: opponent(c).name } : null),
    text: (c, x) => tr(`„Derby gegen ${x.name}. Reden Sie mit dem Präsidium dort überhaupt noch?“`, `"Derby against ${x.name}. Are you even on speaking terms with their board?"`),
    answers: [
      { say: tr('Nach unserem Sieg gern.', 'Gladly, after we have won.'), run: (c) => (supporters(c, 2), adjustMood(c, 0.03)), word: 'derby', frank: 1,
        good: tr('Kampfansage vor dem Derby', 'Fighting talk before the derby'), bad: tr('Zündler im Präsidium', 'Stoking the fire from the top') },
      { say: tr('Wir essen jeden Dienstag zusammen. Aber getrennte Rechnungen.', 'We have dinner every Tuesday. But we pay separately.'), run: (c) => (neighbors(c, 1), backing(c, 1)), frank: 1,
        good: tr('So geht Nachbarschaft', 'That is what neighbours are for'), bad: tr('Kuschelkurs mit dem Erzrivalen', 'Cosying up to the arch-rivals') },
      { say: tr('Welches Derby?', 'What derby?'), run: (c) => supporters(c, -1), frank: -1,
        good: tr('Gelassen ins Derby', 'Relaxed about the derby'), bad: tr('Der Präsident kennt den Spielplan nicht', 'President does not know the fixtures') },
    ],
  },
  star: {
    needs: (c) => ((c.round ?? 0) >= 3 && star(c) != null ? { s: star(c) } : null),
    text: (c, x) => tr(`„${playerOf(c, x.s).name} spielt stark. Was würde er kosten?“`, `"${playerOf(c, x.s).name} is playing well. What would he cost?"`),
    answers: [
      { say: tr('Er ist unverkäuflich.', 'He is not for sale.'), run: (c, x) => (adjustForm(c, x.s, 0.2), supporters(c, 1)), word: 'star', frank: 1,
        good: tr('Der Liebling bleibt', 'The favourite stays'), bad: tr('„Unverkäuflich“: Was heißt das in Euro?', '"Not for sale": how much is that in euros?') },
      { say: tr('Jeder hat seinen Preis. Ich auch, aber mich will keiner.', 'Everyone has a price. Me too, but nobody wants me.'), run: (c, x) => (adjustForm(c, x.s, -0.15), supporters(c, 1)), frank: 1,
        good: tr('Der Präsident macht kein Geheimnis daraus', 'President makes no secret of it'), bad: tr('Schlussverkauf im Vereinsheim?', 'Clearance sale at the clubhouse?') },
      { say: tr('Das fragen Sie am besten seine Mutter.', 'You had better ask his mother.'), run: () => null, frank: 0,
        good: tr('Die Mutter verhandelt mit', 'His mother is at the table too'), bad: tr('Keine Antwort auf eine einfache Frage', 'No answer to a simple question') },
    ],
  },
  platz: {
    needs: (c) => (hasGround(c) && platz(c).cond < 0.5 ? {} : null),
    text: () => tr('„Der Gästetrainer nennt Ihren Platz einen Acker. Zu Recht?“', '"The visiting manager calls your pitch a ploughed field. Is he right?"'),
    answers: [
      { say: tr('In fünf Wochen ist er ein Teppich.', 'In five weeks it will be a carpet.'), run: (c) => adjustMood(c, 0.01), word: 'platz', frank: 1,
        good: tr('Der Platz wird schön', 'The pitch will be lovely'), bad: tr('Teppich oder Fußmatte?', 'Carpet or doormat?') },
      { say: tr('Das ist kein Acker, das ist Heimvorteil.', 'It is not a field, it is home advantage.'), run: (c) => (supporters(c, 1), backing(c, -1)), frank: 0,
        good: tr('Der Acker gehört uns', 'It is our field'), bad: tr('Der Präsident ist stolz auf seine Löcher', 'President proud of his potholes') },
      { say: tr('Er hat recht. Er durfte vorher Kartoffeln ernten.', 'He is right. We let him dig for potatoes first.'), run: (c) => supporters(c, 2), frank: 1,
        good: tr('Kartoffeln für den Gästetrainer', 'Potatoes for the visiting manager'), bad: tr('Der Platz ist jetzt auch amtlich ein Acker', 'It is official: the pitch is a field') },
    ],
  },
  ausbau: {
    from: 4,
    needs: (c) => (hasGround(c) && (c.round ?? 0) <= (c.fixtures?.length ?? 0) * 0.7 ? { n: builtCount(c) } : null),
    text: () => tr('„Auf der Mitgliederversammlung ging es um den Ausbau. Wird diese Saison noch etwas gebaut?“', '"There was talk of building work at the members\' meeting. Will anything be built this season?"'),
    answers: [
      { say: tr('Ja. Bis zum letzten Spieltag steht etwas Neues.', 'Yes. There will be something new by the last matchday.'), run: (c) => supporters(c, 2), word: 'bau', frank: 1,
        good: tr('Die Bagger rollen an', 'The diggers are coming'), bad: tr('Wieder ein Spatenstich auf Papier', 'Another ground-breaking on paper') },
      { say: tr('Erst die Mannschaft, dann der Beton.', 'The team first, then the concrete.'), run: (c) => (adjustMood(c, 0.02), backing(c, 1)), frank: 1,
        good: tr('Geld für Beine statt Steine', 'Money for legs, not for bricks'), bad: tr('Baustopp, bevor es losging', 'Building halted before it began') },
      { say: tr('Die Pläne sind fertig. Ich finde nur die Schublade nicht.', 'The plans are ready. I just cannot find the drawer.'), run: (c) => (supporters(c, 1), backing(c, -1)), frank: -1,
        good: tr('Ein Schmunzeln statt eines Termins', 'A smile instead of a date'), bad: tr('Chaos in der Schublade', 'Chaos in the drawer') },
    ],
  },
  jugend: {
    pause: 25,
    needs: () => ({}),
    text: () => tr('„Alle reden von der Jugend. Wann waren Sie zuletzt bei einem Spiel der Kleinen?“', '"Everyone talks about youth football. When did you last watch the little ones play?"'),
    answers: [
      { say: tr('Gestern. Es ging 9:11 aus, und ich habe den Überblick verloren.', 'Yesterday. It ended 9–11 and I lost track.'), run: (c) => youth(c, 0.02), frank: 1,
        good: tr('Der Präsident steht auch bei den Kleinen am Zaun', 'President is at the fence for the little ones too'), bad: tr('Der Präsident kann nicht bis elf zählen', 'President cannot count to eleven') },
      { say: tr('Die Jugend ist unsere Zukunft.', 'Youth is our future.'), run: () => null, frank: -1,
        good: tr('Bekenntnis zur Jugend', 'A commitment to youth'), bad: tr('Satz des Jahres, Ausgabe zwölf', 'Phrase of the year, twelfth edition') },
      { say: tr('Zu lange her. Am Samstag bin ich da.', 'Too long ago. I will be there on Saturday.'), run: (c) => (youth(c, 0.015), backing(c, 1)), frank: 1,
        good: tr('Der Präsident kommt zur E-Jugend', 'President to watch the under-11s'), bad: tr('Die Kinder warten schon lange', 'The children have waited a long time') },
    ],
  },
  portraet: {
    pause: 90,
    needs: () => ({}),
    text: () => tr('„Für unser Porträt: Wer sind Sie eigentlich?“', '"For our portrait: who are you, actually?"'),
    answers: [
      { say: tr('Ein Fan mit einem Schlüssel zur Geschäftsstelle.', 'A fan with a key to the office.'), run: (c) => supporters(c, 2), frank: 1,
        good: tr('Einer von uns, mit Schlüsselbund', 'One of us, with a bunch of keys'), bad: tr('Fan oder Präsident? Beides geht nicht', 'Fan or president? You cannot be both') },
      { say: tr('Die Person, die alle Rechnungen zweimal liest.', 'The person who reads every bill twice.'), run: (c) => backing(c, 2), frank: 1,
        good: tr('In guten Händen', 'In good hands'), bad: tr('Die graue Maus im Präsidium', 'The grey mouse at the top') },
      { say: tr('Steht das nicht auf der Internetseite?', 'Is that not on the website?'), run: () => null, frank: -1,
        good: tr('Kein Freund großer Worte', 'Not one for big words'), bad: tr('Internetseite zuletzt vor sechs Jahren geändert', 'Website last updated six years ago') },
    ],
  },
  wurst: {
    to: 9,
    pause: 50,
    needs: (c) => (hasGround(c) ? {} : null),
    text: () => tr('„Die Bratwurst kostet zwanzig Cent mehr. Unsere Leser haben nur eine Frage: warum?“', '"The sausage is twenty cents dearer. Our readers have only one question: why?"'),
    answers: [
      { say: tr('Sie ist auch länger geworden.', 'It has got longer too.'), run: (c) => supporters(c, 1), frank: 0,
        good: tr('Mehr Wurst für mehr Geld', 'More sausage for more money'), bad: tr('Wir haben nachgemessen: Sie ist kürzer', 'We measured it: it is shorter') },
      { say: tr('Das Geld geht in die Jugend. Jeder Cent.', 'The money goes to the youth section. Every cent.'), run: (c) => (youth(c, 0.01), backing(c, 1)), frank: 1,
        good: tr('Essen für den guten Zweck', 'Eating for a good cause'), bad: tr('Kinder müssen Wurst verkaufen', 'Children made to sell sausages') },
      { say: tr('Ab Sonntag kostet sie wieder wie früher.', 'From Sunday it will cost what it used to.'), run: (c) => (supporters(c, 2), pay(c, tr('Bratwurst zum alten Preis', 'Sausages at the old price'), 'wurstpreis')), frank: 1,
        good: tr('Sieg für die Wurst', 'Victory for the sausage'), bad: tr('Der Präsident knickt vor der Wurst ein', 'President caves in to the sausage') },
    ],
  },
  aeusserung: {
    needs: (c, rng) => { const o = opponent(c); return o && (c.round ?? 0) > 1 && !derbyThisWeek(c) && rng.chance(0.5) ? { name: o.name } : null; },
    text: (c, x) => tr(`„Das Präsidium von ${x.name} sagt, Ihr Verein lebe über seine Verhältnisse. Möchten Sie antworten?“`, `"The board of ${x.name} say your club is living beyond its means. Would you like to respond?"`),
    answers: [
      { say: tr('Wir laden sie gern zum Essen ein. Auf unsere Kosten.', 'We would love to invite them to dinner. At our expense.'), run: (c) => (supporters(c, 1), backing(c, 1)), frank: 0,
        good: tr('Elegante Antwort auf eine Stichelei', 'An elegant reply to a jibe'), bad: tr('Und wer bezahlt das Essen?', 'And who is paying for dinner?') },
      { say: tr('Die sollen erst einmal ihre Umkleide heizen.', 'They should heat their own changing room first.'), run: (c) => (supporters(c, 2), backing(c, -1), adjustMood(c, 0.02)), frank: 1,
        good: tr('Der Präsident schlägt zurück', 'President hits back'), bad: tr('Zoff der Präsidien', 'Boardroom brawl') },
      { say: tr('Das kommentiere ich nicht. Zitieren Sie mich damit.', 'I will not comment on that. You can quote me.'), run: () => null, frank: -1,
        good: tr('Würdevolles Schweigen', 'A dignified silence'), bad: tr('Sprachlos', 'Speechless') },
    ],
  },
  fernsehen: {
    from: 10,
    pause: 25,
    needs: () => ({}),
    text: () => tr('„Ihr nächstes Heimspiel beginnt am Montagabend. Was sagen Sie den Fans, die am Dienstag arbeiten?“', '"Your next home game kicks off on Monday night. What do you say to fans who work on Tuesday?"'),
    answers: [
      { say: tr('Dass sie recht haben. Ich kämpfe dagegen.', 'That they are right. I am fighting it.'), run: (c) => supporters(c, 3), frank: 1,
        good: tr('Der Präsident auf der Seite der Fans', 'President sides with the fans'), bad: tr('Viel Protest, wenig Wirkung', 'Plenty of protest, little effect') },
      { say: tr('Das Fernsehen bezahlt die halbe Mannschaft.', 'Television pays for half the team.'), run: (c) => (supporters(c, -2), backing(c, 2)), frank: 1,
        good: tr('Klartext zum Montagsspiel', 'Straight talk about Monday games'), bad: tr('Geld schlägt Fans', 'Money beats fans') },
      { say: tr('Wir öffnen die Tore zwei Stunden früher, mit Suppe.', 'We will open the gates two hours early, with soup.'), run: (c) => (supporters(c, 2), pay(c, tr('Suppe am Montagabend', 'Soup on Monday night'), 'suppe')), frank: 0,
        good: tr('Montags gibt es Suppe', 'Soup on Mondays'), bad: tr('Mit Suppe gegen die Wut', 'Soup against the anger') },
    ],
  },
  eintritt: {
    from: 3,
    pause: 30,
    needs: (c) => (hasGround(c) ? {} : null),
    text: () => tr('„Was muss ein Nachmittag bei Ihnen kosten dürfen, mit zwei Kindern und Limo?“', '"What should an afternoon at your ground cost, with two children and lemonade?"'),
    answers: [
      { say: tr('Kinder kommen umsonst rein. Die Limo trinken sie trotzdem.', 'Children get in free. They will still drink the lemonade.'), run: (c) => (supporters(c, 3), backing(c, -1)), frank: 1,
        good: tr('Kinder zahlen nichts', 'Children pay nothing'), bad: tr('Kinder umsonst, Limo teuer', 'Free for children, dear for lemonade') },
      { say: tr('So viel wie ein Kinobesuch, nur mit frischer Luft.', 'As much as the cinema, but with fresh air.'), run: (c) => (supporters(c, -1), backing(c, 2)), frank: 1,
        good: tr('Großes Kino unter freiem Himmel', 'The big picture, in the open air'), bad: tr('Kinopreise für Kreisklasse?', 'Cinema prices for amateur football?') },
      { say: tr('Das rechnet unser Kassenwart gerade aus. Seit März.', 'Our treasurer is working that out. Since March.'), run: (c) => supporters(c, 1), frank: -1,
        good: tr('Der Kassenwart rechnet noch', 'The treasurer is still counting'), bad: tr('Niemand im Verein kennt den Eintrittspreis', 'Nobody at the club knows the ticket price') },
    ],
  },
  ehrenamt: {
    to: 8,
    pause: 30,
    needs: () => ({}),
    text: () => tr('„Überall fehlen Helfer. Wer zeichnet bei Ihnen eigentlich die Linien?“', '"Volunteers are scarce everywhere. Who paints the lines at your club?"'),
    answers: [
      { say: tr('Seit dreißig Jahren derselbe. Schreiben Sie das bitte groß.', 'The same person for thirty years. Please print that in large letters.'), run: (c) => (backing(c, 2), adjustMood(c, 0.01)), frank: 1,
        good: tr('Dreißig Jahre gerade Linien', 'Thirty years of straight lines'), bad: tr('Nachfolger für den Platzwart gesucht', 'Wanted: someone to follow the groundsman') },
      { say: tr('Ich. Deshalb ist der Strafraum nicht ganz eckig.', 'I do. That is why the penalty area is not quite square.'), run: (c) => supporters(c, 2), frank: 1,
        good: tr('Der Präsident packt selbst an', 'President rolls up his sleeves'), bad: tr('Krumme Linien im Strafraum', 'Crooked lines in the penalty area') },
      { say: tr('Wer in der Kabine zuletzt fertig ist.', 'Whoever is last out of the changing room.'), run: (c) => (adjustMood(c, -0.02), backing(c, 1)), frank: 0,
        good: tr('Alle duschen plötzlich schneller', 'Everyone is showering faster'), bad: tr('Strafarbeit mit dem Kreidewagen', 'Punished with the line marker') },
    ],
  },
  berater: {
    from: 8,
    pause: 30,
    needs: (c) => (star(c) != null ? { s: star(c) } : null),
    text: (c, x) => tr(`„Der Berater von ${playerOf(c, x.s).name} war gestern in Ihrem Büro. Er sah zufrieden aus. Sie auch?“`, `"The agent of ${playerOf(c, x.s).name} was in your office yesterday. He looked pleased. Did you?"`),
    answers: [
      { say: tr('Er hat meinen Kugelschreiber mitgenommen. Das ist alles.', 'He took my pen. That is all.'), run: (c) => supporters(c, 1), frank: 0,
        good: tr('Nur ein Kugelschreiber fehlt', 'Only a pen is missing'), bad: tr('Was wurde da unterschrieben?', 'What was signed in there?') },
      { say: tr('Er will mehr Geld. Das wollen Berater.', 'He wants more money. That is what agents want.'), run: (c, x) => (adjustForm(c, x.s, -0.1), supporters(c, 2), backing(c, 1)), frank: 1,
        good: tr('Der Präsident redet Klartext über Berater', 'President speaks plainly about agents'), bad: tr('Geldgier? Streit um den besten Spieler', 'Greed? Row over the best player') },
      { say: tr('Über Gespräche rede ich nicht.', 'I do not talk about talks.'), run: (c, x) => adjustForm(c, x.s, 0.1), frank: -1,
        good: tr('Verschwiegen wie ein Grab', 'As silent as the grave'), bad: tr('Geheimtreffen im Präsidentenbüro', 'Secret meeting in the president\'s office') },
    ],
  },
  videobeweis: {
    from: 11,
    pause: 25,
    needs: () => ({}),
    text: () => tr('„Vier Minuten Videobeweis am Wochenende. Was haben Sie in der Zeit gemacht?“', '"Four minutes of video review at the weekend. What did you do in the meantime?"'),
    answers: [
      { say: tr('Gejubelt, geflucht und wieder gejubelt.', 'Cheered, sworn and cheered again.'), run: (c) => supporters(c, 2), frank: 1,
        good: tr('Drei Gefühle in vier Minuten', 'Three emotions in four minutes'), bad: tr('Der Präsident hat seine Nerven nicht im Griff', 'President loses his nerve') },
      { say: tr('Gewartet. Gerecht darf ruhig etwas dauern.', 'Waited. Fairness may take a while.'), run: (c) => (backing(c, 2), supporters(c, -1)), frank: 1,
        good: tr('Lob für den Videobeweis', 'Praise for video review'), bad: tr('Der Präsident mag den Bildschirm', 'President is fond of the screen') },
      { say: tr('Mir ein Bier geholt. Es war knapp, aber kein Abseits.', 'Fetched a beer. It was tight, but not offside.'), run: (c) => supporters(c, 1), frank: 0,
        good: tr('Bier geprüft, Tor zählt', 'Beer checked, goal stands'), bad: tr('Präsident am Bierstand statt am Platz', 'President at the bar, not at the match') },
    ],
  },
  ziel: {
    pause: 25,
    needs: (c) => ((c.round ?? 0) >= 2 && !late(c) && placeOf(c) > 3 && placeOf(c) <= size(c) - 3 ? { p: placeOf(c) } : null),
    text: (c, x) => tr(`„Platz ${x.p}. Ist das nun Mittelfeld oder Anlauf?“`, `"${x.p}th in the table. Is that mid-table or a run-up?"`),
    answers: [
      { say: tr('Mittelfeld. Da ist die Aussicht am besten.', 'Mid-table. The view is best from there.'), run: (c) => (backing(c, 1), adjustMood(c, -0.01)), frank: 1,
        good: tr('Zufrieden in der Mitte', 'Happy in the middle'), bad: tr('Der Ehrgeiz ist verreist', 'Ambition is on holiday') },
      { say: tr('Anlauf. Wir springen im Frühjahr.', 'A run-up. We will jump in the spring.'), run: (c) => (adjustMood(c, 0.03), supporters(c, 1)), word: 'sprung', frank: 1,
        good: tr('Im Frühjahr wird gesprungen', 'The leap comes in spring'), bad: tr('Anlauf ohne Sprungbrett', 'A run-up without a springboard') },
      { say: tr('Fragen Sie mich bei Platz eins noch einmal.', 'Ask me again when we are first.'), run: () => null, frank: -1,
        good: tr('Der Präsident wartet ab', 'President waits and sees'), bad: tr('Da können wir lange warten', 'We could be waiting a while') },
    ],
  },
  verletzte: {
    needs: (c) => { const n = humanClub(c).squad.filter((i) => c.players[i]?.injuryWeeks > 0).length; return n >= 3 ? { n } : null; },
    text: (c, x) => tr(`„${x.n} Verletzte. Was ist da los bei Ihnen?“`, `"${x.n} injured. What is going on at your club?"`),
    answers: [
      { say: tr('Pech. Und ein Fest mit Hüpfburg.', 'Bad luck. And a party with a bouncy castle.'), run: (c) => supporters(c, 1), frank: 1,
        good: tr('Das Lazarett lacht trotzdem', 'The sick bay is still laughing'), bad: tr('Hüpfburg kostet Verein die halbe Mannschaft', 'Bouncy castle costs club half its team') },
      { say: tr('Wir schauen uns das Training genau an.', 'We are taking a close look at training.'), run: (c) => (happy(c, -5), backing(c, 2)), frank: 1,
        good: tr('Der Präsident geht der Sache nach', 'President looks into it'), bad: tr('Trainiert der Trainer zu hart?', 'Is the manager training them too hard?') },
      { say: tr('Die anderen haben zwei Beine und Ehrgeiz.', 'The others have two legs and ambition.'), run: (c) => adjustMood(c, 0.03), frank: 0,
        good: tr('Jetzt schlägt die Stunde der Ersatzbank', 'The reserves get their chance'), bad: tr('Elf Freunde, davon drei mit Gips', 'Eleven friends, three of them in plaster') },
    ],
  },
};

// Wort halten: kept = gehalten (true), gebrochen (false) oder noch offen (null). weeks = Frist, ohne = bis zum Saisonende.
// make = was man sich merken muss. good/bad wirken zusätzlich zu PRESSROOM.word.
const sunday = (c, w) => ((c.round ?? 0) > w.round ? recentResults(c, 1)[0] ?? null : null);
export const WORDS = {
  vertrauen: { weeks: 6, make: (c) => ({ coach: c.hired.id, name: c.hired.name }), kept: (c, w, end) => (c.hired?.id !== w.coach ? false : end ? true : null),
    good: (c) => happy(c, 5), bad: (c) => backing(c, -2), broke: (w) => tr(`${w.name} ist weg, sechs Wochen waren nicht um.`, `${w.name} is gone, and six weeks were not up.`) },
  nachfolger: { weeks: 3, kept: (c, w, end) => (c.hired ? true : end ? false : null), broke: () => tr('Drei Wochen, und immer noch steht niemand an der Linie.', 'Three weeks, and there is still nobody on the touchline.') },
  aufstieg: { kept: (c, w, end) => (end ? placeOf(c) <= 2 : null), good: (c) => supporters(c, 5), bad: (c) => adjustMood(c, -0.02), broke: () => tr('Vom Aufstieg war die Rede. Gereicht hat es nicht.', 'There was talk of promotion. It was not enough.') },
  sprung: { make: (c, x) => ({ p: x.p }), kept: (c, w, end) => (end ? placeOf(c) < w.p : null), good: (c) => supporters(c, 3), broke: (w) => tr(`Gesprungen ist niemand, es war Platz ${w.p} und wurde nicht besser.`, `Nobody jumped: it was place ${w.p} and it got no better.`) },
  drin: { kept: (c, w, end) => (end ? placeOf(c) <= size(c) - 3 : null), good: (c) => supporters(c, 4), broke: () => tr('„Das können Sie drucken“, hieß es. Gedruckt wird jetzt der Abstieg.', '"You can print that," came the answer. What is printed now is relegation.') },
  kasse: { weeks: 6, kept: (c, w, end) => ((c.cash ?? 0) < 0 ? false : end ? true : null), bad: (c) => backing(c, -3), broke: () => tr('Die „gesunde“ Kasse steht im Minus.', 'The "sound" finances are in the red.') },
  sonntag: { weeks: 2, kept: (c, w, end) => { const r = sunday(c, w); return r === null ? (end ? true : null) : r >= 0; }, broke: () => tr('Am Sonntag wurde verloren. Es war notiert.', 'Sunday was lost. It had been written down.') },
  derby: { weeks: 2, kept: (c, w, end) => { const r = sunday(c, w); return r === null ? (end ? true : null) : r > 0; }, good: (c) => supporters(c, 3), broke: () => tr('Das Derby ging nicht an uns. Das Gespräch mit den Nachbarn fällt jetzt aus.', 'The derby was not won. The chat with the neighbours is off.') },
  star: { make: (c, x) => ({ s: x.s, name: playerOf(c, x.s).name }), kept: (c, w, end) => (!humanClub(c).squad.includes(w.s) ? false : end ? true : null), bad: (c) => supporters(c, -3), broke: (w) => tr(`${w.name} war „unverkäuflich“ und ist weg.`, `${w.name} was "not for sale" and has gone.`) },
  platz: { weeks: 5, kept: (c, w, end) => (!hasGround(c) ? true : platz(c).cond >= 0.65 ? true : end ? false : null), broke: () => tr('Der versprochene Teppich hat Löcher.', 'The promised carpet has holes in it.') },
  bau: { make: (c) => ({ n: builtCount(c) }), kept: (c, w, end) => (builtCount(c) > w.n ? true : end ? false : null), good: (c) => supporters(c, 3), broke: () => tr('Gebaut wurde nichts. Nicht einmal ein Zaun.', 'Nothing was built. Not even a fence.') },
};

// Nachfrage nach einem gebrochenen Wort (kommt in der nächsten Presserunde zuerst).
export const RECALL = {
  text: (c, x) => tr(`„Sie haben gesagt: ‚${x.say}‘ ${x.broke} Und nun?“`, `"You said: '${x.say}' ${x.broke} So what now?"`),
  answers: [
    { say: tr('Da lag ich falsch.', 'I was wrong about that.'), run: (c) => backing(c, 2), frank: 2,
      good: tr('Ein Fehler, ein Satz, erledigt', 'One mistake, one sentence, done'), bad: tr('Der Präsident lag falsch', 'President was wrong') },
    { say: tr('Ich würde es wieder sagen.', 'I would say it again.'), run: (c) => (adjustMood(c, 0.02), backing(c, -1)), frank: 0,
      good: tr('Der Präsident bleibt bei seinem Wort', 'President stands by his word'), bad: tr('Gesagt, gebrochen, wiederholt', 'Said, broken, repeated') },
    { say: tr('Das war aus dem Zusammenhang gerissen.', 'That was taken out of context.'), run: (c) => backing(c, -2), frank: -2,
      good: tr('Ein Missverständnis', 'A misunderstanding'), bad: tr('Wir haben die Aufnahme noch', 'We still have the recording') },
  ],
};
