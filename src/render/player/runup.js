// Anlauf bei Freistoß, Ecke und Elfmeter (Roadmap 74 c; Schalter MOTION.runup). Nur Darstellung: Die Simulation stellt den Schützen sofort an
// den Ball und lässt ihn nach einer festen Pause schießen. Gezeigt wird er in dieser Zeit weiter hinten, läuft an und ist genau beim Schuss am
// Ball. Jeder Schütze hat seine Variante; Schrittlänge, Tempo und Winkel streuen von Spieler zu Spieler und etwas von Schuss zu Schuss.
// Elfmeter – Häufigkeit so, dass die Summen der Bundesliga stimmen (220 Elfmeter: Pinheiro & Feber 2024, Turk J Kinesiol 10:79, Tabelle 2):
//   1–3 Schritte 50 %, 4–5 42 %, mehr 8 %; schnell 26 %; mit Unterbrechung 35 %. Verteilung innerhalb der Summen: Spielwert.
// Freistoß: meist 2–3 Schritte (Kellis & Katis 2007, J Sports Sci Med 6:154), beim direkten Freistoß zwei Schritte bei allen vier Schützen (Brown
//   u. a., ISBS); im Profifußball auch zwei kurze und ein langer oder vier große (Presse). Häufigkeiten: Spielwerte.
// Winkel 30,3° ± 15,2° (Scurr & Hall 2009, J Sports Sci Med 8:230), Tempo am Ball 3–4 m/s (Kellis & Katis). Schrittmaße: Spielwerte.
import { smooth } from './poses.js';
import { normal, uniform } from './style.js';

const run = (n, d, v) => Array.from({ length: n }, (_, i) => [v * d * Math.min(1, 0.55 + (0.45 * i) / Math.max(1, Math.min(3, n - 1))), d]); // n Schritte zu d s, bis v m/s
const tap = (n, l, d) => Array.from({ length: n }, () => [l, d]);
// Je Variante die Schritte [Länge m, Dauer s, 1 = Hopser]; k 0…1 wählt innerhalb der Variante. Passt sie nicht in die Pause, fallen die ersten weg.
export const KINDS = {
  kurz: (k) => (k < 0.4 ? [[0.8, 0.36]] : [[0.55, 0.42], [0.85, 0.34]]), // ein, zwei kurze Schritte
  gehen: () => [[0.6, 0.52], [0.65, 0.48], [1, 0.33]], // schlendert hin, erst der letzte Schritt ist schnell
  normal: () => [[0.65, 0.42], [0.8, 0.37], [1.15, 0.33]], // zwei kurze, ein langer
  stopp: () => [[0.75, 0.4], ...tap(3, 0.08, 0.16), [1.05, 0.33]], // bremst ab, trippelt auf der Stelle, schießt
  lang: (k) => run(k < 0.5 ? 4 : 5, 0.35, 3.8), // lange Schritte
  stotter: () => [[0.75, 0.37], [0.95, 0.35], ...tap(2, 0.08, 0.16), [0.9, 0.33], [1.15, 0.32]],
  hopser: () => [[0.75, 0.36], [0.95, 0.34], [0.65, 0.34, 1], [1.05, 0.32]], // Hüpfer vor dem letzten Schritt
  weit: () => run(6, 0.3, 4.3), // langer, schneller Anlauf
  trippel: () => [...tap(8, 0.27, 0.18), [0.8, 0.31]], // viele winzige Schritte
};
const SHARE = {
  penalty: { kurz: 12, gehen: 14, normal: 13, stopp: 11, lang: 23, stotter: 12, hopser: 7, weit: 3, trippel: 5 },
  shot: { kurz: 14, gehen: 8, normal: 40, stopp: 4, lang: 26, trippel: 8 }, // Freistoß mit Mauer
  corner: { kurz: 20, gehen: 15, normal: 45, lang: 20 },
  pass: { kurz: 50, gehen: 30, normal: 20 }, // ohne Mauer: meist ein Zuspiel
};
export const RUNUP = {
  angle: 0.529, angleSd: 0.265, // rad, zwischen den Spielern
  len: 0.09, time: 0.05, // Streuung zwischen den Spielern (Anteil)
  each: { angle: 0.07, len: 0.05, time: 0.03, step: 0.05, other: 0.15 }, // von Schuss zu Schuss; other: so oft nimmt er eine andere Variante
  squeeze: 0.93, // so viel schneller dürfen die Schritte werden, damit sie in die Pause passen
  prep: 0.16, swing: 0.08, blend: 0.07, free: 0.06, turn: 0.3, // s vor dem Schuss: ausholen, Bein nach vorn schwingen; Übergang zur echten Fußfläche; Fuß löst sich vom Ball; in Schussrichtung drehen
  carry: 0.16, back: 0.35, // s Auslauf nach dem Schuss; Anteil des eigenen Wegs, mit dem die Figur danach auf ihren Platz zurückkommt
  stand: 0.05, beside: 0.08, ahead: 0.28, // Standbein: s vor dem Schuss aufgesetzt, m weiter außen als im Stand und vor der Hüfte
  lean: 0.5, // Neigung beim Antreten: Anteil der üblichen (er läuft locker an)
  hop: 0.35, // Höhe des Hopsers gegenüber dem Sprung über die Grätsche (0,38 m)
};

const PLAN = { penalty: { type: 'shoot', placed: true }, shot: { type: 'shoot', overWall: true }, corner: { type: 'pass', lofted: true }, pass: null }; // womit er wohl schießt (footwork.js plannedSurface)

export function pickKind(use, h, kick) {
  const S = SHARE[use], u = uniform(kick, 3) < RUNUP.each.other ? uniform(kick, 4) : uniform(h, use === 'penalty' ? 31 : 32);
  let sum = 0;
  for (const k in S) if ((sum += S[k]) > u * 100) return k;
  return 'normal';
}

const LAG = 1 / 60; // die Simulation schießt ein Bild nach der Pause, beim Elfmeter zwei
// Schütze und Zeit bis zum Schuss (s) oder nichts.
export function nextKick(match) {
  const so = match.shootout, sp = match.setPiece;
  if (match.phase === 'shootout') return so?.state === 'aim' ? { id: so.shooterId, key: so.kicks[0].length * 100 + so.kicks[1].length, left: LAG + 1.4 - so.timer, use: 'penalty' } : null;
  if (!sp || sp.taken || (sp.type !== 'freekick' && sp.type !== 'corner' && sp.type !== 'penalty')) return null;
  if (match.phase !== 'setpiece' && !(match.phase === 'play' && match.time - sp.time < 0.05)) return null;
  // Stellen sich die Teams noch auf (sim/lineup.js), geht der Schütze dabei gleich an den Anfang seines Anlaufs: at = sein Platz, k 0 → 1.
  const L = sp.lineup && !sp.lineup.done ? sp.lineup : null, w = L?.men.find((q) => q.id === sp.takerId);
  return { id: sp.takerId, key: sp, left: (sp.type === 'penalty' ? 2 : 1) * LAG + (match.phase === 'play' ? Math.min(0, match.phaseTimer) + sp.time - match.time : match.phaseTimer), use: sp.type !== 'freekick' ? sp.type : match.wallIds ? 'shot' : 'pass', at: w ? { pos: { x: w.x, z: w.z }, facing: { x: w.fx, z: w.fz } } : null, k: L ? smooth(0, L.least, L.t) : 1, ball: L ? L.spot : null }; // ball: Dorthin rollt er noch
}

// Frei hinter dem Schützen: im Feld oder bis an Bande, Zaun, 1 m neben die Linie (setpieces.js), kein Tor und niemand im Weg.
function room(match, p, x, z) {
  const P = match.pitch, side = P.boundary === 'lines' ? P.halfWidth + 1 : P.halfWidth - 0.35;
  if (Math.abs(x) > P.wallX - 0.35 || Math.abs(z) > side || (Math.abs(z) < P.goalHalfWidth + 0.6 && Math.abs(x) > P.halfLength - 0.3)) return false;
  const near = (q) => q && q.id !== p.id && Math.hypot(q.pos.x - x, q.pos.z - z) < 0.65;
  return !near(match.referee) && !match.players.some(near);
}

const N = 60;
export function planRun(match, p, next, hash, foot, scale = 1) {
  const kick = Math.imul(hash ^ Math.round((match.time + (typeof next.key === 'number' ? next.key : 0)) * 60), 0x9e3779b1) | 1, E = RUNUP.each, T = next.left;
  const kind = pickKind(next.use, hash, kick), z = (s, k) => normal(kick, k) * s;
  const long = scale * (1 + RUNUP.len * normal(hash, 13) + z(E.len, 13)), slow = 1 + RUNUP.time * normal(hash, 14) + z(E.time, 14);
  let steps = KINDS[kind](uniform(hash, 33)).map(([l, d, hop], i) => ({ l: l * long * (1 + z(E.step, 40 + i)), d: d * slow, hop: !!hop }));
  const sum = (k) => steps.reduce((a, s) => a + s[k], 0), free = T - 0.02;
  while (steps.length > 1 && sum('d') * RUNUP.squeeze > free) steps.shift();
  const fit = Math.min(1, free / sum('d'));
  if (fit < 0.8) return null; // Pause schon fast vorbei
  for (const s of steps) s.d *= fit;
  // Winkel des Schützen, von der Seite des Standbeins; ist dort kein Platz (Ecke, Bande, Mitspieler), der nächste freie.
  const f = Math.atan2(p.facing.x, p.facing.z), own = Math.max(0.05, Math.min(1.1, RUNUP.angle + RUNUP.angleSd * normal(hash, 12) + z(E.angle, 12))), want = sum('l');
  let best = null;
  for (const d of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, -1.3, -1.7]) {
    const a = f + foot * (own + d), dx = Math.sin(a), dz = Math.cos(a);
    if (Math.abs(own + d) > 1.4) continue;
    let len = 0;
    while (len < want && room(match, p, p.pos.x - dx * (len + 0.1), p.pos.z - dz * (len + 0.1))) len += 0.1;
    if (!best || len > best.len + 0.2) best = { a, dx, dz, len: Math.min(len, want) };
  }
  // Zu wenig Platz: erst weniger Schritte, dann etwas kürzere.
  while (steps.length > 1 && sum('l') * 0.8 > best.len) steps.shift();
  const len = Math.min(best.len, sum('l')), run = sum('d');
  if (len < 0.4) return null;
  // Weg über die Zeit: Tempo zwischen den Schrittmitten gleichmäßig, aus dem Stand.
  const mid = [[0, 0]], way = [0];
  let t0 = 0;
  for (const s of steps) mid.push([t0 + s.d / 2, s.l / s.d]), (s.t = t0), (t0 += s.d);
  mid.push([run, steps.at(-1).l / steps.at(-1).d]);
  for (let i = 0, j = 0; i < N; i++) {
    const t = ((i + 0.5) / N) * run;
    while (j < mid.length - 2 && t > mid[j + 1][0]) j++;
    const [ta, va] = mid[j], [tb, vb] = mid[j + 1];
    way.push(way[i] + va + ((vb - va) * (t - ta)) / Math.max(1e-6, tb - ta));
  }
  const w = way.at(-1);
  return { key: next.key, kind, use: next.use, plan: PLAN[next.use], steps, run, len, a: best.a, face: f, dx: best.dx, dz: best.dz, plant: foot > 0 ? 0 : Math.PI, way: way.map((x) => x / w), x: -best.dx * len, z: -best.dz * len, v: 0, px: p.pos.x, pz: p.pos.z, bx: (next.ball ?? match.ball.pos).x, bz: (next.ball ?? match.ball.pos).z, since: 0, out: false, left: T, f: 0, hop: 0, phase: null, turn: 0, prep: 0 };
}

// Ein Bild weiter: R.x/R.z Versatz zum Platz in der Simulation, R.turn 0 → 1 von der Lauf- in die Schussrichtung, R.prep 0…1 holt aus, 1…2 schwingt
// zum Ball, R.f Schritte je s
// und R.phase Schrittphase (stride.js; der letzte Schritt endet auf dem Standbein), R.hop 0…1 im Hopser. null: wieder auf seinem Platz.
export function stepRun(R, p, next, dt) {
  if (Math.hypot(p.pos.x - R.px, p.pos.z - R.pz) > 1.5) return null; // umgestellt
  (R.px = p.pos.x), (R.pz = p.pos.z);
  if (!(dt > 0)) return R;
  if (next && next.key === R.key && !R.out) {
    R.left = next.left;
    const t = R.run - R.left, u = Math.max(0, Math.min(1, t / R.run)) * N, i = Math.min(N - 1, Math.floor(u));
    const last = R.steps[R.steps.length - 1], s = R.left < 0 ? (-R.left * last.l) / last.d : -R.len * (1 - (R.way[i] + (R.way[i + 1] - R.way[i]) * (u - i)));
    R.v = Math.max(0, (R.dx * s - R.x) * R.dx + (R.dz * s - R.z) * R.dz) / dt;
    (R.x = R.dx * s), (R.z = R.dz * s), (R.f = R.hop = 0), (R.phase = null);
    if (t > 0) {
      const n = R.steps.length;
      let j = 0;
      while (j < n - 1 && t >= R.steps[j + 1].t) j++;
      const S = R.steps[j], q = Math.min(1, (t - S.t) / S.d);
      R.f = 1 / S.d;
      R.phase = R.plant + (j + q - n + 2 * Math.ceil(n / 2) + 2) * Math.PI;
      if (S.hop) R.hop = q;
    }
  } else {
    if (!R.out) {
      // Geschossen: Der Schwung trägt weiter, mehr in Schuss- als in Laufrichtung.
      const x = R.dx + 2 * Math.sin(R.face), z = R.dz + 2 * Math.cos(R.face), l = Math.hypot(x, z) || 1;
      (R.out = true), (R.v = p.kickAnim > 0 || R.use === 'pass' ? R.v : 0), (R.dx = x / l), (R.dz = z / l), (R.left = R.f = R.hop = 0), (R.phase = null);
    }
    R.v *= Math.exp(-dt / RUNUP.carry);
    (R.x += R.dx * R.v * dt), (R.z += R.dz * R.v * dt);
    const off = Math.hypot(R.x, R.z), less = RUNUP.back * Math.hypot(p.vel.x, p.vel.z) * dt;
    if (R.v < 0.3 && off <= Math.max(less, 0.02)) return null;
    if (!off) return R;
    (R.x *= 1 - less / off), (R.z *= 1 - less / off);
  }
  R.turn = Math.max(0, Math.min(1, 1 - R.left / RUNUP.turn));
  R.prep = R.out || R.use === 'pass' ? 0 : R.left > RUNUP.swing ? Math.max(0, 1 - (R.left - RUNUP.swing) / RUNUP.prep) : 2 - Math.max(0, R.left) / RUNUP.swing;
  return R;
}
