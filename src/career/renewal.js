// Die Spielerwelt erneuert sich (Master-Test K3, Nutzerauftrag 2026-12-27). Vorher wurde jede Saison jeder der 25 000 Pool-Spieler ein
// Jahr älter, ohne dass je einer aufhörte: ab Saison 3 gab es keine Talente mehr, in Saison 14 waren die Gegner im Mittel 43.
//
// Jede Pool-Nummer durchläuft jetzt die Altersspanne ihrer Klasse (data/tiers.js) im Kreis: Wer das Höchstalter überschreitet, hört auf,
// und unter derselben Nummer beginnt im Mindestalter ein Nachfolger – neuer Mensch, gleiche Position, Klasse und Stärke
// (generator.js heir). Die Alter sind im Pool je Klasse gleichmäßig verteilt, darum bleibt die Verteilung jedes Jahr wie in Saison 1,
// und die Stärke der Vereine ändert sich nicht. Kein neuer Spielwert.
//
// Wer zum eigenen Verein gehört oder gehörte, bleibt derselbe Mensch und altert weiter (heldPeople). Gespeichert werden nur die Nummern,
// die dadurch von der Rechnung abweichen: career.gens = { Nummer: Generation }. Ohne career.gens (Spielstand vor dieser Version) gilt bis
// zum nächsten Saisonwechsel die alte Rechnung.
import { tr } from '../core/i18n.js';
import { TIERS } from '../data/tiers.js';
import { CUSTOM_BASE } from './career.js';
import { AGE_MAX } from './oldboys.js';

const SPAN = Object.fromEntries(TIERS.map((t) => [t.id, t.age]));
const naturalGen = (p, season) => {
  const [lo, hi] = SPAN[p.tier];
  return Math.floor((p.age - lo + season - 1) / (hi - lo + 1));
};
// Der wievielte Spieler unter dieser Nummer gerade spielt (0 = der aus dem Pool).
export const generationOf = (career, p) => (career.gens ? career.gens[p.poolIndex] ?? naturalGen(p, career.season ?? 1) : 0);

// Alle, die der Verein kennt: Sie werden nie ausgetauscht.
export function heldPeople(c) {
  const t = c.transfers ?? {};
  return new Set(
    [
      ...c.clubs.find((x) => x.human).squad,
      ...(c.youth?.prospects ?? []),
      c.youth?.coach?.from,
      ...(c.alumni ?? []).map((a) => a.idx),
      ...(c.farewell?.dead ?? []).map((d) => d.idx),
      ...Object.keys(c.formers ?? {}).map(Number),
      ...(c.legends ?? []).map((l) => l.idx),
      ...(c.oldBoys?.squad ?? []),
      ...(c.oldBoys?.offers ?? []).map((x) => x.idx),
      ...Object.values(c.staff ?? {}).map((s) => s?.idx),
      c.coach?.idx,
      ...(c.saga?.pros ?? []).map((x) => x.idx),
      ...(c.arcs ?? []).map((a) => a.idx),
      ...(c.week?.rumors ?? []).map((r) => r.idx), // offene Gerüchte bleiben über den Sommer am Brett
      ...[t.loans, t.offers, t.pending].flatMap((l) => (l ?? []).map((x) => x.idx)),
    ].filter((idx) => idx != null),
  );
}

// Saisonwechsel, direkt vor dem Hochzählen der Saison. clubs: die Vereine der neuen Saison. deps: { poolPlayer, playerOf, freshRecord }.
// Liefert eine Meldung (nur beim ersten Mal in einem alten Spielstand) oder null.
export function renewWorld(c, clubs, { poolPlayer, playerOf, freshRecord }) {
  const late = !c.gens && c.season > 1;
  // Ehemalige gelten als bekannt, bis sie auch für die Alten Herren zu alt sind; danach zählt nur noch ihre Bilanz (Museum, Rekorde).
  const others = heldPeople({ ...c, formers: {} });
  for (const [k, f] of Object.entries(c.formers ?? {})) {
    const idx = Number(k);
    if (others.has(idx) || idx >= CUSTOM_BASE || playerOf(c, idx).age < AGE_MAX) continue;
    (c.formersPast ??= []).push({ name: f.name ?? playerOf(c, idx).name, goals: f.goals ?? 0, apps: f.apps ?? 0 });
    delete c.formers[idx];
  }
  const held = heldPeople(c);
  // Wäre unter dieser Nummer ab der nächsten Saison ein anderer dran? (Selbst angelegte Spieler haben keine Pool-Nummer.)
  const due = (idx) => idx < CUSTOM_BASE && generationOf(c, poolPlayer(idx)) !== naturalGen(poolPlayer(idx), c.season + 1);
  const gens = {};
  for (const idx of held) if (due(idx)) gens[idx] = generationOf(c, poolPlayer(idx));
  // Wer aufhört, nimmt seine Zahlen mit; der Nachfolger fängt bei null an.
  const playing = new Set(clubs.flatMap((x) => x.squad));
  let gone = 0;
  for (const k of new Set([...Object.keys(c.players), ...Object.keys(c.nemesis ?? {}), ...Object.keys(c.joinedFrom ?? {})])) {
    const idx = Number(k);
    if (held.has(idx) || !due(idx)) continue;
    if ((c.nemesis?.[idx] ?? 0) > Math.max(1, c.nemesisPast?.goals ?? 0)) c.nemesisPast = { name: playerOf(c, idx).name, goals: c.nemesis[idx] };
    for (const list of [c.nemesis, c.nemesisSaid, c.joinedFrom, c.players]) if (list) delete list[idx];
    if (playing.has(idx)) {
      c.players[idx] = freshRecord();
      gone++;
    }
  }
  for (const k of Object.keys(c.relations ?? {})) if (k.split('-').some((x) => !held.has(Number(x)) && due(Number(x)))) delete c.relations[k]; // Freund- und Feindschaften
  c.gens = gens;
  return late && gone ? tr('Generationswechsel in der Liga: Im Sommer haben viele ältere Spieler aufgehört, junge rücken nach.', 'A changing of the guard in the league: plenty of older players called it a day over the summer, and youngsters are moving up.') : null;
}
