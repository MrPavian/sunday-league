// Eingespielte Spielidee im Spiel (ROADMAP 66, docs/TAKTIK-KERN-34-SPIELIDEE.md). Schalter DRILL, aus = bitgleich.
// m.teams[t].drill sagt je Spielweise, wie gut sie sitzt (0…1, career/playidea.js). Ohne Angabe (KI, Testspiel) sitzt alles.
// Je fremder die Spielweise (u = 1 − Stand), desto mehr
//   pull – fallen die Werte auf „Ausgewogen“ zurück (Anteil bei u = 1): Man verfällt in das, was man kennt.
//   err  – streuen die Pässe: Laufwege und Zuspiel passen noch nicht zusammen (actions.js).
// Beides Spielwerte.
import { STYLES } from './tactics.js';

export const DRILL = { on: false, pull: 0.5, err: 0.3 };

export function drilled(m, team, base) {
  const known = DRILL.on ? m.teams?.[team]?.drill?.[m.plan?.[team]?.style] ?? 1 : 1;
  if (known >= 1) return base;
  const out = { ...base, slip: 1 - known };
  for (const k of Object.keys(STYLES.ausgewogen)) if (typeof base[k] === 'number' && typeof STYLES.ausgewogen[k] === 'number') out[k] = base[k] + (STYLES.ausgewogen[k] - base[k]) * out.slip * DRILL.pull;
  return out;
}
