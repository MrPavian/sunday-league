// Karriere künstlich in Liga `level` setzen (nur Prüfskripte: qa-league, qa-career, balance-audit). Ändert den Spielcode nicht.
// Ablauf: erzwungene Aufstiegssaison aus level−1 (eigener Verein gewinnt jedes Spiel 2:0, sonst 1:1), dann bekommt der eigene Verein
// den Kader eines mittleren CPU-Vereins der neuen Liga – der Mensch startet also im Mittelfeld.
// Fehlerbehebung 2026-12-10 (I4-Diagnose): Vorher bekam der CPU-Verein im Tausch den schwachen Kader des Menschen aus der
// Unterliga und spielte mit halber Stärke (gemessen: 0 Punkte, 0:76 Tore in Liga 8) – das verfälschte Stärkestreuung,
// Halbzeitführungen und Kantersiege aller Läufe mit --start. Jetzt bekommt er einen frischen Kader seiner Liga, gewählt wie beim
// Ligawechsel (career.js nextSeason: squadPicker mit Niveau der Liga, Kaderform der Liga); der alte Kader verlässt den Spielstand.
import { finishRound, humanClub, nextSeason, playerOf, proMap, seasonOver, SQUAD_SHAPES, squadPicker } from '../src/career/career.js';
import { LEAGUES } from '../src/career/clubs.js';
import { startCash } from '../src/career/clubchange.js';
import { facilities } from '../src/career/facilities.js';
import { createRng } from '../src/core/rng.js';

const freshRecord = () => ({ apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0, injuryWeeks: 0, posXp: {} });

export function liftTo(c, level) {
  c.level = level - 1;
  c.cash = 1e8;
  for (const id of ['stadion', 'flutlicht', 'drittliga', 'flutlicht800', 'arena', 'rasenheizung', 'flutlicht1200', 'sitzplatz8000', 'flutlicht1800']) facilities(c).built[id] = 1;
  const me = humanClub(c).id;
  while (!seasonOver(c)) {
    for (const f of c.fixtures[c.round]) f.result ??= f.home === me ? { home: 2, away: 0 } : f.away === me ? { home: 0, away: 2 } : { home: 1, away: 1 };
    finishRound(c);
  }
  nextSeason(c);
  const top11 = (club) => { const r = club.squad.map((i) => playerOf(c, i).rating).sort((a, b) => b - a).slice(0, 11); return r.reduce((s, x) => s + x, 0) / r.length; };
  const sorted = c.clubs.filter((x) => !x.human).sort((a, b) => top11(b) - top11(a));
  const mid = sorted[Math.floor(sorted.length / 2)];
  const mine = humanClub(c);
  const keep = mine.squad.filter((i) => i === c.coach?.idx);
  const old = mine.squad.filter((i) => i !== c.coach?.idx);
  mine.squad = [...mid.squad, ...keep];
  // Frischer Kader für den CPU-Verein; ausgenommen alle, die schon einen Datensatz haben (Vereine, Jugend, Alte Herren …).
  const used = new Set([...Object.keys(c.players).map(Number), ...c.clubs.flatMap((x) => x.squad)]);
  const pick = squadPicker(createRng(((c.seed ?? 1) * 7919 + c.level) >>> 0), used, (c.strength ?? 1) >= 3 ? c.level : null, proMap(c));
  mid.squad = pick(mid.tiers, SQUAD_SHAPES[LEAGUES[c.level].squadShape]);
  for (const idx of mid.squad) c.players[idx] ??= freshRecord();
  for (const idx of old) if (!c.formers?.[idx]) delete c.players[idx];
  for (const idx of mine.squad) if (c.players[idx]) delete c.players[idx].contract;
  c.cash = startCash(c.level);
  if (c.board) Object.assign(c.board, { trust: 60, warned: false, ultimatum: null, losses: 0, fired: null });
}
