// Feinrollen (FIS 2.0 Schritt 4, docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 4): aus der Grundrolle (gk/def/mid/fwd) und dem Platz in der
// Formation (p.formationEntry, Anteil der halben Länge/Breite, Sicht Mannschaft 0) – für alle Formate (Nutzerentscheid E3).
// Nur abgeleitet, nie gespeichert; neu nach Systemwechsel und Wechseln, weil formationEntry dann neu ist. Liest nur – das Spiel nutzt
// die Rollen noch nicht (Schritt 5 ff.).
//   TW – Torwart
//   IV / AV – Innen- / Außenverteidiger: ab vier Verteidigern sind die beiden äußeren AV, sonst alle IV (Dreier-/Zweierkette)
//   6 / 8 / 10 / FL – Mittelfeld: außen (|z| ≥ WING_MID) Flügel; zentral nach Tiefe: die hintersten (innerhalb DEPTH_TOL) sind 6,
//                     wer mindestens DEPTH_GAP davor steht 10, dazwischen 8; stehen alle zentralen auf einer Höhe, sind sie 8
//   MS / FS – Mittelstürmer / Flügelstürmer (|z| ≥ WING_FWD)
// side: L / C / R in Spielrichtung (links ist z < 0 für Mannschaft 0, wie matchlog.js laneOf), Mitte bis |z| < SIDE.
// Grenzen sind Spielwerte, gewählt nach den Systemen in tactics.js (Großfeld- und 9er-Systeme sind in x um 0,6 gestaucht).
export const ROLES = { WING_MID: 0.5, WING_FWD: 0.45, DEPTH_TOL: 0.01, DEPTH_GAP: 0.08, SIDE: 0.15 };

const sideOf = (z) => (z < -ROLES.SIDE ? 'L' : z > ROLES.SIDE ? 'R' : 'C');

// Feinrollen einer Mannschaft: Map id → { role, side }.
export function teamRoles(m, team) {
  const mine = m.players.filter((p) => p.team === team);
  const out = new Map();
  const entry = (p) => p.formationEntry ?? { x: -0.4, z: 0 };
  const defs = mine.filter((p) => p.role === 'def').sort((a, b) => Math.abs(entry(b).z) - Math.abs(entry(a).z));
  const wide = defs.length >= 4 ? new Set(defs.slice(0, 2)) : new Set();
  const mids = mine.filter((p) => p.role === 'mid');
  const central = mids.filter((p) => Math.abs(entry(p).z) < ROLES.WING_MID);
  const xs = central.map((p) => entry(p).x);
  const back = xs.length ? Math.min(...xs) : 0;
  const spread = xs.length ? Math.max(...xs) - back : 0;
  for (const p of mine) {
    const e = entry(p);
    let role;
    if (p.role === 'gk') role = 'TW';
    else if (p.role === 'def') role = wide.has(p) ? 'AV' : 'IV';
    else if (p.role === 'fwd') role = Math.abs(e.z) >= ROLES.WING_FWD ? 'FS' : 'MS';
    else if (Math.abs(e.z) >= ROLES.WING_MID) role = 'FL';
    else if (spread <= ROLES.DEPTH_TOL) role = '8';
    else if (e.x - back <= ROLES.DEPTH_TOL) role = '6';
    else role = e.x - back >= ROLES.DEPTH_GAP ? '10' : '8';
    out.set(p.id, { role, side: p.role === 'gk' ? 'C' : sideOf(e.z) });
  }
  return out;
}

// Feinrolle eines Spielers (für Einzelabfragen; für viele Spieler teamRoles einmal rechnen).
export const fineRole = (m, p) => teamRoles(m, p.team).get(p.id) ?? null;
