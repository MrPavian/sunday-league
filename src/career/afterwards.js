// Wie es weitergeht (ROADMAP 79, Nutzerwunsch 2026-12-28): Auf die Lebenswege folgt Wochen später eine zweite Geschichte.
//  - Der Gerettete vom Spielfeldrand kommt wieder, lädt ein oder sammelt für den Verein und bleibt als Stammgast.
//  - Nach einem Todesfall meldet sich die Familie: meist mit einem Erinnerungsstück, seltener mit einem Erbe zwischen 100 € und 1 Mio. €.
//  - Wer eine Depression überstanden hat, will für andere da sein.
// Alles hängt am selben Schalter wie die Lebenswege (LIFEPATHS.on, farewell.js). Keine beste Antwort: Beim Nachlass wirkt jede
// Entscheidung gleich auf die Stimmung.
// Quelle: durchschnittliche Spende 46 € (Deutscher Spendenrat für 2025,
// https://www.evangelisch.de/inhalte/252938/18-02-2026/spendenbilanz-2025-weniger-spender-hoehere-einzelbetraege).
// Erbe: Grenzen und „hohe Summen sehr selten“ sind Nutzervorgabe (2026-12-28), die Anteile je Stufe Spielwerte. Zahlen für Sportvereine
// gibt es nicht. Zum Vergleich private Erbschaften 2002–2017: unterstes Prozent 750 €, Mitte 32.148 €, oberstes Prozent 772.400 €
// (DIW Wochenbericht 5/2021, https://www.diw.de/documents/publikationen/73/diw_01.c.809862.de/21-5-2.pdf). Gemeinnützige Vereine
// zahlen darauf keine Erbschaftsteuer (§ 13 Abs. 1 Nr. 16 ErbStG), die Summe kommt also ganz an.
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { personName } from '../data/origins.js';
import { humanClub } from './career.js';
import { adjustForm, adjustMood } from './events.js';
import { heavyOn } from './farewell.js';
import { book } from './finances.js';
import { HEALTH, setEvent } from './health.js';
import { first } from './outcomes.js';
import { chronicle } from './sagas.js';

export const AFTER = {
  donation: 46,
  thanks: 6, estate: 5, ear: 8, // Wochen bis zur Fortsetzung (Spielwerte)
  money: 0.25, // Anteil der Nachlässe mit Geld (Spielwert)
  sums: [[0.6, 100], [0.3, 1000], [0.09, 10000], [0.01, 100000]], // [Anteil, von], jede Stufe reicht bis zum Zehnfachen
  spend: 1000, big: 100000, // so viel kosten Trikots oder Fest höchstens; ab hier steht es in der Zeitung (Spielwerte)
  guests: [12, 25], savedAge: [55, 70], // Spielwerte
};
const eur = (n) => tr(`${n.toLocaleString('de-DE')} €`, `€${n.toLocaleString('en-GB')}`);
const hashSeed = (...parts) => parts.reduce((h, p) => (Math.imul(h ^ p, 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x3d4d51cb);
const own = (c, salt) => createRng(hashSeed(c.seed ?? 0, c.season ?? 1, c.round ?? 0, salt));

// Vormerken: in so vielen Spielwochen, notfalls in der nächsten Saison.
export function later(c, id, weeks, ctx) {
  const n = c.fixtures.length;
  const over = c.round + weeks >= n;
  (c.later ??= []).push({ id, ctx, season: c.season + (over ? 1 : 0), round: over ? Math.min(n - 2, c.round + weeks - n) : c.round + weeks });
}

// Jede Woche, wenn keine andere Entscheidung ansteht (healthWeek).
export function laterWeek(c) {
  const due = (x) => c.season > x.season || (c.season === x.season && c.round >= x.round);
  for (;;) {
    const i = (c.later ?? []).findIndex(due);
    if (i < 0) return false;
    const [x] = c.later.splice(i, 1);
    if (x.id.startsWith('nachlass') && !heavyOn(c)) continue;
    if (x.id === 'offenes_ohr' && !humanClub(c).squad.includes(x.ctx.s)) continue;
    return setEvent(c, x.id, x.ctx, x.ctx.s != null ? [x.ctx.s] : []);
  }
}

// Der Mann vom Spielfeldrand (health.js collapse).
export function saved(c) {
  const rng = own(c, 11);
  const age = rng.int(...AFTER.savedAge);
  later(c, 'gerettet_dank', AFTER.thanks, { name: personName(rng, age), age });
}

// Summe eines Erbes: erst die Stufe, darin gleichmäßig nach Größenordnung, auf zwei Stellen gerundet (340 €, 2.700 €, 81.000 €).
export function estateSum(rng) {
  let r = rng.next();
  const [, from] = AFTER.sums.find(([share]) => (r -= share) < 0) ?? AFTER.sums[0];
  const sum = from * 10 ** rng.next();
  const step = 10 ** (Math.floor(Math.log10(sum)) - 1);
  return Math.round(sum / step) * step;
}

// Post von der Familie (farewell.js).
export function estate(c, x) {
  const rng = own(c, 13);
  const money = rng.chance(AFTER.money);
  const ctx = { name: x.name, female: !!x.female, elder: x.elder ?? null, role: x.role ?? null };
  if (money) later(c, 'nachlass_geld', AFTER.estate, { ...ctx, sum: estateSum(rng) });
  else later(c, 'nachlass_stueck', AFTER.estate, ctx);
}

const MEMENTO = {
  gruender: tr('das Protokollbuch der Gründungsversammlung', 'the minutes book of the founding meeting'),
  urgestein: tr('ein Fotoalbum vom Verein, jede Seite von Hand beschriftet', 'a photo album of the club, every page captioned by hand'),
  platzwart: tr('den alten Kreidewagen', 'the old line marker'),
  zaun: tr('die Thermoskanne vom Zaun und einen Vereinsschal', 'the flask from the fence and a club scarf'),
  kassierer: tr('die Geldkassette vom Eingang', 'the cash box from the gate'),
  jugend: tr('eine zerkratzte Trillerpfeife', 'a scratched whistle'),
  fahrer: tr('ein Fahrtenbuch mit allen Auswärtsspielen', 'a logbook of every away trip'),
  gerettet: tr('den Vereinsschal aus dem Flur', 'the club scarf from the hallway'),
  amt: tr('den Vereinsschlüssel und ein Notizbuch voller Handgriffe', 'the club key and a notebook full of tricks of the trade'),
  spieler: tr('ein altes Trikot mit Grasflecken', 'an old shirt with grass stains'),
};
const mementoOf = (x) => MEMENTO[x.elder] ?? (x.role ? MEMENTO.amt : MEMENTO.spieler);

export const AFTER_EVENTS = {
  gerettet_dank: {
    weight: 0,
    needs: () => null, // wird nie gezogen, nur gesetzt (laterWeek)
    text: (c, x) =>
      tr(
        `Am Zaun steht der Mann, der beim Training zusammengebrochen war. Er heißt ${x.name}, geht wieder jeden Tag spazieren und sagt: „Ohne euch stünde ich nicht hier.“ Er möchte etwas zurückgeben.`,
        `The man who collapsed during training is standing at the fence. His name is ${x.name}, he goes for a walk every day again, and he says: "Without you I wouldn't be here." He would like to give something back.`,
      ),
    options: [
      {
        label: tr('Seine Einladung zum Essen annehmen', 'Accept his invitation to dinner'),
        effect: (c, x) => (stays(c, x), adjustMood(c, 0.06), tr('Seine Frau kocht für die ganze Mannschaft. Beim Nachtisch wird es kurz still, dann stoßen alle an.', 'His wife cooks for the whole team. Over dessert it goes quiet for a moment, then everyone raises a glass.')),
      },
      {
        label: tr('Eine Spende für den Verein vorschlagen', 'Suggest a donation to the club'),
        effect: (c, x) => {
          stays(c, x);
          const h = (c.health ??= {});
          const guests = h.aed ? own(c, 17).int(...AFTER.guests) : Math.ceil(HEALTH.aed / AFTER.donation);
          const sum = guests * AFTER.donation;
          book(c, tr(`Spenden statt Geschenke (${x.name})`, `Donations instead of presents (${x.name})`), sum);
          const told = tr(`Zu seinem Geburtstag wünscht er sich keine Geschenke, sondern Geld für den Verein. ${guests} Gäste geben zusammen ${eur(sum)}.`, `For his birthday he asks for no presents, only money for the club. Together, ${guests} guests give ${eur(sum)}.`);
          if (h.aed) return told;
          h.aed = c.season;
          book(c, tr('Defibrillator fürs Vereinsheim', 'Defibrillator for the clubhouse'), -HEALTH.aed);
          return `${told} ${tr('Davon hängt jetzt ein Defibrillator neben der Tür.', 'It pays for the defibrillator that now hangs next to the door.')}`;
        },
      },
      {
        label: tr('Ihn zum nächsten Heimspiel einladen', 'Invite him to the next home game'),
        effect: (c, x) => (stays(c, x), adjustMood(c, 0.03), tr('Er kommt eine Stunde zu früh und geht als Letzter. „Bis nächsten Sonntag“, sagt er.', 'He arrives an hour early and is the last to leave. "See you next Sunday," he says.')),
      },
    ],
  },

  nachlass_geld: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c, x) =>
      x.sum >= AFTER.big
        ? tr(
            `Ein Brief vom Nachlassgericht. ${x.name} hat dem Verein ${eur(x.sum)} vererbt. Ihr lest die Zahl dreimal, dann wird es still im Raum. Niemand hat davon gewusst. Dabei liegt ein Zettel: „Macht etwas daraus, das bleibt.“`,
            `A letter from the probate court. ${x.name} has left the club ${eur(x.sum)}. You read the figure three times, then the room falls silent. Nobody had any idea. With it comes a note: "Make something of it that lasts."`,
          )
        : tr(
            `Post von der Familie: ${x.name} hat dem Verein ${eur(x.sum)} vererbt. Dabei liegt ein Zettel: „Macht etwas daraus, das bleibt.“`,
            `A letter from the family: ${x.name} has left the club ${eur(x.sum)}. With it comes a note: "Make something of it that lasts."`,
          ),
    options: [
      {
        label: (c, x) => tr(`Bälle und Trikots für die Jugend kaufen (${eur(spent(x))})`, `Buy balls and shirts for the youth teams (${eur(spent(x))})`),
        effect: (c, x) => {
          left(c, x);
          book(c, tr('Bälle und Trikots für die Jugend', 'Balls and shirts for the youth teams'), -spent(x));
          for (const k of c.youth?.kids ?? []) k.joy = Math.min(1, (k.joy ?? 0.5) + 0.1);
          return tr('Die Kleinen ziehen die neuen Trikots gar nicht mehr aus. Am Ballschrank steht jetzt ein Name.', "The little ones won't take their new shirts off. The ball cupboard now bears a name.") + rest(x);
        },
      },
      {
        label: (c, x) => tr(`Ein Fest für alle geben, die ${x.female ? 'sie' : 'ihn'} kannten (${eur(spent(x))})`, `Hold a party for everyone who knew ${x.female ? 'her' : 'him'} (${eur(spent(x))})`),
        effect: (c, x) => {
          left(c, x);
          book(c, tr(`Fest zur Erinnerung an ${x.name}`, `Party in memory of ${x.name}`), -spent(x));
          return tr('Es kommen Leute, die man seit Jahren nicht gesehen hat. Bis spät werden Geschichten erzählt.', 'People turn up whom nobody has seen for years. Stories are told until late.') + rest(x);
        },
      },
      {
        label: tr('Zurücklegen für schlechte Zeiten', 'Put it aside for hard times'),
        effect: (c, x) => (left(c, x), tr('Im Kassenbuch steht jetzt eine eigene Zeile mit dem Namen. Angefasst wird sie nur, wenn es sein muss.', 'The account book now has a line of its own with the name. It will only be touched if it has to be.')),
      },
    ],
  },

  nachlass_stueck: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c, x) => tr(`Die Familie von ${x.name} kommt vorbei und bringt ${mementoOf(x)}. „Das gehört hierher“, sagen sie.`, `The family of ${x.name} drops by and brings ${mementoOf(x)}. "This belongs here," they say.`),
    options: [
      {
        label: tr('Einen Ehrenplatz im Vereinsheim geben', 'Give it a place of honour in the clubhouse'),
        effect: (c, x) => {
          warm(c);
          const d = c.farewell?.dead?.find((y) => y.name === x.name);
          if (d) d.memento = { elder: x.elder, role: x.role };
          return tr('Der Platz ist gleich neben dem Foto. Wer neu im Verein ist, fragt danach, und jedes Mal erzählt es ein anderer.', 'The spot is right next to the photo. Newcomers to the club ask about it, and every time somebody else tells the story.');
        },
      },
      {
        label: tr('Der Familie lassen und nur ein Foto davon aufhängen', 'Let the family keep it and just hang up a photo of it'),
        effect: (c) => (warm(c), tr('Die Tochter nimmt es wieder mit. Man merkt, dass sie froh darüber ist.', 'The daughter takes it home again. You can tell that she is glad.')),
      },
      {
        label: tr('Die Familie zum nächsten Heimspiel einladen', 'Invite the family to the next home game'),
        effect: (c, x) => (warm(c), tr(`Sie sitzen dort, wo ${x.female ? 'sie' : 'er'} immer war. Nach dem Abpfiff kommt jeder Spieler einmal vorbei und gibt ihnen die Hand.`, `They sit where ${x.female ? 'she' : 'he'} always used to be. After the final whistle every player comes over and shakes their hands.`)),
      },
    ],
  },

  offenes_ohr: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c, x) => tr(`${first(c, x.s)} nimmt dich nach dem Training zur Seite. „Damals hat mir geholfen, dass jemand gefragt hat. Das würde ich gern für andere machen.“`, `${first(c, x.s)} takes you aside after training. "Back then it helped me that somebody asked. I'd like to do that for others."`),
    options: [
      {
        label: tr('Ihn zum Ansprechpartner der Mannschaft machen', 'Make him the person the team can talk to'),
        effect: (c, x) => ((c.health ??= {}).talk = x.s, adjustMood(c, 0.03), tr('An der Kabinentür hängt jetzt seine Nummer. In der ersten Woche rufen zwei an.', 'His number now hangs on the dressing room door. Two people call in the first week.')),
      },
      {
        label: tr('Einmal im Monat Kaffee nach dem Training, für alle', 'Coffee after training once a month, for everyone'),
        effect: (c) => (adjustMood(c, 0.05), tr('Beim ersten Mal kommen vier, beim zweiten Mal elf. Über Fußball redet kaum einer.', 'Four turn up the first time, eleven the second. Hardly anyone talks about football.')),
      },
      {
        label: tr('Ihm danken. Er soll zuerst auf sich achten', 'Thank him, but he should look after himself first'),
        effect: (c, x) => (adjustForm(c, x.s, 0.3), tr(`${first(c, x.s)} überlegt und nickt. Fragen will er trotzdem, wenn jemand still wird.`, `${first(c, x.s)} thinks it over and nods. He'll still ask when somebody goes quiet.`)),
      },
    ],
  },
};
const warm = (c) => adjustMood(c, 0.03);
function left(c, x) {
  warm(c);
  book(c, tr(`Erbe von ${x.name}`, `Bequest from ${x.name}`), x.sum);
  if (x.sum < AFTER.big) return;
  const line = tr(`${x.name} vererbt dem Verein ${eur(x.sum)}.`, `${x.name} leaves the club ${eur(x.sum)}.`);
  chronicle(c, line, 'erbe');
  (c.pendingNews ??= []).push(`${tr('Kreisblatt', 'District Gazette')}: ${line}`);
}
const spent = (x) => Math.min(x.sum, AFTER.spend);
const rest = (x) => (x.sum > spent(x) ? ` ${tr(`Die übrigen ${eur(x.sum - spent(x))} gehen in die Kasse.`, `The remaining ${eur(x.sum - spent(x))} go into the kitty.`)}` : '');
// Der Gerettete gehört ab jetzt zu den guten Seelen des Vereins (farewell.js elders).
function stays(c, x) {
  const el = (c.elders ??= { list: [], n: 0 });
  el.list.push({ id: el.n++, kind: 'gerettet', name: x.name, female: false, age: x.age, since: c.season ?? 1 });
}
// Für das Museum: das Erinnerungsstück im Wortlaut der eingestellten Sprache.
export const mementoText = (d) => (d.memento ? tr(`Wir bewahren ${mementoOf(d.memento)} auf.`, `We look after ${mementoOf(d.memento)}.`) : '');
