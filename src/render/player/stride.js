// Schritt mit festem Standfuß (Audit P0-4): Der Fuß bleibt beim Aufsetzen am Platz liegen, das Bein wird aus Hüfte und Fuß berechnet.
// Nur Darstellung – liest Position und Drehung der Figur, die Simulation merkt davon nichts.
// Diagnose (Großfeld, 60 s): Der Fuß am Boden rutschte um 100–230 % der Körperstrecke mit und steckte in 11–34 % der Zeit im Rasen –
// die Beine schwangen nach festen Winkeln, unabhängig von der gelaufenen Strecke.
import { DRIVE } from './drive.js';
import { BACKSTEP, backness } from './heading.js';
import { leadFoot } from './lead.js';
import { habit, MOTION } from './motion.js';
import { clearGround, smooth, STEP } from './poses.js';
import { RUNUP } from './runup.js';
import { toHit } from './strike.js';
import { BALL_VISUAL_RADIUS } from '../BallModel.js';
import { LIMP, riseOf, styled, WORN } from './style.js';

// Schrittfolge je Tempo: [m/s, Schritte je s, Anteil des Schrittpaars mit Bodenkontakt]. Quellen: Gehen 0,94/1,32/1,77 m/s (Schrittlänge ×
// Kadenz, J NeuroEng Rehab 6:9) mit ~60 % Kontakt; Übergang Gehen/Laufen 2,1 m/s bei ~140 Schritten/min (Kontakt 50 % = keine
// Flugphase, Definition); 5,66 m/s 3,16 Schritte/s, 0,170 s (5000-m-Rennen, PMC8473258); 8,32 und 9,33 m/s 4,49/4,73 Schritte/s, 0,117/
// 0,104 s (Fußballer im Sprint, PMC12047830). Stand: 0,76 (bisheriger Takt der Figur). Dazwischen linear.
const GAIT = [[0, 0.764, 0.62], [0.94, 1.6, 0.6], [1.32, 1.87, 0.6], [1.77, 2.11, 0.6], [2.1, 2.33, 0.5], [5.66, 3.16, 0.269], [8.32, 4.49, 0.263], [9.33, 4.73, 0.246]];
// Mit eigenem Laufstil (MOTION.style) auch das Traben nach Messwerten: 2,5/3,06/3,61 m/s mit 37,7/34,7/32,6 % Bodenkontakt und 0,80/0,82/0,84 ×
// √(g/Beinlänge) Schritten je s (115 Läufer, Patoz u. a. 2022, PMC9760857, hier für 0,94 m Beinlänge). Vorher schlichen sie (47/44/40 %).
const JOG = [...GAIT.slice(0, 5), [2.5, 2.58, 0.377], [3.06, 2.65, 0.347], [3.61, 2.71, 0.326], ...GAIT.slice(5)];
// Die Figur hat kürzere Beine (0,815 m statt ~0,94 m): schnellere Schritte (Wurzel des Längenverhältnisses, hergeleitet).
const LEG_FIT = 1.07;
const REACH = 0.88; // m: weiter kann der Körper über einen stehenden Fuß nicht hinweg (Beinlänge der Figur, hergeleitet)
const FRONT = 0.36; // Anteil davon vor der Hüfte (Spielwert)
// Fuß der Figur (model.js buildLegs): Knöchelhöhe, Ferse und Schuhspitze vor/hinter dem Knöchel (starrer Schuh, rollt über die Spitze ab).
const ANKLE = 0.075, HEEL = 0.085, TOE = 0.21;
const CLEAR = 0.02; // m: so hoch schwingt der Schuh mindestens über den Rasen (Spielwert)
const GAP = 0.1, SPREAD = 0.2, SIDE = 0.4; // m: Seitschritt (GAP, SPREAD Spielwerte; SIDE hergeleitet: Beinlänge bei gesenkter Hüfte)
const TAU = Math.PI * 2;

const G = { f: 0, duty: 0 };
function gait(speed, D = null, S = null, tired = 0) {
  const T = S ? JOG : GAIT;
  let i = 1;
  while (i < T.length - 1 && speed > T[i][0]) i++;
  const a = T[i - 1], b = T[i], t = Math.min(1, Math.max(0, (speed - a[0]) / (b[0] - a[0])));
  G.f = (a[1] + (b[1] - a[1]) * t) * (speed > 0.94 ? LEG_FIT : 1 + (LEG_FIT - 1) * (speed / 0.94));
  G.duty = a[2] + (b[2] - a[2]) * t;
  if (S) (G.f *= S.f), (G.duty *= 1 + (S.duty * (1 + WORN.duty * tired) - 1) * smooth(1.9, 2.5, speed)); // im Gehen bleibt der Kontakt gleich
  if (D?.w) (G.f += Math.max(0, DRIVE.steps * LEG_FIT - G.f) * D.w), (G.duty += Math.min(0, DRIVE.duty - G.duty) * D.go); // Antritt, Bremsen
  return G;
}

// Stand: Die Füße bleiben stehen, auch wenn sich der Körper dreht oder verlagert. Weicht ein Fuß mehr als slack m oder turn rad vom Platz
// unter der Hüfte ab, setzt er mit einem kleinen Schritt (time s) nach, immer nur einer. Spielwerte.
const IDLE = { from: 0.4, to: 0.2, slack: 0.14, turn: 0.5, time: 0.22 };
const SINK = 0.06, RISE = 0.15;
// Torwart in Bereitschaft (m.guard 0…1) und breit vor dem Stürmer (m.broad 0…1; MOTION.keeper, animate.js hipsFirst): Hüfte tiefer (dip m), Füße
// weiter auseinander (still im Stand, go in der Bewegung, m je Fuß), seitwärts bleiben gap m mehr dazwischen, damit er nachsetzt statt zu
// kreuzen, Schritte kürzer und schneller (quick); im Stand setzt er schon ab slack m nach. Spielwerte.
export const GUARD = { dip: [0.17, 0.07], still: [0.12, 0.12], go: [0.12, 0.08], gap: 0.18, quick: 0.4, slack: 0.05 };
const guard = (m, [k, w]) => k * (m.guard ?? 0) + w * (m.broad ?? 0);

// Haltung eines Beins: Oberschenkel t (vor −) und s (seitlich), Knie k, Fuß f/y/z.
const PARTS = ['t', 's', 'k', 'f', 'y', 'z'];
const pose = () => ({ t: 0, s: 0, k: 0.08, f: 0, y: 0, z: 0 });
// on: Fuß steht auf (x, z) mit Drehung yaw; early: vor dem Ende der Standphase abgehoben; p0: Phase beim Abheben; step: Fortschritt des
// Ausgleichsschritts (< 0 keiner); cur/from: gezeigte Haltung und die beim Abheben.
// Kürzere, dafür schnellere Schritte mit Ball am Fuß (cr 0…1) und seitwärts (Seitschritt statt Kreuzschritt). Spielwerte.
// Rückwärts 9 % mehr Schritte je s (Rasica u. a. 2020, PMC7557486).
const short = (m, cr) => ((1 - 0.22 * cr) * (1 - 0.4 * Math.abs(m.fp?.vx ?? 0)) * (1 - GUARD.quick * (m.guard ?? 0))) / (1 + 0.09 * backness(m.fp));
const driven = (m) => (MOTION.drive ? m.drive : null);
// Schritte je s der Figur (poses.js: Takt der Laufbewegung).
const own = (m, speed) => { const g = gait(speed, driven(m), styled(m), m.worn ?? 0); if (m.runup?.f) g.f = m.runup.f; return g; }; // im Anlauf eigene Schrittzahl (runup.js)
export const stepRate = (m, speed, cr) => own(m, speed).f / short(m, cr);
export const hub = (m, speed) => { const { f, duty } = own(m, speed); return riseOf(f / LEG_FIT, duty); }; // Hub des Körpers je Schritt (m), wie motion.js RISE für einen Menschen
// Ende der Standphase (rad im Schrittpaar), ohne Ball und vorwärts.
export const stanceEnd = (m, speed) => { const { f, duty } = own(m, speed); return Math.min(duty, (Math.min((speed * duty * 2) / f, REACH) * f) / (2 * Math.max(0.1, speed))) * TAU; };
const newLeg = () => ({ on: false, early: false, x: 0, z: 0, yaw: 0, p0: 0, pr: -1, step: -1, cur: pose(), from: pose() });
const OUT = { ...pose(), ok: true };
const copy = (a, b) => { for (const n of PARTS) a[n] = b[n]; };
const lift = (L, p) => ((L.on = false), (L.p0 = p), (L.pr = -1), copy(L.from, L.cur));

const V = [0, 0, 0];
const rx = (v, a) => { const c = Math.cos(a), s = Math.sin(a), y = v[1] * c - v[2] * s; v[2] = v[1] * s + v[2] * c; v[1] = y; };
const ry = (v, a) => { const c = Math.cos(a), s = Math.sin(a), x = v[0] * c + v[2] * s; v[2] = v[2] * c - v[0] * s; v[0] = x; };
const rz = (v, a) => { const c = Math.cos(a), s = Math.sin(a), x = v[0] * c - v[1] * s; v[1] = v[0] * s + v[1] * c; v[0] = x; };
// Achse i des Fußes (Drehung yaw, Neigung pitch in Figur-Koordinaten) in den Achsen des Unterschenkels.
function footAxis(i, yaw, pitch, hips) {
  V[0] = V[1] = V[2] = 0;
  V[i] = 1;
  rx(V, pitch);
  ry(V, yaw);
  ry(V, -hips.rotation.y);
  rz(V, -hips.rotation.z);
  rx(V, -OUT.t);
  rz(V, -OUT.s);
  rx(V, -OUT.k);
  return V;
}

// Beugung für das Ziel (x, y, z) des Knöchels ab Hüftgelenk (d = Abstand, höchstens a + b), in den Achsen der Hüfte; a, b = Länge
// Oberschenkel, Unterschenkel. → OUT t, s, k.
export function fold(x, y, z, d, a, b) {
  OUT.k = Math.acos(Math.max(-1, Math.min(1, (d * d - a * a - b * b) / (2 * a * b))));
  const p = a + b * Math.cos(OUT.k), q = b * Math.sin(OUT.k);
  OUT.s = Math.asin(Math.max(-1, Math.min(1, x / p)));
  const t = Math.atan2(z, y) - Math.atan2(-q, -p * Math.cos(OUT.s));
  OUT.t = Math.atan2(Math.sin(t), Math.cos(t));
  return OUT;
}

// Bein lösen: Hüftgelenk → Knöchel eines Fußes, der flach auf (tx, tz) stünde (Figur-Koordinaten, Drehung yaw). roll > 0 Ferse hoch
// (dreht um die Spitze), < 0 Spitze hoch (dreht um die Ferse); reicht das Bein nicht, rollt der Fuß weiter. side1: immer über die Spitze.
function solve(m, side, tx, tz, yaw, roll, side1) {
  const { hips } = m.bones, rest = m.rest, h = rest[`upperLeg${side}`][0];
  const a = -rest[`lowerLeg${side}`][1], b = -rest[`foot${side}`][1], max = (a + b) * 0.9998;
  const cy = Math.cos(hips.rotation.y), sy = Math.sin(hips.rotation.y), cz = Math.cos(hips.rotation.z), sz = Math.sin(hips.rotation.z);
  const hx = hips.position.x + h * cz * cy, hy = hips.position.y + h * sz, hz = hips.position.z - h * cz * sy;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const up = side1 || (tx - hx) * fx + (tz - hz) * fz <= 0; // Körper schon über dem Fuß: Ferse löst sich, sonst Aufsetzen mit der Ferse
  let r = up ? Math.max(0, roll) : Math.min(0, roll), dx = 0, dy = 0, dz = 0, d = 0;
  for (let i = 0; i < 12; i++) {
    const c = Math.cos(r), q = Math.sin(r);
    const off = r >= 0 ? TOE - TOE * c + ANKLE * q : -HEEL + HEEL * c + ANKLE * q; // Knöchel vor/zurück
    dx = tx + fx * off - hx;
    dy = (r >= 0 ? TOE * q : -HEEL * q) + ANKLE * c - hy;
    dz = tz + fz * off - hz;
    d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d <= max + 0.001 || (up ? r >= 1.1 : r <= -0.45)) break;
    r += up ? 0.1 : -0.05;
  }
  OUT.ok = d <= max + 0.01;
  if (d > max) (dx *= max / d), (dy *= max / d), (dz *= max / d), (d = max);
  const x1 = dx * cy - dz * sy, z1 = dx * sy + dz * cy, x2 = x1 * cz + dy * sz, y2 = dy * cz - x1 * sz; // in die Achsen der Hüfte
  fold(x2, y2, z1, d, a, b);
  const xx = footAxis(0, yaw, r, hips)[0], xy = footAxis(1, yaw, r, hips)[0], [xz, yz, zz] = footAxis(2, yaw, r, hips);
  OUT.f = Math.atan2(-yz, zz);
  OUT.y = Math.asin(Math.max(-1, Math.min(1, xz)));
  OUT.z = Math.atan2(-xy, xx);
  return OUT;
}

// So viel m steht die Hüfte zu hoch, damit der Fuß flach auf (tx, tz) stehen kann (wie solve ohne Abrollen).
function tooHigh(m, side, tx, tz) {
  const { hips } = m.bones, { rotation: r, position: p } = hips, h = m.rest[`upperLeg${side}`][0], leg = -(m.rest[`lowerLeg${side}`][1] + m.rest[`foot${side}`][1]) * 0.9998;
  const dx = tx - p.x - h * Math.cos(r.z) * Math.cos(r.y), dz = tz - p.z + h * Math.cos(r.z) * Math.sin(r.y);
  return Math.max(0, p.y + h * Math.sin(r.z) - ANKLE - Math.sqrt(Math.max(0, leg * leg - dx * dx - dz * dz)));
}

function bend(bn, side, o) {
  bn[`upperLeg${side}`].rotation.set(o.t, 0, o.s);
  bn[`lowerLeg${side}`].rotation.x = o.k;
  bn[`foot${side}`].rotation.set(o.f, o.y, o.z);
}
function show(bn, side, L, o) {
  if (o !== L.cur) copy(L.cur, o);
  bend(bn, side, o);
}

// Schwungbein: von der Haltung beim Abheben zur Landehaltung o (q 0…1), dazwischen Oberschenkel um raise vor und Knie um bend gebeugt.
function swing(m, side, L, o, q, raise, bend, toes, soft = false) {
  const e = q * q * (3 - 2 * q), arc = Math.sin(Math.PI * q), A = L.from, c = L.cur;
  for (const n of PARTS) c[n] = A[n] + (o[n] - A[n]) * (n === 'k' ? q : e);
  c.t -= raise * Math.sin(Math.PI * q ** 1.6); // Knie am höchsten, wenn sich der andere Fuß abstößt
  c.k += bend * Math.sin(Math.PI * q ** 0.8); // Anfersen etwas früher
  c.f -= toes * arc;
  // Schuh über dem Rasen halten: erst die Spitze anziehen, dann das Knie weiter beugen.
  const a = -m.rest[`lowerLeg${side}`][1], b = -m.rest[`foot${side}`][1], hips = m.bones.hips;
  const hy = hips.position.y + m.rest[`upperLeg${side}`][0] * Math.sin(hips.rotation.z), lean = Math.cos(c.s + hips.rotation.z);
  const deep = m.low > 0.01 || driven(m)?.dip > 0.01, clear = CLEAR + (deep ? 0.05 * Math.abs(c.s) : 0); // Seitschritt, Kurve, weit gespreiztes Bein: höher über den Rasen
  // Nachstellen im Stand (soft): Der Schuh hebt allmählich ab und in feinen Stufen, sonst knickt das gestreckte Knie in einem Bild um 35° ein.
  const over = soft ? clear * smooth(0, 0.4, q) * smooth(0, 0.4, 1 - q) : clear, d = soft ? 0.3 : 1;
  for (let i = 0; i < (soft ? 28 : deep ? 16 : 8); i++) {
    const pitch = c.t + c.k + c.f, y = hy - (a * Math.cos(c.t) + b * Math.cos(c.t + c.k)) * lean - ANKLE * Math.cos(pitch);
    const toe = y - TOE * Math.sin(pitch), heel = y + HEEL * Math.sin(pitch);
    if (Math.min(toe, heel) >= over) break;
    if (toe < heel && pitch > -0.1) c.f -= 0.12 * d;
    else (c.k += 0.1 * d), (c.t -= 0.05 * d), (c.f -= 0.05 * d);
  }
  show(m.bones, side, L, c);
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Beine der Laufbewegung (letzter Schritt von poses.js locomotion, Hüfte und Oberkörper stehen schon). s = Tempo 0…1, cr = Ball am Fuß 0…1, ph = gerasterte Phase.
export function plantFeet(m, speed, dt, s, cr, ph) {
  const fp = (m.fp ??= { L: newLeg(), R: newLeg(), x: NaN, z: NaN, vx: 0, vz: 1, still: 0, sink: 0, idle: true });
  const g = m.group, gx = g.position.x, gz = g.position.z, yaw = g.rotation.y, sc = g.scale.x || 1;
  const c = Math.cos(yaw), n = Math.sin(yaw);
  // Laufrichtung in Figur-Koordinaten aus der gezeigten Bewegung (auch seitwärts und rückwärts); steht die Figur trotz Tempo: Laufband.
  const mx = gx - fp.x, mz = gz - fp.z, dist = Math.hypot(mx, mz);
  fp.x = gx;
  fp.z = gz;
  const fresh = !(dist < 0.7); // erster Aufruf oder versetzt
  if (fresh) (fp.L.on = fp.R.on = fp.L.early = fp.R.early = false), (fp.L.step = fp.R.step = -1), (fp.vx = 0), (fp.vz = 1);
  else if (dist > 1e-5) {
    const q = Math.min(1, dt * 12);
    fp.vx += ((mx * c - mz * n) / dist - fp.vx) * q;
    fp.vz += ((mx * n + mz * c) / dist - fp.vz) * q;
    fp.still = 0;
  } else fp.still += dt;
  const stood = fp.idle && !fresh;
  fp.idle = speed < (fp.idle ? IDLE.from : IDLE.to);
  if (fp.idle) {
    const H = MOTION.stand && m.calm ? (m.habit ??= habit(m.hash ?? 0)) : null, bw = (H ? H.wide + 0.07 * m.low : 0) + guard(m, GUARD.still); // eigene Fußstellung, sprungbereit breiter
    // Hüfte so weit tiefer, dass auch das versetzte Bein flach steht (Bogenhöhe Abstand² / 2 · Beinlänge; mit eigenem Stand genau aus der
    // Beinlänge, sonst stünde die Spitze des vorderen Fußes bis 3 cm hoch). Tiefer sofort, hoch mit RISE m/s.
    let away = 0, need = 0;
    for (const side of ['L', 'R']) {
      const L = fp[side], h = m.rest[`upperLeg${side}`][0], on = L.on && !fresh;
      const lx = on ? ((L.x - gx) * c - (L.z - gz) * n) / sc : h + Math.sign(h) * bw, lz = on ? ((L.x - gx) * n + (L.z - gz) * c) / sc : H && H.foot === side ? H.ahead : 0;
      if (on) away = Math.max(away, Math.hypot(lx - h, lz));
      if (MOTION.stand) need = Math.max(need, tooHigh(m, side, lx, lz) * (on || fresh ? 1 : Math.max(0, L.step)));
    }
    if (MOTION.stand) fp.sink = Math.min(SINK, Math.max(need, stood ? fp.sink - RISE * dt : 0));
    m.bones.hips.position.y -= MOTION.stand ? fp.sink : Math.min(0.03, away * away * 0.7);
    for (const side of ['L', 'R']) {
      const L = fp[side], O = fp[side === 'L' ? 'R' : 'L'], out = Math.sign(m.rest[`upperLeg${side}`][0]), h = m.rest[`upperLeg${side}`][0] + out * bw;
      const fz = H && H.foot === side ? H.ahead : 0, fy = H ? out * H.toe : 0, sx = (h * c + fz * n) * sc, sz = (fz * c - h * n) * sc; // Platz des Fußes
      if (fresh) (L.on = true), (L.x = gx + sx), (L.z = gz + sz), (L.yaw = yaw + fy);
      if (!L.on && L.step < 0) lift(L, 0), (L.step = 0); // kommt aus dem Lauf: Schritt zu Ende führen
      const lx = ((L.x - gx) * c - (L.z - gz) * n) / sc, lz = ((L.x - gx) * n + (L.z - gz) * c) / sc, ty = wrap(L.yaw - yaw);
      if (L.on && O.step < 0 && (Math.hypot(lx - h, lz - fz) > IDLE.slack + (GUARD.slack - IDLE.slack) * (m.guard ?? 0) || Math.abs(wrap(ty - fy)) > IDLE.turn)) lift(L, 0), (L.step = 0);
      if (L.on) show(m.bones, side, L, solve(m, side, lx, lz, ty, 0, false));
      else {
        L.step += dt / IDLE.time;
        if (L.step >= 1) (L.on = true), (L.step = -1), (L.x = gx + sx), (L.z = gz + sz), (L.yaw = yaw + fy);
        const o = solve(m, side, h, fz, fy, 0, false);
        if (L.on) show(m.bones, side, L, o);
        else swing(m, side, L, o, MOTION.drive ? L.step : Math.round(L.step * 4) / 4, 0.1, 0.35, 0, MOTION.drive);
      }
    }
    return;
  }
  fp.sink = 0;
  const treadmill = fp.still > 0.2;
  const vl = Math.hypot(fp.vx, fp.vz) || 1, vx = treadmill ? 0 : fp.vx / vl, vz = treadmill ? 1 : fp.vz / vl;
  const D = driven(m), px = (D?.x ?? 0) * (1 - DRIVE.hip), pz = (D?.z ?? 0) * (1 - DRIVE.hip), S = styled(m), { f, duty: d0 } = own(m, speed), k = short(m, cr), wide = guard(m, GUARD.go); // px, pz: Füße gegen die Richtung versetzt (drive.js)
  // Seitschritt statt Kreuzschritt (heading.js): Das vordere Bein setzt weiter außen auf, das hintere zieht nur nach – so weit, dass die
  // Füße beim Aufsetzen des hinteren noch GAP m auseinander sind (hergeleitet aus Weg je Schritt und Hüftbreite). Der Körper bleibt mittig,
  // kein Fuß steht weiter als SIDE m außerhalb der Hüfte (sonst kürzerer Bodenkontakt). Schräg nach vorn bleibt es beim normalen Lauf.
  const hip = Math.abs(m.rest.upperLegL[0]) * 2;
  const spread = BACKSTEP.on && !treadmill ? Math.min(SPREAD, Math.max(0, ((speed * k) / f / sc) * Math.abs(vx) - hip - 2 * wide + GAP + GUARD.gap * (m.guard ?? 0)) / 2) * (1 - smooth(0.2, 0.7, vz)) : 0;
  let front = spread > 0 ? FRONT + (0.5 - FRONT) * Math.abs(vx) : FRONT;
  let way = Math.min((speed * d0 * 2) / f, REACH) * k; // Weg des Körpers über den stehenden Fuß
  if (spread > 0) way = Math.min(way, (2 * (SIDE - spread - wide) * sc) / Math.max(0.3, Math.abs(vx)));
  // Versetzt (drive.js) reicht das Bein nach dieser Seite weniger weit: Der Weg am Boden liegt mehr auf der anderen.
  const shove = D ? D.x * vx + D.z * vz : 0;
  if (shove) front = Math.min(Math.max(0, DRIVE.reach - shove) / (way / sc), Math.max(front, 1 - (DRIVE.trail + shove) / (way / sc)));
  const end = Math.min(d0, (way * f) / k / (2 * speed)) * TAU, len = way / sc, across = Math.abs(vz) < 0.5;
  // Antritt aus dem Stand: Das Bein, das als nächstes dran wäre, hebt gerade ab – nicht mitten in einen laufenden Schwung hinein.
  if (stood && m.runup?.phase == null) {
    const k = Math.floor((m.phase - end) / Math.PI) + 1;
    m.phase = end + k * Math.PI + 0.01;
    ph = Math.round(m.phase / STEP) * STEP;
  }
  for (const side of ['L', 'R']) {
    const L = fp[side], off = side === 'L' ? 0 : Math.PI, h = m.rest[`upperLeg${side}`][0], out = spread * Math.sign(vx) * (h * vx > 0 ? 1 : -1) + Math.sign(h) * wide;
    const sore = S && m.sore === side ? LIMP : 1, toe = S ? Math.sign(h) * S.toe * Math.max(0, vz) : 0; // Humpeln: kurz auf dem wunden Bein
    const p = (((m.phase + off) % TAU) + TAU) % TAU;
    L.step = -1;
    if (p >= end * sore) L.early = false;
    if (p < end * sore && !L.early) {
      const u = p / (end * sore);
      if (!L.on) {
        const a = len * sore * (front - u), lx = (h + vx * a + out + px) * sc, lz = (vz * a + pz) * sc;
        L.x = gx + lx * c + lz * n;
        L.z = gz - lx * n + lz * c;
        L.yaw = yaw + toe;
        L.on = true;
      } else if (treadmill) (L.x -= n * speed * dt), (L.z -= c * speed * dt);
      const wx = (L.x - gx) / sc, wz = (L.z - gz) / sc;
      const roll = vz > 0.5 ? (u > 0.55 ? 0.6 * smooth(0.55, 1, u) : -0.25 * (1 - smooth(0, 0.25, u))) : 0;
      const o = solve(m, side, wx * c - wz * n, wx * n + wz * c, wrap(L.yaw - yaw), roll, across);
      if (o.ok) {
        show(m.bones, side, L, o);
        continue;
      }
      L.early = true; // außer Reichweite: vorzeitig abheben
    }
    if (L.on) lift(L, p);
    // Schwungphase gerastert wie die übrige Laufbewegung.
    let pr = (((ph + off) % TAU) + TAU) % TAU;
    if (Math.abs(pr - p) > Math.PI) pr = p;
    if (pr === L.pr) {
      show(m.bones, side, L, L.cur); // gleiche Pose wie im letzten Bild
      continue;
    }
    L.pr = pr;
    const q = Math.max(0, Math.min(1, (pr - L.p0) / (TAU - L.p0))), a = len * sore * front, high = S ? 1 - WORN.lift * (m.worn ?? 0) : 1;
    const o = solve(m, side, h + vx * a + out + px, vz * a + pz, toe, vz > 0.5 ? -0.25 : 0, across);
    swing(m, side, L, o, q, (0.1 + 0.85 * s) * (1 - 0.3 * cr) * (S ? S.knee * high : 1), (0.45 + 1.25 * s) * (1 - 0.3 * cr) * (S ? S.heel * high : 1), 0.35 * cr);
  }
}

// Standbein bei Schuss und Pass (MOTION.kick): Steht der Fuß schon unter dem Körper, bleibt er liegen; sonst setzt er in LAND s neben dem Ball
// auf. Dort bleibt er, bis das Bein nicht mehr reicht oder die Bewegung ausklingt. Dann übernimmt wieder der Lauf: Dieses Bein hebt gerade ab,
// das Schussbein setzt als nächstes auf. Letzter Schritt des Schusses: Hüfte und Oberkörper stehen schon. on = Schuss läuft. Spielwerte.
const LAND = 0.1, UNDER = [-0.3, 0.35], AHEAD = 0.16;
export function plantKick(m, side, dt, on, speed) {
  const K = (m.kickFix ??= { side: null, done: false, x: 0, z: 0, yaw: 0, t: 1, up: 1, land: LAND, from: pose(), cur: pose() });
  if (!on) {
    if (K.side && !K.done && runOn(m, K, speed, true)) bend(m.bones, K.side, K.cur); // dieses Bild noch wie eben, der Lauf übernimmt ab dem nächsten
    return void (K.side = null);
  }
  const g = m.group, sc = g.scale.x || 1, yaw = g.rotation.y, c = Math.cos(yaw), n = Math.sin(yaw), L = m.fp[side];
  if (K.side !== side) {
    const lz = ((L.x - g.position.x) * n + (L.z - g.position.z) * c) / sc, R = m.runup?.prep > 0 ? m.runup : null;
    K.side = side;
    K.done = false;
    copy(K.from, L.cur);
    K.land = LAND;
    const T = toHit(m.strike);
    if (T > 0) {
      // Abspiel (strike.js): Der Fuß steht, wenn der andere am Ball ist – dort, wo er dann ist, in Schussrichtung. Liegt er schon passend, bleibt er liegen.
      const { end: a, vx, vz } = m.strike, x = g.position.x + vx * T, z = g.position.z + vz * T, late = ((L.x - x) * Math.sin(a) + (L.z - z) * Math.cos(a)) / sc;
      if (L.on && late > UNDER[0] && late < UNDER[1]) (K.t = 1), (K.x = L.x), (K.z = L.z), (K.yaw = L.yaw);
      else {
        const h = m.rest[`upperLeg${side}`][0] * 1.25 * sc;
        (K.t = 0), (K.up = Math.max(0, 1 - L.cur.k / 1.2)), (K.yaw = a), (K.land = T);
        K.x = x + h * Math.cos(a) + AHEAD * sc * Math.sin(a);
        K.z = z - h * Math.sin(a) + AHEAD * sc * Math.cos(a);
      }
    } else if (R) {
      // Anlauf (runup.js): Der Platz beim Schuss steht fest, der Fuß setzt kurz vorher daneben auf.
      const a = R.face, h = m.rest[`upperLeg${side}`][0], x = (h * 1.25 + Math.sign(h) * RUNUP.beside) * sc, z = RUNUP.ahead * sc;
      (K.t = 0), (K.up = 1), (K.yaw = a), (K.land = Math.max(LAND, R.left - RUNUP.stand));
      K.x = R.px + x * Math.cos(a) + z * Math.sin(a);
      K.z = R.pz - x * Math.sin(a) + z * Math.cos(a);
    } else if (L.on && lz > UNDER[0] && lz < UNDER[1]) (K.t = 1), (K.x = L.x), (K.z = L.z), (K.yaw = L.yaw);
    else {
      const h = m.rest[`upperLeg${side}`][0] * 1.25 * sc, z = AHEAD * sc + speed * LAND;
      const { t, k } = L.cur, now = m.rest[`lowerLeg${side}`][1] * Math.sin(t) + m.rest[`foot${side}`][1] * Math.sin(t + k); // Fuß jetzt, m vor der Hüfte
      K.t = 0;
      K.up = Math.min(1, Math.abs(z / sc - now) / 0.5); // kurzer Weg: kaum anheben
      K.yaw = yaw;
      K.x = g.position.x + h * c + z * n;
      K.z = g.position.z - h * n + z * c;
    }
  }
  if (K.done && !L.on) return show(m.bones, side, L, L.cur); // wieder im Lauf, Schwung
  const S = K.done ? L : K, wx = (S.x - g.position.x) / sc, wz = (S.z - g.position.z) / sc;
  const o = solve(m, side, wx * c - wz * n, wx * n + wz * c, wrap(S.yaw - yaw), 0, false);
  if (K.done) return void bend(m.bones, side, o); // wieder im Lauf, nächster Schritt: Hüfte steht wegen des Schusses noch tiefer
  if (K.t < 1) {
    K.t = Math.min(1, K.t + dt / K.land);
    const e = smooth(0, 1, K.t);
    for (const k of PARTS) K.cur[k] = K.from[k] + (o[k] - K.from[k]) * e;
    K.cur.k += 0.8 * K.up * Math.sin(Math.PI * K.t); // Fuß hebt sich über den Rasen
  } else if (o.ok) copy(K.cur, o);
  else runOn(m, K, speed, false);
  bend(m.bones, side, K.cur);
  if (K.t < 1) clearGround(m.bones, side, 0.02 * (1 - K.t));
}

// Zurück in den Lauf: Reicht das Standbein noch (on), bleibt der Fuß liegen und die Phase richtet sich nach seinem Platz unter dem Körper;
// sonst hebt es ab. Das andere Bein ist im Schwung und hat bis zum Aufsetzen noch Zeit (im Gehen stehen sonst kurz beide).
function runOn(m, K, speed, on) {
  const L = m.fp[K.side], O = m.fp[K.side === 'L' ? 'R' : 'L'], end = stanceEnd(m, speed);
  K.done = true;
  if (m.fp.idle || K.t < 1) return false;
  const g = m.group, { f, duty } = gait(speed, driven(m)), lz = (K.x - g.position.x) * Math.sin(g.rotation.y) + (K.z - g.position.z) * Math.cos(g.rotation.y);
  const u = on ? FRONT - lz / Math.min((speed * duty * 2) / f, REACH) : 1;
  const p = Math.max(Math.max(0, end - Math.PI) + 0.01, Math.min(u * end, end - 0.01, Math.PI * 0.75));
  copy(L.cur, K.cur);
  m.phase = p - (K.side === 'L' ? 0 : Math.PI) + Math.ceil(m.phase / TAU) * TAU;
  L.early = !on;
  if (on) (L.on = true), (L.x = K.x), (L.z = K.z), (L.yaw = K.yaw);
  else lift(L, p);
  O.early = false;
  lift(O, p + Math.PI);
  return true;
}

// Flache Ballannahme: Innenseite des Fußes an den Ball (x, z Meter in der Figur), w 0…1. Fuß OPEN rad nach außen gedreht und LIFT m über dem
// Rasen; die Ballmitte liegt 16 cm neben (Ballradius + halbe Fußbreite) und 7 cm vor dem Knöchel. Bis FAR m vor und SIDE_IN/SIDE_OUT m
// neben dem Körper. Spielwerte.
const OPEN = 0.7, LIFT = 0.06, FAR = 0.5, SIDE_IN = -0.05, SIDE_OUT = 0.4;
export function reachFoot(m, side, x, z, w) {
  const out = Math.sign(m.rest[`upperLeg${side}`][0]), sn = Math.sin(OPEN), cs = Math.cos(OPEN), sc = m.group.scale.x || 1;
  const tx = out * Math.max(SIDE_IN, Math.min(SIDE_OUT, (out * x) / sc - 0.07 * sn + 0.16 * cs)), tz = Math.max(-0.1, Math.min(FAR, z / sc - 0.07 * cs - 0.16 * sn));
  footAt(m, side, tx, tz, out * OPEN, LIFT, w);
}
// Annahme mit der Sohle (motion.js sole): Ballen vorn oben auf dem Ball.
export function soleFoot(m, side, x, z, w) {
  const out = Math.sign(m.rest[`upperLeg${side}`][0]), sc = m.group.scale.x || 1;
  footAt(m, side, out * Math.max(SIDE_IN, Math.min(SIDE_OUT, (out * x) / sc)), Math.min(FAR, z / sc - 0.12), 0, (2 * BALL_VISUAL_RADIUS) / sc - 0.02, w);
}
// Ballführen (lead.js): Fuß im Schwung an den Ball bzw. Sohle auf den ruhenden Ball (Ballen vorn oben auf dem Ball, Ferse etwas tiefer).
export function leadBall(m, R) {
  const side = R.side > 0 ? 'R' : 'L', sc = m.group.scale.x || 1, hip = m.rest[`upperLeg${side}`][0];
  if (R.sole) return footAt(m, side, R.x / sc, R.z / sc - 0.12, 0, (2 * BALL_VISUAL_RADIUS) / sc - 0.02, R.w, 0);
  const A = leadFoot(R, hip, sc);
  footAt(m, side, A.x, A.z, A.yaw, LIFT, R.w, 0);
}
// Fuß flach mit dem Knöchel über (tx, tz), Drehung yaw, up m über dem Rasen (Figur-Koordinaten), w 0…1, over: Knie unterwegs so viel höher (rad).
export function footAt(m, side, tx, tz, yaw, up, w, over = 0.5) {
  const { hips } = m.bones;
  hips.position.y -= up;
  const o = solve(m, side, tx, tz, yaw, 0, false);
  hips.position.y += up;
  const L = (r, v) => r + (v - r) * w, u = m.bones[`upperLeg${side}`].rotation, k = m.bones[`lowerLeg${side}`].rotation, f = m.bones[`foot${side}`].rotation;
  u.set(L(u.x, o.t), u.y * (1 - w), L(u.z, o.s));
  k.x = L(k.x, o.k) + over * Math.sin(Math.PI * w); // auf dem Weg hin und zurück über dem Rasen
  f.set(L(f.x, o.f), L(f.y, o.y), L(f.z, o.z));
  clearGround(m.bones, side, 0.025);
}
