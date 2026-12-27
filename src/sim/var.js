// Videoassistent (Audit P2-12d, docs/TAKTIK-KERN-28-VAR.md). Schalter VAR, aus = wie vorher (bitgleich). Nur mit m.officials.var
// (career/referees.js: ab der 2. Liga). Anlässe wie im IFAB-Protokoll: Tor, Strafstoß, Rote Karte.
//   Tor  – übersehenes Abseits im selben Angriff (hold s): Es zählt nicht. Stand der Torschütze beim Pass auf gleicher Höhe (höchstens
//          tight m davor), wird geprüft und bestätigt. Der Schiri wartet mit dem Finger am Ohr (secs).
//   Foul – ungesehener Kontakt am Bein (clear) im Strafraum oder als Notbremse: Pfiff, sobald der Angriff vorbei ist (nach wait[0] s, spätestens
//          wait[1] s), der Schiri läuft zum Bildschirm, danach Strafstoß oder Freistoß und Karte. Rempler und Zupfer bleiben sein Ermessen.
// Die Spieluhr steht dabei. Alle Zeiten (s) sind Spielwerte (echt etwa 45 s ohne und 61 s mit Blick auf den Bildschirm).
import { dist2d } from '../core/math.js';
import { placeReferee } from './refview.js';

export const VAR = { on: true, tight: 0.5, hold: 10, secs: 4, clear: ['tackle', 'trip'], wait: [1.5, 5], ear: 1.5, sign: 1.2, run: 10, look: 2.5, back: 4 };
export const varOn = (m) => VAR.on && !!m.officials?.var && !!m.referee;

// Bildschirm am Spielfeldrand neben der Mittellinie, auf der Seite ohne Assistenten (officials.js); der Schiri steht einen Schritt davor.
export const screenSpot = (pitch) => ({ x: -3, z: -pitch.halfWidth - 1.9 });
const viewSpot = (m) => ({ x: -3, z: -m.pitch.halfWidth - 0.9 });

// Steht das Tor von team auf der Kippe? Dann beginnt die Prüfung, und das Tor zählt erst danach.
export function goalCheck(m, team) {
  if (!varOn(m)) return false;
  const off = m.varOff?.team === team ? m.varOff : null, t = m.varTight, scorer = m.players.find((p) => p.id === m.ball.lastTouch && p.team === team);
  const tight = scorer && t && t.ids.includes(scorer.id) && m.lastPass?.playerId === t.kicker && m.time - t.at < VAR.hold;
  if (!off && !tight) return false;
  start(m, { what: 'goal', team, id: off?.id ?? scorer.id, off, scorerId: scorer?.id ?? null });
  for (const p of m.players) if (p.team === team) p.mood = p === scorer ? 'scorer' : 'celebrate';
  return true;
}

// Je Schritt im Spiel und in der Pause vor einem Standard: Ist ein ungesehenes Foul fällig? true = Das Spiel ist unterbrochen.
export function foulCheck(m) {
  if (m.phase === 'setpiece') m.varOff = m.varTight = null; // neuer Standard: der Angriff davor ist vorbei
  const o = m.varOff, f = m.varFoul;
  if (o && (m.time - o.at > VAR.hold || m.players.some((p) => p.id === m.ball.holder && p.team !== o.team))) m.varOff = null;
  if (!f) return false;
  const w = m.time - f.at, still = m.phase === 'setpiece';
  if (!still && (w < VAR.wait[0] || (w < VAR.wait[1] && m.lastTouchTeam === f.team))) return false;
  m.varFoul = null;
  // Danach fiel ein Tor, es gab doch Elfmeter, oder einer der beiden ist nicht mehr auf dem Platz: erledigt.
  if ((still && ['kickoff', 'penalty'].includes(m.setPiece?.type)) || ![f.offId, f.vicId].every((id) => m.players.some((p) => p.id === id))) return false;
  start(m, { what: 'foul', team: f.team, id: f.offId, foul: f });
  return true;
}

function start(m, v) {
  m.var = { stage: 'ohr', t: 0, ...v };
  m.varOff = m.pendingSwitch = null;
  m.phase = 'var';
  m.phaseTimer = 2.5; // Torjubel wie nach einem Tor (match.js celebrate)
  for (const p of m.players) (p.pending = null), (p.charging = false), (p.charge = 0);
  m.events.push({ type: 'var_check', what: v.what, team: v.team, playerId: v.id });
}

// Ein Schritt der Prüfung: Weg und Zeichen des Schiris (stage). true = Die Entscheidung steht.
export function stepVar(m, dt) {
  const v = m.var, r = m.referee, view = viewSpot(m);
  const to = (at) => ((r.spot = at), (r.think = 1), placeReferee(m, r, dt), dist2d(r.pos, at));
  const next = (stage) => ((v.stage = stage), (v.t = 0));
  v.t += dt;
  if (v.stage === 'hin') {
    if (to(view) < 0.6 || v.t > VAR.run) next('schirm');
  } else if (v.stage === 'zurueck') {
    if (to(v.foul.spot) < 15 || v.t > VAR.back) next('ergebnis');
  } else {
    to({ ...r.pos });
    if (v.stage === 'schirm') r.facing = { x: 0, z: -1 };
    if (v.what === 'goal') return v.t >= VAR.secs;
    if (v.stage === 'ohr' && v.t >= VAR.ear) next('zeichen');
    else if (v.stage === 'zeichen' && v.t >= VAR.sign) next('hin');
    else if (v.stage === 'schirm' && v.t >= VAR.look) next('zurueck');
    else if (v.stage === 'ergebnis') return v.t >= VAR.sign;
  }
  return false;
}
