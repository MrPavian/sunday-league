// Schnellspiele für große Ligen (echte Ligagrößen, realleagues.js): Ein voll gerechnetes Spiel kostet 1–5 s. Mit 18 Vereinen wären das
// je Spieltag acht Spiele neben dem eigenen. Voll gerechnet werden deshalb nur wenige (bgsim.js runFixtures: zuerst die der nächsten
// Gegner), die übrigen entscheidet dieses Modell: ein vorbereitetes Spiel (career.js prepareMatch) bekommt Ergebnis, Torschützen,
// Spielzeiten und Spielerwerte und geht dann den normalen Weg (recordResult) – Tabelle, Torjägerliste, Noten und Fitness sind komplett.
// Es fehlt nur die Spielanalyse (m.an); Vereine sammeln sie in ihren voll gerechneten Spielen.
//
// GEMESSEN an der vollen Simulation (KI gegen KI, 2026-12-28, scripts/quickmatch-calibrate.mjs; Zahlen in docs/LIGEN.md).
import { createRng } from '../core/rng.js';
import { poisson, strength } from './pokal.js';

export const QUICKMATCH = {
  // Tore je Mannschaft bei gleicher Stärke ohne Heimvorteil, nach der mittleren Stärke beider Vereine (dazwischen linear).
  goals: [[60, 1], [87, 0.868], [130, 1.427], [188, 1.956]],
  home: 0.26, // Heimvorteil (Exponent)
  slope: 0.031, // je Punkt Stärkeunterschied (Exponent)
  spread: 0.17, // Tagesform: Tore streuen um so viel mehr als der reine Zufall (gemessen das 1,13- bis 1,20-Fache von Poisson)
  assist: 0.83, // Vorlagen je Tor
  rating: 0.03, // Torgefahr je Wertungspunkt über dem Schnitt der Mitspieler (Exponent)
  subs: [5, 0.38], // Wechsel: bis zu fünf, jeder mit dieser Chance
};
// Werte je ganzem Spiel und Position: [Tore, Vorlagen, Zweikämpfe, Paraden, Blocks, Kopfbälle, Luftlöcher, Fouls, Gelb, Rot].
const ROLE = {
  gk: [0, 0.004, 0, 4.3, 0, 0, 0, 0, 0, 0],
  def: [0.012, 0.028, 0.49, 0, 0.36, 0.88, 0.22, 0.17, 0.042, 0.011],
  mid: [0.121, 0.176, 0.67, 0, 0.18, 0.6, 0.55, 0.23, 0.063, 0.009],
  fwd: [0.555, 0.265, 0.71, 0, 0.13, 0.85, 0.8, 0.22, 0.048, 0.008],
};
const KEYS = ['goals', 'assists', 'tackles', 'saves', 'blocks', 'headers', 'whiffs', 'fouls', 'yellow', 'red'];
const roleOf = (p) => (ROLE[p.role] ? p.role : 'mid');

export function goalRate(level) {
  const g = QUICKMATCH.goals;
  const i = Math.max(1, g.findIndex(([s]) => s >= level));
  const [[x0, y0], [x1, y1]] = level > g.at(-1)[0] ? g.slice(-2) : [g[i - 1], g[i]];
  return y0 + ((Math.max(x0, Math.min(x1, level)) - x0) / (x1 - x0)) * (y1 - y0);
}
// Torerwartung [Heim, Gast] aus den Stärken (Ø der besten n Spieler, pokal.js strength).
export function expectedGoals(home, away) {
  const base = goalRate((home + away) / 2);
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
  const lam = expectedGoals(strength(career, prepared.home, n), strength(career, prepared.away, n));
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
      ROLE[roleOf(p)].forEach((rate, i) => {
        if (i > 1 && rate) st[KEYS[i]] = i > 8 ? +rng.chance(rate * s) : poisson(rng, rate * s);
      });
    }
    m.score[t] = poisson(rng, form(rng, lam[t]));
    const mean = team.reduce((a, [p]) => a + p.rating, 0) / team.length;
    const danger = ([p, s]) => ROLE[roleOf(p)][0] * s * Math.exp(QUICKMATCH.rating * Math.max(-25, Math.min(25, p.rating - mean)));
    for (let g = 0; g < m.score[t]; g++) {
      const scorer = pickBy(rng, team, danger)[0];
      const helper = rng.chance(QUICKMATCH.assist) ? pickBy(rng, team.filter(([p]) => p !== scorer), ([p, s]) => ROLE[roleOf(p)][1] * s)[0] : null;
      stat(scorer).goals++;
      if (helper) stat(helper).assists++;
      m.stats.goals.push({ team: t, scorerId: scorer.id, assistId: helper?.id ?? null, ownGoal: false, time: 0 });
    }
  }
  m.an = null;
  m.phase = 'ended';
  return m;
}
