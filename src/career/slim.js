// Schlanke Spielstände (PM-03, ROADMAP 90 b): Was niemand mehr liest, fällt beim Saisonwechsel und beim Laden weg.
//   c.reviews    ältere Hefte behalten Schlagzeile und Texte. Die Abschlusstabelle steht in c.history (Fotowand im Museum).
//   c.meetings   je Gegner die letzten Spiele, dazu der höchste Sieg und die höchste Niederlage (Museum, records.js, opponents.js).
//   c.players    die Einzelnoten der alten Saison (Sommer). Sie zählten sonst mit ihren alten Spieltagen zum ersten Monat der neuen.
//   c.pastClubs  von den Saisons bei früheren Vereinen bleiben Liga, Platz, Auf- und Abstieg.
// Die Zahlen sind Spielwerte. Lädt bewusst nichts aus career.js (Dateiring, ARC-01).
export const SLIM = {
  on: false, // schlanke Spielstände (PM-03)
  reviews: 5, // so viele Saisons bleiben Rückblicke vollständig
  meetings: 5, // so viele letzte Spiele bleiben je Gegner
};

// Das erste Spiel mit dem größten Abstand, wie museum.js es sucht – so zeigt das Museum danach dasselbe Spiel.
const furthest = (list, sign) => list.reduce((a, g) => (!a || sign * (g.gf - g.ga) > sign * (a.gf - a.ga) ? g : a), null);

// summer = Saisonwechsel (nextSeason), sonst beim Laden (migrateCareer).
export function slim(c, summer = false) {
  if (!SLIM.on) return;
  if (summer) for (const rec of Object.values(c.players)) delete rec.recent;
  for (const r of c.reviews ?? []) if (r.season <= c.season - SLIM.reviews) (delete r.results, delete r.squad, delete r.table);
  for (const [id, list] of Object.entries(c.meetings ?? {})) {
    const keep = new Set([...list.slice(-SLIM.meetings), furthest(list, 1), furthest(list, -1)]);
    if (keep.size < list.length) c.meetings[id] = list.filter((g) => keep.has(g));
  }
  for (const p of c.pastClubs ?? []) p.history = (p.history ?? []).map(({ season, league, pos, promoted, relegated }) => ({ season, league, pos, promoted, relegated }));
}
