// Tor des Monats im Kreisblatt (ROADMAP 65): das schönste Tor aus den letzten vier Spieltagen der Liga – im selben Takt wie der
// Spieler des Monats (awards.js), über alle Vereine, ohne Wirkung aufs Spiel. Grundlage ist die Szenenliste, die beim Rechnen des
// Spiels mitläuft (match.chances, sim/chances.js). Gespeichert wird nur das bisher schönste Tor des laufenden Monats
// (career.goalMonth, rund 0,5 kB); nach der Wahl verschwindet es wieder. Kennt keine Oberfläche.
import { tr } from '../core/i18n.js';
import { dist2d } from '../core/math.js';
import { footballMinute } from '../sim/minute.js';
import { findAnyPlayer } from '../sim/squad.js';
import { XG } from '../sim/chances.js';
import { MONTH } from './awards.js';
import { humanClub } from './career.js';
import { chronicle } from './sagas.js';

// Wie schön ist ein Tor? Alles Spielwerte: je unwahrscheinlicher (1 − xG), desto schöner; dist – Zuschlag je Meter Abstand zum Tor,
// höchstens distMax Meter; assist – nach Vorlage; head – Kopfball. Elfmeter und Eigentore zählen nicht.
export const BEAUTY = { dist: 0.02, distMax: 30, assist: 0.15, head: 0.1 };
export const beauty = (s, dist) => 1 - s.xg + BEAUTY.dist * Math.min(BEAUTY.distMax, dist) + (s.assist ? BEAUTY.assist : 0) + (s.head ? BEAUTY.head : 0);

const dm = (v) => Math.round(v * 10) + 0; // Dezimeter: ganze Zahlen, kleiner Spielstand; + 0 macht aus −0 eine 0 (JSON kennt kein −0)

// Nach jedem Ligaspiel (career.js recordResult): Ist ein Tor schöner als das bisher schönste des Monats?
export function noteGoals(career, prepared) {
  const m = prepared.match;
  for (const s of m.chances?.shots ?? []) {
    if (s.result !== 'goal' || s.penalty) continue;
    // Der Schütze muss auch der Torschütze sein (nicht: Schuss, Abpraller, ein anderer trifft).
    const i = m.stats.goals.findIndex((g) => !g.ownGoal && g.scorerId === s.id && g.time >= s.t && g.time - s.t <= XG.outcome);
    if (i < 0) continue;
    const goal = m.stats.goals[i];
    const dist = dist2d(s.from, { x: s.dir * m.pitch.halfLength, z: 0 });
    const score = Math.round(beauty(s, dist) * 1000) / 1000;
    const best = career.goalMonth;
    if (best && best.season === career.season && best.score >= score) continue;
    const home = prepared.humanIsAway ? 1 : 0; // Team 0 ist der eigene Verein, auch auswärts
    const now = [0, 0];
    for (const g of m.stats.goals.slice(0, i + 1)) now[g.team === home ? 0 : 1]++;
    const club = m.teams[s.team];
    career.goalMonth = {
      season: career.season, round: career.round, score, name: s.name, team: s.team,
      clubs: m.teams.map((t) => t.short), shirts: m.teams.map((t) => t.kit?.shirt ?? null), own: club.name === humanClub(career).name,
      res: now, min: footballMinute(m, goal.time), dist: Math.round(dist), head: s.head, xg: Math.round(s.xg * 100) / 100,
      assist: s.assist ? (findAnyPlayer(m, s.assist.id)?.name ?? null) : null,
      pitch: m.pitch.id, dir: s.dir, from: [dm(s.from.x), dm(s.from.z)], pass: s.assist ? [dm(s.assist.from.x), dm(s.assist.from.z)] : null,
      // Wer wo stand, für das Bild: x, z und Kennung (Mannschaft, +2 Torwart, +4 Torschütze).
      pos: s.players.flatMap((p) => [dm(p.x), dm(p.z), p.team + (p.gk ? 2 : 0) + (p.id === s.id ? 4 : 0)]),
    };
  }
}

// Gerade gewählt? Alle vier Spieltage, sobald der Spieltag gespielt ist (die Ergebnisse stehen im Kreisblatt, finishRound kommt erst
// danach). played – so viele Spieltage sind gespielt.
export function goalOfMonth(career, played = career.round + 1) {
  const g = career.goalMonth;
  return g && g.season === career.season && played % MONTH === 0 && g.round >= played - MONTH ? g : null;
}

// Ein Satz zum Tor: wie, wann, gegen wen.
export function goalText(g) {
  const opp = g.clubs[1 - g.team];
  const score = g.res.join(':');
  const how = g.head ? tr(`Per Kopf aus ${g.dist} m`, `A header from ${g.dist} m`) : tr(`Aus ${g.dist} m`, `From ${g.dist} m`);
  const by = g.assist ? tr(` nach Vorlage von ${g.assist}`, `, set up by ${g.assist}`) : '';
  return tr(`${how}${by} zum ${score} gegen ${opp}, ${g.min}. Minute am ${g.round + 1}. Spieltag.`, `${how}${by}, making it ${score} against ${opp} in minute ${g.min} on matchday ${g.round + 1}.`);
}

// Neue Woche (Hook, career.round zählt schon weiter): Meldung in der Gruppe, eigenes Tor in die Chronik; dann beginnt der neue Monat.
export function finishRound(career) {
  const g = goalOfMonth(career, career.round);
  if (g) {
    const who = `${g.name} (${g.clubs[g.team]})`;
    career.week?.chat.splice(1, 0, { from: null, text: tr(`Kreisblatt: Tor des Monats von ${who}. ${goalText(g)}`, `District Gazette: Goal of the Month by ${who}. ${goalText(g)}`), time: 'Mo 08:15' });
    if (g.own) chronicle(career, tr(`${g.name} schießt das Tor des Monats im Kreisblatt.`, `${g.name} scores the District Gazette's Goal of the Month.`), 'tor_monat');
  }
  if (career.round % MONTH === 0) delete career.goalMonth;
}

export function nextSeason(career) {
  delete career.goalMonth; // die letzten Spieltage einer Saison reichen nicht für einen ganzen Monat
}
