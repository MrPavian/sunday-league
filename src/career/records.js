// Vereinsrekorde zum Jagen (ROADMAP Punkt 39): höchster Sieg, Siegserie, ungeschlagene Serie, meiste Saisontore eines Spielers,
// Rekordtorschütze. Fällt einer, meldet das Kreisblatt es in der nächsten Woche (c.pendingNews). Zuschauerrekord: attendance.js.
// Kein Zufall. Schwellen (Spielwerte), damit nicht jede Kleinigkeit gemeldet wird.
import { tr } from '../core/i18n.js';
import { humanClub, playerOf } from './career.js';

const MIN_WIN_MARGIN = 3;
const MIN_WIN_RUN = 4;
const MIN_UNBEATEN = 6;
const MIN_SEASON_GOALS = 8;
const MIN_ALLTIME = 15;

const lastName = (c, idx) => playerOf(c, idx)?.name ?? '?';
const allTime = (c, idx) => (c.players[idx]?.total?.goals ?? 0) + (c.players[idx]?.goals ?? 0);

// Beim ersten Aufruf (auch für alte Spielstände): Bestwerte aus dem, was schon da ist – ohne Meldung.
function init(c) {
  const squad = humanClub(c).squad;
  return {
    bestMargin: Object.values(c.meetings ?? {}).flat().reduce((a, g) => Math.max(a, g.gf - g.ga), 0),
    winRun: 0, unbeaten: 0,
    bestWinRun: { n: 0, season: c.season }, bestUnbeaten: { n: 0, season: c.season },
    seasonGoals: squad.reduce((a, idx) => ((c.players[idx]?.goals ?? 0) > a.goals ? { goals: c.players[idx].goals, name: lastName(c, idx), season: c.season } : a), { goals: 0, name: null, season: c.season }),
    topScorer: null, // Name des Rekordtorschützen, der zuletzt gemeldet wurde
    told: {}, // was in dieser Serie/Saison schon gemeldet ist
  };
}

// Nach jedem eigenen Spiel (career.js recordResult).
export function matchRecords(c, gf, ga, oppName) {
  const r = (c.records ??= init(c));
  const news = [];
  const say = (de, en) => news.push(tr(`Kreisblatt: Vereinsrekord! ${de}`, `District Gazette: Club record! ${en}`));
  // Höchster Sieg der Vereinsgeschichte (Grundstand aus c.meetings, danach selbst gezählt).
  r.bestMargin ??= 0;
  const beat = gf - ga > r.bestMargin;
  if (beat && gf - ga >= MIN_WIN_MARGIN && r.bestMargin > 0) say(`Der höchste Sieg der Vereinsgeschichte: ${gf}:${ga} gegen ${oppName}.`, `The biggest win in the club's history: ${gf}-${ga} against ${oppName}.`);
  if (beat) r.bestMargin = gf - ga;
  // Serien
  r.winRun = gf > ga ? r.winRun + 1 : 0;
  r.unbeaten = gf >= ga ? r.unbeaten + 1 : 0;
  if (!r.winRun) r.told.win = false;
  if (!r.unbeaten) r.told.unbeaten = false;
  if (r.winRun > r.bestWinRun.n) {
    if (r.winRun >= MIN_WIN_RUN && !r.told.win) {
      r.told.win = true;
      say(`${r.winRun} Siege in Folge – so eine Serie gab es hier noch nie.`, `${r.winRun} wins in a row – never seen here before.`);
    }
    r.bestWinRun = { n: r.winRun, season: c.season };
  }
  if (r.unbeaten > r.bestUnbeaten.n) {
    if (r.unbeaten >= MIN_UNBEATEN && !r.told.unbeaten) {
      r.told.unbeaten = true;
      say(`${r.unbeaten} Spiele ohne Niederlage – Vereinsrekord.`, `${r.unbeaten} games unbeaten – a club record.`);
    }
    r.bestUnbeaten = { n: r.unbeaten, season: c.season };
  }
  // Spieler: meiste Tore in einer Saison, Rekordtorschütze aller Zeiten.
  const squad = humanClub(c).squad;
  for (const idx of squad) {
    const g = c.players[idx]?.goals ?? 0;
    if (g > r.seasonGoals.goals) {
      const key = `season:${c.season}:${idx}`;
      if (g >= MIN_SEASON_GOALS && r.seasonGoals.goals > 0 && !r.told[key] && r.seasonGoals.name !== lastName(c, idx)) {
        r.told[key] = true;
        say(`${lastName(c, idx)} hat schon ${g} Saisontore – mehr als je einer zuvor.`, `${lastName(c, idx)} already has ${g} goals this season – more than anyone before.`);
      }
      r.seasonGoals = { goals: g, name: lastName(c, idx), season: c.season };
    }
  }
  const others = (idx) => Math.max(0, ...squad.filter((j) => j !== idx).map((j) => allTime(c, j)), ...Object.values(c.formers ?? {}).map((f) => f.goals ?? 0), ...(c.formersPast ?? []).map((f) => f.goals));
  const leader = squad.reduce((a, idx) => (!a || allTime(c, idx) > allTime(c, a) ? idx : a), null);
  if (leader != null) {
    const n = allTime(c, leader), name = lastName(c, leader);
    if (n >= MIN_ALLTIME && n > others(leader) && r.topScorer !== name) {
      if (r.topScorer !== null || others(leader) > 0) say(`${name} ist mit ${n} Toren Rekordtorschütze des Vereins.`, `${name} is the club's record goalscorer with ${n} goals.`);
      r.topScorer = name;
    }
  }
  if (news.length) (c.pendingNews ??= []).push(...news);
  return news;
}

// Für das Museum: die Serien und der Saisonrekord.
export function recordLines(c) {
  const r = c.records;
  const out = [];
  if (r?.bestWinRun?.n >= 2) out.push({ label: tr('Längste Siegserie', 'Longest winning run'), text: tr(`${r.bestWinRun.n} Siege (S${r.bestWinRun.season})`, `${r.bestWinRun.n} wins (S${r.bestWinRun.season})`) });
  if (r?.bestUnbeaten?.n >= 3) out.push({ label: tr('Ungeschlagen in Folge', 'Longest unbeaten run'), text: tr(`${r.bestUnbeaten.n} Spiele (S${r.bestUnbeaten.season})`, `${r.bestUnbeaten.n} games (S${r.bestUnbeaten.season})`) });
  if (r?.seasonGoals?.goals >= 3) out.push({ label: tr('Meiste Tore in einer Saison', 'Most goals in a season'), text: `${r.seasonGoals.name} – ${r.seasonGoals.goals} (S${r.seasonGoals.season})` });
  const g = c.gate?.record;
  if (g?.n) out.push({ label: tr('Zuschauerrekord', 'Attendance record'), text: `${g.n}${g.opp ? ` ${tr('gegen', 'v')} ${g.opp}` : ''} (S${g.season})` });
  return out;
}
