// Spieltag auf der Tribüne (ROADMAP 84 e): Beim Heimspiel sitzt ein Gast neben dem Präsidenten, in der Pause gibt es eine kurze
// Entscheidung – ohne Eingriff in Taktik und Aufstellung. Wie der Nachmittag ankommt, hängt am Ergebnis. Alle Zahlen sind Spielwerte.
//
// Zustand: c.desk.stand = { season, round, guest, half, text, sponsor } (sponsor: id der Firma, deren Chef heute zu Gast ist)
import { tr } from '../core/i18n.js';
import { humanClub, humanFixture } from './career.js';
import { desk, deskOn, deskRng } from './desk.js';
import { backing, earn, happy, neighbors, pay, price, supporters, youth } from './deskmatters.js';
import { adjustMood } from './events.js';
import { MEET } from './sponsormeet.js';
import { adjustRel, bossOf } from './sponsors.js';

export const STAND = { win: 0.75, draw: 0.5, loss: 0.3, round: 0.15, talk: 0.25 };

// Der Sponsor, der heute neben dem Präsidenten sitzen könnte: wer in der Kasse schon eingeladen wurde (sponsormeet.js), sonst der unzufriedenste.
// Der Platz neben dem Präsidenten zählt halb so viel wie eine Einladung und kostet dafür keinen Termin.
const sponsorGuest = (c) => {
  if (!deskOn(c, 'sponsor') || !c.sponsors?.length) return null;
  return c.sponsors.find((s) => s.guest === c.season * 100 + c.round) ?? c.sponsors.reduce((a, b) => ((b.rel ?? 50) < (a.rel ?? 50) ? b : a));
};
const seated = (c) => c.sponsors?.find((s) => s.id === c.desk?.stand?.sponsor);
const who = (c) => bossOf(seated(c)) || seated(c).name;

// win/lose: was passiert, wenn der Nachmittag gelingt oder nicht.
export const GUESTS = {
  nachbar: {
    name: tr('Die Nachbarin von gegenüber', 'The neighbour opposite'), note: tr('Lärm und Parkplätze', 'Noise and parking'),
    win: (c) => (neighbors(c, 1), tr('Die Nachbarin hat mitgesungen und will wiederkommen.', 'The neighbour sang along and wants to come again.')),
    lose: () => tr('Die Nachbarin fand es laut. Sie hatte ein Messgerät dabei.', 'The neighbour thought it was loud. She had brought a meter.'),
  },
  rathaus: {
    name: tr('Jemand aus dem Rathaus', 'Someone from the town hall'), note: tr('ein Zuschuss, wenn es gut läuft', 'a grant if things go well'), to: 8,
    win: (c) => (earn(c, tr('Zuschuss der Gemeinde', 'Grant from the council'), 'rathaus'), tr('Das Rathaus ist angetan: Es gibt einen kleinen Zuschuss.', 'The town hall is taken with it: there is a small grant.')),
    lose: () => tr('Das Rathaus nimmt eine Bratwurst und viele Grüße mit. Mehr nicht.', 'The town hall leaves with a sausage and best wishes. Nothing more.'),
  },
  verband: {
    name: tr('Ein Mann vom Verband', 'A man from the association'), note: tr('Ansehen im Kreis', 'Standing in the district'), from: 2,
    win: (c) => (backing(c, 2), tr('Der Verband lobt den Verein öffentlich. Das hören die Mitglieder gern.', 'The association praises the club in public. The members like to hear that.')),
    lose: () => tr('Der Mann vom Verband hat zwölf Mängel notiert, einen davon doppelt.', 'The man from the association noted twelve faults, one of them twice.'),
  },
  jugend: {
    name: tr('Die Jugendtrainer', 'The youth coaches'), note: tr('Dank für die Arbeit mit den Talenten', 'A thank-you for working with the talents'),
    win: (c) => (youth(c, 0.012), tr('Die Jugendtrainer gehen mit neuen Ideen nach Hause.', 'The youth coaches go home with new ideas.')),
    lose: (c) => (youth(c, 0.004), tr('Die Jugendtrainer haben höflich nichts gesagt.', 'The youth coaches politely said nothing.')),
  },
  sponsor: {
    name: (c) => ((s) => (bossOf(s) ? `${bossOf(s)} (${s.name})` : s.name))(sponsorGuest(c)), note: tr('Sponsor: bleibt lieber dabei, wenn er sich wohlfühlt', 'Sponsor: more likely to stay if made welcome'), if: (c) => !!sponsorGuest(c),
    win: (c) => (adjustRel(seated(c), MEET.guest.win / 2), tr(`${who(c)} hat den Nachmittag genossen und fragt schon nach dem nächsten Heimspiel.`, `${who(c)} enjoyed the afternoon and is already asking about the next home game.`)),
    lose: (c) => (adjustRel(seated(c), MEET.guest.loss / 2), tr(`${who(c)} hat öfter aufs Handy geschaut als aufs Feld.`, `${who(c)} looked at the phone more often than at the pitch.`)),
  },
  fans: {
    name: tr('Niemand: ab in den Fanblock', 'Nobody: join the fans'), note: tr('nah bei den Leuten', 'close to the people'),
    win: (c, rng) => (rng.chance(0.35) && supporters(c, 1), adjustMood(c, 0.01), tr('Der Präsident hat im Fanblock gesungen. Falsch, aber laut.', 'The president sang with the fans. Off key, but loud.')),
    lose: (c) => (adjustMood(c, 0.01), tr('Im Fanblock wurde diskutiert. Der Präsident hat zugehört.', 'There was a debate among the fans. The president listened.')),
  },
};
export const guestsFor = (c) => Object.keys(GUESTS).filter((id) => (c.level ?? 1) >= (GUESTS[id].from ?? 1) && (c.level ?? 1) <= (GUESTS[id].to ?? 12) && (!GUESTS[id].if || GUESTS[id].if(c)));
export const guestName = (c, id) => (typeof GUESTS[id].name === 'function' ? GUESTS[id].name(c) : GUESTS[id].name);

const today = (c) => (c.desk?.stand?.season === c.season && c.desk.stand.round === c.round ? c.desk.stand : null);
const state = (c) => today(c) ?? (desk(c).stand = { season: c.season, round: c.round, guest: null, half: null, text: null });
export const standOf = today;
const atHome = (c) => humanFixture(c)?.home === humanClub(c).id;
export const standOpen = (c) => deskOn(c, 'stand') && !!c.week && !c.week.breakWeek && !!humanFixture(c) && !humanFixture(c).result;
export const canSeat = (c) => standOpen(c) && atHome(c);

export function seat(c, id) {
  if (!canSeat(c) || !guestsFor(c).includes(id)) return false;
  const s = state(c);
  s.guest = s.guest === id ? null : id;
  if (s.guest === 'sponsor') s.sponsor = sponsorGuest(c).id;
  return true;
}

// --- Pause ------------------------------------------------------------------------------------------------------------
const lead = (score) => Math.sign(score[0] - score[1]);
export const HALF = {
  runde: { label: tr('Eine Runde für den Block ausgeben', 'Buy the stand a round'), cost: 'runde', if: (c) => atHome(c), run: (c, s, rng) => ((s.bonus = STAND.round), rng.chance(0.25) && supporters(c, 1), tr('Applaus für den Präsidenten. Der Zapfer bekommt auch welchen.', 'Applause for the president. The barman gets some too.')) },
  gast: { label: tr('In Ruhe mit dem Gast reden', 'Have a proper chat with the guest'), if: (c, s) => !!s?.guest && s.guest !== 'fans', run: (c, s) => ((s.bonus = STAND.talk), tr('Ihr redet über alles, nur nicht über Fußball. Das kommt gut an.', 'You talk about everything except football. It goes down well.')) },
  kabine: {
    label: tr('Kurz in die Kabine gehen', 'Pop into the dressing room'),
    run: (c, s, rng, score) => {
      if (lead(score) >= 0) return happy(c, -4), adjustMood(c, 0.015), tr('Du sagst „weiter so“. Der Trainer schaut auf die Uhr.', 'You say "keep it up". The manager looks at his watch.');
      if (rng.chance(0.5)) return adjustMood(c, 0.04), tr('Zwei Sätze, dann bist du wieder draußen. Drinnen klatscht jemand.', 'Two sentences and you are out again. Someone claps inside.');
      return happy(c, -9), adjustMood(c, -0.01), tr('Der Trainer hört auf zu reden, als du hereinkommst. Und fängt erst wieder an, als du gehst.', 'The manager stops talking when you come in. And only starts again when you leave.');
    },
  },
  presse: {
    label: tr('Dem Kreisblatt etwas sagen', 'Say something to the District Gazette'),
    run: (c, s, rng, score) => {
      if (lead(score) >= 0) return backing(c, 1), tr('„Der Präsident strahlt“, steht später im Kreisblatt.', '"The president beams," the District Gazette writes later.');
      if (rng.chance(0.5)) return backing(c, 2), tr('„Wir geben nie auf“ – das wird die Überschrift.', '"We never give up" becomes the headline.');
      return backing(c, -2), tr('Ein Halbsatz zu viel. Er wird die Überschrift.', 'Half a sentence too many. It becomes the headline.');
    },
  },
  sitzen: { label: tr('Sitzen bleiben und Kaffee trinken', 'Stay put and have a coffee'), run: () => tr('Der Kaffee ist dünn, die Aussicht gut.', 'The coffee is weak, the view is good.') },
};

export const halfDue = (c) => standOpen(c) && !state(c).half;
export const halfOptions = (c) => Object.entries(HALF).filter(([, h]) => !h.if || h.if(c, today(c))).map(([id, h]) => ({ id, label: h.label, cost: h.cost ? price(c, h.cost) : 0, off: !!h.cost && c.cash < price(c, h.cost) }));

// score: eigene Tore zuerst. Liefert den Satz, der dabei herauskommt.
export function halfChoice(c, id, score) {
  if (!halfDue(c) || !halfOptions(c).some((o) => o.id === id && !o.off)) return null;
  const s = state(c);
  s.half = id;
  if (HALF[id].cost) pay(c, tr('Eine Runde für den Block', 'A round for the stand'), HALF[id].cost);
  return (s.text = HALF[id].run(c, s, deskRng(c, 411), score));
}

// Nach dem Spieltag (c.round zählt schon weiter): Wie hat es dem Gast gefallen?
export function finishRound(c) {
  const s = c.desk?.stand;
  if (!deskOn(c, 'stand') || !s?.guest || s.season !== c.season || s.round !== c.round - 1) return;
  const me = humanClub(c).id;
  const f = (c.fixtures[s.round] ?? []).find((x) => x.result && x.home === me);
  if (!f || (s.guest === 'sponsor' && !seated(c))) return;
  const d = f.result.home - f.result.away;
  const p = (d > 0 ? STAND.win : d === 0 ? STAND.draw : STAND.loss) + (s.bonus ?? 0);
  const g = GUESTS[s.guest];
  const rng = deskRng(c, 433);
  c.week?.chat?.push({ from: null, text: `${tr('Auf der Tribüne', 'In the stand')}: ${rng.chance(p) ? g.win(c, rng) : g.lose(c)}`, time: 'Mo 09:20' });
}
