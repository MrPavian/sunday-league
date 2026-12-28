// Handschlag nach dem Abpfiff (Roadmap 74 h; Schalter MOTION.quiet): Gegner, die nah beieinander stehen, gehen aufeinander zu und geben sich
// die rechte Hand; so lange wartet das Kreisblatt (main.js, Tippen überspringt). Nur Darstellung, die Simulation steht nach dem Abpfiff still.
import { hasTrait } from '../data/traits.js';
import { BALL_RADIUS, stepBall } from '../sim/ball.js';
import { result } from './quiet.js';
import { SIM_STEP, variation } from './reactions.js';

// reach – so weit dürfen zwei Gegner auseinander sein (m), begin – erst jubeln oder trauern, dann losgehen (s, dazu bis spread), walk – Schritttempo
// (m/s), most – länger geht keiner (s; weiter weg heißt schneller), gap – Abstand beim Handschlag (m), room – so viel Platz bleibt zu anderen (m),
// last – Dauer des Handschlags (s), rest – danach noch, bevor das Kreisblatt kommt (s). Spielwerte.
export const SHAKE = { reach: 11, begin: 1, spread: 0.5, walk: 1.5, most: 2.2, gap: 0.8, room: 0.62, last: 1.3, rest: 0.4 };

const RAMP = 0.2, TURN = 0.45; // Anteil des Wegs zum Anlaufen und Abbremsen; Zeit zum Hindrehen (s)
const along = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : (u < RAMP ? (u * u) / (2 * RAMP) : u > 1 - RAMP ? 1 - RAMP - ((1 - u) * (1 - u)) / (2 * RAMP) : u - RAMP / 2) / (1 - RAMP));
const at = (w, t) => { const k = along((t - w.from) / w.dur); return [w.x + w.dx * k, w.z + w.dz * k]; };

// men: [{ id, team, x, z, yaw }] am Abpfiff, others: [{ x, z }] stehen im Weg. Nahe Paare zuerst; wer unterwegs jemandem zu nahe käme, trifft sich
// weiter vorn oder hinten auf der Strecke oder bleibt stehen. Ergebnis: Map id → Weg { x, z, yaw, dx, dz, from, dur, face, shake, end }.
export function planShakes(men, others = []) {
  const ways = new Map(), pairs = [];
  for (const a of men) for (const b of men) if (a.team === 0 && b.team === 1) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    if (d > 0.1 && d < SHAKE.reach) pairs.push([d, a, b]);
  }
  pairs.sort((p, q) => p[0] - q[0]);
  const free = (w, id, mate) => {
    for (let t = w.from; t < w.end; t += 0.1) {
      const [x, z] = at(w, t), near = (px, pz) => Math.hypot(px - x, pz - z) < SHAKE.room;
      if (others.some((o) => near(o.x, o.z))) return false;
      for (const q of men) if (q.id !== id && q.id !== mate && near(...(ways.has(q.id) ? at(ways.get(q.id), t) : [q.x, q.z]))) return false;
    }
    return true;
  };
  for (const [d, a, b] of pairs) {
    if (ways.has(a.id) || ways.has(b.id)) continue;
    const ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, from = SHAKE.begin + SHAKE.spread * variation('hand', a.id, b.id);
    for (const part of [0.5, 0.3, 0.7]) {
      const way = (m, s, len) => ({ x: m.x, z: m.z, yaw: m.yaw, dx: ux * s * len, dz: uz * s * len, from, dur: Math.max(0.3, Math.min(SHAKE.most, Math.abs(len) / SHAKE.walk)), face: Math.atan2(ux * s, uz * s) });
      const wa = way(a, 1, (d - SHAKE.gap) * part), wb = way(b, -1, (d - SHAKE.gap) * (1 - part));
      wa.shake = wb.shake = from + Math.max(wa.dur, wb.dur, TURN);
      wa.end = wb.end = wa.shake + SHAKE.last;
      if (!free(wa, a.id, b.id) || !free(wb, b.id, a.id)) continue;
      ways.set(a.id, wa).set(b.id, wb);
      break;
    }
  }
  return ways;
}

export function createHands() {
  const out = { x: 0, z: 0, yaw: 0, busy: false, shake: false };
  let match = null, ways = new Map(), t = 0, ball = null, left = 0;
  return {
    // Beim Abpfiff: shown – wo die Figuren gerade zu sehen sind (id → { x, z, yaw }).
    plan(m, shown) {
      const men = m.players.filter((p) => shown.has(p.id) && p.state === 'normal' && !p.injury && !p.mood);
      const shy = (p) => m.ball.holder === p.id || (hasTrait(p, 'meckerer') && result(m, p.team) < 0); // der Meckerer gibt nach einer Niederlage keinem die Hand
      const stay = [...m.players.filter((p) => !men.includes(p) || shy(p)), m.referee, ...(m.visitors ?? [])].filter(Boolean);
      (match = m), (t = 0);
      ways = planShakes(men.filter((p) => !shy(p)).map((p) => ({ id: p.id, team: p.team, ...shown.get(p.id) })), stay.map((p) => shown.get(p.id) ?? p.pos));
    },
    // So lange dauert es bis zum letzten Handschlag (s ab Abpfiff), 0 = keiner.
    until: () => (ways.size ? Math.max(...[...ways.values()].map((w) => w.end)) + SHAKE.rest : 0),
    update(m, dt) {
      if (m === match) t += dt;
    },
    // Wo Spieler id gerade steht, wohin er schaut und ob er die Hand gibt; null = nichts zu tun. x, z, yaw – wo er ohne Handschlag zu sehen wäre:
    // Bis er losgeht, folgt der Startpunkt dieser Stelle, damit er nicht springt.
    of(m, id, x, z, yaw) {
      const w = m === match ? ways.get(id) : null;
      if (!w) return null;
      if (t < w.from - TURN) return (w.dx += w.x - x), (w.dz += w.z - z), (w.x = x), (w.z = z), (w.yaw = yaw), null;
      [out.x, out.z] = at(w, t);
      const k = Math.min(1, (t - w.from + TURN) / TURN), turn = Math.atan2(Math.sin(w.face - w.yaw), Math.cos(w.face - w.yaw));
      out.yaw = w.yaw + turn * k * k * (3 - 2 * k);
      out.busy = t < w.end;
      out.shake = t >= w.shake && t < w.end;
      return out;
    },
    // Der Ball rollt nach dem Abpfiff aus, statt stehen zu bleiben (die Simulation rechnet nicht weiter): eine Kopie, die Simulation bleibt, wie sie ist.
    roll(m, dt) {
      if (m.phase !== 'ended' || m.ball.holder != null) return (ball = null), m;
      if (ball?.of !== m.ball) (ball = Object.assign(structuredClone(m.ball), { of: m.ball })), (left = 0);
      for (left += dt; left >= SIM_STEP; left -= SIM_STEP) if (ball.pos.y > BALL_RADIUS || ball.vel.x || ball.vel.z) stepBall(ball, m.pitch, SIM_STEP);
      return Object.create(m, { ball: { value: ball } });
    },
  };
}
