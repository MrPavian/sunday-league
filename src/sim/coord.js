// Tactical Coordination (FIS 2.0 Schritt 5, docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 7): Wer übernimmt welche länger dauernde Aufgabe?
// Eine Aufgabe bleibt beim selben Spieler, bis sie abläuft (hold Sekunden) oder er sie nicht mehr erfüllen kann (valid) – sonst
// wechselte der Zuständige im Takt hin und her. Reine Buchführung am Spielobjekt (m.tasks), kein Zufall, nicht gespeichert.
//   assign(m, team, kind, pick, { hold, valid }) → Spieler oder null
//     pick()   – Vorschlag, wenn keiner zuständig ist (oder der Zuständige nicht mehr passt)
//     valid(p) – darf der bisherige Zuständige die Aufgabe behalten?
//   release(m, team, kind) – Aufgabe beenden (Phase vorbei)
//   holders(m, team)      – ids aller zuständigen Spieler dieses Teams (damit sie nicht doppelt verplant werden)
import { getPlayer } from './players.js';

export function assign(m, team, kind, pick, { hold = 0.5, valid = () => true } = {}) {
  const tasks = ((m.tasks ??= [{}, {}])[team] ??= {});
  const cur = tasks[kind];
  const p = cur ? getPlayer(m, cur.id) : null;
  if (p && p.team === team && p.state === 'normal' && m.time < cur.until && valid(p)) return p;
  const next = pick();
  if (next) tasks[kind] = { id: next.id, since: m.time, until: m.time + hold };
  else delete tasks[kind];
  return next;
}

export function release(m, team, kind) {
  if (m.tasks?.[team]) delete m.tasks[team][kind];
}

export const holders = (m, team) => new Set(Object.values(m.tasks?.[team] ?? {}).map((t) => t.id));
