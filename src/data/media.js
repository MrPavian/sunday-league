// Medien und ihre Leute (ROADMAP 80, Nutzerwunsch 2027-01-01): Unten kommt das Kreisblatt, oben das Fernsehen und die bundesweite Presse. Alle Namen sind
// erfunden. from/to – Ligen (1 Freizeitliga … 9 Regionalliga, 10 3. Liga, 12 1. Liga), w – Gewicht bei der Auswahl (cup: im Bundespokal), tone – Art zu
// fragen (interviews.js BY_TONE), tv – hat einen Moderatorentisch (render/tvtable.js). Ligen, Gewichte, Farben und Aussehen sind Spielwerte; echt ist, dass ab der 3. Liga
// jedes Spiel live im Fernsehen kommt (https://www.dfb.de/news/detail/magentasport-sichert-sich-komplette-live-exklusivitaet-bis-2027-244970/).
import { tr } from '../core/i18n.js';

const NAVY = 0x2c3a63, GREY = 0x4a4f57, DARK = 0x2b2f36;
// Aussehen: Haut, Haar, Frisur (player/model.js FRISUREN), Bart, Bauch, Größe
const look = (skin, hair, style, more) => ({ skin, hair, style, bald: false, beard: false, belly: 0.12, height: 1, ...more });
const LIGHT = 0xf1d0b5, FAIR = 0xe6b894, OLIVE = 0xd29f7a, BROWN = 0xb57c55, DEEP = 0x8d5a3b;

export const MEDIA = [
  {
    id: 'blatt', name: tr('Kreisblatt', 'The Gazette'), from: 1, to: 8, w: 3, tone: 'lokal', mic: 0x3b4252, suit: [0x8a6a45, DARK],
    people: [
      { name: 'Hella Brömmel', look: look(LIGHT, 0x8a8a8a, 'bun', { height: 0.95 }) },
      { name: 'Ottokar Pietz', look: look(FAIR, 0x8a8a8a, 'short', { bald: true, beard: true, belly: 0.35 }) },
      { name: 'Jannis Wiegold', look: look(LIGHT, 0x7a5230, 'curly') },
    ],
  },
  {
    id: 'welle', name: tr('Radio Kanalwelle', 'Radio Canal Wave'), from: 3, to: 9, w: 1.5, tone: 'funk', mic: 0xe08a1e, suit: [0x2f7d6b, DARK],
    people: [
      { name: 'Ruth Sandkuhle', look: look(FAIR, 0x7a5230, 'long', { height: 0.96 }) },
      { name: 'Timo Ackerschott', look: look(LIGHT, 0x4a3222, 'undercut', { beard: true }) },
    ],
  },
  {
    id: 'netz', name: tr('Nebenplatz live', 'Pitch Two Live'), from: 5, to: 9, w: 1.5, tone: 'funk', mic: 0x2f6fb5, suit: [0x5b3f8c, DARK],
    people: [
      { name: 'Leonie Farwick', look: look(LIGHT, 0xc9a25a, 'ponytail', { height: 0.96 }) },
      { name: 'Deniz Karabey', look: look(OLIVE, 0x1a1a1a, 'short', { beard: true }) },
    ],
  },
  {
    id: 'kurier', name: tr('Hügelland-Kurier', 'Hill Country Courier'), from: 7, to: 10, w: 2, tone: 'klug', mic: 0x3b4252, suit: [GREY, DARK],
    people: [
      { name: 'Gernot Hasselbrink', look: look(FAIR, 0x8a8a8a, 'sidepart', { belly: 0.25 }) },
      { name: 'Ayla Toprakli', look: look(OLIVE, 0x2a1d14, 'long', { height: 0.95 }) },
    ],
  },
  {
    id: 'abstauber', name: tr('Der Abstauber', 'The Tap-In'), from: 9, to: 12, w: 1.5, tone: 'klug', mic: 0x3b4252, suit: [0x7a2f2f, DARK],
    people: [
      { name: 'Konrad Velten-Moor', look: look(LIGHT, 0x4a3222, 'curly', { beard: true }) },
      { name: 'Swantje Ihlow', look: look(LIGHT, 0xc9a25a, 'bun', { height: 0.97 }) },
    ],
  },
  {
    id: 'schlagzeile', name: tr('Schlagzeile', 'The Splash'), from: 10, to: 12, w: 1, tone: 'boulevard', mic: 0xd9342b, suit: [0xb8452f, DARK],
    people: [
      { name: 'Rocco Bitterlich', look: look(OLIVE, 0x1a1a1a, 'mullet') },
      { name: 'Marisa Stromkuhl', look: look(FAIR, 0x7a2f1c, 'long', { height: 0.96 }) },
    ],
  },
  {
    id: 'weitsicht', name: tr('Die Weitsicht', 'The Long View'), from: 11, to: 12, w: 1, tone: 'klug', mic: 0x3b4252, suit: [0x3f4a3a, DARK],
    people: [{ name: 'Dunja Ehrenpreis', look: look(BROWN, 0x1a1a1a, 'coils', { height: 0.97 }) }],
  },
  {
    id: 'tribuene', name: tr('Tribüne Eins', 'Stand One'), from: 10, to: 12, w: 4, tone: 'tv', tv: true, mic: 0x1fa3c4, suit: [NAVY, NAVY],
    people: [
      { name: 'Nele Vossberg', look: look(LIGHT, 0x7a5230, 'ponytail', { height: 0.97 }) },
      { name: 'Malik Odukoya', look: look(DEEP, 0x1a1a1a, 'short') },
    ],
    hosts: [
      { name: 'Esther Lindqvist', look: look(LIGHT, 0xc9a25a, 'long', { height: 0.97 }) },
      { name: 'Carsten Wiedenhoff', look: look(FAIR, 0x4a3222, 'sidepart') },
    ],
    experts: [
      { name: 'Bodo Kranzler', look: look(FAIR, 0x8a8a8a, 'short', { belly: 0.3 }) },
      { name: 'Silke Hartenfels', look: look(LIGHT, 0x4a3222, 'bun') },
      { name: 'Stjepan Vukelja', look: look(OLIVE, 0x2a1d14, 'undercut', { beard: true, height: 1.03 }) },
    ],
  },
  {
    id: 'bundesfunk', name: tr('Bundesfunk', 'Federal Broadcast'), from: 10, to: 12, w: 2, cup: 12, tone: 'tv', tv: true, mic: 0xe8eef0, suit: [0x5a6270, DARK],
    people: [{ name: 'Friederike Almstedt', look: look(FAIR, 0x8a8a8a, 'sidepart', { height: 0.96 }) }],
    hosts: [{ name: 'Henning Quast', look: look(LIGHT, 0x8a8a8a, 'sidepart', { beard: true }) }],
    experts: [
      { name: 'Toni Abendroth', look: look(OLIVE, 0x4a3222, 'curly') },
      { name: 'Frauke Dellwig', look: look(LIGHT, 0x7a2f1c, 'ponytail', { height: 0.98 }) },
    ],
  },
];

// Die Zeitung nach dem Spiel: Kopf und Zeile darunter.
const DAY = tr('Sport am Montag', 'Monday sport');
export const paperOf = (level) => {
  if (level >= 10) return { name: MEDIA[4].name, line: tr('Das bundesweite Fußballheft', 'The national football weekly') };
  return level >= 8 ? { name: MEDIA[3].name, line: DAY } : { name: tr('Kreisblatt', 'The District Gazette'), line: DAY };
};
