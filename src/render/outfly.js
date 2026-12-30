// Nach dem Toraus fliegt der gezeigte Ball weiter in den Ballfangzaun (vom Nutzer gewünscht 2026-12-30). Vorher fiel er an der Torlinie herunter.
// Nur Darstellung: In der Simulation liegt der Ball beim Pfiff an der Linie und rollt zum Punkt (sim/lineup.js), das bleibt bitgleich.
// Ablauf: weiterfliegen (Ballphysik aus sim/ball.js) → im Zaun hängen bleiben und herunterfallen → außen am Tor vorbei zurück, bis der Torwart ihn
// aufhebt oder der Schütze an der Ecke ankommt. Höher als der Zaun: Er fliegt darüber und kommt im Bogen zurück.
import { dist2d } from '../core/math.js';
import { BALL_RADIUS, stepBall } from '../sim/ball.js';
import { LINEUP } from '../sim/lineup.js';
import { NET_DEPTH } from '../sim/pitch.js';

// Zäune hinter den Toren (m): off hinter der Torlinie, h Höhe, over so weit reichen sie über die Seitenlinie hinaus. Auch die Spielorte zeichnen sie danach.
const LAWN = { off: 3.5, h: 5, over: 2 };
export const BALL_FENCE = { ascheplatz: { off: 3.5, h: 5, over: 3 }, rasenplatz: LAWN, sportplatz: LAWN, grossfeld: LAWN, stadion: { off: 4.2, h: 4, over: 2 } };
export const ballFence = (pitch) => BALL_FENCE[pitch.id] ?? BALL_FENCE[pitch.base] ?? null;

// Spielwerte: hang s hängt er im Zaun, bevor er zurückkommt; roll m/s so schnell höchstens, wenn Zeit ist; pick: bis zu diesem Anteil des Aufhebens
// darf er noch unterwegs sein; beyond m so weit fliegt er höchstens hinter den Zaun; post m Abstand zum Pfosten; roof m/s so rollt er vom Netzdach; back: Rückprall wie im Tornetz (ball.js).
export const OUTFLY = { on: true, hang: 0.15, roll: 9, pick: 0.45, beyond: 6, post: 0.55, roof: 3, back: { x: -0.06, y: 0.25, z: 0.4 } };
const STEP = 1 / 60;
// Rückweg: kurz anrollen (0,12), gleichmäßig, am Ende ausrollen (0,3 der Zeit).
const roll = (k) => (k < 0.12 ? (k * k) / 0.24 : k < 0.7 ? k - 0.06 : 0.79 - (1 - k) ** 2 / 0.6) / 0.79;

// Wann der Ball der Simulation am Punkt liegt und der Schütze da ist (s nach dem Pfiff, dieselbe Rechnung wie stepLineup).
function readyAt(m, L) {
  let d = dist2d(m.ball.pos, L.ball), t = 0;
  for (; d > 0.05 && t < LINEUP.max; t += STEP) d -= Math.max(1.5, Math.min(LINEUP.ball, d * 2.5)) * STEP;
  const w = L.men.find((q) => q.id === m.setPiece.takerId);
  return Math.max(t, w ? w.d / w.v + (w.v / LINEUP.acc) * 0.8 : 0);
}

// Weg zurück: vom Zaun zum Punkt, außen am Tor vorbei, falls das Tor dazwischen steht.
function wayBack(pitch, from, to) {
  const s = Math.sign(from.x), hl = pitch.halfLength, edge = pitch.goalHalfWidth + OUTFLY.post, corner = Math.abs(to.z) > edge, side = Math.sign((corner ? to.z : from.z) || 1), way = [from];
  if (from.z * side < edge) way.push({ x: s * (hl + NET_DEPTH + 0.3), z: side * edge });
  if (!corner) way.push({ x: s * hl, z: side * edge });
  way.push({ x: to.x, z: to.z });
  const len = way.map((p, i) => (i ? dist2d(p, way[i - 1]) : 0));
  return { way, len, all: len.reduce((a, b) => a + b, 0) };
}
function along({ way, len }, d) {
  for (let i = 1; i < way.length; i++) {
    if (d <= len[i] || i === way.length - 1) {
      const k = len[i] > 0 ? Math.min(1, d / len[i]) : 1;
      return { x: way[i - 1].x + (way[i].x - way[i - 1].x) * k, z: way[i - 1].z + (way[i].z - way[i - 1].z) * k };
    }
    d -= len[i];
  }
}

// Tor von außen: Seitennetz, Dach und Rückwand halten den Ball auf, er liegt nicht plötzlich im Netz.
function offGoal(pitch, b, was) {
  const { pos, vel } = b, R = BALL_RADIUS, x = Math.abs(pos.x), end = pitch.halfLength + NET_DEPTH + R, wide = pitch.goalHalfWidth + R, top = pitch.goalHeight + R;
  if (x < end && Math.abs(pos.z) < wide && pos.y < top + 0.05) vel.x = Math.sign(pos.x) * Math.max(OUTFLY.roof, Math.abs(vel.x)); // vom Netzdach nach hinten herunter
  if (x >= end || Math.abs(pos.z) >= wide || pos.y >= top) return;
  if (was.y >= top) (pos.y = top), (vel.y = 0);
  else if (Math.abs(was.x) >= end) (pos.x = Math.sign(pos.x) * end), (vel.x = 0);
  else (pos.z = Math.sign(was.z || 1) * wide), (vel.z *= OUTFLY.back.x), (vel.x *= OUTFLY.back.z);
}

// hit(x, y, z): Der Ball schlägt im Zaun ein (Aufprall-Pixel). at: gezeigter Ball { x, y, z, vx, vz } oder null = Ball der Simulation.
export function createOutFly(hit) {
  let f = null;
  const at = { x: 0, y: 0, z: 0, vx: 0, vz: 0 };
  const stop = () => (f = null);
  return {
    get at() {
      return f ? at : null;
    },
    // Toraus: v = Geschwindigkeit des Balls im Schritt davor (die Simulation hat ihn schon angehalten).
    start(m, v) {
      const fence = ballFence(m.pitch), L = m.setPiece?.lineup;
      stop();
      if (!OUTFLY.on || !fence || !L || m.phase !== 'setpiece') return;
      const ball = { ...structuredClone(m.ball), holder: null, noNet: true };
      Object.assign(ball.vel, v);
      f = { sp: m.setPiece, L, ball, fence, x: m.pitch.halfLength + fence.off - BALL_RADIUS, wide: { ...m.pitch, wallX: 999, fenceZ: 999 }, ready: readyAt(m, L), hit: null, over: false, back: null };
      this.step(m);
    },
    // Ein Schritt der Simulation weiter.
    step(m) {
      if (!f) return;
      const { L, ball, fence } = f, { pos, vel } = ball, hand = L.holder != null;
      if (m.setPiece !== f.sp || m.phase !== 'setpiece' || L.done || (hand && L.up > OUTFLY.pick)) return void stop();
      const was = { ...at }, end = f.ready + (hand ? OUTFLY.pick * LINEUP.pick : 0);
      if (!f.back) {
        const prev = { ...pos };
        stepBall(ball, f.wide, STEP);
        offGoal(m.pitch, ball, prev);
        const deep = Math.abs(pos.x) - f.x;
        if (deep > 0 && !f.over && Math.abs(pos.z) < m.pitch.halfWidth + fence.over) {
          if (pos.y > fence.h) f.over = true;
          else {
            pos.x = Math.sign(pos.x) * f.x;
            if (f.hit == null) (f.hit = L.t), hit?.(pos.x, pos.y, pos.z);
            (vel.x *= OUTFLY.back.x), (vel.y *= OUTFLY.back.y), (vel.z *= OUTFLY.back.z);
          }
        }
        if (deep > OUTFLY.beyond) (pos.x = Math.sign(pos.x) * (f.x + OUTFLY.beyond)), (vel.x = vel.z = 0);
        // Zurück: sobald er im Zaun hing und liegt – oder wenn die Zeit sonst nicht mehr reicht.
        const path = wayBack(m.pitch, { x: pos.x, z: pos.z }, L.ball), late = end - path.all / OUTFLY.roll, rests = pos.y < BALL_RADIUS + 0.02 && (f.hit != null || Math.hypot(vel.x, vel.z) < 1.5);
        const above = Math.abs(pos.x) < m.pitch.halfLength + NET_DEPTH + BALL_RADIUS && Math.abs(pos.z) < m.pitch.goalHalfWidth + BALL_RADIUS; // noch über dem Tor
        if ((rests || L.t >= late) && !above && L.t >= (f.hit ?? -1) + OUTFLY.hang) f.back = { path, t0: L.t, y0: pos.y, vy: vel.y, T: Math.max(0.3, end - L.t) };
        Object.assign(at, pos);
      } else {
        const { path, t0, y0, vy, T } = f.back, t = L.t - t0, k = Math.min(1, t / T), p = along(path, path.all * roll(k));
        (at.x = p.x), (at.z = p.z);
        // Er fällt dabei herunter; von jenseits des Zauns kommt er im Bogen darüber.
        at.y = f.over ? BALL_RADIUS + (y0 - BALL_RADIUS) * (1 - k) + 4 * (fence.h + 1) * k * (1 - k) : Math.max(BALL_RADIUS, Math.min(y0 + vy * t - 4.905 * t * t, BALL_RADIUS + (y0 - BALL_RADIUS) * (1 - k * k))); // am Ende liegt er, auch nach einer Kerze
      }
      (at.vx = (at.x - was.x) / STEP), (at.vz = (at.z - was.z) / STEP);
    },
  };
}
