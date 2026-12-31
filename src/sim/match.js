// Deterministische Match-Simulation. Kennt kein three.js – dieselbe Logik soll
// später auch ungespielte Partien simulieren und online laufen können.
import { halfSplit } from './stoppage.js';
import { homeEdgeAttrs } from './skill.js';
import { trackNerves } from './nerves.js';
import { createRng } from '../core/rng.js';
import { dist2d, hypot, norm } from '../core/math.js';
import { hasTrait } from '../data/traits.js';
import { hasBonus } from './bonus.js';
import { TEAM_PRESETS } from '../data/teams.js';
import { applyJobPerks } from '../data/jobs.js';
import { bodyBlock, carryBall, dribbleTouch, headerTouch, keeperSaves, movePlayer, separatePlayers, SHOT_CREDIT, tryExecute } from './actions.js';
import { keeperIntent, outfieldIntent, updateTactics } from './ai.js';
import { createBall, stepBall } from './ball.js';
import { formationSpot } from './formation.js';
import { normalizeTactic, styleOn, systemFormation } from './tactics.js';
import { setOrder } from './plan.js';
import { applyFit } from './fit.js';
import { generateTeam } from './generator.js';
import { PARKING_LOT } from './pitch.js';
import { attackDir, clampToPitch, getPlayer, setControlled, teamAttacking } from './players.js';
import { applyPositionMalus } from './position.js';
import { makeEntity, requestSub, restBench, subRuleFor, swapSides } from './squad.js';
import { shout } from './coach.js';
import { createStats, trackStep } from './stats.js';
import { createReferee, stepReferee } from './referee.js';
import { carRule, keepOffThrower, restartFromOut, startSetPiece } from './setpieces.js';
import { stepLineup } from './lineup.js';
import { checkOffside, offsideVision } from './offside.js';
import { stepBoard } from './officials.js';
import { foulCheck, goalCheck, stepVar } from './var.js';
import { applyHold } from './holding.js';
import { callFoul, settleAdvantage, stepAdvantage, stepContactFouls } from './fouls.js';
import { checkIncident, incidentOnBall, planIncident, stepIncident, stepLeftovers } from './incidents.js';
import { resolveTackles, startPoke, startTackle, stateMove } from './tackles.js';
import { startShootout, stepShootout } from './shootout.js';
import { stepKnocks } from './knocks.js';
import { acrobaticTouch, humanTrick } from './tricks.js';
import { stepLog } from './matchlog.js';
import { stepAnalytics } from './analytics.js';
import { stepSituations } from './situations.js';
import { answerCard, stepCoachFeed } from './coachfeed.js';
import { aiCoachHalftime, stepAiCoach } from './aicoach.js';
import { prepareSwitches, stepSwitches } from './switches.js';
import { afterGoal } from './mentality.js';

export { attackDir, getPlayer } from './players.js';
export { startPoke, startTackle } from './tackles.js';

// Spielzeit in Sekunden. Sie hängt vom Platz ab: im Hinterhof und in der Halle kurz,
// auf dem großen Rasenplatz am längsten. Die Einstellung „Spieldauer" ist ein Faktor.
export const MATCH_LENGTHS = { kurz: 240, mittel: 360, lang: 600 }; // Richtwert (Ascheplatz)
export const LENGTH_SCALE = { kurz: 1, mittel: 1.5, lang: 2.5 };
export const HALF_BY_PITCH = { hinterhof: 90, halle: 90, parkplatz: 105, park: 105, ascheplatz: 120, rasenplatz: 150, sportplatz: 165, grossfeld: 180 }; // bei „kurz"
// Balancing-QA V4 (Torarmut I2, Nutzerentscheid 2026-11-29 „Großfeld/9er länger“): Der Großfeld-Platz ist doppelt so lang wie der 7er,
// bei 2 × 180 s passten nur halb so viele Angriffe hinein (1,5 Tore je Spiel, echt 2,9). Gemessen (docs/BALANCING-QA-12-V4-ATTACK.md):
// Großfeld 2 × 300 s → 2,6 Tore, 11,6 Schüsse je Mannschaft (echt 11,6–13,0); 9er 2 × 240 s → 3,0 Tore. Bis 600 s bleibt die geeichte
// Ermüdung gleich (actions.js shortGame). Schalter aus = HALF_BY_PITCH wie vorher. Die Werte sind Spielwerte.
// Gastgeber auf eigenem Platz setzen (Karriere, nach createMatch): Heimvorteil sim/skill.js HOME_EDGE auf Startelf und Bank.
// team null = neutraler Ort. Nur einmal je Spiel.
export function setVenueHome(m, team) {
  if (m.venueHome != null) return;
  m.venueHome = team;
  if (team == null) return;
  for (const p of [...m.players.filter((q) => q.team === team), ...(m.bench?.[team] ?? [])]) homeEdgeAttrs(p.attrs);
}

// Großfeld 2 × 4 min (Nutzerentscheid 2026-12-22: „10 min sind zu viel, 2 × 4 min Halbzeit sind mehr als genug“), vorher 300 s.
export const PITCH_HALVES = { on: true, grossfeld: 240, sportplatz: 240 };
// Freundschaftsspiel: wie viele Leute schauen typischerweise zu?
const CROWD_BY_PITCH = { hinterhof: 3, parkplatz: 6, park: 9, ascheplatz: 15, rasenplatz: 25, sportplatz: 40, grossfeld: 80, halle: 45 };

// halves: eigene Halbzeitlängen je Platz aus den Einstellungen (überschreiben die Vorgabe).
// cupShare: Anteil der Spieldauer bei Turnierspielen (Standard 75 %).
// subs: Wechselregel ('liga' | 'frei' | 'begrenzt'), siehe subRuleFor.
// pokalExtra: Pokal-Unentschieden → false: direkt Elfmeterschießen (Standard), true: erst Verlängerung.
export const MATCH = { length: 'kurz', duration: MATCH_LENGTHS.kurz, halves: null, cupShare: 0.75, subs: 'liga', pokalExtra: false };
// Verlängerung wie im echten Fußball: 2 × 15 Minuten bei 2 × 45, also ein Drittel der regulären Spielzeit
// (je Hälfte ein Drittel der Halbzeit), umgerechnet auf die Spielzeit des jeweiligen Formats.
export const EXTRA_SHARE = 1 / 3;
export const extraTimeSeconds = (duration) => Math.max(2, 2 * Math.round((duration * EXTRA_SHARE) / 2));
export const HALF_MIN = 45;
export const HALF_MAX = 600;
const halfBase = (id) => (PITCH_HALVES.on && PITCH_HALVES[id] ? PITCH_HALVES[id] : HALF_BY_PITCH[id]);
export const presetHalf = (pitch, length) => 15 * Math.round(((halfBase(pitch?.base ?? pitch?.id) ?? 120) * (LENGTH_SCALE[length] ?? 1)) / 15); // auf Viertelminuten
// Ohne Angabe gilt die Einstellung (eigene Werte vor der Vorgabe); mit Angabe die reine Vorgabe.
export function matchDuration(pitch, length) {
  const custom = length ? null : MATCH.halves?.[pitch?.base ?? pitch?.id];
  return 2 * (custom ?? presetHalf(pitch, length ?? MATCH.length));
}

const NO_INPUT = { move: { x: 0, z: 0 }, sprint: false, shootHeld: false, pass: false, loft: false, hold: false, tackle: false, poke: false, switchPlayer: false, sub: false };

const BENCH_ROLES = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };

// human: false → beide Teams von der KI gesteuert (Simulation ungespielter Partien).
export function createMatch({ seed = 1, pitch = PARKING_LOT, teams, kickoff = true, human = true, duration, incidents = false, aiCoach = true, frustration = true, mentality = true } = {}) {
  const rng = createRng(seed);
  duration ??= matchDuration(pitch);
  const format = pitch.format ?? 5;
  // Taktik je Mannschaft: System (Aufstellung) und Spielstil.
  const plan = [0, 1].map((i) => normalizeTactic((teams ?? TEAM_PRESETS)[i]?.tactic, format));
  for (const t of plan) t.style = styleOn(t.style, pitch);
  const formations = plan.map((t) => systemFormation(format, t.system));
  const benchRoles = BENCH_ROLES[format] ?? [];
  const squads = teams ?? TEAM_PRESETS.map((preset, i) => generateTeam(rng, preset, [...formations[i].map((f) => f.role), ...benchRoles]));

  const players = [];
  const bench = [[], []];
  const fits = [null, null];
  squads.forEach((team, ti) => {
    const formation = formations[ti];
    // Passt der Stil zu Wetter und Platz, passen die Berufe zum Stil?
    const fitted = applyFit(team, plan[ti].style, pitch);
    fits[ti] = { ...fitted.fit, matches: fitted.matches };
    // Berufsboni: der Postbote läuft länger, der Getränkemarkt-Mann hält die Truppe zusammen.
    applyJobPerks(fitted.players).forEach((pl, i) => {
      const entry = formation[i] ?? formation.find((f) => f.role === pl.position) ?? formation[formation.length - 1];
      const p = makeEntity(pl, ti, i, entry.role, formationSpot(pitch, entry, ti));
      p.formationEntry = entry;
      applyPositionMalus(p); // positionsfremd = schwächer (position.js)
      if (i < formation.length) players.push(p);
      else bench[ti].push(p);
    });
  });

  const m = {
    pitch,
    rng,
    teams: squads,
    players,
    bench,
    seed,
    frustration, // Rückstand macht ruppiger (fouls.js roughness); nur für Fairness-Tests abschaltbar
    mentality, // Ergebnisdruck und Kraftschub nach dem Anschlusstreffer (mentality.js), sichtbar im Ticker; nur für Fairness-Tests abschaltbar
    aiCoach, // KI-Trainer stellen während des Spiels um (aicoach.js)
    subRequests: [false, false],
    subRule: subRuleFor(MATCH.subs),
    subsUsed: [0, 0],
    ball: createBall(),
    score: [0, 0],
    time: 0,
    duration,
    fullLength: matchDuration(pitch, 'lang'), // Bezug für Kraft und Tempo in kurzen Spielen
    goalPace: Math.min(1.8, Math.max(1, (240 / matchDuration(pitch, 'kurz')) ** 1.8)), // kleine Plätze, kurze Halbzeiten: etwas mehr Zug zum Tor
    half: 1,
    sidesSwapped: false,
    phase: 'play',
    phaseTimer: 0,
    setPiece: null,
    kickoffTeam: 0,
    lastGoal: null,
    lastPass: null,
    events: [],
    stats: createStats(),
    referee: pitch.referee ? createReferee(rng) : null,
    officials: { assistants: !!(pitch.referee && pitch.offside) }, // Gespann (officials.js); die Karriere setzt es nach der Liga
    sentOff: [],
    plan,
    fits,
    humanTeam: human ? 0 : null,
    controlledId: human ? players.find((p) => p.team === 0 && p.role === 'fwd').id : null,
    chasers: [null, null],
    tactics: {},
    pendingSwitch: null,
    lastTouchTeam: null,
    incident: null,
    incidents: [],
    weather: pitch.visual ?? null, // rain | snow | fog | frost | leaves
    crowd: CROWD_BY_PITCH[pitch.base ?? pitch.id] ?? 8, // Zuschauer (Karriere und Turnier setzen eigene Zahlen)
    homeTeam: 0,
    venueHome: null, // Gastgeber auf eigenem Platz (Heimvorteil, sim/skill.js HOME_EDGE); setzt die Karriere, sonst neutral
  };
  // Spielplan aus dem Vereinsheim: Befehle, mit denen die Mannschaft aufläuft.
  squads.forEach((team, ti) => {
    for (const [group, value] of Object.entries(team?.tactic?.orders ?? {})) setOrder(m, ti, group, value, { by: 'plan' });
  });
  m.takers = squads.map((team) => team?.tactic?.takers ?? null); // feste Schützen (tasks.js)
  // Umschalt-Regeln und Vorlagen für das Taktik-Blatt (switches.js); nur der eigene Verein bringt welche mit.
  m.switches = squads.map((team) => prepareSwitches(team?.tactic?.switches));
  m.presets = squads.map((team) => team?.tactic?.presets ?? null);
  m.incidentPlan = incidents ? planIncident(m, seed) : null;
  if (kickoff) startSetPiece(m, { type: 'kickoff', team: 0 });
  return m;
}

// Tor per Fall- oder Seitfallzieher? (der Schuss liegt höchstens 3 s zurück)
const acroGoal = (m, scorer) => (scorer && m.lastAcro?.id === scorer.id && m.time - m.lastAcro.time < 3 && m.ball.lastTouch === scorer.id ? m.lastAcro.kind : null);

export function stepMatch(m, input = NO_INPUT, dt) {
  if (m.phase === 'ended') return;
  if (input.sub && m.humanTeam !== null) requestSub(m, m.humanTeam);
  if (input.shout && m.manager) {
    // Offene Lagekarte: 1–3 beantworten sie, sonst sind 1–4 die Schnellbefehle.
    if (m.coachCard && typeof input.shout === 'number' && input.shout <= m.coachCard.options.length) answerCard(m, m.coachTeam, input.shout - 1);
    else shout(m, input.shout);
  }
  restBench(m, dt);
  step(m, input, dt);
  settleAdvantage(m);
  if (m.phase === 'play' || m.phase === 'setpiece') stepReferee(m, dt);
  trackStep(m, dt);
  trackNerves(m); // vergebene Großchance, Torwartpatzer (nerves.js, Punkt 31)
  stepLog(m);
  stepAnalytics(m, dt); // AFS Phase 1: Spieldaten (liest nur)
  stepSituations(m);
  if (m.manager) stepCoachFeed(m, m.coachTeam);
  stepSwitches(m, 0);
  stepSwitches(m, 1);
  stepAiCoach(m, 0);
  stepAiCoach(m, 1);
  stepBoard(m); // Nachspielzeit auf der Tafel (officials.js), nur Anzeige
}

function step(m, input, dt) {
  const { ball, pitch } = m;
  if (m.phase === 'shootout') {
    stepShootout(m, input, dt);
    return;
  }

  if (m.phase === 'goal') {
    m.phaseTimer -= dt;
    stepBall(ball, pitch, dt);
    celebrate(m, dt);
    stepLeftovers(m, dt); // auch beim Torjubel: die Krähe hing sonst 2,5 s in der Luft
    if (m.phaseTimer <= 0) startSetPiece(m, { type: 'kickoff', team: m.kickoffTeam });
    return;
  }
  if (m.phase === 'setpiece') {
    if (foulCheck(m)) return; // Videoassistent: das Spiel steht ohnehin
    // Drückt der Mensch als Schütze schon während der kurzen Pause, wird der Druck
    // gemerkt und die Pause verkürzt – sonst verpufft die Taste einfach.
    const taker = m.setPiece && getPlayer(m, m.setPiece.takerId);
    if (taker && taker.id === m.controlledId && (input.pass || input.loft)) {
      m.queuedAction = { pass: !!input.pass, loft: !!input.loft };
      m.phaseTimer = Math.min(m.phaseTimer, 0.15);
    }
    // Auch in der Pause vor dem Standard läuft die Zeit für Grätscher und Gefoulte weiter:
    // Sie stehen auf, statt bis zum Anpfiff in der Grätsche zu liegen.
    for (const p of m.players) if (p.state !== 'normal') stateMove(m, p, dt);
    stepLeftovers(m, dt); // Hund, Taube, Besucher gehen weiter vom Platz, statt in der Luft zu hängen
    if (stepLineup(m, dt)) return; // die Teams stellen sich noch auf (lineup.js)
    if ((m.phaseTimer -= dt) <= 0) m.phase = 'play';
    return;
  }
  if (m.phase === 'incident') {
    stepIncident(m, dt);
    return;
  }
  if (m.phase === 'var') {
    m.phaseTimer -= dt;
    ball.vel.x *= 0.95;
    ball.vel.z *= 0.95;
    if (!ball.holder) stepBall(ball, pitch, dt);
    for (const p of m.players) if (p.state !== 'normal') stateMove(m, p, dt);
    celebrate(m, dt, m.var);
    stepLeftovers(m, dt);
    if (stepVar(m, dt)) decideVar(m);
    return;
  }
  if (m.phase === 'halftime') {
    stepLeftovers(m, dt); // Taube & Co. fliegen auch in der Pause weg (hing sonst bis zum Anpfiff in der Luft, Park Seed 3)
    if ((m.phaseTimer -= dt) > 0) return;
    // Seitenwechsel, kurz durchschnaufen, die andere Mannschaft stößt an.
    swapSides(m);
    // Pause vor der Verlängerung: nur kurze Erholung; zur Halbzeit der Verlängerung nur eine Trinkpause (Regel 7).
    const rest = !m.extra ? 0.25 : m.extra.stage === 1 ? 0.25 * EXTRA_SHARE : 0;
    if (rest) for (const p of m.players) p.stamina = Math.min(p.fitness ?? 1, p.stamina + rest); // mehr als fit wird keiner
    // Anstoß: 2. Hälfte Team 1; Verlängerung 1. Hälfte Team 1, 2. Hälfte das andere Team (Regel 8).
    startSetPiece(m, { type: 'kickoff', team: m.extra?.stage === 2 ? 0 : 1 });
    return;
  }

  m.time += dt;
  if (m.half === 1 && m.time >= m.duration * halfSplit()) { // Nachspielzeit: zweite Hälfte länger (stoppage.js)
    m.half = 2;
    m.phase = 'halftime';
    m.phaseTimer = 3;
    m.events.push({ type: 'halftime' });
    aiCoachHalftime(m, 0);
    aiCoachHalftime(m, 1);
    return;
  }
  if (m.extra?.stage === 1 && m.time >= m.extra.mid) {
    m.extra.stage = 2; // Seitenwechsel nach der ersten Hälfte der Verlängerung
    m.phase = 'halftime';
    m.phaseTimer = 2;
    m.events.push({ type: 'extratime_half' });
    return;
  }
  if (m.time >= (m.extra?.end ?? m.duration)) {
    // K.-o.-Spiel unentschieden und der Mensch spielt mit: Elfmeterschießen.
    // Mit Hinspiel (Relegation) zählt das Gesamtergebnis.
    const agg = m.aggregate ?? [0, 0];
    if (m.knockout && m.score[0] + agg[0] === m.score[1] + agg[1]) {
      // Verlängerung (nur wenn der Wettbewerb sie vorsieht), danach Elfmeterschießen.
      if (m.extraTime && !m.extra) {
        const total = extraTimeSeconds(m.duration);
        m.extra = { stage: 1, total, mid: m.duration + total / 2, end: m.duration + total };
        m.phase = 'halftime';
        m.phaseTimer = 3;
        m.events.push({ type: 'extratime_start' });
        return;
      }
      if (m.humanTeam !== null) {
        m.events.push({ type: 'fulltime_draw' });
        startShootout(m);
        return;
      }
    }
    m.phase = 'ended';
    m.events.push({ type: 'end' });
    return;
  }

  // Der Mann aus dem Stau ist da.
  if (m.lateArrival && m.time >= m.lateArrival.at) {
    const p = m.lateArrival.player;
    m.lateArrival = null;
    Object.assign(p, { pos: { x: 0, z: m.pitch.halfWidth - 0.6 }, vel: { x: 0, z: 0 }, state: 'normal' });
    m.players.push(p);
    m.events.push({ type: 'late_arrival', playerId: p.id, team: p.team });
  }
  if (checkIncident(m, dt) || foulCheck(m)) return;
  // Einer liegt ohne Foul am Boden: Der Schiri (oder die Mannschaft) unterbricht.
  stepKnocks(m, dt);
  if (m.knockStop != null && m.time >= m.knockStop && m.phase === 'play' && !m.ball.holder) {
    m.knockStop = null;
    startSetPiece(m, { type: 'freekick', team: m.lastTouchTeam ?? 0, spot: clampToPitch(pitch, m.ball.pos.x, m.ball.pos.z, 1) });
    return;
  }
  if (input.switchPlayer) switchToNearest(m);
  updateTactics(m, dt);

  const leaders = m.players.filter((p) => hasTrait(p, 'anfuehrer') || hasTrait(p, 'ex_profi') || hasBonus(p, 'fuehrung'));
  for (const p of m.players) {
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.kickAnim = Math.max(0, p.kickAnim - dt);
    p.headAnim = Math.max(0, p.headAnim - dt);
    p.diveAnim = Math.max(0, p.diveAnim - dt);
    p.jumpAnim = Math.max(0, (p.jumpAnim ?? 0) - dt);
    p.punchAnim = Math.max(0, (p.punchAnim ?? 0) - dt);
    if (p.trickAnim > 0) p.trickAnim = Math.max(0, p.trickAnim - dt);
    if (p.acroAnim > 0) p.acroAnim = Math.max(0, p.acroAnim - dt);
    p.catchCooldown = Math.max(0, p.catchCooldown - dt);
    p.decideTimer -= dt;
    if (p.state !== 'normal') {
      stateMove(m, p, dt);
      continue;
    }
    // Die Mauer steht, bis der Freistoß ausgeführt ist.
    if (m.wallIds?.includes(p.id) && m.setPiece && !m.setPiece.taken && m.time - m.setPiece.time < 6) {
      p.vel.x = p.vel.z = 0;
      continue;
    }
    let intent;
    if (p.id !== m.controlledId) {
      p.shielding = false;
      p.holdingId = null;
    }
    if (p.id === m.controlledId) {
      intent = humanIntent(m, p, input, dt);
      if (m.phase !== 'play') break; // Halten wurde als Foul gepfiffen
    } else if (p.role === 'gk') intent = keeperIntent(m, p, dt);
    else intent = outfieldIntent(m, p, dt);
    if (intent.tackle === 'slide') startTackle(m, p);
    else if (intent.tackle === 'poke') startPoke(m, p);
    else movePlayer(m, p, intent, dt, leaders);
  }
  if (m.phase !== 'play') return;
  separatePlayers(m);
  keepOffThrower(m); // Regel 15: 2 m Abstand zum Werfer
  if (stepContactFouls(m, dt)) return;
  if (resolveTackles(m)) return;
  if (stepAdvantage(m)) return;

  if (ball.holder) {
    const h = getPlayer(m, ball.holder);
    const overhead = h.role !== 'gk';
    ball.pos.x = h.pos.x + h.facing.x * (overhead ? 0.1 : 0.35);
    ball.pos.y = overhead ? 2.0 * h.look.height : 1.1;
    ball.pos.z = h.pos.z + h.facing.z * (overhead ? 0.1 : 0.35);
    ball.vel.x = ball.vel.y = ball.vel.z = 0;
  }

  for (const p of m.players) {
    if (!p.pending) continue;
    tryExecute(m, p);
    if (p.pending && (p.pending.ttl -= dt) <= 0) p.pending = null;
  }

  keeperSaves(m);
  if (!acrobaticTouch(m)) headerTouch(m);
  if (m.phase !== 'play') return; // Foul im Kopfballduell: Pfiff, der Standard steht schon
  bodyBlock(m);
  if (!humanTrick(m)) dribbleTouch(m);
  carryBall(m, dt);
  if (checkOffside(m, startSetPiece)) return; // Großfeld: wer aus dem Abseits den Ball spielt
  // Wo war der Ball zuletzt am Fuß? (Solange er beim Spieler ist, wandert die Stelle mit –
  // beim Schuss bleibt sie stehen.) Für die Regel „Tore nur aus der gegnerischen Hälfte".
  const toucher = ball.lastTouch && getPlayer(m, ball.lastTouch);
  if (toucher && dist2d(toucher.pos, ball.pos) < 1.2) m.touchFrom = { id: toucher.id, team: toucher.team, x: toucher.pos.x };

  const ev = stepBall(ball, pitch, dt);
  if (ev) handleBallEvent(m, ev);

  updatePendingSwitch(m);
  autoSwitch(m);
}

// Wer aus dem eigenen Team den Ball erobert (Dribbling, Kopfball, Zweikampf,
// Abpraller), wird automatisch gesteuert – sonst steht der Mitspieler mit dem
// Ball da und wartet auf Anweisungen.
function autoSwitch(m) {
  const { ball } = m;
  if (m.humanTeam === null || m.manager || ball.holder || ball.lastTouch === m.controlledId) return;
  if (m.lastTouchTeam !== m.humanTeam) return defenceSwitch(m);
  const p = getPlayer(m, ball.lastTouch);
  if (!p || p.role === 'gk' || p.state !== 'normal' || dist2d(p.pos, ball.pos) > 1.2) return;
  const me = getPlayer(m, m.controlledId);
  if (me && dist2d(me.pos, ball.pos) < 1.5) return;
  setControlled(m, p.id);
}

// Option „Automatisch wechseln (Abwehr)": Hat der Gegner den Ball und ist ein
// Mitspieler deutlich näher dran, übernimmt man ihn – mit kurzer Sperre, damit
// die Steuerung nicht hin und her springt.
function defenceSwitch(m) {
  if (!m.autoSwitchDefense || m.phase !== 'play' || m.time - (m.lastAutoSwitch ?? -9) < 0.8) return;
  const me = getPlayer(m, m.controlledId);
  if (!me) return;
  const dMe = dist2d(me.pos, m.ball.pos);
  let best = null;
  let bestD = dMe - 5;
  for (const p of m.players) {
    if (p.team !== m.humanTeam || p.role === 'gk' || p === me || p.state !== 'normal') continue;
    const d = dist2d(p.pos, m.ball.pos);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (!best) return;
  setControlled(m, best.id);
  m.lastAutoSwitch = m.time;
}

function handleBallEvent(m, ev) {
  // Flog der Ball hoch oder scharf ins Aus? (Für „Ball über den Zaun".)
  if (ev.type === 'out') ev.flying = m.ball.pos.y > 0.6 || hypot(m.ball.vel.x, m.ball.vel.z) > 9;
  if (ev.type === 'goal') {
    const team = teamAttacking(m, ev.side);
    if (!offsideVision(m, team, startSetPiece) && !goalCheck(m, team)) onGoal(m, team);
  }
  else if (ev.type === 'out') restartFromOut(m, ev);
  else if (ev.type === 'car') carRule(m, ev);
  else m.events.push(ev); // post, bar
  if (ev.type === 'out' || ev.type === 'car') incidentOnBall(m, ev);
}

function humanIntent(m, p, input, dt) {
  const { ball } = m;
  if (m.queuedAction) {
    input = { ...input, pass: input.pass || m.queuedAction.pass, loft: input.loft || m.queuedAction.loft };
    m.queuedAction = null;
  }
  if (ball.holder === p.id) {
    // Einwurf: mit dem Stick zielen, Pass- oder Schusstaste wirft.
    const mv = input.move;
    if (hypot(mv.x, mv.z) > 0.3) p.facing = { x: mv.x / hypot(mv.x, mv.z), z: mv.z / hypot(mv.x, mv.z) };
    if (input.pass || input.loft || input.shootHeld) p.pending = { type: 'pass', ttl: 0.45, cone: 0.2 };
    return { move: { x: 0, z: 0 }, sprint: false };
  }
  // Freistoß oder Ecke als Schütze: Stehen bleiben und mit dem Stick nur die
  // Richtung drehen (der gelbe Pfeil zeigt sie). Nach 6 s geht es normal weiter.
  const sp = m.setPiece;
  if (sp && sp.takerId === p.id && !sp.taken && (sp.type === 'freekick' || sp.type === 'corner' || sp.type === 'penalty') && m.time - sp.time < 6) {
    const mv = input.move;
    const l = hypot(mv.x, mv.z);
    if (l > 0.3) {
      const t = { x: mv.x / l, z: mv.z / l };
      const k = Math.min(1, dt * 5);
      p.facing = norm(p.facing.x + (t.x - p.facing.x) * k, p.facing.z + (t.z - p.facing.z) * k);
    }
    if (sp.type === 'corner') {
      // S kurz, E hoch an den langen Pfosten, Schusstaste scharf an den ersten Pfosten.
      if (input.pass) p.pending = { type: 'pass', ttl: 0.5, zone: 'short' };
      else if (input.loft) p.pending = { type: 'pass', ttl: 0.5, lofted: 'cross', zone: 'far' };
      else if (input.shootHeld) p.pending = { type: 'pass', ttl: 0.5, lofted: 'cross', driven: true, zone: 'near' };
      p.dribbleDir = null;
      return { move: { x: 0, z: 0 }, sprint: false };
    }
    input = { ...input, move: { x: 0, z: 0 } };
  }
  // R = Trick: am Ball je nach Stickrichtung, bei hohem Ball Fall- oder Seitfallzieher
  // (kurz vorgemerkt, damit man auch knapp vor dem Ball drücken kann – tricks.js).
  if (input.trick) {
    p.trickWish = m.time;
    p.trickStick = { x: input.move.x, z: input.move.z };
  }
  // D = Grätsche (auf hartem Boden mit Schürfwunden-Risiko), Y = Stochern im Stehen.
  if (input.tackle) return { tackle: 'slide' };
  if (input.poke) return { tackle: 'poke' };
  // A = Halten: mit Ball abschirmen, ohne Ball den Gegner festhalten.
  if (applyHold(m, p, !!input.hold, dt)) return { move: { x: 0, z: 0 }, sprint: false };
  if (input.shootHeld) {
    p.charging = true;
    p.charge = Math.min(1, p.charge + dt * 1.25);
  } else if (p.charging) {
    p.charging = false;
    p.pending = { type: 'shoot', power: Math.max(0.15, p.charge), ttl: 0.45, placed: m.setPiece?.type === 'penalty' && m.setPiece.takerId === p.id && !m.setPiece.taken };
    p.charge = 0;
  }
  // S = flacher Pass, E = hoher Ball; bei der Ecke wird daraus automatisch eine Flanke.
  if (input.pass || input.loft) p.pending = { type: 'pass', ttl: 0.45, lofted: !!input.loft };
  p.dribbleDir = null;
  return { move: input.move, sprint: input.sprint };
}

// Der Videoassistent hat geprüft (var.js): Tor oder Abseits, Strafstoß oder Freistoß.
function decideVar(m) {
  const v = m.var;
  m.var = null;
  m.phase = 'play';
  m.events.push({ type: 'var_over', what: v.what, ok: v.what === 'goal' && !v.off, team: v.team, playerId: v.id });
  if (v.what === 'foul') return callFoul(m, getPlayer(m, v.foul.offId), getPlayer(m, v.foul.vicId), v.foul.o);
  if (!v.off) return onGoal(m, v.team);
  for (const p of m.players) p.mood = null;
  m.events.push({ type: 'offside', playerId: v.id, team: v.team, var: true });
  startSetPiece(m, { type: 'freekick', team: 1 - v.team, spot: clampToPitch(m.pitch, v.off.x, v.off.z, 1) });
}

function onGoal(m, team) {
  let scorer = m.ball.lastTouch && getPlayer(m, m.ball.lastTouch);
  let ownGoal = !!scorer && scorer.team !== team;
  // Abgefälschter oder vom Torwart ins Netz gelenkter Schuss: Das Tor gehört dem Schützen (siehe SHOT_CREDIT).
  const shot = m.lastShot?.[team];
  if (ownGoal && shot && m.time - shot.time < SHOT_CREDIT) {
    scorer = getPlayer(m, shot.id) ?? scorer;
    ownGoal = scorer.team !== team;
  }
  // Tore zählen nur aus der gegnerischen Hälfte: Kam der letzte Ball des Torschützen von
  // der Mittellinie oder aus der eigenen Hälfte, gibt es Abstoß für den Gegner.
  const from = m.touchFrom;
  if (!ownGoal && scorer && from?.id === scorer.id && from.x * attackDir(m, team) <= 0 && m.phase === 'play') {
    const defending = 1 - team;
    m.events.push({ type: 'no_goal', reason: 'own_half', team, playerId: scorer.id, time: m.time });
    startSetPiece(m, { type: 'goalkick', team: defending, spot: { x: attackDir(m, team) * (m.pitch.halfLength - 1.5), z: 0 } });
    return;
  }
  m.score[team]++;
  const lp = m.lastPass;
  const assistId = !ownGoal && lp && lp.team === team && lp.playerId !== scorer?.id && m.time - lp.time < 8 ? lp.playerId : null;
  m.events.push({ type: 'goal', team, scorerId: scorer?.id ?? null, assistId, ownGoal, via: m.ball.lastAction, acro: acroGoal(m, scorer), time: m.time });
  afterGoal(m, team); // Zittern beim Führenden, Kraftschub beim Aufholenden (mentality.js)
  m.lastGoal = { team, scorerId: ownGoal ? null : scorer?.id ?? null };
  for (const p of m.players) p.mood = p.team !== team ? 'sad' : p.id === m.lastGoal.scorerId ? 'scorer' : 'celebrate';
  m.phase = 'goal';
  m.phaseTimer = 2.5;
  m.kickoffTeam = 1 - team; // Wer das Tor kassiert, stößt an.
  m.pendingSwitch = null;
  for (const p of m.players) {
    p.pending = null;
    p.charging = false;
    p.charge = 0;
  }
}

export function switchToNearest(m) {
  let best = null;
  let bestD = Infinity;
  for (const p of m.players) {
    if (p.team !== m.humanTeam || p.role === 'gk' || p.id === m.controlledId) continue;
    const d = dist2d(p.pos, m.ball.pos);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) setControlled(m, best.id);
}

function updatePendingSwitch(m) {
  const ps = m.pendingSwitch;
  if (!ps) return;
  const lt = m.ball.lastTouch;
  if (lt !== ps.kicker && lt !== ps.receiver) {
    m.pendingSwitch = null;
    return;
  }
  const r = getPlayer(m, ps.receiver);
  if (dist2d(r.pos, m.ball.pos) < 2.5) setControlled(m, r.id);
}

// Torjubel: Der Torschütze läuft zur Eckfahne, die Mitspieler hinterher,
// die anderen trotten mit hängenden Köpfen zurück.
const SCORER_STOP = 1.4; // Restzeit des Jubels (s), ab der der Torschütze stehen bleibt
function celebrate(m, dt, goal = m.lastGoal) {
  const { pitch } = m;
  const scorer = getPlayer(m, goal?.scorerId);
  const s = attackDir(m, goal?.team ?? 0);
  for (const p of m.players) {
    if (m.phase === 'var' && p.state !== 'normal') continue; // steht erst noch auf
    let target = null;
    let speed = 0;
    if (p.mood === 'scorer') {
      // Gut eine Sekunde abdrehen, dann stehen bleiben und jubeln – sonst holten ihn die Mitspieler nie ein
      // (vorher bei 13 von 62 Toren einer näher als 1,6 m, Median 7 m; 30 Spiele 7er-Feld).
      target = { x: s * (pitch.halfLength - 3), z: pitch.halfWidth * 0.6 };
      speed = m.phaseTimer > SCORER_STOP ? 6 : 0;
    } else if (p.mood === 'celebrate' && p.role !== 'gk' && scorer) {
      target = scorer.pos;
      speed = dist2d(p.pos, scorer.pos) > 1.2 ? 6.5 : 0; // sprinten zum Torschützen
    } else if (p.mood === 'sad' || m.phase === 'var') {
      target = p.home;
      speed = 1.2;
    }
    if (!target || speed === 0 || dist2d(p.pos, target) < 0.3) {
      p.vel.x *= 0.85;
      p.vel.z *= 0.85;
    } else {
      const dir = norm(target.x - p.pos.x, target.z - p.pos.z);
      p.vel.x = dir.x * speed;
      p.vel.z = dir.z * speed;
      p.facing = dir;
    }
    p.pos.x += p.vel.x * dt;
    p.pos.z += p.vel.z * dt;
  }
}
