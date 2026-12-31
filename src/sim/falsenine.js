// Falsche Neun (ROADMAP 75 a, docs/TAKTIK-KERN-33-JE-PLATZ.md Abschnitt 6). Schalter FALSE_NINE, aus = „Stürmer lässt sich fallen“ wie vorher:
// Alle Spitzen standen bis vors gegnerische Tor 3 m vor dem Ball, vorn war niemand mehr (Großfeld: 22 statt 15 m bis zur letzten Linie),
// das kostete auf jedem Platz Tore. Teile:
//   one        nur einer kommt entgegen: der zentralste Stürmer, bei gleichem Abstand der bessere Passspieler
//   run        in die Lücke stößt der andere Stürmer; gibt es keinen, der Mittelfeldspieler, der ihr am nächsten ist
//              (ab from, Anteil der halben Länge: Beginn des mittleren Drittels)
//   minFormat  erst ab so vielen Spielern je Mannschaft gibt es den Befehl: darunter steht meist nur eine Spitze vorn, dort half keine Fassung (gemessen)
import { attackDir } from './players.js';
import { clamp } from '../core/math.js';

export const FALSE_NINE = { on: false, one: true, run: true, from: -1 / 3, minFormat: 9 };
const ORDER = 'stuermer_fallen';
export const nineFits = (format, group, value) => !FALSE_NINE.on || group !== 'shape' || value !== ORDER || format >= FALSE_NINE.minFormat;
const nineOn = (m, team) => FALSE_NINE.on && m.orders?.[team]?.shape === ORDER;

// „Stürmer lässt sich fallen“: wie weit die Spitze entgegenkommt (0 … 1). Gleitend statt einer harten
// Schwelle – die Umsetzung sinkt mit der Kraft (fwdDrop 0,51 → 0,48 nach wenigen Minuten). Kombinieren
// (fwdDrop ≈ 0,2) bleibt bei ≈ 0, der Befehl (≈ 0,5) bei 1.
const dropK = (st) => clamp((st.fwdDrop - 0.2) / 0.25, 0, 1);

const forwards = (m, team) => m.players.filter((p) => p.team === team && p.role === 'fwd' && p.state !== 'off');
const nineOf = (m, team) => forwards(m, team).sort((a, b) => Math.abs(a.home.z) - Math.abs(b.home.z) || b.attrs.passing - a.attrs.passing)[0];

export const dropOf = (m, p, st) => (nineOn(m, p.team) && FALSE_NINE.one && nineOf(m, p.team) !== p ? 0 : dropK(st));

// Stößt p gerade in die Lücke, die die falsche Neun vorn lässt?
export function fillsGap(m, p, st) {
  if (!nineOn(m, p.team) || !FALSE_NINE.run || p.role === 'def' || p.role === 'gk' || dropK(st) < 0.5 || m.ball.lastTouch === p.id) return false;
  if (m.ball.pos.x * attackDir(m, p.team) < m.pitch.halfLength * FALSE_NINE.from) return false;
  const nine = nineOf(m, p.team);
  if (!nine || nine === p) return false;
  if (forwards(m, p.team).length > 1) return p.role === 'fwd';
  const far = (q) => Math.hypot(q.pos.x - m.defLine[1 - p.team], q.pos.z);
  return p.role === 'mid' && m.players.every((q) => q === p || q.team !== p.team || q.role !== 'mid' || q.state === 'off' || q.id === m.ball.lastTouch || far(p) <= far(q));
}
