// Trainerbefehle für die Oberfläche: Beschriftung, kurze Erklärung, Gruppen. Die
// Wirkung steht in plan.js (ORDER_EFFECTS) – hier nur, wie man sie dem Trainer zeigt.
import { tr } from '../core/i18n.js';
import { orderOf, setOrder } from './plan.js';

export const GROUP_LABELS = {
  build: tr('Aufbau', 'Build-up'),
  route: tr('Angriff', 'Attack'),
  side: tr('Seite', 'Side'),
  press: tr('Pressing', 'Pressing'),
  guard: tr('Gegen den Ball', 'Out of possession'),
  cover: tr('Absichern', 'Cover'),
  shape: tr('Formation', 'Shape'),
  tempo: tr('Tempo', 'Tempo'),
  risk: tr('Risiko', 'Risk'),
  watch: tr('Einzelaufgabe', 'Special task'),
  corner: tr('Ecken', 'Corners'),
};

// label: Knopf, hint: was es auf dem Platz bedeutet (ein Satz).
export const ORDERS = {
  'build:halten': { label: tr('Ball halten', 'Keep the ball'), hint: tr('Ruhig hinten rum, kaum Risiko – dafür weniger Torschüsse.', 'Patient passing at the back, little risk – but fewer shots.') },
  'build:kurz': { label: tr('Kurzpassspiel', 'Short passing'), hint: tr('Kurze Wege, flach, wenig lange Bälle.', 'Short distances, on the ground, few long balls.') },
  'build:direkt': { label: tr('Direkt spielen', 'Play direct'), hint: tr('Schnell nach vorne, auch mal lang.', 'Forward quickly, long if need be.') },
  'route:aussen': { label: tr('Über außen', 'Down the wings'), hint: tr('Breit machen, Flanken.', 'Stretch the pitch, cross.') },
  'route:mitte': { label: tr('Durch die Mitte', 'Through the middle'), hint: tr('Eng und zentral, kaum Flanken.', 'Narrow and central, few crosses.') },
  'route:tiefe': { label: tr('In die Tiefe', 'In behind'), hint: tr('Bälle hinter die Abwehr, die Spitze startet auf Höhe der letzten Linie.', 'Balls in behind, the striker runs off the last defender.') },
  'route:kombi': { label: tr('Kombinieren', 'Combine'), hint: tr('Doppelpässe und Ablagen: abspielen, loslaufen, zurückbekommen – die Spitze lässt prallen und startet.', 'One-twos and lay-offs: pass, run, get it back – the striker lays it off and spins in behind.') },
  'route:konter': { label: tr('Konter', 'Counter'), hint: tr('Tief stehen, Ball erobern, schnell und steil.', 'Sit deep, win it, go fast and direct.') },
  'route:bande': { label: tr('Über die Bande', 'Off the wall'), hint: tr('Pässe und Schüsse über die Mauer, wenn der direkte Weg zu ist.', 'Passes and shots off the wall when the direct way is blocked.') },
  'route:distanz': { label: tr('Draufhalten', 'Shoot on sight'), hint: tr('Aus der Distanz abziehen, nicht noch einmal abspielen.', 'Have a go from distance instead of one more pass.') },
  'side:left': { label: tr('Über links', 'Down the left'), hint: tr('Angriffe über die linke Seite.', 'Attacks down the left.') },
  'side:right': { label: tr('Über rechts', 'Down the right'), hint: tr('Angriffe über die rechte Seite.', 'Attacks down the right.') },
  'press:hoch': { label: tr('Hoch pressen', 'Press high'), hint: tr('Früh drauf, der Block schiebt nach – kostet Kraft, lässt Raum im Rücken.', 'Get in early, the block squeezes up – costs stamina, leaves space behind.') },
  'press:mittel': { label: tr('Mittleres Pressing', 'Mid-block'), hint: tr('Erst ab der Mittellinie drauf.', 'Engage from the halfway line.') },
  'press:tief': { label: tr('Tief stehen', 'Sit deep'), hint: tr('Kompakt vor dem eigenen Strafraum.', 'Compact in front of our box.') },
  'guard:aussen': { label: tr('Nach außen lenken', 'Show them wide'), hint: tr('Von innen anlaufen, der Gegner muss an die Linie.', 'Press from inside, force them to the touchline.') },
  'guard:zentrum': { label: tr('Zentrum zumachen', 'Close the middle'), hint: tr('Eng in der Mitte, außen darf er.', 'Narrow in the middle, let them go wide.') },
  'guard:konter': { label: tr('Konter absichern', 'Guard against the counter'), hint: tr('Zwei bleiben hinten, auch wenn wir angreifen.', 'Two stay back even when we attack.') },
  'guard:mann': { label: tr('Mann gegen Mann', 'Man to man'), hint: tr('Jeder nimmt seinen Gegenspieler, über den ganzen Platz. Einer sichert ab.', 'Everyone picks up his man, all over the pitch. One stays back as cover.') },
  'cover:left': { label: tr('Links absichern', 'Cover the left'), hint: tr('Block schiebt nach links, der Außenverteidiger bleibt.', 'The block shifts left, the full-back stays home.') },
  'cover:right': { label: tr('Rechts absichern', 'Cover the right'), hint: tr('Block schiebt nach rechts, der Außenverteidiger bleibt.', 'The block shifts right, the full-back stays home.') },
  'shape:aufruecken': { label: tr('Mittelfeld rückt nach', 'Midfield push up'), hint: tr('Näher an die Spitze, mehr Leute vorne.', 'Closer to the striker, more bodies forward.') },
  'shape:kompakt': { label: tr('Kompakter', 'Stay compact'), hint: tr('Reihen eng zusammen, zweite Bälle gewinnen.', 'Lines tight together, win the second balls.') },
  'shape:stuermer_fallen': { label: tr('Stürmer lässt sich fallen', 'Striker drops deep'), hint: tr('Die Spitze kommt entgegen und verbindet.', 'The striker comes short and links play.') },
  'shape:torwart': { label: tr('Torwart spielt mit', 'Keeper joins in'), hint: tr('Bei Ballbesitz rückt der Torwart bis zur Mitte auf: einer mehr, aber das Tor ist leer.', 'In possession the keeper moves up to halfway: one more man, but an empty goal.') },
  'tempo:ruhig': { label: tr('Tempo raus', 'Slow it down'), hint: tr('Sicher hintenrum, Kraft sparen.', 'Keep it safe at the back, save energy.') },
  'tempo:schnell': { label: tr('Tempo rein', 'Speed it up'), hint: tr('Schneller entscheiden.', 'Decide faster.') },
  'risk:sicher': { label: tr('Sicher', 'Safe'), hint: tr('Nur freie Mitspieler anspielen, weniger schießen.', 'Only find free team-mates, shoot less.') },
  'risk:aggressiv': { label: tr('Mehr Risiko', 'More risk'), hint: tr('Pässe in die Lücke, öfter abziehen.', 'Passes into gaps, shoot more often.') },
  'watch:star': { label: tr('Stürmer zustellen', 'Mark their striker'), hint: tr('Ein Verteidiger nimmt ihren stärksten Stürmer. Der kommt seltener an den Ball.', 'A defender takes their strongest striker, who then sees less of the ball.') },
  'corner:near': { label: tr('Erster Pfosten', 'Near post'), hint: tr('Ecken scharf an den ersten Pfosten.', 'Corners driven to the near post.') },
  'corner:far': { label: tr('Langer Pfosten', 'Far post'), hint: tr('Ecken hoch an den langen Pfosten.', 'High corners to the far post.') },
  'corner:short': { label: tr('Kurz ausführen', 'Play it short'), hint: tr('Ecken kurz spielen und den Ball behalten.', 'Take corners short and keep the ball.') },
};

// Gemessene Wirkung je Befehl (Modell: Großfeld, Mannschaft spielt den Befehl das ganze Spiel gegen dieselben Seeds und Kader ohne
// Befehl, 200 Paare; docs/FIS-2.0-45-ANGRIFF-2.md Abschnitte 14–21). Nur gesicherte Unterschiede (±1,96 SE), und nur spürbare:
// Tore/Gegentore jeder gesicherte, Schüsse/Schüsse Gegner ab 0,8, Ballbesitz ab 1 Punkt, Kraft ab 0,03. +1 = mehr, −1 = weniger.
// Fehlt ein Befehl, ist er nicht gemessen; {} = gemessen, kaum Wirkung.
export const ORDER_EFFECT = {
  'build:halten': { against: -1, oppShots: -1, poss: 1 },
  'build:kurz': {},
  'build:direkt': { shots: 1, poss: -1 },
  'route:aussen': { shots: -1 },
  'route:mitte': { shots: 1 },
  'route:tiefe': { shots: 1, poss: -1 },
  'route:kombi': {},
  'route:konter': { shots: 1, poss: -1 },
  'press:hoch': { goals: 1, shots: 1, tire: 1 },
  'press:mittel': { oppShots: -1, tire: 1 },
  'press:tief': { against: -1, oppShots: -1, poss: 1 },
  'guard:zentrum': { poss: -1 },
  'guard:konter': { against: -1, oppShots: -1 },
  'shape:aufruecken': { shots: 1, tire: 1 },
  'shape:kompakt': { against: -1, shots: 1, oppShots: -1 },
  'shape:stuermer_fallen': {}, // mit FALSE_NINE, 240 Spiele (docs/TAKTIK-KERN-33-JE-PLATZ.md Abschnitt 6)
  'tempo:ruhig': { against: -1, shots: 1, oppShots: -1, poss: 1, tire: -1 },
  'tempo:schnell': { shots: 1 },
  'risk:sicher': { against: -1, oppShots: -1, poss: 1 },
  'risk:aggressiv': { shots: 1, poss: -1, tire: 1 },
  'watch:star': {},
  'corner:near': {},
  'corner:far': {},
  'corner:short': {},
};
// Dasselbe auf kleineren Plätzen (ROADMAP 75 a, docs/TAKTIK-KERN-33-JE-PLATZ.md Abschnitt 6): je Befehl 200 Spiele (kleine Plätze 3 × 140) gegen 400
// ohne Befehl, gleiche Regel. 5 = bis 5 gegen 5 (Hinterhof, Halle, Ascheplatz zusammen), 7 = Rasenplatz, 9 = Sportplatz. Links und rechts zusammen ausgewertet.
export const ORDER_EFFECT_BY = {
  5: {
    'build:direkt': {},
    'build:halten': { goals: -1, shots: -1, oppShots: -1, poss: 1 },
    'build:kurz': {},
    'cover:left': {},
    'cover:right': {},
    'guard:konter': { goals: -1, shots: -1, tire: -1 },
    'guard:zentrum': { against: 1 },
    'press:hoch': { shots: 1, oppShots: -1, tire: 1 },
    'press:mittel': { oppShots: -1 },
    'press:tief': { shots: -1, poss: 1, tire: -1 },
    'risk:aggressiv': { shots: 1, tire: 1 },
    'risk:sicher': { goals: -1, against: -1, shots: -1, oppShots: -1, poss: 1, tire: -1 },
    'route:aussen': {},
    'route:kombi': {},
    'route:konter': {},
    'route:mitte': {},
    'route:tiefe': {},
    'shape:aufruecken': {},
    'shape:kompakt': { oppShots: -1 },
    'side:left': {},
    'side:right': {},
    'tempo:ruhig': { shots: -1, poss: 1, tire: -1 },
    'tempo:schnell': { tire: 1 },
  },
  7: {
    'build:direkt': {},
    'build:halten': { shots: -1, oppShots: -1, poss: 1 },
    'build:kurz': {},
    'cover:left': {},
    'cover:right': {},
    'guard:konter': { poss: 1, tire: -1 },
    'guard:zentrum': {},
    'press:hoch': { shots: 1, tire: 1 },
    'press:mittel': { shots: 1, oppShots: -1 },
    'press:tief': { poss: 1, tire: -1 },
    'risk:aggressiv': { shots: 1, poss: -1 },
    'risk:sicher': { against: -1, shots: -1, oppShots: -1, poss: 1, tire: -1 },
    'route:aussen': { shots: -1 },
    'route:kombi': {},
    'route:konter': {},
    'route:mitte': { goals: 1, shots: 1, tire: -1 },
    'route:tiefe': {},
    'shape:aufruecken': {},
    'shape:kompakt': { tire: -1 },
    'side:left': { shots: -1 },
    'side:right': { shots: -1 },
    'tempo:ruhig': { oppShots: -1, poss: 1, tire: -1 },
    'tempo:schnell': {},
    'watch:star': {}, 'corner:near': {}, 'corner:far': {}, 'corner:short': {}, // docs/TAKTIK-KERN-35-AUFGABEN.md
  },
  9: {
    'build:direkt': {},
    'build:halten': { oppShots: -1, poss: 1 },
    'build:kurz': {},
    'cover:left': {},
    'cover:right': {},
    'guard:konter': { tire: -1 },
    'guard:zentrum': { goals: -1, oppShots: -1, poss: -1 },
    'press:hoch': { goals: 1, against: 1, shots: 1, oppShots: 1, tire: 1 },
    'press:mittel': { shots: 1 },
    'press:tief': { against: -1, oppShots: -1, poss: 1, tire: -1 },
    'risk:aggressiv': { tire: 1 },
    'risk:sicher': { against: -1, oppShots: -1, poss: 1, tire: -1 },
    'route:aussen': { goals: -1, shots: -1 },
    'shape:stuermer_fallen': { goals: -1 }, // mit FALSE_NINE, 240 Spiele
    'route:kombi': {},
    'route:konter': { shots: 1 },
    'route:mitte': { shots: 1 },
    'route:tiefe': { shots: 1 },
    'shape:aufruecken': { tire: 1 },
    'shape:kompakt': { shots: 1, oppShots: -1 },
    'side:left': { goals: -1, shots: -1 },
    'side:right': { goals: -1, shots: -1 },
    'tempo:ruhig': { shots: 1, poss: 1, tire: -1 },
    'tempo:schnell': {},
    'watch:star': {}, 'corner:near': {}, 'corner:far': {}, 'corner:short': {}, // docs/TAKTIK-KERN-35-AUFGABEN.md
  },
};
const effectsOn = (format) => (format >= 11 ? ORDER_EFFECT : ORDER_EFFECT_BY[format >= 9 ? 9 : format >= 7 ? 7 : 5]);
const EFFECT_LABELS = { goals: tr('Tore', 'Goals'), against: tr('Gegentore', 'Goals against'), shots: tr('Schüsse', 'Shots'), oppShots: tr('Schüsse Gegner', 'Shots against'), poss: tr('Ballbesitz', 'Possession'), tire: tr('Kraftverbrauch', 'Energy use') };
const EFFECT_GOOD = { goals: 1, against: -1, shots: 1, oppShots: -1, poss: 1, tire: -1 };
// [{ id, label, dir: 1|-1, good }] oder null (nicht gemessen); leeres Feld = kaum Wirkung.
export const orderEffect = (key, format = 11) => {
  const e = effectsOn(format)[key];
  if (!e) return null;
  return Object.keys(EFFECT_LABELS).filter((k) => e[k]).map((k) => ({ id: k, label: EFFECT_LABELS[k], dir: e[k], good: e[k] === EFFECT_GOOD[k] }));
};
// Als Text: „Tore ↑ · Kraftverbrauch ↑“ bzw. „kaum messbar“; '' wenn nicht gemessen.
export const orderEffectText = (key, format = 11) => {
  const list = orderEffect(key, format);
  if (!list) return '';
  return list.length ? list.map((x) => `${x.label} ${x.dir > 0 ? '↑' : '↓'}`).join(' · ') : tr('kaum messbar', 'barely measurable');
};

export const orderKey = (group, value) => `${group}:${value}`;
export const orderLabel = (group, value) => (value == null ? tr('frei', 'free') : ORDERS[orderKey(group, value)]?.label ?? value);

// Einsteiger: sechs große Knöpfe, jeder setzt ein kleines Paket aus Befehlen.
export const SIMPLE = {
  angreifen: { label: tr('Angreifen', 'Attack'), orders: { shape: 'aufruecken', risk: 'aggressiv', guard: null, press: null } },
  absichern: { label: tr('Absichern', 'Stay solid'), orders: { press: 'tief', guard: 'konter', shape: null, risk: 'sicher' } },
  pressing: { label: tr('Pressing', 'Press'), orders: { press: 'hoch', guard: null } },
  konter: { label: tr('Konter', 'Counter'), orders: { route: 'konter', press: 'tief' } },
  halten: { label: tr('Ball halten', 'Keep the ball'), orders: { build: 'halten', tempo: 'ruhig', route: null } },
  fluegel: { label: tr('Flügel', 'Wings'), orders: { route: 'aussen' } },
};
export const SIMPLE_IDS = Object.keys(SIMPLE);

export function applySimple(m, team, id) {
  const pack = SIMPLE[id];
  if (!pack) return false;
  let changed = false;
  for (const [g, v] of Object.entries(pack.orders)) changed = setOrder(m, team, g, v) || changed;
  return changed;
}

// Ist dieses Paket gerade aktiv (alle gesetzten Befehle stimmen)?
export const simpleActive = (m, team, id) => Object.entries(SIMPLE[id].orders).every(([g, v]) => v == null || orderOf(m, team, g) === v);

// Was ein Paket setzt, in Worten (für die Trainerkarten): nur die Befehle, die es einschaltet.
export const packLines = (id) =>
  Object.entries(SIMPLE[id]?.orders ?? {})
    .filter(([, v]) => v)
    .map(([g, v]) => ORDERS[orderKey(g, v)]?.label)
    .filter(Boolean);
