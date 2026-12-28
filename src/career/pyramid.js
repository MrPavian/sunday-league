// Ligenpyramide (ROADMAP 11.10): Jede Liga hat ihre eigene Vereinsliste (career.leagues), nicht mehr die feste aus clubs.js.
// Am Saisonende steigt in jeder Liga der beste CPU-Verein auf und der schlechteste der Liga darüber ab – vorher stieg nur der
// eigene Verein, die CPU-Vereine blieben für immer in ihrer Liga. Die Liga des eigenen Vereins zählt mit ihrer echten Tabelle,
// die anderen werden per Schnellmodell ausgespielt (Hin- und Rückrunde, Torerwartung wie im Pokal: QUICK in pokal.js).
// Die Ligen ohne den eigenen Verein haben je fünf Vereine (wie clubs.js); Zusatzvereine der großen Liga (EXTRA_CLUBS) gehören
// nur zur Liga des eigenen Vereins und steigen nicht.
import { lifted, niveauOf, TOP_NIVEAU } from '../sim/niveau.js';
import { clubNiveaus, humanClub } from './career.js';
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { PITCHES } from '../sim/pitch.js';
import { EXTRA_CLUBS, LEAGUES, maxLevel } from './clubs.js';
import { poisson, QUICK, quickSlope } from './pokal.js';
import { leagueTitle, localized } from './verband.js';
import { cpuWaives } from './license.js';
import { isReal, outsideClubs, realClubs, zones } from './realleagues.js';

const hashSeed = (...parts) => parts.reduce((h, p) => (Math.imul(h ^ p, 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x2545f491); // wie career.js
const stripSquad = ({ squad, human, ...def }) => def;
const isExtra = (career, level, id) => !isReal(career) && (EXTRA_CLUBS[level] ?? []).some((e) => e.id === id); // echte Ligagröße: alle Vereine sind Stammvereine

// Vereinslisten anlegen (alte Spielstände, neue Karriere): die festen Listen, für die eigene Liga die tatsächlichen Gegner.
// Spielstände von vor der Pyramide nach oben (Stufen 6–8) bekommen die neuen Ligen dazu, mit gewähltem Verband regional benannt.
export function ensureLeagues(career) {
  const own = career.level ?? 1;
  career.leagues ??= {};
  for (let l = 1; l <= maxLevel(career); l++) {
    if (career.leagues[l]) continue;
    career.leagues[l] = l === own ? career.clubs.filter((c) => !c.human && !isExtra(career, l, c.id)).map(stripSquad) : (isReal(career) ? realClubs(l) : LEAGUES[l].clubs).map((d) => localized(career, { ...d }, l, career.leagues));
  }
  return career.leagues;
}

// Vereine einer Liga (ohne Kader), für Nachbarligen, Relegation und Pokale.
export const membersOf = (career, level) => (LEAGUES[level] ? ensureLeagues(career)[level] ?? LEAGUES[level].clubs : []);

// Platz passend zur Liga: Spielerzahl der Liga (Stufe 1: Kleinfeld bis 5 gegen 5). Passt der Heimplatz nicht (Aufsteiger aus dem
// Kleinfeld), spielt der Verein auf dem Platz, den die Liga verlangt; Absteiger in die Freizeitliga auf deren Standardplatz.
export function venueFor(venue, level) {
  const league = LEAGUES[level];
  const fmt = PITCHES[venue]?.format ?? 5;
  if (league.format ? fmt === league.format : fmt <= 5) return venue;
  return league.format ? league.humanVenue : LEAGUES[1].clubs[0].venue;
}

// Stärke eines Vereins wie im Pokal (pokal.js strength: Ø Wertung der besten n im Format der Liga): aus einem Probekader nach
// seiner Kadermischung (tiers) und Kadergröße, gezogen aus dem Spielerpool ohne ihn zu belegen (fest je Verein und Stufe).
// Ein Mittel über die Klassen allein lag nur 3–5 Punkte zwischen den Ligen – zu wenig, die Tabellen wären fast Zufall.
const strCache = new Map();
export function defStrength(def, pool, level, model = 1, topNiv = 8) {
  if (model >= 3) return defStrengthNiveau(def, pool, level, topNiv, model);
  const key = `${def.id}:${level}`;
  if (strCache.has(key)) return strCache.get(key);
  const league = LEAGUES[level];
  const size = SQUAD_SIZE[league.squadShape] ?? 12;
  const n = league.format ?? 5;
  const rng = createRng(hashSeed(level, ...[...def.id].map((ch) => ch.charCodeAt(0))));
  const tiers = Object.entries(def.tiers ?? { ok: 1 });
  const total = tiers.reduce((s, [, w]) => s + w, 0);
  let v = 0;
  for (let rep = 0; rep < STR_SAMPLES; rep++) {
    const ratings = [];
    for (let k = 0; k < size; k++) {
      let u = rng.next() * total;
      const tier = tiers.find(([, w]) => (u -= w) < 0)?.[0] ?? tiers[0][0];
      const list = pool.byTier(tier);
      if (list.length) ratings.push(list[Math.floor(rng.next() * list.length)].rating);
    }
    const top = ratings.sort((a, b) => b - a).slice(0, n);
    v += top.reduce((s, x) => s + x, 0) / Math.max(1, top.length) / STR_SAMPLES;
  }
  strCache.set(key, v);
  return v;
}
// Stärkemodell 3 (Konzept Spielerstärke 12.5): Probekader nach Niveau (career.js clubNiveaus) in der Klassenmischung der
// Freizeitliga, Stärke mit dem Aufschlag des Niveaus (sim/niveau.js).
const NIV_MIX = Object.entries({ ok: 0.5, gut: 0.35, stark: 0.13, dorfstar: 0.02 });
let byTierNiv = null;
function defStrengthNiveau(def, pool, level, topNiv = 8, model = 3) {
  const key = `n${model >= 4 ? 4 : 3}:${def.id}:${level}:${topNiv}`;
  if (strCache.has(key)) return strCache.get(key);
  if (!byTierNiv) {
    byTierNiv = {};
    for (const p of pool.everyone()) (byTierNiv[`${p.tier}:${niveauOf(p.poolIndex)}`] ??= []).push(p);
  }
  const league = LEAGUES[level];
  const size = SQUAD_SIZE[league.squadShape] ?? 12;
  const n = league.format ?? 5;
  const rng = createRng(hashSeed(level, 3, ...[...def.id].map((ch) => ch.charCodeAt(0))));
  const niv = Object.entries(clubNiveaus(def.tiers, level, topNiv));
  const pick = (list) => {
    let u = rng.next() * list.reduce((s, [, w]) => s + w, 0);
    return (list.find(([, w]) => (u -= w) < 0) ?? list[0])[0];
  };
  let v = 0;
  for (let rep = 0; rep < STR_SAMPLES; rep++) {
    const ratings = [];
    for (let k = 0; k < size; k++) {
      const nv = Number(pick(niv));
      const list = byTierNiv[`${pick(NIV_MIX)}:${Math.min(8, nv)}`]; // Profi-Niveau 9/10: aus dem Pool der Oberliga angehoben
      if (list?.length) ratings.push(lifted(list[Math.floor(rng.next() * list.length)], nv, model).rating);
    }
    const top = ratings.sort((a, b) => b - a).slice(0, n);
    v += top.reduce((s, x) => s + x, 0) / Math.max(1, top.length) / STR_SAMPLES;
  }
  strCache.set(key, v);
  return v;
}
// Kadergröße je Liga (wie SQUAD_SHAPES in career.js); Mittel über STR_SAMPLES Probekader, damit ein Ausreißer nicht zählt.
const STR_SAMPLES = 12;
const SQUAD_SIZE = { small: 9, large: 13, xl: 15, xxl: 20 };

// Tabelle einer Liga ohne den eigenen Verein, ausgespielt per Schnellmodell (fest je Spielstand, Saison und Liga).
export function simTable(career, level, pool) {
  const defs = membersOf(career, level);
  const rng = createRng(hashSeed(career.seed, career.season, level, 7331));
  const rows = defs.map((d) => ({ id: d.id, pts: 0, gd: 0, gf: 0, str: defStrength(d, pool, level, career.strength ?? 1, career.pro ? TOP_NIVEAU : 8) }));
  for (const h of rows)
    for (const a of rows) {
      if (h === a) continue;
      const d = h.str - a.str;
      const pp = quickSlope(career, h.str, a.str);
      const gh = poisson(rng, QUICK.base * Math.exp(pp * d + QUICK.home));
      const ga = poisson(rng, QUICK.base * Math.exp(-pp * d));
      h.gf += gh;
      a.gf += ga;
      h.gd += gh - ga;
      a.gd += ga - gh;
      if (gh > ga) h.pts += 3;
      else if (gh < ga) a.pts += 3;
      else {
        h.pts++;
        a.pts++;
      }
    }
  return rows.sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.id.localeCompare(y.id)).map((r) => r.id);
}

// Saisonende: Auf- und Abstieg der CPU-Vereine zwischen allen Ligen. ownOrder: CPU-Vereine der eigenen Liga in Tabellenfolge.
// Gibt die Wechsel zurück ({ level, up, down } mit Vereinsnamen) – für Kreisblatt und Chronik.
// ownRows: Tabelle der eigenen Liga mit dem eigenen Verein, ownMove: +1/−1/0 = eigener Auf-/Abstieg (nur echte Ligagrößen).
export function cpuMoves(career, ownOrder, pool, ownRows = null, ownMove = 0) {
  const leagues = ensureLeagues(career);
  const own = career.level ?? 1;
  const order = {};
  for (let l = 1; l <= maxLevel(career); l++) order[l] = l === own ? ownOrder.filter((id) => leagues[l].some((d) => d.id === id)) : simTable(career, l, pool);
  if (isReal(career)) return realMoves(career, order, ownRows, ownMove);
  const moves = [];
  for (let l = 1; l < maxLevel(career); l++) {
    // Profiligen (license.js): Der Beste verzichtet manchmal auf den Aufstieg – dann geht der Nächste (nur ein Verzicht je Grenze).
    const waived = cpuWaives(career, l, order[l][0]) && order[l][1] ? order[l][0] : null;
    const upId = waived ? order[l][1] : order[l][0];
    const downId = order[l + 1].at(-1);
    if (!upId || !downId) continue;
    const up = leagues[l].find((d) => d.id === upId);
    const down = leagues[l + 1].find((d) => d.id === downId);
    leagues[l] = leagues[l].filter((d) => d.id !== upId).concat({ ...down, venue: venueFor(down.venue, l) });
    leagues[l + 1] = leagues[l + 1].filter((d) => d.id !== downId).concat({ ...up, venue: venueFor(up.venue, l + 1) });
    moves.push({ level: l, up: up.name, down: down.name, upId, downId, ...(waived ? { waived: leagues[l].find((d) => d.id === waived)?.name } : {}) });
  }
  return moves;
}

// --- Echte Ligagrößen (realleagues.js) -----------------------------------------------------------------------------------
// An jeder Grenze l | l+1 gehen die letzten `down` von l+1 runter und die ersten `up` von l rauf, dazu die Relegation. Gibt es unten
// mehrere Staffeln (down > up), kommen die übrigen Aufsteiger aus den Nachbarstaffeln (career.outside) und die übrigen Absteiger
// gehen dorthin. Der eigene Verein belegt wie jeder andere einen Platz: Jede Liga behält so genau ihre Größe.
export function ensureOutside(career) {
  career.outside ??= {};
  const taken = new Set([...Object.values(career.leagues ?? {}).flat(), ...career.clubs].map((d) => d.id)); // nach dem Umschalten der Ligagröße (growLeagues) spielt mancher schon bei uns
  const known = () => ({ ...career.leagues, ...Object.fromEntries(Object.entries(career.outside).map(([k, v]) => [`o${k}`, v])) }); // vergebene Namen
  for (let l = 1; l <= 9; l++) {
    if (career.outside[l]) continue;
    career.outside[l] = [];
    for (const d of outsideClubs(l)) if (!taken.has(d.id)) career.outside[l].push(localized(career, { ...d }, l, known()));
  }
  return career.outside;
}
// Kaderstärke nach der Klassenmischung (nur zum Ordnen der Vereine einer Liga).
export const tierPower = (d) => (d.tiers?.stark ?? 0) + 2 * (d.tiers?.dorfstar ?? 0) + 3 * (d.tiers?.superstar ?? 0) + 0.5 * (d.tiers?.gut ?? 0);

// Einstellung „Ligagröße“ geändert, gilt ab der neuen Saison (career.js nextSeason). own: Stufe des eigenen Vereins in der neuen Saison.
// Kurz → echt: Jede Liga wird mit ihren übrigen Vereinen aufgefüllt; keiner, der schon irgendwo spielt, kommt doppelt.
export function growLeagues(career, own) {
  const leagues = ensureLeagues(career);
  const listed = new Set([...Object.values(leagues).flat(), humanClub(career)].map((d) => d.id));
  for (let l = 1; l <= maxLevel(career); l++) {
    const want = zones(career, l).size - (l === own ? 1 : 0);
    for (const d of [...realClubs(l), ...(l <= 9 ? outsideClubs(l) : [])]) {
      if (leagues[l].length >= want) break;
      if (listed.has(d.id)) continue;
      listed.add(d.id);
      const here = career.clubs.find((c) => c.id === d.id); // Zusatzvereine der kurzen Saison mit 8 spielen schon mit und gehören ab jetzt fest dazu
      leagues[l].push(here ? stripSquad(here) : localized(career, { ...d }, l, leagues));
    }
  }
}
// Echt → kurz: fünf Vereine je Liga bleiben, zuerst die alten Stammvereine; die Zusatzvereine kommen wie bisher über clubs.js dazu.
export function shrinkLeagues(career) {
  const leagues = ensureLeagues(career);
  const base = new Set(Object.values(LEAGUES).flatMap((L) => L.clubs.map((d) => d.id)));
  const extra = new Set(Object.values(EXTRA_CLUBS).flat().map((d) => d.id));
  for (const l of Object.keys(leagues)) leagues[l] = [...leagues[l]].filter((d) => !extra.has(d.id)).sort((a, b) => base.has(b.id) - base.has(a.id)).slice(0, 5);
  delete career.outside;
  delete career.cupSeeds;
}
// Vereinswechsel in eine andere Liga (clubchange.js), kurze Saison: Der neue Verein ist jetzt der eigene und fehlt seiner Liga als
// Gegner, der alte ist in seiner Liga einer zu viel. Je Stufe dazwischen zieht deshalb ein Verein um eine Liga nach (nach oben der
// stärkste, nach unten der schwächste; keep bleibt). Bei echten Ligagrößen zählt der eigene Verein mit – da geht es von selbst auf.
export function closeGap(career, from, to, keep) {
  if (isReal(career)) return;
  const leagues = ensureLeagues(career);
  const dir = Math.sign(to - from);
  for (let l = from; l !== to; l += dir) {
    const d = leagues[l].filter((x) => x.id !== keep).sort((a, b) => dir * (tierPower(b) - tierPower(a)))[0];
    leagues[l] = leagues[l].filter((x) => x !== d);
    leagues[l + dir] = leagues[l + dir].concat({ ...d, venue: venueFor(d.venue, l + dir) });
  }
}

const OWN = '@'; // Platzhalter für den eigenen Verein in den Reihenfolgen
function realMoves(career, order, ownRows, ownMove) {
  const leagues = ensureLeagues(career);
  const outside = ensureOutside(career);
  const own = career.level ?? 1;
  const top = maxLevel(career);
  const rng = createRng(hashSeed(career.seed, career.season, 7333));
  const rows = { ...order, [own]: ownRows ? ownRows.map((r) => (r.club.human ? OWN : r.club.id)) : [...order[own], OWN] };
  career.cupSeeds = { season: career.season + 1, pros: [...(rows[12] ?? []), ...(rows[11] ?? [])].filter((id) => id !== OWN), third: (rows[10] ?? []).slice(0, 4).filter((id) => id !== OWN) }; // Feld des überregionalen Pokals (pokal.js)
  const moves = [];
  const goUp = {}; // Stufe → Kennungen, die von dort aufsteigen
  const goDown = {}; // Stufe → Kennungen, die von dort absteigen
  for (let l = 1; l < top; l++) {
    const lo = zones(career, l);
    const hi = zones(career, l + 1);
    const ownUp = own === l && ownMove > 0;
    const ownDown = own === l + 1 && ownMove < 0;
    const list = rows[l].filter((id) => id !== OWN);
    // Direkte Aufsteiger; wer verzichtet, macht Platz für den Nächsten (nur ein Verzicht je Grenze). Der eigene Verein steht mit seinem
    // wirklichen Ausgang fest (Zulassung, Verzicht, Relegation – career.js nextSeason).
    const waived = cpuWaives(career, l, list[0]) ? list[0] : null;
    const pos = rows[l].filter((id) => id !== waived).indexOf(OWN) + 1; // eigener Platz ohne den, der verzichtet
    const direct = ownUp && pos <= lo.up;
    const willing = list.filter((id) => id !== waived);
    const up = willing.slice(0, lo.up - (direct ? 1 : 0));
    const down = rows[l + 1].slice(hi.size - hi.down).filter((id) => id !== OWN);
    // Relegation: Tauschen der Untere und der Obere die Plätze? Mit dem eigenen Verein entscheidet sein Spiel, sonst der Zufall – der
    // Höherklassige hält zweimal von dreimal die Klasse (Spielwert).
    const low = rows[l][lo.playUp - 1];
    const high = rows[l + 1][hi.playDown - 1];
    if (lo.playUp && hi.playDown) {
      const other = career.relegation?.season === career.season ? career.relegation.clubId : null; // Gegner des eigenen Vereins
      if (ownUp && !direct) down.push(other && !down.includes(other) ? other : high);
      else if (ownDown && high === OWN) up.push(up.includes(other) || !other ? willing.find((id) => !up.includes(id)) : other);
      else if (low !== OWN && high !== OWN && !down.includes(high) && rng.chance(1 / 3)) {
        const next = willing.find((id) => !up.includes(id));
        if (next) {
          up.push(next);
          down.push(high);
        }
      }
    }
    if (ownDown) down.push(OWN);
    goUp[l] = { ids: ownUp ? [...up, OWN] : up, waived };
    goDown[l + 1] = down;
  }
  // Erst alle Wechsel bestimmen, dann ausführen (jede Liga gibt nach oben und unten zugleich ab).
  const defOf = (l, id) => leagues[l].find((d) => d.id === id);
  const next = Object.fromEntries(Object.keys(rows).map((l) => [l, leagues[l].filter((d) => !goUp[l]?.ids.includes(d.id) && !goDown[l]?.includes(d.id))]));
  for (let l = 1; l < top; l++) {
    const ups = goUp[l].ids;
    const downs = goDown[l + 1];
    // Unsere Staffel nimmt so viele Absteiger auf, wie Aufsteiger sie abgibt; vor den Fremden kommen die aus unserer Gegend zurück.
    const ours = Math.min(ups.length, downs.length);
    const back = [...downs].sort((a, b) => (b === OWN) - (a === OWN) || homeLevel(b) - homeLevel(a));
    const stay = back.slice(0, ours);
    const away = back.slice(ours);
    for (const id of ups) if (id !== OWN) next[l + 1].push({ ...defOf(l, id), venue: venueFor(defOf(l, id).venue, l + 1) });
    for (const id of stay) if (id !== OWN) next[l].push({ ...defOf(l + 1, id), venue: venueFor(defOf(l + 1, id).venue, l) });
    if (away.length && l <= 9) {
      const pool = outside[l];
      for (const id of away.splice(pool.length)) next[l + 1].push(defOf(l + 1, id)); // kein Nachrücker mehr da: bleibt drin
      const guests = pool.map((d) => [rng.next(), d]).sort((a, b) => a[0] - b[0]).slice(0, away.length).map((x) => x[1]);
      outside[l] = pool.filter((d) => !guests.includes(d)).concat(away.map((id) => ({ ...defOf(l + 1, id), venue: venueFor(defOf(l + 1, id).venue, l) })));
      for (const d of guests) next[l + 1].push({ ...d, venue: venueFor(d.venue, l + 1) });
    }
    const name = (lv, id) => defOf(lv, id)?.name;
    const upN = ups.filter((id) => id !== OWN).map((id) => name(l, id));
    const downN = downs.filter((id) => id !== OWN).map((id) => name(l + 1, id));
    if (upN.length || downN.length) moves.push({ level: l, up: upN.join(', '), down: downN.join(', '), upId: ups.find((id) => id !== OWN), downId: downs.find((id) => id !== OWN), many: true, ...(goUp[l].waived ? { waived: name(l, goUp[l].waived) } : {}) });
  }
  for (const l of Object.keys(next)) leagues[l] = next[l];
  return moves;
}
// Vereine aus unserer Gegend steigen eher in unsere Staffel ab, die Vereine aus dem übrigen Land (bundespokal.js) in die Nachbarstaffel.
const homeLevel = (id) => (/^(profi|ama)-/.test(id) ? 0 : 1);

function manyNote(career, m) {
  const league = leagueTitle(career, m.level + 1);
  return (m.waived ? tr(`Kreisblatt: ${m.waived} verzichtet auf den Aufstieg – zu teuer. `, `District Gazette: ${m.waived} turn down promotion – too expensive. `) : tr('Kreisblatt: ', 'District Gazette: '))
    + [m.up && tr(`Aufsteiger in die ${league}: ${m.up}.`, `Promoted to the ${league}: ${m.up}.`), m.down && tr(`Absteiger aus der ${league}: ${m.down}.`, `Relegated from the ${league}: ${m.down}.`)].filter(Boolean).join(' ');
}

// Kreisblatt: Auf- und Absteiger rund um die Liga, in der der eigene Verein nächste Saison spielt.
export function movesNotes(career, moves, level) {
  return moves
    .filter((m) => m.level === level || m.level === level - 1)
    .map((m) => m.many ? manyNote(career, m) : (m.waived ? tr(`Kreisblatt: ${m.waived} verzichtet auf den Aufstieg – zu teuer. `, `District Gazette: ${m.waived} turn down promotion – too expensive. `) : '') + tr(`Kreisblatt: ${m.up} steigt in die ${leagueTitle(career, m.level + 1)} auf, ${m.down} muss runter in die ${leagueTitle(career, m.level)}.`, `District Gazette: ${m.up} go up to the ${leagueTitle(career, m.level + 1)}, ${m.down} drop to the ${leagueTitle(career, m.level)}.`));
}

// Nach dem Saisonwechsel: Die eigene Liga hält ihre Vereinsliste aus den tatsächlichen Gegnern (Fusionen, neue Vereine).
export function syncOwnLeague(career) {
  const l = career.level ?? 1;
  ensureLeagues(career)[l] = career.clubs.filter((c) => !c.human && !isExtra(career, l, c.id)).map(stripSquad);
}
