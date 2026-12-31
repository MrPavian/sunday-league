// Taktik: System (wer steht wo) und Spielstil (wie hoch, wie breit, wie direkt).
// Koordinaten wie in formation.js: Anteil von halfLength/halfWidth, Team 0 spielt nach +x.
import { NEW_STYLES } from './newstyles.js';
import { tr } from '../core/i18n.js';
import { FORMATIONS } from './formation.js';

const gk = { role: 'gk', x: -0.96, z: 0 };
const d = (x, z) => ({ role: 'def', x, z });
const mi = (x, z) => ({ role: 'mid', x, z });
const f = (x, z) => ({ role: 'fwd', x, z });

// 9er-Feld: Linien enger zusammen (gemessen: sonst steht ein Team über die halbe Platzlänge).
export const NINE_TIGHT = 0.6;
export const ELEVEN_TIGHT = 0.6; // Großfeld: gleicher Ansatz, nachgemessen (siehe Commit)
const tight = (list, k = NINE_TIGHT) => list.map((e) => (e.role === 'gk' ? e : { ...e, x: -0.42 + (e.x + 0.42) * k }));

// Systeme je Spielformat (Anzahl inklusive Torwart). Das erste ist der Standard.
export const SYSTEMS = {
  4: {
    '1-1-1': { label: '1-1-1', formation: FORMATIONS[4] },
    '2-1': { label: '2-1', formation: [gk, d(-0.6, -0.35), d(-0.6, 0.35), f(-0.2, 0)] },
    '1-2': { label: '1-2', formation: [gk, d(-0.6, 0), f(-0.22, -0.4), f(-0.22, 0.4)] },
  },
  5: {
    '2-1-1': { label: '2-1-1', formation: FORMATIONS[5] },
    raute: { label: tr('Raute 1-2-1', 'Diamond 1-2-1'), formation: [gk, d(-0.64, 0), mi(-0.4, -0.45), mi(-0.4, 0.45), f(-0.15, 0)] },
    '2-2': { label: '2-2', formation: [gk, d(-0.62, -0.34), d(-0.62, 0.34), f(-0.2, -0.35), f(-0.2, 0.35)] },
    '1-1-2': { label: '1-1-2', formation: [gk, d(-0.64, 0), mi(-0.4, 0), f(-0.16, -0.4), f(-0.16, 0.4)] },
  },
  7: {
    '2-3-1': { label: '2-3-1', formation: FORMATIONS[7] },
    '3-2-1': { label: '3-2-1', formation: [gk, d(-0.66, -0.45), d(-0.68, 0), d(-0.66, 0.45), mi(-0.4, -0.3), mi(-0.4, 0.3), f(-0.14, 0)] },
    '2-2-2': { label: '2-2-2', formation: [gk, d(-0.66, -0.32), d(-0.66, 0.32), mi(-0.42, -0.4), mi(-0.42, 0.4), f(-0.16, -0.3), f(-0.16, 0.3)] },
    '3-1-2': { label: '3-1-2', formation: [gk, d(-0.66, -0.45), d(-0.68, 0), d(-0.66, 0.45), mi(-0.42, 0), f(-0.16, -0.35), f(-0.16, 0.35)] },
  },
  11: {
    '4-4-2': { label: '4-4-2', formation: tight(FORMATIONS[11], ELEVEN_TIGHT) },
    '4-3-3': { label: '4-3-3', formation: tight([gk, d(-0.64, -0.62), d(-0.68, -0.22), d(-0.68, 0.22), d(-0.64, 0.62), mi(-0.43, -0.38), mi(-0.46, 0), mi(-0.43, 0.38), f(-0.14, -0.62), f(-0.12, 0), f(-0.14, 0.62)], ELEVEN_TIGHT) },
    '4-2-3-1': { label: '4-2-3-1', formation: tight([gk, d(-0.64, -0.62), d(-0.68, -0.22), d(-0.68, 0.22), d(-0.64, 0.62), mi(-0.5, -0.22), mi(-0.5, 0.22), mi(-0.3, -0.6), mi(-0.28, 0), mi(-0.3, 0.6), f(-0.1, 0)], ELEVEN_TIGHT) },
    '3-5-2': { label: '3-5-2', formation: tight([gk, d(-0.66, -0.42), d(-0.68, 0), d(-0.66, 0.42), mi(-0.4, -0.72), mi(-0.46, -0.24), mi(-0.48, 0), mi(-0.46, 0.24), mi(-0.4, 0.72), f(-0.14, -0.2), f(-0.14, 0.2)], ELEVEN_TIGHT) },
  },
  9: {
    '3-3-2': { label: '3-3-2', formation: tight(FORMATIONS[9]) },
    '3-4-1': { label: '3-4-1', formation: tight([gk, d(-0.66, -0.5), d(-0.68, 0), d(-0.66, 0.5), mi(-0.42, -0.62), mi(-0.45, -0.2), mi(-0.45, 0.2), mi(-0.42, 0.62), f(-0.14, 0)]) },
    '4-3-1': { label: '4-3-1', formation: tight([gk, d(-0.64, -0.62), d(-0.68, -0.22), d(-0.68, 0.22), d(-0.64, 0.62), mi(-0.42, -0.5), mi(-0.44, 0), mi(-0.42, 0.5), f(-0.15, 0)]) },
    '2-4-2': { label: '2-4-2', formation: tight([gk, d(-0.66, -0.3), d(-0.66, 0.3), mi(-0.44, -0.62), mi(-0.47, -0.2), mi(-0.47, 0.2), mi(-0.44, 0.62), f(-0.16, -0.3), f(-0.16, 0.3)]) },
  },
};

// Spielstile. Werte sind Verschiebungen gegenüber „ausgewogen":
//   line     – wie hoch der Block steht (Anteil halfLength)
//   compact  – wie eng die Reihen gegen den Ball zusammenrücken (1 = Grundordnung)
//   width    – Breite bei Ballbesitz
//   push     – wie weit bei Ballbesitz aufgerückt wird
//   fwdHold  – Stürmer bleiben bei Ballverlust vorne (Konter)
//   forward  – Gewicht für Pässe nach vorne, shortPass – Strafe für lange Pässe
//   passRate – wie gern statt Dribbling abgespielt wird, cross – Flankenlust
//   press    – zweiter Mann geht drauf, pressZone 'high' – wie der Befehl „Pressing hoch“ (plan.js), shoot – Schussfreude (Meter Reichweite)
//   tire     – Kraftverbrauch (Pressing kostet Puste), long – lange Bälle auf die Spitze
export const STYLES = {
  ausgewogen: {
    label: tr('Ausgewogen', 'Balanced'),
    desc: tr('Jeder hält seine Position, rückt mit auf, hilft hinten. Kreisliga-Lehrbuch.', 'Everyone holds his position, pushes up, helps at the back. The textbook.'),
    line: 0, compact: 0.85, width: 1, push: 0.22, fwdHold: 0, forward: 0.05, shortPass: 0.035, passRate: 1, cross: 0.5, press: false, shoot: 0, long: 0.1, tire: 1,
  },
  offensiv: {
    label: tr('Offensiv', 'Attacking'),
    desc: tr('Hoch stehen, viele Leute vorne, Druck auf das Tor. Hinten wird es luftig.', 'High line, bodies forward, pressure on their goal. It gets draughty at the back.'),
    line: 0.1, compact: 0.9, width: 1.05, push: 0.32, fwdHold: 0.05, forward: 0.07, shortPass: 0.03, passRate: 1, cross: 0.55, press: false, long: 0.1, tire: 1.12, shoot: 0,
  },
  konter: {
    label: tr('Auf Konter lauern', 'Counter-attack'),
    desc: tr('Tief und kompakt stehen, Ball erobern – und dann schnell und steil nach vorne. Die Spitzen lauern auf den Ballgewinn.', 'Sit deep and compact, win the ball – then go forward fast and direct. The strikers wait for the turnover.'),
    line: -0.2, compact: 0.72, width: 0.9, push: 0.28, fwdHold: 0.22, forward: 0.07, shortPass: 0.02, passRate: 0.9, cross: 0.45, press: false, long: 0.3, tire: 1, shoot: 1,
  },
  fluegel: {
    label: tr('Flügelspiel', 'Wing play'),
    desc: tr('Breit machen, über außen kommen, flanken. Wer vorne einen Kopfballspieler hat, liebt das.', 'Stretch the pitch, come down the flanks, cross. Heaven if you have a big man up front.'),
    line: 0, compact: 0.85, width: 1.35, push: 0.24, fwdHold: 0, forward: 0.05, shortPass: 0.03, passRate: 1.05, cross: 0.85, press: false, long: 0.15, tire: 1, shoot: 0,
  },
  kurzpass: {
    label: tr('Kurzpassspiel', 'Short passing'),
    desc: tr('Ball laufen lassen, kurze Wege, wenig Dribblings. Sieht schön aus – wenn es klappt.', 'Keep the ball moving, short distances, few dribbles. Looks lovely – when it works.'),
    line: 0.03, compact: 0.8, width: 1.05, push: 0.2, fwdHold: 0, forward: 0.065, shortPass: 0.07, passRate: 1.6, cross: 0.3, press: false, long: 0, tire: 0.95, shoot: -1, combo: 1.35,
  },
  pressing: {
    label: tr('Hohes Pressing', 'High press'),
    desc: tr('Den Gegner schon am Strafraum stören, zu zweit drauf. Kostet Puste – nach 70 Minuten wird es zäh.', 'Harass them at their own box, two men on the ball. Costs stamina – after 70 minutes it gets heavy.'),
    line: 0.12, compact: 0.8, width: 1, push: 0.25, fwdHold: 0.08, forward: 0.06, shortPass: 0.035, passRate: 1.05, cross: 0.5, press: true, pressZone: 'high', long: 0.1, tire: 1.18, shoot: 0,
  },
  mauern: {
    label: tr('Mauern', 'Park the bus'),
    desc: tr('Alle hinter den Ball, lange Bälle nach vorne. Hässlich, aber es gibt Punkte.', 'Everyone behind the ball, long balls forward. Ugly, but it earns points.'),
    line: -0.22, compact: 0.62, width: 0.8, push: 0.12, fwdHold: 0.08, forward: 0.08, shortPass: 0.01, passRate: 0.8, cross: 0.4, press: false, long: 0.45, tire: 0.95, shoot: 0,
  },
  // Neue Spielweisen (newstyles.js NEW_STYLES), nur Großfeld
  gegenpressing: {
    label: tr('Gegenpressing', 'Counter-press'),
    desc: tr('Ball verloren? Fünf Sekunden lang sofort zu mehreren drauf, danach zurück in die Ordnung. Kostet Puste.', 'Lost it? Swarm the ball for five seconds, then drop back into shape. Costs stamina.'),
    line: 0.05, compact: 0.8, width: 1, push: 0.27, fwdHold: 0.03, forward: 0.07, shortPass: 0.03, passRate: 1.05, cross: 0.5, press: false, long: 0.12, tire: 1.05, shoot: 0,
  },
  zielspieler: {
    label: tr('Langer Ball', 'Long ball'),
    desc: tr('Lang auf den kopfballstärksten Stürmer, drei Mann lauern auf den zweiten Ball. Braucht vorne einen Turm.', 'Long to the striker who is best in the air, three men wait for the second ball. Needs a big man up front.'),
    line: -0.02, compact: 0.78, width: 0.95, push: 0.28, fwdHold: 0.1, forward: 0.07, shortPass: 0.02, passRate: 0.9, cross: 0.6, press: false, long: 0.45, tire: 1, shoot: 0,
  },
  positionsspiel: {
    label: tr('Positionsspiel', 'Positional play'),
    desc: tr('Fünf Bahnen, fünf Mann: Breite halten, Zwischenräume besetzen, den freien Mann suchen. Braucht gute Passgeber.', 'Five lanes, five men: keep the width, fill the half-spaces, find the free man. Needs good passers.'),
    line: 0.08, compact: 0.82, width: 1.1, push: 0.25, fwdHold: 0, forward: 0.06, shortPass: 0.06, passRate: 1.5, cross: 0.3, press: false, long: 0, tire: 1.03, shoot: -1, combo: 1.3,
  },
};
export const STYLE_IDS = Object.keys(STYLES).filter((id) => !NEW_STYLES.like[id]);

// Spielweisen, die ein Platz nicht hergibt (ROADMAP 75 c, gemessen in docs/TAKTIK-KERN-33-JE-PLATZ.md): Zwischen Mauern gibt es keine Flügel,
// Flügelspiel verliert dort 0,35 (Hinterhof) und 0,22 Tore je Spiel (Halle). Wer es eingestellt hat, spielt dort Ausgewogen.
export const STYLE_SITES = { on: true, without: { hinterhof: ['fluegel'], halle: ['fluegel'] } };
export const stylesFor = (pitch) => [...STYLE_IDS, ...(NEW_STYLES.on && (pitch?.format ?? 5) >= NEW_STYLES.minFormat ? Object.keys(NEW_STYLES.like) : [])]
  .filter((id) => !(STYLE_SITES.on && STYLE_SITES.without[pitch?.base ?? pitch?.id]?.includes(id)));
export const styleOn = (style, pitch) => (stylesFor(pitch).includes(style) ? style : NEW_STYLES.like[style] ?? 'ausgewogen');

export const systemsFor = (format) => SYSTEMS[format] ?? SYSTEMS[5];

export function systemFormation(format, id) {
  const all = systemsFor(format);
  return (all[id] ?? Object.values(all)[0]).formation;
}

export function normalizeTactic(tactic, format) {
  const systems = systemsFor(format);
  return {
    system: systems[tactic?.system] ? tactic.system : Object.keys(systems)[0],
    style: STYLES[tactic?.style] ? tactic.style : 'ausgewogen',
  };
}


// Feste Taktik für KI-Vereine: jeder Verein hat seine Handschrift.
export function clubTactic(clubId, format) {
  let h = 5381;
  for (const ch of String(clubId)) h = (Math.imul(h, 33) + ch.charCodeAt(0)) >>> 0;
  const systems = Object.keys(systemsFor(format));
  const styles = ['ausgewogen', 'ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'];
  return { system: systems[h % systems.length], style: styles[(h >>> 5) % styles.length] };
}

export const tacticLabel = (tactic, format) => {
  const t = normalizeTactic(tactic, format);
  return `${systemsFor(format)[t.system].label} · ${STYLES[t.style].label}`;
};
