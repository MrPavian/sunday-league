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
