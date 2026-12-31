// Drei neue Spielweisen (ROADMAP 63, Nutzerentscheid 2026-12-21, docs/TAKTIK-KERN-36-NEUE-SPIELWEISEN.md). Schalter NEW_STYLES, aus = es gibt
// sie nicht (bitgleich). Nur Großfeld; auf kleineren Plätzen gilt die nächstliegende alte Spielweise (like). Grundwerte stehen in tactics.js,
// die Werte der Großfeld-Schichten in deren Tabellen (tacticcore.js, manmark.js, philosophy.js, settle.js, boxplay.js).
//   gegenpressing  – hunt: In den ersten time Sekunden nach dem Ballverlust gehen außer dem Jäger bis zu n Mann im Umkreis reach (m) mit: der
//                    Nächste auf den Ball, die übrigen in die Passwege zu den ballnahen Gegnern (gap m vor ihnen). Mindestens behind Feldspieler
//                    bleiben hinter dem Ball. Danach Mittelfeldblock. Vorlage: Klopps BVB, etwa 5 s, vier hinter dem Ball (Doku 06, Schätzung dort).
//   zielspieler    – target: Lange Bälle gehen auf den kopfball- und körperlich stärksten Stürmer, auch wenn er gedeckt ist. Solange der Ball fliegt,
//                    laufen n Mitspieler auf den Ring (m) um den Treffpunkt: zwei dahinter, einer davor.
//   positionsspiel – lanes: Die fünf Vordersten halten bei eigenem Ball je eine der fünf Bahnen (z = Anteil der halben Breite), sobald der Ball
//                    über from (Anteil der halben Länge) hinaus ist. keep: Abzug je Meter neben der Bahn beim Freilaufen.
// Alle Zahlen sind Spielwerte.
import { dist2d, norm } from '../core/math.js';
import { attackDir, clampToPitch } from './players.js';
import { phaseOf } from './phases.js';

export const NEW_STYLES = { on: false, minFormat: 11, like: { gegenpressing: 'pressing', zielspieler: 'ausgewogen', positionsspiel: 'kurzpass' },
  hunt: { n: 3, time: 5, reach: 26, behind: 4, near: 22, gap: 1.2 },
  target: { n: 3, ring: 7, ahead: 8 },
  lanes: { z: [-0.82, -0.4, 0, 0.4, 0.82], from: -0.25, keep: 0.4 } };

const plays = (m, team, style) => NEW_STYLES.on && m.plan?.[team]?.style === style;

// Gegenpressing. busy: ids mit fester Aufgabe (Jäger, Absicherer, zweite Presser).
export function hunt(m, team, busy) {
  const H = NEW_STYLES.hunt, { ball, pitch } = m;
  if (!plays(m, team, 'gegenpressing') || phaseOf(m, team) !== 'umschaltenGegen' || m.time - m.log.cur.start >= H.time) return;
  const s = attackDir(m, team), own = m.players.filter((p) => p.team === team && p.role !== 'gk' && p.state === 'normal');
  const back = (p) => p.pos.x * s < ball.pos.x * s - 1;
  let spare = own.filter(back).length - H.behind, n = 0;
  const opp = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.id !== ball.lastTouch && o.state === 'normal' && dist2d(o.pos, ball.pos) < H.near)
    .sort((a, b) => dist2d(a.pos, ball.pos) - dist2d(b.pos, ball.pos));
  for (const p of own.filter((q) => !busy.has(q.id) && dist2d(q.pos, ball.pos) < H.reach).sort((a, b) => dist2d(a.pos, ball.pos) - dist2d(b.pos, ball.pos))) {
    if (n >= H.n) break;
    if (back(p) && spare-- <= 0) continue;
    let spot = { x: ball.pos.x - s, z: ball.pos.z };
    if (n > 0) {
      const o = opp.shift();
      if (!o) break;
      const d = norm(ball.pos.x - o.pos.x, ball.pos.z - o.pos.z);
      spot = { x: o.pos.x + d.x * H.gap, z: o.pos.z + d.z * H.gap };
    }
    m.tactics[p.id] = n ? { type: 'mark', ...clampToPitch(pitch, spot.x, spot.z), trap: true } : { type: 'run', ...clampToPitch(pitch, spot.x, spot.z), cp: true };
    n++;
  }
}

// Zielspieler: der Stürmer, der am besten köpft und sich am besten behauptet.
export const targetMan = (m, team) => !plays(m, team, 'zielspieler') ? null
  : m.players.filter((p) => p.team === team && p.role === 'fwd' && p.state === 'normal').sort((a, b) => b.attrs.heading + b.attrs.strength - a.attrs.heading - a.attrs.strength || (a.id < b.id ? -1 : 1))[0] ?? null;

// Zweiter Ball: Während der lange Ball fliegt, rücken Mitspieler um den Treffpunkt at.
export function secondBall(m, team, rest, at) {
  const s = attackDir(m, team), R = NEW_STYLES.target.ring, men = rest.filter((p) => p.role !== 'def' && p.id !== m.pass.targetId && p.state === 'normal');
  for (const [dx, dz] of [[-0.6, -0.8], [-0.6, 0.8], [1, 0]].slice(0, NEW_STYLES.target.n)) {
    const spot = clampToPitch(m.pitch, at.x + dx * R * s, at.z + dz * R, 0.5);
    const p = men.sort((a, b) => dist2d(a.pos, spot) - dist2d(b.pos, spot)).shift();
    if (p) m.tactics[p.id] = { type: 'run', ...spot };
  }
}

// Bahn des Spielers im Positionsspiel (z in m) oder null.
export function laneZ(m, p) {
  if (!plays(m, p.team, 'positionsspiel') || p.role === 'def' || p.role === 'gk' || m.ball.pos.x * attackDir(m, p.team) < NEW_STYLES.lanes.from * m.pitch.halfLength) return null;
  const five = m.players.filter((q) => q.team === p.team && (q.role === 'mid' || q.role === 'fwd')).sort((a, b) => (b.formationEntry?.x ?? 0) - (a.formationEntry?.x ?? 0) || (a.id < b.id ? -1 : 1))
    .slice(0, 5).sort((a, b) => a.home.z - b.home.z || (a.id < b.id ? -1 : 1));
  const i = five.indexOf(p), L = NEW_STYLES.lanes.z;
  return i < 0 ? null : L[Math.round((i * (L.length - 1)) / Math.max(1, five.length - 1))] * m.pitch.halfWidth;
}
