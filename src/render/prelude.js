// Vor dem Anpfiff (Roadmap 74 h; Schalter MOTION.prelude): Jede Elf steckt im Kreis die Köpfe zusammen, am Mittelpunkt geben sich die Kapitäne die
// Hand und der Schiedsrichter wirft die Münze; dann laufen alle an ihre Plätze. Nur Darstellung: main.js hält die Simulation an, bis die
// Spieler am Ball stehen (ready), wer weiter weg muss, läuft noch in den Anstoß hinein. Tippen oder Enter überspringt (skip).
import { attackDir } from '../sim/players.js';
import { variation } from './reactions.js';

// hold – Dauer von Kreis und Seitenwahl (s), shake – so lange der Handschlag der Kapitäne (s), side/share – Kreis so weit vor der Mittellinie (m,
// höchstens dieser Anteil der Hälfte), space – Platz je Spieler im Kreis (m), clap – so lange klatschen sie vor dem Loslaufen (s), spread – sie laufen
// nicht alle zugleich los (s), time – so lange soll der Weg dauern (s), slow/fast – Lauftempo (m/s), ramp – Anlaufen und Abbremsen (s),
// near – wer so nah am Mittelpunkt steht (m), auf den wird gewartet, far – ab diesem Weg (m) läuft einer early (s) früher los, turn – Drehen (rad/s),
// room – so viel Platz bleibt beim Laufen zwischen zweien (m), sonst wartet einer etwas,
// bow/wide – so weit geht es aus dem Kreis erst nach außen (Anteil des Wegs, höchstens m). Spielwerte.
export const PRELUDE = { hold: 3, shake: 1.3, side: 9, share: 0.45, space: 0.62, clap: 0.7, spread: 0.3, time: 2, slow: 2.2, fast: 6, ramp: 0.45, near: 12, far: 20, early: 0.9, turn: 9, room: 0.6, bow: 0.4, wide: 3 };

const KICK = 1.1, REF = 2; // Kapitäne und Schiedsrichter stehen so weit hinter dem Ball (m, von der Kamera aus)
const TAU = 2 * Math.PI;

// Zeit für d Meter und zurückgelegter Anteil zur Zeit t: anlaufen, laufen, abbremsen.
const speedOf = (d) => Math.min(PRELUDE.fast, Math.max(PRELUDE.slow, d / PRELUDE.time), d / PRELUDE.ramp);
const timeOf = (d) => (d < 0.01 ? 0 : d / speedOf(d) + PRELUDE.ramp);
function partOf(d, t) {
  const T = timeOf(d), r = PRELUDE.ramp;
  if (t <= 0) return 0;
  if (t >= T) return 1;
  const v = speedOf(d);
  return (t < r ? (v * t * t) / (2 * r) : t > T - r ? d - (v * (T - t) * (T - t)) / (2 * r) : v * (t - r / 2)) / d;
}

// Weg im Bogen: aus dem Kreis erst nach außen (Stützpunkt cx, cz), dann zum Platz. k – Anteil des Wegs; Ergebnis x, z und Richtung vx, vz.
const B = { x: 0, z: 0, vx: 0, vz: 0 };
function bend(w, tx, tz, k) {
  const a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
  B.x = a * w.x + b * w.cx + c * tx;
  B.z = a * w.z + b * w.cz + c * tz;
  B.vx = (1 - k) * (w.cx - w.x) + k * (tx - w.cx);
  B.vz = (1 - k) * (w.cz - w.z) + k * (tz - w.cz);
  return B;
}

// Gleichmäßiges Tempo auf dem Bogen: len[i] – Strecke bis zum Anteil i / CUTS; ergibt den Anteil k nach part der Strecke.
const CUTS = 60;
function measure(w) {
  w.len = [0];
  for (let i = 1, x = w.x, z = w.z; i <= CUTS; i++) {
    const b = bend(w, w.tx, w.tz, i / CUTS);
    w.len.push(w.len[i - 1] + Math.hypot(b.x - x, b.z - z));
    (x = b.x), (z = b.z);
  }
  w.d = w.len[CUTS];
}
function along(w, part) {
  const s = part * w.d;
  let i = 1;
  while (i < CUTS && w.len[i] < s) i++;
  const d = w.len[i] - w.len[i - 1];
  return (i - 1 + (d > 0 ? (s - w.len[i - 1]) / d : 1)) / CUTS;
}

const captainOf = (men) => men.find((p) => p.captain) ?? men.filter((p) => p.role !== 'gk').sort((a, b) => Math.hypot(a.pos.x, a.pos.z) - Math.hypot(b.pos.x, b.pos.z))[0];

export function createPrelude(match) {
  const spots = new Map(), out = { x: 0, z: 0, yaw: 0, gesture: null, speed: 0 }, cx = Math.min(PRELUDE.side, match.pitch.halfLength * PRELUDE.share);
  const add = (id, pos, x, z, yaw, part) => {
    const out = part === 'kreis' ? Math.min(PRELUDE.wide, PRELUDE.bow * Math.hypot(pos.x - x, pos.z - z)) : 0;
    const w = { x, z, tx: pos.x, tz: pos.z, cx: out ? x - Math.sin(yaw) * out : (x + pos.x) / 2, cz: out ? z - Math.cos(yaw) * out : (z + pos.z) / 2, yaw, part, face: yaw, wait: Math.hypot(pos.x, pos.z) < PRELUDE.near };
    measure(w);
    w.from = PRELUDE.spread * variation('kreis', id) - (w.d > PRELUDE.far ? PRELUDE.early : 0);
    spots.set(id, w);
  };
  for (const team of [0, 1]) {
    const men = match.players.filter((p) => p.team === team && p.state !== 'off'), cap = captainOf(men), s = -attackDir(match, team);
    if (cap) add(cap.id, cap.pos, s * 0.4, -KICK, Math.atan2(-s, 0), 'kapitaen');
    // Jeder steht auf der Seite des Kreises, zu der er nachher läuft: So kreuzen sich die Wege nicht.
    const ring = men.filter((p) => p !== cap).map((p) => ({ p, a: Math.atan2(p.pos.z, p.pos.x - s * cx) })).sort((u, v) => u.a - v.a);
    const step = TAU / ring.length, r = Math.max(0.6, (ring.length * PRELUDE.space) / TAU);
    const off = Math.atan2(ring.reduce((q, o, i) => q + Math.sin(o.a - i * step), 0), ring.reduce((q, o, i) => q + Math.cos(o.a - i * step), 0));
    ring.forEach(({ p }, i) => add(p.id, p.pos, s * cx + r * Math.cos(off + i * step), r * Math.sin(off + i * step), Math.atan2(-Math.cos(off + i * step), -Math.sin(off + i * step)), 'kreis'));
  }
  if (match.referee) add('schiri', match.referee.pos, 0, -REF, 0, 'schiri');
  // Wer unterwegs jemandem zu nahe käme, läuft etwas später los; der Weiteste zuerst.
  const at = (w, s) => { const b = bend(w, w.tx, w.tz, along(w, partOf(w.d, s - w.from))); return [b.x, b.z]; };
  const men = [...spots.values()].sort((a, b) => b.d - a.d), end = Math.max(...men.map((w) => timeOf(w.d))) + 1;
  men.forEach((w, i) => {
    const first = w.from;
    let best = first, most = 0;
    for (let late = 0; late < 1 && most < PRELUDE.room; late += 0.12) {
      w.from = first + late;
      let near = PRELUDE.room;
      for (let s = -PRELUDE.early; s < end; s += 0.08) for (let j = 0; j < i; j++) { const [ax, az] = at(w, s), [bx, bz] = at(men[j], s); near = Math.min(near, Math.hypot(ax - bx, az - bz)); }
      if (near > most) (most = near), (best = w.from);
    }
    w.from = best;
  });
  const last = (only) => Math.max(0, ...[...spots.values()].filter((w) => !only || w.wait).map((w) => w.from + timeOf(w.d)));
  let t = 0, go = PRELUDE.hold;
  return {
    get ready() { return t >= go + last(true); },
    get done() { return t >= go + last(false); },
    skip() {
      if (t >= go - PRELUDE.early) return; // die Ersten laufen schon
      go = t;
      for (const w of spots.values()) w.from = Math.max(0, w.from);
    },
    update(dt) { t += dt; },
    // Wo Spieler id steht, wohin er schaut und welche Geste er macht; pos und yaw – wo er ohne die Szene zu sehen wäre. null = er ist an seinem Platz.
    of(id, px, pz, yaw, dt) {
      const w = spots.get(id), run = t - go - (w?.from ?? 0);
      if (!w || run >= timeOf(w.d)) return null;
      const { x, z, vx, vz } = bend(w, px, pz, along(w, partOf(w.d, run)));
      out.speed = w.at && dt > 0 ? Math.min(7, Math.hypot(x - w.at[0], z - w.at[1]) / dt) : 0;
      w.at = [(out.x = x), (out.z = z)];
      // Beim Loslaufen in Laufrichtung drehen, kurz vor dem Platz in die Richtung des Spiels.
      const want = run <= 0 ? w.yaw : timeOf(w.d) - run < 0.35 || w.d < 0.8 ? yaw : Math.atan2(vx, vz), d = Math.atan2(Math.sin(want - w.face), Math.cos(want - w.face));
      out.yaw = w.face += Math.max(-PRELUDE.turn * dt, Math.min(PRELUDE.turn * dt, d));
      out.gesture = run > 0 ? null : w.part === 'schiri' ? (t > PRELUDE.shake ? 'muenze' : null) : w.part === 'kapitaen' ? (t < PRELUDE.shake ? 'handschlag' : null) : t < go - PRELUDE.clap ? 'kreis' : 'klatschen';
      return out;
    },
  };
}
