// Die zehn Ketten über Jahre (PM-09, ROADMAP 90 b, Schalter DESK.chains). Jede Station ist ein Anliegen wie in deskmatters.js; die Antwort
// bestimmt, was in wie vielen Saisons folgt (after). Mechanik und Regeln: due.js.
// Alle Wartezeiten, Chancen und Wirkungen sind Spielwerte in der Größe der übrigen Anliegen; Beträge in deskprices.js.
// Als Funktion, weil sich die Dateien gegenseitig laden (nur über deskmatters.js einbinden).
import { tr } from '../core/i18n.js';
import { paperOf } from '../data/media.js';
import { personIdentity } from '../data/origins.js';
import { humanClub, humanFixture, playerOf } from './career.js';
import { assembly } from './assembly.js';
import { cabinetOn } from './cabinet.js';
import { feeDelta } from './clublife.js';
import { backing, earn, ground, happy, neighbors, pay, supporters, team, youth } from './deskmatters.js';
import { deskRng } from './desk.js';
import { after } from './due.js';
import { breakWord, petition, standFor } from './election.js';
import { adjustForm, adjustMood } from './events.js';
import { hasFacility } from './facilities.js';
import { totalApps } from './legacy.js';
import { outcome } from './outcomes.js';
import { hasGround } from './platz.js';
import { comeback } from './president.js';
import { chronicle } from './sagas.js';
import { priceRatio, ticketsOn } from './tickets.js';

// cast: wer vorkommt (erst jemand aus dem Verein, sonst erfunden), cause: darf sie beginnen?, turn/over/mine: siehe due.js
const chain = (name, { area, from, to, cast, cause, over, mine }, steps) =>
  Object.fromEntries(Object.entries(steps).map(([id, s], step) => [id, { part: 'chains', tale: name, step, area, from, to, over, mine, ...(step ? {} : { cause }), ...s, needs: cast }]));

const someone = (c, rng, a, b) => {
  const age = rng.int(a, b);
  return { ...personIdentity(rng, age), age, s0: c.season };
};
const paper = (c) => paperOf(c.level ?? 1).name;
const first = (x) => x.name.split(' ')[0];
const last = (x) => x.name.split(' ').slice(1).join(' ');
const ageOf = (c, x) => x.age + c.season - x.s0;
// Eine Zeile in der Vereinsgeschichte mit dem Menschen dazu (annals.js).
const note = (c, x, text) => chronicle(c, text, 'geschichte', x.who && { [x.who]: x.name });
const go = (c, id, seasons, x, more) => after(c, id, seasons, { ...x, ...more });

// --- Spieler, die es wirklich gibt: Nummern werden neu vergeben (renewal.js), darum zählt der Name.
const isHe = (c, x) => x.idx != null && playerOf(c, x.idx)?.name === x.name;
const inTeam = (c, x) => isHe(c, x) && humanClub(c).squad.includes(x.idx);
const stillHere = (c, x) => inTeam(c, x) || (isHe(c, x) && (c.youth?.prospects ?? []).includes(x.idx));
const clubOf = (c, x) => (isHe(c, x) ? c.clubs.find((k) => !k.human && k.squad.includes(x.idx))?.name : null) ?? tr('einem Verein zwei Orte weiter', 'a club two towns away');
const games = (c, x) => totalApps(c, x.idx);
const opponent = (c) => {
  const f = humanFixture(c);
  return f && (f.home === humanClub(c).id ? f.away : f.home);
};
// Ergebnis von damals aus eurer Sicht: [eigene, fremde Tore] oder null
const scoreOf = (c, x) => {
  const me = humanClub(c).id;
  const f = x.at?.[0] === c.season ? c.fixtures[x.at[1]]?.find((k) => k.home === me || k.away === me) : null;
  return f?.result ? (f.home === me ? [f.result.home, f.result.away] : [f.result.away, f.result.home]) : null;
};

const SIBLINGS = ['Jonas', 'Malte', 'Kai', 'Timo', 'Nils', 'Robin', 'Sami', 'Deniz'];
const DAUGHTERS = ['Jule', 'Merle', 'Svenja', 'Alina'];
const VILLAGES = ['SV Kuckucksgrund', 'FC Distelau', 'TuS Nebelheim'];

export const chainMatters = () => ({
  // 1 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Das Kind vom Kleinfeld', 'The kid from the small pitch'), {
    area: 'jugend',
    cause: (c) => (c.youth?.prospects ?? []).length > 0,
    cast: (c, rng) => {
      const idx = [...(c.youth?.prospects ?? [])].sort((a, b) => playerOf(c, a).age - playerOf(c, b).age || playerOf(c, b).rating - playerOf(c, a).rating)[0];
      return idx == null ? someone(c, rng, 16, 17) : { idx, name: playerOf(c, idx).name, age: playerOf(c, idx).age, s0: c.season };
    },
  }, {
    kind: {
      title: tr('Auf dem Kleinfeld brennt noch Licht', 'The light is still on at the small pitch'),
      text: (c, x) => tr(`${x.name}, ${x.age}, A-Jugend, schießt jeden Abend allein auf das kleine Tor, bis der Platzwart das Licht ausmacht. Gestern hat er gefragt, ob es auch einen Schlüssel gibt.`, `${x.name}, ${x.age}, under-19s, shoots at the small goal on his own every evening until the groundsman turns the light off. Yesterday he asked whether there is such a thing as a key.`),
      options: [
        { label: tr('Ihm den Schlüssel geben', 'Give him the key'), run: (c, x) => (youth(c, 0.03), go(c, 'kind_chance', 1.5, x, { warm: true }), tr('Er hält ihn, als wäre er aus Glas. Am nächsten Morgen ist der Platz gefegt.', 'He holds it as if it were made of glass. The next morning the pitch has been swept.')) },
        { label: tr('Eine Extraschicht mit dem Jugendtrainer zahlen', 'Pay for extra sessions with the youth coach'), cost: 'jugendtrainer', run: (c, x) => (youth(c, 0.05), go(c, 'kind_chance', 1.5, x, { warm: true }), tr('Dienstags, zu zweit, bei jedem Wetter. Der Trainer sagt, er lerne selbst noch was.', 'Tuesdays, just the two of them, whatever the weather. The coach says he is learning something himself.')) },
        { label: tr('Nach Hause schicken: Morgen ist Schule', 'Send him home: school tomorrow'), run: (c, x) => (backing(c, 1), go(c, 'kind_chance', 1.5, x), tr('Seine Mutter bedankt sich. Er sagt nichts und nimmt den Ball mit ins Bett.', 'His mother thanks you. He says nothing and takes the ball to bed.')) },
      ],
      ignore: (c, x) => (youth(c, -0.01), go(c, 'kind_chance', 1.5, x), tr(`Der Platzwart hat das Schloss getauscht. ${first(x)} spielt jetzt gegen das Garagentor.`, `The groundsman has changed the lock. ${first(x)} now plays against the garage door.`)),
    },
    kind_chance: {
      turn: (c, x) => (stillHere(c, x) ? 'kind_chance' : 'kind_drueben'),
      title: tr('Der vom Kleinfeld will spielen', 'The kid from the small pitch wants to play'),
      text: (c, x) => tr(`${x.name} ist jetzt ${ageOf(c, x)}. ${inTeam(c, x) ? `${games(c, x)} Spiele für die Erste hat er, gezählt hat er sie selbst.` : 'Er steht sonntags am Zaun und spielt jede Szene mit den Füßen mit.'} Er fragt nicht den Trainer, er fragt dich.`, `${x.name} is ${ageOf(c, x)} now. ${inTeam(c, x) ? `He has ${games(c, x)} first-team games; he did the counting himself.` : 'On Sundays he stands at the fence and plays every move along with his feet.'} He does not ask the manager, he asks you.`),
      options: [
        { label: tr('Beim Trainer ein Wort für ihn einlegen', 'Put in a word with the manager'), if: (c) => !!c.hired, run: (c, x) => (happy(c, -3), inTeam(c, x) && adjustForm(c, x.idx, 0.3), go(c, 'kind_lockruf', 2, x, { warm: true }), tr('Der Trainer hört zu und sagt: „Das entscheide ich.“ Am Sonntag läuft sich jemand warm, eine halbe Stunde lang.', 'The manager listens and says: "That is my decision." On Sunday somebody is warming up, for half an hour.')) },
        { label: tr('Ihm sagen, was noch fehlt', 'Tell him what is still missing'), run: outcome([
          { w: 6, run: (c, x) => (youth(c, 0.02), go(c, 'kind_lockruf', 2, x, { warm: true }), tr('Drei Dinge, ehrlich gesagt. Er schreibt sie sich auf die Hand.', 'Three things, honestly put. He writes them on his hand.')) },
          { w: (c, x) => (x.warm ? 2 : 5), run: (c, x) => (go(c, 'kind_lockruf', 2, x, { warm: false }), tr('Er nickt und hört ab dem zweiten Punkt nicht mehr zu.', 'He nods and stops listening after the second point.')) },
        ]) },
        { label: tr('Ihm die Bambini für den Samstag geben', 'Give him the under-7s on Saturdays'), run: (c, x) => (youth(c, 0.03), go(c, 'kind_lockruf', 2, x, { warm: true }), tr('Elf Kinder, ein Ball, kein System. Er kommt heiser nach Hause und strahlt.', 'Eleven children, one ball, no system. He comes home hoarse and beaming.')) },
      ],
      ignore: (c, x) => (go(c, 'kind_lockruf', 2, x, { warm: false }), tr(`${first(x)} hat eine Woche auf eine Antwort gewartet. Dann hat er aufgehört zu fragen.`, `${first(x)} waited a week for an answer. Then he stopped asking.`)),
    },
    kind_lockruf: {
      turn: (c, x) => (stillHere(c, x) ? 'kind_lockruf' : 'kind_drueben'),
      title: tr('Ein Verein mit zwei Parkplätzen fragt nach ihm', 'A club with two car parks is asking about him'),
      text: (c, x) => tr(`Ein größerer Verein hat ${x.name} zum Essen eingeladen. Es gab Nachtisch. Er erzählt es dir, bevor es ein anderer tut.`, `A bigger club has taken ${x.name} out to dinner. There was dessert. He tells you before anyone else does.`),
      options: [
        { label: tr('Ihm zeigen, was er hier einmal werden kann', 'Show him what he could become here'), run: outcome([
          { w: (c, x) => (x.warm ? 8 : 4), run: (c, x) => (adjustMood(c, 0.02), go(c, 'kind_trainer', 2.5, x, { warm: true }), tr('Ihr geht einmal um den Platz. Am Kleinfeld bleibt er stehen. Er sagt dort ab, per Nachricht, mit Smiley.', 'You walk once around the ground. He stops at the small pitch. He turns them down by text, with a smiley.')) },
          { w: 3, run: (c, x) => (go(c, 'kind_trainer', 2.5, x, { warm: false }), tr('Er bleibt, sagt aber dreimal „erst mal“.', 'He stays, but says "for now" three times.')) },
        ]) },
        { label: tr('Ihm freie Hand lassen', 'Leave it up to him'), run: (c, x) => (go(c, 'kind_trainer', 2.5, x, { warm: true }), tr('„Dann bleibe ich“, sagt er. „Die anderen haben mir nämlich gesagt, was ich tun soll.“', '"Then I will stay," he says. "The others told me what to do, you see."')) },
        { label: tr('Ihn an alles erinnern, was der Verein für ihn getan hat', 'Remind him of everything the club has done for him'), run: (c, x) => (backing(c, 1), go(c, 'kind_trainer', 2.5, x, { warm: false }), tr('Es wird eine lange Liste. Er bleibt. Er grüßt jetzt kürzer.', 'It turns into a long list. He stays. His hellos are shorter now.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.01), go(c, 'kind_trainer', 2.5, x, { warm: false }), tr('Er hat selbst abgesagt. Dass niemand etwas dazu gesagt hat, ist ihm aufgefallen.', 'He turned them down himself. He noticed that nobody said a word about it.')),
    },
    kind_drueben: {
      title: tr('Der vom Kleinfeld spielt jetzt woanders', 'The kid from the small pitch plays elsewhere now'),
      text: (c, x) => tr(`${x.name} ist inzwischen bei ${clubOf(c, x)}. Am Samstag stand er plötzlich hinter eurem kleinen Tor, in fremder Trainingsjacke, und sagte niemandem Hallo.`, `${x.name} is with ${clubOf(c, x)} these days. On Saturday he was suddenly standing behind your small goal, in another club's tracksuit top, and did not say hello to anyone.`),
      options: [
        { label: tr('Hingehen und die Hand geben', 'Walk over and shake his hand'), run: (c, x) => (supporters(c, 1), go(c, 'kind_trainer', 2.5, x, { warm: true }), tr('Ihr redet über das Netz. Es ist immer noch dasselbe. Er hat es geflickt, damals.', 'You talk about the net. It is still the same one. He mended it, back then.')) },
        { label: tr('Ihm schreiben, dass die Tür offen ist', 'Write that the door is open'), run: outcome([
          { w: 6, run: (c, x) => (go(c, 'kind_trainer', 2, x, { warm: true }), tr('Die Antwort kommt nach drei Tagen: ein Foto vom alten Schlüssel.', 'The reply comes after three days: a photo of the old key.')) },
          { w: 4, run: (c, x) => (go(c, 'kind_rivale', 1.5, x, { warm: false }), tr('Zwei blaue Haken, keine Antwort.', 'Two blue ticks, no answer.')) },
        ]) },
        { label: tr('Ihn stehen lassen', 'Leave him standing'), run: (c, x) => (go(c, 'kind_rivale', 1.5, x, { warm: false }), tr('Nach zehn Minuten war er weg. Der Platzwart sagt, er habe den Ball noch einmal zurückgeschossen.', 'He was gone after ten minutes. The groundsman says he kicked the ball back one last time.')) },
      ],
      ignore: (c, x) => (go(c, 'kind_rivale', 1.5, x, { warm: false }), tr(`Niemand hat ${first(x)} angesprochen. Er hat es gemerkt.`, `Nobody spoke to ${first(x)}. He noticed.`)),
    },
    kind_trainer: {
      turn: (c, x) => (x.warm ? 'kind_trainer' : 'kind_rivale'),
      title: tr('Er will die Kleinsten trainieren', 'He wants to coach the youngest'),
      text: (c, x) => tr(`${x.name}, inzwischen ${ageOf(c, x)}, steht mit einer Mappe da. Darin: Übungen für Sechsjährige, farbig, mit Uhrzeiten. „Ich weiß noch, was mir gefehlt hat.“`, `${x.name}, now ${ageOf(c, x)}, is standing there with a folder. Inside: drills for six-year-olds, in colour, with times. "I still know what I was missing."`),
      options: [
        { label: tr('Ihm die F-Jugend geben', 'Give him the under-9s'), run: (c, x) => (youth(c, 0.04), note(c, x, tr(`${x.name} übernimmt die F-Jugend. Er war selbst das Kind vom Kleinfeld.`, `${x.name} takes over the under-9s. He was once the kid from the small pitch himself.`)), go(c, 'kind_pokal', 3, x), tr('Beim ersten Training verliert er 3:11 gegen acht Kinder. Er hat es so geplant.', 'In the first session he loses 3-11 to eight children. That was the plan.')) },
        { label: tr('Den Trainerschein zahlen und ihm die C-Jugend geben', 'Pay for his coaching licence and give him the under-15s'), cost: 'trainerschein', run: (c, x) => (youth(c, 0.06), note(c, x, tr(`${x.name} macht den Trainerschein und übernimmt die C-Jugend.`, `${x.name} gets his coaching licence and takes over the under-15s.`)), go(c, 'kind_pokal', 2.5, x), tr('Er besteht mit der Note „zu laut“. Die C-Jugend findet das genau richtig.', 'He passes with the remark "too loud". The under-15s think that is just right.')) },
        { label: tr('Auf später vertrösten: Die Gruppen sind voll', 'Put him off: the groups are full'), run: (c, x) => (go(c, 'kind_rivale', 1, x, { warm: false }), tr('Er klappt die Mappe zu. Im Nachbarort sind die Gruppen nicht voll.', 'He closes the folder. In the next village the groups are not full.')) },
      ],
      ignore: (c, x) => (youth(c, -0.02), go(c, 'kind_rivale', 1, x, { warm: false }), tr('Die Mappe lag eine Woche auf deinem Tisch. Dann hat er sie abgeholt.', 'The folder lay on your desk for a week. Then he came to collect it.')),
    },
    kind_rivale: {
      title: tr('Der vom Kleinfeld trainiert jetzt drüben', 'The kid from the small pitch now coaches next door'),
      text: (c, x) => tr(`${x.name} hat die Jugend beim Nachbarverein übernommen. Drei eurer Kinder sind schon hinterher. Er hat sie nicht gefragt. Er hat ihnen nur einen Schlüssel gegeben.`, `${x.name} has taken over the youth teams at the club next door. Three of your kids have already followed. He did not ask them to. He just gave them a key.`),
      options: [
        { label: tr('Mit ihm reden, ohne Vorwürfe', 'Talk to him, without reproaches'), run: outcome([
          { w: 5, if: (c, x) => !x.back, run: (c, x) => (youth(c, 0.02), go(c, 'kind_trainer', 1, x, { warm: true, back: true }), tr('Zwei Stunden auf der Bande. Er will darüber schlafen, am liebsten ein Jahr.', 'Two hours sitting on the boards. He wants to sleep on it, preferably for a year.')) },
          { w: 5, run: (c, x) => (note(c, x, tr(`${x.name} bleibt Jugendtrainer beim Nachbarn. Die Jugendteams spielen seitdem jeden Sommer gegeneinander.`, `${x.name} stays youth coach next door. The youth teams have played each other every summer since.`)), tr('Er bleibt drüben, aber er wirbt nicht mehr. Im Sommer spielen eure Kinder jetzt immer gegen seine.', 'He is staying there, but he has stopped recruiting. Every summer your kids now play his.')) },
        ]) },
        { label: tr('Selbst einen Talenttag veranstalten', 'Hold a talent day of your own'), cost: 'talenttag', run: (c, x) => (youth(c, 0.04), note(c, x, tr(`${x.name} trainiert jetzt die Jugend beim Nachbarn. Wir hatten ihm einmal nicht zugehört.`, `${x.name} now coaches the youth next door. We once did not listen to him.`)), tr('Vierzig Kinder, zwei Regenschauer, sieben neue Anmeldungen. Am Zaun steht er und klatscht einmal.', 'Forty children, two showers, seven new registrations. He stands at the fence and claps once.')) },
        { label: tr('Beim Verband Beschwerde einlegen', 'Complain to the association'), run: (c, x) => (youth(c, -0.02), backing(c, -1), note(c, x, tr(`Streit um Jugendspieler mit ${x.name}, der einmal bei uns anfing.`, `A row over youth players with ${x.name}, who once started out with us.`)), tr('Der Verband antwortet: Kinder dürfen Fußball spielen, wo sie wollen. Mit freundlichen Grüßen.', 'The association replies: children may play football wherever they like. Yours faithfully.')) },
      ],
      ignore: (c, x) => (youth(c, -0.04), note(c, x, tr(`${x.name} ist jetzt Jugendtrainer beim Nachbarn. Sechs Kinder sind ihm gefolgt.`, `${x.name} is now a youth coach next door. Six children have followed him.`)), tr('Aus drei Kindern sind sechs geworden. Das kleine Tor steht jetzt oft allein.', 'Three children have become six. The small goal is often on its own now.')),
    },
    kind_pokal: {
      title: tr('Seine Mannschaft hat den Kreispokal gewonnen', 'His team has won the district youth cup'),
      text: (c, x) => tr(`Die Jungs von ${x.name} haben im Finale 4:3 gewonnen, nach 0:3. Er hat in der Pause nichts gesagt, sagt er. Nur das Licht ausgemacht und wieder an.`, `${x.name}'s boys won the final 4-3 after being 3-0 down. He says he said nothing at half-time. He only turned the light off and on again.`),
      options: [
        { label: tr('Feiern: Die Runde geht auf den Verein', 'Celebrate: the round is on the club'), cost: 'runde', run: (c, x) => (youth(c, 0.03), supporters(c, 1), adjustMood(c, 0.03), note(c, x, tr(`Die Jugend von ${x.name} gewinnt den Kreispokal, 4:3 nach 0:3.`, `${x.name}'s youth team wins the district youth cup, 4-3 after trailing 3-0.`)), go(c, 'kind_amt', 3, x), tr('Apfelschorle für alle, bis der Wirt das Lager nachzählt.', 'Apple juice for everyone, until the landlord has to check the stock.')) },
        { label: tr('Ihm die ganze Jugend übertragen', 'Put him in charge of all youth teams'), run: (c, x) => {
          if (c.youth?.coach && (c.youth.coach.quality ?? 0) < 0.6) c.youth.coach = { name: x.name, quality: 0.6, from: null };
          note(c, x, tr(`${x.name} gewinnt den Kreispokal und leitet jetzt die ganze Jugend.`, `${x.name} wins the district youth cup and now runs the whole youth section.`));
          go(c, 'kind_amt', 3, x);
          return tr('Er zieht in das Büro neben dem Geräteraum. An der Tür hängt jetzt ein Schlüsselbrett, mit zwölf Schlüsseln.', 'He moves into the office next to the equipment room. There is now a key rack on the door, with twelve keys.');
        } },
        { label: tr('Das Foto in den Flur hängen', 'Hang the photo in the corridor'), run: (c, x) => (backing(c, 2), youth(c, 0.01), note(c, x, tr(`Die Jugend von ${x.name} gewinnt den Kreispokal, 4:3 nach 0:3.`, `${x.name}'s youth team wins the district youth cup, 4-3 after trailing 3-0.`)), go(c, 'kind_amt', 3, x), tr('Es hängt schief, und niemand rückt es gerade. So sieht es aus, als würden sie noch jubeln.', 'It hangs crooked and nobody straightens it. That way it looks as if they are still cheering.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), go(c, 'kind_amt', 3, x), tr('Den Pokal hat er selbst in die Vitrine gestellt. Den Schlüssel hatte er ja.', 'He put the cup in the cabinet himself. He had a key, after all.')),
    },
    kind_amt: {
      title: tr('Vom Kleinfeld an den großen Tisch', 'From the small pitch to the big table'),
      text: (c, x) => tr(`${x.name} ist ${ageOf(c, x)} und möchte im Verein mitreden. Alle paar Jahre steht jemand abends allein auf dem Kleinfeld, sagt er, und jemand muss entscheiden, ob es einen Schlüssel gibt.`, `${x.name} is ${ageOf(c, x)} and would like a say in the club. Every few years somebody is out on the small pitch alone in the evening, he says, and someone has to decide whether there is a key.`),
      options: [
        { label: tr('Ihn für das Präsidium vorschlagen', 'Propose him for the committee'), run: (c, x) => (backing(c, 3), standFor(c, { ...x, age: ageOf(c, x) }, 'jugend'), note(c, x, tr(`${x.name}, einst das Kind vom Kleinfeld, will ins Präsidium.`, `${x.name}, once the kid from the small pitch, wants to join the committee.`)), tr('Er zieht ein Hemd an. Es ist das erste Mal, dass ihn jemand ohne Trainingsjacke sieht.', 'He puts on a shirt. It is the first time anyone has seen him without a tracksuit top.')) },
        { label: tr('Ihn bitten, auf dem Platz zu bleiben', 'Ask him to stay on the pitch'), run: (c, x) => (youth(c, 0.06), note(c, x, tr(`${x.name} bleibt Jugendtrainer. Das Kleinfeld hat seit heute ein eigenes Licht.`, `${x.name} remains a youth coach. As of today the small pitch has its own light.`)), tr('Er denkt nach und lacht. „Hier sind auch die besseren Gespräche.“', 'He thinks it over and laughs. "The conversations are better out here anyway."')) },
        { label: tr('Ihm deinen Stuhl zeigen, aber noch nicht geben', 'Show him your chair, but do not give it away yet'), run: (c, x) => (backing(c, 1), youth(c, 0.03), note(c, x, tr(`${x.name} sitzt jetzt bei jeder Sitzung dabei. Noch auf dem Klappstuhl.`, `${x.name} now sits in on every meeting. Still on the folding chair.`)), tr('Er setzt sich probehalber. „Da muss ein Kissen drauf.“ Er hat recht.', 'He tries it out. "It needs a cushion." He is right.')) },
      ],
      ignore: (c, x) => (youth(c, -0.03), note(c, x, tr(`${x.name} zieht weg. Der Schlüssel zum Kleinfeld lag im Briefkasten.`, `${x.name} moves away. The key to the small pitch was in the letterbox.`)), tr(`${first(x)} hat eine Stelle in der Kreisstadt angenommen. Der Schlüssel lag im Briefkasten.`, `${first(x)} has taken a job in the county town. The key was in the letterbox.`)),
    },
  }),

  // 2 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Der zu früh Entlassene', 'Sacked too soon'), {
    area: 'kabine', mine: true,
    cause: (c) => { const s = c.legacy?.sacked; return !!s && c.season - s.to <= 1 && s.weeks < Math.max(6, c.fixtures?.length ?? 10); },
    cast: (c, rng) => {
      const h = c.legacy?.sacked;
      return h ? { name: h.name, who: `h${h.id}`, age: h.age + c.season - h.since, s0: c.season, weeks: Math.max(1, h.weeks), home: humanClub(c).id, coach: h } : { ...someone(c, rng, 38, 60), weeks: 5, home: humanClub(c).id };
    },
  }, {
    entlassen: {
      title: tr('Der Spind ist noch voll', 'The locker is still full'),
      text: (c, x) => tr(`${x.name} war ${x.weeks} ${x.weeks === 1 ? 'Woche' : 'Wochen'} Trainer. Jetzt steht er vor der Kabine und hätte gern seine Taktiktafel zurück. Die Magnete hat er noch in der Jackentasche.`, `${x.name} was manager for ${x.weeks} ${x.weeks === 1 ? 'week' : 'weeks'}. Now he is standing outside the dressing room and would like his tactics board back. He still has the magnets in his jacket pocket.`),
      options: [
        { label: tr('Ihm die Tafel selbst bringen und danke sagen', 'Bring him the board yourself and say thank you'), run: (c, x) => (adjustMood(c, 0.02), go(c, 'entlassen_neu', 1, x, { fair: true }), tr('Er nickt lange. „Sechs Wochen mehr, und ihr hättet gestaunt.“', 'He nods for a long time. "Six more weeks and you would have been amazed."')) },
        { label: tr('Ihn auf ein Abschiedsbier einladen', 'Invite him for a farewell beer'), cost: 'runde', run: (c, x) => (adjustMood(c, 0.03), supporters(c, 1), go(c, 'entlassen_neu', 1, x, { fair: true }), tr('Die halbe Mannschaft kommt. Keiner redet über Fußball, das ist das Traurige.', 'Half the team turns up. Nobody talks about football, which is the sad part.')) },
        { label: tr('Der Platzwart soll sie ihm geben', 'Let the groundsman hand it over'), run: (c, x) => (go(c, 'entlassen_neu', 1, x, { fair: false }), tr('Er bekommt sie über den Zaun gereicht. Ein Magnet fehlt. Er hat es gezählt.', 'It is passed to him over the fence. One magnet is missing. He counted.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), go(c, 'entlassen_neu', 1, x, { fair: false }), tr('Nach einer Stunde ist er ohne Tafel gegangen. Die Mannschaft hat es vom Fenster aus gesehen.', 'After an hour he left without the board. The team watched from the window.')),
    },
    entlassen_neu: {
      turn: (c, x) => {
        const clubs = c.clubs.filter((k) => !k.human);
        const k = deskRng(c, 433).pick(clubs);
        Object.assign(x, { club: k.id, clubName: k.name });
        (c.cpuCoaches ??= {})[k.id] = x.name; // er ist jetzt wirklich Trainer dort (coachawards.js)
        return 'entlassen_neu';
      },
      title: tr('Er hat einen neuen Verein', 'He has a new club'),
      text: (c, x) => tr(`${paper(c)}: „${x.clubName ?? 'Ein Ligarivale'} stellt ${x.name} als Trainer vor.“ Auf die Frage nach dir sagt er: „Da hatte ich ${x.weeks} ${x.weeks === 1 ? 'Woche' : 'Wochen'}. Hier habe ich einen Vertrag.“`, `${paper(c)}: "${x.clubName ?? 'A league rival'} present ${x.name} as their manager." Asked about you, he says: "I had ${x.weeks} ${x.weeks === 1 ? 'week' : 'weeks'}. Here I have a contract."`),
      options: [
        { label: tr('Ihm Glück wünschen, mit der Hand geschrieben', 'Wish him luck in a handwritten note'), run: (c, x) => (backing(c, 1), go(c, 'entlassen_duell', 0.15, x, { fair: true }), tr('Er schickt ein Foto: Die Karte klemmt an seiner neuen Taktiktafel. Mit dem letzten Magneten.', 'He sends a photo: the card is stuck to his new tactics board. With the last magnet.')) },
        { label: tr('Der Zeitung sagen, was du damals gedacht hast', 'Tell the paper what you thought at the time'), run: (c, x) => (supporters(c, 1), go(c, 'entlassen_duell', 0.15, x, { fair: false }), tr('Es wird eine halbe Seite. Er hat sie, hört man, in seiner Kabine aufgehängt.', 'It makes half a page. Word is he has hung it up in his dressing room.')) },
        { label: tr('Kein Kommentar', 'No comment'), run: (c, x) => (go(c, 'entlassen_duell', 0.15, x), tr('Die Zeitung schreibt: „Kein Kommentar.“ Fett gedruckt, mit deinem Foto.', 'The paper writes: "No comment." In bold, next to your photo.')) },
      ],
      ignore: (c, x) => (go(c, 'entlassen_duell', 0.15, x, { fair: false }), tr('Die Reporterin hat es neunmal klingeln lassen. Auch das steht in der Zeitung.', 'The reporter let it ring nine times. That is in the paper too.')),
    },
    entlassen_duell: {
      turn: (c, x, late) => (x.club && opponent(c) === x.club ? 'entlassen_duell' : late || (x.club && !c.clubs.some((k) => k.id === x.club)) ? 'entlassen_zurueck' : null),
      title: tr('Am Spieltag steht er auf der anderen Seite', 'On matchday he will be on the other side'),
      text: (c, x) => tr(`Es geht gegen ${x.clubName ?? 'einen Ligarivalen'}, und dort an der Linie steht ${x.name}. ${x.home === humanClub(c).id ? 'Er kennt eure Ecken, eure Kabine und den Trick mit dem warmen Wasser.' : 'Du hast ihn damals entlassen, in einem anderen Verein. Er hat es nicht vergessen.'}`, `You are playing ${x.clubName ?? 'a league rival'}, and on their touchline is ${x.name}. ${x.home === humanClub(c).id ? 'He knows your corners, your dressing room and the trick with the hot water.' : 'You once sacked him, at another club. He has not forgotten.'}`),
      options: [
        { label: tr('Ihn vor allen Leuten begrüßen', 'Greet him in front of everyone'), run: (c, x) => (backing(c, 2), go(c, 'entlassen_nach', 0, x, { fair: true, at: [c.season, c.round] }), tr('Ein fester Händedruck. Einige klatschen, und einer sagt leise: „Stil hat er ja.“', 'A firm handshake. Some people clap, and one says quietly: "I will say this, that was classy."')) },
        { label: tr('Der Mannschaft eine Prämie versprechen', 'Promise the team a bonus'), cost: 'praemie', run: (c, x) => (team(c, 0.02), adjustMood(c, 0.04), go(c, 'entlassen_nach', 0, x, { at: [c.season, c.round] }), tr('Plötzlich sind alle fit. Auch der mit dem Knie.', 'Suddenly everyone is fit. Even the one with the knee.')) },
        { label: tr('Den Fans ihr Plakat lassen', 'Let the fans keep their banner'), run: (c, x) => (supporters(c, 2), go(c, 'entlassen_nach', 0, x, { fair: false, at: [c.season, c.round] }), tr(`„${x.weeks} ${x.weeks === 1 ? 'Woche' : 'Wochen'} waren genug“, steht darauf. Zwei Rechtschreibfehler, vier Meter breit.`, `"${x.weeks} ${x.weeks === 1 ? 'week was' : 'weeks were'} enough", it says. Two spelling mistakes, four metres wide.`)) },
      ],
      ignore: (c, x) => (go(c, 'entlassen_nach', 0, x, { at: [c.season, c.round] }), tr('Du hast ihn nicht begrüßt. Er hat in deine Richtung genickt, und drei Leute haben es gesehen.', 'You did not greet him. He nodded in your direction, and three people saw it.')),
    },
    entlassen_nach: {
      turn: (c, x, late) => (scoreOf(c, x) ? 'entlassen_nach' : late || c.season !== x.at?.[0] ? 'entlassen_zurueck' : null),
      title: tr('Nach dem Abpfiff kommt er auf dich zu', 'After the final whistle he walks up to you'),
      text: (c, x) => {
        const [a, b] = scoreOf(c, x) ?? [1, 1];
        return a < b ? tr(`${x.name} hat euch mit ${b}:${a} geschlagen. Gejubelt hat er nicht. Er bleibt vor deiner Bank stehen und sagt: „Schöner Rasen. Immer noch.“`, `${x.name} has beaten you ${b}-${a}. He did not celebrate. He stops in front of your bench and says: "Nice grass. Still."`)
          : a > b ? tr(`Ihr habt ${a}:${b} gegen ${x.name} gewonnen. Er bleibt vor deiner Bank stehen und sagt: „Die Ecke habe ich denen beigebracht.“`, `You have beaten ${x.name} ${a}-${b}. He stops in front of your bench and says: "I taught them that corner."`)
            : tr(`${a}:${b}. ${x.name} bleibt vor deiner Bank stehen und sagt: „Jetzt haben wir beide nichts davon.“`, `${a}-${b}. ${x.name} stops in front of your bench and says: "Now neither of us gets anything out of it."`);
      },
      options: [
        { label: tr('Zusammen ein Bier trinken', 'Have a beer together'), run: (c, x) => (adjustMood(c, 0.02), backing(c, 1), go(c, 'entlassen_zurueck', 1.5, x, { fair: true }), tr('Ihr redet über alles, nur nicht über damals. Beim zweiten Bier dann doch.', 'You talk about everything except back then. Over the second beer you do after all.')) },
        { label: tr('Zugeben, dass es zu früh war', 'Admit that it was too soon'), run: (c, x) => (backing(c, 2), happy(c, 2), go(c, 'entlassen_zurueck', 1.5, x, { fair: true }), tr('Er schaut auf den Rasen. „Danke“, sagt er. Dein Trainer hat zugehört und schläft seitdem besser.', 'He looks at the grass. "Thank you," he says. Your manager overheard it and has been sleeping better since.')) },
        { label: tr('Gehen, der Abend ist kurz', 'Leave, the evening is short'), run: (c, x) => (go(c, x.fair ? 'entlassen_zurueck' : 'entlassen_buch', 1.5, x), tr('Du hörst noch, wie er zum Platzwart sagt: „Genau so war das damals auch.“', 'You can still hear him say to the groundsman: "That is exactly how it was back then."')) },
      ],
      ignore: (c, x) => (go(c, x.fair ? 'entlassen_zurueck' : 'entlassen_buch', 1.5, x), tr('Er hat zehn Minuten gewartet. Dann fuhr der Bus.', 'He waited for ten minutes. Then the coach left.')),
    },
    entlassen_buch: {
      title: tr('Er erzählt jetzt seine Fassung', 'He is now telling his side of it'),
      text: (c, x) => tr(`${paper(c)}, neue Serie: „Meine ${x.weeks === 1 ? 'eine Woche' : `${x.weeks} Wochen`}“. Folge eins handelt von ${x.name}, einer Taktiktafel und einem Zaun. Folge zwei handelt von dir.`, `${paper(c)}, new series: "My ${x.weeks === 1 ? 'one week' : `${x.weeks} weeks`}". Part one is about ${x.name}, a tactics board and a fence. Part two is about you.`),
      options: [
        { label: tr('Öffentlich sagen, dass er recht hat', 'Say in public that he is right'), run: (c, x) => (backing(c, 2), go(c, 'entlassen_zurueck', 1, x, { fair: true }), tr('Folge drei fällt aus. Stattdessen steht da ein Satz von ihm: „Das hätte ich nicht gedacht.“', 'Part three is cancelled. Instead there is one sentence from him: "I did not expect that."')) },
        { label: tr('Eine eigene Fassung schicken', 'Send in your own version'), run: outcome([
          { w: 5, run: (c, x) => (supporters(c, 1), note(c, x, tr(`Streit in der Zeitung mit ${x.name}, der hier nur ${x.weeks === 1 ? 'eine Woche' : `${x.weeks} Wochen`} Trainer war.`, `A row in the paper with ${x.name}, who was manager here for just ${x.weeks === 1 ? 'one week' : `${x.weeks} weeks`}.`)), tr('Deine Fassung ist kürzer und lustiger. Die Leute mögen sie. Er hört auf zu schreiben.', 'Your version is shorter and funnier. People like it. He stops writing.')) },
          { w: 5, run: (c, x) => (backing(c, -3), note(c, x, tr(`Streit in der Zeitung mit ${x.name}, der hier nur ${x.weeks === 1 ? 'eine Woche' : `${x.weeks} Wochen`} Trainer war.`, `A row in the paper with ${x.name}, who was manager here for just ${x.weeks === 1 ? 'one week' : `${x.weeks} weeks`}.`)), tr('Nun gibt es sechs Folgen statt drei. Der Höhepunkt ist deine Unterschrift.', 'Now there are six parts instead of three. The highlight is your signature.')) },
        ]) },
        { label: tr('Nicht reagieren', 'Do not react'), run: (c, x) => (backing(c, -1), note(c, x, tr(`${x.name} erzählt in der Zeitung von seiner kurzen Zeit bei uns.`, `${x.name} tells the paper about his short time with us.`)), tr('Nach Folge vier geht es um Kaninchenzucht. Man spricht trotzdem noch eine Weile davon.', 'After part four it is about rabbit breeding. People still talk about it for a while.')) },
      ],
      ignore: (c, x) => (backing(c, -2), note(c, x, tr(`${x.name} erzählt in der Zeitung von seiner kurzen Zeit bei uns.`, `${x.name} tells the paper about his short time with us.`)), tr('Alle vier Folgen hängen im Vereinsheim. Jemand hat Stellen unterstrichen.', 'All four parts are up in the clubhouse. Someone has underlined passages.')),
    },
    entlassen_zurueck: {
      turn: (c, x) => (x.fair === false ? 'entlassen_buch' : 'entlassen_zurueck'),
      title: tr('Ein bekannter Name auf dem Stapel', 'A familiar name on the pile'),
      text: (c, x) => tr(`${x.name} schreibt dir. Er hat drüben aufgehört, zwei Lehrgänge gemacht und eine Frage: „Falls ihr noch einmal jemanden sucht, der länger bleiben darf?“`, `${x.name} has written to you. He has finished over there, done two courses and has one question: "In case you ever need someone again who is allowed to stay longer?"`),
      options: [
        { label: tr('Auf die Liste für den nächsten Trainer setzen', 'Put him on the list for the next manager'), run: (c, x) => (comeback(c, x.coach), note(c, x, tr(`${x.name} würde zurückkommen. Sein Name steht ganz oben auf der Liste.`, `${x.name} would come back. His name is at the top of the list.`)), tr('Wenn du das nächste Mal einen Trainer suchst, sitzt er mit im Flur. Diesmal mit Aktentasche.', 'Next time you look for a manager, he will be sitting in the corridor too. This time with a briefcase.')) },
        { label: tr('Ihn zu den Jugendtrainern holen', 'Bring him in to work with the youth coaches'), run: (c, x) => (youth(c, 0.05), note(c, x, tr(`${x.name} kehrt zurück und schult die Jugendtrainer.`, `${x.name} returns to train the youth coaches.`)), tr('Einmal im Monat, mit der alten Tafel. Der fehlende Magnet hat sich gefunden.', 'Once a month, with the old board. The missing magnet has turned up.')) },
        { label: tr('Freundlich absagen', 'Politely decline'), run: (c, x) => (backing(c, 1), note(c, x, tr(`${x.name} und wir gehen im Guten auseinander.`, `${x.name} and we part on good terms.`)), tr('Er schreibt zurück: „Wenigstens hat diesmal jemand geantwortet.“', 'He writes back: "At least someone replied this time."')) },
      ],
      ignore: (c, x) => (backing(c, -1), note(c, x, tr(`${x.name} bot seine Rückkehr an und bekam keine Antwort.`, `${x.name} offered to return and got no reply.`)), tr('Der Brief lag unter der Getränkeabrechnung. Er hat inzwischen woanders zugesagt.', 'The letter was under the drinks invoice. He has since accepted another offer.')),
    },
  }),

  // 3 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Das Grundstück am Bach', 'The plot by the brook'), { area: 'platz', from: 2, to: 9, cause: hasGround, cast: (c, rng) => someone(c, rng, 40, 58) }, {
    bach: {
      title: tr('Jemand will die Wiese am Bach', 'Someone wants the meadow by the brook'),
      text: (c, x) => tr(`Neben dem Platz liegt eine Wiese, die der Verein seit Jahrzehnten nutzt und mäht. ${x.name} plant Reihenhäuser und bietet Geld, wenn ihr auf das Nutzungsrecht verzichtet.`, `Next to the pitch there is a meadow the club has used and mown for decades. ${x.name} is planning terraced houses and offers money if you give up your right to use it.`),
      options: [
        { label: tr('Verkaufen', 'Sell'), run: (c, x) => (earn(c, tr('Ablöse für die Wiese am Bach', 'Payment for the meadow by the brook'), 'bachwiese'), backing(c, 1), note(c, x, tr('Der Verein gibt die Wiese am Bach ab. Dort wird gebaut.', 'The club gives up the meadow by the brook. Houses will be built there.')), go(c, 'bach_haeuser', 1.5, x), tr('Der Notar liest vor, draußen mäht jemand die Wiese ein letztes Mal. Ordentlich, in Bahnen.', 'The notary reads it out, and outside someone mows the meadow one last time. Neatly, in stripes.')) },
        { label: tr('Verkaufen, aber mit Lärmklausel im Vertrag', 'Sell, but with a noise clause in the contract'), run: (c, x) => (earn(c, tr('Ablöse für die Wiese am Bach', 'Payment for the meadow by the brook'), 'bachwieseKlausel'), note(c, x, tr('Der Verein gibt die Wiese am Bach ab, mit Lärmklausel.', 'The club gives up the meadow by the brook, with a noise clause.')), go(c, 'bach_haeuser', 1.5, x, { clause: true }), tr('„Wer hier einzieht, weiß, dass hier Fußball gespielt wird.“ Paragraf 9. Es gibt dafür etwas weniger.', '"Whoever moves in knows that football is played here." Clause 9. You get a little less for it.')) },
        { label: tr('Behalten', 'Keep it'), run: (c, x) => (backing(c, 1), supporters(c, 1), go(c, 'bach_plan', 1, x), tr(`${x.name} schaut auf die Wiese und dann auf dich. „Da ist doch nichts.“ – „Eben.“`, `${x.name} looks at the meadow and then at you. "But there is nothing there." – "Exactly."`)) },
      ],
      ignore: (c, x) => (go(c, 'bach_plan', 1, x), tr('Die Frist ist vorbei. Die Wiese hat davon nichts gemerkt.', 'The deadline has passed. The meadow did not notice.')),
    },
    bach_haeuser: {
      title: tr('Am Bach gehen die Lichter an', 'The lights go on by the brook'),
      text: () => tr('Zwölf Reihenhäuser stehen jetzt, wo die Wiese war. Alle Terrassen zeigen zum Platz. Die ersten Kartons werden ausgepackt, auf einem steht „Ruheraum“.', 'Twelve terraced houses now stand where the meadow was. All the patios face the pitch. The first boxes are being unpacked, and one says "quiet room".'),
      options: [
        { label: tr('Alle zum Heimspiel einladen, Getränke frei', 'Invite everyone to a home game, free drinks'), cost: 'runde', run: (c, x) => (neighbors(c, 1), supporters(c, 1), go(c, 'bach_klage', 1, x, { friends: true }), tr('Neun von zwölf Haustüren kommen mit. Ein Vater fragt, ab wann man Kinder anmelden kann.', 'Nine of the twelve households come along. A father asks from what age children can join.')) },
        { label: tr('Eine Hecke und eine Lärmschutzwand setzen', 'Put up a hedge and a noise barrier'), cost: 'laermschutz', run: (c, x) => (neighbors(c, 2), ground(c, 0.02), go(c, 'bach_klage', 1.5, x, { wall: true }), tr('Die Wand schluckt die Trillerpfeife, aber nicht den Torwart.', 'The barrier swallows the whistle, but not the goalkeeper.')) },
        { label: tr('Nichts tun: Sie wussten, wo sie hinziehen', 'Do nothing: they knew where they were moving'), run: (c, x) => (go(c, 'bach_klage', 1, x), tr('Am Sonntag zählt jemand auf dem Balkon mit. Keine Tore. Pfiffe.', 'On Sunday someone on a balcony is counting along. Not goals. Whistles.')) },
      ],
      ignore: (c, x) => (neighbors(c, -1), go(c, 'bach_klage', 1, x), tr('Der erste Zettel hing nach vier Tagen am Vereinsheim. Er begann mit „Liebe Sportfreunde“.', 'The first note was on the clubhouse after four days. It began with "Dear sports enthusiasts".')),
    },
    bach_klage: {
      title: tr('Post vom Anwalt aus Haus Nummer 7', 'A solicitor\'s letter from number 7'),
      text: (c, x) => tr(`Die Siedlung am Bach will Ruhe am Sonntag vor 15 Uhr. Vier Seiten, mit Messwerten. ${x.clause ? 'Im Kaufvertrag steht eure Lärmklausel.' : 'Im Vertrag von damals steht zum Lärm nichts.'}`, `The estate by the brook wants peace on Sundays before 3 pm. Four pages, with measurements. ${x.clause ? 'Your noise clause is in the contract.' : 'The contract from back then says nothing about noise.'}`),
      options: [
        { label: tr('Die Jugendspiele auf den Samstag legen', 'Move the youth games to Saturday'), run: (c, x) => (neighbors(c, 2), youth(c, -0.02), go(c, 'bach_wasser', 2.5, x, { peace: true }), tr('Ein Kompromiss mit Kuchen. Der Kuchen kommt aus Haus Nummer 7.', 'A compromise with cake. The cake is from number 7.')) },
        { label: tr('Vor Gericht gehen', 'Go to court'), run: outcome([
          { w: (c, x) => (x.clause ? 8 : 3), run: (c, x) => (backing(c, 4), neighbors(c, -1), go(c, 'bach_wasser', 2.5, x), tr(x.clause ? 'Die Richterin liest Paragraf 9 vor. Es dauert elf Minuten, mit Begrüßung.' : 'Die Richterin hat früher selbst gespielt. Linksaußen.', x.clause ? 'The judge reads out clause 9. It takes eleven minutes, greetings included.' : 'The judge used to play herself. Left wing.')) },
          { w: (c, x) => (x.clause ? 2 : 6), run: (c, x) => (pay(c, tr('Gerichtskosten Lärmklage', 'Court costs, noise complaint'), 'sportgericht'), backing(c, -3), neighbors(c, -1), youth(c, -0.02), go(c, 'bach_wasser', 2.5, x), tr('Verloren. Sonntags vor 15 Uhr wird jetzt leise gejubelt. Es sieht sehr seltsam aus.', 'You lose. Before 3 pm on Sundays people now cheer quietly. It looks very strange.')) },
        ]) },
        { label: tr('Die Siedlung zum Turnier herausfordern', 'Challenge the estate to a tournament'), run: outcome([
          { w: (c, x) => (x.friends || x.wall ? 8 : 5), run: (c, x) => (neighbors(c, 2), supporters(c, 1), go(c, 'bach_wasser', 2.5, x, { peace: true }), tr('Bachseite gegen Platzseite, 6:5. Der Anwalt hält drei Elfmeter und zieht danach die Klage zurück.', 'Brook side against pitch side, 6-5. The solicitor saves three penalties and then withdraws the complaint.')) },
          { w: 3, run: (c, x) => (neighbors(c, -1), go(c, 'bach_wasser', 2.5, x), tr('Zwei Leute kommen. Beide messen die Lautstärke.', 'Two people turn up. Both are measuring the volume.')) },
        ]) },
      ],
      ignore: (c, x) => (neighbors(c, -2), backing(c, -2), go(c, 'bach_wasser', 2.5, x), tr('Es gibt jetzt eine Auflage: kein Megafon, keine Hupe, kein „Uwe“. Gemeint ist der Vorsänger.', 'There is now an order: no megaphone, no horn, no "Uwe". That means the man who starts the songs.')),
    },
    bach_plan: {
      title: tr('Die Wiese am Bach ist noch da', 'The meadow by the brook is still there'),
      text: () => tr('Damals habt ihr nicht verkauft. Seitdem wächst dort Gras, und zwar hoch. Der Jugendleiter hat es abgeschritten: Es passt genau ein kleines Spielfeld darauf.', 'Back then you did not sell. Since then grass has been growing there, and quite tall. The youth officer has paced it out: exactly one small pitch would fit.'),
      options: [
        { label: tr('In Eigenleistung bauen, mit allen Eltern', 'Build it yourselves, with all the parents'), run: outcome([
          { w: 6, run: (c, x) => (youth(c, 0.03), supporters(c, 1), go(c, 'bach_platz', 1, x), tr('Siebzehn Schubkarren, zwei Bagger, ein Hexenschuss. Nach fünf Samstagen ist die Fläche eben.', 'Seventeen wheelbarrows, two diggers, one bad back. After five Saturdays the ground is level.')) },
          { w: 4, run: (c, x) => (adjustMood(c, -0.02), go(c, 'bach_platz', 1.5, x), tr('Nach dem zweiten Samstag kommen noch vier. Es dauert, aber es wird.', 'After the second Saturday only four still turn up. It takes time, but it gets there.')) },
        ]) },
        { label: tr('Eine Firma beauftragen', 'Hire a contractor'), cost: 'jugendplatz', run: (c, x) => (youth(c, 0.04), go(c, 'bach_platz', 0.5, x), tr('Drei Männer, eine Woche, ein Laser. Der Platzwart darf einmal durchschauen.', 'Three men, one week, one laser. The groundsman is allowed one look through it.')) },
        { label: tr('Der Gemeinde als Blühwiese überlassen', 'Leave it to the council as a wildflower meadow'), run: (c, x) => (neighbors(c, 2), backing(c, 1), go(c, 'bach_wasser', 3, x, { bloom: true }), tr('Es gibt ein Schild, eine Bank und sehr viele Hummeln. Der Linksaußen ist allergisch.', 'There is a sign, a bench and a great many bumblebees. The left winger is allergic.')) },
      ],
      ignore: (c, x) => (go(c, 'bach_wasser', 3, x, { bloom: true }), tr('Die Wiese wächst weiter. Zwei Bälle und ein Torwarthandschuh gelten als verschollen.', 'The meadow keeps growing. Two balls and a goalkeeper glove are missing, presumed lost.')),
    },
    bach_platz: {
      title: tr('Der kleine Platz am Bach ist fertig', 'The small pitch by the brook is finished'),
      text: () => tr('Wo einmal Reihenhäuser stehen sollten, liegt jetzt ein Spielfeld für die Kleinen. Zur Eröffnung fehlt nur noch ein Name auf dem Schild.', 'Where terraced houses were once meant to stand there is now a pitch for the little ones. All that is missing for the opening is a name on the sign.'),
      options: [
        { label: tr('Die Kinder entscheiden lassen', 'Let the children decide'), run: (c, x) => (youth(c, 0.05), adjustMood(c, 0.03), note(c, x, tr('Der kleine Platz am Bach wird eröffnet. Die Kinder nennen ihn „Das Maracanichts“.', 'The small pitch by the brook opens. The children call it "The Maracanada".')), go(c, 'bach_wasser', 2.5, x, { pitch: true }), tr('„Das Maracanichts.“ 31 zu 4 Stimmen. Der Malermeister fragt zweimal nach.', '"The Maracanada." By 31 votes to 4. The sign painter asks twice.')) },
        { label: tr('Nach den Helfern benennen', 'Name it after the helpers'), run: (c, x) => (backing(c, 3), youth(c, 0.03), note(c, x, tr('Der kleine Platz am Bach wird eröffnet. Auf dem Schild stehen alle Helfer.', 'The small pitch by the brook opens. All the helpers are on the sign.')), go(c, 'bach_wasser', 2.5, x, { pitch: true }), tr('Es stehen 23 Namen darauf. Das Schild ist größer als das Tor.', 'There are 23 names on it. The sign is bigger than the goal.')) },
        { label: tr('Ein Sponsorenschild verkaufen', 'Sell it to a sponsor'), run: (c, x) => (earn(c, tr('Namensschild Jugendplatz', 'Name board, youth pitch'), 'spenden'), youth(c, 0.03), note(c, x, tr('Der kleine Platz am Bach wird eröffnet, mit Sponsorenschild.', 'The small pitch by the brook opens, with a sponsor\'s board.')), go(c, 'bach_wasser', 2.5, x, { pitch: true }), tr('Die Kinder spielen jetzt im „Fliesen-Park“. Sie sagen trotzdem „am Bach“.', 'The children now play in "Tile Park". They still say "by the brook".')) },
      ],
      ignore: (c, x) => (youth(c, 0.02), go(c, 'bach_wasser', 2.5, x, { pitch: true }), tr('Das Schild blieb leer. Inzwischen steht mit Filzstift „Tor 2“ darauf.', 'The sign stayed blank. By now someone has written "Goal 2" on it in felt pen.')),
    },
    bach_wasser: {
      title: tr('Der Bach steht höher als sonst', 'The brook is higher than usual'),
      text: (c, x) => (x.pitch || x.bloom
        ? tr('Drei Tage Regen. Der Bach ist über das Ufer getreten und steht auf der Wiese, die ihr nicht verkauft habt. Genau dort wären jetzt zwölf Wohnzimmer.', 'Three days of rain. The brook has burst its banks and is standing on the meadow you did not sell. Exactly there, there would now be twelve living rooms.')
        : tr('Drei Tage Regen. In der Siedlung, die auf eurer alten Wiese steht, laufen die Keller voll. Haus Nummer 7 ruft an. Zum ersten Mal ohne Anwalt.', 'Three days of rain. On the estate that stands on your old meadow the cellars are filling up. Number 7 is on the phone. For the first time without a solicitor.')),
      options: [
        { label: tr('Mit der ganzen Mannschaft Sandsäcke schleppen', 'Haul sandbags with the whole team'), run: (c, x) => (neighbors(c, 3), backing(c, 3), adjustMood(c, 0.03), team(c, -0.01), note(c, x, tr('Hochwasser am Bach: Die ganze Mannschaft schleppt Sandsäcke.', 'Flood at the brook: the whole team hauls sandbags.')), tr('Bis vier Uhr früh, in Fußballschuhen. Am Sonntag steht an jedem Gartenzaun in der Straße ein Klappstuhl, mit Blick zum Platz.', 'Until four in the morning, in football boots. On Sunday there is a folding chair at every garden fence in the street, facing the pitch.')) },
        { label: tr('Das Vereinsheim als Lager öffnen', 'Open the clubhouse as a shelter'), run: (c, x) => (neighbors(c, 2), supporters(c, 2), note(c, x, tr('Hochwasser am Bach: Das Vereinsheim wird zum Lager.', 'Flood at the brook: the clubhouse becomes a shelter.')), tr('Elf Leute, vier Hunde, eine Modelleisenbahn. Drei bleiben dem Verein erhalten, die Eisenbahn auch.', 'Eleven people, four dogs, one model railway. Three of them stay with the club, and so does the railway.')) },
        { label: tr('Die eigenen Pumpen für den Platz behalten', 'Keep your own pumps for the pitch'), run: (c, x) => (ground(c, 0.06), neighbors(c, -2), note(c, x, tr('Hochwasser am Bach: Der Platz bleibt trocken.', 'Flood at the brook: the pitch stays dry.')), tr('Der Rasen ist am Samstag bespielbar. In der Straße hat man das bemerkt.', 'The pitch is playable on Saturday. The street has noticed.')) },
      ],
      ignore: (c, x) => (ground(c, -0.05), neighbors(c, -1), note(c, x, tr('Hochwasser am Bach. Der Verein blieb still.', 'Flood at the brook. The club kept quiet.')), tr('Am Montag ist das Wasser weg, und mit ihm die Eckfahne, der Mülleimer und einiges Ansehen.', 'On Monday the water has gone, and with it the corner flag, the bin and some of your good name.')),
    },
  }),

  // 4 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Der Name an der Tribüne', 'The name on the stand'), { area: 'nachbarn', from: 2, to: 9, cast: (c, rng) => someone(c, rng, 55, 66) }, {
    name: {
      title: tr('Eine Spende mit einer kleinen Bitte', 'A donation with a small request'),
      text: (c, x) => tr(`${x.name}, Haustüren und Fenster, hat früher hier in der Zweiten gespielt. Er möchte etwas zurückgeben, sehr viel sogar. Nur ein Schild hätte er gern, über den Sitzen, mit seinem Namen.`, `${x.name}, doors and windows, used to play for the reserves here. He wants to give something back, a great deal in fact. He would just like a sign above the seats with his name on it.`),
      options: [
        { label: tr('Annehmen, das Schild kommt hin', 'Accept, the sign goes up'), run: (c, x) => (earn(c, tr(`Spende ${x.name}`, `Donation ${x.name}`), 'stifter'), backing(c, -1), note(c, x, tr(`Die Tribüne heißt jetzt nach ${x.name}.`, `The stand is now named after ${x.name}.`)), go(c, 'name_wunsch', 1.5, x, { sign: true }), tr('Die Buchstaben sind aus Fensterrahmen. Bei Abendsonne blenden sie den Torwart.', 'The letters are made of window frames. In the evening sun they dazzle the goalkeeper.')) },
        { label: tr('Das Geld ja, das Schild nein', 'Yes to the money, no to the sign'), run: outcome([
          { w: 6, run: (c, x) => (earn(c, tr(`Spende ${x.name}`, `Donation ${x.name}`), 'stifterHalb'), backing(c, 2), go(c, 'name_wunsch', 1.5, x), tr('Er schluckt und gibt die Hälfte. „Dann eben nur mit Herz.“', 'He swallows hard and gives half. "From the heart alone, then."')) },
          { w: 4, run: (c, x) => (backing(c, 2), go(c, 'name_woanders', 2, x), tr('„Ohne Schild“, sagt er, „ist es ja nur Geld.“ Er nimmt den Scheck wieder mit.', '"Without the sign," he says, "it is only money." He takes the cheque back with him.')) },
        ]) },
        { label: tr('Ablehnen', 'Decline'), run: (c, x) => (supporters(c, 2), go(c, 'name_woanders', 2, x), tr('Die Alten Herren klatschen. Der Kassenwart klatscht auch, aber mit feuchten Augen.', 'The old boys applaud. So does the treasurer, but with moist eyes.')) },
      ],
      ignore: (c, x) => (go(c, 'name_woanders', 2, x), tr('Er hat eine Woche auf einen Anruf gewartet. Der Nachbarverein hat nach einer Stunde angerufen.', 'He waited a week for a call. The club next door rang after an hour.')),
    },
    name_wunsch: {
      title: tr('Der Stifter hat noch einen Wunsch', 'The benefactor has one more wish'),
      text: (c, x) => tr(`${x.name} kommt zu jedem Heimspiel. Jetzt fragt er, ob die Bratwurst nicht „Der ${last(x)}“ heißen könnte. Er hat schon Servietten gedruckt.`, `${x.name} comes to every home game. Now he asks whether the sausage could not be called "The ${last(x)}". He has already had napkins printed.`),
      options: [
        { label: tr('Die Wurst umbenennen', 'Rename the sausage'), run: (c, x) => (adjustMood(c, -0.02), earn(c, tr(`Spende ${x.name}`, `Donation ${x.name}`), 'spenden'), go(c, 'name_gerede', 2, x, { near: true }), tr(`„Einen ${last(x)} mit Senf.“ Nach drei Spielen sagt es jeder, auch der Gegner.`, `"One ${last(x)} with mustard." After three games everyone says it, even the opponents.`)) },
        { label: tr('Ihm stattdessen eine Ehrenkarte geben', 'Give him an honorary ticket instead'), run: (c, x) => (backing(c, 1), go(c, 'name_gerede', 2, x, { near: true }), tr('Er trägt sie an einem Band um den Hals. Auch beim Einkaufen.', 'He wears it on a ribbon round his neck. To the shops as well.')) },
        { label: tr('Nein sagen: Die Wurst ist heilig', 'Say no: the sausage is sacred'), run: (c, x) => (supporters(c, 1), go(c, 'name_gerede', 2, x), tr('Applaus am Grill. Er lacht mit, eine Sekunde zu spät.', 'Applause at the grill. He laughs along, one second too late.')) },
      ],
      ignore: (c, x) => (go(c, 'name_gerede', 2, x), tr('Die Servietten liegen jetzt auf jedem Tisch. Niemand hat Ja gesagt, niemand hat Nein gesagt.', 'The napkins are now on every table. Nobody said yes, nobody said no.')),
    },
    name_gerede: {
      title: tr('Man hört etwas über seine Firma', 'There is talk about his company'),
      text: (c, x) => tr(`Zwei Monteure von ${x.name} saßen im Vereinsheim und warteten auf ihren Lohn. Seit dem Frühjahr, sagen sie. Er selbst saß wie immer auf seinem Platz und grüßte alle.`, `Two of ${x.name}'s fitters were sitting in the clubhouse, waiting for their wages. Since spring, they say. He himself was in his usual seat, greeting everyone.`),
      options: [
        { label: tr('Ihn unter vier Augen fragen', 'Ask him in private'), run: outcome([
          { w: 5, run: (c, x) => (backing(c, 1), go(c, 'name_erbe', 1.5, x), tr('Ein Großkunde hat nicht gezahlt. Er hat dafür sein Boot verkauft. Die Monteure haben ihr Geld am Freitag.', 'A major client had not paid. He has sold his boat to cover it. The fitters have their money on Friday.')) },
          { w: 5, run: (c, x) => (go(c, 'name_pleite', 1, x, { knew: true }), tr('Er redet lange über Fenster. Dann sagt er: „Es wird eng.“ Du weißt es jetzt vor allen anderen.', 'He talks about windows for a long time. Then he says: "It is getting tight." You are the first to know.')) },
        ]) },
        { label: tr('Den Monteuren ein Essen ausgeben', 'Buy the fitters a meal'), cost: 'runde', run: outcome([
          { w: 5, run: (c, x) => (supporters(c, 2), go(c, 'name_erbe', 1.5, x), tr('Er hört davon, wird rot und zahlt am nächsten Tag alle aus. Er hatte es nicht kommen sehen wollen.', 'He hears about it, blushes and pays everyone the next day. He had not wanted to see it coming.')) },
          { w: 5, run: (c, x) => (supporters(c, 2), go(c, 'name_pleite', 1, x), tr('Sie essen für vier und erzählen für sechs. Es klingt nicht gut.', 'They eat for four and talk for six. It does not sound good.')) },
        ]) },
        { label: tr('Weghören, es ist nicht deine Firma', 'Look away, it is not your company'), run: (c, x) => (go(c, 'name_pleite', 1, x), tr('Nicht deine Firma. Aber euer Schild.', 'Not your company. But your sign.')) },
      ],
      ignore: (c, x) => (backing(c, -1), go(c, 'name_pleite', 1, x), tr('Es wird weiter geredet. Nur leiser, wenn du hereinkommst.', 'The talk goes on. It just gets quieter when you come in.')),
    },
    name_pleite: {
      title: tr('Die Firma des Stifters ist pleite', 'The benefactor\'s company has gone bust'),
      text: (c, x) => tr(`${paper(c)}: „Türen zu bei ${last(x)}.“ Achtzehn Leute ohne Arbeit, drei davon spielen bei euch. ${x.sign ? 'Über der Tribüne hängt noch sein Name.' : 'Auf den Servietten steht noch sein Name.'}`, `${paper(c)}: "Doors close at ${last(x)}." Eighteen people out of work, three of them play for you. ${x.sign ? 'His name is still up above the stand.' : 'His name is still on the napkins.'}`),
      options: [
        { label: tr('Ein Benefizspiel für die Achtzehn machen', 'Hold a benefit match for the eighteen'), run: (c, x) => (backing(c, x.knew ? 5 : 3), supporters(c, 2), adjustMood(c, 0.03), note(c, x, tr(`Die Firma von ${x.name} ist pleite. Der Verein spielt für die Mitarbeiter.`, `${x.name}'s company has gone bust. The club plays for the workers.`)), tr(`Alte Herren gegen Fensterbauer, 4:4. ${last(x)} steht am Einlass und reißt Karten ab. Niemand sagt etwas, viele geben ihm die Hand.`, `Old boys against window fitters, 4-4. ${last(x)} is at the gate tearing tickets. Nobody says anything, and many shake his hand.`)) },
        { label: tr('Das Geld zurückgeben, für die Löhne', 'Give the money back, for the wages'), cost: 'stifterHalb', run: (c, x) => (backing(c, 5), supporters(c, 2), note(c, x, tr(`Der Verein gibt die Spende von ${x.name} zurück. Davon werden Löhne bezahlt.`, `The club returns ${x.name}'s donation. It is used to pay wages.`)), tr('Niemand hat es verlangt. Am Montag liegt vor deiner Tür ein Fenster, mit Schleife.', 'Nobody asked you to. On Monday there is a window outside your door, with a ribbon on it.')) },
        { label: tr('Den Namen still verschwinden lassen', 'Quietly make the name disappear'), run: (c, x) => (backing(c, x.sign ? -2 : -1), note(c, x, tr(`Die Firma von ${x.name} ist pleite. Sein Name verschwindet über Nacht.`, `${x.name}'s company has gone bust. His name disappears overnight.`)), tr('Über Nacht ist er weg. An der Wand sieht man die Buchstaben noch, heller als der Rest.', 'Overnight it is gone. You can still read the letters on the wall, lighter than the rest.')) },
      ],
      ignore: (c, x) => (backing(c, -3), note(c, x, tr(`Die Firma von ${x.name} ist pleite. Der Verein sagt nichts dazu.`, `${x.name}'s company has gone bust. The club has no comment.`)), tr('Jemand hat ein Laken über den Namen gehängt. Es flattert, bei jedem Angriff.', 'Someone has hung a sheet over the name. It flaps with every attack.')),
    },
    name_erbe: {
      title: tr('Der Stifter verabschiedet sich', 'The benefactor says goodbye'),
      text: (c, x) => tr(`${x.name} hat die Firma an seine Leute übergeben und zieht ans Meer. Vorher möchte er noch einmal spenden. Diesmal, sagt er, ohne Bitte. Nur eine Frage: wofür?`, `${x.name} has handed the company over to his staff and is moving to the seaside. Before that he wants to donate once more. This time, he says, without a request. Just a question: for what?`),
      options: [
        { label: tr('Für die Kinder, die sich den Beitrag nicht leisten können', 'For the children who cannot afford the fee'), run: (c, x) => (youth(c, 0.06), backing(c, 2), note(c, x, tr(`${x.name} stiftet zum Abschied einen Topf für Kinder ohne Geld.`, `As a farewell, ${x.name} sets up a fund for children without money.`)), tr('Ein Topf, aus dem niemand namentlich nimmt. Er fragt nicht einmal, ob er nach ihm heißt.', 'A fund nobody is named for drawing on. He does not even ask whether it is named after him.')) },
        { label: tr('Für die Kasse: Es regnet durchs Dach', 'For the till: the roof is leaking'), run: (c, x) => (earn(c, tr(`Spende ${x.name}`, `Donation ${x.name}`), 'stifter'), note(c, x, tr(`${x.name} spendet zum Abschied noch einmal.`, `${x.name} makes one last donation.`)), tr('Er schaut nach oben. „Türen hätte ich dagehabt.“', 'He looks up. "Doors I could have done."')) },
        { label: tr('Für ein Fest, zu dem alle kommen', 'For a party everyone comes to'), run: (c, x) => (adjustMood(c, 0.05), supporters(c, 3), neighbors(c, 1), note(c, x, tr(`Abschiedsfest für ${x.name}. Der halbe Ort war da.`, `Farewell party for ${x.name}. Half the town came.`)), tr('Der halbe Ort, zwei Kapellen, eine Wurst mit seinem Namen. Er hat geweint, sagt aber, es sei der Senf gewesen.', 'Half the town, two bands, one sausage with his name on it. He cried, but says it was the mustard.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), note(c, x, tr(`${x.name} zieht ans Meer. Verabschiedet hat ihn niemand.`, `${x.name} moves to the seaside. Nobody said goodbye.`)), tr('Er ist gefahren, ohne dass jemand geantwortet hat. Aus dem Norden kam eine Postkarte: „Hier ist die Luft besser.“', 'He left without anyone having answered. A postcard came from the coast: "The air is better here."')),
    },
    name_woanders: {
      title: tr('Sein Name hängt jetzt beim Nachbarn', 'His name is now up next door'),
      text: (c, x) => tr(`Die neue Tribüne beim Nachbarverein heißt nach ${x.name}. Ihr wolltet sein Schild damals nicht. Zur Eröffnung hat er dir eine Karte geschickt, Reihe eins.`, `The new stand at the club next door is named after ${x.name}. You did not want his sign back then. He has sent you a ticket for the opening, row one.`),
      options: [
        { label: tr('Hingehen und klatschen', 'Go along and applaud'), run: (c, x) => (neighbors(c, 1), backing(c, 1), note(c, x, tr(`${x.name} eröffnet seine Tribüne beim Nachbarn. Unser Präsident klatscht mit.`, `${x.name} opens his stand next door. Our president joins in the applause.`)), tr('Das Dach ist undicht, genau über Reihe eins. Ihr lacht beide.', 'The roof leaks, right above row one. You both laugh.')) },
        { label: tr('Einen Satz für die Zeitung vorbereiten', 'Prepare a line for the paper'), run: (c, x) => (supporters(c, 2), note(c, x, tr(`Die Tribüne von ${x.name} steht beim Nachbarn. „Bei uns heißt sie Tribüne“, sagt der Präsident.`, `${x.name}'s stand is next door. "Ours is called the stand," says the president.`)), tr('„Bei uns heißt die Tribüne Tribüne.“ Es gibt jetzt T-Shirts mit dem Satz.', '"Our stand is called the stand." There are now T-shirts with that line on them.')) },
        { label: tr('Die Karte verlosen', 'Raffle the ticket'), run: (c, x) => (earn(c, tr('Tombola', 'Raffle'), 'tombola'), note(c, x, tr(`${x.name} hat jetzt eine Tribüne, beim Nachbarn.`, `${x.name} now has a stand, next door.`)), tr('Der Erlös reicht für ein halbes Tornetz. Gewonnen hat der Kassenwart, und er geht wirklich hin.', 'The proceeds cover half a goal net. The treasurer won it, and he actually goes.')) },
      ],
      ignore: (c, x) => (neighbors(c, -1), note(c, x, tr(`${x.name} hat jetzt eine Tribüne, beim Nachbarn.`, `${x.name} now has a stand, next door.`)), tr('Platz eins in Reihe eins blieb leer. Man hat ihn fotografiert.', 'Seat one in row one stayed empty. Somebody took a photo of it.')),
    },
  }),

  ...moreChains(),
});

// Hat der Nachwuchs einen eigenen Platz?
const kidsPitch = (c, x) => !!x?.built || hasFacility(c, 'trainingsplatz') || hasFacility(c, 'kunstrasen');
// Wer im Streit geht, kann bei der nächsten Wahl antreten (election.js grievances), und ein gebrochenes Wort ist dort ein Anlass.
const gone = (c, x) => cabinetOn(c) && (assembly(c).gone ??= []).push({ id: 'kasse', who: x.who, name: x.name, age: ageOf(c, x), origin: x.origin, wants: 'geld', manner: 'still', why: 'ruecktritt', season: c.season });
const broke = (c, x) => breakWord(c, 'eltern', tr(`Eigener Platz für die Kinder, Saison ${x.by}`, `A pitch of their own for the kids, season ${x.by}`));
// Die Theke: Ist noch niemand eingetragen, übernimmt er wirklich (finances.js, pub.js). Eingetragene Spieler bleiben, was sie sind.
const pour = (c, x) => ((c.staff ??= {}).wirt ??= { idx: null, name: x.name });
const handOver = (c, x) => c.staff?.wirt?.name === x.name && c.staff.wirt.idx == null && (c.staff.wirt = { idx: null, name: `${DAUGHTERS[(c.seed ?? 0) % DAUGHTERS.length]} ${last(x)}` });
const brotherly = (c, i) => i !== c.coach?.idx && playerOf(c, i).age >= 18 && playerOf(c, i).age <= 28;
// Worum es bei der Unterschriftenliste geht, und ob sich das erledigt hat.
const ANGER = {
  fee: { on: (c) => feeDelta(c) > 0, camp: 'altherren', what: tr('gegen den höheren Beitrag', 'against the higher fee'), over: tr('Der Beitrag ist wieder normal. Die Liste hängt noch, aber jemand schreibt jetzt Getränke darauf.', 'The fee is back to normal. The list is still up, but someone is using it to order drinks.') },
  price: { on: (c) => ticketsOn(c) && priceRatio(c) > 1.15, camp: 'fans', what: tr('gegen die Eintrittspreise', 'against the ticket prices'), over: tr('Die Eintrittspreise sind wieder unten. Aus der Liste hat jemand einen Papierflieger gefaltet.', 'Ticket prices are back down. Somebody has folded the list into a paper plane.') },
  coach: { on: (c) => c.legacy?.hiredLog?.at(-1)?.why === 'fired' && c.season - c.legacy.hiredLog.at(-1).to <= 1, camp: 'mannschaft', what: tr('gegen die Entlassung des Trainers', 'against the manager\'s sacking') },
};
const angry = (c) => Object.keys(ANGER).find((k) => ANGER[k].on(c));

const moreChains = () => ({
  // 5 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Der stille Kassenprüfer', 'The quiet auditor'), { area: 'verband', cast: (c, rng) => someone(c, rng, 48, 60) }, {
    pruefer: {
      title: tr('Der neue Kassenprüfer fragt nach Beleg 47', 'The new auditor is asking about receipt 47'),
      text: (c, x) => tr(`${x.name} prüft seit diesem Jahr die Kasse. Er sagt wenig. Auf dem Tisch liegt ein Zettel: „Beleg 47 fehlt. Beleg 48 ist ein Bierdeckel. Gruß.“`, `${x.name} has been auditing the accounts since this year. He does not say much. There is a note on the table: "Receipt 47 missing. Receipt 48 is a beer mat. Regards."`),
      options: [
        { label: tr('Ihm alle Ordner geben und einen Schlüssel dazu', 'Give him all the folders, and a key'), run: (c, x) => (backing(c, 2), go(c, 'pruefer_fehler', 1.5, x, { open: true }), tr('Er kommt jetzt jeden Mittwoch. Man hört nur den Locher.', 'He comes every Wednesday now. All you can hear is the hole punch.')) },
        { label: tr('Ein Kassenprogramm kaufen', 'Buy accounting software'), cost: 'kassenprogramm', run: (c, x) => (backing(c, 1), go(c, 'pruefer_fehler', 1.5, x, { open: true, tidy: true }), tr('Der Bierdeckel ist jetzt eingescannt. Er hat die Nummer 48 behalten.', 'The beer mat has been scanned. It has kept the number 48.')) },
        { label: tr('Abwinken: Bisher hat es immer gepasst', 'Wave it away: it has always added up so far'), run: (c, x) => (go(c, 'pruefer_fehler', 1.5, x, { open: false }), tr('Er nickt und schreibt sich auch das auf.', 'He nods and writes that down too.')) },
      ],
      ignore: (c, x) => (backing(c, -1), go(c, 'pruefer_fehler', 1.5, x, { open: false }), tr('Der Zettel liegt noch da. Darunter liegt jetzt ein zweiter.', 'The note is still there. There is a second one underneath it now.')),
    },
    pruefer_fehler: {
      title: tr('Er hat einen Fehler gefunden, und es ist deiner', 'He has found a mistake, and it is yours'),
      text: (c, x) => (x.open
        ? tr(`${x.name} macht die Tür hinter sich zu. Eine Rechnung wurde zweimal bezahlt, mit deiner Unterschrift. Aufgefallen ist es bisher nur ihm.`, `${x.name} closes the door behind him. One bill was paid twice, with your signature. So far only he has noticed.`)
        : tr(`${x.name} hat einen Brief geschrieben, mit Kopie an alle im Präsidium. Eine Rechnung wurde zweimal bezahlt, mit deiner Unterschrift.`, `${x.name} has written a letter, copied to everyone on the committee. One bill was paid twice, with your signature.`)),
      options: [
        { label: tr('Es selbst vor allen Mitgliedern sagen', 'Tell all the members yourself'), run: (c, x) => (backing(c, x.open ? 3 : 1), go(c, 'pruefer_dank', 1.5, x), tr('Erst ist es still, dann klatscht einer. Es ist der Kassenprüfer.', 'First there is silence, then one man claps. It is the auditor.')) },
        { label: tr('Den Betrag still ausgleichen', 'Quietly make up the amount'), cost: 'steuerKlein', run: (c, x) => (go(c, 'pruefer_dank', 1.5, x), tr('Er bucht es ein und sagt: „Jetzt stimmt es.“ Mehr wird er dazu nie sagen.', 'He enters it and says: "Now it adds up." He will never say more about it than that.')) },
        { label: tr('Ihn bitten, es für sich zu behalten', 'Ask him to keep it to himself'), run: (c, x) => (backing(c, x.open ? 0 : -2), go(c, 'pruefer_geht', 1, x), tr('Er schaut lange auf den Ordner. „Das kann ich nicht verbuchen“, sagt er.', 'He looks at the folder for a long time. "I have no column for that," he says.')) },
      ],
      ignore: (c, x) => (backing(c, -3), go(c, 'pruefer_geht', 1, x), tr('In seinem Bericht steht jetzt ein Satz mit deinem Namen und einem Ausrufezeichen. Es ist sein erstes.', 'His report now has a sentence with your name and an exclamation mark in it. It is his first.')),
    },
    pruefer_dank: {
      title: tr('Er hat Geld gefunden', 'He has found some money'),
      text: (c, x) => tr(`${x.name} legt dir ein Blatt hin: Der Verein hat neun Jahre lang eine Versicherung für ein Boot bezahlt. Ein Boot gab es nie. Das Geld kommt zurück, und er wird rot.`, `${x.name} puts a sheet of paper in front of you: for nine years the club has been paying insurance on a boat. There never was a boat. The money is coming back, and he is blushing.`),
      options: [
        { label: tr('Das Geld in die Kasse, ihm ein Dank vor allen', 'The money to the till, and public thanks for him'), run: (c, x) => (earn(c, tr('Rückzahlung Bootsversicherung', 'Refund, boat insurance'), 'rueckzahlung'), backing(c, 2), go(c, 'pruefer_pruefung', 2, x, { thanked: true }), tr('Er steht auf, setzt sich wieder und sagt: „Bitte.“ Drei Leute behaupten später, er habe gelächelt.', 'He stands up, sits down again and says: "You are welcome." Three people later claim he smiled.')) },
        { label: tr('Alles der Jugend geben', 'Give it all to the youth section'), run: (c, x) => (youth(c, 0.05), backing(c, 1), go(c, 'pruefer_pruefung', 2, x, { thanked: true }), tr('Die F-Jugend hat jetzt neue Bälle und eine Mannschaftsflagge mit einem Boot darauf.', 'The under-9s have new balls and a team flag with a boat on it.')) },
        { label: tr('Das Geld nehmen und weiterarbeiten', 'Take the money and get on with it'), run: (c, x) => (earn(c, tr('Rückzahlung Bootsversicherung', 'Refund, boat insurance'), 'rueckzahlung'), go(c, 'pruefer_geht', 1.5, x), tr('Er wartet noch einen Moment in der Tür. Dann geht er.', 'He waits in the doorway for a moment longer. Then he leaves.')) },
      ],
      ignore: (c, x) => (earn(c, tr('Rückzahlung Bootsversicherung', 'Refund, boat insurance'), 'rueckzahlung'), go(c, 'pruefer_geht', 1.5, x), tr('Das Geld ist da. Gemerkt hat es nur die Bank.', 'The money has arrived. Only the bank noticed.')),
    },
    pruefer_geht: {
      title: tr('Der Kassenprüfer gibt den Schlüssel ab', 'The auditor is handing in his key'),
      text: (c, x) => tr(`${x.name} hört auf. Seine Begründung passt auf einen Bierdeckel, und er hat wirklich einen genommen: „${c.season - x.s0} Jahre. Ein Danke. Und das war vom Hund.“`, `${x.name} is stopping. His reasons fit on a beer mat, and he has actually used one: "${c.season - x.s0} years. One thank you. And that was from the dog."`),
      options: [
        { label: tr('Zu ihm nach Hause fahren', 'Drive round to his house'), run: outcome([
          { w: 6, run: (c, x) => (backing(c, 1), go(c, 'pruefer_pruefung', 1.5, x, { thanked: true }), tr('Ihr sitzt zwei Stunden in der Küche und redet über alles außer Zahlen. Am Mittwoch hört man wieder den Locher.', 'You sit in the kitchen for two hours and talk about everything but figures. On Wednesday you can hear the hole punch again.')) },
          { w: 4, run: (c, x) => (gone(c, x), note(c, x, tr(`${x.name} prüft die Kasse nicht mehr. Der Präsident kam zu spät.`, `${x.name} no longer audits the accounts. The president came too late.`)), tr('Er freut sich über den Besuch und bleibt dabei. Der Hund bringt dich zur Tür.', 'He is glad you came and sticks to his decision. The dog sees you to the door.')) },
        ]) },
        { label: tr('Eine Urkunde und einen Platz in der Vitrine', 'A certificate and a place in the cabinet'), cost: 'vitrine', run: (c, x) => (supporters(c, 1), note(c, x, tr(`${x.name} geht. Beleg 48 liegt seitdem in der Vitrine.`, `${x.name} leaves. Receipt 48 has been in the cabinet ever since.`)), tr('Neben den Pokalen liegt jetzt Beleg 48, der Bierdeckel. Er geht trotzdem, aber aufrecht.', 'Receipt 48, the beer mat, now sits next to the cups. He leaves all the same, but with his head held high.')) },
        { label: tr('Den Schlüssel nehmen', 'Take the key'), run: (c, x) => (gone(c, x), backing(c, -2), note(c, x, tr(`${x.name}, der stille Kassenprüfer, geht im Streit.`, `${x.name}, the quiet auditor, leaves on bad terms.`)), tr('Er hat noch einen zweiten Ordner zu Hause. Das sagt er ganz nebenbei.', 'He has a second folder at home. He mentions it in passing.')) },
      ],
      ignore: (c, x) => (gone(c, x), backing(c, -2), note(c, x, tr(`${x.name}, der stille Kassenprüfer, geht ohne ein Wort.`, `${x.name}, the quiet auditor, leaves without a word.`)), tr('Der Schlüssel liegt im Briefkasten, mit Quittung.', 'The key is in the letterbox, with a receipt.')),
    },
    pruefer_pruefung: {
      title: tr('Das Finanzamt steht vor der Tür', 'The tax office is at the door'),
      text: (c, x) => tr(`Zwei Leute mit Rollkoffern wollen die letzten zehn Jahre sehen. ${x.name} steht schon da, in einem Sakko, das niemand kannte. Neben ihm: vierzig Ordner.`, `Two people with wheeled cases want to see the last ten years. ${x.name} is already there, in a jacket nobody knew he had. Next to him: forty folders.`),
      options: [
        { label: tr('Ihn machen lassen', 'Leave it to him'), run: (c, x) => (backing(c, 3), go(c, 'pruefer_nachfolge', 2.5, x), tr('Nach drei Tagen gehen die beiden wieder. Sie haben einen Fehler gefunden, zu euren Gunsten.', 'After three days the two of them leave. They found one mistake, in your favour.')) },
        { label: tr('Einen Steuerberater dazusetzen', 'Bring in a tax adviser as well'), cost: 'steuerberater', run: (c, x) => (backing(c, 2), happy(c, 1), go(c, 'pruefer_nachfolge', 2.5, x), tr('Der Berater sitzt daneben und lernt. Am Ende fragt er, ob er sich die Ordner einmal ausleihen darf.', 'The adviser sits next to him and learns. In the end he asks whether he could borrow the folders some time.')) },
        { label: tr('Selbst die Fragen beantworten', 'Answer the questions yourself'), run: outcome([
          { w: 5, run: (c, x) => (backing(c, 2), go(c, 'pruefer_nachfolge', 2.5, x), tr('Du redest, er schiebt dir unter dem Tisch die Zettel zu. Ihr seid ein gutes Gespann.', 'You do the talking while he passes you notes under the table. You make a good pair.')) },
          { w: 5, run: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back taxes'), 'steuerKlein'), go(c, 'pruefer_nachfolge', 2.5, x), tr('Du erzählst vom Sommerfest. Alles. Danach wird etwas nachgezahlt.', 'You tell them about the summer party. All of it. Afterwards there is something to pay.')) },
        ]) },
      ],
      ignore: (c, x) => (pay(c, tr('Steuernachzahlung', 'Back taxes'), 'steuerKlein'), go(c, 'pruefer_nachfolge', 2.5, x), tr('Er hat es allein geregelt, bis auf die Frage, die nur du beantworten konntest. Die kostet etwas.', 'He dealt with it on his own, except for the one question only you could answer. That one costs something.')),
    },
    pruefer_nachfolge: {
      title: tr('Ein Heft mit allen Zahlen', 'A notebook with all the figures'),
      text: (c, x) => tr(`${x.name}, ${ageOf(c, x)}, will den Mittwochabend wieder für sich. Er hat jemanden angelernt und ein Heft geschrieben: „Wie dieser Verein wirklich funktioniert.“ Es beginnt mit einem Bierdeckel.`, `${x.name}, ${ageOf(c, x)}, wants his Wednesday evenings back. He has trained someone up and written a notebook: "How this club really works." It starts with a beer mat.`),
      options: [
        { label: tr('Ihn zum Ehrenmitglied machen', 'Make him an honorary member'), run: (c, x) => (backing(c, 3), note(c, x, tr(`${x.name}, ${c.season - x.s0} Jahre Kassenprüfer, wird Ehrenmitglied.`, `${x.name}, auditor for ${c.season - x.s0} years, becomes an honorary member.`)), tr('Der ganze Saal steht auf. Er zählt kurz durch: 84.', 'The whole room gets to its feet. He does a quick count: 84.')) },
        { label: tr('Das Heft lesen und alles so weiterführen', 'Read the notebook and carry on exactly like that'), run: (c, x) => (backing(c, 2), supporters(c, 1), note(c, x, tr(`${x.name} hört nach ${c.season - x.s0} Jahren als Kassenprüfer auf. Sein Heft bleibt.`, `${x.name} stops after ${c.season - x.s0} years as auditor. His notebook stays.`)), tr('Auf der letzten Seite steht: „Beleg 47 war übrigens hinter der Heizung.“', 'The last page says: "By the way, receipt 47 was behind the radiator."')) },
        { label: tr('Ihn um noch ein Jahr bitten', 'Ask him for one more year'), run: (c, x) => (backing(c, 1), note(c, x, tr(`${x.name} hängt als Kassenprüfer noch ein Jahr dran. Mit Kissen.`, `${x.name} stays on as auditor for one more year. With a cushion.`)), tr('Er macht es, aber nur mit Kissen und gegen Beleg.', 'He agrees, but only with a cushion and against a receipt.')) },
      ],
      ignore: (c, x) => (backing(c, -1), note(c, x, tr(`${x.name} hört als Kassenprüfer auf. Das Heft liegt noch auf dem Tisch.`, `${x.name} stops as auditor. The notebook is still on the table.`)), tr('Er hat das Heft auf deinen Tisch gelegt. Dort liegt es, unter der Getränkeabrechnung.', 'He put the notebook on your desk. There it lies, under the drinks invoice.')),
    },
  }),

  // 6 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Zwei Brüder', 'Two brothers'), {
    area: 'kabine',
    cause: (c) => humanClub(c).squad.some((i) => brotherly(c, i)),
    cast: (c, rng) => {
      const squad = humanClub(c).squad;
      const idx = rng.pick(squad.some((i) => brotherly(c, i)) ? squad.filter((i) => brotherly(c, i)) : squad);
      const { name, age } = playerOf(c, idx);
      const names = SIBLINGS.filter((n) => n !== name.split(' ')[0]);
      return { idx, name, age, s0: c.season, bro: `${rng.pick(names)} ${last({ name })}` };
    },
    over: (c, x) => (inTeam(c, x) ? null : tr(`${x.name} spielt nicht mehr hier. Sein Bruder ${x.bro.split(' ')[0]} hat noch die Sporttasche geholt und gewunken.`, `${x.name} no longer plays here. His brother ${x.bro.split(' ')[0]} came for the kit bag and waved.`)),
  }, {
    brueder: {
      title: tr('Den einen gibt es nur mit dem anderen', 'You only get one with the other'),
      text: (c, x) => tr(`${x.name} bringt seinen Bruder mit. ${x.bro.split(' ')[0]} ist ein Jahr älter, zwei Köpfe kleiner und nach eigener Aussage der Bessere. Er würde gern mitmachen. Irgendwo.`, `${x.name} has brought his brother along. ${x.bro.split(' ')[0]} is a year older, two heads shorter and, by his own account, the better one. He would like to join in. Somewhere.`),
      options: [
        { label: tr('Beide zum Training einladen', 'Invite both to training'), run: (c, x) => (adjustMood(c, 0.02), go(c, 'brueder_streit', 1.5, x, { near: true }), tr('Der Kleine grätscht den Großen nach vier Minuten um. Beide lachen. Der Trainer nicht.', 'After four minutes the small one slide-tackles the big one. Both laugh. The manager does not.')) },
        { label: tr('Ihm einen Platz in der Zweiten geben', 'Give him a place in the reserves'), run: (c, x) => (team(c, 0.01), go(c, 'brueder_streit', 1.5, x, { near: true }), tr('Er nimmt die Nummer 99. Es ist die einzige, die sein Bruder nie getragen hat.', 'He takes number 99. It is the only one his brother has never worn.')) },
        { label: tr('Ehrlich sagen, dass es nicht reicht', 'Tell him honestly that he is not good enough'), run: (c, x) => (happy(c, 2), adjustForm(c, x.idx, -0.2), go(c, 'brueder_gegner', 1, x, { near: false }), tr('Er nimmt es sportlich. Sein Bruder nicht.', 'He takes it in good part. His brother does not.')) },
      ],
      ignore: (c, x) => (adjustForm(c, x.idx, -0.2), go(c, 'brueder_gegner', 1, x, { near: false }), tr('Er stand noch zweimal am Zaun. Dann hat ein anderer Verein ihn angesprochen.', 'He stood at the fence twice more. Then another club had a word with him.')),
    },
    brueder_streit: {
      title: tr('Die Brüder reden nicht mehr', 'The brothers have stopped talking'),
      text: (c, x) => tr(`Seit drei Wochen fahren ${x.name} und ${x.bro.split(' ')[0]} getrennt zum Training, in zwei Autos hintereinander. Es geht um Opas Fußballschuhe. Jeder hat einen.`, `For three weeks ${x.name} and ${x.bro.split(' ')[0]} have been driving to training separately, in two cars, one behind the other. It is about their grandad's football boots. Each of them has one.`),
      options: [
        { label: tr('Beide in dein Büro holen und die Tür zumachen', 'Get both into your office and shut the door'), run: outcome([
          { w: 6, run: (c, x) => (adjustMood(c, 0.03), adjustForm(c, x.idx, 0.3), go(c, 'brueder_mutter', 2, x, { near: true }), tr('Eine Stunde Stille, dann Gelächter. Die Schuhe stehen jetzt in deinem Büro, als Paar.', 'An hour of silence, then laughter. The boots are in your office now, as a pair.')) },
          { w: 4, run: (c, x) => (adjustMood(c, -0.02), go(c, 'brueder_gegner', 1, x, { near: false }), tr('Der eine geht durch die Tür, der andere durchs Fenster. Erdgeschoss, zum Glück.', 'One leaves through the door, the other through the window. Ground floor, luckily.')) },
        ]) },
        { label: tr('Sie im Training in eine Mannschaft stecken', 'Put them on the same side in training'), run: outcome([
          { w: 5, run: (c, x) => (team(c, 0.01), go(c, 'brueder_mutter', 2, x, { near: true }), tr('Der eine flankt, der andere köpft. Danach sagen sie nichts, aber sie fahren in einem Auto nach Hause.', 'One crosses, the other heads it in. They do not say a word afterwards, but they go home in one car.')) },
          { w: 5, run: (c, x) => (go(c, 'brueder_gegner', 1, x, { near: false }), tr('Sie spielen sich den Ball zu. Hart. Aus zwei Metern.', 'They do pass to each other. Hard. From two yards.')) },
        ]) },
        { label: tr('Dich aus der Familie heraushalten', 'Stay out of family matters'), run: (c, x) => (go(c, 'brueder_gegner', 1, x, { near: false }), tr('Vernünftig. Im Mannschaftsbus bleibt jetzt immer eine Reihe zwischen den beiden frei.', 'Sensible. There is now always an empty row between the two on the team bus.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), go(c, 'brueder_gegner', 1, x, { near: false }), tr('Die Kabine hat sich in zwei Hälften geteilt. Die eine hat den linken Schuh.', 'The dressing room has split in two. One half has the left boot.')),
    },
    brueder_gegner: {
      turn: (c, x, late) => {
        if (!x.club) {
          const k = deskRng(c, 439).pick(c.clubs.filter((k) => !k.human));
          Object.assign(x, { club: k.id, clubName: k.name });
        }
        return opponent(c) === x.club ? 'brueder_gegner' : late || !c.clubs.some((k) => k.id === x.club) ? 'brueder_mutter' : null;
      },
      title: tr('Bruder gegen Bruder', 'Brother against brother'),
      text: (c, x) => tr(`Es geht gegen ${x.clubName ?? 'einen Ligarivalen'}, und dort sitzt ${x.bro} auf der Bank. ${x.name} hat diese Woche viermal gefragt, wann Anpfiff ist.`, `You are playing ${x.clubName ?? 'a league rival'}, and ${x.bro} will be on their bench. This week ${x.name} has asked four times when kick-off is.`),
      options: [
        { label: tr('Ihm freistellen, ob er spielt', 'Let him decide whether to play'), run: (c, x) => (adjustMood(c, 0.01), go(c, 'brueder_mutter', 2, x), tr('Er spielt. Vor dem Anpfiff nicken sie sich zu, so knapp, dass es nur die Mutter sieht.', 'He plays. Before kick-off they nod at each other, so briefly that only their mother sees it.')) },
        { label: tr('Die Mutter auf die Ehrentribüne einladen', 'Invite their mother as a guest of honour'), cost: 'runde', run: (c, x) => (supporters(c, 1), adjustForm(c, x.idx, 0.3), go(c, 'brueder_mutter', 1.5, x, { near: true }), tr('Sie trägt zwei Schals. Bei jedem Foul hält sie sich abwechselnd einen vor das Gesicht.', 'She is wearing two scarves. At every foul she hides her face behind one of them, taking turns.')) },
        { label: tr('Ihn damit heiß machen', 'Use it to fire him up'), run: (c, x) => (adjustForm(c, x.idx, 0.5), adjustMood(c, -0.01), go(c, 'brueder_mutter', 2, x, { near: false }), tr('„Er hat gesagt, du kannst nur links.“ Das hat er nie gesagt. Es wirkt trotzdem.', '"He said you can only use your left." He never said that. It works all the same.')) },
      ],
      ignore: (c, x) => (go(c, 'brueder_mutter', 2, x), tr('Niemand hat es angesprochen. Auf dem Platz dann auch nicht.', 'Nobody brought it up. Not on the pitch either.')),
    },
    brueder_mutter: {
      title: tr('Die Mutter der Brüder ruft an', 'The brothers\' mother is on the phone'),
      text: (c, x) => tr(`Sie wird sechzig und wünscht sich eine einzige Sache: beide Söhne an einem Tisch, im Vereinsheim, ohne Streit. ${x.name} kommt. ${x.bro.split(' ')[0]} auch, ${x.near ? 'sogar im selben Auto.' : 'aber nur, wenn du dabei bist.'}`, `She is turning sixty and has a single wish: both sons at one table, in the clubhouse, without a row. ${x.name} is coming. So is ${x.bro.split(' ')[0]}, ${x.near ? 'in the same car, even.' : 'but only if you are there.'}`),
      options: [
        { label: tr('Das Vereinsheim umsonst geben und selbst dazukommen', 'Let her have the clubhouse for free and join them'), run: (c, x) => (adjustMood(c, 0.03), supporters(c, 1), go(c, 'brueder_heim', 2, x, { near: true }), tr('Um elf steht Opas Schuhpaar auf der Torte. Um zwölf tanzt der Platzwart.', 'By eleven their grandad\'s boots are on top of the cake. By twelve the groundsman is dancing.')) },
        { label: tr('Die Feier ausgeben', 'Pay for the party'), cost: 'schnitzel', run: (c, x) => (adjustMood(c, 0.05), go(c, 'brueder_heim', 2, x, { near: true }), tr('Sie hält eine Rede über zwei Jungen, einen Ball und ein Gewächshaus. Alle lernen etwas.', 'She gives a speech about two boys, one ball and a greenhouse. Everyone learns something.')) },
        { label: tr('Absagen: An dem Tag ist Sitzung', 'Decline: there is a meeting that day'), run: (c, x) => (adjustMood(c, -0.02), go(c, 'brueder_heim', 2, x), tr('Gefeiert wird bei ihr im Garten. Man hört es bis in die Sitzung.', 'They celebrate in her garden. You can hear it in the meeting.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), go(c, 'brueder_heim', 2, x), tr('Sie hat noch einmal angerufen und dann bei sich im Garten gefeiert.', 'She rang once more and then celebrated in her garden.')),
    },
    brueder_heim: {
      title: tr('Der Bruder kommt zurück', 'The brother is coming back'),
      text: (c, x) => tr(`${x.bro} hat die Schuhe an den Nagel gehängt, beide. Jetzt fragt er, ob ihr jemanden für Trikots, Koffer und Wasserflaschen braucht. „Dann ist ${first(x)} wenigstens mal sauber angezogen.“`, `${x.bro} has hung up his boots, both of them. Now he asks whether you need someone for shirts, kit boxes and water bottles. "Then ${first(x)} will look tidy for once."`),
      options: [
        { label: tr('Ihn als Zeugwart holen', 'Take him on as kit man'), run: (c, x) => {
          c.staff ??= {};
          c.staff.zeugwart ??= { idx: null, name: x.bro };
          adjustMood(c, 0.03);
          note(c, x, tr(`${x.bro} wird Zeugwart. Sein Bruder ${x.name} bekommt jetzt jeden Sonntag das sauberste Trikot.`, `${x.bro} becomes kit man. His brother ${x.name} now gets the cleanest shirt every Sunday.`));
          return tr(`Er faltet alles auf Kante. Nur das Trikot von ${first(x)} hängt auf dem Bügel.`, `He folds everything edge to edge. Only ${first(x)}'s shirt is on a hanger.`);
        } },
        { label: tr('Ihn zu den Kindern schicken', 'Send him to the kids'), run: (c, x) => (youth(c, 0.04), note(c, x, tr(`Die Brüder ${x.name} und ${x.bro} trainieren zusammen die E-Jugend.`, `The brothers ${x.name} and ${x.bro} coach the under-11s together.`)), tr('Er bringt den Kindern genau das bei, was ihm sein Bruder nie geglaubt hat.', 'He teaches the children exactly what his brother never believed.')) },
        { label: tr('Kein Platz, aber immer ein Bier', 'No job, but always a beer'), run: (c, x) => (supporters(c, 1), note(c, x, tr(`${x.bro}, der Bruder von ${x.name}, steht jetzt jeden Sonntag am Zaun.`, `${x.bro}, ${x.name}'s brother, now stands at the fence every Sunday.`)), tr('Er steht jetzt jeden Sonntag am Zaun und ruft Dinge, die nur einer versteht.', 'He now stands at the fence every Sunday and shouts things only one person understands.')) },
      ],
      ignore: (c, x) => (note(c, x, tr(`${x.bro} wollte zurück zu seinem Bruder ${x.name}. Es kam keine Antwort.`, `${x.bro} wanted to rejoin his brother ${x.name}. There was no reply.`)), adjustForm(c, x.idx, -0.2), tr('Er wäscht jetzt die Trikots im Nachbarort. Sehr weiß, sagt man.', 'He now washes the shirts in the next village. Very white, people say.')),
    },
  }),

  // 7 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Das Versprechen an die Eltern', 'The promise to the parents'), {
    area: 'jugend', to: 8, cause: (c) => !kidsPitch(c), cast: (c, rng) => ({ ...someone(c, rng, 34, 46), by: c.season + 3 }),
  }, {
    kinderplatz: {
      title: tr('Vierzig Kinder, ein halber Platz', 'Forty children, half a pitch'),
      text: (c, x) => tr(`${x.name}, Vater von Zwillingen, spricht für die Eltern. Dienstags trainieren vier Mannschaften auf einem halben Platz, und eine davon steht im Beet. Er will keinen Streit. Er will ein Datum.`, `${x.name}, father of twins, speaks for the parents. On Tuesdays four teams train on half a pitch, and one of them is standing in the flower bed. He does not want a row. He wants a date.`),
      options: [
        { label: tr('Versprechen: In drei Jahren haben die Kinder einen eigenen Platz', 'Promise: within three years the kids will have their own pitch'), run: (c, x) => (backing(c, 3), go(c, 'kinderplatz_mahnung', 1.5, x), tr(`Applaus. Er schreibt „Saison ${x.by}“ auf einen Zettel und lässt ihn von dir unterschreiben.`, `Applause. He writes "season ${x.by}" on a piece of paper and has you sign it.`)) },
        { label: tr('Ehrlich sagen: Dafür reicht das Geld nicht', 'Be honest: there is no money for that'), run: (c, x) => (backing(c, -1), go(c, 'kinderplatz_klein', 1.5, x), tr('Es wird still. Dann sagt eine Mutter: „Danke. Der Vorige hat drei Jahre lang genickt.“', 'The room goes quiet. Then a mother says: "Thank you. The last one nodded for three years."')) },
        { label: tr('Vier Minitore kaufen und sofort anfangen', 'Buy four mini goals and start right away'), cost: 'minitore', run: (c, x) => (youth(c, 0.03), go(c, 'kinderplatz_klein', 1.5, x, { goals: true }), tr('Am Dienstag wird quer gespielt. Das Beet hat zum ersten Mal Ruhe.', 'On Tuesday they play across the pitch. For the first time the flower bed is left in peace.')) },
      ],
      ignore: (c, x) => (youth(c, -0.02), backing(c, -1), go(c, 'kinderplatz_klein', 1.5, x), tr('Er hat eine Woche auf ein Datum gewartet. Jetzt stehen zwei Kinder weniger im Beet.', 'He waited a week for a date. There are now two fewer children in the flower bed.')),
    },
    kinderplatz_mahnung: {
      turn: (c, x) => (kidsPitch(c, x) ? 'kinderplatz_fest' : 'kinderplatz_mahnung'),
      title: tr('Im Vereinsheim hängt ein Kalender', 'There is a calendar up in the clubhouse'),
      text: (c, x) => tr(`Die Eltern haben deinen Zettel gerahmt: „Eigener Platz für die Kinder, Saison ${x.by}.“ Daneben hängt ein Kalender. ${x.name} streicht jeden Dienstag einen Tag durch, sehr freundlich.`, `The parents have framed your note: "A pitch of their own for the kids, season ${x.by}." A calendar hangs next to it. Every Tuesday ${x.name} crosses off a day, in a very friendly manner.`),
      options: [
        { label: tr('Den kleinen Platz jetzt bauen lassen', 'Have the small pitch built now'), cost: 'jugendplatz', run: (c, x) => (youth(c, 0.05), go(c, 'kinderplatz_bruch', 1, x, { built: true }), tr('Der Bagger kommt an einem Dienstag. Vierzig Kinder stehen daneben und sagen kein Wort.', 'The digger comes on a Tuesday. Forty children stand next to it and do not say a word.')) },
        { label: tr('Mit den Eltern zusammen Geld sammeln', 'Raise the money together with the parents'), run: outcome([
          { w: 4, run: (c, x) => (youth(c, 0.03), backing(c, 1), go(c, 'kinderplatz_bruch', 1, x, { built: true }), tr('Waffeln, Flohmarkt, ein Sponsorenlauf mit Oma. Es reicht tatsächlich, auf den Euro.', 'Waffles, a flea market, a sponsored run with Grandma. It really is enough, to the last euro.')) },
          { w: 6, run: (c, x) => (earn(c, tr('Spenden der Eltern', 'Donations from parents'), 'tombola'), go(c, 'kinderplatz_bruch', 1.5, x), tr('Viel guter Wille, 312 Waffeln, ein Viertel der Summe. Es ist ein Anfang.', 'A lot of goodwill, 312 waffles, a quarter of the sum. It is a start.')) },
        ]) },
        { label: tr('Um Geduld bitten', 'Ask for patience'), run: (c, x) => (backing(c, -1), go(c, 'kinderplatz_bruch', 1.5, x), tr('„Natürlich“, sagt er. Am Dienstag ist der Strich auf dem Kalender etwas dicker.', '"Of course," he says. On Tuesday the line on the calendar is a little thicker.')) },
      ],
      ignore: (c, x) => (backing(c, -1), go(c, 'kinderplatz_bruch', 1.5, x), tr('Der Kalender hängt jetzt neben der Zapfanlage. Dort liest ihn jeder.', 'The calendar now hangs next to the beer tap. Everyone reads it there.')),
    },
    kinderplatz_fest: {
      title: tr('Die Kinder haben ihren Platz', 'The kids have their pitch'),
      text: (c, x) => tr(`Gehalten, was du versprochen hast: Auf dem neuen Platz stehen vierzig Kinder in viel zu großen Trikots. ${x.name} nimmt den Kalender von der Wand und gibt ihn dir.`, `You kept your promise: on the new pitch stand forty children in shirts far too big for them. ${x.name} takes the calendar off the wall and hands it to you.`),
      options: [
        { label: tr('Den ersten Anstoß den Zwillingen überlassen', 'Let the twins take the first kick-off'), run: (c, x) => (youth(c, 0.06), backing(c, 4), note(c, x, tr(`Versprochen und gehalten: Die Kinder haben einen eigenen Platz. ${x.name} nimmt den Kalender ab.`, `Promised and delivered: the kids have a pitch of their own. ${x.name} takes the calendar down.`)), tr('Sie schießen gleichzeitig, in zwei Richtungen. Das Spiel beginnt mit zwei Toren.', 'They both kick at once, in two directions. The game begins with two goals.')) },
        { label: tr('Ein Grillfest für alle Eltern ausgeben', 'Pay for a barbecue for all the parents'), cost: 'buffet', run: (c, x) => (youth(c, 0.05), backing(c, 5), supporters(c, 2), note(c, x, tr('Versprochen und gehalten: Die Kinder haben einen eigenen Platz, und es gibt Würstchen.', 'Promised and delivered: the kids have a pitch of their own, and there are sausages.')), tr('Elf neue Mitglieder, drei neue Trainer, eine verbrannte Schürze.', 'Eleven new members, three new coaches, one burnt apron.')) },
        { label: tr('Die Zeitung einladen', 'Invite the paper'), run: (c, x) => (youth(c, 0.05), backing(c, 2), supporters(c, 2), note(c, x, tr('Versprochen und gehalten: Die Kinder haben einen eigenen Platz. Mit Foto.', 'Promised and delivered: the kids have a pitch of their own. With a photo.')), tr('Auf dem Foto bist du von den Knien abwärts zu sehen. Der Rest ist voller Kinder.', 'In the photo you can be seen from the knees down. The rest is full of children.')) },
      ],
      ignore: (c, x) => (youth(c, 0.04), backing(c, 1), note(c, x, tr('Versprochen und gehalten: Die Kinder haben einen eigenen Platz.', 'Promised and delivered: the kids have a pitch of their own.')), tr('Eröffnet haben ihn die Kinder selbst, um sieben Uhr früh.', 'The children opened it themselves, at seven in the morning.')),
    },
    kinderplatz_bruch: {
      turn: (c, x) => (kidsPitch(c, x) ? 'kinderplatz_fest' : 'kinderplatz_bruch'),
      title: tr('Der Kalender ist voll, der Platz ist nicht da', 'The calendar is full, the pitch is not there'),
      text: (c, x) => tr(`Saison ${x.by} war versprochen. ${x.name} steht mit dem gerahmten Zettel in der Tür, hinter ihm vierzig Kinder. Keines sagt etwas. Das ist das Schlimme.`, `Season ${x.by} was the promise. ${x.name} is standing in the doorway with the framed note, forty children behind him. None of them says anything. That is the worst part.`),
      options: [
        { label: tr('Jetzt sofort bauen', 'Build it right now'), cost: 'jugendplatz', run: (c, x) => (youth(c, 0.05), backing(c, 1), note(c, x, tr('Der versprochene Kinderplatz kommt doch noch, zu spät und gerade richtig.', 'The promised kids\' pitch arrives after all, too late and just in time.')), tr('Zu spät, aber es wird gebaut. Den Zettel hängt er wieder auf, mit einem zweiten Datum.', 'Too late, but it is being built. He hangs the note back up, with a second date on it.')) },
        { label: tr('Dich vor den Kindern entschuldigen', 'Apologise to the children'), run: (c, x) => (backing(c, -2), broke(c, x), note(c, x, tr('Der versprochene Kinderplatz kommt nicht. Der Präsident entschuldigt sich bei den Kindern.', 'The promised kids\' pitch is not coming. The president apologises to the children.')), tr('Einer der Zwillinge sagt: „Ist okay. Papa vergisst auch immer alles.“ Der Papa lacht nicht.', 'One of the twins says: "It is okay. Dad always forgets everything too." Dad is not laughing.')) },
        { label: tr('Die Schuld der Stadt geben', 'Blame the council'), run: (c, x) => (backing(c, -4), broke(c, x), youth(c, -0.03), note(c, x, tr('Der versprochene Kinderplatz kommt nicht. Der Präsident sagt, es liege an der Stadt.', 'The promised kids\' pitch is not coming. The president says it is the council\'s fault.')), tr('Die Stadt antwortet noch am selben Tag: Es gab nie einen Antrag.', 'The council replies the same day: there was never an application.')) },
      ],
      ignore: (c, x) => (backing(c, -5), broke(c, x), youth(c, -0.03), note(c, x, tr('Der versprochene Kinderplatz kommt nicht. Gesagt hat dazu niemand etwas.', 'The promised kids\' pitch is not coming. Nobody said a word about it.')), tr('Am nächsten Dienstag sind es noch achtundzwanzig Kinder.', 'The following Tuesday there are twenty-eight children left.')),
    },
    kinderplatz_klein: {
      title: tr('Die Kinder haben sich selbst einen Platz gemalt', 'The kids have painted a pitch of their own'),
      text: (c, x) => tr(`Mit Kreide, auf dem Parkplatz, samt Mittelkreis. ${x.goals ? 'Die vier Minitore stehen schon darauf.' : 'Die Tore sind Mülltonnen.'} ${x.name} fragt, ob die Autos sonntags vielleicht woanders stehen könnten. Ein Versprechen will er diesmal nicht.`, `In chalk, in the car park, complete with centre circle. ${x.goals ? 'The four mini goals are already on it.' : 'The goals are wheelie bins.'} ${x.name} asks whether the cars could perhaps go elsewhere on Sundays. He does not want a promise this time.`),
      options: [
        { label: tr('Den Parkplatz freigeben', 'Clear the car park'), run: (c, x) => (youth(c, 0.05), neighbors(c, -1), note(c, x, tr('Die Kinder spielen jetzt auf dem Parkplatz. Der Mittelkreis ist mit Kreide gemalt.', 'The kids now play in the car park. The centre circle is drawn in chalk.')), tr('Die Autos stehen jetzt in der Nachbarstraße. Die Nachbarstraße hat dazu eine Meinung.', 'The cars are now in the next street. The next street has an opinion on that.')) },
        { label: tr('Richtige Linien und Netze bezahlen', 'Pay for proper lines and nets'), cost: 'minitore', run: (c, x) => (youth(c, 0.07), backing(c, 2), note(c, x, tr('Der Kinderplatz auf dem Parkplatz bekommt richtige Linien und Netze.', 'The kids\' pitch in the car park gets proper lines and nets.')), tr('Die Linien sind jetzt gelb und gerade. Die Kinder malen trotzdem einen zweiten Mittelkreis dazu.', 'The lines are now yellow and straight. The children draw a second centre circle anyway.')) },
        { label: tr('Zu gefährlich, die Kreide kommt weg', 'Too dangerous, the chalk goes'), run: (c, x) => (youth(c, -0.03), backing(c, -1), note(c, x, tr('Der Kreideplatz der Kinder wird weggewischt.', 'The children\'s chalk pitch is washed away.')), tr('Es regnet ohnehin. Am nächsten Dienstag fehlen sechs Kinder.', 'It is raining anyway. The following Tuesday six children are missing.')) },
      ],
      ignore: (c, x) => (note(c, x, tr('Die Kinder malen sich jeden Sonntag selbst einen Platz.', 'Every Sunday the kids draw themselves a pitch.')), youth(c, 0.01), tr('Niemand hat Ja gesagt, niemand hat Nein gesagt. Also malen sie weiter.', 'Nobody said yes, nobody said no. So they keep on drawing.')),
    },
  }),

  // 8 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Der Nachbar ohne Elf', 'The neighbour without a team'), { area: 'verband', to: 6, cast: (c, rng) => ({ ...someone(c, rng, 50, 64), v: rng.pick(VILLAGES) }) }, {
    nachbar: {
      title: tr('Der Nachbarverein bekommt keine Elf mehr zusammen', 'The club next door can no longer field a team'),
      text: (c, x) => tr(`${x.v} hat noch neun Spieler, und der Torwart ist einundsechzig. ${x.name}, seit zwanzig Jahren Vorsitzender dort, dreht den Hut in den Händen und fragt, ob man sich zusammentun könnte.`, `${x.v} have nine players left, and the goalkeeper is sixty-one. ${x.name}, chairman there for twenty years, is turning his hat in his hands and asks whether the two clubs could join forces.`),
      options: [
        { label: tr('Eine Spielgemeinschaft versuchen', 'Try a joint team'), run: (c, x) => (team(c, 0.02), supporters(c, 1), go(c, 'nachbar_theke', 1.5, x, { joint: true }), tr('Beim ersten Training sind es zweiundzwanzig. Keiner hat daran gedacht, dass man dafür zwei Duschen braucht.', 'There are twenty-two at the first session. Nobody remembered that this takes two showers.')) },
        { label: tr('Ihm am Wochenende drei Leute ausleihen', 'Lend him three men at weekends'), run: (c, x) => (team(c, -0.01), neighbors(c, 1), go(c, 'nachbar_theke', 1.5, x), tr('Zwölf gegen die Langeweile. Sie verlieren 0:5 und singen danach drei Strophen.', 'Twelve men against boredom. They lose 5-0 and sing three verses afterwards.')) },
        { label: tr('Ablehnen: Jeder Verein für sich', 'Decline: every club for itself'), run: (c, x) => (backing(c, 1), go(c, 'nachbar_allein', 1, x), tr('Er setzt den Hut wieder auf. „War nur eine Frage.“', 'He puts his hat back on. "It was only a question."')) },
      ],
      ignore: (c, x) => (neighbors(c, -1), go(c, 'nachbar_allein', 1, x), tr('Er hat zwanzig Minuten im Flur gewartet. Der Hut liegt noch da.', 'He waited in the corridor for twenty minutes. The hat is still there.')),
    },
    nachbar_theke: {
      title: tr('Zwei Vereinsheime, eine Zapfanlage', 'Two clubhouses, one beer tap'),
      text: (c, x) => tr(`${x.joint ? `Mit ${x.v} läuft es auf dem Platz. Daneben nicht.` : `Die Ausgeliehenen feiern inzwischen lieber bei ${x.v}.`} Wo wird nach dem Spiel getrunken? ${x.name} hat das billigere Bier, ihr habt die Heizung.`, `${x.joint ? `On the pitch things are going well with ${x.v}. Off it they are not.` : `The men you lent out now prefer to celebrate at ${x.v}.`} Where do they drink after the game? ${x.name} has the cheaper beer, you have the heating.`),
      options: [
        { label: tr('Abwechselnd, nach Plan', 'Take turns, according to a rota'), run: (c, x) => (adjustMood(c, 0.01), go(c, 'nachbar_fusion', 2, x, { near: true }), tr('Es gibt einen Plan. Er hängt in beiden Häusern und ist in beiden Häusern verschieden.', 'There is a rota. It is up in both clubhouses, and it is different in both.')) },
        { label: tr('Eine Runde ausgeben und darüber reden', 'Buy a round and talk about it'), cost: 'runde', run: (c, x) => (adjustMood(c, 0.03), supporters(c, 1), go(c, 'nachbar_fusion', 1.5, x, { near: true }), tr('Nach zwei Stunden ist man sich einig, nach vier weiß keiner mehr, worüber.', 'After two hours everyone agrees, after four nobody remembers on what.')) },
        { label: tr('Bei uns, basta', 'At our place, full stop'), run: (c, x) => (backing(c, 1), adjustMood(c, -0.01), go(c, 'nachbar_fusion', 2, x, { near: false }), tr('Sie kommen. Jeder bringt sein eigenes Glas mit.', 'They come. Each of them brings his own glass.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), go(c, 'nachbar_fusion', 2, x, { near: false }), tr('Jetzt fahren sie nach dem Spiel in zwei Richtungen auseinander.', 'After the game they now drive off in two directions.')),
    },
    nachbar_fusion: {
      title: tr('Soll aus zwei Vereinen einer werden?', 'Should two clubs become one?'),
      text: (c, x) => tr(`${x.name} hat seine Leute gefragt: ${x.near ? 'einundvierzig dafür, drei dagegen, einer eingeschlafen.' : 'knapp dafür, und es war laut.'} ${x.v} würde ganz in euren Verein aufgehen. Er bittet nur um eine Sache: dass der Name irgendwo bleibt.`, `${x.name} has asked his people: ${x.near ? 'forty-one in favour, three against, one asleep.' : 'narrowly in favour, and it was loud.'} ${x.v} would become part of your club. He asks for just one thing: that the name survives somewhere.`),
      options: [
        { label: tr('Ja, und der Name kommt auf den Ärmel', 'Yes, and the name goes on the sleeve'), run: (c, x) => (supporters(c, 3), team(c, 0.02), backing(c, x.near ? 2 : -1), note(c, x, tr(`${x.v} geht in unserem Verein auf. Der alte Name steht auf dem Ärmel.`, `${x.v} become part of our club. The old name is on the sleeve.`)), go(c, 'nachbar_streit', 1.5, x), tr('Er streicht einmal über den Stoff. „Links“, sagt er, „da ist das Herz.“', 'He runs a hand over the fabric. "The left one," he says, "that is where the heart is."')) },
        { label: tr('Ja, aber unter unserem Namen und sonst nichts', 'Yes, but under our name and nothing else'), run: (c, x) => (supporters(c, 2), team(c, 0.02), note(c, x, tr(`${x.v} geht in unserem Verein auf.`, `${x.v} become part of our club.`)), go(c, 'nachbar_streit', 1, x, { sore: true }), tr('Er unterschreibt. Den Stift nimmt er mit. Es war seiner.', 'He signs. He takes the pen with him. It was his.')) },
        { label: tr('Nein, aber Freunde bleiben', 'No, but stay friends'), run: (c, x) => (neighbors(c, 1), go(c, 'nachbar_allein', 1.5, x, { near: true }), tr('Ihr gebt euch die Hand. Beide Seiten sind erleichtert und sagen es nicht.', 'You shake hands. Both sides are relieved and do not say so.')) },
      ],
      ignore: (c, x) => (go(c, 'nachbar_allein', 1, x), tr('Die Frist beim Verband ist vorbei. Er hat bis Mitternacht neben dem Telefon gesessen.', 'The association\'s deadline has passed. He sat by the telephone until midnight.')),
    },
    nachbar_allein: {
      title: tr('Beim Nachbarn wird der Platz umgepflügt', 'They are ploughing up the pitch next door'),
      text: (c, x) => tr(`${x.v} hat sich abgemeldet, nach all den Jahren. Auf dem Platz wachsen demnächst Kartoffeln. ${x.name} steht mit einer Kiste bei dir: Wimpel, Fotos, eine Glocke. „Wegwerfen kann ich es nicht.“`, `${x.v} have withdrawn from the league after all these years. Potatoes will soon be growing on the pitch. ${x.name} is at your door with a box: pennants, photos, a bell. "I cannot throw it away."`),
      options: [
        { label: tr('Alles aufhängen, in einer eigenen Ecke', 'Put everything up, in a corner of its own'), cost: 'vitrine', run: (c, x) => (supporters(c, 3), backing(c, 1), note(c, x, tr(`${x.v} gibt es nicht mehr. Bei uns hängt seitdem ihre Glocke.`, `${x.v} no longer exist. Their bell has been hanging in our clubhouse ever since.`)), tr('Die Glocke läutet jetzt bei euren Heimtoren. Beim ersten Mal musste er kurz hinausgehen.', 'The bell now rings for your home goals. The first time, he had to step outside for a moment.')) },
        { label: tr('Seine Spieler aufnehmen', 'Take in his players'), run: (c, x) => (team(c, 0.02), supporters(c, 1), note(c, x, tr(`${x.v} gibt es nicht mehr. Die letzten neun spielen jetzt bei uns.`, `${x.v} no longer exist. The last nine now play for us.`)), tr('Neun Mann und ein Torwart von über sechzig. Im ersten Training hält er alles.', 'Nine men and a goalkeeper over sixty. In his first session he saves everything.')) },
        { label: tr('Die Kiste in den Keller stellen', 'Put the box in the cellar'), run: (c, x) => (note(c, x, tr(`${x.v} gibt es nicht mehr. Eine Kiste davon steht bei uns im Keller.`, `${x.v} no longer exist. A box of it is in our cellar.`)), tr('Manchmal, wenn jemand Kreide holt, klingelt es da unten.', 'Sometimes, when someone goes down for chalk, you can hear it ring.')) },
      ],
      ignore: (c, x) => (neighbors(c, -1), note(c, x, tr(`${x.v} gibt es nicht mehr. Niemand von uns war beim letzten Spiel.`, `${x.v} no longer exist. None of us went to the last match.`)), tr('Die Kiste stand am nächsten Morgen vor dem Altglas. Jemand hat die Glocke mitgenommen.', 'The next morning the box stood by the bottle bank. Somebody has taken the bell.')),
    },
    nachbar_streit: {
      title: tr('Wessen Pokale stehen vorne?', 'Whose cups go at the front?'),
      text: (c, x) => tr(`Seit ${x.v} zu euch gehört, ist die Vitrine zu klein. ${x.sore ? 'Den fehlenden Namen hat dort niemand vergessen.' : 'Bisher ging alles gut.'} Gestern standen plötzlich ihre Pokale vorne. Heute wieder eure. ${x.name} sagt, er war es nicht. Niemand war es.`, `Since ${x.v} joined you the cabinet has been too small. ${x.sore ? 'Nobody there has forgotten the missing name.' : 'So far everything went well.'} Yesterday their cups were suddenly at the front. Today yours are back. ${x.name} says it was not him. It was nobody.`),
      options: [
        { label: tr('Eine zweite Vitrine kaufen', 'Buy a second cabinet'), cost: 'vitrine', run: (c, x) => (adjustMood(c, 0.02), go(c, 'nachbar_jubilaeum', 3, x), tr('Zwei Vitrinen, gleich groß, mit Wasserwaage aufgestellt. Nachgemessen haben trotzdem alle.', 'Two cabinets, the same size, put up with a spirit level. Everyone measured anyway.')) },
        { label: tr('Alles nach Jahreszahl ordnen', 'Sort everything by year'), run: (c, x) => (backing(c, 1), go(c, 'nachbar_jubilaeum', 3, x), tr('Vorn steht jetzt ein Kegelpokal von 1951. Er gehört keinem von beiden.', 'At the front there is now a skittles cup from 1951. It belongs to neither.')) },
        { label: tr('Unsere bleiben vorne', 'Ours stay at the front'), run: (c, x) => (backing(c, 1), adjustMood(c, -0.03), supporters(c, -1), go(c, 'nachbar_jubilaeum', 3, x, { sore: true }), tr('Am Montag fehlt ein Pokal. Er steht bei einem alten Mitglied auf dem Fernseher und wird gepflegt.', 'On Monday a cup is missing. It is on top of an old member\'s television, well looked after.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), go(c, 'nachbar_jubilaeum', 3, x), tr('Die Pokale wandern weiter. Man hört sie nachts.', 'The cups keep moving. You can hear them at night.')),
    },
    nachbar_jubilaeum: {
      title: tr('Ein Verein, den es nicht mehr gibt, wird hundert', 'A club that no longer exists turns one hundred'),
      text: (c, x) => tr(`${x.v} wäre dieses Jahr hundert geworden. ${x.name}, ${ageOf(c, x)}, hat noch das Gründungsbuch. Er fragt nicht, ob gefeiert wird. Er fragt, ob er an dem Abend das Licht anmachen darf.`, `${x.v} would have been one hundred years old this year. ${x.name}, ${ageOf(c, x)}, still has the founding book. He does not ask whether there will be a party. He asks whether he may turn the lights on that evening.`),
      options: [
        { label: tr('Ein Spiel in den alten Trikots', 'A match in the old shirts'), run: (c, x) => (adjustMood(c, 0.04), supporters(c, 3), backing(c, 2), note(c, x, tr(`Hundert Jahre ${x.v}: Wir spielen einmal in ihren Trikots.`, `One hundred years of ${x.v}: for one match we play in their shirts.`)), tr('Elf Mann in Farben, die es nicht mehr gibt. In der hundertsten Minute, die man extra anhängt, läutet jemand eine Glocke.', 'Eleven men in colours that no longer exist. In the hundredth minute, added on specially, somebody rings a bell.')) },
        { label: tr('Ein Abend mit Bildern und Buffet', 'An evening of photos and a buffet'), cost: 'buffet', run: (c, x) => (supporters(c, 4), neighbors(c, 1), note(c, x, tr(`Hundert Jahre ${x.v}: ein Abend mit allen, die noch da sind.`, `One hundred years of ${x.v}: an evening with everyone who is still around.`)), tr('Auf jedem Bild erkennt jemand seinen Vater. Das Buch liegt danach bei euch, aufgeschlagen.', 'In every photo someone recognises their father. Afterwards the book stays with you, open.')) },
        { label: tr('Ihm den Schlüssel geben', 'Give him the key'), run: (c, x) => (backing(c, 1), note(c, x, tr(`Hundert Jahre ${x.v}: Einen Abend lang brennt das Licht für sie.`, `One hundred years of ${x.v}: for one evening the lights are on for them.`)), tr('Um neun geht das Flutlicht an. Auf dem Platz stehen acht alte Männer und ein Ball.', 'At nine the floodlights come on. On the pitch stand eight old men and a ball.')) },
      ],
      ignore: (c, x) => (supporters(c, -2), note(c, x, tr(`${x.v} wäre hundert geworden. Gefeiert hat ${x.name} allein.`, `${x.v} would have been one hundred. ${x.name} celebrated alone.`)), tr('Auf dem alten Platz, zwischen den Kartoffeln, stand an dem Abend eine Kerze.', 'That evening there was a candle on the old pitch, between the potatoes.')),
    },
  }),

  // 9 ------------------------------------------------------------------------------------------------------------------
  ...chain(tr('Der Wirt', 'The landlord'), { area: 'nachbarn', to: 9, cast: (c, rng) => (c.staff?.wirt ? { ...someone(c, rng, 44, 55), name: c.staff.wirt.name } : someone(c, rng, 44, 55)) }, {
    wirt: {
      title: tr('Wer steht eigentlich hinter der Theke?', 'Who exactly is behind the bar?'),
      text: (c, x) => tr(`${x.name} macht es, seit der Letzte „nur kurz Zigaretten holen“ war. Jetzt will er es richtig machen: Pacht, Schlüssel, eine Speisekarte mit mehr als Wurst.`, `${x.name} has been doing it ever since the last one "just popped out for cigarettes". Now he wants to do it properly: a lease, a key, a menu with more than sausages.`),
      options: [
        { label: tr('Per Handschlag einig werden', 'Shake hands on it'), run: (c, x) => (pour(c, x), adjustMood(c, 0.02), go(c, 'wirt_pacht', 1.5, x, { warm: true }), tr('Er spuckt in die Hand, du zögerst, und dann gilt es.', 'He spits into his palm, you hesitate, and then it is a deal.')) },
        { label: tr('Ihm eine gebrauchte Küche hinstellen', 'Give him a second-hand kitchen'), cost: 'kueche', run: (c, x) => (pour(c, x), supporters(c, 2), go(c, 'wirt_pacht', 1.5, x, { warm: true, kitchen: true }), tr('Ab jetzt gibt es Frikadellen. Die Zweite gewinnt daraufhin dreimal hintereinander.', 'There are meatballs from now on. The reserves promptly win three in a row.')) },
        { label: tr('Einen Pachtvertrag mit zwölf Seiten aufsetzen', 'Draw up a twelve-page lease'), run: (c, x) => (pour(c, x), backing(c, 1), go(c, 'wirt_pacht', 1.5, x, { warm: false }), tr('Er unterschreibt auf einem Bierdeckel, dass er die zwölf Seiten gelesen hat.', 'He signs on a beer mat that he has read all twelve pages.')) },
      ],
      ignore: (c, x) => (go(c, 'wirt_pacht', 1.5, x, { warm: false }), tr('Er hat sich den Schlüssel selbst nachmachen lassen.', 'He has had a key cut himself.')),
    },
    wirt_pacht: {
      title: tr('Der Wirt legt die Stromrechnung auf den Tisch', 'The landlord puts the electricity bill on the table'),
      text: (c, x) => tr(`${x.name} sagt, er schaffe die Pacht diesen Winter nicht. ${x.warm ? 'Es fällt ihm schwer, das zu sagen.' : 'Er zitiert dazu Seite neun eures Vertrags.'} Die Theke ist jeden Sonntag voll, aber montags bis samstags heizt er für vier Leute und einen Dackel.`, `${x.name} says he cannot manage the rent this winter. ${x.warm ? 'It is hard for him to say so.' : 'He quotes page nine of your contract.'} The bar is full every Sunday, but from Monday to Saturday he is heating it for four people and a dachshund.`),
      options: [
        { label: tr('Die Pacht für den Winter erlassen', 'Waive the rent for the winter'), cost: 'pachtnachlass', run: (c, x) => (adjustMood(c, 0.02), go(c, 'wirt_stammtisch', 1.5, x, { warm: true }), tr('Er sagt nichts und stellt dir ein Bier hin. Es steht ab jetzt immer da, wenn du kommst.', 'He says nothing and puts a beer in front of you. From now on there is always one waiting when you come in.')) },
        { label: tr('Mit ihm zusammen die Wochentage füllen', 'Help him fill the weekdays'), run: outcome([
          { w: 6, run: (c, x) => (supporters(c, 2), go(c, 'wirt_stammtisch', 1.5, x, { warm: true }), tr('Montags Skat, dienstags Strickrunde, mittwochs beides durcheinander. Es ist voll.', 'Cards on Mondays, knitting on Tuesdays, both at once on Wednesdays. It is packed.')) },
          { w: 4, run: (c, x) => (go(c, 'wirt_stammtisch', 1.5, x), tr('Zum Quizabend kommen vier Leute und der Dackel. Der Dackel gewinnt.', 'Four people and the dachshund turn up for quiz night. The dachshund wins.')) },
        ]) },
        { label: tr('Auf dem Vertrag bestehen', 'Insist on the contract'), run: (c, x) => (backing(c, 1), adjustMood(c, -0.02), go(c, 'wirt_stammtisch', 1.5, x, { warm: false }), tr('Er zahlt. Das Bier kostet jetzt zwanzig Cent mehr, und auf dem Schild steht auch, warum.', 'He pays. Beer now costs twenty cents more, and the sign says why.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), go(c, 'wirt_stammtisch', 1.5, x, { warm: false }), tr('Er hat den Winter mit Mantel hinter der Theke verbracht.', 'He spent the winter behind the bar in his coat.')),
    },
    wirt_stammtisch: {
      title: tr('Am Stammtisch wird über dich geredet', 'The regulars are talking about you'),
      text: (c, x) => (x.warm
        ? tr(`${x.name} ruft an, nach Feierabend, leise: „Du solltest wissen, was die da hinten planen. Die wollen dich auf der Versammlung auflaufen lassen. Ich habe nichts gesagt.“`, `${x.name} rings after closing time, in a low voice: "You should know what they are planning back there. They want to show you up at the meeting. You did not hear it from me."`)
        : tr(`Alle am Stammtisch wissen, dass etwas gegen dich geplant ist. Nur du nicht. ${x.name} poliert ein Glas und sagt: „Mich fragt ja keiner.“`, `All the regulars know that something is being planned against you. Everyone except you. ${x.name} polishes a glass and says: "Well, nobody asks me."`)),
      options: [
        { label: tr('Dich selbst an den Stammtisch setzen', 'Sit down at the regulars\' table yourself'), run: outcome([
          { w: (c, x) => (x.warm ? 8 : 4), run: (c, x) => (backing(c, 4), go(c, 'wirt_zapfenstreich', 1.5, x, { warm: true }), tr('Erst ist es still. Dann rückt einer zur Seite. Um zwölf planen sie etwas für dich.', 'At first it goes quiet. Then somebody moves over. By midnight they are planning something for you.')) },
          { w: (c, x) => (x.warm ? 2 : 6), run: (c, x) => (backing(c, -2), go(c, 'wirt_zapfenstreich', 1.5, x), tr('Plötzlich reden alle über das Wetter. Sehr ausführlich.', 'Suddenly everyone is talking about the weather. In great detail.')) },
        ]) },
        { label: tr('Eine Runde für den ganzen Laden', 'A round for the whole place'), cost: 'runde', run: (c, x) => (backing(c, 2), supporters(c, 1), go(c, 'wirt_zapfenstreich', 1.5, x), tr('Man trinkt auf dein Wohl. Ob man es auch meint, zeigt sich auf der Versammlung.', 'They drink your health. Whether they mean it will show at the meeting.')) },
        { label: tr('Reden lassen', 'Let them talk'), run: (c, x) => (backing(c, x.warm ? 0 : -2), go(c, 'wirt_zapfenstreich', 1.5, x), tr(x.warm ? 'Der Wirt redet für dich mit. Das hilft mehr, als du erfährst.' : 'Sie reden. Lange. Und der Wirt poliert.', x.warm ? 'The landlord puts in a word for you. It helps more than you will ever know.' : 'They talk. For a long time. And the landlord polishes.')) },
      ],
      ignore: (c, x) => (backing(c, x.warm ? -1 : -3), go(c, 'wirt_zapfenstreich', 1.5, x), tr('Auf der Versammlung gab es dann sehr viele Fragen, alle gut vorbereitet.', 'There were a great many questions at the meeting, all of them well prepared.')),
    },
    wirt_zapfenstreich: {
      title: tr('Ab zehn soll Ruhe sein', 'Quiet from ten o\'clock'),
      text: (c, x) => tr(`Das Ordnungsamt hat gemessen: Der Torjubel der Kneipe ist lauter als der auf dem Platz. ${x.name} soll um zehn schließen. „Um zehn“, sagt er, „haben die Alten Herren noch nicht einmal fertig geduscht.“`, `The council has taken measurements: goal celebrations in the bar are louder than on the pitch. ${x.name} is supposed to close at ten. "At ten," he says, "the old boys have not even finished showering."`),
      options: [
        { label: tr('Mit den Nachbarn elf Uhr aushandeln', 'Negotiate eleven o\'clock with the neighbours'), run: outcome([
          { w: 6, run: (c, x) => (neighbors(c, 1), adjustMood(c, 0.02), go(c, 'wirt_ruecken', 2, x, { warm: true }), tr('Elf Uhr, Fenster zu, und die Nachbarin bekommt den ersten Kaffee am Morgen.', 'Eleven o\'clock, windows shut, and the lady next door gets the first coffee of the morning.')) },
          { w: 4, run: (c, x) => (neighbors(c, -1), go(c, 'wirt_ruecken', 2, x), tr('Man einigt sich auf halb elf. Und auf „leise“, was jeder anders versteht.', 'They settle on half past ten. And on "quiet", which everyone understands differently.')) },
        ]) },
        { label: tr('Schallschutz einbauen', 'Put in soundproofing'), cost: 'laermschutz', run: (c, x) => (neighbors(c, 2), go(c, 'wirt_ruecken', 2, x, { warm: true }), tr('Drinnen tobt es, draußen hört man Grillen. Eine hat sich beschwert.', 'Inside all hell breaks loose, outside you can hear crickets. One of them has complained.')) },
        { label: tr('Um zehn ist Schluss', 'Closing time is ten'), run: (c, x) => (neighbors(c, 1), adjustMood(c, -0.03), go(c, 'wirt_ruecken', 2, x, { warm: false }), tr('Um zehn geht das Licht aus. Um fünf nach zehn geht es bei ihm in der Garage an.', 'The lights go out at ten. At five past they go on in his garage.')) },
      ],
      ignore: (c, x) => (neighbors(c, -2), go(c, 'wirt_ruecken', 2, x), tr('Zwei Bescheide, drei Anrufe, ein sehr müder Beamter an der Theke. Er trinkt Wasser.', 'Two official letters, three phone calls, one very tired officer at the bar. He is drinking water.')),
    },
    wirt_ruecken: {
      title: tr('Der Wirt kann kein Fass mehr heben', 'The landlord cannot lift a keg any more'),
      text: (c, x) => tr(`${x.name}, ${ageOf(c, x)}, steht schief hinter der Theke. Der Rücken. Der Arzt sagt sechs Wochen Ruhe. ${first(x)} sagt, am Sonntag sei aber Derby.`, `${x.name}, ${ageOf(c, x)}, is standing crooked behind the bar. It is his back. The doctor says six weeks of rest. ${first(x)} says it is derby day on Sunday, though.`),
      options: [
        { label: tr('Die Mannschaft an die Zapfanlage stellen', 'Put the team on the beer taps'), run: (c, x) => (adjustMood(c, 0.03), go(c, 'wirt_tochter', 2, x, { warm: true }), tr('Der Linksverteidiger zapft besser, als er flankt. Niemand sagt es ihm.', 'The left back pulls a better pint than he crosses a ball. Nobody tells him.')) },
        { label: tr('Eine Aushilfe bezahlen', 'Pay for a stand-in'), cost: 'theke', run: (c, x) => (go(c, 'wirt_tochter', 2, x, { warm: true }), tr('Er ruft jeden Abend an und fragt, ob das Fass richtig sitzt. Es sitzt.', 'He rings every evening to ask whether the keg is in properly. It is.')) },
        { label: tr('Er soll selbst wissen, was er tut', 'He should know what he is doing'), run: (c, x) => (adjustMood(c, -0.01), go(c, 'wirt_tochter', 1.5, x, { warm: false }), tr('Er steht das Derby durch. Danach liegt er vier Tage auf dem Billardtisch.', 'He gets through the derby. Then he spends four days lying on the pool table.')) },
      ],
      ignore: (c, x) => (adjustMood(c, -0.02), go(c, 'wirt_tochter', 1.5, x, { warm: false }), tr('Die Kneipe blieb sechs Wochen zu. So ruhig war es hier noch nie. Es gefällt keinem.', 'The bar stayed closed for six weeks. It has never been this quiet. Nobody likes it.')),
    },
    wirt_tochter: {
      title: tr('Eine Neue hinter der Theke', 'A new face behind the bar'),
      text: (c, x) => tr(`${x.name} will aufhören. Seine Tochter ${DAUGHTERS[(c.seed ?? 0) % DAUGHTERS.length]} hat in der Großstadt eine Bar geführt und würde übernehmen: gleiche Theke, gleicher Stammtisch, aber ohne das Hirschgeweih.`, `${x.name} wants to stop. His daughter ${DAUGHTERS[(c.seed ?? 0) % DAUGHTERS.length]} used to run a bar in the big city and would take over: same bar, same regulars' table, but without the antlers.`),
      options: [
        { label: tr('Ihr den Schlüssel geben', 'Give her the key'), run: (c, x) => (handOver(c, x), supporters(c, 2), adjustMood(c, 0.02), note(c, x, tr(`${x.name} hört nach ${c.season - x.s0} Jahren hinter der Theke auf. Seine Tochter übernimmt.`, `${x.name} stops after ${c.season - x.s0} years behind the bar. His daughter takes over.`)), tr('Nach drei Wochen ist sogar donnerstags voll. Das Geweih hängt jetzt in deinem Büro.', 'After three weeks it is even full on Thursdays. The antlers now hang in your office.')) },
        { label: tr('Ja, aber das Geweih bleibt', 'Yes, but the antlers stay'), run: (c, x) => (handOver(c, x), backing(c, 2), note(c, x, tr(`${x.name} gibt die Theke an seine Tochter weiter. Das Geweih bleibt.`, `${x.name} passes the bar on to his daughter. The antlers stay.`)), tr('Sie hängt eine Discokugel daran. Beide Seiten nennen das einen Sieg.', 'She hangs a disco ball from them. Both sides call it a victory.')) },
        { label: tr('Ihm zum Abschied ein Fest geben', 'Throw him a farewell party'), cost: 'fass', run: (c, x) => (handOver(c, x), supporters(c, 2), adjustMood(c, 0.04), note(c, x, tr(`Abschiedsfest für ${x.name}, den Wirt. Zum ersten Mal hat er selbst nicht gezapft.`, `Farewell party for ${x.name}, the landlord. For the first time he did not pull the beer himself.`)), tr('Zum ersten Mal sitzt er vor der Theke. Nach einer Stunde steht er wieder dahinter.', 'For the first time he sits in front of the bar. After an hour he is back behind it.')) },
      ],
      ignore: (c, x) => (handOver(c, x), adjustMood(c, -0.01), note(c, x, tr(`${x.name} hört als Wirt auf. Gesagt hat es dir der Stammtisch.`, `${x.name} stops as landlord. You heard it from the regulars.`)), tr('Sie hat einfach angefangen. Erfahren hast du es, als dein Bier ein Schirmchen hatte.', 'She simply started. You found out when your beer came with a little umbrella.')),
    },
  }),

  // 10 -----------------------------------------------------------------------------------------------------------------
  ...chain(tr('Die Unterschriftenliste', 'The petition'), {
    area: 'verband', cause: (c) => !!angry(c), cast: (c, rng) => ({ ...someone(c, rng, 42, 63), why: angry(c) ?? 'fee' }),
    over: (c, x) => (!x.sure && ANGER[x.why].over && !ANGER[x.why].on(c) ? ANGER[x.why].over : null),
  }, {
    liste: {
      title: tr('An der Theke hängt ein Klemmbrett', 'There is a clipboard by the bar'),
      text: (c, x) => tr(`Vierzehn Unterschriften ${ANGER[x.why].what}. Die erste ist von ${x.name}, die dritte vom Platzwart, die elfte ist ein Pfotenabdruck.`, `Fourteen signatures ${ANGER[x.why].what}. The first is ${x.name}'s, the third the groundsman's, and the eleventh is a paw print.`),
      options: [
        { label: tr('Mit dem Ersten auf der Liste reden', 'Talk to the first name on the list'), run: (c, x) => (backing(c, 1), go(c, 'liste_voll', 0.5, x, { heard: true }), tr('Er hat sich drei Punkte notiert. Zwei davon sind richtig gut, und das ärgert dich am meisten.', 'He has written down three points. Two of them are really good, and that annoys you most.')) },
        { label: tr('Einen Kugelschreiber dazuhängen', 'Hang a pen next to it'), run: outcome([
          { w: 6, run: (c, x) => (supporters(c, 1), go(c, 'liste_voll', 0.5, x, { heard: true }), tr('Der Witz kommt an. Unterschrieben wird trotzdem, aber mit einem Grinsen.', 'The joke goes down well. People still sign, but with a grin.')) },
          { w: 4, run: (c, x) => (go(c, 'liste_voll', 0.5, x), tr('Bis zum Abend ist die erste Seite voll. Der Stift schreibt sehr gut.', 'By the evening the first page is full. It is a very good pen.')) },
        ]) },
        { label: tr('Das Klemmbrett abhängen', 'Take the clipboard down'), run: (c, x) => (backing(c, -2), go(c, 'liste_voll', 0.5, x, { heard: false }), tr('Am nächsten Tag hängen dort drei.', 'The next day there are three of them.')) },
      ],
      ignore: (c, x) => (backing(c, -1), go(c, 'liste_voll', 0.5, x), tr('Aus vierzehn sind vierzig geworden. Auf den hinteren Seiten stehen auch Rezepte.', 'Fourteen have become forty. There are recipes on the back pages as well.')),
    },
    liste_voll: {
      title: tr('Die Liste wird dir überreicht', 'The petition is handed to you'),
      text: (c, x) => tr(`Hundertzwölf Namen ${ANGER[x.why].what}, sauber abgeheftet. ${x.name} übergibt sie dir vor dem Vereinsheim, und zufällig steht dort auch die Zeitung.`, `One hundred and twelve names ${ANGER[x.why].what}, neatly filed. ${x.name} hands it to you outside the clubhouse, and by chance the paper is there too.`),
      options: [
        { label: tr('Vor allen vorlesen und antworten', 'Read it out in front of everyone and answer'), run: outcome([
          { w: (c, x) => (x.heard ? 8 : 5), run: (c, x) => (backing(c, 4), go(c, 'liste_sprecher', 1, x, { heard: true, sure: true }), tr('Du brauchst vierzig Minuten. Recht gibt dir danach nicht jeder, aber alle sind noch da.', 'It takes you forty minutes. Not everyone agrees with you afterwards, but everyone is still there.')) },
          { w: (c, x) => (x.heard ? 2 : 5), run: (c, x) => (backing(c, -2), go(c, 'liste_sprecher', 1, x, { sure: true }), tr('Bei Name siebzehn versprichst du dich. Es ist die Mutter vom Bürgermeister.', 'You mispronounce name number seventeen. It is the mayor\'s mother.')) },
        ]) },
        { label: tr('Einen Sitz für die Mitglieder am Vorstandstisch anbieten', 'Offer the members a seat at the committee table'), run: (c, x) => (backing(c, 2), happy(c, -1), go(c, 'liste_sprecher', 1, x, { heard: true, sure: true }), tr('Damit hat er nicht gerechnet. Er fragt, ob es dort Kaffee gibt.', 'He was not expecting that. He asks whether there will be coffee.')) },
        { label: tr('Danke sagen und sie in den Ordner legen', 'Say thank you and put it in the folder'), run: (c, x) => (backing(c, -3), go(c, 'liste_sprecher', 1, x, { heard: false, sure: true }), tr('Auf dem Foto in der Zeitung sieht man, wie der Ordner zugeht.', 'The photo in the paper shows the folder closing.')) },
      ],
      ignore: (c, x) => (backing(c, -4), go(c, 'liste_sprecher', 1, x, { heard: false, sure: true }), tr('Du warst nicht da. Überreicht wurde sie dann deinem Stuhl. Davon gibt es ein Foto.', 'You were not there. So it was presented to your chair. There is a photo of that.')),
    },
    liste_sprecher: {
      turn: (c, x) => (x.heard ? 'liste_sprecher' : 'liste_kalt'),
      title: tr('Der Mann mit der Liste will helfen', 'The man with the petition wants to help'),
      text: (c, x) => tr(`${x.name} spricht inzwischen für die Mitglieder. Heute bringt er keine Unterschriften mit, sondern achtzehn Leute mit Spaten. „Ihr habt damals zugehört. Was ist zu tun?“`, `${x.name} now speaks for the members. Today he has not brought signatures but eighteen people with spades. "You listened back then. What needs doing?"`),
      options: [
        { label: tr('Den Platz auf Vordermann bringen', 'Get the pitch into shape'), run: (c, x) => (ground(c, 0.08), neighbors(c, 1), go(c, 'liste_rahmen', 3, x, { kind: true }), tr('Ein Samstag, vier Schubkarren, ein Regenwurm namens Günther.', 'One Saturday, four wheelbarrows, one earthworm called Günther.')) },
        { label: tr('Das Sommerfest übernehmen lassen', 'Let them run the summer party'), run: (c, x) => (supporters(c, 3), go(c, 'liste_rahmen', 3, x, { kind: true }), tr('Es gibt eine Hüpfburg und eine Liste, wer wann hüpft. Listen kann er.', 'There is a bouncy castle and a list of who bounces when. He is good at lists.')) },
        { label: tr('Ihm ein Amt im Präsidium nahelegen', 'Suggest he joins the committee'), run: (c, x) => (backing(c, 2), standFor(c, { ...x, age: ageOf(c, x) }, 'gemeinschaft'), go(c, 'liste_rahmen', 3, x, { kind: true }), tr('Er lacht und sagt dann lange nichts. Du hast ihn.', 'He laughs and then says nothing for a long time. You have got him.')) },
      ],
      ignore: (c, x) => (backing(c, -1), go(c, 'liste_rahmen', 3, x), tr('Die achtzehn haben eine Stunde gewartet und dann den Spielplatz an der Kirche gestrichen.', 'The eighteen waited for an hour and then went to paint the playground by the church.')),
    },
    liste_kalt: {
      title: tr('Der Mann mit der Liste sammelt weiter', 'The man with the petition keeps collecting'),
      text: (c, x) => tr(`${x.name} hat die Liste nie weggelegt. Aus hundertzwölf Namen sind zweihundert geworden, und oben steht kein Grund mehr. Oben steht dein Name.`, `${x.name} never put the petition away. One hundred and twelve names have become two hundred, and there is no reason at the top any more. At the top is your name.`),
      options: [
        { label: tr('Ihm eingestehen, dass du hättest zuhören müssen', 'Admit to him that you should have listened'), run: outcome([
          { w: 6, run: (c, x) => (backing(c, 3), go(c, 'liste_rahmen', 2.5, x, { kind: true }), tr('Er sieht auf das Klemmbrett. „Mehr wollte ich doch gar nicht“, sagt er.', 'He looks at the clipboard. "That is all I ever wanted," he says.')) },
          { w: 4, run: (c, x) => (petition(c, { ...x, age: ageOf(c, x), camp: ANGER[x.why].camp }), go(c, 'liste_rahmen', 2.5, x), tr('„Zu spät“, sagt er. Er sagt es freundlich, und das macht es schlimmer.', '"Too late," he says. He says it kindly, which makes it worse.')) },
        ]) },
        { label: tr('Die Namen einzeln anrufen', 'Ring the names one by one'), run: (c, x) => (backing(c, 1), supporters(c, 1), petition(c, { ...x, age: ageOf(c, x), camp: ANGER[x.why].camp }), go(c, 'liste_rahmen', 2.5, x), tr('Nach sechzig Anrufen bist du heiser. Dreizehn lassen sich streichen, einer verkauft dir ein Sofa.', 'After sixty calls you are hoarse. Thirteen have their names taken off, one sells you a sofa.')) },
        { label: tr('Ihn machen lassen', 'Let him get on with it'), run: (c, x) => (backing(c, -3), petition(c, { ...x, age: ageOf(c, x), camp: ANGER[x.why].camp }), go(c, 'liste_rahmen', 2.5, x), tr('Er nickt. „Dann sehen wir uns bei der Wahl.“', 'He nods. "Then I will see you at the election."')) },
      ],
      ignore: (c, x) => (backing(c, -4), petition(c, { ...x, age: ageOf(c, x), camp: ANGER[x.why].camp }), go(c, 'liste_rahmen', 2.5, x), tr('Zweihundertdreißig. Der Pfotenabdruck ist auch wieder dabei.', 'Two hundred and thirty. The paw print is back as well.')),
    },
    liste_rahmen: {
      title: tr('Beim Aufräumen kommt die alte Liste zum Vorschein', 'Clearing out, someone finds the old petition'),
      text: (c, x) => tr(`Hinter dem Kühlschrank lag das Klemmbrett, mit Kaffeerand und Pfotenabdruck. ${x.kind ? `${x.name} steht daneben und muss lachen.` : `${x.name} steht daneben und wartet, was du sagst.`} „Was machen wir damit?“`, `The clipboard was behind the fridge, coffee stain, paw print and all. ${x.kind ? `${x.name} is standing next to you and has to laugh.` : `${x.name} is standing next to you, waiting to hear what you say.`} "What do we do with it?"`),
      options: [
        { label: tr('Rahmen und in den Flur hängen', 'Frame it and hang it in the corridor'), run: (c, x) => (backing(c, 3), note(c, x, tr(`Die Unterschriftenliste von ${x.name} hängt jetzt gerahmt im Flur.`, `${x.name}'s petition now hangs framed in the corridor.`)), tr('Darunter steht: „So geht Verein.“ Der Hund hat seinen Platz in der Mitte.', 'Underneath it says: "This is how a club works." The dog has its place in the middle.')) },
        { label: tr('Sie ihm schenken', 'Give it to him'), run: (c, x) => (supporters(c, 2), note(c, x, tr(`${x.name} bekommt die alte Unterschriftenliste geschenkt. Ihr seid quitt.`, `${x.name} is given the old petition as a present. You are even.`)), tr('Er faltet sie zusammen und steckt sie in die Brusttasche. Ihr seid quitt.', 'He folds it up and puts it in his breast pocket. You are even.')) },
        { label: tr('Die Rückseite als Einkaufszettel nehmen', 'Use the back as a shopping list'), run: (c, x) => (adjustMood(c, 0.02), backing(c, -1), note(c, x, tr('Die alte Unterschriftenliste ist jetzt ein Einkaufszettel: Kreide, Senf, Kabelbinder.', 'The old petition is now a shopping list: chalk, mustard, cable ties.')), tr('Kreide, Senf, Kabelbinder. Nicht alle finden das so lustig wie du.', 'Chalk, mustard, cable ties. Not everyone finds it as funny as you do.')) },
      ],
      ignore: (c, x) => (note(c, x, tr('Die alte Unterschriftenliste ist wieder hinter den Kühlschrank gerutscht.', 'The old petition has slipped back behind the fridge.')), tr('Sie ist wieder hinter den Kühlschrank gerutscht. Der brummt seitdem etwas leiser.', 'It has slipped back behind the fridge. Which has been humming a little more quietly since.')),
    },
  }),
});
