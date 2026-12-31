// Ball beruhigen nach dem Ballgewinn (docs/TAKTIK-KERN-15-BERUHIGEN.md, an seit 2026-12-25). Nur Großfeld.
// Echt (Metrica Sample Data, 2 Spiele mit allen Laufwegen) ist der Ball 5 s nach einem Gewinn im Mittelfeld im Median 2 m weiter vorn, im
// Spiel 22 m; nach hinten gehen echt 31 % der ersten Pässe (StatsBomb Open Data, 80 Spiele), im Spiel 14 %. Hier entscheidet eine Mannschaft
// nach dem Gewinn: kontern oder erst einmal Ruhe hineinbringen.
//   styles – Spielweisen, die beruhigen: so viele Feldspieler des Gegners müssen beim Gewinn torseitig vom Ball stehen (geordnet), sonst
//            geht es sofort nach vorn. Alle Spielweisen zusammen kosteten 0,4–0,8 Tore je Spiel (2 × 4 min) – daher nur Kurzpass.
//   T      – höchstens so lange (s); endet vorher, wenn slack Gegner überspielt sind oder der Ball ins Angriffsdrittel kommt.
//   Der Ballführende spielt den freiesten Mitspieler an (auch zurück): kein Gegner binnen free m, Abfangrisiko (actions.js passRisk) höchstens
//   risk, höchstens reach m weit; Raum nach vorn zählt fwd je Meter. Kommt ein Gegner auf press m heran, sofort, sonst mit Chance k.
// Alle Werte Spielwerte.
import { dist2d } from '../core/math.js';
import { passRisk } from './actions.js';
import { attackDir } from './players.js';

export const SETTLE = { on: true, styles: { kurzpass: 6 }, T: 3, slack: 2, k: 0.6, press: 5, free: 4, risk: 0.1, reach: 28, fwd: 0.15 };

// Beruhigt team gerade? Einmal je Zeitpunkt berechnet.
export function settling(m, team) {
  const style = m.plan?.[team]?.style;
  const need = SETTLE.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' ? SETTLE.styles[style === 'positionsspiel' ? 'kurzpass' : style] : null; // Positionsspiel (newstyles.js) beruhigt wie Kurzpass
  if (need == null) return false;
  const c = ((m.settle ??= [null, null])[team] ??= { t: -1, at: -99, on: false, v: false });
  if (c.t === m.time) return c.v;
  c.t = m.time;
  c.v = false;
  const at = m.lostAt?.[1 - team] ?? -99;
  if ((m.lostAt?.[team] ?? -99) > at || m.time - at >= SETTLE.T || m.phase !== 'play') return false;
  const s = attackDir(m, team), bx = m.ball.pos.x * s;
  const behind = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.state === 'normal' && o.pos.x * s > bx).length;
  if (c.at !== at) {
    c.at = at;
    c.on = behind >= need;
  }
  if (behind < need - SETTLE.slack || bx > m.pitch.halfLength / 3) c.on = false;
  return (c.v = c.on);
}

// Abstand des nächsten Feldspielers der anderen Mannschaft.
export function nearestOpp(m, team, pos) {
  let d = Infinity;
  for (const o of m.players) if (o.team !== team && o.role !== 'gk' && o.state === 'normal') d = Math.min(d, dist2d(o.pos, pos));
  return d;
}

// Der freieste sicher anspielbare Mitspieler, oder null.
export function settleMate(m, p) {
  const s = attackDir(m, p.team);
  let best = null, top = -Infinity;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') continue;
    const d = dist2d(t.pos, p.pos);
    if (d < 5 || d > SETTLE.reach) continue;
    const open = nearestOpp(m, p.team, t.pos);
    if (open < SETTLE.free || passRisk(m, p, t.pos, Math.min(16, 3.5 + d * 0.75)) > SETTLE.risk) continue;
    const v = Math.min(open, 10) + SETTLE.fwd * (t.pos.x - p.pos.x) * s - 0.1 * d;
    if (v > top) {
      top = v;
      best = t;
    }
  }
  return best;
}
