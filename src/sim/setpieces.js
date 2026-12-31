// Standardsituationen: Anstoß, Freistoß, Einwurf, Ecke, Abstoß.
// Ohne Schiri gelten die Hobbyregeln: Wer gefoult wurde, legt sich den Ball
// hin; wer ans Auto schießt, gibt den Ball ab.
import { fixedTaker } from './tasks.js';
import { clamp, dist2d, hypot, len, norm } from '../core/math.js';
import { attackDir, clampToPitch, clampWallX, getPlayer, setControlled, teamAttacking } from './players.js';
import { processSubs } from './squad.js';
import { deficit, LATE, styleOf } from './plan.js';
import { cornerSpots, keeperZone, cornerStart } from './ai.js';
import { CORNER_SET, cornerOn, cornerPoints } from './cornerset.js';
import { penaltyBox } from './actions.js';
import { beforeLineup, lineUpFree, startLineup } from './lineup.js';

// Elfmeterpunkt: im Kleinfeld näher dran als auf dem großen Platz.
export function penaltySpot(m, team) {
  const s = attackDir(m, team);
  return { x: s * (m.pitch.halfLength - (m.pitch.penaltyDistance ?? Math.min(9, m.pitch.halfLength * 0.38))), z: 0 };
}

const FREEZE = { kickoff: 0.8, freekick: 1.3, throwin: 1.0, corner: 1.3, goalkick: 1.0, penalty: 1.8 };
// Abstand der Gegner bei Freistoß und Ecke je Platz (vom Nutzer gewünscht, 2026-11-14). Quellen: IFAB Spielregeln Regel 13
// (9,15 m, Großfeld); 9er-Feld 6 m (SWFV, Spielformen D-Jugend 2024); 7er-Feld und Kleinfeld 5 m (Berliner FV, Kleinfeld
// Erwachsene); Halle 5 m (Futsal-Regeln, Regel 13). Hobbyplätze ohne Schiri: kein Regelabstand, die bisherigen 3,5 m (Spielwert).
const DISTANCE = 3.5;
export const FK_DISTANCE = { grossfeld: 9.15, sportplatz: 6, rasenplatz: 5, ascheplatz: 5, halle: 5 };
export const setPieceDistance = (pitch) => FK_DISTANCE[pitch.base ?? pitch.id] ?? DISTANCE;
// Ab drei Mann in der Mauer müssen Angreifer mindestens 1 m Abstand halten (IFAB Regel 13, seit 2019).
export const WALL_GAP = 1;
// Mauerzone: bis 30 m vor dem Tor auf dem Großfeld, auf kleineren Feldern entsprechend kürzer, mindestens 17 m (bisheriger
// Wert). Spielwert.
export const wallRange = (pitch) => Math.max(17, 30 * (pitch.halfLength / 52.5));

export function startSetPiece(m, { type, team, spot = { x: 0, z: 0 }, takerId = null }) {
  const { ball, pitch } = m;
  const s = attackDir(m, team);
  processSubs(m); // Wechsel nur bei Unterbrechungen
  const was = beforeLineup(m, type); // alle gehen an ihren Platz (lineup.js)

  if (type === 'kickoff') {
    for (const p of m.players) {
      p.pos.x = p.home.x;
      p.pos.z = p.home.z;
      p.facing = { x: attackDir(m, p.team), z: 0 };
      if (!was) p.state = 'normal'; // wer nach dem Jubel noch liegt, steht erst auf (lineup.js)
      if (!was) p.stateTimer = 0;
      p.complainNext = null;
      p.mood = null;
    }
  }

  // Der vorgesehene Schütze kann gerade ausgewechselt worden sein.
  const taker = (takerId && getPlayer(m, takerId)) || fixedTaker(m, type, team, spot) || pickTaker(m, type, team, spot);
  const toGoal = norm(s * pitch.halfLength - spot.x, -spot.z);

  ball.pos.x = spot.x;
  ball.pos.y = 0.11;
  ball.pos.z = spot.z;
  ball.vel.x = ball.vel.y = ball.vel.z = 0;
  ball.holder = null;
  ball.lastTouch = taker.id;
  m.lastTouchTeam = team;
  m.pendingSwitch = null;

  taker.state = 'normal';
  taker.decideTimer = 0;
  if (type === 'throwin' || type === 'goalkick') {
    // Ball in die Hand: Einwurf über den Kopf, Torwart wirft/schlägt ab.
    taker.pos.x = spot.x;
    taker.pos.z = spot.z;
    taker.facing = type === 'throwin' ? norm(s * 0.8, -Math.sign(spot.z)) : { x: s, z: 0 };
    taker.holdTimer = 0;
    ball.holder = taker.id;
  } else {
    const back = type === 'kickoff' ? 0.4 : 0.5;
    // Nicht hinter die Wand stellen, wenn der Freistoß direkt davor liegt.
    taker.pos.x = clamp(spot.x - toGoal.x * back, -pitch.wallX + 0.3, pitch.wallX - 0.3);
    taker.pos.z = spot.z - toGoal.z * back;
    taker.pos.x = clampWallX(pitch, taker.pos.x, taker.pos.z); // Halle: neben dem Tor steht die Bande auf der Torlinie
    taker.facing = toGoal;
  }
  taker.setPieceAction = type === 'corner' ? 'cross' : type === 'penalty' ? 'penalty' : null;
  if (type === 'penalty') clearBox(m, team, taker, spot);

  for (const p of m.players) {
    p.vel.x = p.vel.z = 0;
    p.pending = null;
    p.charging = false;
    p.charge = 0;
    if (p !== taker) p.setPieceAction = null;
    if (p.team === team || type === 'penalty') continue;
    const dx = p.pos.x - spot.x;
    const dz = p.pos.z - spot.z;
    const d = len(dx, dz);
    // Beim Abstoß müssen alle Gegner raus aus dem Strafraum.
    const keep = type === 'goalkick' ? keeperZone(pitch) : type === 'freekick' || type === 'corner' ? setPieceDistance(pitch) : DISTANCE;
    if (d < keep) {
      const n = d > 0.01 ? { x: dx / d, z: dz / d } : { x: -toGoal.x, z: -toGoal.z };
      const zMax = pitch.boundary === 'lines' ? pitch.halfWidth + 1 : pitch.halfWidth - 0.3;
      // Nicht nach draußen schieben (dort stehen Bänke und Zaun – ein Verteidiger landete beim Einwurf in der Trainerbank):
      // Läge der Platz neben dem Feld, auf der Feldseite gleich weit weg.
      let tz = spot.z + n.z * keep;
      if (Math.abs(tz) > pitch.halfWidth - 0.3 && Math.abs(spot.z - n.z * keep) < Math.abs(tz)) tz = spot.z - n.z * keep;
      p.pos.x = clamp(spot.x + n.x * keep, -pitch.wallX + 0.3, pitch.wallX - 0.3);
      p.pos.z = clamp(tz, -zMax, zMax);
      p.pos.x = clampWallX(pitch, p.pos.x, p.pos.z);
    }
  }

  if (team === m.humanTeam && taker.role !== 'gk') setControlled(m, taker.id);
  m.phase = 'setpiece';
  m.phaseTimer = FREEZE[type];
  m.setPiece = { type, team, takerId: taker.id, time: m.time, taken: false };
  m.offside = null;
  m.offsideNext = null;
  m.wallIds = type === 'freekick' ? buildWall(m, team, spot) : null;
  if (m.wallIds && taker.setPieceAction == null) taker.setPieceAction = 'freekick'; // KI-Varianten: ai.js freeKickChoice
  if (type === 'corner') lineUpCorner(m, team, taker);
  if (type === 'freekick') lineUpFree(m, team, taker, spot);
  startLineup(m, was);
  m.events.push({ type: 'setpiece', kind: type, team, playerId: taker.id });
}

// Einwurf: Solange der Werfer den Ball in den Händen hat, halten Gegner mindestens 2 m Abstand zur Stelle des Einwurfs
// (IFAB, Spielregeln Regel 15.1: „Alle Gegner müssen mindestens 2 m von der Stelle an der Seitenlinie entfernt stehen, an der
// der Einwurf ausgeführt wird“). Vorher liefen Gegner nach dem Wegschieben (DISTANCE) wieder direkt vor den Werfer, und viele
// Würfe prallten gleich zurück ins Aus (vom Nutzer gemeldet 2026-11-06; gemessen: 24–41 % der Würfe mit Gegner unter 2 m).
export const THROWIN_DISTANCE = 2;
export function keepOffThrower(m) {
  const sp = m.setPiece;
  if (sp?.type !== 'throwin' || sp.taken || m.ball.holder !== sp.takerId) return;
  const t = getPlayer(m, sp.takerId);
  if (!t) return;
  for (const p of m.players) {
    if (p.team === sp.team) continue;
    const dx = p.pos.x - t.pos.x;
    const dz = p.pos.z - t.pos.z;
    const d = len(dx, dz);
    if (d >= THROWIN_DISTANCE) continue;
    // Nach außen auf den Kreis schieben, zur Not ins Feld hinein; was nach innen läuft, bleibt stehen.
    const n = d > 0.01 ? { x: dx / d, z: dz / d } : { x: 0, z: -Math.sign(t.pos.z) || 1 };
    p.pos.x = t.pos.x + n.x * THROWIN_DISTANCE;
    p.pos.z = t.pos.z + n.z * THROWIN_DISTANCE;
    const inward = p.vel.x * n.x + p.vel.z * n.z;
    if (inward < 0) {
      p.vel.x -= inward * n.x;
      p.vel.z -= inward * n.z;
    }
  }
}

// Elfmeter: Alle raus aus dem Strafraum und hinter den Ball, der Torwart auf die Linie.
function clearBox(m, team, taker, spot) {
  const { pitch } = m;
  const s = attackDir(m, team);
  const goalX = s * pitch.halfLength;
  const box = penaltyBox(pitch); // beim Elfmeter alle außerhalb des Strafraums
  let k = 0;
  for (const p of m.players) {
    if (p === taker) continue;
    if (p.role === 'gk' && p.team !== team) {
      p.pos.x = goalX - s * 0.3;
      p.pos.z = 0;
      p.facing = { x: -s, z: 0 };
      continue;
    }
    if (p.role === 'gk') continue;
    const inBox = Math.abs(p.pos.x - goalX) <= box.depth + 1 && Math.abs(p.pos.z) <= box.halfWidth + 1;
    if (!inBox && dist2d(p.pos, spot) >= DISTANCE) continue;
    const row = Math.floor(k / 2);
    const side = k % 2 ? 1 : -1;
    p.pos.x = goalX - s * (box.depth + 1.5 + row * 1.2);
    p.pos.z = clamp(side * (box.halfWidth * 0.5 + row * 0.8), -pitch.halfWidth + 0.5, pitch.halfWidth - 0.5);
    p.facing = { x: s, z: 0 };
    k++;
  }
}

function pickTaker(m, type, team, spot) {
  const mates = m.players.filter((p) => p.team === team);
  if (type === 'goalkick') return mates.find((p) => p.role === 'gk');
  if (type === 'kickoff') return mates.find((p) => p.role === 'fwd') ?? mates[mates.length - 1];
  if (type === 'penalty') return [...mates].filter((p) => p.role !== 'gk' && p.state !== 'down').sort((a, b) => b.attrs.shooting + b.attrs.technique * 0.5 - (a.attrs.shooting + a.attrs.technique * 0.5))[0] ?? mates[0];
  let best = null;
  let bestD = Infinity;
  for (const p of mates) {
    if (p.role === 'gk') continue;
    const d = dist2d(p.pos, spot);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// Ball im Aus: Seitenaus → Einwurf, Toraus → Ecke oder Abstoß.
export function restartFromOut(m, ev) {
  const { pitch } = m;
  // Gestreifter Schuss (actions.js GRAZE): Zuletzt war der Verteidiger dran.
  const lastTeam = m.grazed && m.ball.lastAction === 'shoot' && m.grazed.shot === m.shotTime ? m.grazed.team : m.lastTouchTeam ?? 0;
  const other = 1 - lastTeam;
  if (ev.line === 'side') {
    const spot = { x: clamp(ev.x, -pitch.halfLength + 0.5, pitch.halfLength - 0.5), z: Math.sign(ev.z) * pitch.halfWidth };
    startSetPiece(m, { type: 'throwin', team: other, spot });
    m.events.push({ type: 'out', restart: 'throwin', team: other });
    return;
  }
  const defending = 1 - teamAttacking(m, Math.sign(ev.x));
  const attacking = 1 - defending;
  const sx = Math.sign(ev.x);
  if (lastTeam === defending) {
    const spot = { x: sx * (pitch.halfLength - 0.3), z: Math.sign(ev.z || 1) * (pitch.halfWidth - 0.3) };
    startSetPiece(m, { type: 'corner', team: attacking, spot });
    m.events.push({ type: 'out', restart: 'corner', team: attacking });
  } else {
    const spot = { x: sx * (pitch.halfLength - 1.5), z: 0 };
    startSetPiece(m, { type: 'goalkick', team: defending, spot });
    m.events.push({ type: 'out', restart: 'goalkick', team: defending });
  }
}

// Parkplatzregel: Wer den Ball gegen ein Auto drischt, gibt ihn ab.
export function carRule(m, ev) {
  if (m.lastTouchTeam === null) return false;
  const team = 1 - m.lastTouchTeam;
  const spot = clampToPitch(m.pitch, ev.x, ev.z - Math.sign(ev.z) * 1.0, 1.0);
  m.events.push({ type: 'car', team, playerId: m.ball.lastTouch });
  startSetPiece(m, { type: 'freekick', team, spot });
  return true;
}

// Direkter Freistoß in Tornähe: Die Verteidiger stellen eine Mauer auf Abstand –
// zwei Mann, auf dem großen Feld drei. Sie bleibt stehen, bis der Ball gespielt ist.
function buildWall(m, team, spot) {
  const { pitch } = m;
  const defending = 1 - team;
  const goalX = attackDir(m, team) * pitch.halfLength;
  const dGoal = hypot(goalX - spot.x, spot.z);
  const dist = setPieceDistance(pitch);
  if (dGoal > wallRange(pitch) || dGoal < dist + 1.5 || pitch.format < 5) return null; // im Hinterhof stellt keiner eine Mauer
  const size = pitch.format >= 11 ? 4 : pitch.format >= 7 ? 3 : 2;
  const dir = norm(goalX - spot.x, -spot.z);
  const side = { x: -dir.z, z: dir.x };
  const centre = { x: spot.x + dir.x * dist, z: spot.z + dir.z * dist };
  const men = m.players
    .filter((p) => p.team === defending && p.role !== 'gk' && p.state === 'normal')
    .sort((a, b) => dist2d(a.pos, centre) - dist2d(b.pos, centre))
    .slice(0, size);
  men.forEach((p, i) => {
    const off = (i - (men.length - 1) / 2) * 0.6;
    const zMax = pitch.boundary === 'lines' ? pitch.halfWidth + 1 : pitch.halfWidth - 0.3;
    p.pos.x = clamp(centre.x + side.x * off, -pitch.wallX + 0.3, pitch.wallX - 0.3);
    p.pos.z = clamp(centre.z + side.z * off, -zMax, zMax);
    p.pos.x = clampWallX(pitch, p.pos.x, p.pos.z);
    p.vel.x = p.vel.z = 0;
    p.facing = { x: -dir.x, z: -dir.z };
  });
  if (men.length >= 3) keepOffWall(m, team, men);
  return men.map((p) => p.id);
}

// 1-m-Regel: Angreifer, die zu nah an der Mauer stehen, rücken zur Seite (weg von der Mauermitte).
function keepOffWall(m, team, men) {
  for (const p of m.players) {
    if (p.team !== team || p.id === m.setPiece?.takerId || p.role === 'gk') continue;
    for (const w of men) {
      const dx = p.pos.x - w.pos.x;
      const dz = p.pos.z - w.pos.z;
      const d = len(dx, dz);
      if (d >= WALL_GAP) continue;
      const n = d > 0.01 ? { x: dx / d, z: dz / d } : { x: 0, z: 1 };
      p.pos.x = w.pos.x + n.x * WALL_GAP;
      p.pos.z = w.pos.z + n.z * WALL_GAP;
    }
  }
}

// Ecke: Die Mannschaften stehen im Strafraum, bevor getreten wird. Die Pause vor dem Standard ist kurz (1,3 s) und
// eingefroren, und von der Mittellinie kommt keiner rechtzeitig an – gemessen mit dem Ecken-Messskript: bei den meisten
// Ecken stand kein Mitspieler im Strafraum (Großfeld: Flanke im Schnitt 44 m vom Tor beim ersten Kontakt). Wie bei der
// Mauer (buildWall) werden die Spieler deshalb hingestellt. Anzahl der Angreifer gewählt, nicht gemessen: 7er 2, 9er 2,
// Großfeld 3 (im Profifußball stehen rund vier bis sechs Angreifer im Strafraum); jedem steht ein Verteidiger gegenüber.
export const CORNER_ATTACKERS = { 5: 1, 7: 2, 9: 2, 11: 3 };
// Letzte Minute, ein Tor hinten: Der Torwart geht bei der Ecke mit nach vorn (plan.js LATE.gkUp). Nicht, wenn der Mensch den
// Torwart steuern könnte (nur Trainer- oder Zuschauermodus bzw. KI-Mannschaft). Er stellt sich an die Elfmeterpunkt-Höhe und läuft
// zurück, sobald der Ball weg ist (ai.js keeperIntent, p.upFront).
function keeperUp(m, team) {
  if (!LATE.on || deficit(m, team) !== 1 || m.extra || m.time < m.duration * (1 - LATE.gkUp)) return;
  if (m.humanTeam === team && !m.manager) return;
  const gk = m.players.find((p) => p.team === team && p.role === 'gk' && p.state === 'normal');
  if (!gk) return;
  const s = attackDir(m, team);
  gk.pos.x = penaltySpot(m, team).x + s * 1.5;
  gk.pos.z = m.rng.range(-1, 1);
  gk.vel.x = gk.vel.z = 0;
  gk.facing = { x: s, z: 0 };
  gk.upFront = { until: null };
  m.events.push({ type: 'keeper_up', team, playerId: gk.id });
}

function lineUpCorner(m, team, taker) {
  keeperUp(m, team);
  const { pitch } = m;
  const real = cornerOn(m, 'place');
  const n = real ? CORNER_SET.runs.length : CORNER_ATTACKERS[pitch.format] ?? 0;
  if (!n) return;
  const s = attackDir(m, team);
  const spots = cornerSpots(m, team);
  const dropping = styleOf(m, team).fwdDrop >= 0.4; // „Stürmer lässt sich fallen“: Der Befehl gilt auch bei Ecken
  const free = (p) => p.state === 'normal' && p.role !== 'gk' && p.id !== taker.id;
  // Die Angreifer: wer schon am weitesten vorn steht, aber keine Abwehrspieler.
  // Ecke wie echt (cornerset.js): die kopfballstärksten Verteidiger gehen mit nach vorn.
  const backs = real ? m.players.filter((p) => p.team === team && free(p) && p.role === 'def').sort((a, b) => b.attrs.heading - a.attrs.heading).slice(0, CORNER_SET.backs) : [];
  const attackers = backs.concat(m.players
    .filter((p) => p.team === team && free(p) && p.role !== 'def' && !(dropping && p.role === 'fwd'))
    .sort((a, b) => b.pos.x * s - a.pos.x * s)
    .slice(0, n - backs.length));
  if (real) m.setPiece.runs = attackers.map((p) => p.id);
  const zMax = pitch.boundary === 'lines' ? pitch.halfWidth - 0.5 : pitch.halfWidth - 0.3;
  const placed = [];
  attackers.forEach((p, i) => {
    const sp = cornerStart(m, team, spots[i]); // wartet vor dem Platz und läuft mit der Ausführung ein (ai.js CORNER_RUN)
    p.pos.x = clamp(sp.x + m.rng.range(-0.15, 0.15), -pitch.wallX + 0.3, pitch.wallX - 0.3);
    p.pos.z = clamp(sp.z + m.rng.range(-0.15, 0.15), -zMax, zMax);
    p.pos.x = clampWallX(pitch, p.pos.x, p.pos.z);
    p.facing = { x: -s, z: 0 };
    placed.push({ pos: { x: spots[i].x, z: spots[i].z } }); // die Deckung steht in der Zone, in die er einläuft
  });
  // Die Verteidiger: der nächste Gegenspieler stellt sich einen Meter torseitig in die Zone, in die der Angreifer einläuft.
  const taken = new Set();
  // Ein Verteidiger mehr als Angreifer: er sichert den ersten Pfosten (Raumdeckung), wie es die Abwehr bei Ecken tut.
  const spots2 = real ? placed : placed.concat([{ pos: { x: spots[0].x, z: spots[0].z } }]);
  for (const a of spots2) {
    const d = m.players
      .filter((p) => p.team !== team && free(p) && !taken.has(p.id))
      .sort((x, y) => dist2d(x.pos, a.pos) - dist2d(y.pos, a.pos))[0];
    if (!d) break;
    taken.add(d.id);
    d.pos.x = clamp(a.pos.x + s * 1.0, -pitch.wallX + 0.3, pitch.wallX - 0.3);
    d.pos.z = clamp(a.pos.z + Math.sign(-a.pos.z || 1) * 0.3, -zMax, zMax);
    d.pos.x = clampWallX(pitch, d.pos.x, d.pos.z);
    d.facing = { x: -s, z: 0 };
  }
  // Raumdecker vor dem Tor (cornerset.js): die nächsten freien Verteidiger, sie merken sich ihren Platz bis zum ersten Kontakt.
  if (real) for (const z of cornerPoints(m, team, Math.sign(m.ball.pos.z) || 1, CORNER_SET.zones)) {
    const d = m.players.filter((p) => p.team !== team && free(p) && !taken.has(p.id)).sort((x, y) => dist2d(x.pos, z) - dist2d(y.pos, z))[0];
    if (!d) break;
    taken.add(d.id);
    Object.assign(d.pos, z);
    d.facing = { x: -s, z: 0 };
    (m.setPiece.zones ??= []).push({ id: d.id, ...z });
  }
}
