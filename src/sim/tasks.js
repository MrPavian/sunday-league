// Einzelaufgaben und Standards (ROADMAP 68, docs/TAKTIK-KERN-35-AUFGABEN.md). Schalter TASKS, aus = es gibt sie nicht (bitgleich). Ab dem Rasenplatz (7 gegen 7).
//   watch:star   – ihren stärksten Stürmer nimmt das ganze Spiel über derselbe Mann: unser Verteidiger mit dem besten Zweikampf und Tempo (ohne
//                  Verteidiger einer aus dem Mittelfeld), gap m torseitig, weiter weg als sprint m im Sprint. Einem Mittelfeldspieler nachzulaufen
//                  riss Löcher (Doku 35)
//   corner:…     – einstudierte Ecke: share der Ecken gehen auf den ersten Pfosten, den langen Pfosten oder kurz, der Rest wie sonst
//   takers       – feste Schützen aus dem Vereinsheim (club.tactic.takers) für Elfmeter, Ecke und Freistoß in Tornähe (free: Anteil der halben
//                  Platzlänge bis zum Tor); ohne Angabe wie bisher: beim Elfmeter der Beste, sonst der Nächste
// Alle Zahlen sind Spielwerte.
import { dist2d, norm } from '../core/math.js';
import { attackDir, clampToPitch } from './players.js';

export const TASKS = { on: false, minFormat: 7, groups: ['watch', 'corner'], share: 0.75, free: 0.65, gap: 1.2, sprint: 2.5 };
export const TAKER_KINDS = ['penalty', 'freekick', 'corner'];
export const tasksFit = (format) => TASKS.on && format >= TASKS.minFormat;

// Der feste Schütze, wenn er auf dem Platz steht und laufen kann.
export function fixedTaker(m, type, team, spot) {
  const idx = tasksFit(m.pitch.format ?? 5) ? m.takers?.[team]?.[type] : null;
  if (idx == null) return null;
  if (type === 'freekick' && dist2d(spot, { x: attackDir(m, team) * m.pitch.halfLength, z: 0 }) > TASKS.free * m.pitch.halfLength) return null;
  return m.players.find((p) => p.team === team && p.poolIndex === idx && p.role !== 'gk' && p.state === 'normal') ?? null;
}

// Ihr stärkster Stürmer.
export const starOf = (m, team) => m.players.filter((o) => o.team === team && o.role === 'fwd').sort((a, b) => b.rating - a.rating || (a.id < b.id ? -1 : 1))[0] ?? null;

// Sonderbewacher: derselbe Mann, solange er auf dem Platz steht (Ausfall oder Wechsel: der nächste). busy: ids, die gerade zum Ball gehen;
// seen(m, o): wo er den Gegner sieht (ai/team.js reactPos). Beide bleiben bei der übrigen Manndeckung außen vor (manmark.js).
export function watchStar(m, team, ownGoal, busy, seen) {
  const w = (m.watch ??= [{}, {}])[team], star = starOf(m, 1 - team), ok = (p) => p.state === 'normal' && (p.role === 'def' || p.role === 'mid');
  let man = m.players.find((p) => p.id === w.man && ok(p));
  if (!man) man = m.players.filter((p) => p.team === team && ok(p)).sort((a, b) => (b.role === 'def') - (a.role === 'def') || b.attrs.tackling + b.attrs.pace - a.attrs.tackling - a.attrs.pace || (a.id < b.id ? -1 : 1))[0];
  (w.man = man?.id ?? null), (w.star = star?.id ?? null);
  if (!man || !star || star.state !== 'normal' || busy.has(man.id)) return;
  const at = seen(m, star), g = norm(ownGoal.x - at.x, ownGoal.z - at.z), x = at.x + g.x * TASKS.gap, z = at.z + g.z * TASKS.gap;
  m.tactics[man.id] = { type: 'mark', ...clampToPitch(m.pitch, x, z), trap: dist2d(man.pos, { x, z }) > TASKS.sprint };
}
