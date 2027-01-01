// Klubkoeffizient und Lostöpfe im Europapokal (ROADMAP 11.17, Nutzerwunsch 2027-01-01): Die Töpfe richten sich wie in echt nach den Ergebnissen
// der letzten fünf Jahre, nicht nach der Stärke von heute. Schalter COEF.on: aus = Töpfe nach Stärke, im dritten Wettbewerb vier Töpfe und acht Spiele.
//
// Echte Regeln:
// - Koeffizient = Summe der letzten fünf Saisons, mindestens 20 % der Fünfjahreswertung des eigenen Verbands
//   (https://www.uefa.com/news-media/news/0252-0cda38714c0d-0874ab234eb6-1000--how-the-club-coefficients-are-calculated/).
// - Punkte ab der Ligaphase: Sieg 2, Remis 1 (Elfmeterschießen zählt nicht), in den K.-o.-Play-offs keine. Dazu Zuschläge: im obersten Wettbewerb 6
//   für die Teilnahme, je Platz ab dem 24. aufwärts 0,25 (dritter Wettbewerb bis Platz 9: 0,125), ab dem Achtelfinale je Runde 1,5 / 1 / 0,5.
//   Mindestens 3 bzw. 2,5 aus den Spielen der Ligaphase im zweiten und dritten Wettbewerb; 2,5 für das Aus in der letzten Qualifikationsrunde
//   des dritten (https://en.wikipedia.org/wiki/UEFA_coefficient, Club point allocations 2024–27).
// - Töpfe: 4 zu 9, im dritten Wettbewerb 6 zu 6 mit je einem Gegner und aus den Topfpaaren 1/2, 3/4, 5/6 je einem daheim und einem auswärts;
//   höchstens zwei Gegner aus demselben Land (https://www.uefa.com/uefaconferenceleague/news/02a8-215821a6c3b6-3209db321888-1000--uefa-conference-league-league-phase-draw/).
//   Der Titelverteidiger des obersten Wettbewerbs führt Topf 1 an (https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Champions_League_league_phase).
//
// Modell: Gespielt wird nur der Wettbewerb des eigenen Vereins. Wer dort dabei war, bekommt seine echten Punkte aus dem Spiel; für alle anderen Saisons gilt
// ein Fünftel des Grundwerts. Grundwerte der Auslandsvereine: gleiche Stelle in der echten Liste 2026/27 (101 Vereine ohne die deutschen, auf 74 verteilt),
// geordnet nach Stärkeklasse und Platz in ihrem Land. Vereine der 1. Liga: die echten deutschen Werte nach Kaderstärke, alle übrigen der Mindestwert.
import { EURO_POOL } from './europadata.js';

export const COEF = { on: false, years: 5, rivals: 2 }; // rivals – so viele Gegner höchstens aus demselben Land
export const SMALL = { pot: 6, days: 6 }; // dritter Wettbewerb: sechs Töpfe zu sechst, sechs Spieltage
export const smallPots = (kind) => COEF.on && kind === 'eu3';

const GERMAN = [147.5, 105, 100.75, 61, 56.5, 27.5];
export const COEF_MIN = 18.58; // 20 % der deutschen Fünfjahreswertung (Wert eines deutschen Neulings 2026/27)
const ABROAD = [
  142.2, 130.9, 127.3, 123.7, 115.3, 104.7, 94.9, 85.6, 83.9, 82, 77.2, 75.1, 73.2, 71.3, 70.3, 66.9, 65.7, 63.9, 63.2, 62.8, 60.7, 58.4, 57.6, 56.6, 56, 54.3, 53.7, 51.2, 49.6, 48.1, 46.5, 45.8, 44.1, 42.9, 38.6, 36.1, 33.7,
  29.7, 28, 26, 24, 23.9, 23.9, 23.9, 22.8, 21.5, 21.2, 20.7, 19.6, 19.2, 16.2, 14.8, 14, 13.8, 13.6, 13.4, 12.7, 12.3, 11.3, 11, 10.5, 10.3, 9.8, 9.5, 8.4, 8.3, 8.1, 7.2, 7, 6.8, 6.1, 6, 5.5, 4.6,
];
const placeAtHome = (x) => EURO_POOL.filter((y) => y.country === x.country).indexOf(x);
const BASE = Object.fromEntries([...EURO_POOL].sort((a, b) => a.tier - b.tier || placeAtHome(a) - placeAtHome(b)).map((x, i) => [x.id, ABROAD[i]]));

const ROUND = { eu1: 1.5, eu2: 1, eu3: 0.5 };
const LEAST = { eu1: 0, eu2: 3, eu3: 2.5 };
const KO = ['r16', 'qf', 'sf', 'f'];
const rankBonus = (kind, pos) => (kind === 'eu1' ? 6 : 0) + (kind === 'eu3' ? Math.max(0, 25 - Math.max(9, pos)) * 0.125 + Math.max(0, 9 - pos) * 0.25 : Math.max(0, 25 - pos) * 0.25);

// Punkte aller Teilnehmer aus einem zu Ende gespielten Wettbewerb: { Vereins-ID: Punkte }.
export function euroPoints(cup) {
  const out = Object.fromEntries(cup.field.map((f) => [f.id, 0]));
  const game = (h, a, hg, ag) => {
    out[h] += hg > ag ? 2 : hg === ag ? 1 : 0;
    out[a] += ag > hg ? 2 : hg === ag ? 1 : 0;
  };
  for (const g of cup.lp.days.flat()) if (g.hg != null) game(g.home, g.away, g.hg, g.ag);
  for (const id of Object.keys(out)) out[id] = Math.max(out[id], LEAST[cup.kind]);
  (cup.final ?? []).forEach((id, i) => (out[id] += rankBonus(cup.kind, i + 1)));
  for (const t of KO.flatMap((st) => cup.ko[st] ?? [])) {
    for (const id of [t.a, t.b]) out[id] += ROUND[cup.kind];
    for (const l of t.legs) game(l.home, l.away, l.hg, l.ag);
  }
  const q = cup.ko.q?.[0];
  if (q?.winner) out[q.winner === q.a ? q.b : q.a] = LEAST.eu3;
  return out;
}

// Am Saisonende festhalten, die letzten fünf Saisons bleiben. Auch ohne Europapokal steht der eigene Verein mit 0 in der Liste.
export function keepPoints(c, cup, me) {
  const old = Object.entries(c.euroCoef ?? {}).filter(([s]) => Number(s) > c.season - COEF.years);
  c.euroCoef = { ...Object.fromEntries(old), [c.season]: { [me]: 0, ...(cup?.lp ? euroPoints(cup) : {}) } };
}

// Saisons aus der Zeit vor dem Koeffizienten: aus der erreichten Runde geschätzt (je Spiel ein Punkt, je überstandener Runde zwei, dazu die Zuschläge).
function guess(c, season) {
  const h = (c.euroHistory ?? []).find((x) => x.season === season);
  if (!h) return 0;
  if (h.reached === 'q') return LEAST.eu3;
  const rounds = h.reached === 'win' ? 4 : KO.indexOf(h.reached) + 1;
  return 8 + (h.kind === 'eu1' ? 6 : 0) + rounds * (2 + ROUND[h.kind]);
}

// Koeffizient eines Teilnehmers vor der Saison. strength(club) – Kaderstärke eines Vereins der eigenen Liga.
export function coefOf(c, f, strength) {
  const base = () => {
    if (!f.human && !f.domestic) return BASE[f.id] ?? 0;
    const order = c.clubs.filter((k) => !k.human || f.human).map((k) => ({ id: k.id, s: strength(k) })).sort((a, b) => b.s - a.s);
    return GERMAN[order.findIndex((k) => k.id === f.id)] ?? COEF_MIN;
  };
  let sum = 0;
  let share = null;
  for (let s = c.season - COEF.years; s < c.season; s++) {
    const p = c.euroCoef?.[s];
    sum += p?.[f.id] ?? (f.human && !p ? guess(c, s) : (share ??= base() / COEF.years));
  }
  return Math.round(Math.max(sum, f.country === 'ger' ? COEF_MIN : 0) * 1000) / 1000;
}

// --- Auslosung mit Ländergrenze ---------------------------------------------------------------------------------
// opp[d][t] = Gegner von Verein t am Spieltag d. Start: eine Auslosung, in der die Töpfe stimmen; danach tauschen zwei gleichartige Paarungen eines Spieltags
// ihre Gegner (Töpfe und Spieltage bleiben gültig), bis keiner gegen sein Land, zweimal denselben oder mehr als COEF.rivals Vereine eines Landes trifft.
// Zuletzt Heim und Auswärts: Gegen jeden Topf (bzw. jedes Topfpaar) hat jeder genau zwei Spiele – wer reihum geht, bekommt je eins. first() liefert den
// Start für vier Töpfe (europa.js drawLeaguePhase, noch ohne Rücksicht auf Länder).
export function drawByCoef(field, potOf, rng, kind, first) {
  const small = smallPots(kind);
  const at = Object.fromEntries(field.map((f, i) => [f.id, i]));
  const opp = small ? sixPots(potOf, rng) : first().map((pairs) => pairs.reduce((o, g) => ((o[at[g.home]] = at[g.away]), (o[at[g.away]] = at[g.home]), o), []));
  mix(field, potOf, rng, opp);
  const home = opp.map(() => []);
  const block = (t) => (small ? potOf[t] >> 1 : potOf[t]);
  const blocks = [...new Set(field.map((_, t) => block(t)))];
  for (const t of field.keys()) for (const b of blocks) {
    // Runde laufen: von t zu einem Gegner aus Block b (Heim), von dort zurück in den Block von t und so weiter, bis der Kreis zu ist.
    for (let x = t, to = b, back = block(t); ;) {
      const d = opp.findIndex((o, i) => block(o[x]) === to && home[i][x] == null);
      if (d < 0) break;
      const y = opp[d][x];
      (home[d][x] = true), (home[d][y] = false), (x = y), ([to, back] = [back, to]);
    }
  }
  return opp.map((o, d) => o.flatMap((u, t) => (home[d][t] ? [{ home: field[t].id, away: field[u].id, hg: null, ag: null }] : [])));
}

// Start für sechs Töpfe: Am Spieltag d spielt Topf p gegen Topf d − p (modulo 6), jeder Topf trifft so jeden einmal, auch sich selbst.
function sixPots(potOf, rng) {
  const seats = Array.from({ length: SMALL.pot }, (_, p) => [...potOf.keys()].filter((t) => potOf[t] === p).map((t) => ({ t, r: rng.next() })).sort((a, b) => a.r - b.r).map((x) => x.t));
  return Array.from({ length: SMALL.days }, (_, d) => {
    const o = [];
    seats.forEach((men, p) => {
      const q = (d - p + SMALL.pot) % SMALL.pot;
      men.forEach((t, i) => (o[t] = q === p ? men[i ^ 1] : seats[q][i]));
    });
    return o;
  });
}

const MIX = { least: 4000, most: 120000, heat: 0.35, hard: 50 }; // Tauschversuche mindestens (gut gemischt) und höchstens, Spielraum für Umwege, Gewicht der harten Regeln
function mix(field, potOf, rng, opp) {
  const n = field.length;
  const land = field.map((f) => f.country);
  const met = field.map(() => new Int8Array(n));
  const from = field.map(() => ({}));
  // So viele Verstöße mehr hat t mit dem Gegner u
  const extra = (t, u) => (land[t] === land[u] ? MIX.hard : 0) + (met[t][u] ? MIX.hard : 0) + ((from[t][land[u]] ?? 0) >= COEF.rivals ? 1 : 0);
  const put = (t, u, by) => ((met[t][u] += by), (from[t][land[u]] = (from[t][land[u]] ?? 0) + by));
  const drop = (t, u) => (put(t, u, -1), put(u, t, -1), extra(t, u) + extra(u, t));
  const join = (t, u) => {
    const x = extra(t, u) + extra(u, t);
    put(t, u, 1);
    put(u, t, 1);
    return x;
  };
  let bad = 0;
  for (const o of opp) o.forEach((u, t) => t < u && (bad += join(t, u)));
  for (let i = 0; i < MIX.most && (i < MIX.least || bad > 0); i++) {
    const d = rng.int(0, opp.length - 1);
    const a = rng.int(0, n - 1);
    if (i % 4 === 0) {
      // Zwei Spieltage tauschen die Spiele eines geschlossenen Kreises von Vereinen: gleiche Gegner, neue Tauschpartner.
      const e = rng.int(0, opp.length - 1);
      for (let x = a; e !== d; ) {
        const y = opp[d][x];
        for (const t of [x, y]) [opp[d][t], opp[e][t]] = [opp[e][t], opp[d][t]];
        x = opp[d][y];
        if (x === a) break;
      }
      continue;
    }
    const b = opp[d][a];
    const x = rng.int(0, n - 1);
    const y = opp[d][x];
    if (x === a || x === b || potOf[x] !== potOf[a] || potOf[y] !== potOf[b]) continue;
    const before = drop(a, b) + drop(x, y);
    const after = join(a, y) + join(x, b);
    if (after <= before || rng.next() < Math.exp((before - after) / MIX.heat)) {
      (opp[d][a] = y), (opp[d][y] = a), (opp[d][x] = b), (opp[d][b] = x);
      bad += after - before;
    } else drop(a, y), drop(x, b), join(a, b), join(x, y);
  }
  if (bad >= MIX.hard) throw new Error('Europapokal: Auslosung der Ligaphase gescheitert');
}
