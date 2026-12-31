import { DRILL } from './drilled.js';
import { styleOf } from './plan.js';
import { SHOT_AIM, aimFactor, aimSlope } from './shotaim.js';
import { POSSESS } from './possess.js';
import { boxOut } from './boxplay.js';
import { headShot } from './headshot.js';
import { BUILD_SAFE } from './buildsafe.js';
import { HUMAN, isShaken } from './nerves.js';
import { roughness } from './ground.js';
import { cap1, contest, errScale, over, soft, sure, tilt, vs } from './skill.js';
// Bewegung und Ballkontakte: Laufen, Schuss, Pass, Kopfball, Torwart, Dribbling.
import { clamp, dist2d, hypot, len, norm, rotate } from '../core/math.js';
import { hasTrait } from '../data/traits.js';
import { BALL_AIR, BALL_RADIUS, ballSpeed, boardRoute, curlAim, lobFor, loftFor, rollSpeedFor, shotFor } from './ball.js';
import { attackDir, clampWallX, distToSegment, setControlled, wallPush } from './players.js';
import { FIRST_TOUCH, touchFail } from './firsttouch.js';
import { FOOT, footFor, footFx, kickAngle, passSurface, shotSurface, spinSign } from './footwork.js';
import { aiSkill, keeperReaction, LONG_THROW, FREE_KICK } from './ai.js';

// Bonus für den freien Mann außen bei der Passwahl der KI (Stellschraube, gemessen mit scripts/orders-audit.mjs).
export const WIDE_OPEN = 0.55;
import { knockSpeed } from './knocks.js';
import { OFFSIDE_LAW, judgeKick, markOffside } from './offside.js';
import { clutchAim } from './bonus.js';
import { FIGHTER, LUNG, SPRINT, hasProfile, pressCrowd, pressureChaos } from './profiles.js';
import { fooled, tryTrick } from './tricks.js';
import { PINGPONG, STRENGTH_FX, strengthOf } from './strength.js';
import { headerDuelFoul } from './fouls.js';
import { PITCHES, STAMINA_DRAIN, STAMINA_FIT } from './pitch.js';
import { secondWind } from './mentality.js';
import { chaseDrain } from './comeback.js';
import { tiredLag } from './tiredshape.js';
import { mfatRead } from './mentalfatigue.js';
import { setPieceDistance } from './setpieces.js';
import { MIND, MIND_FX, mindWeak } from './mind.js';
import { opponentNear, topSpeed } from './context.js';
import { choosePassTarget } from './options.js';
import { perceptionFor } from './perception.js';
import { TAKE, mustTurn } from './takeball.js';
import { CORNER_SET, cornerOn, cornerPoints } from './cornerset.js';
import { CONTACT, bump, staggers, steer } from './contact.js';
import { KEEP, goalChance, keepOn, noteKeeper } from './keepreal.js';
import { walkObstacles } from './shelter.js';

export const REACH = 0.75;

// Trägheit (Punkt 22). acc – Antritt aus dem Stand (m/s²), fällt linear bis 0 bei Spitzentempo (Kraft-Geschwindigkeits-Profil
// nach Samozino; Startkraft F0 bei Nachwuchs-Nationalspielern 6,0–6,7 N/kg, PubMed 33331801); accMin – Rest, damit Traben
// nicht ewig dauert (Spielwert). brake – Bremsen bis −6 … −9 m/s² (Harper et al. 2019, Sports Med 49), oberes Ende: mit 8 liefen
// Empfänger über den Treffpunkt (Großfeld 60 Spiele: Pässe angekommen 65,1 % → 67,1 % mit 9). latTop – Kurvenlauf im
// Vollsprint: 10 % langsamer im 17-m-Radius (Diaz et al. 2024, J Exp Biol; PMC11093109), 9 m/s → v²/r ≈ 4,7 m/s² (hergeleitet);
// latLow – enge Haken aus dem Traben (Spielwert). turnLow/turnTop – Körperdrehung (rad/s) im Stand/im Lauf (Spielwerte).
export const INERTIA = { on: true, acc: 6.5, accMin: 1.5, brake: 9, latLow: 9, latTop: 4.7, turnLow: 14, turnTop: 6 };
// Torwart-Antritt (KEEPER_STEP). Diagnose 2026-12-09: Seit der Trägheit (INERTIA, Commit 9508215) beschleunigt der Torwart wie ein
// Feldspieler; Parkplatz, 120 Spiele, an jenem Commit mit/ohne Trägheit: Fauststöße 1,08/1,50 je Spiel, hohe Bälle gefangen
// 0,42/0,58, Paraden 4,4/5,4. Mit Schalter: Im eigenen Torraum (keeperBox, 1 m Rand) gilt für ihn Antritt acc (m/s², statt
// INERTIA.acc) – ein Torwart steht in der Grundstellung und stößt sich ab. acc ist ein Spielwert. Aus = wie vorher (bitgleich).
// Gemessen (Parkplatz, 120 Spiele, heute): Fauststöße 1,04 → 1,26 (acc 9) → 1,36 (acc 12), Paraden 5,4 → 6,0, Tore 2,07 → 2,16.
// Schnellere Körperdrehung (×2) ohne Wirkung (1,03), daher nicht eingebaut. Breit (qa-fis, 550 Spiele je Format): Großfeld-Tore
// Stil ausgewogen 1,13 → 0,83, 9er Technik 3,50 → 2,58, 5er/7er eher mehr Tore – bleibt aus (Nutzerentscheid 2026-12-09).
export const KEEPER_STEP = { on: false, acc: 12 };
// Antritt je Spieler (FIS 2.0 Folgeauftrag 4, Nutzerentscheid 2026-12-13 „Beides, je einzeln“). Schalter ACCEL, aus = wie vorher.
// Bisher beschleunigt jeder Feldspieler mit INERTIA.acc (6,5 m/s²); nur das Spitzentempo hängt an Tempo. Mit Schalter:
// acc · (1 + k · (Tempo − mid)), mid = Median Tempo im Spielerpool (0,38, gemessen über 960 erzeugte Spieler; 10./90. Perzentil
// 0,23/0,57 → etwa 5,5/7,7 m/s² bei k 1). Spanne angelehnt an Startkraft 6,0–6,7 N/kg (PubMed 33331801), bei Amateuren breiter
// angenommen (Spielwert k).
// Gemessen (40 Spiele je Format): frei anspielbar im Entscheidungsmoment −0,07 bis +0,04; eingeschaltet als Einzelwert (schnelle
// Spieler spritziger, Nutzerentscheid 2026-12-13), Mannschaftswerte siehe offball.js.
export const ACCEL = { on: true, k: 1, mid: 0.38 };
const inOwnBox = (m, p) => {
  const kb = keeperBox(m.pitch), gx = -attackDir(m, p.team) * m.pitch.halfLength;
  return Math.abs(p.pos.x - gx) < kb.depth + 1 && Math.abs(p.pos.z) < kb.halfWidth + 1;
};

export function movePlayer(m, p, intent, dt, leaders) {
  const { pitch } = m;
  const mv = intent.move;
  const mag = Math.min(1, len(mv.x, mv.z));
  const moving = mag > 0.1;
  const sprint = intent.sprint && moving && p.stamina > 0.05;

  // Tempo: Sprint = (4,6 + 2,6·Pace)·1,28 ≈ 7,1–9,2 m/s; gemessen (scripts/bigpitch-audit.mjs, 100 Spiele je Platz) liegt der Spitzenwert je Spieler
  // und Spiel im Mittel bei 7,1 m/s (p90 7,8). Real: Sprinttest 30 m, Amateure ≈ 29,7 km/h = 8,3 m/s, Profis 31,2 km/h = 8,7 m/s (österreichische
  // Studie, lida.sport-iat.de/dfb/Record/4080853); Spitzentempo im Spiel Profis ≈ 32,9 km/h = 9,1 m/s (Biol. Sport 2024, PMC11694206). Das Tempo
  // gilt auf allen Plätzen gleich und wurde nicht verändert; mittleres Tempo im Spiel 3,3 m/s ist höher als real (≈ 1,9 m/s einschließlich Stehen).
  let maxSpeed = topSpeed(p) * (0.72 + 0.28 * p.stamina);
  if (sprint) maxSpeed *= 1.28 * (SPRINT.on && hasProfile(p, 'sprinter') ? 1 + SPRINT.burst : 1); // Sprinter (profiles.js SPRINT.burst)
  if (p.shielding) maxSpeed *= 0.55; // Körper zwischen Gegner und Ball
  if (p.heldUntil > m.time) maxSpeed *= p.heldFactor ?? STRENGTH_FX.heldBase; // wird am Trikot festgehalten (Körper des Halters/Gehaltenen: holding.js)
  if (p.holdingId != null) maxSpeed *= 0.7;
  if (fooled(m, p)) maxSpeed *= 0.35; // ausgetrickst: steht kurz falsch
  if (p.injury) maxSpeed *= 1 - 0.03 * p.injury.severity * (hasTrait(p, 'hart_im_nehmen') ? 0.3 : 1);
  maxSpeed *= knockSpeed(p); // angeschlagen humpelt man

  const speed = len(p.vel.x, p.vel.z);
  let drain = sprint ? 0.02 : speed > 2 ? 0.0012 : -0.008;
  if (drain > 0) {
    drain *= STAMINA.drain * (STAMINA_DRAIN[m.pitch.base ?? m.pitch.id] ?? 1);
    if (STAMINA_FIT.on) drain *= STAMINA_FIT.k[m.pitch.base ?? m.pitch.id] ?? 1; // Nacheichung (pitch.js STAMINA_FIT)
    drain *= (1.3 - 0.6 * p.attrs.stamina) * (m.pitch.heat ?? 1) * (m.pitch.heavy ?? 1); // Hitze und tiefer Boden kosten Kraft
    if (hasTrait(p, 'pferdelunge')) drain *= 0.5;
    if (hasTrait(p, 'raucher')) drain *= 1.3;
    if (LUNG.drain !== 1 && hasProfile(p, 'laufwunder')) drain *= LUNG.drain; // Laufwunder ermüdet langsamer (profiles.js LUNG.drain)
    if (p.injury) drain *= 1 + 0.1 * p.injury.severity;
    drain *= styleOf(m, p.team).tire ?? 1; // Pressing kostet Puste
    drain *= 1 + SHORT_HANDED.drain * shortHanded(m, p.team); // Unterzahl: mehr Raum je Spieler
    // Kurze Spiele: Die Kraft reicht trotzdem nur für ein Spiel – sonst wird nie jemand müde.
    drain *= shortGame(m);
    drain *= chaseDrain(m, p); // Aufholjagd (comeback.js, Schalter COMEBACK)
    if (STAMINA_CURVE.on) drain *= STAMINA_CURVE.k + (1 - STAMINA_CURVE.k) * (1 - p.stamina); // Kraftverlauf (STAMINA_CURVE)
    if (leaders.some((l) => l !== p && l.team === p.team && dist2d(l.pos, p.pos) < 8)) drain *= 0.85;
  }
  p.stamina = clamp(p.stamina - drain * dt, 0, 1);
  if (hasProfile(p, 'zweiteluft')) secondWind(m, p); // einmal je Spiel spät Kraft zurück (mentality.js)

  const dir = moving ? norm(mv.x, mv.z) : { x: 0, z: 0 };
  const { x: tvx, z: tvz } = steer(m, p, dir.x * maxSpeed * mag, dir.z * maxSpeed * mag); // Abstand zu anderen (contact.js)
  let dvx = tvx - p.vel.x;
  let dvz = tvz - p.vel.z;
  const dv = len(dvx, dvz);
  const kStep = KEEPER_STEP.on && p.role === 'gk' && inOwnBox(m, p);
  const trip = staggers(m, p) ? CONTACT.slow : 1; // aus dem Tritt nach einem Zusammenstoß (contact.js)
  const acc = trip * (kStep ? KEEPER_STEP.acc : ACCEL.on && p.role !== 'gk' ? INERTIA.acc * Math.max(0.5, 1 + ACCEL.k * ((p.attrs.pace ?? ACCEL.mid) - ACCEL.mid)) : INERTIA.acc);
  if (INERTIA.on) {
    // Trägheit (Gameplay 2.0, Punkt 22): Antritt, Bremsen und Kurvenlauf getrennt begrenzt – wer schnell ist, muss
    // erst abbremsen, bevor er scharf abbiegt.
    const vTop = topSpeed(p) * 1.28;
    const r = Math.min(1, speed / vTop);
    if (speed > 0.3) {
      const ux = p.vel.x / speed, uz = p.vel.z / speed;
      let al = dvx * ux + dvz * uz;
      let lx = dvx - al * ux, lz = dvz - al * uz;
      al = al > 0 ? Math.min(al, Math.max(INERTIA.accMin, acc * (1 - r)) * dt) : Math.max(al, -INERTIA.brake * dt);
      const lat = len(lx, lz), latMax = (INERTIA.latLow + (INERTIA.latTop - INERTIA.latLow) * r) * dt;
      if (lat > latMax) { lx *= latMax / lat; lz *= latMax / lat; }
      dvx = al * ux + lx;
      dvz = al * uz + lz;
    } else {
      const lim = (moving ? acc : INERTIA.brake) * dt;
      if (dv > lim) { dvx *= lim / dv; dvz *= lim / dv; }
    }
  } else {
    const maxDv = (moving ? 18 : 12) * dt;
    if (dv > maxDv) {
      dvx *= maxDv / dv;
      dvz *= maxDv / dv;
    }
  }
  p.vel.x += dvx;
  p.vel.z += dvz;
  clampPlayer(pitch, p, p.pos.x + p.vel.x * dt, p.pos.z + p.vel.z * dt);

  if (moving && m.ball.holder !== p.id) {
    if (INERTIA.on) {
      // Der Körper dreht mit begrenztem Tempo zum neuen Ziel, im Lauf langsamer als im Stand (kein Umspringen mehr).
      // In Laufrichtung statt zum Ziel zu schauen, kostete Doppelpässe und das Halten mit dem Rücken zum Tor.
      const v = len(p.vel.x, p.vel.z);
      const want = dir;
      const a0 = Math.atan2(p.facing.x, p.facing.z), a1 = Math.atan2(want.x, want.z);
      const d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
      const step = (INERTIA.turnLow + (INERTIA.turnTop - INERTIA.turnLow) * Math.min(1, v / 8)) * dt;
      const a = a0 + clamp(d, -step, step);
      p.facing = { x: Math.sin(a), z: Math.cos(a) };
    } else p.facing = dir;
  }
}

// Rechteck um die Platzmitte (|x| < a, |z| < b), das kein Hindernis berührt – einmal je Hindernisliste (fest je Platz). Ein Hindernis
// liegt außerhalb, wenn es in x ganz jenseits von a oder in z ganz jenseits von b liegt; sonst wird die Seite gekürzt, die weniger kostet.
const OBS_FREE = new WeakMap();
function freeBox(pitch, obs) {
  let a = pitch.halfLength + 5, b = pitch.halfWidth + 5;
  for (const r of obs) {
    const gx = Math.max(r.x0, -r.x1), gz = Math.max(r.z0, -r.z1);
    if (gx >= a || gz >= b) continue;
    if (gx <= 0 && gz <= 0) a = b = 0;
    else if (gz > 0 && (gx <= 0 || gz / b >= gx / a)) b = gz;
    else a = gx;
  }
  const fb = { a, b };
  OBS_FREE.set(obs, fb);
  return fb;
}

export function clampPlayer(pitch, p, x, z) {
  const zMax = pitch.boundary === 'lines' ? pitch.halfWidth + 1.2 : pitch.halfWidth - 0.3;
  p.pos.x = clampWallX(pitch, x, z);
  p.pos.z = clamp(z, -zMax, zMax);
  // Nicht in Hindernissen stehen (Jackenhaufen an den Pfosten, Getränkekisten, Trainerbänke – shelter.js): Wer hineinläuft, wird an die
  // nächste Kante geschoben. Vorher stand auf dem Parkplatz in 0,18 % der Bilder ein Spieler im Jackenhaufen, auf dem Großfeld in der
  // Trainerbank (2026-12-08, 6 Spiele je Platz).
  const obs = walkObstacles(pitch);
  const fb = OBS_FREE.get(obs) ?? freeBox(pitch, obs);
  if (Math.abs(p.pos.x) < fb.a && Math.abs(p.pos.z) < fb.b) return; // innen: in keinem Hindernis (nur schneller, gleiches Ergebnis)
  for (const r of obs) {
    const { x: px, z: pz } = p.pos;
    if (px <= r.x0 || px >= r.x1 || pz <= r.z0 || pz >= r.z1) continue;
    const dx0 = px - r.x0, dx1 = r.x1 - px, dz0 = pz - r.z0, dz1 = r.z1 - pz;
    const mn = Math.min(dx0, dx1, dz0, dz1);
    if (mn === dx0) p.pos.x = r.x0; else if (mn === dx1) p.pos.x = r.x1; else if (mn === dz0) p.pos.z = r.z0; else p.pos.z = r.z1;
  }
}

export function separatePlayers(m) {
  const ps = m.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i].pos;
      const b = ps[j].pos;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      // Schneller Vorabtest ohne Wurzel (großzügig, damit genau dieselben Paare wie vorher geschoben werden).
      if (dx > 0.56 || dx < -0.56 || dx * dx + dz * dz > 0.31) continue;
      const d = len(dx, dz);
      if (d > 0 && d < 0.55) {
        const push = (0.55 - d) / 2;
        a.x -= (dx / d) * push;
        a.z -= (dz / d) * push;
        b.x += (dx / d) * push;
        b.z += (dz / d) * push;
        bump(m, ps[i], ps[j], dx / d, dz / d);
      }
    }
  }
  // Wegschieben darf niemanden durch die Wand drücken.
  for (const p of ps) clampPlayer(m.pitch, p, p.pos.x, p.pos.z);
}

// Hallencup (pitch.flatPlay): Hohe Pässe, Flanken und Abschläge werden zu Bodenpässen (Flanke: flache Hereingabe).
export function flatten(pitch, a) {
  if (!pitch.flatPlay || !a?.lofted) return a;
  return { ...a, lofted: undefined, driven: undefined, ...(a.lofted === 'cross' ? { low: true } : null) };
}

export function tryExecute(m, p) {
  const { ball } = m;
  const a = flatten(m.pitch, p.pending);
  const holds = ball.holder === p.id;
  if (p.state !== 'normal') return;
  // Ausholen vor der Flanke (ai.js BOX_ATTACK, timedCross): erst danach wird geschlagen – die Läufer starten in der Zeit.
  if (a?.windupUntil != null && m.time < a.windupUntil) return;
  if (!holds) {
    // Die kurze Sperre nach einer Dribbel-Berührung gilt nicht für einen gewollten
    // Schuss oder Pass – sonst verfällt die Aktion, bevor sie ausgeführt wird.
    // Auch die KI: Ein beschlossener Schuss geht aus dem Dribbling heraus sofort.
    const ownDribble = (p.id === m.controlledId || a?.type === 'shoot' || (POSSESS.on && POSSESS.exec && a?.type === 'pass')) && ball.lastTouch === p.id && ball.lastAction === 'dribble';
    if (ball.holder || (p.kickCooldown > 0 && !ownDribble) || fooled(m, p)) return;
    // Der gesteuerte Spieler kommt etwas weiter an den Ball – Taste gedrückt, Ball gespielt.
    if (dist2d(p.pos, ball.pos) > (p.id === m.controlledId ? REACH * 1.3 : REACH) || ball.pos.y > 1.1) return;
    if (shielded(m, p)) {
      p.pending = null;
      return;
    }
  }
  if (a.turning) {
    const t = m.players.find((q) => q.id === a.targetId);
    if (t && mustTurn(m, p, t)) return void (p.holdUp = m.time);
  }
  p.pending = null;
  p.setPieceAction = null;
  const restart = m.setPiece && m.setPiece.takerId === p.id && !m.setPiece.taken ? m.setPiece.type : null; // für die Abseitsregel
  if (m.setPiece && m.setPiece.takerId === p.id && !m.setPiece.taken) (m.setPiece.taken = true), (m.setPiece.takenAt = m.time);
  p.kickCooldown = 0.35;
  p.kickAnim = 0.3;
  const fatigue = 1 - p.stamina;

  if (holds) {
    ball.holder = null;
    p.catchCooldown = 0.3;
    // lofted: Abschlag aus der Hand (Drop-Kick) – sonst wirft er (nur für die Darstellung).
    if (p.role === 'gk') m.keeperRelease = { id: p.id, team: p.team, time: m.time, lofted: !!a.lofted };
  } else {
    // Luftloch – gehört in der Kreisklasse dazu.
    const whiff = (0.05 * (1 - cap1(vs(m, p, 'technique'))) + 0.04 * STAMINA.skill * fatigue) * (hasTrait(p, 'ballsicher') ? 0.5 : 1) * (hasTrait(p, 'ex_profi') ? 0.3 : 1) * (p.id === m.controlledId ? 0.5 : 1);
    if (!a.placed && m.rng.chance(whiff)) {
      m.events.push({ type: 'whiff', playerId: p.id });
      return;
    }
  }

  if (a.type === 'shoot' && !holds) shoot(m, p, a, fatigue);
  else if (pass(m, p, a, fatigue, holds) === false) {
    p.kickCooldown = 0;
    p.kickAnim = 0;
    return;
  }
  ball.lastAction = a.type === 'shoot' && !holds ? 'shoot' : 'pass';
  ball.lastTouch = p.id;
  m.lastTouchTeam = p.team;
  if (ball.lastAction === 'pass' && !holds && !restart && boxOut(m, p, 'clear')) m.pass = null; // ins Toraus geklärt (boxplay.js)
  if (OFFSIDE_LAW.on) judgeKick(m, p, restart, ball.lastAction);
  else if (ball.lastAction === 'pass') markOffside(m, p, restart);
  else m.offside = null;
}

function shoot(m, p, a, fatigue) {
  const { ball, rng } = m;
  const hammer = hasTrait(p, 'hammer');
  let dir = a.target ? norm(a.target.x - p.pos.x, a.target.z - p.pos.z) : { ...p.facing };
  // Zielhilfe für den Menschen: Wer grob aufs Tor zielt, wird in den Rahmen gezogen –
  // die Ecke bestimmt er weiter selbst über die Laufrichtung.
  if (!a.target && p.id === m.controlledId) dir = aimAssist(m, p, dir);
  const flat = m.pitch.flatPlay;
  // Halle: Abpraller über die Bande, wenn ein Gegner den direkten Schuss zustellt (nur KI, nur mit Ziel).
  const board = a.target && !a.placed ? boardChoice(m, p, a.target, true) : null;
  if (board) dir = norm(board.aim.x - p.pos.x, board.aim.z - p.pos.z);
  const power = clamp(a.power ?? 0.5, 0.1, 1);
  // Fuß und Fläche (footwork.js): Notiz für die Darstellung, mit Schalter FOOT auch für Drehrichtung, Tempo und Streuung.
  p.kickSide = footFor(p, ball);
  p.kickSurf = shotSurface({ power, d: Math.hypot(attackDir(m, p.team) * m.pitch.halfLength - p.pos.x, p.pos.z), near: nearestFoe(m, p), over: !!(a.overWall && a.target), placed: !!a.placed });
  // Streuung: Technik, Müdigkeit, Wucht. Die KI streut etwas mehr als der Mensch,
  // der selbst zielt – sonst treffen Amateure wie Profis.
  const sigma = (0.025 + aimSlope() * (1 - cap1(vs(m, p, 'shooting')))) /* Streuung je Wertpunkt: shotaim.js SHOT_AIM.slope */ * errScale(vs(m, p, 'shooting')) + 0.08 * STAMINA.skill * fatigue + 0.05 * power + (hammer ? 0.03 : 0) + (p.id === m.controlledId ? 0 : 0.005 + (aiSkill(m, p) < 1 ? 0.05 : aiSkill(m, p) > 1 ? -0.015 : 0));
  let sigmaAll = SHOT_AIM.on ? sigma * aimFactor(m, p) : sigma; // Schusswert skaliert die ganze Streuung (shotaim.js SHOT_AIM.factor)
  if (FAR_SHOT.on && FAR_SHOT.acc && !a.placed) sigmaAll *= 1 + FAR_SHOT.acc * farBeyond(m, Math.hypot(attackDir(m, p.team) * m.pitch.halfLength - p.pos.x, p.pos.z)); // Fernschuss streut mehr
  sigmaAll *= footFx('aim', p.kickSurf, m.pitch);
  if (keepOn(m, 'judge') && !a.placed) sigmaAll *= KEEP.miss;
  // Elfmeter: in Ruhe platziert, ohne Gegner am Fuß – deutlich weniger Streuung.
  // Ebene 3: Wer bedrängt abzieht, streut mehr – nervöse Spieler noch mehr.
  // Direktabnahme und Schuss aus der Drehung sind schwerer zu platzieren.
  dir = rotate(dir, rng.gauss() * sigmaAll * (isShaken(m, p) ? HUMAN.shakenAim : 1) * (a.placed ? 0.35 : pressureChaos(m, p)) * (a.first ? 1.2 : 1) * (a.turn ? 1.25 : 1) * (flat?.aimBoost ?? 1) * clutchAim(m, p));
  let speed = (8 + 18 * power) * (0.85 + 0.15 * soft(p.attrs.shooting)) * (hammer ? 1.15 : 1) * (flat?.shotBoost ?? 1) * footFx('speed', p.kickSurf, m.pitch);
  let vy = 0.8 + 5 * power * power + Math.abs(rng.gauss()) * 1.2 * (1 - cap1(vs(m, p, 'shooting'))) * power;
  const lob = a.overWall && a.target ? overWall(m, p, a.target) : null;
  if (lob) ({ speed, vy } = lob);
  let spin = null;
  let flutter = null;
  // Höhe vor dem Tor wie ohne Luftwiderstand (ball.js shotFor) – nicht beim Bogen über die Mauer (der ist schon ausgeglichen).
  if (BALL_AIR.on && !lob) {
    const goalD = Math.abs(attackDir(m, p.team) * m.pitch.halfLength - p.pos.x) / Math.max(0.2, Math.abs(dir.x));
    vy = shotFor(Math.min(Math.max(1, goalD - SHOT_MATCH_BEFORE), 40), speed, vy); // dort, wo der Torwart ihn trifft
  }
  if (BALL_AIR.on && a.target) {
    const dT = dist2d(p.pos, a.target);
    if (lob) {
      // Angeschnittener Freistoß um die Mauer: Effet nach Technik, Richtung zufällig (Fuß), vorgehalten aufs Ziel.
      spin = spinSide(p, rng) * CURL.freeKick * (0.5 + 0.5 * cap1(vs(m, p, 'shooting')));
      dir = rotate(dir, curlAim(dT, speed, vy, spin));
    } else if (!a.placed && power > FLUTTER.power && dT > FLUTTER.dist && rng.chance(FLUTTER.chance)) {
      // Flatterball: voll draufgehalten, kaum Drehung – die Seitkraft wechselt im Flug (für Torwart und Schützen unberechenbar).
      flutter = { a: FLUTTER.a, f: FLUTTER.f * rng.range(0.8, 1.2), ph: rng.next() * 2 * Math.PI, t: 0 };
    }
  }
  // Halle: hoch nur vorm Tor, weiter weg bleibt der Schuss flach.
  if (flat && Math.abs(p.pos.x - attackDir(m, p.team) * m.pitch.halfLength) > flat.shotNear) vy = Math.min(vy, flat.shotVy);
  ball.vel.x = dir.x * speed;
  ball.vel.y = vy;
  ball.vel.z = dir.z * speed;
  ball.spin = spin;
  ball.flutter = flutter;
  ball.spinFresh = !!(spin || flutter);
  p.facing = dir;
  if (a.placed && m.setPiece?.type === 'penalty' && m.setPiece.takerId === p.id) m.penaltyKick = m.time;
  m.events.push({ type: 'shot', playerId: p.id, power });
  if (board) m.events.push({ type: 'bandenpass', kind: 'shot', playerId: p.id, targetId: null });
  (m.lastShotAt ??= [-9, -9])[p.team] = m.time;
  markShooter(m, p);
  m.shotTime = m.time; // Der Torwart braucht einen Moment, bis er die Richtung erkennt.
  m.shotFrom = { x: p.pos.x, z: p.pos.z }; // für die Reaktionszeit des Torwarts (keeperSaves)
  noteKeeper(m, p.team);
  // Über die Mauer: Der Torwart sieht den Ball erst, wenn er über die Köpfe kommt – die Flugzeit zählt ab der Mauer (hergeleitet).
  if (lob) {
    const d = norm(a.target.x - p.pos.x, a.target.z - p.pos.z);
    const dw = setPieceDistance(m.pitch);
    m.shotFrom = { x: p.pos.x + d.x * dw, z: p.pos.z + d.z * dw };
  }
}

// Freistoß über die Mauer: Flugbahn ohne Luftwiderstand (ball.js rechnet nur die Schwerkraft), die in Höhe der Mauer
// (FREE_KICK.wallH) über die Köpfe geht und auf der Torlinie in der gewünschten Höhe ankommt. Aus beiden Bedingungen folgen
// Abschusswinkel und Tempo: y(x) = a·x − c·x² mit c = g/(2v²). Die Streuung trägt die Höhe am Tor (goalH, Spielwert).
function overWall(m, p, target) {
  const dg = dist2d(p.pos, target);
  const dw = setPieceDistance(m.pitch);
  if (dg <= dw + 2) return null;
  const hg = m.pitch.goalHeight * m.rng.range(FREE_KICK.goalH[0], FREE_KICK.goalH[1]) * (1 + 0.15 * m.rng.gauss() * (1 - cap1(vs(m, p, 'shooting'))));
  const c = (FREE_KICK.wallH * (dg / dw) - hg) / (dg * (dg - dw));
  if (!(c > 0)) return null;
  const a = FREE_KICK.wallH / dw + c * dw;
  const speed = Math.sqrt(9.81 / (2 * c));
  return lobFor(dg, speed, a * speed, hg); // Luftwiderstand (ball.js BALL_AIR): gleicher Bogen, etwas fester
}

// Tempo-Ausgleich für Luftwiderstand (BALL_AIR) über d Meter: Faktor, um den ein Ball schneller sein muss, um nach d Metern so schnell
// zu sein wie ohne Widerstand (v · e^(−β c_D d)). Für Spielwerte, die ohne Luftwiderstand geeicht sind (Ecken, Abfälschen).
// Höhenausgleich der Schüsse (shotFor) so viele Meter vor der Torlinie – dort trifft der Torwart den Ball (Spielwert). An der Linie
// selbst ausgeglichen, kamen Fernschüsse beim Torwart zu hoch an (Großfeld: mehr gefaustet, Ecken 2,5 → 1,3 je Spiel).
const SHOT_MATCH_BEFORE = 2;
const airKeep = (d) => (BALL_AIR.on ? Math.exp(BALL_AIR.beta * BALL_AIR.cd * d) : 1);

// Effet (Punkt 23, ω in rad/s). cross – Bananenflanke, freeKick – angeschnittener Freistoß: etwa 10 Umdrehungen/s (Goff 2010, Physics
// Today 63/7: Gerrard ≈ 600 U/min ≈ 63 rad/s); Flanken etwas weniger (Spielwert). Mit Technik voll, sonst 50–60 %.
export const CURL = { cross: 45, freeKick: 63 };
// Flatterball (Spielwerte): ab power und Entfernung (m), Anteil der Schüsse, Seitbeschleunigung a (m/s²) mit Frequenz f (Hz).
export const FLUTTER = { power: 0.85, dist: 16, chance: 0.35, a: 6, f: 1.5 };

// Drehrichtung von Flanke und Freistoß: mit FOOT aus Fuß und Fläche, sonst gewürfelt. Gewürfelt wird immer (gleicher Zufallsverlauf).
function spinSide(p, rng) {
  const coin = rng.chance(0.5) ? 1 : -1;
  return FOOT.on && FOOT.spin ? spinSign(p.kickSide, p.kickSurf) : coin;
}
// Abstand zum nächsten Gegner (ohne Torwart) in m.
function nearestFoe(m, p) {
  let d = Infinity;
  for (const o of m.players) if (o.team !== p.team && o.role !== 'gk') d = Math.min(d, dist2d(o.pos, p.pos));
  return d;
}

function cornerZone(m, p, kind) {
  const { pitch } = m;
  const s = attackDir(m, p.team);
  const gx = s * pitch.halfLength;
  const side = Math.sign(p.pos.z) || 1;
  if (kind === 'short') return { x: p.pos.x - s * 3, z: p.pos.z - side * 3 };
  if (cornerOn(m, 'aim')) return cornerPoints(m, p.team, side, [CORNER_SET.target[kind]])[0]; // echte Landepunkte (cornerset.js)
  if (kind === 'near') return { x: gx - s * 2, z: side * pitch.goalHalfWidth * 1.1 };
  return { x: gx - s * 3.5, z: -side * pitch.goalHalfWidth * 1.3 }; // langer Pfosten
}

function aimAssist(m, p, dir) {
  const { pitch } = m;
  const gx = attackDir(m, p.team) * pitch.halfLength;
  const dx = gx - p.pos.x;
  if (dx * dir.x <= 0 || Math.abs(dx) > 26) return dir;
  // Wo würde der Schuss die Torlinie kreuzen?
  const hitZ = p.pos.z + (dir.z / dir.x) * dx;
  const gw = pitch.goalHalfWidth;
  if (Math.abs(hitZ) > gw + 2.5) return dir; // klar vorbeigezielt bleibt vorbei
  const z = clamp(hitZ, -gw * 0.88, gw * 0.88);
  return norm(dx, z - p.pos.z);
}

// Wer zuletzt aufs Tor geschossen oder geköpft hat: Lenkt der Gegner (Torwart, Verteidiger) den Ball danach ins Tor, bekommt der
// Schütze das Tor und kein Eigentor, wenn der Schuss höchstens SHOT_CREDIT Sekunden her ist (Zeit gewählt, nicht gemessen;
// vorher waren 25–35 % der Tore auf dem Großfeld „Eigentore", real rund 5 %: Fußballregel – abgefälschte Schüsse zählen für den Schützen).
export const SHOT_CREDIT = 3;
export function markShooter(m, p) {
  (m.lastShot ??= [null, null])[p.team] = { id: p.id, time: m.time };
}
export const CORNER_SCATTER = 2.5;
// Befreiungsschlag: Tempo (m/s) und Steigung (m/s) – gewählt, nicht gemessen.
export const CLEAR = { speed: 15, vy: 5 };
// Passsicherheit (Gameplay 2.0, Punkt 19): Kommt ein Gegner an die Passlinie, bevor der Ball dort ist? Statt nur zu prüfen, wie nah
// er an der Linie steht (vorher: Abzug bis 0,9 bei unter 1,4 m), wird das Wettrennen gerechnet: Ball (Tempo des flachen Passes)
// gegen Gegner (Reaktion, Laufweg minus Reichweite). Spielwerte: Reaktion 0,25 s, Antritt 5,5 m/s, Reichweite 0,9 m.
export const PASS_SAFETY = { on: true, react: 0.25, run: 5.5, reach: 0.9, k: 1.4 };
export function passRisk(m, p, to, speed, list = m.players) {
  const vx = to.x - p.pos.x, vz = to.z - p.pos.z;
  const d = len(vx, vz) || 1;
  const ux = vx / d, uz = vz / d;
  let worst = 0;
  for (const o of list) {
    if (o.team === p.team || o.state !== 'normal') continue;
    const rx = o.pos.x - p.pos.x, rz = o.pos.z - p.pos.z;
    const along = rx * ux + rz * uz;
    if (along < 0.3 || along > d + 0.5) continue;
    const lateral = Math.abs(rx * -uz + rz * ux);
    const tBall = Math.min(along, d) / (speed * 0.85);
    const tOpp = PASS_SAFETY.react + Math.max(0, lateral - PASS_SAFETY.reach) / PASS_SAFETY.run;
    worst = Math.max(worst, clamp(0.5 + (tBall - tOpp) / 0.3, 0, 1));
  }
  return worst;
}

// Flacher Pass über from Meter (docs/TAKTIK-KERN-13-AUFBAU.md). Schalter PASS_FLAT, aus = wie vorher (bitgleich). Nur Großfeld.
// Vorher wurde jeder flache Pass über 16 m angehoben (vy 3,5) und mit 18 m/s gespielt: Er sprang auf und lief am freien Mitspieler vorbei
// (angekommen 13–17 m 92 %, 17–21 m 73 %). Echt laufen 80–84 % der Pässe über 16–24 m flach über den Boden, 95 % kommen an (StatsBomb
// Open Data, 80 Spitzenspiele). arrive – Tempo am Ziel (m/s), hergeleitet: Ankunftstempo des 16-m-Passes, also kein Sprung an der Grenze;
// mittleres Tempo damit 12,9 / 13,5 / 14,1 m/s über 18 / 22 / 26 m, echt 12,8 / 13,7 / 14,4.
export const PASS_FLAT = { on: true, from: 16, arrive: 9.8 };
export const CROSS_VMAX = { driven: 24, high: 27 };
// Ankunftshöhe einer Flanke am Zielpunkt (m): im Kopfballbereich von headerTouch (1,35–2,4 m). Gewählt, nicht gemessen.
export const CROSS_ARRIVE = { driven: 1.55, high: 1.4 };
function pass(m, p, a, fatigue, fromHands) {
  const { ball, rng, pitch } = m;
  const eye = hasTrait(p, 'gutes_auge');
  const cone = a.cone ?? (eye ? 0.1 : 0.45);
  const outfieldThrow = fromHands && p.role !== 'gk';

  const zone = a.zone ? cornerZone(m, p, a.zone) : a.longThrow ?? null; // weiter Einwurf: Zielpunkt aus ai.js longThrowTarget
  let { target, bestScore } = choosePassTarget(m, p, a, { cone, outfieldThrow, zone, view: perceptionFor(m, p, a, zone) });

  // Freiwilliger Pass der KI, aber keiner wirklich frei? Dann lieber weiterdribbeln.
  if (a.optional && (!target || bestScore < 0.35 - (p.id !== m.controlledId ? 0.12 * styleOf(m, p.team).risk : 0))) return false;
  // Spielaufbau absichern (buildsafe.js BUILD_SAFE.pass): Verteidiger im eigenen Drittel klärt, statt auf einen bedrängten Mitspieler zu spielen.
  if (BUILD_SAFE.on && BUILD_SAFE.pass && target && p.role === 'def' && p.id !== m.controlledId && !a.zone && !fromHands && !a.through
    && p.pos.x * attackDir(m, p.team) < -pitch.halfLength / 3
    && m.players.some((o) => o.team !== p.team && o.state === 'normal' && dist2d(o.pos, target.pos) < BUILD_SAFE.near)) {
    target = null;
    a = { ...a, clear: true };
  }
  // Im Lauf nach hinten: erst abbremsen, dann spielen (takeball.js TAKE.turn). Bis dahin den Ball behaupten.
  if (target && !a.turning && !a.clear && !zone && !fromHands && !a.combo && mustTurn(m, p, target)) {
    p.holdUp = m.time;
    p.pending = { ...a, targetId: target.id, ttl: TAKE.turn.wait, turning: true };
    return false;
  }

  let dir;
  let speed;
  let vy;
  let spin = null;
  let board = null;
  p.kickSide = footFor(p, ball);
  p.kickSurf = target ? 'innenspann' : 'spann'; // hoch gespielt bzw. ins Blaue geklärt; flache Pässe unten nach Winkel und Tempo
  const lead = target && a.through && target.id === a.targetId ? a.through : null;
  // Rückpass beim Doppelpass nur nach vorn: Der Auftrag gilt bis 0,6 s – ist die Wand inzwischen am Zielpunkt vorbei,
  // spielt sie ihn nicht (sonst ginge er zurück statt in den Lauf).
  if (a.combo && lead && (lead.x - p.pos.x) * attackDir(m, p.team) < 1) return false;
  if (!target) {
    // Keiner frei? Dann eben nach vorne gebolzt – grob Richtung Tor.
    // Aus der eigenen Hälfte weit nach vorne, in der gegnerischen in die Mitte.
    const s = attackDir(m, p.team);
    const ownHalf = p.pos.x * s < 0;
    // Befreiungsschlag (a.clear): hoch und weit schräg nach vorn auf die Seitenlinie zu, weg vom Tor und von der Mitte.
    const clearSide = Math.sign(p.pos.z) || (rng.chance(0.5) ? 1 : -1);
    const aim = a.clear && pitch.boundary === 'lines' ? { x: p.pos.x + s * pitch.halfLength * 0.35, z: clearSide * (pitch.halfWidth + 3) } : ownHalf ? { x: s * pitch.halfLength * 0.5, z: 0 } : { x: p.pos.x + s * 4, z: -p.pos.z * 0.5 };
    dir = p.id === m.controlledId ? { ...p.facing } : rotate(norm(aim.x - p.pos.x, aim.z - p.pos.z), rng.gauss() * 0.25);
    speed = a.clear ? CLEAR.speed : outfieldThrow ? 9 : ownHalf ? 11 : 7;
    vy = pitch.flatPlay ? 0.3 : a.clear ? CLEAR.vy : ownHalf ? 2 : 0.5;
  } else {
    // Pass in die Tiefe (lead): nicht in den Fuß, sondern in den Raum vor dem Läufer.
    // Hohe Ecke: Ziel ist die Zone, in die der Angreifer einläuft (ai.js CORNER_RUN) – nicht die Stelle, an der er noch wartet.
    const zoneAim = zone && a.lofted ? zone : null; // auch beim weiten Einwurf (a.longThrow)
    const lx0 = clamp(lead ? lead.x : zoneAim ? zoneAim.x : target.pos.x + target.vel.x * 0.35, -pitch.halfLength, pitch.halfLength);
    const edge = pitch.boundary === 'lines' ? 1.5 : 0.5;
    const lz0 = clamp(lead ? lead.z : zoneAim ? zoneAim.z : target.pos.z + target.vel.z * 0.35, -pitch.halfWidth + edge, pitch.halfWidth - edge);
    // Eckstoß: Die Flanke landet nicht auf den Zentimeter beim Mitspieler, sondern streut um den Zielpunkt (Standardabweichung
    // in Metern, gewählt, nicht gemessen; sonst fiel aus gut 13 % der Ecken ein Tor, real sind es 3–5 %).
    // Weiter Einwurf (a.longThrow): mit beiden Händen über den Kopf ungenauer als eine getretene Ecke – LONG_THROW.scatter fach.
    const sc = (a.zone || a.longThrow) && a.lofted ? CORNER_SCATTER * (1.4 - cap1(vs(m, p, 'passing'))) * errScale(vs(m, p, 'passing')) * (a.longThrow ? LONG_THROW.scatter : 1) : 0;
    // Gestreut, aber im Feld: Ohne Grenze lag der Zielpunkt einer Ecke (2–3,5 m vor der Torlinie, Streuung um 2,5 m) oft hinter
    // der Linie – der Ball flog direkt ins Toraus (gemessen, scripts/corner-check.mjs). Ohne Streuung bleibt alles wie vorher.
    const lx = sc ? clamp(lx0 + rng.gauss() * sc, -pitch.halfLength + 1, pitch.halfLength - 1) : lx0;
    const lz = clamp(lz0 + rng.gauss() * sc, -pitch.halfWidth + edge, pitch.halfWidth - edge);
    // Halle: Ist der direkte Weg zugestellt, kommt aber ein Ball über die Bande an, wird die Bande angespielt.
    board = !a.lofted && !lead && !a.zone && target ? boardChoice(m, p, { x: lx, z: lz }, false) : null;
    const d = board ? board.len : len(lx - p.pos.x, lz - p.pos.z);
    dir = board ? norm(board.aim.x - p.pos.x, board.aim.z - p.pos.z) : norm(lx - p.pos.x, lz - p.pos.z);
    if (a.lofted) {
      // Hoher Ball: Flanken kommen auf Kopfhöhe, sonst landet er vor den Füßen.
      // Scharf an den ersten Pfosten: flacher und schneller – aber auch dann in Kopfhöhe (CROSS_ARRIVE). Mit 1,1 m kam er auf
      // Brusthöhe an, zu hoch für den Fuß und zu tief für den Kopf (headerTouch ab 1,35 m): Gemessen ging so rund jede dritte
      // Ecke unberührt durch bis ins Aus (scripts/corner-check.mjs, vom Nutzer gemeldet 2026-10-23).
      const arrive = a.lofted === 'cross' ? (a.driven ? CROSS_ARRIVE.driven : CROSS_ARRIVE.high) : 0.3;
      vy = a.driven ? clamp(1.5 + d * 0.1, 2, 3.2) : clamp(3 + d * 0.22, 4, 8);
      const flight = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * 9.81 * (arrive - 0.11)))) / 9.81;
      speed = d / Math.max(0.4, flight);
      // Zu weit für den Bogen: Bei vy 3 und 20 m ergab die Rechnung 50 m/s (Ecke auf dem Großfeld bis 129 m/s). Höchsttempo
      // einer Flanke: 24 m/s scharf, 27 m/s hoch (gewählt, nicht gemessen); der Bogen wird dann so hoch, dass der Ball
      // zum Zeitpunkt t = d / v in der Ankunftshöhe ist: vy = (h - 0,11) / t + g t / 2.
      const vmax = a.driven ? CROSS_VMAX.driven : CROSS_VMAX.high;
      if (speed > vmax) {
        const t = d / vmax;
        vy = (arrive - 0.11) / t + 4.905 * t;
        speed = vmax;
      }
      // Luftwiderstand (ball.js BALL_AIR): fester anschlagen, damit er trotzdem ankommt.
      ({ speed, vy } = loftFor(d, speed, vy, arrive, vmax));
      // Bananenflanke: angeschnitten, mal nach innen, mal nach außen drehend; vorgehalten, damit sie am Ziel ankommt.
      if (BALL_AIR.on && a.lofted === 'cross') {
        spin = spinSide(p, rng) * CURL.cross * (0.6 + 0.4 * cap1(vs(m, p, 'passing')));
        // Von der Grundlinie (Ecke, Flanke von ganz außen): Der Vorhalt darf nicht hinter die Linie zeigen – sonst ist der Ball
        // im Aus, bevor er zurückdreht (Ecken gingen zu 28 % direkt ins Aus statt 17 %). Dann andersherum anschneiden.
        // Der Bogen wölbt sich zur Seite des Vorhalts: Er muss ins Feld zeigen, nicht über die Linie.
        let aim = curlAim(d, speed, vy, spin);
        if (FOOT.on && FOOT.spin) {
          // Der Fuß dreht den Ball immer gleich herum: weniger Effet statt andersherum, bis der Ball im Feld startet.
          const full = spin;
          for (let k = 0.75; k >= 0 && Math.abs(p.pos.x) > pitch.halfLength - 3 && rotate(dir, aim).x * Math.sign(p.pos.x) > -0.05; k -= 0.25) {
            spin = full * k || null;
            aim = curlAim(d, speed, vy, spin);
          }
        } else if (Math.abs(p.pos.x) > pitch.halfLength - 3 && (rotate(dir, aim).x - dir.x) * Math.sign(p.pos.x) > 0) {
          spin = -spin;
          aim = curlAim(d, speed, vy, spin);
        }
        dir = rotate(dir, aim);
      }
    } else if (lead) {
      // In den Lauf: so dosiert, dass er kurz (2,5 m) hinter dem Zielpunkt ausrollt (Bodenmodell aus ball.js).
      speed = clamp(rollSpeedFor(d + 2.5, 0, pitch.surface), 6, 15);
      vy = 0.2;
    } else {
      // Flache Pässe mit Zug – ein lahmer Pass wird in der Kreisklasse abgefangen.
      const flat = PASS_FLAT.on && !fromHands && d > PASS_FLAT.from && (pitch.base ?? pitch.id) === 'grossfeld';
      speed = flat ? rollSpeedFor(d, PASS_FLAT.arrive, pitch.surface) : clamp(3.5 + d * 0.75, 5.5, 16);
      vy = d > 16 && !pitch.flatPlay && !flat ? 3.5 : 0.2;
      // Halbhoch über die ersten Meter (vy 3,5): Was er in der Luft an Tempo verliert (Luftwiderstand, BALL_AIR), gleich mitgeben –
      // sonst kam er zu langsam auf und rollte zu kurz. Flugweite ≈ v · 2 vy / g, Tempo danach ≈ v · e^(−β c_D · Weg).
      if (BALL_AIR.on && vy > 1) speed *= Math.exp(BALL_AIR.beta * BALL_AIR.cd * speed * (2 * vy / 9.81));
    }
    p.kickSurf = passSurface({ angle: kickAngle(p.facing, dir, p.kickSide), d: dist2d(p.pos, target.pos), v: speed, near: nearestFoe(m, p), lofted: !!a.lofted });
    const sigma = (fromHands ? 1 : footFx('pass', p.kickSurf, m.pitch)) * ((0.02 + 0.12 * (1 - cap1(vs(m, p, 'passing')))) * errScale(vs(m, p, 'passing')) + 0.05 * STAMINA.skill * fatigue) * (eye ? 0.5 : 1) * (hasTrait(p, 'ex_profi') ? 0.6 : 1) * (hasProfile(p, 'spielmacher') ? 0.85 : 1) * pressureChaos(m, p) * pressCrowd(m, p) * clutchAim(m, p);
    const slip = fromHands ? 0 : styleOf(m, p.team).slip ?? 0; // ungewohnte Spielweise (drilled.js)
    const fwd = dir;
    dir = rotate(dir, rng.gauss() * sigma * (1 + DRILL.err * slip));
    // Hoher Ball von der Grundlinie (Ecke): Die Streuung darf ihn nicht direkt hinter die Linie schicken.
    if (a.lofted && Math.abs(p.pos.x) > pitch.halfLength - 3 && dir.x * Math.sign(p.pos.x) > -0.05) dir = norm(-0.05 * Math.sign(p.pos.x), dir.z);
    // Rückpass beim Doppelpass: Die Streuung geht höchstens bis quer, nie nach hinten (fast quer gespielt und nach hinten
    // gestreut: ascheplatz Seed 22 – gegen den Sinn des Doppelpasses, in den Lauf zu spielen). Dann halb so weit gestreut.
    if (a.combo && lead && dir.x * attackDir(m, p.team) < 0.1 && fwd.x * attackDir(m, p.team) > 0.1) dir = norm(fwd.x + dir.x, fwd.z + dir.z);
    speed *= 1 + rng.gauss() * 0.08 * (1 - cap1(vs(m, p, 'passing')));
    if (p.id === m.controlledId) m.pendingSwitch = { receiver: target.id, kicker: p.id };
  }
  if (fromHands) vy = Math.max(vy, 1.5);
  if (outfieldThrow) speed = Math.min(speed, a.longThrow ? LONG_THROW.vmax : 12); // weiter Einwurf: bis 18 m/s (Spielwert)
  if (fromHands) p.kickSurf = null;
  ball.vel.x = dir.x * speed;
  ball.vel.y = vy;
  ball.vel.z = dir.z * speed;
  ball.spin = spin;
  ball.flutter = null;
  ball.spinFresh = !!spin;
  p.facing = { x: dir.x, z: dir.z };
  m.lastPass = { playerId: p.id, team: p.team, time: m.time };
  // Offener Pass: Der Adressat läuft dem Ball entgegen (siehe ai.js, receiveSpot).
  // Flache Hereingabe (a.low) zählt als Flanke, ist aber ein Pass am Boden.
  const isCross = a.lofted === 'cross' || !!a.low;
  m.pass = target ? { targetId: target.id, kicker: p.id, team: p.team, time: m.time, cross: isCross || undefined, board: board?.side } : null;
  // In die Tiefe: Wie lange die Verteidiger zum Umschalten brauchen, hängt an ihrem Zweikampfverhalten.
  if (m.pass && lead && !isCross) { // Flanke in den Lauf ist kein Steilpass: keine Schrecksekunde der Abwehr
    const defs = m.players.filter((o) => o.team !== p.team && o.role === 'def');
    const read = defs.length ? defs.reduce((s2, o) => s2 + o.attrs.tackling, 0) / defs.length : 0.5;
    m.pass.through = true;
    m.pass.react = 0.55 - 0.3 * cap1(read) - contest(read, p.attrs.passing, 0.3); // über 1: Lesen der Abwehr gegen den Passgeber
    // Antizipation der Abwehr (mind.js, Fehler-Modell): wer den Steilpass schlecht kommen sieht, schaltet später um.
    if (MIND.on && defs.length) m.pass.react += MIND_FX.read * (defs.reduce((s2, o) => s2 + mindWeak(o, 'anticipation'), 0) / defs.length);
    m.pass.react += tiredLag(defs); // müde Abwehr schaltet später um (tiredshape.js, Schalter TIRED)
    m.pass.react += mfatRead(m); // mentale Ermüdung (mentalfatigue.js MFAT.read)
  }
  // Rückpass beim Doppelpass: in den Lauf gespielt, aber kein Ball hinter die Abwehrlinie.
  if (a.combo && m.combo?.wall === p.id && !m.combo.returned) {
    m.combo.returned = true;
    m.comboBack = { runner: m.combo.runner, time: m.time }; // für COMBO_ORDER.drive (combos.js)
    m.events.push({ type: 'combo', kind: m.combo.kind, playerId: m.combo.runner, wallId: p.id });
  }
  m.events.push({ type: 'pass', playerId: p.id, targetId: target?.id ?? null, lofted: !!a.lofted, ...(a.longThrow ? { longThrow: true } : null), cross: isCross || undefined, crossKind: isCross ? (a.low ? 'flach' : a.driven ? 'halbhoch' : 'hoch') : undefined, from: { x: p.pos.x, z: p.pos.z }, to: target ? { x: target.pos.x, z: target.pos.z } : null, through: !!(a.through && target && !a.combo && !a.box && !isCross), combo: a.combo || undefined });
  if (board) m.events.push({ type: 'bandenpass', kind: 'pass', playerId: p.id, targetId: target.id });
}

// Bandenspiel (pitch.boardPlay, nur KI): Der direkte Weg nach `to` ist zugestellt, aber ein Ball über die Längsbande kommt an.
// Rückgabe { side, bounce, aim, len } (siehe boardRoute in ball.js) oder null. Für Schüsse zählt der Torwart nicht als Sperre.
function boardChoice(m, p, to, shot) {
  const { pitch } = m;
  const bp = pitch.boardPlay ?? (pitch.boundary === 'walls' && styleOf(m, p.team).board ? PITCHES.halle.boardPlay : null); // Trainerbefehl „Über die Bande“ (plan.js SMALL_ORDERS): an Mauern wie in der Halle
  if (!bp || p.id === m.controlledId) return null;
  const opps = m.players.filter((o) => o.team !== p.team && !(shot && o.role === 'gk') && dist2d(o.pos, p.pos) > 0.7);
  const blocked = (a, b, lane) => opps.some((o) => distToSegment(o.pos, a, b) < lane);
  if (!blocked(p.pos, to, shot ? bp.shotBlockLane : bp.blockLane)) return null;
  const direct = dist2d(p.pos, to);
  let best = null;
  for (const side of [-1, 1]) {
    const r = boardRoute(pitch, p.pos, to, side);
    if (!r || r.len > bp.maxLen || r.len > direct * bp.maxDetour + 4 || Math.abs(r.bounce.x) > pitch.halfLength - 1) continue;
    if (blocked(p.pos, r.bounce, bp.clearLane) || blocked(r.bounce, to, bp.clearLane)) continue;
    if (!best || r.len < best.len) best = { ...r, side };
  }
  return best;
}

// Strafraum: Nur hier darf der Torwart den Ball in die Hand nehmen.
// Wie viel kürzer als die lange Spieldauer auf diesem Platz das Spiel ist
// (1 = volle Länge, bis 2,5). So ist „kurz" im Hinterhof so flott wie auf dem Rasen.
// Torwart gegen Fernschüsse (Spielwerte, eingemessen auf Opta-Werte der Premier League: im Strafraum 13–15 %, von außerhalb
// 3–4 % Tore je Schuss, https://www.premierleague.com/news/4272809). KEEPER_FAR: Zuschlag für kurze Spiele voll bis 16,5 m,
// weg ab 25 m. KEEPER_TIME: je Sekunde Flugzeit über 1 s 0,4 weniger Gegentreffer, höchstens 0,35 (ab 0,5 s kostete es auf
// Rasen- und Sportplatz zu viele Tore: 9 % je Schuss statt 10–12 %).
export const KEEPER_FAR = { from: 16.5, span: 8.5 };
// Fernschüsse (Analyse 2026-12-21, docs/FIS-2.0-46-URSACHEN.md, ROADMAP 54/55): Großfeld, 80 Spiele – aus 16–22 m 18 % Tore je Schuss,
// aus 22–30 m 6 % (14 solche Schüsse je Spiel), 57 % davon aufs Tor; bei 94 % der Fern-Tore war der Torwart dran und wurde geschlagen
// (Ballgeschwindigkeit ~25 m/s zählt mehr als die Entfernung). Opta (Premier League, Quelle oben): von außerhalb 3–4 %, im Strafraum
// 13–15 %. Damit lohnt kein Herausspielen: Flügelspiel und Doppelpass bringen keine besseren Chancen als ein Fernschuss.
// Schalter FAR_SHOT (aus = bitgleich), Teile einzeln messen: acc – Streuung wächst ab from m um acc je 10 m Entfernung; keep – die
// Chance, den Torwart zu schlagen, sinkt ab from m um keep je 10 m (höchstens auf min). Spielwerte. An mit keep 1 (Nutzerentscheid
// 2026-12-21, zusammen mit ai/decide.js SHOT_VALUE): aus 22–30 m 2,5 % Tore je Schuss statt 5,6 %.
export const FAR_SHOT = { on: true, from: 16.5, acc: 0, keep: 1, min: 0.25 };
const farBeyond = (m, d) => (FAR_SHOT.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' ? Math.max(0, d - FAR_SHOT.from) / 10 : 0);
// Torwart im Strafraum: Zuschlag für kurze Spiele höchstens wie auf dem 7er-Feld (halbe Länge 26 m), Reichweite wächst ab dem
// 5-m-Tor (halbe Breite 2,5 m) mit der Torbreite. Gemessen (Schüsse aus < 16,5 m, 60–120 Spiele): Rasen 13,9 %, Sportplatz
// 21 → 16 %, Großfeld 32 → 17 % Tore je Schuss.
export const BRISK_PITCH_MAX = 1.5;
export const KEEPER_REACH_GW = 2.5;
export const KEEPER_TIME = { from: 1, per: 0.4, max: 0.35 };
// Kraftverlust insgesamt (Faktor auf alle Verluste, für Messungen); je Platz: pitch.js STAMINA_DRAIN.
// skill: wie stark Müdigkeit Schuss, Pass, Ballannahme und Luftlöcher verstreut. 2 statt 1 (2026-10-30): Mit dem eingemessenen
// Kraftverlust sind Schützen im Schnitt nur noch etwa halb so müde (Müdigkeit bei Schüssen Großfeld 0,73 → 0,30, Rasen 0,64 → 0,35,
// Parkplatz 0,43 → 0,34); die Eichungen der Torquoten hatten die ständige Erschöpfung stillschweigend eingerechnet. Doppelt gewichtet
// zielt man frisch genauer, müde am Ende so schlecht wie vorher. Messung: docs/KONZEPT-SPIELERSTAERKE.md 11.4.
// Balancing-QA I7/I14 (docs/BALANCING-QA-25-I7-KOPFBALL.md, nur Großfeld): Ein Viertel aller Flanken köpft ein Angreifer, aber nur
// 10 % gehen aufs Tor – aufs Tor geköpft wird nur bis 2 m hinter den Elfmeterpunkt, der Rest wird abgelegt. Mit dem Schalter auf dem
// Großfeld bis extra Meter weiter (Strafraum 16,5 m). extra ist ein Spielwert (per Messung eingestellt). Schalter aus = wie vorher.
export const HEAD_REACH = { on: false, extra: 2 };
const headReach = (m) => (HEAD_REACH.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' ? HEAD_REACH.extra : 0);
export const STAMINA = { drain: 1, skill: 2 };
// Kraftverlauf (I5 Torverteilung, Nutzerauftrag 2026-12-10). Schalter STAMINA_CURVE, aus = wie vorher (bitgleich).
// Diagnose (200 KI-Spiele je Format): Die Kraft fällt schon in der ersten Hälfte stark (Großfeld zur Pause 0,45, 63 % der Feldspieler
// unter 0,45; Sprints 31 → 17 %) – die Müdigkeit kommt zu früh, die Tore fallen früh. Mit Schalter wächst der Kraftverbrauch beim
// Laufen mit der Müdigkeit: Faktor k + (1 − k) · (1 − Kraft) – frisch verbraucht man k, ganz leer voll. Die Kraft hält in der ersten
// Hälfte länger, am Ende wird es trotzdem eng. k ist ein Spielwert.
export const STAMINA_CURVE = { on: false, k: 0.5 };
// Balancing-QA I4/I5 (docs/BALANCING-QA-23-I4I5-SPIELVERLAUF.md): Müdigkeit traf nur den Angriff (Streuung beim Schuss, Pass,
// Annahme) – Zweikampf, Block und Ballgewinn rechneten ohne Kraftzustand. Darum fielen nach hinten heraus weniger Tore (2. Halbzeit
// 45 % statt echt 53–56 %). Mit dem Schalter sinken Stochern, Block und Ballklau des Verteidigers um k × Müdigkeit (1 − Kraft).
// k ist ein Spielwert (per Messung eingestellt). Schalter aus = wie vorher.
export const FATIGUE_DEF = { on: false, k: 0.3 };
export const defTired = (p) => (FATIGUE_DEF.on ? FATIGUE_DEF.k * (1 - (p.stamina ?? 1)) : 0);
// Unterzahl kostet Kraft (Balancing-QA V5, docs/BALANCING-QA-15-V5-SHORT.md, Problem I17): Nach einem Platzverweis decken die
// Übrigen mehr Raum ab. Je Spieler weniger als der Gegner steigt der Kraftverbrauch beim Laufen um `drain` (Anteil). Spielwert,
// eingestellt per Messung (scripts/qa-extreme.mjs Fälle unterzahl_*).
export const SHORT_HANDED = { on: true, drain: 1 };
export function shortHanded(m, team) {
  const off = m.sentOff;
  if (!SHORT_HANDED.on || !off?.length) return 0;
  let d = 0;
  for (const q of off) d += q.team === team ? 1 : -1;
  return Math.max(0, d);
}
// Überzahl sucht den freien Mann (Balancing-QA V5 Teil 2, docs/BALANCING-QA-15-V5-SHORT.md): Die KI-Mannschaft mit mehr Spielern
// spielt bevorzugt Mitspieler an, bei denen kein Gegner näher als `radius` steht (3,5 m wie beim freien Mann außen, WIDE_OPEN).
// `bonus` je Spieler Überzahl (scripts/qa-extreme.mjs --freeman=). Gemessen 0,3 / 0,6 / 1,2: auf keinem Platz ein messbarer
// Unterschied (Bericht 15, Abschnitt 6), darum aus.
export const FREE_MAN = { on: false, radius: 3.5, bonus: 0.6 };
export const shortGame = (m) => clamp((m.fullLength || 600) / (m.duration || 600), 1, 2.5);

// Elfmeter – im Elfmeterschießen oder im Spiel: Der Torwart muss raten.
const spotKick = (m) => m.phase === 'shootout' || m.time - (m.penaltyKick ?? -9) < 1.2;

export function keeperBox(pitch) {
  const depth = Math.min(6, pitch.halfLength * 0.3);
  return { depth, halfWidth: Math.min(pitch.halfWidth, pitch.goalHalfWidth + depth * 0.9) };
}
// Strafraum für Fouls, Elfmeter und Torwart-Hände: echte Maße, wo der Platz sie hat (Großfeld), sonst der Torwartraum.
export const penaltyBox = (pitch) => pitch.penaltyBox ?? keeperBox(pitch);
export function inPenaltyBox(pitch, pos, goalX, margin = 0) {
  const b = penaltyBox(pitch);
  return Math.abs(pos.x - goalX) <= b.depth + margin && Math.abs(pos.z) <= b.halfWidth + margin;
}
export function inKeeperBox(pitch, pos, goalX, margin = 0) {
  const b = keeperBox(pitch);
  return Math.abs(pos.x - goalX) <= b.depth + margin && Math.abs(pos.z) <= b.halfWidth + margin;
}

// Hände nur im Torraum: 1 m vor der Linie, je 1 m neben den Pfosten. Kommt der Keeper weiter
// raus, spielt er wie ein Feldspieler mit dem Fuß (der Strafraum oben bleibt für Standards).
export const HAND_ZONE = { depth: 1, side: 1 };
export function inHandZone(pitch, pos, goalX, margin = 0) {
  if (pitch.keeperSweep?.handsInBox) return inPenaltyBox(pitch, pos, goalX, margin); // Großfeld: Hände im Strafraum (pitch.js)
  return Math.abs(pos.x - goalX) <= HAND_ZONE.depth + margin && Math.abs(pos.z) <= pitch.goalHalfWidth + HAND_ZONE.side + margin;
}

// Abstand der Skalen Torwartspiel (Torhüter, Ø 0,61) und Abschluss (Stürmer, Ø 0,50) bzw. Technik (Ø 0,45, +0,05) in heutigen Kadern.
const KEEPER_VS_SHOT = 0.11;
// Reichweite mit den Händen (m, waagerecht; auch für die Ansicht: render/player/save.js).
export const handReach = (m, p) => (0.85 + 0.75 * cap1(p.attrs.keeping)) * clamp(m.pitch.goalHalfWidth / 1.6, 0.85, 1.3) * Math.max(1, m.pitch.goalHalfWidth / KEEPER_REACH_GW) * (spotKick(m) ? 0.62 : 1);
export function keeperSaves(m) {
  const { ball, rng, pitch } = m;
  if (ball.holder) return;
  for (const p of m.players) {
    if (p.role !== 'gk' || p.catchCooldown > 0 || p.state !== 'normal') continue;
    const s = attackDir(m, p.team);
    const goalX = -s * pitch.halfLength;
    // Hände nur im eigenen Torraum. Weiter draußen (bis zum Strafraum) hält er flache Bälle
    // nur noch mit Fuß und Körper: kürzere Reichweite, kein Fangen, kein Hechtsprung.
    const hands = inHandZone(pitch, ball.pos, goalX, 0.2) && inHandZone(pitch, p.pos, goalX, 0.2);
    // Werte über 1 (sim/skill.js): Torwart gegen Schütze – gleich gute rechnen wie heute bei 1 (gemessen: sonst fing der Profi-Torwart
    // fast fünfmal so oft, die Tore fielen trotz mehr Schüssen).
    const shooterOf = p.attrs.keeping > 1 || ball.lastTouch != null ? m.players.find((c) => c.id === ball.lastTouch && c.team !== p.team) : null;
    // Schütze auf die Torwart-Skala gehoben (heutige Kader: Torwartspiel der Torhüter im Schnitt 0,61, Abschluss der Stürmer 0,50).
    const kEdge = over(p.attrs.keeping) - over((shooterOf?.attrs.shooting ?? 0) + KEEPER_VS_SHOT);
    if (!hands && (!inKeeperBox(pitch, ball.pos, goalX, 0.3) || !inKeeperBox(pitch, p.pos, goalX, 0.3))) continue;
    // Inkl. Hechtsprung. Vor großen Toren (Asche, Rasen) streckt er sich weiter –
    // sonst deckt er dort anteilig viel weniger ab als vor dem Jackentor.
    // Beim Elfmeter steht er fest auf der Linie – ohne Anlauf reicht der Sprung weniger weit.
    // Vor dem 7,32-m-Tor (Großfeld) deckt er anteilig so viel ab wie vor dem 5-m-Tor (KEEPER_REACH_GW): Vorher gingen dort
    // 35 von 486 Schüssen aus dem Strafraum rein, an die er gar nicht herankam (120 Spiele), jetzt 10.
    const reach = hands ? handReach(m, p) : 0.55 + 0.35 * cap1(p.attrs.keeping); // Reichweite wächst über 1 nicht weiter (gemessen: sonst halten Profi-Torhüter fast alles)
    // Gegnerische Flanke: Er fängt sie auch, wenn sie nicht aufs Tor fliegt (Ecken kommen von der Grundlinie weg), und streckt
    // sich höher (ai.js KEEPER_CLAIM). Vorher sprang er nur für Bälle Richtung Tor und bis 2,3 m.
    const oppCross = hands && !!m.pass?.cross && m.pass.team !== p.team && ball.pos.y > 1;
    if (dist2d(p.pos, ball.pos) > reach || ball.pos.y > (hands ? (oppCross ? KEEPER_CLAIM_Y : 2.3) : 1)) continue;

    const bs = ballSpeed(ball);
    // Die Torwartwerte (Fangen, Geschlagen, Flugzeit) sind auf Bälle ohne Luftwiderstand geeicht (Tore je Platz, Opta-Vergleiche).
    // Mit BALL_AIR (Punkt 23) kommt ein Schuss langsamer an: Für diese Werte zählt das Tempo, das er ohne Luftwiderstand hätte –
    // so bleibt die Torquote (vom Nutzer so entschieden, 2026-11-19); der Flug selbst (Senken, Effet, Flattern) ist echt.
    const shotD = m.shotFrom && m.time - (m.shotTime ?? -9) < 3 ? Math.hypot(-s * pitch.halfLength - m.shotFrom.x, m.shotFrom.z) : 0;
    const bsK = BALL_AIR.on && shotD > 0 ? bs * Math.exp(BALL_AIR.beta * BALL_AIR.cd * shotD) : bs;
    const towardGoal = ball.vel.x * -s > 0;
    if (bs >= 4 && !towardGoal && !oppCross) continue;
    // Langsamer Ball außerhalb des Torraums: kein Abwehren – er nimmt ihn mit dem Fuß an.
    if (!hands && bs < 4) continue;
    // Ball am Fuß eines Gegners: Der Keeper muss sich in die Füße werfen. Klappt
    // mal, sonst liegt er und das Tor ist offen.
    const carrier = ball.lastAction === 'dribble' ? m.players.find((c) => c.id === ball.lastTouch) : null;
    if (carrier && carrier.team !== p.team && dist2d(carrier.pos, ball.pos) < 0.9) {
      p.catchCooldown = 0.9;
      p.diveAnim = 0.5;
      p.diveSide = Math.sign(ball.pos.z - p.pos.z) || 1;
      if (!rng.chance(0.52 + 0.35 * cap1(p.attrs.keeping) - 0.15 * cap1(carrier.attrs.technique) + contest(p.attrs.keeping, carrier.attrs.technique + KEEPER_VS_SHOT + 0.05, 0.25))) {
        m.events.push({ type: 'beaten', playerId: p.id });
        return;
      }
    } else p.catchCooldown = 0.25;
    // Kreisklasse-Keeper: Scharfe, platzierte Schüsse sind oft einfach drin.
    if (bs >= 6 && ball.lastAction !== 'pass') {
      // Platzierung zählt: Wo kreuzt der Ball die Linie – wie weit weg vom Keeper?
      const goalX = -s * pitch.halfLength;
      const tLine = Math.abs(ball.vel.x) > 0.1 ? (goalX - ball.pos.x) / ball.vel.x : 0;
      const lineZ = ball.pos.z + ball.vel.z * Math.max(0, tLine);
      const away = Math.abs(lineZ - p.pos.z);
      const gw = pitch.goalHalfWidth;
      const corner = clamp((away / gw - 0.35) * 0.45, 0, 0.3) + (Math.abs(lineZ) > gw * 0.65 ? 0.06 : 0);
      // Aus kurzer Distanz bleibt kaum Zeit zu reagieren: Nur was direkt auf den Mann
      // kommt, hält er sicher.
      const since = m.time - (m.shotTime ?? -9);
      const reaction = keeperReaction(m, p);
      const pointBlank = since < reaction + 0.12 ? clamp((dist2d(p.pos, ball.pos) - 0.35) * 0.3, 0, 0.25) : 0;
      // Elfmeter an den Pfosten: selbst bei richtiger Ecke schwer zu halten.
      const postShot = spotKick(m) ? clamp(Math.abs(lineZ) / gw, 0, 1) * 0.5 : 0;
      // Kurze Spiele: etwas mehr Tore, sonst endet die Hälfte 0:0.
      // Wie weit weg wurde geschossen? Der Zuschlag für kurze Spiele gilt nur bis knapp vor den Strafraum (KEEPER_FAR) – bei einem
      // Fernschuss hat der Torwart Zeit. Vorher galt er für jeden Schuss: Auf dem Großfeld gingen 13 % der Schüsse aus mehr als
      // 25 m rein (real 3–4 % von außerhalb des Strafraums).
      const fromD = m.shotFrom && since < 3 ? Math.hypot(goalX - m.shotFrom.x, m.shotFrom.z) : 0;
      const near = clamp(1 - (fromD - KEEPER_FAR.from) / KEEPER_FAR.span, 0, 1);
      // Der Zuschlag wächst mit der Platzlänge nur bis zum 7er-Feld (BRISK_PITCH_MAX). Vorher: Sportplatz ×2,25, Großfeld ×3,7 – dort
      // gingen 21 % bzw. 32 % der Schüsse aus dem Strafraum rein (real 13–16 %, Opta).
      const brisk = spotKick(m) ? 0 : (shortGame(m) - 1) * 0.1 * Math.min(BRISK_PITCH_MAX, 1 + Math.max(0, pitch.halfLength - 20) / 12) * (m.goalPace ?? 1) * near;
      // Lange Flugzeit: Der Torwart sieht den Ball kommen und steht richtig (KEEPER_TIME).
      const tFly = fromD > 0 ? fromD / Math.max(bsK, 1) : 0;
      const early = spotKick(m) ? 0 : clamp((tFly - KEEPER_TIME.from) * KEEPER_TIME.per, 0, KEEPER_TIME.max);
      let beaten = clamp((bsK - 8) * 0.02 + corner * 0.85 + pointBlank + postShot + brisk + (isShaken(m, p) ? HUMAN.keeperBeaten : 0) + (ball.lastAction === 'header' ? headShot(m)?.beat ?? 0 : 0) - early - 0.3 * cap1(p.attrs.keeping) - 0.3 * kEdge - (dist2d(p.pos, ball.pos) < 0.45 ? 0.15 : 0), 0.02, 0.7);
      if (FAR_SHOT.on && FAR_SHOT.keep && !spotKick(m)) beaten *= Math.max(FAR_SHOT.min, 1 - FAR_SHOT.keep * farBeyond(m, fromD));
      // Torwart nach echten Schüssen (keepreal.js KEEP.judge): Stellung beim Abschuss und Weg des Balls entscheiden.
      if (keepOn(m, 'judge') && !spotKick(m) && (ball.lastAction === 'shoot' || ball.lastAction === 'header')) {
        const lineY = ball.pos.y + ball.vel.y * tLine - 4.905 * tLine * tLine;
        const c = goalChance(m, p, { goalX, lineZ, lineY, edge: kEdge, extra: isShaken(m, p) ? HUMAN.keeperBeaten * 5 : 0 });
        if (c === -1) { p.catchCooldown = 0; return; }
        if (c != null) beaten = c;
      }
      if (rng.chance(beaten)) {
        p.catchCooldown = 0.7; // zu spät – der Ball ist vorbei
        if (hands && ball.pos.y > 1.5) p.jumpAnim = 0.5; // hoch: springt vergeblich hoch
        else p.diveAnim = 0.5;
        p.diveSide = Math.sign(ball.pos.z - p.pos.z) || 1;
        m.events.push({ type: 'beaten', playerId: p.id });
        return;
      }
    }
    // Hoher Ball im Torraum: hochspringen, beide Arme lang – statt zur Seite zu hechten.
    const high = hands && ball.pos.y > 1.5;
    // Bedrängt (Gegner am Ball)? Dann lieber fausten als fangen.
    const pressed = high && m.players.some((o) => o.team !== p.team && o.state === 'normal' && dist2d(o.pos, ball.pos) < 1.5);
    if (high) p.jumpAnim = 0.5;
    // Hechtsprung, wenn der Ball nicht direkt auf den Mann kommt (nur mit Händen).
    else if (hands && dist2d(p.pos, ball.pos) > 0.45) {
      p.diveAnim = 0.5;
      p.diveSide = Math.sign(ball.pos.z - p.pos.z) || 1;
    }
    const pCatch = (!hands ? 0 : bs < 4 ? 0.97 : tilt(clamp(0.3 + 0.6 * cap1(p.attrs.keeping) - (bsK - 8) * 0.03, 0.08, 0.95), kEdge)) * (pressed ? 0.45 : 1);
    if (pCatch > 0 && rng.chance(pCatch)) {
      ball.holder = p.id;
      ball.vel.x = ball.vel.y = ball.vel.z = 0;
      ball.lastTouch = p.id;
      m.lastTouchTeam = p.team;
      m.pendingSwitch = null;
      if (bs >= 4) m.events.push({ type: 'catch', playerId: p.id, high });
    } else if (high) {
      // Fausten: weit nach vorn und hoch weg vom Tor – nicht zur Seite, nicht zurück ins Getümmel.
      const side = Math.sign(ball.pos.z - p.pos.z) || (rng.chance(0.5) ? 1 : -1);
      ball.vel.x = s * rng.range(7, 11);
      ball.vel.z = side * rng.range(1, 4);
      ball.vel.y = rng.range(3, 5);
      p.punchAnim = 0.35;
      p.catchCooldown = 0.6;
      ball.lastTouch = p.id;
      ball.lastAction = 'save';
      m.lastTouchTeam = p.team;
      m.punchAt = m.time; // im selben Schritt köpft keiner mehr dazwischen (headerTouch)
      m.events.push({ type: 'save', playerId: p.id, punch: true });
    } else {
      // Zur Seite abwehren, flach und zügig – nicht zurück vors eigene Tor und
      // nicht als Kerze über den Keeper.
      const side = Math.sign(ball.pos.z - p.pos.z) || (rng.chance(0.5) ? 1 : -1);
      // Harte Schüsse lenkt er über die Latte oder ums Tor – dann gibt es Ecke. Vorher 0,35–1,05 Ecken je Spiel (40 Spiele
      // je Platz): nur 12 von 77 Paraden wurden gelenkt, jeder dritte gelenkte Ball blieb vor der Linie liegen.
      // Bezug: 3,1–3,5 Ecken je Tor (Bundesliga 10,9, Premier League 9,4 Ecken bei je rund 27 Schüssen; soccerstats.com).
      const tip = hands && pitch.boundary === 'lines' && m.phase !== 'shootout' && rng.chance(clamp(0.3 + (bsK - 10) * 0.05, 0.2, 0.9));
      if (tip) {
        const over = Math.abs(ball.pos.z) < pitch.goalHalfWidth * 0.6 || rng.chance(0.5); // mittig nur drüber, nie ins eigene Netz
        ball.pos.y = Math.min(ball.pos.y, 1.2);
        // Über die Latte heißt: Der Scheitel liegt über der Latte. Vorher reichten 4,5–6 m/s nur bis 2,2–3,0 m – vor dem
        // Großfeld-Tor (2,44 m) fiel ein Teil der gelenkten Bälle ins eigene Netz (25 von 29 Fernschusstoren in 30 Spielen).
        const clearBar = Math.sqrt(2 * 9.81 * Math.max(0.5, pitch.goalHeight + 0.35 - ball.pos.y));
        ball.vel.y = over ? Math.max(clearBar, rng.range(4.5, 6)) : rng.range(0.5, 1.5);
        // Der Ball muss die Linie auch erreichen: Weg bis hinter die Linie, über den Scheitel bzw. in 0,35 s.
        const toLine = pitch.halfLength + BALL_RADIUS + 0.3 - Math.abs(ball.pos.x);
        ball.vel.x = -s * Math.max(toLine / (over ? ball.vel.y / 9.81 : 0.35), 1.5) * airKeep(toLine);
        ball.vel.y *= airKeep(1.5); // Luftwiderstand (BALL_AIR) auf dem Weg nach oben: etwas mehr Schwung, damit er über die Latte geht
        ball.vel.z = (over ? side : Math.sign(ball.pos.z) || side) * (over ? rng.range(1, 2.5) : rng.range(5, 7)); // ums Tor: nach außen, nie zur Tormitte
      } else {
        ball.vel.x = s * rng.range(3, 5);
        ball.vel.z = side * rng.range(4, 7);
        ball.vel.y = rng.range(0.3, 1.4);
      }
      ball.pos.y = Math.min(ball.pos.y, 1.2);
      p.catchCooldown = 0.6; // den eigenen Abpraller nicht sofort wieder fangen
      ball.lastTouch = p.id;
      ball.lastAction = 'save';
      m.lastTouchTeam = p.team;
      m.events.push({ type: 'save', playerId: p.id });
    }
    return;
  }
}

// Höchsttempo eines Kopfballs aufs Tor: 16 m/s (rund 58 km/h), Spielwert. Vorher folgte es der Flanke (bis 27 m/s), dann
// 22 m/s – auf dem Großfeld lag fast jeder Kopfball nach einer Flanke an dieser Grenze, aus 3–8 m hielt der Torwart davon kaum
// einen (39 % der Kopfbälle aufs Tor gingen rein, real 11–13 %: MLS 2011–2015, Frauen-WM 2019). Eingemessen mit 120 Spielen je Platz.
export const HEAD_VMAX = 16;
export const HEAD_DUEL = { dist: 1.5, factor: 0.6, contest: 0.6 }; // contest: so viel weiter als die eigene Reichweite springt der Gegner mit (Spielwert)
// Balancing-QA I7/I14 (docs/BALANCING-QA-25-I7-KOPFBALL.md, Nutzerentscheid 2026-12-03 „Malus bei Flanken senken“): Der Faktor 0,6 oben
// ist auf Ecken eingemessen (jedem Angreifer steht ein Verteidiger gegenüber). Bei Flanken aus dem Spiel auf dem Großfeld gilt
// CROSS_DUEL.factor – Ecken (bis 4 s nach der Ausführung) bleiben bei 0,6. factor ist ein Spielwert (per Messung, Ziel 10–15 %
// Kopfballtore). Schalter aus = wie vorher.
export const CROSS_DUEL = { on: false, factor: 0.8 };
function crossDuel(m, p) {
  if (!CROSS_DUEL.on || (m.pitch.base ?? m.pitch.id) !== 'grossfeld' || !m.pass?.cross || m.pass.team !== p.team) return null;
  const sp = m.setPiece;
  if (sp && sp.type === 'corner' && m.time - (sp.takenAt ?? sp.time ?? -99) < 4) return null;
  return CROSS_DUEL.factor;
}
export const KEEPER_CLAIM_Y = 2.6; // so hoch fängt der Torwart eine Flanke (m, Spielwert; Sprung mit gestreckten Armen)
export const HEAD_MISS = 0.45;
export const HEAD_KEEP = 0.75; // Anteil des Flankentempos, der beim Kopfball aufs Tor bleibt (Spielwert, eingemessen)
export const HEAD_PLACE = 2.0; // weiteste Platzierung eines Kopfballs neben der Tormitte (m, Spielwert; 1,6 → 2,0 am 2026-10-31: Mit der
// Fehlerrechnung gegen den Gegner fielen 15 % mehr Tore, die Kopfballtore nicht – Großfeld: jeder vierte Kopfball aufs Tor gefangen, nur 13 % Tore)
export const HEAD_CLEAR = { speed: 8, vy: [3, 5] }; // Klärender Kopfball am eigenen Tor: Tempo ab 8 m/s (+5 · Kopfball), Steigung (Spielwert)
export const HEAD_CLEAN = { base: 0.5, skill: 0.4 }; // sauber getroffener Kopfball (vorher fest 0,35 + 0,4 · Können; Spielwert, siehe Gameplay-Check 2026-11-15)
export const HEAD_GRAZE = 0.7; // Anteil der nicht sauber getroffenen Kopfbälle, die den Ball noch streifen (Spielwert)
// Zielstreuung eines Kopfballs aufs Tor (Bogenmaß, zusätzlich zur Streuung durch die Kopfballstärke): real kommen nur rund 34 % der
// Kopfbälle aufs Tor (StatsBomb); der Wert 0,3 ist gewählt, nicht gemessen.
export const HEAD_AIM = 0.3;
// Kopfball: hohe Bälle in Reichweite. Vorne aufs Tor, hinten weg vom Tor.
export function headerTouch(m) {
  // Gerade gefaustet (selber Schritt): Der Ball ist eben erst von der Faust weg – vorher köpfte ein Angreifer an derselben Stelle
  // im selben Schritt und der weggefaustete Ball ging ins Tor (tests/sim.test.js, Seed 8).
  if (m.punchAt === m.time) return;
  const { ball, rng, pitch } = m;
  if (ball.holder || ball.pos.y < 1.35 || ball.pos.y > 2.4) return;
  let p = null;
  let best = Infinity;
  for (const c of m.players) {
    if (c.role === 'gk' || c.kickCooldown > 0 || c.state !== 'normal') continue;
    // Den Schuss des eigenen Mitspielers lässt man durch.
    if (ball.lastAction === 'shoot' && m.lastTouchTeam === c.team) continue;
    const reach = hasTrait(c, 'kopfball') ? 0.9 : 0.7;
    const top = 1.75 * c.look.height + 0.35; // Absprung
    const d = dist2d(c.pos, ball.pos);
    if (d < reach && ball.pos.y < top && d < best) {
      best = d;
      p = c;
    }
  }
  if (!p) return;
  // Kopfballduell: Steht ein Gegner ebenfalls fast in Sprungweite (HEAD_DUEL.contest), gewinnt nicht automatisch der Nächste –
  // Kopfballstärke, Körper und Abstand entscheiden. Vorher köpfte immer der Nächste, bei Ecken fast immer der Angreifer.
  let rival = null;
  let rd = Infinity;
  for (const c of m.players) {
    if (c.team === p.team || c.role === 'gk' || c.kickCooldown > 0 || c.state !== 'normal') continue;
    const d = dist2d(c.pos, ball.pos);
    if (d < (hasTrait(c, 'kopfball') ? 0.9 : 0.7) + HEAD_DUEL.contest && ball.pos.y < 1.75 * c.look.height + 0.45 && d < rd) {
      rd = d;
      rival = c;
    }
  }
  if (rival) {
    const w = (c, d) => ((0.4 + cap1(c.attrs.heading) + (hasTrait(c, 'kopfball') ? 0.25 : 0)) * Math.exp(over(c.attrs.heading) / 1.4) * (1 + STRENGTH_FX.head * 2 * (strengthOf(c) - 0.5))) / (0.25 + d);
    if (rng.chance(w(rival, rd) / (w(p, best) + w(rival, rd)))) p = rival;
  }
  if (headerDuelFoul(m, p)) return; // Schubsen im Kopfballduell: Pfiff (bei Ecken und Flanken fallen so viele Elfmeter)
  p.kickCooldown = 0.35;
  p.headAnim = 0.3;
  const monster = hasTrait(p, 'kopfball');
  const skill = clamp(vs(m, p, 'heading') + (monster ? 0.2 : 0), 0, 1);
  // Bedrängt (Gegner im Nacken): Der Kopfball gelingt seltener – bei Ecken steht jedem Angreifer ein Verteidiger gegenüber.
  // Faktor 0,6 gewählt, nicht gemessen; Maßstab war der Anteil der Ecken, aus denen ein Tor fällt (real rund 3–5 %).
  // Körper: Gegen den kräftigsten Decker im Nacken zählt der Unterschied (Mitte 0,5 = wie bisher, STRENGTH_FX.head).
  let duel = 1;
  const cs = m.setPiece?.zones && cornerOn(m, 'guard') && p.team === m.setPiece.team && m.time - (m.setPiece.takenAt ?? -99) < 4; // Ecke wie echt (cornerset.js)
  const duelFactor = crossDuel(m, p) ?? (cs ? CORNER_SET.duel : HEAD_DUEL.factor);
  for (const o of m.players) {
    if (o.team === p.team || o.role === 'gk' || o.state !== 'normal' || dist2d(o.pos, p.pos) >= HEAD_DUEL.dist) continue;
    const f = clamp(duelFactor + STRENGTH_FX.head * (strengthOf(p) - strengthOf(o)), 0.2, 1);
    duel = Math.min(duel, f);
  }
  if (!rng.chance(sure((HEAD_CLEAN.base + HEAD_CLEAN.skill * skill) * duel, vs(m, p, 'heading')))) {
    // Nicht sauber getroffen: Meist streift er ihn noch (Kopf, Schulter, Hinterkopf) – der Ball wird abgefälscht und verliert
    // Tempo. Ganz verpasst wird er selten. Vorher flog jeder verpasste Kopfball unberührt weiter, gemessen ging so bei Ecken
    // jeder dritte Ball trotz Spieler in Reichweite ins Aus (scripts/corner-check.mjs). Anteil HEAD_GRAZE gewählt, nicht gemessen.
    if (!rng.chance(HEAD_GRAZE)) return; // ganz verpasst – Ball fliegt weiter
    const v = hypot(ball.vel.x, ball.vel.z);
    const d2 = rotate(norm(ball.vel.x, ball.vel.z), rng.gauss() * 0.6);
    const k = rng.range(0.35, 0.7);
    ball.vel.x = d2.x * v * k;
    ball.vel.z = d2.z * v * k;
    ball.vel.y = rng.range(-0.5, 2);
    p.kickCooldown = 0.35;
    p.headAnim = 0.3;
    ball.lastTouch = p.id;
    ball.lastAction = 'header';
    m.lastTouchTeam = p.team;
    if (OFFSIDE_LAW.on) judgeKick(m, p, null, 'header');
    m.events.push({ type: 'header', playerId: p.id, onGoal: false, graze: true });
    return;
  }

  const s = attackDir(m, p.team);
  // Wohin geköpft wird: nicht bis in den Winkel eines Großfeldtors – ein Kopfball ist selten so platziert (HEAD_PLACE, Meter).
  const hs = headShot(m); // Kopfball aufs Tor (headshot.js), null = wie vorher
  const place = hs ? pitch.goalHalfWidth * hs.place : Math.min(pitch.goalHalfWidth * 0.8, HEAD_PLACE);
  const goal = { x: s * pitch.halfLength, z: rng.range(-place, place) };
  // Aufs Tor geköpft wird bis knapp hinter den Elfmeterpunkt (Großfeld 11 m) – fest 8 m hieß dort: nie.
  const nearGoal = dist2d(p.pos, goal) < Math.max(8, (pitch.penaltyDistance ?? 0) + 2 + headReach(m));
  let dir = nearGoal ? norm(goal.x - p.pos.x, goal.z - p.pos.z) : norm(s * 0.8 + p.facing.x * 0.2, p.facing.z * 0.5);
  dir = rotate(dir, rng.gauss() * ((nearGoal ? HEAD_AIM : 0.1) + 0.4 * (1 - skill)) * errScale(vs(m, p, 'heading')) * (monster ? 0.5 : 1));
  // Aufs Tor: Das Tempo der Flanke bleibt erhalten, der Kopf legt bis zu 4,5 m/s drauf (Sprung-/Standkopfball,
  // MDPI Appl. Sci. 14/946, 2024). Vorher immer 4–8 m/s – der Torwart hielt 14 von 22 Kopfbällen aufs Tor.
  const incoming = hypot(ball.vel.x, ball.vel.z);
  // Verteidiger köpft am eigenen Tor, ein Gegner im Nacken: Nicht jede Klärung geht sauber nach vorn. Der Ball wird
  // nur verlängert, behält seine Richtung (um bis zu etwa 30 Grad abgelenkt) und fliegt hinter die eigene Grundlinie
  // oder ins Seitenaus. Anteil gewählt, nicht gemessen: steigt mit Bedrängnis und sinkt mit Kopfballstärke.
  const own = -s;
  if (!nearGoal && ball.vel.x * own > 0 && p.pos.x * own > pitch.halfLength * 0.45 && incoming > 3) {
    const pressed = opponentNear(m, p, 2, { field: true, normal: true });
    if (pressed && rng.chance(HEAD_MISS * (1.3 - skill) * errScale(vs(m, p, 'heading')))) {
      const d2 = rotate(norm(ball.vel.x, ball.vel.z), rng.gauss() * 0.5);
      const v = Math.max(5, incoming * rng.range(0.6, 0.9));
      ball.vel.x = d2.x * v;
      ball.vel.z = d2.z * v;
      ball.vel.y = rng.range(1, 3);
      ball.lastTouch = p.id;
      ball.lastAction = 'header';
      m.lastTouchTeam = p.team;
      if (OFFSIDE_LAW.on) judgeKick(m, p, null, 'header');
      m.events.push({ type: 'header', playerId: p.id, onGoal: false });
      return;
    }
  }
  // Aufs Tor: vom Tempo der Flanke bleibt beim Umlenken nur ein Teil (HEAD_KEEP), der Kopf legt etwas drauf. Weg vom Tor
  // (Klärung der Abwehr, Ablage): weiter und höher als früher (4–8 m/s, 1–3 m/s hoch) – die Klärungen landeten wieder im
  // Strafraum, nach Ecken fiel so aus jeder sechsten ein Tor (real 2–4 %). Beides Spielwerte, eingemessen auf die
  // Verwertung von Kopfbällen aufs Tor (real 11–13 %: MLS 2011–2015, Frauen-WM 2019) und die Torquote nach Ecken
  // (scripts/corner-check.mjs).
  const clear = !nearGoal && p.pos.x * own > pitch.halfLength * 0.4; // am eigenen Tor
  const speed = nearGoal ? Math.min(incoming * (hs ? hs.keep : HEAD_KEEP) + 1.5 + 3 * skill + (monster ? 1.5 : 0), HEAD_VMAX) : clear ? HEAD_CLEAR.speed + 5 * skill : 4 + 4 * skill + (monster ? 1.5 : 0);
  ball.vel.x = dir.x * speed;
  ball.vel.y = nearGoal ? rng.range(-1.5, 0.5) : clear ? rng.range(HEAD_CLEAR.vy[0], HEAD_CLEAR.vy[1]) : rng.range(1, 3);
  ball.vel.z = dir.z * speed;
  ball.lastTouch = p.id;
  ball.lastAction = 'header';
  m.lastTouchTeam = p.team;
  if (OFFSIDE_LAW.on) judgeKick(m, p, null, 'header');
  p.facing = dir;
  if (nearGoal) {
    markShooter(m, p);
    // Für den Torwart ist ein Kopfball aufs Tor ein Schuss: Reaktionszeit und Entfernung zählen wie beim Fuß (keeperSaves).
    // Vorher blieb m.shotTime beim letzten Schuss stehen – aus 6 m hatte er dieselbe Zeit wie bei einem Fernschuss und hielt
    // 91 % der Kopfbälle aufs Tor (Großfeld, 80 Spiele); Kopfballtore: 4–7 % der Kopfbälle aufs Tor, real 11–13 % (siehe HEAD_VMAX).
    m.shotTime = m.time;
    m.shotFrom = { x: p.pos.x, z: p.pos.z };
    noteKeeper(m, p.team);
  }
  m.events.push({ type: 'header', playerId: p.id, onGoal: nearGoal });
}

// Harte Bälle in Hüft- bis Brusthöhe prallen vom Körper eines Gegners ab.
// Flache Schüsse blocken (Analyse 2026-12-21, docs/FIS-2.0-46-URSACHEN.md, ROADMAP 62): Geblockt wurde nur ein Ball in 0,7–1,7 m Höhe
// höchstens 0,4 m von der Körpermitte – flache Schüsse gingen durch jeden Verteidiger (2 % der Fernschüsse geblockt). Darum lohnte
// Draufhalten auch gegen eine Mauer (Stil Konter gegen Mauern: Tore +0,58, Schüsse +3,8). Mit Schalter SHOT_BLOCK: flacher Schuss
// (unter 0,7 m) bis reach m an einem Verteidiger vorbei wird mit Chance p (je Verteidiger und Schuss einmal) mit dem Bein geblockt.
// Mehr Verteidiger in der Schussbahn = öfter geblockt. Nur Großfeld. Spielwerte. An seit 2026-12-24 mit boxplay.js BOX_PLAY (Nutzerentscheid);
// reach 1 m = so weit reicht das gestreckte Bein im Bild (render/player/animate.js legBlockLayer).
// out: mit dieser Chance fälscht der Block den Ball ab, statt ihn zu stoppen (echt gehen 26 % der geblockten Schüsse zur Ecke, 8 % zum Einwurf ins Aus).
export const SHOT_BLOCK = { on: true, reach: 1, p: 1, out: 0.35 };
// Gestreift (Audit P2-13, docs/TAKTIK-KERN-30-ZUFALLSTORE.md): Der Block oben stoppt den Schuss oder lenkt ihn am Tor vorbei, deshalb fiel
// kein abgefälschtes Tor (0,2 %, echt 4,8 % der Tore, Lames 2018). Mit Schalter GRAZE berührt der Fuß ihn mit Chance p nur: Er fliegt mit
// anderer Richtung (bis turn Grad), etwas langsamer (keep) und höher oder flacher (up m/s) weiter, der Torwart ist auf dem falschen Fuß.
// Sonst bleibt es ein Schuss des Schützen; m.grazed merkt sich nur, wer dran war (geht er daneben, gibt es Ecke). Spielwerte.
export const GRAZE = { on: true, p: 0.35, turn: 15, keep: [0.7, 0.95], up: [-1, 1] };
function graze(m, c) {
  const { ball, rng } = m, a = (rng.range(-GRAZE.turn, GRAZE.turn) * Math.PI) / 180, k = rng.range(...GRAZE.keep), { x, z } = ball.vel;
  ball.vel.x = (x * Math.cos(a) - z * Math.sin(a)) * k;
  ball.vel.z = (x * Math.sin(a) + z * Math.cos(a)) * k;
  ball.vel.y += rng.range(...GRAZE.up);
  c.kickCooldown = Math.max(c.kickCooldown, 0.4); // er kam nur mit der Fußspitze dran
  m.grazed = { team: c.team, shot: m.shotTime };
  m.events.push({ type: 'deflected', playerId: c.id });
}
export function bodyBlock(m) {
  const { ball, rng } = m;
  const low = SHOT_BLOCK.on && ball.lastAction === 'shoot' && ball.pos.y < 0.7 && (m.pitch.base ?? m.pitch.id) === 'grossfeld';
  if (ball.holder || (ball.pos.y < 0.7 && !low) || ball.pos.y > 1.7 || ballSpeed(ball) < 7) return;
  for (const c of m.players) {
    if (c.team === m.lastTouchTeam || c.role === 'gk' || c.state === 'down') continue;
    if (low) {
      if (dist2d(c.pos, ball.pos) > SHOT_BLOCK.reach || c.blockTry === m.shotTime) continue;
      c.blockTry = m.shotTime;
      if (!rng.chance(SHOT_BLOCK.p)) continue;
      if (GRAZE.on && ball.vel.x * attackDir(m, c.team) < 0 && rng.chance(GRAZE.p)) return graze(m, c);
    } else if (dist2d(c.pos, ball.pos) > 0.4) continue;
    if (low && SHOT_BLOCK.out > 0 && rng.chance(SHOT_BLOCK.out) && deflect(m, c, m.lastTouchTeam)) {
      ball.lastTouch = c.id;
      ball.lastAction = 'block';
      m.lastTouchTeam = c.team;
      m.events.push({ type: 'block', playerId: c.id });
      return;
    }
    const side = rng.chance(0.5) ? 1 : -1;
    // Prallt ab und fällt vor die Füße – verliert fast den ganzen Schwung.
    ball.vel.x = -ball.vel.x * rng.range(0.05, 0.15);
    ball.vel.z = ball.vel.z * 0.15 + side * rng.range(0.5, 2);
    ball.vel.y = rng.range(0, 1.5);
    ball.lastTouch = c.id;
    ball.lastAction = 'block';
    m.lastTouchTeam = c.team;
    m.events.push({ type: 'block', playerId: c.id });
    return;
  }
}

// Ball am Fuß: Wer gerade dribbelt und dicht dran ist, behält den Ball. Ein Gegner,
// der nur hinläuft (oder blind draufhält), kommt selten dran – dafür gibt es
// Stochern und Grätsche. Gibt true zurück, wenn der Gegner leer ausgeht.
// Gameplay 2.0 (Punkt 19): Wer nur an den geführten Ball heranläuft, nimmt ihn seltener im Vorbeigehen mit – gemessen waren 29 % aller
// Ballbesitzwechsel solche Berührungen ohne Zweikampf („Gewühle“). Den Ball holt man sich mit Stochern oder Grätsche (tackles.js).
// mul: Faktor auf die Klauchance, retry: Sperre nach einem Fehlversuch (vorher 0,35 s). Spielwerte.
export const STEAL_CALM = { on: true, mul: 0.5, retry: 0.5 };
function shielded(m, p) {
  const { ball, rng } = m;
  if (ball.lastAction !== 'dribble' || ball.lastTouch === p.id) return false;
  const carrier = m.players.find((c) => c.id === ball.lastTouch);
  if (!carrier || carrier.team === p.team || carrier.state !== 'normal' || dist2d(carrier.pos, ball.pos) > REACH * 1.5) return false;
  // Körper (strength.js): Abschirmen im Stehen hängt am eigenen Körper (vorher fest 0,2), im Duell zählt der Unterschied.
  const shield = carrier.shielding ? STRENGTH_FX.shieldBase + STRENGTH_FX.shieldPerStrength * strengthOf(carrier) : 0;
  let steal = clamp(0.3 - defTired(p) + 0.3 * p.attrs.tackling - 0.3 * carrier.attrs.technique - shield - (carrier.id === m.controlledId ? 0.08 : 0) + STRENGTH_FX.duel * (strengthOf(p) - strengthOf(carrier)) + (FIGHTER.on && hasProfile(p, 'kaempfer') ? FIGHTER.steal : 0), 0.05, 0.5);
  // Ping-Pong-Bremse B (docs/agent/pingpong-audit-2026-10.md, Mechanismus 1): Wer den Ball gerade per Berührung gewonnen hat,
  // ist kurz geschützt – die Klauchance halbiert sich. Ohne Schutz nahm der Ex-Ballführer ihn im 0,35-s-Takt zurück.
  if (carrier.protectUntil > m.time) steal *= PINGPONG.protectedStealMul;
  if (STEAL_CALM.on && !carrier.shielding) steal *= STEAL_CALM.mul; // Abschirmen im Stand hat sein eigenes Körpermodell (STRENGTH_FX)
  if (rng.chance(steal)) return false;
  p.kickCooldown = STEAL_CALM.on ? STEAL_CALM.retry : 0.35;
  return true;
}

// Ballführung: Wer dribbelt und dicht dran ist, zieht den Ball sanft vor den eigenen
// Fuß – auch in Kurven. Technik entscheidet, wie eng; der gesteuerte Spieler bekommt
// etwas Hilfe. Gegner kommen nur über Stochern, Grätsche oder einen Fehler dran.
export function carryBall(m, dt) {
  const { ball } = m;
  if (ball.holder || ball.pos.y > 0.5 || ball.lastAction !== 'dribble') return;
  const c = m.players.find((p) => p.id === ball.lastTouch);
  if (!c || c.state !== 'normal' || c.role === 'gk' || c.shooting) return;
  const d = dist2d(c.pos, ball.pos);
  if (d > 1.1 || ballSpeed(ball) > 11) return;
  const human = c.id === m.controlledId;
  const grip = clamp(0.35 + 0.5 * soft(c.attrs.technique) + (human ? 0.3 : 0) + (hasTrait(c, 'ballsicher') ? 0.15 : 0) - 0.2 * (1 - c.stamina), 0.2, 1.1);
  const hold = staggers(m, c) ? grip * CONTACT.grip : grip;
  const ahead = 0.4 + 0.08 * len(c.vel.x, c.vel.z) / 6;
  const tx = c.pos.x + c.facing.x * ahead;
  const tz = c.pos.z + c.facing.z * ahead;
  const wantX = c.vel.x + (tx - ball.pos.x) * 4;
  const wantZ = c.vel.z + (tz - ball.pos.z) * 4;
  const k = 1 - Math.exp(-hold * 7 * dt);
  ball.vel.x += (wantX - ball.vel.x) * k;
  ball.vel.z += (wantZ - ball.vel.z) * k;
}

// Gerade gespielter Pass, ein Gegner steht dicht am Passgeber: Kommt der Ball an ihm vorbei?
// Früher bekam der nächste Gegner in Ballnähe den Ball einfach – rund vier von fünf
// abgefangenen Pässen waren so „geblockt", ganz gleich, wie gut Passgeber und Presser sind.
// Jetzt entscheidet das Duell: saubere, schnelle Ablage am Mann vorbei (Passwert) gegen
// Antizipation und Zugriff (Zweikampf), dazu Balltempo und ob er vor dem Ball steht oder
// nur daneben. Einmal je Pass und Gegner; kommt der Ball vorbei, ist er für diesen Ball raus.
const PASS_DUEL_TIME = 0.4;
function passBeatsPresser(m, c) {
  const { ball } = m;
  const lp = m.lastPass;
  if (!lp || ball.lastAction !== 'pass' || ball.lastTouch !== lp.playerId || c.team === lp.team || m.time - lp.time > PASS_DUEL_TIME) return false;
  lp.duel ??= {};
  if (lp.duel[c.id] === undefined) {
    const kicker = m.players.find((q) => q.id === lp.playerId);
    if (!kicker) return false;
    const bs = ballSpeed(ball);
    const dx = c.pos.x - ball.pos.x;
    const dz = c.pos.z - ball.pos.z;
    const ahead = (dx * ball.vel.x + dz * ball.vel.z) / ((len(dx, dz) || 1) * (bs || 1)); // 1 = mitten im Weg
    const block = clamp(0.55 - defTired(c) + 0.5 * (cap1(c.attrs.tackling) - 0.5) - 0.7 * (cap1(kicker.attrs.passing) - 0.5) + contest(c.attrs.tackling, kicker.attrs.passing, 0.6) + 0.2 * ahead - 0.03 * (bs - 9) + (FIGHTER.on && hasProfile(c, 'kaempfer') ? FIGHTER.block : 0), 0.1, 0.92);
    lp.duel[c.id] = !m.rng.chance(block);
  }
  if (!lp.duel[c.id]) return false;
  c.kickCooldown = Math.max(c.kickCooldown, 0.3);
  return true;
}

// Abgefälscht: Ein Gegner kommt an einen harten Ball, der aufs eigene Tor fliegt, und kann ihn nicht
// kontrollieren. Ein streifender Kontakt wirft den Ball nicht zurück (das war die frühere Abprallregel,
// Faktor -0,35), sondern lenkt ihn aus der Richtung ab: er behält den größeren Teil von Tempo und
// Richtung. So gehen abgefälschte Schüsse, Flanken und Pässe auch mal hinter die eigene Grundlinie
// (Ecke) oder zur Seite (Einwurf). Die Spanne (Ablenkwinkel, 45–75 % des Tempos) ist gewählt, nicht gemessen.
export const DEFLECT = { wideMin: 1.5, wideMax: 7, keepMin: 0.45, keepMax: 0.75 };
function deflect(m, p, prevTeam) {
  const { ball, rng } = m;
  if (prevTeam === null || prevTeam === p.team || m.pitch.boundary !== 'lines') return false; // nur Plätze mit Linien (dort gibt es Ecken)
  const own = -attackDir(m, p.team); // Richtung des eigenen Tors
  if (ball.vel.x * own <= 0 || p.pos.x * own <= 0) return false; // nur Bälle aufs eigene Tor, in der eigenen Hälfte
  const keep = rng.range(DEFLECT.keepMin, DEFLECT.keepMax);
  // Wohin: an den Pfosten vorbei (Zielpunkt auf der Grundlinie neben dem Tor), aber nicht mehr als etwa 85 Grad
  // aus der Flugrichtung gedreht. Ein Ball, der abgefälscht wird und doch ins Tor geht, ist selten (Eigentor).
  const gx = own * m.pitch.halfLength;
  const wide = m.pitch.goalHalfWidth + rng.range(DEFLECT.wideMin, DEFLECT.wideMax);
  const inc = norm(ball.vel.x, ball.vel.z);
  const toward = (zt) => norm(gx - p.pos.x, zt - p.pos.z);
  // Die Seite, die näher an der Flugrichtung liegt (weniger Drehung).
  const cosOf = (v) => v.x * inc.x + v.z * inc.z;
  const dPos = toward(wide);
  const dNeg = toward(-wide);
  let d = cosOf(dPos) > cosOf(dNeg) ? dPos : dNeg;
  if (rng.chance(0.3)) d = d === dPos ? dNeg : dPos; // auch die andere Seite kommt vor
  if (cosOf(d) < 0.09) d = norm(inc.x + d.x * 0.5, inc.z + d.z * 0.5);
  // Mit Luftwiderstand (BALL_AIR) kommt der Schuss langsamer an und der abgefälschte Ball verhungert vor der Linie: wie beim Torwart
  // (bsK) mit dem Tempo ohne Widerstand rechnen und den Weg bis zur Linie mitgeben (vorher 7er-Rasen 1,25 → 0,92 Ecken nach Block).
  const sinceShot = m.time - (m.shotTime ?? -9);
  const inK = m.shotFrom && sinceShot < 3 ? airKeep(dist2d(m.shotFrom, p.pos)) : 1;
  const h = hypot(ball.vel.x, ball.vel.z) * keep * inK * airKeep(Math.abs(gx - p.pos.x));
  ball.vel.x = d.x * h;
  ball.vel.z = d.z * h;
  ball.vel.y = (1 + rng.next() * 3) * (m.pitch.flatPlay ? 0.4 : 1); // vom Schienbein oder Fuß auch mal hoch (Halle: kaum)
  ball.lastAction = 'block'; // kein Ballführen danach
  return true;
}

export function dribbleTouch(m) {
  const { ball, rng, pitch } = m;
  if (ball.holder || ball.pos.y > 0.7) return;
  let p = null;
  let best = REACH * 0.8;
  for (const c of m.players) {
    // Den eigenen Ball, den man gerade überläuft, darf man auch direkt wieder berühren.
    const catching = c.id === ball.lastTouch && ball.lastAction === 'dribble' && ballSpeed(ball) < len(c.vel.x, c.vel.z);
    if ((c.kickCooldown > 0 && !catching) || c.state !== 'normal' || fooled(m, c)) continue;
    const d = dist2d(c.pos, ball.pos);
    if (d < best) {
      best = d;
      p = c;
    }
  }
  if (!p) return;

  if (passBeatsPresser(m, p)) return;
  if (shielded(m, p)) return;

  // Ball am Fuß, Gegner vor sich: Wer es draufhat, versucht einen Trick.
  const own = ball.lastTouch === p.id && ball.lastAction === 'dribble';
  if (own && ballSpeed(ball) < 9 && tryTrick(m, p)) {
    m.events.push({ type: 'touch', playerId: p.id });
    return;
  }

  const tech = vs(m, p, 'technique');
  const fatigue = 1 - p.stamina;
  const calm = hasTrait(p, 'ballsicher') || hasTrait(p, 'ex_profi') ? 0.5 : 1;
  const bs = ballSpeed(ball);
  const prevTeam = m.lastTouchTeam, prevAction = ball.lastAction;
  p.kickCooldown = 0.2 + rng.next() * 0.12;
  // Über den Fuß gesprungen (nerves.js, Punkt 31): Auf holprigem Boden rutscht ein rollender Pass unter dem Fuß durch.
  const rough = HUMAN.on && !own && ball.pos.y < 0.2 && bs > 2.5 && bs < 12 && roughness(pitch.surface) >= HUMAN.roughMin ? roughness(pitch.surface) : 0; // nur auf schlechtem Boden (Asche, Wiese)
  if (rough > 0 && rng.chance(HUMAN.underFoot * rough * (1.1 - cap1(tech)) * calm)) {
    p.kickCooldown = 0.5;
    ball.vel.x *= 0.9;
    ball.vel.z *= 0.9;
    m.events.push({ type: 'miscontrol', playerId: p.id, kind: 'unterfuss' });
    p.badTouchAt = m.time; // für Pressingauslöser (intent.js trigger), sonst ungenutzt
    return;
  }
  // Ping-Pong-Bremse A + B (docs/agent/pingpong-audit-2026-10.md, Mechanismus 1, Varianten „losslock“ und „winlock“):
  // Wer den Ball per Berührung vom Gegner holt, ist kurz geschützt (B, siehe shielded); der Verlierer darf ihn
  // PINGPONG.loserLock lang nicht per Berührung zurückholen (A). Rein zeitliche Sperren, kein Zufallsstrom.
  const loser = ball.lastTouch != null ? m.players.find((q) => q.id === ball.lastTouch) : null;
  if (loser && loser.team !== p.team) {
    loser.kickCooldown = Math.max(loser.kickCooldown, PINGPONG.loserLock);
    p.protectUntil = m.time + PINGPONG.winnerProtect;
  }
  ball.lastTouch = p.id;
  ball.lastAction = 'dribble';
  m.events.push({ type: 'touch', playerId: p.id });
  m.lastTouchTeam = p.team;
  if (m.pendingSwitch && p.id === m.pendingSwitch.receiver) setControlled(m, p.id);
  // Pass des Gegners im eigenen Strafraum geblockt oder abgefangen: manchmal ins Toraus (boxplay.js).
  if (prevTeam != null && prevTeam !== p.team && prevAction === 'pass' && boxOut(m, p, bs > 9 ? 'cut' : 'take')) return;

  // Harte Bälle verspringen gerne mal.
  const pControl = sure(clamp(0.45 + 0.5 * cap1(tech) - (bs - 9) * 0.03, 0.2, 0.98), tech);
  // Erste Ballberührung nach Lage (firsttouch.js FIRST_TOUCH): Orientierung, Druck, Flughöhe, schwacher Fuß. Aus = wie vorher.
  const ftFail = FIRST_TOUCH.on && !own ? touchFail(m, p, bs, 1 - pControl) : null;
  if (ftFail != null ? ftFail > 0 && rng.chance(ftFail) : bs > 9 && !rng.chance(pControl)) {
    if (deflect(m, p, prevTeam)) return;
    ball.vel.x *= -0.35;
    ball.vel.z = ball.vel.z * -0.35 + rng.gauss() * 2;
    ball.vel.y = 0.5 + rng.next() * 1.5;
    m.events.push({ type: 'miscontrol', playerId: p.id });
    p.badTouchAt = m.time; // für Pressingauslöser (intent.js trigger), sonst ungenutzt
    return;
  }

  const speed = len(p.vel.x, p.vel.z);
  // Annahme im Entgegenlaufen (Trägheit, INERTIA): Wer dem Ball entgegenkommt, aber Richtung Tor weiter will, lässt ihn
  // abtropfen, statt ihn in die eigene Laufrichtung – zurück zum Passgeber und dem Gegner in die Füße – mitzunehmen.
  const meet = INERTIA.on && !own && p.dribbleDir && p.dribbleDir.x * p.facing.x + p.dribbleDir.z * p.facing.z < 0;
  if (speed < 0.6 || meet) {
    ball.vel.x *= 0.15;
    ball.vel.z *= 0.15;
    ball.vel.y = 0;
    return;
  }
  let dir = p.dribbleDir ?? p.facing;
  if (p.dribbleDir && dir.x * p.facing.x + dir.z * p.facing.z < 0) dir = p.facing;
  // An Wand und Auto dribbelt die KI entlang oder weg, statt sich in der Ecke festzulaufen.
  const wall = wallPush(pitch, ball.pos);
  if (wall.near && p.id !== m.controlledId) {
    let dx = dir.x;
    let dz = dir.z;
    if (wall.x && dx * wall.x < 0.3) dx = wall.x * 0.8;
    if (wall.z && dz * wall.z < 0.3) dz = wall.z * 0.8;
    dir = norm(dx, dz);
  }
  // Die KI führt den Ball an der Seitenlinie nach innen statt ins Aus.
  if (pitch.boundary === 'lines' && p.id !== m.controlledId && Math.abs(ball.pos.z) > pitch.halfWidth - 2.5 && dir.z * ball.pos.z > 0) {
    dir = norm(dir.x || attackDir(m, p.team), -Math.sign(ball.pos.z) * 0.4);
  }
  // Der gesteuerte Spieler führt den Ball etwas enger (Spielhilfe für den Menschen).
  const assist = p.id === m.controlledId ? 0.6 : 1;
  dir = rotate(dir, rng.gauss() * ((0.04 + 0.18 * (1 - cap1(tech))) * errScale(tech) + 0.08 * STAMINA.skill * fatigue) * calm * assist);
  // Kurze Ballberührungen: der Ball läuft nur knapp vor dem Spieler her.
  const touch = speed * (1.0 + 0.1 * (1 - cap1(tech)) * assist) + 0.3 + 0.4 * (1 - cap1(tech)) * assist;
  ball.vel.x = dir.x * touch;
  ball.vel.z = dir.z * touch;
  ball.vel.y = rng.chance(pitch.surface.bumpiness) ? 1 + rng.next() * 1.5 : 0;
}
