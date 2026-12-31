// Action Evaluation (FIS 2.0 Schritt 6, docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 6.2): Welcher Mitspieler bekommt den Pass? Die
// Entscheidung – vorher mitten in actions.js pass() – steht jetzt hier; pass() führt nur noch aus (Richtung, Tempo, Streuung).
// Code unverändert aus pass() übernommen. Neu nur: Mitspieler (mates) und Gegner (opps) kommen als Listen herein – ohne
// Wahrnehmung (perception.js, Schalter PERCEPTION aus) sind beide m.players, das Spiel ist bitgleich wie vorher.
import { clamp, dist2d, len } from '../core/math.js';
import { attackDir, distToSegment } from './players.js';
import { styleOf } from './plan.js';
import { bondBonus, bondOf, isBad } from './bonds.js';
import { SPRINT, TEAMPLAY, WALL, hasProfile } from './profiles.js';
import { laneScore, WIDE_LANE } from './ai.js';
import { FREE_MAN, PASS_SAFETY, passRisk, shortHanded, WIDE_OPEN } from './actions.js';
import { opponentNear } from './context.js';
import { SPACE, arrival, control } from './space.js';
import { RUNS, offsideNow, seeChance } from './runs.js';
import { TRANSITION, transitionOf } from './transition.js';
import { WING_PLAY, wingFor, wingOn } from './wing.js';
import { ATTACK_SET, inBox } from './attack.js';
import { PASS_READ, readWeak } from './passread.js';
import { PHIL, philOn } from './philosophy.js';
import { LOSS_RISK, lossDanger, lossOn } from './lossrisk.js';

// a – Passauftrag; cone, outfieldThrow, zone wie in pass(); view – Wahrnehmung { mates, opps } oder null (alles).
export function choosePassTarget(m, p, a, { cone, outfieldThrow, zone, view = null }) {
  const { pitch } = m;
  const mates = view ? view.mates : m.players;
  const opps = view ? view.opps : m.players;
  let target = null;
  let bestScore = -Infinity;
  // Ohne Sympathien wäre der hier dran gewesen – für „Kalle ignoriert Jens".
  let plainBest = null;
  let plainScore = -Infinity;
  // Übersicht bei der Passwahl (passread.js): schwache Übersicht → ungenauere Bewertung je Station. Nur flache Pässe (Nutzerentscheid
  // 2026-12-08: mit Flanken sank der Kopfballtor-Anteil Großfeld von 4,8 auf 2,9 %).
  const readK = PASS_READ.on && p.id !== m.controlledId && !a.targetId && !a.lofted ? PASS_READ.k * readWeak(p) : 0;
  // Ecke mit Ansage: kurz, erster Pfosten oder langer Pfosten – der Mitspieler,
  // der der Zielzone am nächsten steht, wird angespielt.
  for (const t of (a.clear ? [] : mates)) {
    if (t.team !== p.team || t === p || t.state === 'down') continue;
    if (a.targetId && t.id !== a.targetId) continue;
    if (zone) {
      if (t.role === 'gk') continue;
      const zs = -dist2d(t.pos, zone);
      if (zs > bestScore) {
        bestScore = zs;
        target = t;
      }
      continue;
    }
    const dx = t.pos.x - p.pos.x;
    const dz = t.pos.z - p.pos.z;
    const d = len(dx, dz);
    if (d < (a.minDist ?? 2) || (outfieldThrow && d > 16)) continue;
    const dot = (dx * p.facing.x + dz * p.facing.z) / d;
    if (dot < cone) continue;
    // RUNS.sense: Steht er klar im Abseits, sieht der Passgeber (KI) das meist und spielt ihn nicht an (FIS 2.0 Schritt 8b).
    if (RUNS.on && RUNS.sense && p.id !== m.controlledId && !a.targetId && t.role !== 'gk' && offsideNow(m, t, opps) && m.rng.chance(seeChance(m, p, RUNS.see))) continue;
    // Lieber nach vorn als quer, lieber frei als zugestellt.
    // Die KI spielt lieber nach vorne; zum eigenen Torwart nur, wenn es brennt.
    const ai = p.id !== m.controlledId;
    const pressed = ai && opponentNear(m, p, 1.8);
    const st = styleOf(m, p.team);
    const gkMalus = t.role === 'gk' ? (st.gkJoin && t.pos.x * attackDir(m, p.team) > -pitch.halfLength * 0.6 ? 0 : ai && !pressed ? 2 : 0.8) : 0; // spielt er mit (gkJoin) und ist aufgerückt: Anspielstation wie jeder
    // Die KI schaut sich um: Blickrichtung zählt nur halb (vorher voll – dann ging fast jeder Ball dorthin,
    // wohin der Ballführende schaute, also zur Mitte). Ein freier Mann außen ist eine echte Option.
    let score = (ai ? 0.25 + 0.75 * dot : dot) - d * (ai ? st.shortPass : 0.035) - gkMalus + (t.pos.x - p.pos.x) * attackDir(m, p.team) * (ai ? st.forward : 0.025);
    if (ai && !a.lofted && t.role !== 'gk' && Math.abs(t.pos.z) > pitch.halfWidth * WIDE_LANE && (t.pos.x - p.pos.x) * attackDir(m, p.team) > -1) {
      const free = !opps.some((o) => o.team !== p.team && dist2d(o.pos, t.pos) < 3.5);
      if (free) score += WIDE_OPEN * (st.channel === 'wide' ? 1.6 : st.channel === 'centre' ? 0.3 : 1);
    }
    // Flügelspiel (WING_PLAY.pass, wing.js): freier Mann außen vorn zählt mehr.
    if (ai && WING_PLAY.pass && wingFor(m, st) && !a.lofted && t.role !== 'gk' && Math.abs(t.pos.z) > pitch.halfWidth * WIDE_LANE && t.pos.x * attackDir(m, p.team) > pitch.halfLength * WING_PLAY.from && st.channel !== 'centre' && !opps.some((o) => o.team !== p.team && dist2d(o.pos, t.pos) < WING_PLAY.free)) score += WING_PLAY.bonus;
    // Angriff gegen den geordneten Gegner (ATTACK_SET.box, attack.js): freier Mitspieler im Strafraum zählt mehr.
    if (ai && ATTACK_SET.on && ATTACK_SET.box && !a.lofted && t.role !== 'gk' && inBox(m, t.pos, attackDir(m, p.team)) && !opps.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, t.pos) < ATTACK_SET.free)) score += ATTACK_SET.bonus;
    // Angriffsseite und -kanal: dorthin wird der Ball eher verteilt (nicht bei Rückpässen).
    if (ai && (st.focus || st.channel) && (t.pos.x - p.pos.x) * attackDir(m, p.team) > -2) score += laneScore(m, p, st, t.pos) * 0.7;
    // Umschalten nach Ballgewinn (TRANSITION.look, transition.js): Gegner ungeordnet – der Pass nach vorn zählt mehr.
    if (ai && TRANSITION.on && TRANSITION.look && transitionOf(m, p.team) === 'open') score += (t.pos.x - p.pos.x) * attackDir(m, p.team) * TRANSITION.fwd;
    const riskK = ai ? (1 - 0.35 * st.risk) * (hasProfile(p, 'teamplayer') ? (TEAMPLAY.on ? TEAMPLAY.risk : 1.2) : 1) : 1;
    // Flanken sollen in Tornähe landen.
    if (a.lofted) score -= Math.abs(t.pos.x - attackDir(m, p.team) * pitch.halfLength) * 0.08;
    for (const o of opps) {
      if (o.team === p.team) continue;
      const lane = distToSegment(o.pos, p.pos, t.pos);
      if (!a.lofted && lane < 1.4 && !(ai && PASS_SAFETY.on)) score -= (0.9 - lane * 0.3) * riskK;
      // Wer eng gedeckt ist, bekommt den Ball ungern – vor allem nicht vom Torwart.
      const near = dist2d(o.pos, t.pos);
      if (near < 2.5) score -= (2.5 - near) * (p.role === 'gk' ? 0.5 : 0.2) * riskK;
    }
    // Spielphilosophie (philosophy.js PHIL.safe): zugestellter Passweg und gedecktes Ziel kosten zusätzlich.
    if (ai && !a.lofted && t.role !== 'gk' && philOn(m, p.team, 'safe')) {
      if (opps.some((o) => o.team !== p.team && o.role !== 'gk' && distToSegment(o.pos, p.pos, t.pos) < 1.5)) score -= PHIL.safeK;
      if (opps.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, t.pos) < 3)) score -= PHIL.safeK;
    }
    // Konterrisiko (lossrisk.js LOSS_RISK): Ein unsicherer Pass kostet umso mehr, je gefährlicher der Ballverlust auf halbem Weg wäre.
    const danger = ai && !a.lofted && t.role !== 'gk' && lossOn(m) ? lossDanger(m, p.team, (p.pos.x + t.pos.x) / 2, (p.pos.z + t.pos.z) / 2) : 0;
    const rk = ai && !a.lofted && (PASS_SAFETY.on || danger > 0) ? passRisk(m, p, t.pos, clamp(3.5 + d * 0.75, 5.5, 16), opps) : 0;
    if (PASS_SAFETY.on) score -= PASS_SAFETY.k * rk * riskK;
    if (danger > 0) {
      let near = Infinity;
      for (const o of opps) if (o.team !== p.team && o.role !== 'gk') near = Math.min(near, dist2d(o.pos, t.pos));
      score -= LOSS_RISK.k * (rk + LOSS_RISK.mark * Math.max(0, 1 - near / 2.5)) * danger * riskK;
    }
    // Raumkontrolle am Annahmepunkt (space.js, Schalter SPACE.options): Ist der Empfänger dort, wenn der Ball ankommt, vor dem
    // Gegner? Annahmepunkt und Balltempo wie in pass() (Ziel + 0,35 s Bewegung; Tempo wie bei passRisk). Aus = wie vorher.
    if (ai && SPACE.on && SPACE.options && !a.lofted && t.role !== 'gk') {
      const rp = { x: t.pos.x + t.vel.x * 0.35, z: t.pos.z + t.vel.z * 0.35 };
      const ballT = d / clamp(3.5 + d * 0.75, 5.5, 16);
      score += SPACE.options * (control(m, p.team, rp, { own: Math.max(arrival(t, rp), ballT), list: opps }) - 0.5);
    }
    // Überzahl sucht den freien Mann (V5 Teil 2): je Spieler mehr ein Bonus für Mitspieler ohne Gegner im Umkreis.
    if (ai && FREE_MAN.on && t.role !== 'gk') {
      const plus = shortHanded(m, 1 - p.team);
      if (plus && !opps.some((o) => o.team !== p.team && o.state === 'normal' && dist2d(o.pos, t.pos) < FREE_MAN.radius)) score += FREE_MAN.bonus * plus;
    }
    if (score > plainScore) {
      plainScore = score;
      plainBest = t;
    }
    if (ai) score += bondBonus(bondOf(m, p, t));
    // Profile: Den Spielmacher sucht man, der Ballmagnet will ihn sowieso.
    // 0,65 statt 0,25: Seit auf kleinen Plätzen weniger aus der Distanz geschossen wird, bekommt das
    // zentrale Mittelfeld ohnehin viel mehr Bälle – mit 0,25 fiel der Spielmacher nicht mehr auf
    // (gemessen 0,97 statt 1,32 mehr Pässe), mit 0,65 wieder 1,27 (96 Spiele, Parkplatz).
    if (ai && hasProfile(t, 'spielmacher')) score += 0.65;
    if (ai && hasProfile(t, 'ballmagnet')) score += 0.12;
    // Wandspieler (profiles.js WALL.seek): Man sucht ihn als Anspielstation.
    if (ai && WALL.on && WALL.seek && hasProfile(t, 'wand')) score += WALL.seek;
    // Sprinter im Tiefenlauf (profiles.js SPRINT.seek): Der Passgeber sucht ihn.
    if (ai && SPRINT.on && t.depth && m.time >= t.depth.at && hasProfile(t, 'sprinter')) score += SPRINT.seek;
    if (readK) score += readK * m.rng.gauss();
    if (score > bestScore) {
      bestScore = score;
      target = t;
    }
  }
  if (target && plainBest && target !== plainBest && isBad(bondOf(m, p, plainBest))) m.events.push({ type: 'snub', playerId: p.id, otherId: plainBest.id });
  return { target, bestScore };
}
