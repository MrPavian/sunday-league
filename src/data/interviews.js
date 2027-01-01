// Fragen und Antworten für das Interview nach dem Spiel (render/interview.js). Je Lage mehrere Gespräche: [Frage, Antwort, Antwort …].
// Platzhalter: {e} Ergebnis aus Sicht des Gastes, {n} Tore oder Paraden, {min} Spielminute. Ohne Anrede, damit es vom Hinterhof bis zum Stadion passt.
import { tr } from '../core/i18n.js';

// Erste Runde: das Ergebnis.
export const ABOUT_RESULT = {
  hoch: [
    [tr('{e}, ein deutlicher Sieg. Lief heute alles?', '{e}, a clear win. Did everything click today?'),
      tr('Fast alles. Solche Tage muss man genießen, die kommen nicht jede Woche.', 'Almost everything. You have to enjoy days like this, they don\'t come every week.'),
      tr('Wenn der Ball einmal läuft, dann läuft er. Heute lief er.', 'Once the ball starts rolling your way, it rolls. Today it did.')],
    [tr('So hoch gewinnt man nicht oft. Was war der Schlüssel?', 'You don\'t win by that much very often. What was the key?'),
      tr('Jeder ist für jeden gelaufen. Mehr Geheimnis gibt es nicht.', 'Everyone ran for everyone. There is no other secret.'),
      tr('Wir haben nach jedem Tor weitergespielt, als stünde es 0:0.', 'After every goal we kept playing as if it were 0-0.')],
  ],
  sieg: [
    [tr('Glückwunsch zum {e}! Wie fühlt sich das an?', 'Congratulations on the {e}! How does it feel?'),
      tr('Sehr gut. Die Beine sind schwer, aber das merkt man erst morgen.', 'Very good. The legs are heavy, but you only notice that tomorrow.'),
      tr('Verdient, würde ich sagen. Wir wollten es heute mehr.', 'Deserved, I\'d say. We wanted it more today.')],
    [tr('Am Ende steht ein {e}. War es so eng, wie es aussah?', 'It finished {e}. Was it as tight as it looked?'),
      tr('Enger. In den letzten Minuten habe ich nur noch auf die Uhr geschaut.', 'Tighter. I spent the last few minutes staring at the clock.'),
      tr('Für die Zuschauer vielleicht. Wir waren ganz ruhig. Na ja, fast.', 'Maybe for the crowd. We were perfectly calm. Well, almost.')],
  ],
  torlos: [
    [tr('Kein Tor heute. Ein gerechtes Ergebnis?', 'No goals today. A fair result?'),
      tr('Hinten stand die Null. Vorne leider auch.', 'We kept a clean sheet at the back. Sadly up front as well.'),
      tr('Geht in Ordnung. Wir hätten noch zwei Stunden spielen können, ohne dass einer trifft.', 'Fair enough. We could have played another two hours without anyone scoring.')],
  ],
  remis: [
    [tr('{e}. Zufrieden oder enttäuscht?', '{e}. Happy or disappointed?'),
      tr('Irgendwo dazwischen. Es hätte besser laufen können, aber auch schlechter.', 'Somewhere in between. It could have gone better, but also worse.'),
      tr('Morgen weiß ich das. Gerade bin ich nur müde.', 'I\'ll know tomorrow. Right now I\'m just tired.')],
    [tr('Ein {e}, mit dem beide leben können?', 'A {e} both sides can live with?'),
      tr('Leben ja. Feiern nein.', 'Live with it, yes. Celebrate it, no.'),
      tr('Wer solche Spiele nicht verliert, hat auch etwas richtig gemacht.', 'If you don\'t lose games like this, you\'ve done something right.')],
  ],
  niederlage: [
    [tr('{e} verloren. Woran lag es?', 'A {e} defeat. What went wrong?'),
      tr('An Kleinigkeiten. Die anderen haben ihre genutzt, wir unsere nicht.', 'Small things. They made theirs count, we didn\'t.'),
      tr('Wir haben alles reingeworfen. Heute hat es nicht gereicht.', 'We gave it everything. Today it wasn\'t enough.')],
    [tr('Wie bitter ist diese Niederlage?', 'How bitter is this defeat?'),
      tr('Sehr. In der Kabine wird es gleich still sein.', 'Very. It\'s going to be quiet in the dressing room.'),
      tr('Tut weh, gehört aber dazu. Beim nächsten Mal machen wir es besser.', 'It hurts, but it\'s part of the game. Next time we\'ll do better.')],
  ],
  klatsche: [
    [tr('{e}. Was war da los?', '{e}. What happened out there?'),
      tr('Nichts hat geklappt. Solche Tage streicht man aus dem Kalender.', 'Nothing worked. You cross days like that off the calendar.'),
      tr('Die anderen waren besser. In allem. Das muss man auch mal sagen.', 'They were better. At everything. You have to be able to say that too.')],
    [tr('Eine klare Niederlage. Was sagt man da den Mitspielern?', 'A clear defeat. What do you tell your team-mates?'),
      tr('Kopf hoch, duschen, weitermachen. In der Reihenfolge.', 'Chin up, shower, carry on. In that order.'),
      tr('Heute nichts mehr. Morgen reden wir dann richtig.', 'Nothing today. Tomorrow we\'ll have a proper talk.')],
  ],
  punktsieg: [
    [tr('Gewonnen vom Punkt! Was ging da im Kopf vor?', 'You won it from the spot! What was going through your head?'),
      tr('Nichts. Genau das war der Trick.', 'Nothing. That was the trick.'),
      tr('Ich konnte kaum hinsehen.', 'I could hardly watch.')],
  ],
  punktpech: [
    [tr('Vom Punkt verloren. Wie tröstet man sich da?', 'Beaten from the spot. How do you console each other?'),
      tr('Gar nicht. Man nimmt sich in den Arm und sagt nichts.', 'You don\'t. You hug and say nothing.'),
      tr('So ist das Spiel. Näher dran kann man nicht sein.', 'That\'s the game. You can\'t get any closer than that.')],
  ],
};

// Zweite Runde: was der Gast heute gemacht hat.
export const ABOUT_GUEST = {
  dreier: [
    [tr('{n} Tore in einem Spiel! Was passiert mit dem Ball?', '{n} goals in one game! What happens to the ball?'),
      tr('Alle unterschreiben, dann kommt er ins Regal.', 'Everyone signs it, then it goes on the shelf.'),
      tr('Den nehme ich mit nach Hause. Soll mal einer versuchen, ihn mir wegzunehmen.', 'I\'m taking it home. Let anyone try to get it off me.')],
  ],
  doppel: [
    [tr('Zwei Tore heute. Welches war schöner?', 'Two goals today. Which was the better one?'),
      tr('Das zweite. Da war ich nicht mehr so nervös.', 'The second. I wasn\'t so nervous by then.'),
      tr('Das erste. Beim zweiten habe ich die Augen zugemacht.', 'The first. I had my eyes closed for the second.')],
  ],
  spaet: [
    [tr('Das Tor in der {min}. Minute! Noch daran geglaubt?', 'That goal in minute {min}! Did you still believe?'),
      tr('Ich ja. Die anderen, glaube ich, nicht mehr.', 'I did. I think the others had given up.'),
      tr('Man glaubt immer daran. Sonst kann man gleich zu Hause bleiben.', 'You always believe. Otherwise you might as well stay at home.')],
  ],
  tor: [
    [tr('Und das eigene Tor in der {min}. Minute?', 'And your goal in minute {min}?'),
      tr('Ehrlich? Ich habe nicht lange überlegt, und dann war er drin.', 'Honestly? I didn\'t think for long, and then it was in.'),
      tr('Auf so einen Ball wartet man das ganze Spiel. Gut, dass er kam.', 'You wait all game for a ball like that. I\'m glad it came.')],
  ],
  kopf: [
    [tr('Das Kopfballtor in der {min}. Minute: trainiert man das?', 'The headed goal in minute {min}: do you practise that?'),
      tr('Jede Woche. Meistens fliegt er allerdings drüber.', 'Every week. Mostly it goes over, mind you.'),
      tr('Hochsteigen, treffen, hoffen. Den Rest macht der Ball.', 'Jump, connect, hope. The ball does the rest.')],
  ],
  trost: [
    [tr('Immerhin das eigene Tor in der {min}. Minute. Ein Trost?', 'At least you scored in minute {min}. Any consolation?'),
      tr('Kein bisschen. Lieber nicht treffen und gewinnen.', 'None at all. I\'d rather not score and win.'),
      tr('Morgen vielleicht. Heute nicht.', 'Maybe tomorrow. Not today.')],
  ],
  zunull: [
    [tr('Kein Gegentor. Ein ruhiges Spiel im Tor?', 'A clean sheet. A quiet game in goal?'),
      tr('Die Abwehr hat mir kaum etwas übrig gelassen. So mag ich das.', 'The defence left me very little to do. That\'s how I like it.'),
      tr('Ruhig ist es da hinten nie. Man sieht es mir nur nicht an.', 'It\'s never quiet back there. I just don\'t show it.')],
  ],
  paraden: [
    [tr('{n} Paraden! Woher kommt das?', '{n} saves! Where does that come from?'),
      tr('Training. Und ein bisschen Glück, aber das bleibt unter uns.', 'Training. And a bit of luck, but that stays between us.'),
      tr('Vom Hinfallen. Das kann ich inzwischen ganz gut.', 'From falling over. I\'ve become quite good at it.')],
  ],
  vorlage: [
    [tr('Das Tor machte ein anderer, die Vorlage kam von hier. Ärgert das?', 'Someone else scored, but the assist was yours. Does that bother you?'),
      tr('Überhaupt nicht. Dafür gibt er nachher einen aus.', 'Not at all. He\'s buying the first round for it.'),
      tr('Ohne Pass kein Tor. Das wissen die Richtigen.', 'No pass, no goal. The right people know that.')],
  ],
  kapitaen: [
    [tr('Was bekommt die Mannschaft gleich vom Kapitän zu hören?', 'What will the team hear from their captain in a minute?'),
      tr('Erst einmal danke. Und dann, wer die Bälle einsammelt.', 'First of all, thank you. And then who\'s collecting the balls.'),
      tr('Dass wir zusammen gewinnen und zusammen verlieren.', 'That we win together and lose together.')],
  ],
  weiter: [
    [tr('Und wie geht es jetzt weiter?', 'And what happens now?'),
      tr('Duschen, etwas essen, schlafen. Und dann wieder Training.', 'Shower, food, sleep. And then back to training.'),
      tr('Erst mal hinsetzen. Alles andere sehen wir morgen.', 'Sitting down, first of all. We\'ll see about the rest tomorrow.')],
  ],
};

// Eigene Antworten auf „Und wie geht es jetzt weiter?“ je nach Typ (data/traits.js).
export const BY_TRAIT = {
  raucher: tr('Erst mal eine rauchen. Hinter der Hütte, wo mich keiner sieht.', 'A cigarette, first of all. Behind the hut, where nobody sees me.'),
  meckerer: tr('Über das Spiel sage ich nichts. Und das ist schon zu viel.', 'I\'m not saying anything about the game. And that\'s already too much.'),
  pferdelunge: tr('Auslaufen. Ich könnte glatt noch eine Halbzeit spielen.', 'A cool-down run. I could easily play another half.'),
  ex_profi: tr('Eisbad. Früher hat das der Betreuer vorbereitet, heute ist es die Regentonne.', 'Ice bath. The staff used to prepare it, now it\'s the rain barrel.'),
};

// Jedes Medium fragt auf seine Art (data/media.js tone): eigene Gespräche zum Ergebnis, zusätzlich zu ABOUT_RESULT.
export const BY_TONE = {
  lokal: {
    sieg: [[tr('{e}! Das wird im Ort heute gefeiert, oder?', '{e}! The whole place will be celebrating tonight, won\'t it?'),
      tr('Aber sicher. Morgen früh braucht mich beim Bäcker keiner anzusprechen.', 'You bet. Nobody needs to talk to me at the bakery tomorrow morning.'),
      tr('Ein bisschen. Montag müssen ja alle wieder arbeiten.', 'A little. Everyone has to work on Monday, after all.')]],
    niederlage: [[tr('{e} verloren. Was hören die Nachbarn heute Abend?', 'A {e} defeat. What will the neighbours hear tonight?'),
      tr('Nichts. Ich gehe hintenrum ins Haus.', 'Nothing. I\'ll be using the back door.'),
      tr('Dass wir es nächste Woche wieder versuchen. Wie immer.', 'That we\'ll try again next week. As always.')]],
    remis: [[tr('Ein {e}. Was schreiben wir da in die Überschrift?', 'A {e}. What do we put in the headline?'),
      tr('„Punkt geholt.“ Das klingt besser als „zwei verschenkt“.', '"Point earned." That sounds better than "two thrown away".'),
      tr('Hauptsache, mein Name ist diesmal richtig geschrieben.', 'As long as you spell my name right this time.')]],
  },
  funk: {
    sieg: [[tr('Wir sind live, es steht {e}. Kurz beschrieben für alle, die nicht da waren?', 'We\'re live, it finished {e}. Can you sum it up for everyone who wasn\'t here?'),
      tr('Kampf, Zittern, Jubel. Den Rest muss man gesehen haben.', 'Fighting, trembling, cheering. You had to be there for the rest.'),
      tr('Selbst schuld, wer nicht da war. Es war schön.', 'Your own fault for not coming. It was lovely.')]],
    niederlage: [[tr('Live auf Sendung, {e}. Was überwiegt: Wut oder Enttäuschung?', 'We\'re on air, {e}. What is stronger: anger or disappointment?'),
      tr('Enttäuschung. Wut hilft keinem beim nächsten Spiel.', 'Disappointment. Anger helps nobody in the next game.'),
      tr('Im Moment beides. Fragen Sie mich in einer Stunde noch mal.', 'Both right now. Ask me again in an hour.')]],
    hoch: [[tr('{e}! Haben da zwischendurch alle den Überblick behalten?', '{e}! Did everyone keep count along the way?'),
      tr('Ich musste einmal auf die Anzeigetafel schauen, ehrlich gesagt.', 'I had to check the scoreboard once, to be honest.'),
      tr('Mitgezählt hat vor allem der Torwart. Ihm war langweilig.', 'Mostly the goalkeeper was counting. It was a quiet afternoon back there.')]],
  },
  klug: {
    sieg: [[tr('{e}. War das der Plan, oder hat sich das Spiel so ergeben?', '{e}. Was that the plan, or did the game just turn out that way?'),
      tr('Der Plan war gut. Dass er aufgeht, freut einen trotzdem.', 'The plan was good. It\'s still nice when it works.'),
      tr('Beides. Nach einer Viertelstunde spielt man das, was der Gegner zulässt.', 'Both. After a quarter of an hour you play whatever the opponent allows.')]],
    niederlage: [[tr('{e}. An welcher Stelle ist das Spiel gekippt?', '{e}. At what point did the game turn?'),
      tr('Als wir die Abstände verloren haben. Dann läuft man nur noch hinterher.', 'When we lost our distances. After that you\'re just chasing.'),
      tr('Es ist nicht gekippt. Wir waren von Anfang an einen Schritt zu spät.', 'It didn\'t turn. We were a step late right from the start.')]],
    remis: [[tr('{e}. Fehlte am Ende der Mut oder die Kraft?', '{e}. Was it courage or strength that was missing at the end?'),
      tr('Die Kraft. Mut hatten wir genug, das hat man an den Kontern gesehen.', 'Strength. We had enough courage, you could see that from the counters.'),
      tr('Die Ruhe vor dem Tor. Alles andere war da.', 'Calm in front of goal. Everything else was there.')]],
    klatsche: [[tr('{e}. Was muss sich jetzt ändern?', '{e}. What has to change now?'),
      tr('Die Zweikämpfe. Ohne die brauchen wir über Taktik nicht zu reden.', 'The tackles. Without those we needn\'t talk about tactics.'),
      tr('Erst die Köpfe, dann die Beine. In der Reihenfolge.', 'Heads first, then legs. In that order.')]],
  },
  boulevard: {
    sieg: [[tr('{e}! Steigt heute die große Sause?', '{e}! Is there a big party tonight?'),
      tr('Ein alkoholfreies Weizen und ab ins Bett. Tut mir leid für die Schlagzeile.', 'One alcohol-free beer and off to bed. Sorry about your headline.'),
      tr('Kein Kommentar. Und bitte kein Foto vom Mannschaftsbus.', 'No comment. And please, no photos of the team bus.')]],
    niederlage: [[tr('{e}! Brennt jetzt in der Kabine der Baum?', '{e}! Is the dressing room on fire now?'),
      tr('Da brennt nichts. Da duschen Leute.', 'Nothing is on fire. People are taking showers.'),
      tr('Was in der Kabine passiert, bleibt in der Kabine.', 'What happens in the dressing room stays in the dressing room.')]],
    klatsche: [[tr('{e}! Schämt man sich da?', '{e}! Are you ashamed?'),
      tr('Man ärgert sich. Schämen müsste ich mich, wenn ich nicht gelaufen wäre.', 'I\'m angry. I\'d be ashamed if I hadn\'t run.'),
      tr('Nächste Frage, bitte.', 'Next question, please.')]],
    remis: [[tr('Nur {e}! Wackelt jetzt der Trainer?', 'Only {e}! Is the manager\'s job in danger?'),
      tr('Wegen eines Unentschiedens? Jetzt machen wir mal halblang.', 'Because of a draw? Let\'s not get carried away.'),
      tr('Das Einzige, was hier wackelt, sind meine Knie.', 'The only things wobbling here are my knees.')]],
  },
  tv: {
    sieg: [[tr('{e}, Glückwunsch! Wann war klar, dass das heute reicht?', '{e}, congratulations! When did you know it would be enough today?'),
      tr('Beim Schlusspfiff. Vorher glaubt man das besser nicht.', 'At the final whistle. Better not to believe it before that.'),
      tr('Als die Bank aufgestanden ist. Die sehen das immer zuerst.', 'When the bench stood up. They always see it first.')]],
    niederlage: [[tr('{e}. Was sagt man den Fans, die den ganzen Weg gefahren sind?', '{e}. What do you say to the fans who came all this way?'),
      tr('Danke. Und Entschuldigung. Die haben heute mehr gegeben als wir.', 'Thank you. And sorry. They gave more than we did today.'),
      tr('Dass wir das zurückzahlen. Nicht mit Worten.', 'That we\'ll pay them back. And not with words.')]],
    hoch: [[tr('{e} vor laufenden Kameras. Schauen Sie sich das heute Abend noch mal an?', '{e} with the cameras rolling. Will you watch it again tonight?'),
      tr('Nur die Tore. Meine Fehlpässe überspringe ich.', 'Only the goals. I\'ll skip my misplaced passes.'),
      tr('Meine Mutter nimmt alles auf. Da komme ich nicht drumherum.', 'My mum records everything. There\'s no getting out of it.')]],
    remis: [[tr('{e}. Kann man damit in der Kabine gut leben?', '{e}. Can the dressing room live with that?'),
      tr('Die einen ja, die anderen nein. So ist das nach einem Unentschieden.', 'Some can, some can\'t. That\'s how it is after a draw.'),
      tr('Fragen Sie mich am Saisonende. Dann weiß ich, was der Punkt wert war.', 'Ask me at the end of the season. Then I\'ll know what that point was worth.')]],
  },
};
