// Spiel über die Flügel (Großfeld). Echt (StatsBomb Open Data, 28 Spiele mit Standbildern): Aus der Mitte gehen 25–40 m vor dem Tor 19 %
// der Pässe auf den Flügel, im Spiel 5 % – obwohl der Außen dort gleich oft frei steht (52 zu 50 %). Und wer außen den Ball hat, spielt echt
// zu 45 % zurück und hält ihn so (97 % kommen an), im Spiel zu 9 %.
//   out  – aus der Mitte (|z| < midZ) ab from m vor dem Tor: mit Chance out zum freien Außen (|z| > wideZ, bis reach m weit, höchstens
//          behind m hinter dem Ball).
//   back – außen am Ball und ein Gegner näher als press m: mit Chance back zum freien Mitspieler auf gleicher Höhe oder dahinter.
//   Frei heißt: kein Gegner binnen free m, Abfangrisiko (actions.js passRisk) höchstens risk.
// Alle Werte Spielwerte.
import { dist2d } from '../core/math.js';
import { passRisk } from './actions.js';
import { attackDir } from './players.js';
import { nearestOpp } from './settle.js';

export const WIDTH = { on: false, out: 0.4, from: 60, midZ: 14, wideZ: 19, reach: 34, behind: 6, back: 0.6, press: 5, backReach: 22, free: 3, risk: 0.15 };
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

// Anspielstation für p nach der Regel oben, oder null.
export function widthMate(m, p, channel) {
  if (!widthOn(m) || p.role === 'gk') return null;
  const s = attackDir(m, p.team), dx = m.pitch.halfLength - p.pos.x * s, az = Math.abs(p.pos.z), { rng } = m;
  if (dx > WIDTH.from) return null;
  if (az < WIDTH.midZ) {
    if (!WIDTH.out || channel === 'centre' || !rng.chance(WIDTH.out)) return null;
    return freeMate(m, p, (t, ahead, d) => Math.abs(t.pos.z) > WIDTH.wideZ && ahead > -WIDTH.behind && d <= WIDTH.reach, (t, ahead, d, open) => open + 0.3 * ahead - 0.1 * d);
  }
  if (az > WIDTH.wideZ && WIDTH.back && nearestOpp(m, p.team, p.pos) < WIDTH.press && rng.chance(WIDTH.back))
    return freeMate(m, p, (t, ahead, d) => ahead < 2 && d <= WIDTH.backReach, (t, ahead, d, open) => open + 0.15 * ahead - 0.1 * d);
  return null;
}
if (globalThis.process?.env?.WD) Object.assign(WIDTH, JSON.parse(process.env.WD)); // nur Messkopie
