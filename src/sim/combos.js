// Kombinationen im Angriff: Abschluss aus guter Lage, Doppelpass, Ball behaupten und
// prallen lassen (mit Lauf in die Tiefe), Rückpass von der Grundlinie in den Rückraum.
//
// Ablauf eines Doppelpasses: A spielt B an und sprintet sofort an seinem Gegenspieler
// vorbei in den freien Raum (m.combo). B spielt direkt in den Lauf zurück, wenn der Weg
// frei ist – sonst verfällt die Kombination nach kurzer Zeit.
import { soft } from './skill.js';
import { clamp, dist2d, norm } from '../core/math.js';
import { hasProfile } from './profiles.js';
import { attackDir, clampToPitch, distToSegment, getPlayer } from './players.js';
import { adherence, styleOf } from './plan.js';

// Befehl „Kombinieren“ (COMBO_ORDER, Spielwert-Schalter): Wirkungstabelle Großfeld (200 Paare) – Passquote −8,1, Pässe ohne
// Kombination −9,5, Tore ±0. Ursache: Mit dem Befehl startete der Passgeber fast nach jedem Pass einen Doppelpass-Lauf (Chance bis
// 0,9), auch im Mittelfeld und ohne Gegner vor sich – er sprintete weg, dem Ballführenden fehlte die nahe Station (übrige Pässe
// Mittelfeld 70 → 56 %). half: mit dem Befehl erst ab 10 % in der gegnerischen Hälfte; beat: nur mit Gegner vor dem Passgeber.
// Nur mit dem Befehl (nicht Stil Kurzpass) und nur auf dem Großfeld: Auf dem Kleinfeld (Parkplatz) brachte der Befehl damit nicht
// mehr Doppelpässe als freies Spiel (combos.test.js verlangt das 1,6-Fache, gemessen 333 zu 342). Aus = wie vorher (bitgleich).
// near (aus, Spielwert, 2026-12-19): Doppelpass mit dem Befehl erst ab from · halbe Länge in der gegnerischen Hälfte. Diagnose
// (60 Spiele): 6,1 Rückpässe je Spiel, 40 % kommen nicht an; angenommen im Mittel 30,6 m vor dem Tor (70 % weiter als 25 m),
// erste Aktion Schuss 28 % (davon die Hälfte aus 25–35 m), Pass 65 %.
// drive (aus, Spielwert): Wer nach dem Doppelpass den Rückpass hat, spielt nicht gleich wieder ab, sondern geht aufs Tor
// (bis zu reach m vor dem Tor, solange kein Gegner näher als free m ist, höchstens time s nach dem Rückpass).
// safe (aus, Spielwert, ROADMAP 55, 2026-12-20): Diagnose (60 Spiele, Befehl): 36 % der Rückpässe fängt der Gegner ab, 26 % 4–10 m
// von der Wand – beim Läufer; bei 85 % stand ein Gegner näher als 1,5 m an der Bahn. Die Wand prüfte die Bahn nur 0,85 m breit und
// den Zielpunkt gar nicht. Mit safe: Bahn lane m breit frei und kein Gegner näher am Zielpunkt als der Läufer (plus race m).
export const COMBO_ORDER = { on: true, half: true, beat: true, near: false, from: 0.35, drive: false, reach: 35, free: 1.5, time: 3, safe: false, lane: 1.4, race: 0, line: false, near8: 8, behind: 4 };
// line (aus, Spielwert, ROADMAP 55): Steht die Wand höchstens near8 m vor der letzten Linie des Gegners, geht der Lauf hinter die Linie
// (behind m dahinter) statt 7 m geradeaus – der Doppelpass soll die Kette überspielen.

const COMBO_TIME = 2.6; // s, so lange gilt ein Laufweg nach dem Abspiel
const RETURN_WAIT = 1.1; // s, so lange wartet die Wand auf eine freie Bahn zurück

// Läufer nach dem Rückpass mit dem Befehl (COMBO_ORDER.drive): weiter aufs Tor statt abspielen.
export const comboDrive = (m, p, dGoal) => COMBO_ORDER.on && COMBO_ORDER.drive && m.comboBack?.runner === p.id && m.time - m.comboBack.time < COMBO_ORDER.time && (m.pitch.base ?? m.pitch.id) === 'grossfeld' && m.orders?.[p.team]?.route === 'kombi' && dGoal < COMBO_ORDER.reach
  && !m.players.some((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal' && dist2d(o.pos, p.pos) < COMBO_ORDER.free);

// Lust aufs Kombinieren (Stil, Befehl), gewichtet mit der Umsetzung des Spielers.
export const comboK = (m, p) => 1 + (styleOf(m, p.team).combo - 1) * adherence(m, p);

const opponents = (m, team) => m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.state === 'normal');
// Liegt ein Gegner in der Bahn? Wer direkt am Ballführer klebt, ist Druck, keine Bahn.
const laneFree = (m, p, to, width) => !opponents(m, p.team).some((o) => dist2d(o.pos, p.pos) > 1.1 && distToSegment(o.pos, p.pos, to) < width);

// Vorderster Punkt, bis zu dem ein Laufweg gehen darf (nicht in den Torwartraum).
const runLimit = (m, depth) => m.pitch.halfLength - depth - 1;

// Aussichtsreiche Lage: nah am Tor, zentral, freie Schussbahn. Seitlich zum Tor geht es
// noch (Schuss aus der Drehung), mit dem Rücken nicht.
export function shotOn(m, p, oppGoal, minFacing = -0.3) {
  const { pitch } = m;
  const s = attackDir(m, p.team);
  if (p.pos.x * s <= 0.3) return false;
  const d = dist2d(p.pos, oppGoal);
  if (d > Math.min(12, pitch.halfLength * 0.55) || Math.abs(p.pos.z) > pitch.goalHalfWidth * 2 + 1) return false;
  const tg = norm(oppGoal.x - p.pos.x, oppGoal.z - p.pos.z);
  if (p.facing.x * tg.x + p.facing.z * tg.z < minFacing) return false;
  return !opponents(m, p.team).some((o) => distToSegment(o.pos, p.pos, oppGoal) < 0.9);
}

// Rücken zum Tor, Gegenspieler dicht dahinter (zwischen ihm und dem Tor).
// Gegner im Nacken: so nah (m) hinter dem Ballführenden. 1,8 → 2,2 mit der Trägheit (actions.js INERTIA): Verteidiger kleben
// nicht mehr so eng, der Druck im Rücken ist aber derselbe (Spielwert).
const BACK_MARK = 2.2;
export function backToGoal(m, p, toG) {
  if (p.facing.x * toG.x + p.facing.z * toG.z > -0.1) return false;
  return opponents(m, p.team).some((o) => dist2d(o.pos, p.pos) < BACK_MARK && (o.pos.x - p.pos.x) * toG.x + (o.pos.z - p.pos.z) * toG.z > 0.2);
}

// Ablage: kurz zurück oder quer zu einem freien Mitspieler, der aufs Tor schauen kann.
export function layoffMate(m, p) {
  const s = attackDir(m, p.team);
  let best = null;
  let bestScore = -Infinity;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') continue;
    const rel = (t.pos.x - p.pos.x) * s;
    const d = dist2d(t.pos, p.pos);
    if (rel > 0.5 || rel < -9 || d < 2.5 || d > 10) continue;
    if (opponents(m, p.team).some((o) => dist2d(o.pos, t.pos) < 1.8)) continue;
    if (!laneFree(m, p, t.pos, 1)) continue;
    const score = -Math.abs(d - 5) * 0.15 - Math.abs(t.pos.z) * 0.05 + (t.role === 'mid' ? 0.2 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

// Rückpass von der Grundlinie: flach zurück an den Elfmeterpunkt statt hoch ins Getümmel.
export function cutbackMate(m, p, oppGoal) {
  const { pitch } = m;
  const s = attackDir(m, p.team);
  if (Math.abs(p.pos.x - oppGoal.x) > Math.max(4, pitch.halfLength * 0.2)) return null;
  let best = null;
  let bestD = Infinity;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') continue;
    const dG = dist2d(t.pos, oppGoal);
    if (dG < 4 || dG > Math.min(11, pitch.halfLength * 0.5) || Math.abs(t.pos.z) > pitch.goalHalfWidth * 1.8) continue;
    if ((t.pos.x - p.pos.x) * s > 0) continue;
    if (opponents(m, p.team).some((o) => dist2d(o.pos, t.pos) < 1.6)) continue;
    if (!laneFree(m, p, t.pos, 0.9)) continue;
    if (dG < bestD) {
      bestD = dG;
      best = t;
    }
  }
  return best;
}

// Nach jedem Abspiel: Startet der Passgeber einen Lauf (Doppelpass bzw. nach der Ablage)?
export function considerCombo(m, keeperDepth) {
  const P = m.pass;
  if (m.combo && (m.time - m.combo.time > COMBO_TIME || m.lastTouchTeam !== m.combo.team)) m.combo = null;
  if (!P || P === m.comboPass) return;
  m.comboPass = P;
  // Der Rückpass selbst startet keinen neuen Lauf.
  if (m.combo && P.kicker === m.combo.wall) return;
  const a = getPlayer(m, P.kicker);
  const b = getPlayer(m, P.targetId);
  if (!a || !b || a.role === 'gk' || b.role === 'gk' || P.through || m.time - (m.setPiece?.time ?? -9) < 2) return;
  const { pitch, rng } = m;
  const s = attackDir(m, a.team);
  const limit = runLimit(m, keeperDepth);
  const layoff = m.layoffBy?.id === a.id && m.time - m.layoffBy.time < 0.8; // 0,8 s: LAYOFF_TTL (ai.js) 0,5 s plus Ausführung
  if (layoff) {
    // Ablegen und abdrehen: am Gegenspieler vorbei in die Tiefe. Ohne Befehl etwa zwei von drei Malen,
    // mit „Kombinieren" fast immer (sonst startet jeder nach jeder Ablage – gemessen kein Unterschied mehr).
    if (!rng.chance(clamp(0.65 * comboK(m, a) ** 1.5, 0, 0.95))) return;
    const opp = opponents(m, a.team).reduce((q, o) => (!q || dist2d(o.pos, a.pos) < dist2d(q.pos, a.pos) ? o : q), null);
    const side = opp ? (opp.pos.z > a.pos.z ? -1 : 1) : a.pos.z > 0 ? -1 : 1;
    const x = Math.min(a.pos.x * s + 5, limit);
    if (x - a.pos.x * s < 2) return;
    m.combo = { kind: 'layoff', runner: a.id, wall: b.id, team: a.team, time: m.time, spot: clampToPitch(pitch, x * s, a.pos.z + side * 2, 1.2) };
    return;
  }
  // Doppelpass: kurzer Pass, ein Gegner vor dem Passgeber, dahinter Platz.
  // Wer kombinieren soll, sucht den Doppelpass auch über etwas mehr Abstand und wenn der
  // Gegner noch weiter weg steht.
  const eager = styleOf(m, a.team).combo > 1.2;
  const ord = COMBO_ORDER.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' && m.orders?.[a.team]?.route === 'kombi';
  const d = dist2d(a.pos, b.pos);
  // Mit „Kombinieren“ auch schon kurz vor der Mittellinie (-0,25 statt -0,1 der halben Länge): Mit der Trägheit (actions.js INERTIA)
  // gab es insgesamt weniger Doppelpässe, und der Befehl hob sie nur noch auf das 1,6-Fache (gemessen 40 Spiele Parkplatz).
  if (d < 3 || d > (eager ? 15 : 11) || a.pos.x * s < (ord && COMBO_ORDER.near ? pitch.halfLength * COMBO_ORDER.from : ord && COMBO_ORDER.half ? pitch.halfLength * 0.1 : -pitch.halfLength * (eager ? 0.25 : 0.1)) || a.stamina < 0.3) return;
  const beat = opponents(m, a.team).some((o) => {
    const rel = (o.pos.x - a.pos.x) * s;
    return rel > 0 && rel < (eager ? 8 : 5) && Math.abs(o.pos.z - a.pos.z) < (eager ? 4.5 : 3);
  });
  // Wer kombinieren soll, spielt den Doppelpass auch ohne Gegenspieler direkt vor sich – sonst bliebe der
  // Befehl wirkungslos, seit mehr Spiel von selbst entsteht (gemessen ohne: 84, mit: 103 in 108 Spielen).
  if (!beat && (!eager || (ord && COMBO_ORDER.beat))) return;
  let x = Math.min(a.pos.x * s + 7, limit);
  if (ord && COMBO_ORDER.line && m.defLine) {
    const line = m.defLine[1 - a.team] * s;
    if (line - b.pos.x * s < COMBO_ORDER.near8) x = Math.min(Math.max(x, line + COMBO_ORDER.behind), limit);
  }
  if (x - a.pos.x * s < 2.5) return;
  const z = clamp(a.pos.z + (b.pos.z - a.pos.z) * 0.25, -pitch.halfWidth * 0.85, pitch.halfWidth * 0.85);
  const k = hasProfile(a, 'solist') ? 0.5 : hasProfile(a, 'teamplayer') ? 1.3 : 1;
  // Befehl „Kombinieren“ bzw. Kurzpassspiel: öfter – so weit der Spieler es umsetzt.
  if (!rng.chance(clamp((0.2 + 0.35 * soft(a.attrs.passing)) * k * comboK(m, a), 0, 0.9))) return;
  m.combo = { kind: 'onetwo', runner: a.id, wall: b.id, team: a.team, time: m.time, spot: clampToPitch(pitch, x * s, z, 1.2) };
}

// Die Wand: direkt in den Lauf zurück, wenn die Bahn frei ist. 'wait' = Ball kurz
// behaupten, bis der Läufer so weit ist.
const RETURN_LEAD = 5; // Spielwert
export function comboReturn(m, p, direct = false) {
  const c = m.combo;
  if (!c || c.wall !== p.id || c.returned) return null;
  const r = getPlayer(m, c.runner);
  if (!r || r.state !== 'normal' || r.id === m.controlledId) return null;
  const s = attackDir(m, p.team);
  // Wer kombinieren soll (Befehl, Kurzpassspiel), wartet kürzer auf den Läufer – gemessen gingen
  // sonst über die Hälfte der Doppelpässe beim Warten der Wand verloren – und spielt in engere Lücken.
  const eager = styleOf(m, p.team).combo > 1.2;
  const fresh = m.time - c.time < RETURN_WAIT + (eager ? 0.15 : 0.5);
  // In den Lauf spielen: ein Stück vor den Läufer Richtung Zielpunkt.
  const to = norm(c.spot.x - r.pos.x, c.spot.z - r.pos.z);
  // Mit der Trägheit (actions.js INERTIA) kommt der Läufer langsamer in Fahrt: weiter in den Lauf spielen (2,5 → RETURN_LEAD),
  // sonst wartete die Wand, bis der Läufer vorn war, und verlor dabei den Ball (gemessen 52 % der Doppelpässe).
  const ahead = Math.min(RETURN_LEAD, dist2d(r.pos, c.spot) + 1);
  const point = clampToPitch(m.pitch, r.pos.x + to.x * ahead + r.vel.x * 0.2, r.pos.z + to.z * ahead + r.vel.z * 0.2, 1.2);
  // Der Rückpass geht nach vorn in den Raum – nicht zurück zum Läufer, der noch hinten ist.
  // Direkt (der Ball kommt gerade an): Der Gegner hat keine Zeit mehr zu reagieren – engere Lücke und knapper vor der Wand
  // reichen. Wer den Ball erst annimmt und dann wartet, verlor ihn mit der Trägheit oft (gemessen 34 % der Doppelpässe).
  const tight = direct || eager;
  const safe = COMBO_ORDER.on && COMBO_ORDER.safe && (m.pitch.base ?? m.pitch.id) === 'grossfeld' && m.orders?.[p.team]?.route === 'kombi';
  const raced = safe && opponents(m, p.team).some((o) => dist2d(o.pos, point) < dist2d(r.pos, point) + COMBO_ORDER.race);
  if ((point.x - p.pos.x) * s < (direct ? 1 : 1.5) || dist2d(point, p.pos) < 2 || !laneFree(m, p, point, safe ? COMBO_ORDER.lane : tight ? 0.85 : 1.1) || raced) {
    if (fresh) return 'wait';
    m.combo = null;
    return null;
  }
  // Als gespielt gilt der Rückpass erst, wenn er wirklich rausgeht (actions.js): Verfällt der Auftrag, weil der Ball die
  // Wand nicht rechtzeitig erreicht, darf sie es noch einmal versuchen – vorher war der Doppelpass dann verloren.
  // minDist 0: Gespielt wird in den Lauf (point ist geprüft) – steht der Läufer noch dicht dran, fiel der
  // Pass sonst auf „keiner frei, nach vorn bolzen“ zurück und ging irgendwohin (auch nach hinten).
  return { type: 'pass', through: point, targetId: r.id, ttl: 0.6, cone: -1, combo: c.kind, minDist: 0 };
}

// Laufweg des Kombinationspartners (in updateTactics eingesetzt).
export function comboRun(m, team) {
  const c = m.combo;
  if (!c || c.team !== team || c.returned) return null;
  if (c.runner === m.controlledId) return null;
  return c;
}
