// Abseits (nur auf dem Großfeld, pitch.offside): Entscheidend ist die Stellung im Moment des
// Passes. Wer dann in der gegnerischen Hälfte näher an der Torlinie steht als Ball und
// vorletzter Gegner und den Ball als Nächster spielt, ist abseits – indirekter Freistoß
// dort, wo er stand. Kein Abseits nach Einwurf, Abstoß und Ecke.
//
// Übersehen wird mal eins: mit Assistenten (officials.js) fast nur knappe, sonst pauschal MISS.
//
// IFAB-Regel 11, Lücken (FIS 2.0 Schritt 8a, docs/FIS-2.0-09-ABSEITS.md). Schalter OFFSIDE_LAW (an; aus = wie vor Schritt 8a).
// Mit on wird die neue Stellung erst nach der Prüfung der alten übernommen (m.offsideNext): Wer direkt aus der Abseitsstellung
// weiterspielt (Direktpass, Direktschuss), wird jetzt erkannt. Teilschalter:
//   shots     – auch Schuss und Kopfball sind ein „Spielen des Balls“: Abpraller von Torwart, Pfosten, Latte zu einem, der beim
//               Schuss abseits stand, ist strafbar (Vorteil aus der Abseitsstellung).
//   deflect   – nur bewusstes Spielen eines Gegners hebt die Abseitsstellung auf; Abfälschen (block) und Parade (save, auch
//               gefangen) nicht.
//   interfere – Eingreifen ohne Ballberührung: (a) Ein Gegner spielt den Ball, während der Abseitsstehende höchstens near Meter
//               vom Ball entfernt ist (Angreifen des Gegners um den Ball); (b) Tor nach einem Schuss, bei dem einer im Abseits
//               höchstens vision Meter neben der Linie Schütze–Torwart stand (Sicht versperrt). near und vision sind Spielwerte.
import { attackDir, getPlayer } from './players.js';
import { clampToPitch } from './players.js';
import { assistantsOn, offsideMiss, raiseFlag } from './officials.js';
import { VAR, varOn } from './var.js';

export const LEVEL_TOL = 0.3; // „gleiche Höhe ist kein Abseits" – plus Augenmaß
export const MISS = 0.15; // so oft übersieht der Schiri ohne Assistenten ein Abseits
const NO_OFFSIDE = new Set(['throwin', 'goalkick', 'corner']);
// Eingeschaltet (Nutzerentscheid 2026-12-04, „Einschalten und weiter mit 8b“).
export const OFFSIDE_LAW = { on: true, shots: true, deflect: true, interfere: true, near: 1.5, vision: 0.6 };

export function markOffside(m, kicker, restart) {
  m.offside = null;
  if (!m.pitch.offside || NO_OFFSIDE.has(restart)) return;
  m.offside = stance(m, kicker);
}

// Abseitslinie für kicker in diesem Moment, in Angriffsrichtung s.
function lineOf(m, kicker) {
  const s = attackDir(m, kicker.team);
  const bx = m.ball.pos.x * s;
  const opp = m.players.filter((o) => o.team !== kicker.team).map((o) => o.pos.x * s).sort((a, b) => b - a);
  const second = opp[1] ?? m.pitch.halfLength;
  return { s, line: Math.max(second, bx, 0) };
}

// Abseitsstellungen der Mitspieler von kicker in diesem Moment (oder null).
function stance(m, kicker) {
  const { s, line } = lineOf(m, kicker);
  const ids = m.players
    .filter((p) => p.team === kicker.team && p.id !== kicker.id && p.pos.x * s > line + LEVEL_TOL)
    .map((p) => ({ id: p.id, x: p.pos.x, z: p.pos.z, by: p.pos.x * s - line }));
  return ids.length ? { team: kicker.team, kicker: kicker.id, at: m.time, ids } : null;
}

// Für den Videoassistenten (var.js): Wer stand beim Pass auf gleicher Höhe?
function noteLevel(m, kicker) {
  const { s, line } = lineOf(m, kicker);
  const level = (p) => p.team === kicker.team && p !== kicker && p.pos.x * s > line - VAR.tight && p.pos.x * s <= line + LEVEL_TOL;
  m.varTight = { kicker: kicker.id, at: m.time, ids: m.players.filter(level).map((p) => p.id) };
}

// Mit OFFSIDE_LAW.on: Ballabgabe (Pass, Schuss, Kopfball) eines Spielers – die neue Stellung wird vorgemerkt und erst nach der
// Prüfung der alten übernommen (checkOffside). kind: 'pass' | 'shoot' | 'header'.
export function judgeKick(m, kicker, restart, kind) {
  const L = OFFSIDE_LAW;
  const counts = kind === 'pass' || L.shots || (kind === 'shoot' && L.interfere);
  let next = null;
  if (counts && m.pitch.offside && !NO_OFFSIDE.has(restart)) {
    next = stance(m, kicker);
    if (kind === 'pass' && varOn(m)) noteLevel(m, kicker);
    if (next) next.from = kind;
    if (next && kind !== 'pass') {
      const gk = m.players.find((q) => q.team !== kicker.team && q.role === 'gk');
      next.shot = { x: kicker.pos.x, z: kicker.pos.z, gk: gk ? { x: gk.pos.x, z: gk.pos.z } : null };
      if (kind === 'shoot' && !L.shots) next.visionOnly = true; // nur für die Sichtlinie (interfere b), nicht für Abpraller
    }
  }
  if (kind === 'header' && !L.shots) return; // wie vorher: Kopfball setzt nichts
  m.offsideNext = { stance: next };
}

// Übersieht das Gespann das Abseits von t? Sonst geht die Fahne hoch.
function missed(m, o, t) {
  const line = assistantsOn(m), e = o.ids.find((q) => q.id === t);
  if (m.rng.chance(line ? offsideMiss(e.by, LEVEL_TOL) : MISS)) {
    if (varOn(m)) m.varOff = { team: o.team, id: t, x: e.x, z: e.z, at: m.time };
    return true;
  }
  if (line) raiseFlag(m, e.x);
  return false;
}

// why: Grund für Auswertung und Tests – 'ball' (spielt den Ball), 'challenge', 'vision'; from: Art der Ballabgabe, kept: über
// Abfälschen/Parade erhalten.
function whistle(m, o, t, x, z, startSetPiece, why) {
  m.offside = null;
  const info = { why, from: o.from ?? 'pass', kept: !!o.kept };
  if (missed(m, o, t)) {
    m.events.push({ type: 'offside_missed', playerId: t, team: o.team, ...info });
    return false;
  }
  m.events.push({ type: 'offside', playerId: t, team: o.team, ...info });
  startSetPiece(m, { type: 'freekick', team: 1 - o.team, spot: clampToPitch(m.pitch, x, z, 1) });
  return true;
}

function checkLaw(m, startSetPiece) {
  const L = OFFSIDE_LAW;
  const o = m.offside;
  const next = m.offsideNext;
  m.offsideNext = null;
  const t = m.ball.lastTouch;
  if (o && m.time - o.at > 6) m.offside = null;
  else if (o && t !== o.kicker && o.visionOnly) m.offside = null;
  else if (o && t !== o.kicker) {
    const hit = o.ids.find((e) => e.id === t);
    if (hit) {
      if (whistle(m, o, t, hit.x, hit.z, startSetPiece, 'ball')) return true;
    } else {
      const q = t ? getPlayer(m, t) : null;
      if (q && q.team !== o.team) {
        if (L.interfere) {
          for (const e of o.ids) {
            const a = getPlayer(m, e.id);
            if (a && a.state !== 'down' && Math.hypot(a.pos.x - m.ball.pos.x, a.pos.z - m.ball.pos.z) <= L.near) return whistle(m, o, e.id, a.pos.x, a.pos.z, startSetPiece, 'challenge');
          }
        }
        const act = m.ball.lastAction;
        const saved = act === 'save' || act === 'block' || (q.role === 'gk' && m.ball.holder === q.id);
        if (!(L.deflect && saved)) m.offside = null;
        else o.kept = true;
      } else m.offside = null; // ein Mitspieler, der nicht abseits stand, war zuerst am Ball
    }
  }
  if (next) m.offside = next.stance;
  return false;
}

// Tor (nur mit OFFSIDE_LAW.on und interfere): Stand beim Schuss einer im Abseits in der Sichtlinie des Torwarts? Dann kein Tor,
// indirekter Freistoß. team – die Mannschaft, der das Tor gutgeschrieben würde.
export function offsideVision(m, team, startSetPiece) {
  const L = OFFSIDE_LAW;
  const o = m.offside;
  if (!L.on || !L.interfere || !o || !o.shot?.gk || o.team !== team || m.time - o.at > 6) return false;
  const a = o.shot, b = o.shot.gk;
  const dx = b.x - a.x, dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1) return false;
  for (const e of o.ids) {
    const u = ((e.x - a.x) * dx + (e.z - a.z) * dz) / len2;
    if (u <= 0 || u >= 1) continue;
    const lat = Math.abs((e.x - a.x) * dz - (e.z - a.z) * dx) / Math.sqrt(len2);
    if (lat <= L.vision) return whistle(m, o, e.id, e.x, e.z, startSetPiece, 'vision');
  }
  return false;
}

// Nach den Ballberührungen eines Schritts: Spielt einer aus der Abseitsstellung den Ball?
export function checkOffside(m, startSetPiece) {
  if (OFFSIDE_LAW.on) return checkLaw(m, startSetPiece);
  const o = m.offside;
  if (!o) return false;
  const t = m.ball.lastTouch;
  if (m.time - o.at > 6) return !!(m.offside = null);
  if (t === o.kicker) return false;
  const hit = o.ids.find((e) => e.id === t);
  m.offside = null;
  if (!hit) return false; // ein anderer war zuerst am Ball – Abseits erledigt
  if (missed(m, o, t)) {
    m.events.push({ type: 'offside_missed', playerId: t, team: o.team });
    return false;
  }
  m.events.push({ type: 'offside', playerId: t, team: o.team });
  startSetPiece(m, { type: 'freekick', team: 1 - o.team, spot: clampToPitch(m.pitch, hit.x, hit.z, 1) });
  return true;
}
