// Schnellspiele für große Ligen (echte Ligagrößen, realleagues.js): Ein voll gerechnetes Spiel kostet 1–5 s. Mit 18 Vereinen wären das
// je Spieltag acht Spiele neben dem eigenen. Voll gerechnet werden deshalb nur wenige (bgsim.js runFixtures: zuerst die der nächsten
// Gegner), die übrigen entscheidet dieses Modell: ein vorbereitetes Spiel (career.js prepareMatch) bekommt Ergebnis, Torschützen,
// Spielzeiten und Spielerwerte und geht dann den normalen Weg (recordResult) – Tabelle, Torjägerliste, Noten und Fitness sind komplett.
// Es fehlt nur die Spielanalyse (m.an); Vereine sammeln sie in ihren voll gerechneten Spielen.
//
// GEMESSEN an der vollen Simulation, KI gegen KI, 2026-12-28, 2000 Spiele (Stufen 1/3/4/5/8/12: 200/300/300/400/400/400). Je Stufe:
// Tore je Spiel 3,29 / 3,41 / 3,23 / 2,07 / 3,40 / 4,40; Heimvorteil (Exponent) 0,33 / 0,28 / 0,26 / 0,31 / 0,32 / 0,22; je Punkt
// Stärkeunterschied 0,030 / 0,035 / 0,039 / 0,038 / 0,023 / 0,040; Streuung der Tore zum Zufall allein 1,08 / 1,05 / 1,20 / 1,13 / 1,25 /
// 1,16; Remis 20 / 22 / 22 / 31 / 22 / 18 %. Unterschiede zwischen den Stufen liegen bei Heimvorteil und Stärke im Messfehler: ein Wert.
import { createRng } from '../core/rng.js';
import { poisson, strength } from './pokal.js';

export const QUICKMATCH = {
  // Tore je Mannschaft bei gleicher Stärke ohne Heimvorteil, nach Format; auf dem Großfeld nach der mittleren Stärke (dazwischen linear).
  goals: { 4: 1.355, 5: 1.355, 7: 1.448, 9: 1.385, 11: [[87, 0.857], [130, 1.409], [187, 1.941]] },
  home: 0.28,
  slope: 0.031,
  spread: 0.16, // Tagesform: Tore streuen um so viel mehr als der reine Zufall
  assist: 0.78, // Vorlagen je Tor
  rating: 0.04, // Torgefahr je Wertungspunkt über dem Schnitt der Mitspieler (Exponent, höchstens ±20 Punkte)
  subs: [5, 0.35], // Wechsel: bis zu fünf, jeder mit dieser Chance (gemessen im Schnitt 1,2 bis 2,2)
};
// Werte je ganzem Spiel und Position: [Tore, Vorlagen, Zweikämpfe, Paraden, Blocks, Kopfbälle, Luftlöcher, Fouls, Gelb, Rot].
const ROLE_SMALL = {
  // 4 bis 9 Spieler (Stufen 3 und 4)
  gk: [0, 0.27, 0, 6.2, 0, 0, 0, 0, 0, 0],
  def: [0.023, 0.1, 0.9, 0, 0.46, 1.63, 0.42, 0.24, 0.05, 0.016],
  mid: [0.186, 0.21, 0.67, 0, 0.25, 1, 0.86, 0.27, 0.06, 0.006],
  fwd: [0.821, 0.22, 0.72, 0, 0.21, 1.04, 1.12, 0.27, 0.06, 0.006],
};
const ROLE = {
  // 11 gegen 11 (Stufen 5, 8 und 12)
  gk: [0, 0.003, 0, 4.29, 0, 0, 0, 0, 0, 0],
  def: [0.013, 0.026, 0.49, 0, 0.36, 0.88, 0.22, 0.16, 0.039, 0.009],
  mid: [0.12, 0.177, 0.67, 0, 0.18, 0.6, 0.55, 0.23, 0.057, 0.009],
  fwd: [0.555, 0.265, 0.71, 0, 0.13, 0.86, 0.78, 0.23, 0.051, 0.008],
};
const KEYS = ['goals', 'assists', 'tackles', 'saves', 'blocks', 'headers', 'whiffs', 'fouls', 'yellow', 'red'];

export function goalRate(level, n = 11) {
  const g = QUICKMATCH.goals[n] ?? QUICKMATCH.goals[11];
  if (!Array.isArray(g)) return g;
  const i = Math.max(1, g.findIndex(([s]) => s >= level));
  const [[x0, y0], [x1, y1]] = level > g.at(-1)[0] ? g.slice(-2) : [g[i - 1], g[i]];
  return y0 + ((Math.max(x0, Math.min(x1, level)) - x0) / (x1 - x0)) * (y1 - y0);
}
// Torerwartung [Heim, Gast] aus den Stärken (Ø der besten n Spieler, pokal.js strength).
export function expectedGoals(home, away, n = 11) {
  const base = goalRate((home + away) / 2, n);
  const d = QUICKMATCH.slope * (home - away);
  return [base * Math.exp(QUICKMATCH.home + d), base * Math.exp(-d)];
}
// Torerwartung mal Tagesform: Faktor mit Mittel 1 (Lognormal), so breit, dass die Tore um `spread` mehr streuen als Poisson.
const form = (rng, lam) => {
  const v = Math.log(1 + QUICKMATCH.spread / lam);
  return lam * Math.exp(Math.sqrt(v) * rng.gauss() - v / 2);
};
function pickBy(rng, list, weight) {
  const w = list.map(weight);
  let r = rng.next() * w.reduce((a, b) => a + b, 0);
  return list.find((_, i) => (r -= w[i]) < 0) ?? list.at(-1);
}

// Ein vorbereitetes Spiel ohne Simulation beenden. Fest je Spiel (Startwert des Spiels), der Zufall der Karriere bleibt unberührt.
export function playQuick(career, prepared) {
  const m = prepared.match;
  const rng = createRng((m.seed ^ 0x51c4a11) >>> 0);
  const n = m.pitch.format ?? 5;
  const lam = expectedGoals(strength(career, prepared.home, n), strength(career, prepared.away, n), n);
  const role = (p) => (n < 11 ? ROLE_SMALL : ROLE)[p.role] ?? ROLE.mid;
  if (prepared.humanIsAway) lam.reverse(); // Mannschaft 0 ist der eigene Verein
  const stat = (p) => (m.stats.players[p.id] ??= { ...Object.fromEntries([...KEYS, 'ownGoals', 'shots', 'passes', 'slides', 'cars'].map((k) => [k, 0])), seconds: 0 });
  for (const t of [0, 1]) {
    const share = new Map(m.players.filter((p) => p.team === t).map((p) => [p, 1]));
    const bench = m.bench[t].filter((p) => p.role !== 'gk' && !p.injury);
    for (let k = 0; k < QUICKMATCH.subs[0] && bench.length; k++) {
      if (!rng.chance(QUICKMATCH.subs[1])) continue;
      const off = [...share].filter(([p, s]) => s === 1 && p.role !== 'gk').map(([p]) => p);
      const on = bench.splice(Math.floor(rng.next() * bench.length), 1)[0];
      const out = rng.pick(off.filter((p) => p.role === on.role).length ? off.filter((p) => p.role === on.role) : off);
      if (!out) break;
      const rest = rng.chance(0.4) ? 0.5 : rng.range(0.05, 0.5); // meist zur Halbzeit
      share.set(out, 1 - rest);
      share.set(on, rest);
    }
    const team = [...share];
    for (const [p, s] of team) {
      const st = stat(p);
      st.seconds = m.duration * s;
      role(p).forEach((rate, i) => {
        if (i > 1 && rate) st[KEYS[i]] = i > 8 ? +rng.chance(rate * s) : poisson(rng, rate * s);
      });
    }
    m.score[t] = poisson(rng, form(rng, lam[t]));
    const mean = team.reduce((a, [p]) => a + p.rating, 0) / team.length;
    const danger = ([p, s]) => role(p)[0] * s * Math.exp(QUICKMATCH.rating * Math.max(-20, Math.min(20, p.rating - mean)));
    for (let g = 0; g < m.score[t]; g++) {
      const scorer = pickBy(rng, team, danger)[0];
      const helper = rng.chance(QUICKMATCH.assist) ? pickBy(rng, team.filter(([p]) => p !== scorer), ([p, s]) => role(p)[1] * s)[0] : null;
      stat(scorer).goals++;
      if (helper) stat(helper).assists++;
      m.stats.goals.push({ team: t, scorerId: scorer.id, assistId: helper?.id ?? null, ownGoal: false, time: 0 });
    }
  }
  m.an = null;
  m.phase = 'ended';
  return m;
}
