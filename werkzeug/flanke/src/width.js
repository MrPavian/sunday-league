// Spiel über die Flügel (Großfeld). Echt (StatsBomb Open Data, 28 Spiele mit Standbildern): Aus der Mitte gehen 25–40 m vor dem Tor 19 %
// der Pässe auf den Flügel, im Spiel 5 % – obwohl der Außen dort gleich oft frei steht (52 zu 50 %). Und wer außen den Ball hat, spielt echt
// zu 45 % zurück und hält ihn so (97 % kommen an), im Spiel zu 9 %.
//   out  – aus der Mitte (|z| < midZ) ab from m vor dem Tor: mit Chance out zum freien Außen (|z| > wideZ, bis reach m weit, höchstens
//          behind m hinter dem Ball).
//   back – außen am Ball und ein Gegner näher als press m: mit Chance back zum freien Mitspieler auf gleicher Höhe oder dahinter.
//   line – außen am Ball: mit Chance line die Linie entlang zum freien Mitspieler auf demselben Flügel (lineMin … lineReach m weiter vorn).
//   noBox – außen vor dem Strafraum kein flacher Pass nach innen (boxplay.js); echt 3–6 % der Aktionen dort, im Spiel 26 %.
//   lead – der Pass nach außen geht lead m die Linie entlang in den Lauf, wenn dort kein Gegner eher hinkommt (sonst in den Fuß).
//   first – die Entscheidung fällt vor Schuss und Strafraumpass (nur weiter als firstFrom m vom Tor).
//   high – die Außen stehen bei Ballbesitz ab highFrom m vor dem Tor high m vor dem Ball.
//   aim – die Flanke zielt bis aim m vor den Läufer Richtung Tor (höchstens aimX m vor die Grundlinie) statt auf den Platz, an dem er an der
//   Abseitslinie wartet: So weit kommt er in der Flugzeit. Echt fallen Kopfbälle aufs Tor 7–10 m vor dem Tor (StatsBomb, 120 Spiele).
//   Frei heißt: kein Gegner binnen free m, Abfangrisiko (actions.js passRisk) höchstens risk.
// Alle Werte Spielwerte.
import { dist2d } from '../core/math.js';
import { passRisk } from './actions.js';
import { attackDir } from './players.js';
import { nearestOpp } from './settle.js';

export const WIDTH = { on: false, out: 0.4, from: 60, midZ: 14, wideZ: 19, reach: 34, behind: 6, back: 0.6, press: 3, backReach: 22, line: 0.6, lineMin: 3, lineReach: 24, lineZ: 16, noBox: true, lead: 0, first: false, high: 0, highFrom: 60, aim: 0, aimX: 7.5, free: 3, risk: 0.15 };
export const widthOn = (m) => WIDTH.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld';

// Der beste freie Mitspieler, für den ok(t, Vorsprung in m, Abstand) gilt, oder null. value bewertet ihn.
function freeMate(m, p, ok, value) {
  const s = attackDir(m, p.team);
  let best = null, top = -Infinity;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') continue;
    const d = dist2d(t.pos, p.pos), ahead = (t.pos.x - p.pos.x) * s;
    if (d < 4 || !ok(t, ahead, d)) continue;
    const open = nearestOpp(m, p.team, t.pos);
    if (open < WIDTH.free || passRisk(m, p, t.pos, Math.min(16, 3.5 + d * 0.75)) > WIDTH.risk) continue;
    const v = value(t, ahead, d, Math.min(open, 10));
    if (v > top) {
      top = v;
      best = t;
    }
  }
  return best;
}

// Außen vor dem Strafraum: kein flacher Pass nach innen.
export const wideNoBox = (m, p) => WIDTH.noBox && widthOn(m) && Math.abs(p.pos.z) > WIDTH.wideZ && m.pitch.halfLength - p.pos.x * attackDir(m, p.team) > 16.5;

// Punkt lead m vor t die Linie entlang, wenn t dort vor jedem Gegner ist; sonst null.
export function widthLead(m, p, t) {
  const s = attackDir(m, p.team), top = m.pitch.halfLength - 5;
  if (!WIDTH.lead || (t.pos.x - p.pos.x) * s < -2) return null;
  const at = { x: Math.min(t.pos.x * s + WIDTH.lead, top) * s, z: t.pos.z }, run = dist2d(t.pos, at);
  return run > 2 && nearestOpp(m, p.team, at) > run + 1 && passRisk(m, p, at, 15) <= WIDTH.risk ? at : null;
}

// Zielpunkt der Flanke auf Läufer r (spot: Laufziel an der Abseitslinie).
export function widthAim(m, r, spot) {
  if (!WIDTH.aim || !widthOn(m)) return spot;
  const s = attackDir(m, r.team), gx = m.pitch.halfLength - WIDTH.aimX;
  if (spot.x * s >= gx) return spot;
  const dx = gx - r.pos.x * s, dz = spot.z * 0.6 - r.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, WIDTH.aim / d);
  const x = r.pos.x * s + dx * k;
  return x > spot.x * s ? { x: x * s, z: r.pos.z + dz * k } : spot;
}

// Höhe des Außen vor dem Ball (Angriffsrichtung) oder null.
export const widthHigh = (m, p, bx) => (WIDTH.high && widthOn(m) && p.role === 'mid' && Math.abs(p.home.z) > m.pitch.halfWidth * 0.3 && m.pitch.halfLength - bx < WIDTH.highFrom ? bx + WIDTH.high : null);

// Anspielstation für p nach der Regel oben, oder null.
export function widthMate(m, p, channel) {
  if (!widthOn(m) || p.role === 'gk') return null;
  const s = attackDir(m, p.team), dx = m.pitch.halfLength - p.pos.x * s, az = Math.abs(p.pos.z), { rng } = m;
  if (dx > WIDTH.from) return null;
  if (az < WIDTH.midZ) {
    if (!WIDTH.out || channel === 'centre' || !rng.chance(WIDTH.out)) return null;
    return freeMate(m, p, (t, ahead, d) => Math.abs(t.pos.z) > WIDTH.wideZ && ahead > -WIDTH.behind && d <= WIDTH.reach, (t, ahead, d, open) => open + 0.3 * ahead - 0.1 * d);
  }
  if (az > WIDTH.wideZ && WIDTH.line && rng.chance(WIDTH.line)) {
    const t = freeMate(m, p, (t, ahead, d) => ahead > WIDTH.lineMin && d <= WIDTH.lineReach && t.pos.z * p.pos.z > 0 && Math.abs(t.pos.z) > WIDTH.lineZ, (t, ahead, d, open) => open + 0.3 * ahead);
    if (t) return t;
  }
  if (az > WIDTH.wideZ && WIDTH.back && nearestOpp(m, p.team, p.pos) < WIDTH.press && rng.chance(WIDTH.back))
    return freeMate(m, p, (t, ahead, d) => ahead < 2 && d <= WIDTH.backReach, (t, ahead, d, open) => open + 0.15 * ahead - 0.1 * d);
  return null;
}
if (globalThis.process?.env?.WD) Object.assign(WIDTH, JSON.parse(process.env.WD)); // nur Messkopie
