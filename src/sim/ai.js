// KI: Wer läuft an, wer sichert ab, wer deckt, wer läuft sich frei.
import { BONUS_SIM, hasBonus } from './bonus.js';
import { cap1, errScale, soft, sure, vs } from './skill.js';
import { clamp, dist2d, hypot, len, norm } from '../core/math.js';
import { hasTrait } from '../data/traits.js';
import { BALL_AIR, BALL_RADIUS, BOARD_BOUNCE, ballSpeed, flightPath, rollDistance } from './ball.js';
import { attackDir, clampToPitch, distToSegment, getPlayer, wallPush } from './players.js';
import { heeds } from './coach.js';
import { HAND_ZONE, INERTIA, inHandZone, keeperBox, shortGame } from './actions.js';
import { cutsInside, HABITS } from './habits.js';
import { adherence, commitment, styleOf } from './plan.js';
import { fooled } from './tricks.js';
import { hasProfile } from './profiles.js';
import { backToGoal, comboK, comboReturn, comboRun, considerCombo, cutbackMate, layoffMate, shotOn } from './combos.js';
import { MIND, MIND_FX, mindWeak } from './mind.js';
import { LEVEL_TOL } from './offside.js';

// „Stürmer lässt sich fallen": wie weit die Spitze entgegenkommt (0 … 1). Gleitend statt einer harten
// Schwelle – die Umsetzung sinkt mit der Kraft (fwdDrop 0,51 → 0,48 nach wenigen Minuten). Kombinieren
// (fwdDrop ≈ 0,2) bleibt bei ≈ 0, der Befehl (≈ 0,5) bei 1.
const dropK = (st) => clamp((st.fwdDrop - 0.2) / 0.25, 0, 1);
// Ab hier gilt man als „außen" (Anteil der halben Breite); die Zählung der Angriffsseiten
// (matchlog.js, laneOf) nimmt 0,33.
export const WIDE_LANE = 0.4;
// So weit gehen die Außen im Ballbesitz raus (Anteil der halben Breite; Stellschraube, gemessen mit wing-audit).
export const STRETCH = 0.8;
// Aus spitzem Winkel (außerhalb des Torraums verlängert) wird nur bis zu dieser Entfernung geschossen (m).
export const ACUTE_SHOT = 12;
// Ab hier (Vielfaches der halben Torbreite von der Mitte) gilt der Winkel als spitz.
export const ACUTE_Z = 3;
// Ab hier (Anteil der halben Länge in der gegnerischen Hälfte) laufen Spitze und ballferner Außen in den Strafraum, wenn der Ball außen ist.
export const BOX_RUN_FROM = 0.2;
const LURK_GAP = 8; // m Platz hinter der gegnerischen Abwehr, ab dem der Stürmer vorne lauert
const CAUGHT_TIME = 0.7; // s: so lange ist nach dem Ballverlust raus, wer vor dem Ball stand

// Mannschaftsteile (Gameplay 2.0, Punkt 25). LINES: Die Abwehrkette hält eine gemeinsame Linie (nur mit Abseits, pitch.offside) –
// Höhe = Mittel ihrer Zonen, aber hinter dem Ball: gapPressed Meter, wenn der Ballführende unter Druck ist (ein eigener Spieler
// näher als pressDist), sonst gapFree (ungestört mit Blick nach vorn: Linie fällt). Nach einem Rückpass des Gegners rückt sie
// step Meter auf (für stepTime s). Im eigenen Drittel (deep, Anteil der halben Länge) wird normal gedeckt.
// Pressing-Auslöser (Rückpass, verspringende Annahme, Seitenlinie: zweiter und dritter Mann drauf) wurden gebaut und gemessen
// (2026-11-20, 60 Spiele je Platz): Ballgewinne in der gegnerischen Hälfte unverändert (Rasenplatz 15,5 / 15,5) – wieder entfernt.
export const LINES = { on: true, gapPressed: 2, gapFree: 7, pressDist: 3.5, step: 3, stepTime: 1.5, deep: 0.45 };

// Rückpass des Gegners (für LINES): einmal je Pass merken, wann und für wen.
function noteBackPass(m) {
  const pass = m.pass;
  if (!pass || pass.seenBack || m.time - pass.time > 0.1) return;
  pass.seenBack = true;
  const s = attackDir(m, pass.team);
  if (m.ball.vel.x * s < -2) (m.backPass ??= [-9, -9])[pass.team] = m.time;
}

// Gemeinsame Abwehrlinie (LINES): setzt die x-Werte der Verteidiger-Aufträge (zone/mark) auf eine Linie.
function holdLine(m, team, s, skip) {
  const { pitch, ball } = m;
  if (!LINES.on || !pitch.offside) return;
  const bx = ball.pos.x * s;
  if (bx < -pitch.halfLength * LINES.deep) return; // vor dem eigenen Tor: normal decken
  const defs = m.players.filter((p) => p.team === team && p.role === 'def' && !skip.has(p.id) && (m.tactics[p.id]?.type === 'zone' || m.tactics[p.id]?.type === 'mark'));
  if (defs.length < 2) return;
  let L = defs.reduce((a, p) => a + m.tactics[p.id].x * s, 0) / defs.length;
  if (m.time < (m.lineStep?.[team] ?? -9)) L += LINES.step;
  const pressured = m.players.some((p) => p.team === team && dist2d(p.pos, ball.pos) < LINES.pressDist);
  L = Math.min(L, bx - (pressured ? LINES.gapPressed : LINES.gapFree));
  L = Math.max(L, -pitch.halfLength * 0.74);
  for (const p of defs) m.tactics[p.id].x = L * s;
}
const BIG_PITCH_HL = 30; // halbe Länge (m), ab der die Schussreichweite gedeckelt wird (Sportplatz, Großfeld, Stadion)
const BIG_RANGE_CAP = 30; // m: größte Schussreichweite auf großen Plätzen (gemessen, 40 Spiele Großfeld: Median ~24 m, p90 ~28 m)
// Balancing-QA V4 (Torarmut I2): Schussreichweite auf großen Plätzen als schaltbare Schicht. Aus = BIG_RANGE_CAP wie vorher.
// cap ist ein Spielwert, gemessen in docs/BALANCING-QA-12-V4-ATTACK.md.
export const SHOT_RANGE = { on: false, cap: 30 };
const BIG_LONG_EXTRA = 0; // m: Distanzschuss-Band über der Reichweite – dort 0 (die Reichweite selbst ist schon der Fernschuss)

// Schwierigkeitsgrad: Nur der Gegner des Menschen spielt klüger oder nachsichtiger –
// schneller entscheiden, entschlossener in den Zweikampf, öfter der kluge Pass.
// Werte der Spieler bleiben unangetastet.
const SKILL = { easy: 0.7, normal: 1, hard: 1.25 };
// Reaktionszeit des Torwarts: Stärke, dazu der Schwierigkeitsgrad beim Gegner-Keeper.
export const keeperReaction = (m, p) => (0.14 + (1 - cap1(p.attrs.keeping)) * 0.14) * (aiSkill(m, p) < 1 ? 1.35 : aiSkill(m, p) > 1 ? 0.85 : 1);
export const aiSkill = (m, p) => (m.humanTeam !== null && p.team !== m.humanTeam ? SKILL[m.difficulty] ?? 1 : 1);

// Einmal pro Schritt: Rollen für beide Teams verteilen.
//   chaser – geht auf den Ball
//   cover  – sichert zwischen Ball und eigenem Tor ab
//   mark   – deckt einen Gegenspieler (torseitig)
//   support – läuft sich frei (bei eigenem Ballbesitz)
export function updateTactics(m, dt) {
  const { ball, pitch } = m;
  const target = { x: ball.pos.x + ball.vel.x * 0.3, z: ball.pos.z + ball.vel.z * 0.3 };
  const human = getPlayer(m, m.controlledId);
  const holder = ball.holder && getPlayer(m, ball.holder);
  const possession = holder ? holder.team : m.lastTouchTeam;
  // Ballverlust merken: Wer in dem Moment vor dem Ball stand, ist kurz aus dem Spiel
  // (umdrehen, zurücklaufen) – er presst nicht sofort mit (siehe caught unten).
  if (possession != null && m.lastPossession != null && possession !== m.lastPossession) (m.lostAt ??= [-9, -9])[m.lastPossession] = m.time;
  m.lastPossession = possession;
  m.tactics = Object.create(null);
  m.looseSpot = [null, null];
  // Wie lange führt der aktuelle Ballführende den Ball schon? (CARRY_PASS)
  if (!m.carry || m.carry.id !== ball.lastTouch) m.carry = { id: ball.lastTouch, t0: m.time };
  considerCombo(m, keeperBox(pitch).depth);
  // Letzte Linie je Team (x des hintersten Feldspielers) – für Läufe in die Tiefe.
  m.defLine = [0, 1].map((t) => {
    const ts = attackDir(m, t);
    let min = Infinity;
    for (const p of m.players) if (p.team === t && p.role !== 'gk' && p.pos.x * ts < min) min = p.pos.x * ts;
    return Number.isFinite(min) ? min * ts : 0;
  });

  noteBackPass(m);
  for (let team = 0; team < 2; team++) {
    const s = attackDir(m, team);
    const ownGoal = { x: -s * pitch.halfLength, z: 0 };
    // Umschaltmoment: Kurz nach dem Ballverlust sind die, die vor dem Ball standen, noch
    // auf dem Rückweg. Wer sich nach vorn reingeworfen hat, hat davon mehr.
    const lost = m.lostAt?.[team] ?? -9;
    // Stellungsspiel (mind.js, Fehler-Modell): wer schwach steht, braucht länger zurück in die Position.
    const caughtUp = (p) => m.time - lost < (MIND.on ? CAUGHT_TIME * (1 + MIND_FX.caught * mindWeak(p, 'positioning')) : CAUGHT_TIME) && (p.pos.x - ball.pos.x) * s > 1.5;
    const pool = m.players
      .filter((p) => p.team === team && p.role !== 'gk' && p.id !== m.controlledId && !caughtUp(p))
      .sort((a, b) => dist2d(a.pos, target) - dist2d(b.pos, target));
    // Sie sprinten zurück in ihre Position gegen den Ball – pressen nicht mit, aber es kostet Kraft.
    for (const p of m.players) if (p.team === team && p.role !== 'gk' && p.id !== m.controlledId && caughtUp(p)) {
      const a = anchor(m, p, false);
      m.tactics[p.id] = { type: 'zone', ...clampToPitch(pitch, a.x, a.z) };
    }

    // Hält der gegnerische Torwart den Ball, zieht sich das Team aus seinem Raum zurück.
    // Kurz nach dem Abwurf gilt die Zone noch – sonst wird der kurze Wurf sofort abgefangen.
    const rel = m.keeperRelease;
    const fresh = rel && rel.team !== team && m.time - rel.time < 0.8 ? getPlayer(m, rel.id) : null;
    const oppKeeper = holder && holder.team !== team && holder.role === 'gk' ? holder : fresh;
    let chaser = oppKeeper ? null : pool[0] ?? null;
    // Offener Pass ans eigene Team: Der Adressat holt sich den Ball, kein anderer rennt dazwischen.
    const receiver = incomingPass(m, team);
    if (receiver) chaser = null;
    // Wer den Ball am Fuß hat, bleibt dran – auch wenn ein Mitspieler näher an der Stelle
    // steht, wo der Ball gleich ist. Sonst entscheidet keiner, und der Ball ist weg.
    const owner = !receiver && !oppKeeper ? getPlayer(m, ball.lastTouch) : null;
    if (owner && owner !== chaser && owner.team === team && owner.state === 'normal' && pool.includes(owner) && dist2d(owner.pos, ball.pos) < 1.3 && ballSpeed(ball) < 9) chaser = owner;
    // Pass in die Tiefe des Gegners: Die Abwehr braucht einen Moment, bis sie umschaltet.
    if (m.pass?.through && m.pass.team !== team && m.time - m.pass.time < m.pass.react) chaser = null;
    // Im eigenen Team läuft die KI nur an, wenn der gesteuerte Spieler weit weg ist.
    // Abpraller antizipieren (Gameplay 2.0, Punkt 21): Nach Block, Abwehr, Grätsche oder Kopfball geht hin, wer den
    // freien Ball zuerst erreicht – und zwar dorthin, wo er ihn erreicht, statt dem Ball hinterherzulaufen.
    if (ANTICIPATE.on && chaser && chaser !== owner && !receiver && !ball.holder && LOOSE_ACTIONS.has(ball.lastAction)
      && (ballSpeed(ball) > ANTICIPATE.minSpeed || ball.pos.y > 0.5)) {
      let best = null;
      for (const q of pool.slice(0, ANTICIPATE.pool)) {
        const r = reachSpot(m, q, ANTICIPATE.react + (MIND.on ? MIND_FX.react * mindWeak(q, 'anticipation') : 0)); // Antizipation: wer schwach liest, startet später (mind.js)
        if (!best || r.t < best.t) best = { q, ...r };
      }
      if (best) { chaser = best.q; m.looseSpot[team] = best.spot; }
    }
    if (human && team === m.humanTeam && chaser && !(dist2d(chaser.pos, target) < dist2d(human.pos, target) - 2.5)) chaser = null;
    if (holder && holder.team === team) chaser = null;
    m.chasers[team] = chaser?.id ?? null;
    const rest = pool.filter((p) => p !== chaser);

    if (possession !== null && possession !== team) {
      // Absichern: Wer am schnellsten zwischen Ball und Tor kommt, macht das –
      // nicht einfach der Nächste am Ball.
      const dirG = norm(ownGoal.x - ball.pos.x, ownGoal.z - ball.pos.z);
      const dG = Math.min(3.5, dist2d(ball.pos, ownGoal) * 0.5);
      const coverPt = { x: ball.pos.x + dirG.x * dG, z: ball.pos.z + dirG.z * dG };
      rest.sort((a, b) => dist2d(a.pos, coverPt) - dist2d(b.pos, coverPt));
      const cover = rest.shift();
      if (cover) {
        const dir = norm(ownGoal.x - ball.pos.x, ownGoal.z - ball.pos.z);
        const d = Math.min(3.5, dist2d(ball.pos, ownGoal) * 0.5);
        // Lenken: Der Absichernde stellt den Weg nach innen zu (nach außen lenken) bzw. bleibt in der Mitte (Zentrum zumachen).
        const fun = styleOf(m, team).funnel;
        const fn = funnelOf(pitch);
        const fade = funnelFade(pitch, ball.pos, ownGoal);
        const inside = fun === 'wide' && Math.abs(ball.pos.z) > 1.5 ? -Math.sign(ball.pos.z) * fn.inside * pitch.halfWidth * fade : 0;
        const cz = ball.pos.z + dir.z * d + inside;
        m.tactics[cover.id] = { type: 'cover', ...clampToPitch(pitch, ball.pos.x + dir.x * d, fun === 'centre' ? cz * (1 - (1 - fn.centre) * fade) : cz) };
      }
      // Zonendeckung: Jeder bleibt in seinem Raum (Ankerpunkt aus dem System) und
      // übernimmt den Gegner, der dort auftaucht – statt quer über den Platz
      // seinem Mann hinterherzulaufen.
      const carrier = ball.lastTouch;
      const opponents = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.id !== carrier);
      const taken = new Set();
      const st = styleOf(m, team);
      // Hohes Pressing: Gegenspieler früher und enger aufnehmen – kurze Anspielstationen zustellen.
      const zone = clamp(pitch.halfLength * 0.22, 4, 6.5) * (st.pressZone === 'high' ? 1.4 : 1);
      // Pressing: Der Nächste zum Ball geht zusätzlich drauf. Mittleres Pressing erst,
      // wenn der Gegner aus seinem Drittel heraus ist; hohes Pressing überall und
      // aus größerer Entfernung.
      const ballAdv = (ball.pos.x * s) / pitch.halfLength;
      const pressHere = !st.pressZone || st.pressZone === 'high' || ballAdv < 1 / 3;
      // Einer bleibt immer hinten: im 4 gegen 4 geht der Absichernde nicht mit.
      const pressers = new Set();
      // Rückpass des Gegners: Die Abwehrlinie rückt auf (LINES).
      if (LINES.on && m.time - (m.backPass?.[1 - team] ?? -9) < 0.1 && !(m.lineStep?.[team] > m.time)) (m.lineStep ??= [-9, -9])[team] = m.time + LINES.stepTime;
      if (st.press && pressHere && rest.length > (st.pressZone === 'high' && pool.length >= 4 ? 1 : 2)) {
        const second = rest.reduce((a, b) => (dist2d(b.pos, ball.pos) < dist2d(a.pos, ball.pos) ? b : a));
        if (dist2d(second.pos, ball.pos) < (st.pressZone === 'high' ? 14 : st.pressZone === 'mid' ? 11 : 9)) {
          // Nach außen lenken: auch der zweite Mann stellt den Weg nach innen zu.
          const sIn = st.funnel === 'wide' && Math.abs(ball.pos.z) > 1.5 ? -Math.sign(ball.pos.z) * funnelOf(pitch).inside * pitch.halfWidth * funnelFade(pitch, ball.pos, ownGoal) : 0;
          m.tactics[second.id] = { type: 'mark', ...clampToPitch(pitch, ball.pos.x, ball.pos.z + sIn) };
          pressers.add(second.id);
          rest.splice(rest.indexOf(second), 1);
        }
      }
      const order = [...rest].sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
      for (const p of order) {
        const a = anchor(m, p, false);
        // Der lauernde Stürmer übernimmt keinen Gegenspieler – er bleibt vorne im Raum.
        if (lurking(m, p) > 0.5) {
          m.tactics[p.id] = { type: 'zone', ...clampToPitch(pitch, a.x, a.z) };
          continue;
        }
        let best = null;
        let bestD = zone;
        for (const o of opponents) {
          if (taken.has(o.id)) continue;
          const d = dist2d(o.pos, a);
          if (d < bestD) {
            bestD = d;
            best = o;
          }
        }
        if (!best) {
          m.tactics[p.id] = { type: 'zone', ...clampToPitch(pitch, a.x, a.z) };
          continue;
        }
        taken.add(best.id);
        const dir = norm(ownGoal.x - best.pos.x, ownGoal.z - best.pos.z);
        let gap = (st.pressZone === 'high' ? 1 : 1.5) * (hasBonus(best, 'star') ? BONUS_SIM.starMark : 1); // Star der Liga: enger decken (bonus.js)
        // Nach außen lenken: Die Mitte wird eng gedeckt, auf den Außen bleibt Abstand – dorthin gehen die Anspiele.
        if (st.funnel === 'wide') gap *= Math.abs(best.pos.z) > pitch.halfWidth * FUNNEL_WING ? funnelOf(pitch).loose : FUNNEL_TIGHT;
        let mz = best.pos.z + dir.z * gap;
        // Zentrum zumachen: Deckungen rücken zur Mitte, außen bleibt Platz.
        if (st.funnel === 'centre') mz *= 1 - (1 - funnelOf(pitch).centre) * funnelFade(pitch, best.pos, ownGoal);
        m.tactics[p.id] = { type: 'mark', ...clampToPitch(pitch, best.pos.x + dir.x * gap, mz) };
      }
      // Hohes Pressing: In der gegnerischen Hälfte geht auch der Absichernde mit drauf.
      if (st.pressZone === 'high' && ballAdv > 0.2 && cover && pool.length >= 5 && m.tactics[cover.id]?.type === 'cover') m.tactics[cover.id] = { type: 'mark', ...clampToPitch(pitch, ball.pos.x, ball.pos.z) };
      // Abwehrkette auf eine Linie (nicht der Ballnächste, nicht der Absichernde, nicht der zweite Presser).
      holdLine(m, team, s, new Set([chaser?.id, cover?.id, ...pressers]));
      // Stellungsspiel (mind.js, Fehler-Modell): Wer schwach steht, schaut zum Ball und wird von ihm angezogen – er verlässt seinen
      // Raum bzw. seinen Mann um den Anteil pull · Schwäche des Wegs zum Ball. Wer gut steht, bleibt auf dem Punkt von oben.
      if (ZONE_SHIFT.on && ZONE_SHIFT.pull) for (const p of order) {
        const t = m.tactics[p.id];
        if (t?.type !== 'zone' && t?.type !== 'mark') continue;
        Object.assign(t, clampToPitch(pitch, t.x + (ball.pos.x - t.x) * ZONE_SHIFT.pull, t.z + (ball.pos.z - t.z) * ZONE_SHIFT.pull));
      }
      if (MIND.on) for (const p of order) {
        const t = m.tactics[p.id];
        const w = mindWeak(p, 'positioning');
        if (!w || (t?.type !== 'zone' && t?.type !== 'mark')) continue;
        Object.assign(t, clampToPitch(pitch, t.x + (ball.pos.x - t.x) * MIND_FX.pull * w, t.z + (ball.pos.z - t.z) * MIND_FX.pull * w));
      }
      // Weiter Einwurf des Gegners (longThrowPlan): Wie bei der Ecke stellen sich die Nächsten torseitig in die Zonen, in die seine
      // Angreifer laufen. Ohne Deckung fiel nach 14,7 % der weiten Einwürfe ein Tor (Sportplatz, 200 Spiele) – mehr als nach Ecken.
      const osp = m.setPiece;
      if (osp?.type === 'throwin' && osp.team !== team && !osp.taken && osp.longPlan) {
        const used = new Set();
        for (const z of longThrowSpots(m, osp.team, osp.longPlan)) {
          const d = pool.filter((q) => q.role !== 'gk' && !used.has(q.id)).sort((a, b) => dist2d(a.pos, z) - dist2d(b.pos, z))[0];
          if (!d) break;
          used.add(d.id);
          m.tactics[d.id] = { type: 'mark', ...clampToPitch(pitch, z.x + Math.sign(ownGoal.x - z.x) * 1.0, z.z) }; // einen Meter torseitig
        }
      }
    } else {
      // Ecke fürs eigene Team: rein in den Strafraum – erster Pfosten, langer Pfosten,
      // Elfmeterpunkt, Strafraumkante.
      const sp = m.setPiece;
      // Einlaufen (ROADMAP 11.18 Punkt 6): Bis zur Ausführung warten die Angreifer ein Stück vor ihrem Platz (cornerStart), mit
      // dem Schuss sprinten sie hinein – bis zum ersten Kontakt (höchstens CORNER_RUN.window Sekunden), danach spielt jeder wie
      // vorher weiter. Ein fester Einlauf von 1,4 s hielt die Angreifer zu lange im Strafraum: Tore nach Ecken (Großfeld, 120 Spiele)
      // 7,4 → 12,4 %, fast alle aus Abprallern 2–6 s nach der Ecke.
      const cornerWait = sp && sp.type === 'corner' && sp.team === team && !sp.taken && m.time - sp.time < 6;
      const cornerGo = sp && sp.type === 'corner' && sp.team === team && sp.taken && ball.lastTouch === sp.takerId && m.time - (sp.takenAt ?? -99) < CORNER_RUN.window;
      const boxSpots = cornerWait ? cornerSpots(m, team).map((q) => cornerStart(m, team, q)) : cornerGo ? cornerSpots(m, team) : null;
      // Eigener Einwurf: Zwei Mitspieler bieten sich an – einer kurz, einer die Linie entlang (throwInOffers).
      const ownThrow = sp && sp.type === 'throwin' && sp.team === team && !sp.taken;
      const longPlan = ownThrow ? longThrowPlan(m, sp) : null;
      const offers = ownThrow && !longPlan ? throwInOffers(m, team, rest) : null;
      // Weiter Einwurf geplant: die vordersten Nicht-Verteidiger laufen in den Strafraum (longThrowSpots).
      const longRunners = new Set();
      if (longPlan) {
        const spots = longThrowSpots(m, team, longPlan);
        const runners = rest.filter((p) => p.role !== 'def' && p.id !== sp.takerId).sort((a, b) => dist2d(a.pos, longPlan) - dist2d(b.pos, longPlan)).slice(0, spots.length);
        runners.forEach((p, i) => (longRunners.add(p.id), (m.tactics[p.id] = { type: 'run', ...clampToPitch(pitch, spots[i].x, spots[i].z, 0.5) })));
      }
      for (const p of rest) {
        if (longRunners.has(p.id)) continue;
        if (offers?.has(p.id)) {
          m.tactics[p.id] = { type: 'run', ...offers.get(p.id) };
          continue;
        }
        // Der Schütze selbst steht an der Fahne – er bekommt keinen Platz im Strafraum.
        if (boxSpots?.length && p.role !== 'def' && p.id !== sp.takerId) {
          const spot = boxSpots.shift();
          m.tactics[p.id] = { type: cornerGo ? 'run' : 'support', ...clampToPitch(pitch, spot.x, spot.z, 0.5) };
          continue;
        }
        const spot = supportSpot(m, p, dt);
        // Absicherung: Abwehrspieler bleiben immer ein Stück hinter dem Ball – auch
        // wenn der Ball schneller wandert, als sie ihren Laufweg neu planen.
        if (p.role === 'def') {
          const c = commitment(m, team);
          const cap = Math.min(ball.pos.x * s - 5 + 2.5 * c, pitch.halfLength * (0.35 + 0.2 * c));
          const j = overlap(m, p);
          spot.x = Math.min(spot.x * s, cap + (Math.min(ball.pos.x * s + 2, pitch.halfLength - 3) - cap) * j) * s;
        }
        // Lauf in den Strafraum wird gesprintet (wie ein Lauf beim Doppelpass) – im Trab kam der Stürmer
        // erst nach der Flanke an.
        m.tactics[p.id] = { type: spot.box ? 'run' : 'support', ...clampToPitch(pitch, spot.x, spot.z, 0.5) };
      }
      // Kombination: Der Passgeber sprintet in den Raum für den Rückpass.
      const run = comboRun(m, team);
      if (run && rest.some((p) => p.id === run.runner)) m.tactics[run.runner] = { type: 'run', x: run.spot.x, z: run.spot.z };
      // Behauptet einer vorne den Ball mit dem Rücken zum Tor, rückt der nächste Mitspieler
      // zum Ablegen nach – schräg dahinter, mit Blick aufs Tor.
      const carrier = getPlayer(m, ball.lastTouch);
      if (carrier && carrier.team === team && m.time - (carrier.holdUp ?? -9) < 0.5) {
        const helper = rest.filter((p) => p.id !== run?.runner && p.role !== 'def').sort((a, b) => dist2d(a.pos, carrier.pos) - dist2d(b.pos, carrier.pos))[0];
        if (helper) {
          const side = helper.pos.z >= carrier.pos.z ? 1 : -1;
          m.tactics[helper.id] = { type: 'support', ...clampToPitch(pitch, carrier.pos.x - s * 4, carrier.pos.z + side * 2.5, 0.8) };
        }
      }
      // Eigene Flanke in der Luft (BOX_ATTACK, nur Großfeld): Abseits zählt nur beim Abspiel – jetzt greifen bis zu n Mitspieler
      // die Zonen im Strafraum an (erster Pfosten, Elfmeterpunkt, zweiter Pfosten), jeweils der Nächste.
      if (BOX_ATTACK.on && BOX_ATTACK.n > 0 && (pitch.base ?? pitch.id) === 'grossfeld' && m.pass?.cross && m.pass.team === team && !ball.holder && (ball.pos.y > 0.3 || ball.vel.y > 0.5)) {
        // Die n Mitspieler, die dem Strafraum am nächsten sind, sprinten jeder in eine eigene Lücke (boxGap).
        const goalPt = { x: s * pitch.halfLength, z: 0 };
        const runners = rest.filter((p) => p.role !== 'def' && p.state === 'normal' && p.id !== m.pass.targetId && dist2d(p.pos, goalPt) < 28).sort((a, b) => dist2d(a.pos, goalPt) - dist2d(b.pos, goalPt)).slice(0, BOX_ATTACK.n);
        const taken = [];
        const target = m.pass.targetId != null ? getPlayer(m, m.pass.targetId) : null;
        if (target) taken.push(target.pos);
        for (const p of runners) {
          const gap = boxGap(m, team, p, taken);
          if (!gap) continue;
          taken.push(gap);
          m.tactics[p.id] = { type: 'run', ...clampToPitch(pitch, gap.x, gap.z, 0.5) };
        }
      }
    }
    if (m.manager && team === m.coachTeam) shoutTactics(m, team, rest);
    if (receiver && receiver.id !== m.controlledId) m.tactics[receiver.id] = { type: 'receive', ...receiveSpot(m, receiver) };
    // Flanke oder Ecke des Gegners in der Luft: Der Verteidiger, der den Treffpunkt in Kopfhöhe am ehesten erreicht, geht ins
    // Kopfballduell. Vorher blieben alle in ihrer Zone, nur der Angreifer lief hin – gemessen ging so fast die Hälfte der Ecken
    // unberührt ins Aus (scripts/corner-check.mjs). In der Profiliga hat fast jede Ecke einen ersten Kontakt (Copa América 2021:
    // 52,6 % davon ein Angreifer, Pergamos/UoA); dort wird um jeden hohen Ball gekämpft.
    if (m.pass?.cross && m.pass.team !== team && !ball.holder && (ball.pos.y > 0.5 || ball.vel.y > 1)) {
      let best = null;
      for (const p of pool.slice(0, 4)) {
        const spot = receiveSpot(m, p);
        const d = dist2d(p.pos, spot);
        if (!best || d < best.d) best = { p, spot, d };
      }
      if (best) m.tactics[best.p.id] = { type: 'receive', ...best.spot };
      // Enge Deckung: Wer einen Angreifer im eigenen Strafraum hat, geht mit ihm zum Ball, einen Schritt torseitig – beim
      // Adressaten der Flanke bis an den Kopfballpunkt. Vorher blieb die Deckung stehen, wo sie bei der Ausführung stand.
      const ownX = -attackDir(m, team) * pitch.halfLength;
      const used = new Set(best ? [best.p.id] : []);
      const box = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.state === 'normal' && Math.abs(o.pos.x - ownX) < 18 && Math.abs(o.pos.z) < 20).sort((a, b) => (a.id === m.pass.targetId ? -1 : b.id === m.pass.targetId ? 1 : 0));
      for (const a of box) {
        const d = pool.filter((q) => !used.has(q.id)).sort((x, y) => dist2d(x.pos, a.pos) - dist2d(y.pos, a.pos))[0];
        if (!d || dist2d(d.pos, a.pos) > 6) continue;
        used.add(d.id);
        const aim = a.id === m.pass.targetId ? receiveSpot(m, a) : a.pos;
        m.tactics[d.id] = { type: 'receive', ...clampToPitch(pitch, aim.x + Math.sign(ownX - aim.x) * CROSS_MARK_GAP, aim.z, 0.3) };
      }
    }
    if (oppKeeper) {
      const r = keeperZone(pitch);
      for (const p of pool) {
        const t = m.tactics[p.id] ?? { type: 'mark', x: p.pos.x, z: p.pos.z };
        const d = dist2d(t, oppKeeper.pos);
        if (d >= r) continue;
        // Nach vorne aus der Zone heraus (Richtung Mittellinie), seitlich bleibt er, wo er ist.
        const ks = attackDir(m, oppKeeper.team);
        const dz = clamp(t.z - oppKeeper.pos.z, -r * 0.9, r * 0.9);
        const x = oppKeeper.pos.x + ks * (Math.sqrt(r * r - dz * dz) + 0.5);
        m.tactics[p.id] = { type: 'mark', ...clampToPitch(pitch, x, oppKeeper.pos.z + dz) };
      }
    }
  }
}

// Taktische Zurufe des Trainers auf die Laufwege legen.
function shoutTactics(m, team, players) {
  const { pitch } = m;
  const s = attackDir(m, team);
  for (const p of players) {
    const t = m.tactics[p.id];
    if (!t) continue;
    let { x, z } = t;
    if (heeds(m, p, 'back')) x -= s * (p.role === 'fwd' ? 3 : 5);
    if (heeds(m, p, 'forward')) x += s * (p.role === 'def' ? 3 : 5);
    m.tactics[p.id] = { ...t, ...clampToPitch(pitch, x, z, 0.8) };
  }
}

// Einwurf (2026-11-12): Gemessen (40 Spiele je Platz) warf der Werfer nach 0,8 s, und in 55 / 77 / 88 % der Einwürfe (7er / 9er /
// Großfeld) stand kein freier Mitspieler im Umkreis von 12 m – auf dem Großfeld war danach in 58 % der Fälle zuerst der Gegner am
// Ball. Jetzt kommen die zwei nächsten Feldspieler zum Werfer: einer kurz ins Feld (leicht nach hinten versetzt, die sichere
// Anspielstation), einer die Linie entlang nach vorn. Der Werfer wartet, bis einer von ihnen frei in Wurfweite steht, höchstens
// aber THROWIN.wait Sekunden (Spielwerte).
// Weiter Einwurf in den Strafraum (ROADMAP 11.18 Punkt 6): nur auf 9er-Feld und Großfeld, nur nah an der gegnerischen
// Grundlinie (zone, m; auf dem Großfeld anderthalbmal so weit) und nur, wenn der Werfer kräftig genug ist. Reichweite
// reach + reachK · Körper (m): 28 m bei mittlerem, 30 m bei kräftigem Körper – so weit werfen Spezialisten. Echt (Premier League 2025/26, The Analyst): rund 3 weite Einwürfe (ab 20 m) je
// Spiel, aus 49 davon fällt ein Tor; bester Abwurfwinkel rund 30°, die Weite hängt an der Abwurfgeschwindigkeit (Linthorne &
// Everett 2006). Schwellen, Chance und Reichweite sind Spielwerte.
export const LONG_THROW = { minFormat: 9, zone: 22, strength: 0.5, chance: 0.6, reach: 18, reachK: 20, vmax: 19, mate: 7, scatter: 2 };
export function longThrowTarget(m, p) {
  const { pitch } = m;
  if ((pitch.format ?? 7) < LONG_THROW.minFormat || pitch.flatPlay) return null;
  const s = attackDir(m, p.team);
  const gx = s * pitch.halfLength;
  const k = Math.max(1, pitch.halfLength / 35);
  if (Math.abs(gx - m.ball.pos.x) > LONG_THROW.zone * k || (p.attrs.strength ?? 0) < LONG_THROW.strength) return null; // Großfeld: 33 m
  const side = Math.sign(m.ball.pos.z) || 1;
  // Ziel: seitliche Kante des Fünfmeterraums (5,5 m neben dem Pfosten, IFAB Regel 1), ein Stück vor dem Tor – dort, wo weite
  // Einwürfe auch im echten Spiel landen; auf schmalen Plätzen höchstens 40 % der halben Breite von der Mitte.
  const spot = { x: gx - s * 4.5 * k, z: side * Math.min(pitch.goalHalfWidth + 5.5, pitch.halfWidth * 0.4) };
  const reach = LONG_THROW.reach + LONG_THROW.reachK * (p.attrs.strength ?? 0);
  return dist2d(m.ball.pos, spot) <= reach ? spot : null;
}
// Beim Ansetzen einmal entschieden (m.setPiece.longPlan): weiter Einwurf oder kurz? Dann laufen Angreifer in den Strafraum
// (longThrowSpots) und der Werfer wartet, bis einer am Zielpunkt ist.
export function longThrowPlan(m, sp) {
  if (sp.longPlan !== undefined) return sp.longPlan;
  const taker = getPlayer(m, sp.takerId);
  const spot = taker ? longThrowTarget(m, taker) : null;
  sp.longPlan = spot && m.rng.chance(LONG_THROW.chance) ? spot : null;
  return sp.longPlan;
}
// Laufziele beim weiten Einwurf: Zielpunkt, langer Pfosten, Elfmeterpunkt (wie bei der Ecke).
export function longThrowSpots(m, team, spot) {
  const { pitch } = m;
  const s = attackDir(m, team);
  const gx = s * pitch.halfLength;
  const pd = pitch.penaltyDistance ?? Math.min(6, pitch.halfLength * 0.3);
  return [spot, { x: gx - s * 3, z: -spot.z * 0.4 }, { x: gx - s * pd, z: spot.z * 0.2 }];
}
export const longThrowReady = (m, p, spot) => m.players.some((q) => q.team === p.team && q.id !== p.id && q.role !== 'gk' && q.state === 'normal' && dist2d(q.pos, spot) <= LONG_THROW.mate);
// Freistoß-Varianten der KI in Tornähe, wenn eine Mauer steht (vom Nutzer gewünscht, 2026-11-14): direkt über die Mauer,
// kurz ablegen oder Flanke in den Strafraum. Zentral und nah wird eher geschossen, seitlich eher geflankt. Alle Anteile
// Spielwerte (keine belastbare Quelle zu Amateur-Freistößen gefunden). shotMax: Schussdistanz auf dem Großfeld, auf
// kleineren Feldern mit der Platzlänge kürzer; central: höchster Sinus des Winkels zur Tormitte, der noch als zentral gilt.
// wallH: Höhe über der Mauer (hergeleitet: Kopfhöhe um 1,8 m plus Sprung; gemessen blockte die Mauer bei 2,1 m die Hälfte der
// Schüsse, weil sie beim Schuss vorrückt); goalH: Höhe auf der Torlinie als Anteil der Torhöhe.
export const FREE_KICK = { shotMax: 27, central: 0.45, direct: 0.65, wideShot: 0.15, short: 0.2, shortMax: 12, wallH: 2.5, goalH: [0.6, 0.95] };
export function freeKickChoice(m, p, oppGoal) {
  const { ball, pitch, rng } = m;
  // Ansage von der Bank (Liveticker, touchline.js Punkt 36): gilt für diesen Freistoß.
  const plan = m.fkPlan?.[p.team];
  if (plan) {
    m.fkPlan[p.team] = null;
    const gw = pitch.goalHalfWidth;
    if (plan === 'direkt') return { type: 'shoot', overWall: true, target: { x: oppGoal.x, z: (rng.chance(0.5) ? 1 : -1) * rng.range(gw * 0.4, gw * 0.85) }, power: 0.7, ttl: 0.5 };
    if (plan === 'kurz') {
      const mate = m.players.filter((t) => t.team === p.team && t !== p && t.role !== 'gk' && t.state === 'normal').sort((a, b) => dist2d(a.pos, ball.pos) - dist2d(b.pos, ball.pos))[0];
      if (mate) return { type: 'pass', targetId: mate.id, cone: -1, minDist: 0.5, ttl: 0.4, fkShort: true };
    }
    return { type: 'pass', lofted: 'cross', cone: -0.8, ttl: 0.4 };
  }
  const d = hypot(oppGoal.x - ball.pos.x, ball.pos.z);
  const central = Math.abs(ball.pos.z) / Math.max(d, 1) <= FREE_KICK.central;
  const inRange = d <= Math.max(17, FREE_KICK.shotMax * (pitch.halfLength / 52.5));
  const shotP = inRange ? (central ? FREE_KICK.direct : FREE_KICK.wideShot) : 0;
  const r = rng.next();
  if (r < shotP) {
    const gw = pitch.goalHalfWidth;
    const z = (rng.chance(0.5) ? 1 : -1) * rng.range(gw * 0.4, gw * 0.85);
    return { type: 'shoot', overWall: true, target: { x: oppGoal.x, z }, power: 0.7, ttl: 0.5 };
  }
  if (r < shotP + FREE_KICK.short) {
    const mate = m.players
      .filter((t) => t.team === p.team && t !== p && t.role !== 'gk' && t.state === 'normal' && dist2d(t.pos, ball.pos) <= FREE_KICK.shortMax)
      .sort((a, b) => dist2d(a.pos, ball.pos) - dist2d(b.pos, ball.pos))[0];
    if (mate) return { type: 'pass', targetId: mate.id, cone: -1, minDist: 0.5, ttl: 0.4, fkShort: true };
  }
  return { type: 'pass', lofted: 'cross', cone: -0.8, ttl: 0.4 };
}

export const THROWIN = { wait: 2.6, near: 9, free: 1.5, shortBack: 1.5, shortIn: 5, lineAhead: 8, lineIn: 2.5 };
export function throwInOffers(m, team, players) {
  const { pitch, ball } = m;
  const s = attackDir(m, team);
  const inward = -Math.sign(ball.pos.z) || 1;
  const k = clamp(pitch.halfLength / 35, 0.7, 1.3);
  const spots = [
    clampToPitch(pitch, ball.pos.x - s * THROWIN.shortBack * k, ball.pos.z + inward * THROWIN.shortIn * k, 0.5),
    clampToPitch(pitch, ball.pos.x + s * THROWIN.lineAhead * k, ball.pos.z + inward * THROWIN.lineIn * k, 0.5),
  ];
  const out = new Map();
  const free = players.filter((p) => p.role !== 'gk' && p.state === 'normal' && p.id !== m.setPiece?.takerId);
  for (const spot of spots) {
    const p = free.filter((q) => !out.has(q.id)).sort((a, b) => dist2d(a.pos, spot) - dist2d(b.pos, spot))[0];
    if (p) out.set(p.id, spot);
  }
  return out;
}
// Steht ein Mitspieler frei in Wurfweite?
function throwInTarget(m, p) {
  return m.players.some((q) => q.team === p.team && q.id !== p.id && q.role !== 'gk' && q.state === 'normal' && dist2d(q.pos, p.pos) <= THROWIN.near && !m.players.some((o) => o.team !== p.team && dist2d(o.pos, q.pos) < THROWIN.free));
}

// Einlaufen bei Ecken: Startpunkt CORNER_RUN.back Meter vor dem Zielplatz (Richtung Spielfeldmitte), auf dem Großfeld mehr
// (Spielwerte; in echten Ecken laufen die Angreifer aus dem Rückraum in die Zonen, statt dort zu warten).
export const CORNER_RUN = { back: 3, window: 2.5 };
export function cornerStart(m, team, spot) {
  const k = Math.max(1, m.pitch.halfLength / 35);
  return { x: spot.x - attackDir(m, team) * CORNER_RUN.back * k, z: spot.z * 0.85 };
}
export function cornerSpots(m, team) {
  const { pitch, ball } = m;
  const s = attackDir(m, team);
  const gx = s * pitch.halfLength;
  const side = Math.sign(ball.pos.z) || 1;
  const gw = pitch.goalHalfWidth;
  // Auf dem Großfeld (Strafraum 16,5 m tief, Elfmeterpunkt 11 m) liegen die Laufziele weiter draußen als auf dem Kleinfeld.
  const k = Math.max(1, pitch.halfLength / 35);
  const pd = pitch.penaltyDistance ?? Math.min(6, pitch.halfLength * 0.3);
  return [
    { x: gx - s * 2 * k, z: side * gw * 1.1 }, // erster Pfosten
    { x: gx - s * 3.5 * k, z: -side * gw * 1.3 }, // langer Pfosten
    { x: gx - s * pd, z: 0 }, // Elfmeterpunkt
    { x: gx - s * (pd + 3), z: -side * 1.5 }, // Strafraumkante
  ];
}

// Läuft gerade ein Pass zu einem Mitspieler dieses Teams? Dann gilt er, bis jemand
// anderes den Ball berührt oder nach drei Sekunden.
function incomingPass(m, team) {
  const ps = m.pass;
  if (!ps || ps.team !== team) return null;
  if (m.ball.lastTouch !== ps.kicker || m.time - ps.time > 3 || m.ball.holder) {
    m.pass = null;
    return null;
  }
  const r = getPlayer(m, ps.targetId);
  return r && r.state === 'normal' ? r : null;
}

// Wo erreicht der Adressat den rollenden Ball am frühesten? Der Ball wird mit
// dem Bodenmodell aus ball.js (Rollwiderstand + Luftwiderstand ∝ v²) vorausberechnet; der Spieler läuft zum ersten erreichbaren Punkt.
// Abpraller (Punkt 21): Spielwerte. react – Reaktionszeit (s), bis der Spieler losläuft (hergeleitet: einfache
// Reaktionszeit auf visuelle Reize ~0,2 s); pool – so viele der Nächsten werden geprüft; minSpeed – darunter rollt der Ball aus.
export const ANTICIPATE = { on: true, react: 0.2, pool: 4, minSpeed: 2.5 };
const LOOSE_ACTIONS = new Set(['block', 'save', 'tackle', 'header']);
// Wo und wann erreicht p den freien Ball frühestens? Flug ballistisch (fast ungebremst), am Boden Rollmodell aus ball.js.
// Ohne Bande und Abpraller am Pfosten; erreichbar heißt: am Boden oder im Fallen unter Kopfhöhe.
function reachSpot(m, p, react) {
  const { ball, pitch } = m;
  const speed = 4.6 + 2.6 * p.attrs.pace;
  const top = 1.75 * p.look.height + 0.35;
  const at = (spot, t) => ({ spot: clampToPitch(pitch, spot.x, spot.z, 0.3), t });
  // Mit der Ballphysik aus Punkt 23 (Luftwiderstand, Effet, Aufsetzen): Bahn aus ball.js flightPath, Flug und Rollen in einem.
  if (BALL_AIR.on) {
    let last = null;
    const path = flightPath(m);
    for (let i = 0, q; (q = path.at(i)); i++) {
      last = q;
      if ((q.y <= 0.3 || (q.y < top && q.vy < 0)) && dist2d(p.pos, q) <= speed * Math.max(0, q.t - react) + 0.4) return at(q, q.t);
    }
    return at(last, last.t + dist2d(p.pos, last) / speed);
  }
  let x = ball.pos.x, z = ball.pos.z, t0 = 0;
  let vx = ball.vel.x, vz = ball.vel.z;
  if (ball.pos.y > 0.3 || ball.vel.y > 1) {
    for (let t = 0.05; t <= 2.5; t += 0.05) {
      const y = ball.pos.y + ball.vel.y * t - 4.905 * t * t;
      const s = { x: ball.pos.x + ball.vel.x * t, z: ball.pos.z + ball.vel.z * t };
      if (y < top && ball.vel.y - 9.81 * t < 0 && dist2d(p.pos, s) <= speed * Math.max(0, t - react) + 0.4) return at(s, t);
      if (y <= 0.3) { x = s.x; z = s.z; t0 = t; vx *= 0.88; vz *= 0.88; break; }
    }
  }
  const v0 = hypot(vx, vz);
  let s = { x, z };
  for (let t = 0; t <= 2.5; t += 0.1) {
    const f = v0 > 1e-6 ? rollDistance(v0, t, pitch.surface) / v0 : 0;
    s = { x: x + vx * f, z: z + vz * f };
    if (dist2d(p.pos, s) <= speed * Math.max(0, t0 + t - react) + 0.4) return at(s, t0 + t);
  }
  return at(s, t0 + 2.5 + dist2d(p.pos, s) / speed);
}

// Anteil des Lauftempos, mit dem p auf d Meter noch ankommt, ohne zu überlaufen: v = √(2 · a · d), a mit etwas Reserve
// (ARRIVE_BRAKE der Bremskraft), geteilt durch das Trabtempo – unter 1 wird nicht mehr gesprintet.
const ARRIVE_BRAKE = 0.75;
function arriveScale(p, d) {
  const jog = (4.6 + 2.6 * p.attrs.pace) * (0.72 + 0.28 * p.stamina);
  const v = Math.sqrt(2 * INERTIA.brake * ARRIVE_BRAKE * Math.max(0, d - 0.3));
  return v >= jog * 1.28 ? 1 : Math.max(0.15, v / jog);
}

function receiveSpot(m, p) {
  const { ball, pitch } = m;
  const speed = 4.6 + 2.6 * p.attrs.pace;
  let spot = { x: ball.pos.x, z: ball.pos.z };
  // Hoher Ball: fliegt fast ungebremst (ball.js: 4 %/s in der Luft) – hin, wo er landet, bei einer Flanke
  // schon dorthin, wo er in Kopfhöhe ankommt. Mit der Rollreibung lief der Abnehmer zu kurz, dem Passgeber
  // entgegen. Lange Bälle köpft er nicht: Das kostete den Ball und fast ein halbes Tor je Spiel.
  if (ball.pos.y > 0.5 || ball.vel.y > 1) {
    const cross = !!m.pass?.cross;
    const top = 1.75 * p.look.height + 0.35;
    // Mit BALL_AIR aus der vorausberechneten Bahn (Luftwiderstand, Effet), sonst Wurfparabel.
    const path = BALL_AIR.on ? flightPath(m) : null;
    for (let i = 0, t = 0.05; path ? i < path.n : t <= 2.5; i++, t += 0.05) {
      const q = path?.at(i);
      const tt = q ? q.t : t;
      const y = q ? q.y : ball.pos.y + ball.vel.y * t - 4.905 * t * t;
      spot = q ? { x: q.x, z: q.z } : { x: ball.pos.x + ball.vel.x * t, z: ball.pos.z + ball.vel.z * t };
      const head = cross && y > 1.35 && y < top && (q ? q.vy : ball.vel.y - 9.81 * t) < 0; // im Fallen in Kopfhöhe
      if ((head || y <= 0.3) && dist2d(p.pos, spot) <= speed * tt + 0.4) break;
      if (y <= 0.3) break;
    }
    return clampToPitch(pitch, spot.x, spot.z, 0.3);
  }
  // Bandenpass (m.pass.board): Solange der Ball noch zur Bande läuft, ist der Weg hinter der Bande nur halb so schnell in z.
  const board = m.pass?.board && Math.sign(ball.vel.z) === m.pass.board ? m.pass.board * (pitch.halfWidth - BALL_RADIUS) : null;
  const v0 = hypot(ball.vel.x, ball.vel.z);
  for (let t = 0.1; t <= 2.5; t += 0.1) {
    const f = v0 > 1e-6 ? rollDistance(v0, t, pitch.surface) / v0 : 0; // Anteil der Anfangsgeschwindigkeit als Weg
    spot = { x: ball.pos.x + ball.vel.x * f, z: ball.pos.z + ball.vel.z * f };
    if (board !== null && (spot.z - board) * m.pass.board > 0) spot.z = board - (spot.z - board) * BOARD_BOUNCE;
    if (dist2d(p.pos, spot) <= speed * t + 0.4) break;
  }
  return clampToPitch(pitch, spot.x, spot.z, 0.3);
}

// Lenken (Befehle „Nach außen lenken“ / „Zentrum zumachen“), Spielwerte aus orders-check (7er Rasenplatz, 96 Spiele; Großfeld, 64):
// inside – Versatz des Absichernden/zweiten Manns nach innen (Anteil der halben Breite); centre – Anteil der Breite, den
// Deckungen und Absichernder im Zentrum behalten; wing/loose/tight – Außen (ab Anteil der halben Breite) werden mit dem
// loose-fachen, die Mitte mit dem tight-fachen Abstand gedeckt. Auf dem Großfeld (halbe Breite 34 m) kräftiger, weil dort
// mehr Raum zwischen den Spielern liegt (Übergang linear zwischen halber Breite 17 m und 34 m).
const FUNNEL_WING = 0.4;
const FUNNEL_TIGHT = 0.6;
const funnelCache = new Map();
function funnelOf(pitch) {
  let f = funnelCache.get(pitch.halfWidth);
  if (!f) {
    const k = clamp((pitch.halfWidth - 17) / 17, 0, 1);
    f = { inside: 0.15 + 0.07 * k, centre: 0.5 - 0.2 * k, loose: 4 + k };
    funnelCache.set(pitch.halfWidth, f);
  }
  return f;
}
// Seite absichern: um diesen Anteil der halben Breite verschiebt der Block gegen den Ball (Spielwert, gemessen mit blockZ).
const COVER_SHIFT = 0.2;
// Vor dem eigenen Tor wird nicht gelenkt, sondern normal gedeckt: 0 im Strafraumbereich … 1 ab der Mitte des Verteidigungsdrittels.
const funnelFade = (pitch, pos, goal) => clamp((dist2d(pos, goal) - pitch.halfLength * 0.25) / (pitch.halfLength * 0.3), 0, 1);

// Abseits: so weit bleiben Stürmer vor der letzten Linie (Meter).
export const OFFSIDE_MARGIN = 0.8;

// Hält der Torwart den Ball, bleiben Gegner so weit weg (wie beim Abstoß).
export const keeperZone = (pitch) => Math.min(9, pitch.halfLength * 0.45);

// Freilaufen: Kandidaten rund um die Grundposition bewerten – Abstand zu
// Gegnern, freie Passlinie vom Ball, Richtung Tor. Alle ~0.7 s neu überlegt.
const ROLE_ORDER = { def: 0, mid: 1, fwd: 2, gk: 3 };

// Ballorientiertes Verteidigen (Balancing-QA V1, Befund I15 in docs/BALANCING-QA-03-ISSUES.md): Ohne Ball rückt jeder Zielpunkt
// (Raum und Gegenspieler) um den Anteil pull des Wegs zum Ball – die Mannschaft verschiebt zum Ball statt auf ihren Punkten zu
// warten. Schalter aus = Verhalten wie vorher. pull ist ein Spielwert, gemessen in docs/BALANCING-QA-11-V1-ZONE.md.
export const ZONE_SHIFT = { on: false, pull: 0.3 };

// Wo gehört ein Spieler gerade hin? Grundposition aus dem System, verschoben mit
// dem Ball (der Block wandert mit) und je nach Spielstil höher, tiefer, breiter.
export function anchor(m, p, possession) {
  const { pitch, ball } = m;
  const st = styleOf(m, p.team);
  const s = attackDir(m, p.team);
  const e = p.formationEntry ?? { x: -0.4, z: 0 };
  const adv = clamp((ball.pos.x * s) / pitch.halfLength, -1, 1);
  const mood = m.manager && p.team === m.coachTeam ? (m.mentality === 'offensive' ? 0.08 : m.mentality === 'defensive' ? -0.1 : 0) : 0;
  let u;
  if (possession) {
    u = e.x * 0.95 + st.push * 1.3 + adv * (p.role === 'def' ? 0.6 : 0.45) + st.line * 0.5 + mood + (p.role === 'fwd' ? 0.06 : p.role === 'mid' ? 0.03 : 0);
    if (st.fwdDrop && p.role === 'fwd') u -= 0.14 * st.fwdDrop; // Stürmer kommt entgegen
  }
  else {
    u = e.x * st.compact + adv * 0.22 + st.line + mood - 0.04;
    if (p.role === 'fwd') u += st.fwdHold;
    // Stürmer lauert: Steht die gegnerische Abwehr hoch (viel Platz dahinter), bleibt er
    // auf Höhe ihrer letzten Linie, statt mit nach hinten zu arbeiten – für den Konter.
    const lurk = lurking(m, p);
    if (lurk > 0) u = Math.max(u, u + ((m.defLine[1 - p.team] * s - 1.5) / pitch.halfLength - u) * lurk);
    // Hohes Pressing: Hat der Gegner den Ball in seiner Hälfte, schiebt der ganze Block nach.
    if (st.pressZone === 'high' && adv > 0) u += adv * (p.role === 'def' ? 0.11 : 0.3); // die Abwehr nur halb – einer muss den langen Ball ablaufen
  }
  // Nicht auf die eigene Torlinie zurückfallen: Die Abwehr steht höchstens an der
  // Strafraumkante, das Mittelfeld davor.
  u = clamp(u, p.role === 'def' ? -0.74 : p.role === 'mid' ? -0.52 : -0.35, 0.82);
  let x = u * pitch.halfLength * s;
  let boxRun = null; // z-Ziel für den Lauf in den Strafraum (s. u.)
  // Bei eigenem Ballbesitz: Die Abwehr bleibt hinter dem Ball, Mittelfeld und
  // Sturm bieten sich davor an – sonst gibt es keinen Pass nach vorne.
  if (possession) {
    const bx = ball.pos.x * s;
    const top = pitch.halfLength - 3;
    if (p.role === 'def') {
      // Abstand der Abwehr zum Ball und Höhe der Linie folgen dem Engagement: wer vorne
      // mitmacht, steht dicht am Ball (Raum im Rücken), wer absichert, bleibt weiter weg.
      const c = commitment(m, p.team);
      x = Math.min(x * s, bx - 4 + 2.5 * c, pitch.halfLength * (0.3 + st.line + 0.2 * c)) * s;
      // Restverteidigung / abgesicherte Seite: bleibt hinter der Mittellinie.
      if (staysBack(m, p, st)) x = Math.min(x * s, -pitch.halfLength * 0.1) * s;
      // Offensiv: Der ballnahe Außenverteidiger schiebt mit nach vorn (hinten wird es dünn).
      else {
        const j = overlap(m, p);
        if (j > 0) x = (x * s + (Math.min(bx + 2, top) - x * s) * j) * s;
      }
    } else if (p.role === 'mid') {
      // Defensiv: Das Mittelfeld bleibt hinter dem Ball statt sich davor anzubieten.
      const hold = clamp((-commitment(m, p.team) - 0.15) / 0.6, 0, 1);
      x = Math.min(Math.max(x * s, bx + 2 - 5 * hold), top) * s;
    }
    else if (p.role === 'fwd') {
      // „Stürmer lässt sich fallen" (dropK): kurz vor den Ball, nicht lauern – sonst
      // schob das Lauern die Spitze fast immer an die letzte Linie zurück (gemessen: kein Unterschied).
      const d = dropK(st);
      const drops = d >= 0.5;
      const normal = Math.max(x * s, bx + 6 - 4 * st.fwdDrop);
      x = normal + (bx + 3 - normal) * d;
      // In die Tiefe: auf Höhe der letzten Linie lauern, bereit zum Start.
      // Auch ohne Befehl, wenn hinter der gegnerischen Abwehr Platz ist (siehe lurking).
      if ((st.through > 0.3 || (!drops && lurking(m, p) > 0)) && m.defLine) x = Math.max(x, m.defLine[1 - p.team] * s - 1);
      x = Math.min(x, top) * s;
    }
    // Ball außen im letzten Drittel: Stürmer zwischen die Pfosten, der Mittelfeldmann von der anderen
    // Seite an den langen Pfosten – sonst kommt jede Flanke ins Leere.
    const wideBall = Math.abs(ball.pos.z) > pitch.halfWidth * WIDE_LANE && bx > pitch.halfLength * BOX_RUN_FROM;
    const farMid = p.role === 'mid' && Math.sign(p.home.z) === -Math.sign(ball.pos.z) && Math.abs(p.home.z) > pitch.halfWidth * 0.3;
    // Steht die Spitze nah am Ball, bleibt sie Anspielstation (Doppelpass, Ablage) – dann läuft nur der ballferne Außen.
    if (wideBall && ((p.role === 'fwd' && dist2d(p.pos, ball.pos) > 9) || farMid)) {
      const gap = boxAttackOn(m) ? boxGap(m, p.team, p) : null;
      if (gap) {
        // BOX_ATTACK: in die Lücke statt an einen festen Punkt (vor der Flanke onside, siehe Abseitsgrenze unten).
        x = Math.max(x * s, Math.min(Math.abs(gap.x), top)) * s;
        boxRun = gap.z;
      } else {
        const gx = pitch.halfLength - (p.role === 'fwd' ? 4.5 : 6.5);
        x = Math.max(x * s, Math.min(gx, top)) * s;
        boxRun = -Math.sign(ball.pos.z) * (p.role === 'fwd' ? 0.4 : 1.6) * pitch.goalHalfWidth;
      }
    }
    // Großfeld mit Abseits: Vorne bleibt man knapp vor der letzten Linie, solange der Ball dahinter ist.
    if (pitch.offside && m.defLine && p.role !== 'def' && !(boxRun != null && timedRun(m, p))) x = Math.min(x * s, Math.max(m.defLine[1 - p.team] * s - OFFSIDE_MARGIN, bx)) * s;
  }
  const width = possession ? st.width : st.defWidth;
  let z = p.home.z * width + ball.pos.z * (possession ? 0.2 : 0.32);
  // Breite im Ballbesitz: Die Außen (Mittelfeld, Sturm) gehen an die Seitenlinie, auch der ballferne –
  // vorher rückten sie zur Mitte (gemessen: im Schnitt 0,44 der halben Breite statt 0,55 laut System).
  if (possession && p.role !== 'def' && Math.abs(p.home.z) > pitch.halfWidth * 0.3 && st.channel !== 'centre') z = Math.sign(p.home.z) * Math.max(Math.abs(z), Math.min(pitch.halfWidth * STRETCH * Math.min(1.15, width), pitch.boundary === 'walls' ? pitch.halfWidth - 2.5 : Infinity)); // an der Mauer prallt sonst jeder Pass ab
  // Angriffsseite: Mittelfeld und Sturm schieben rüber und bieten sich dort an.
  if (possession && st.focus) z += st.focus * s * pitch.halfWidth * (p.role === 'def' ? 0.12 : 0.4);
  // Seite absichern: Der Block verschiebt gegen den Ball dorthin.
  if (!possession && st.cover) z += st.cover * s * pitch.halfWidth * COVER_SHIFT;
  if (boxRun != null) z = boxRun;
  z = clamp(z, -pitch.halfWidth * 0.9, pitch.halfWidth * 0.9);
  return boxRun != null ? { x, z, box: true } : { x, z };
}

// Lauert dieser Stürmer gegen den Ball vorne? Je mehr Platz hinter der gegnerischen
// Abwehr, desto eher (0 … 1). Sichtbar für jeden auf dem Platz, keine versteckte Info.
function lurking(m, p) {
  if (p.role !== 'fwd' || !m.defLine) return 0;
  const lineX = m.defLine[1 - p.team] * attackDir(m, p.team);
  return clamp((m.pitch.halfLength - lineX - LURK_GAP) / 6, 0, 1);
}

// Schiebt dieser Abwehrspieler bei Ballbesitz mit nach vorn? Nur der ballnahe von
// mindestens zwei, nie einer aus der Restverteidigung. 0 … 1, je nach Engagement.
function overlap(m, p) {
  const j = clamp((commitment(m, p.team) - 0.15) / 0.6, 0, 1);
  if (j <= 0 || !m.ball.pos.z) return 0;
  const defs = m.players.filter((d) => d.team === p.team && d.role === 'def' && d.state === 'normal');
  if (defs.length < 2 || staysBack(m, p, styleOf(m, p.team))) return 0;
  return Math.sign(p.home.z) === Math.sign(m.ball.pos.z) ? j : 0;
}

// Bleibt dieser Abwehrspieler bei Ballbesitz hinten? (Konter absichern, Seite absichern)
function staysBack(m, p, st) {
  if (st.cover && Math.sign(p.home.z * attackDir(m, p.team)) === Math.sign(st.cover)) return true;
  if (!st.rest) return false;
  const defs = m.players.filter((d) => d.team === p.team && d.role === 'def').sort((a, b) => Math.abs(a.home.z) - Math.abs(b.home.z));
  return defs.indexOf(p) < st.rest;
}

// Gameplay 2.0 (Punkt 20, Freilaufen): Gemessen stand im Schnitt nur 0,1–0,3 Mitspieler frei anspielbar vor dem Ballführenden
// (scripts/play-audit.mjs, openAhead). Neu: auch 5 m weiter weg nach freiem Raum suchen (ring), zugestellte Plätze nach `recheck` s
// neu wählen, Abstand `near` m zum Ball halten und zügig hinlaufen (Sprint ab `sprint` m Rückstand). Spielwerte.
export const SUPPORT_FREE = { on: true, ring: 5, recheck: 0.3, near: 4, sprint: 5 };
const SUPPORT_RING = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]].map(([x, z]) => [x * SUPPORT_FREE.ring, z * SUPPORT_FREE.ring]);

function supportSpot(m, p, dt) {
  const { ball, pitch, rng } = m;
  p.supportTimer = (p.supportTimer ?? 0) - dt;
  const boxNow = (p.role === 'fwd' || p.role === 'mid') && Math.abs(ball.pos.z) > pitch.halfWidth * WIDE_LANE && ball.pos.x * attackDir(m, p.team) > pitch.halfLength * BOX_RUN_FROM;
  if (boxNow !== !!p.boxState) {
    p.boxState = boxNow;
    p.supportTimer = 0; // Ball kommt nach außen (oder wieder weg): sofort neu entscheiden
  }
  // Freilaufen (Gameplay 2.0, Punkt 20): Ist der gewählte Platz inzwischen zugestellt (Gegner in der Passlinie oder dicht dran),
  // wird gleich neu gesucht statt bis zu 1,4 s weiter dorthin zu laufen.
  if (p.supportSpot && p.supportTimer > 0 && SUPPORT_FREE.on && !p.supportSpot.box && m.time - (p.supportCheck ?? -9) >= SUPPORT_FREE.recheck) {
    p.supportCheck = m.time;
    const sp = p.supportSpot;
    if (m.players.some((o) => o.team !== p.team && o.state === 'normal' && (dist2d(o.pos, sp) < 2 || distToSegment(o.pos, ball.pos, sp) < 1.2))) p.supportTimer = 0;
  }
  if (p.supportSpot && p.supportTimer > 0) return { ...p.supportSpot };

  const s = attackDir(m, p.team);
  // Mit Auslinien nicht direkt an der Linie anbieten.
  const margin = pitch.boundary === 'lines' ? 2.5 : 1.2;
  // Bei Ballbesitz rücken alle auf: Stürmer laufen in die Tiefe, das Mittelfeld
  // bietet sich davor an. Die Abwehr bleibt als Absicherung hinter dem Ball.
  // Ausgangspunkt ist die eigene Position im System; von dort sucht man sich
  // eine freie Anspielstation in der Nähe – der Raum darf genutzt werden, die
  // Position bleibt erkennbar.
  const a = anchor(m, p, true);
  // Lauf in den Strafraum (Ball außen im letzten Drittel): direkt hin, nicht den Gegnern ausweichen – sonst
  // mied der Stürmer genau den Raum, in den die Flanke kommt (gemessen: 13,5 m statt 3 m vor der Torlinie).
  const st = styleOf(m, p.team);
  const demands = hasProfile(p, 'spielmacher') || hasProfile(p, 'ballmagnet');
  const base = clampToPitch(pitch, a.x, a.z, margin);
  const drops = p.role === 'fwd' && dropK(st) >= 0.5;
  const deep = p.role === 'fwd' ? (drops ? [[-2.5, 0], [-2.5, 2.5], [-2.5, -2.5]] : [[4, 0], [4, 2.5], [4, -2.5]]) : [];
  const back = p.role === 'def';
  const offsets = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [2.5, 2.5], [2.5, -2.5], [-2.5, 2.5], [-2.5, -2.5], ...deep, ...(SUPPORT_FREE.on ? SUPPORT_RING : [])];
  let best = base;
  let bestScore = -Infinity;
  for (const [ox, oz] of offsets) {
    const c = clampToPitch(pitch, base.x + ox * s, base.z + oz, margin);
    let score = (back || drops ? 0 : s * c.x * 0.05) - len(c.x - base.x, c.z - base.z) * 0.16;
    if (!back && (st.focus || st.channel)) score += laneScore(m, p, st, c) * 0.9;
    // Nicht auf den Ballführenden drauflaufen: Anspielstation heißt Abstand (Spielwert), sonst Gewühle am Ball.
    if (SUPPORT_FREE.on && !back) score -= Math.max(0, SUPPORT_FREE.near - dist2d(c, ball.pos)) * 0.5;
    if (demands) for (const o of m.players) if (o.team !== p.team && dist2d(o.pos, c) < 3) score -= 0.4; // Spielmacher sucht sich freie Räume
    for (const o of m.players) {
      if (o.team === p.team) continue;
      const d = dist2d(o.pos, c);
      if (d < 4) score -= 4 - d;
      if (distToSegment(o.pos, ball.pos, c) < 1.2) score -= 1.5;
    }
    for (const t of m.players) {
      if (t.team === p.team && t !== p && dist2d(t.pos, c) < 3) score -= 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  if (a.box) {
    p.supportSpot = { ...best, box: true };
    p.supportTimer = 0.25;
    return { ...p.supportSpot };
  }
  p.supportSpot = { ...best };
  p.supportTimer = 1.0 + rng.next() * 0.4; // seltener umentscheiden = ruhigeres Bild
  return best;
}

// Wie gut passt eine Stelle zu Angriffsseite und -kanal? -1 … +1, gewichtet mit der
// Umsetzung des Spielers.
export function laneScore(m, p, st, pos) {
  const side = (pos.z * attackDir(m, p.team)) / m.pitch.halfWidth; // -1 links … +1 rechts
  let v = st.focus ? st.focus * side : 0;
  if (st.channel === 'wide') v += Math.abs(side) - 0.4;
  else if (st.channel === 'centre') v += 0.4 - Math.abs(side);
  return v; // Wie stark, regelt schon die Umsetzung (st.focus ist mit ihr gewichtet).
}

export function outfieldIntent(m, p, dt) {
  const { ball, pitch } = m;
  const s = attackDir(m, p.team);
  const oppGoal = { x: s * pitch.halfLength, z: 0 };

  if (ball.holder === p.id) {
    // Einwurf: kurz orientieren, dann werfen.
    p.holdTimer += dt;
    // Einwurf: warten, bis sich einer anbietet (throwInOffers) – aber nicht ewig.
    const sp = m.setPiece;
    const ownSp = sp?.type === 'throwin' && sp.takerId === p.id && !sp.taken;
    const wait = ownSp && p.holdTimer < THROWIN.wait && (sp.longPlan ? !longThrowReady(m, p, sp.longPlan) : !throwInTarget(m, p));
    if (p.holdTimer > 0.8 && !wait && !p.pending) {
      // Nah an der gegnerischen Grundlinie: mal weit in den Strafraum (LONG_THROW), sonst kurz zu einer Anspielstation.
      const far = sp?.type === 'throwin' && sp.takerId === p.id && !sp.taken ? sp.longPlan ?? null : null;
      p.pending = far ? { type: 'pass', lofted: 'cross', longThrow: far, ttl: 0.5 } : { type: 'pass', ttl: 0.5, cone: -0.6 };
    }
    return { move: { x: 0, z: 0 }, sprint: false };
  }
  p.holdTimer = 0;

  if (m.chasers[p.team] === p.id) {
    const toGoal = norm(oppGoal.x - ball.pos.x, oppGoal.z - ball.pos.z);
    const rx = p.pos.x - ball.pos.x;
    const rz = p.pos.z - ball.pos.z;
    let ax = ball.pos.x - toGoal.x * 0.35;
    let az = ball.pos.z - toGoal.z * 0.35;
    // Steht der Spieler vor dem Ball, läuft er außen herum.
    if (rx * toGoal.x + rz * toGoal.z > 0.2) {
      const side = rx * -toGoal.z + rz * toGoal.x >= 0 ? 1 : -1;
      ax = ball.pos.x - toGoal.x * 0.9 - toGoal.z * side * 0.9;
      az = ball.pos.z - toGoal.z * 0.9 + toGoal.x * side * 0.9;
    }
    const fst = styleOf(m, p.team);
    // Ball an der Wand: nicht dahinter klemmen, sondern von der Feldseite kommen.
    const wall = wallPush(pitch, ball.pos);
    if (wall.near) {
      ax = ball.pos.x + wall.x * 0.45;
      az = ball.pos.z + wall.z * 0.45;
    }
    const dBall = dist2d(p.pos, ball.pos);
    if (p.setPieceAction === 'penalty' && dBall < 1.3) {
      // Elfmeter der KI: platziert in eine Ecke, selten halbhoch in die Mitte.
      p.setPieceAction = null;
      const gw = pitch.goalHalfWidth;
      const r = m.rng.next();
      const z = r < 0.12 ? m.rng.range(-0.3, 0.3) : (m.rng.chance(0.5) ? 1 : -1) * m.rng.range(gw * 0.45, gw * 0.95);
      p.pending = { type: 'shoot', power: m.rng.range(0.6, 0.85), target: { x: oppGoal.x, z }, ttl: 0.5, placed: true };
    }
    if (p.setPieceAction === 'cross' && dBall < 1.3) {
      p.setPieceAction = null;
      // Ecke der KI: meist hoch an den langen Pfosten, mal scharf an den ersten, mal kurz.
      const r = m.rng.next();
      p.pending = m.setPiece?.type === 'corner' && m.setPiece.takerId === p.id
        ? r < 0.5 ? { type: 'pass', lofted: 'cross', zone: 'far', ttl: 0.4 } : r < 0.8 ? { type: 'pass', lofted: 'cross', driven: true, zone: 'near', ttl: 0.4 } : { type: 'pass', zone: 'short', ttl: 0.4 }
        : { type: 'pass', lofted: 'cross', cone: -0.8, ttl: 0.4 };
    }
    if (p.setPieceAction === 'freekick' && dBall < 1.3) {
      p.setPieceAction = null;
      p.pending = freeKickChoice(m, p, oppGoal);
    }
    const tackle = fooled(m, p) ? null : chooseTackle(m, p, dBall);
    if (tackle) return { tackle };
    p.dribbleDir = norm(oppGoal.x - p.pos.x, p.aimZ - p.pos.z);
    // In der Ecke nicht lange fackeln: abspielen oder raus Richtung Mitte.
    if (wall.corner && dBall < 1.3 && !p.pending && !ball.holder && p.decideTimer > 0.15) p.decideTimer = 0.15;
    // Abschlussinstinkt: In guter Lage vor dem Tor wird nicht lange gefackelt – sonst ist
    // der Ball weg, bevor er sich entschieden hat. Die Wand beim Doppelpass spielt direkt.
    if (dBall < 1.3 && !p.pending && !ball.holder && p.decideTimer > 0.1) {
      if (m.combo?.wall === p.id && !m.combo.returned) p.decideTimer = 0.1;
      else if (shotOn(m, p, oppGoal)) p.decideTimer = Math.min(p.decideTimer, (0.06 + 0.12 * (1 - cap1(vs(m, p, 'technique')))) * errScale(vs(m, p, 'technique')));
    }
    if (dBall < 1.3 && p.decideTimer <= 0 && !p.pending && !ball.holder) {
      // Amateure brauchen einen Moment, bis sie sich entscheiden.
      p.decideTimer = ((0.4 + (1 - cap1(vs(m, p, 'technique'))) * 0.4) * errScale(vs(m, p, 'technique')) + m.rng.next() * 0.25) / (aiSkill(m, p) * fst.tempo);
      aiDecide(m, p, oppGoal);
    }
    // Ball am Fuß: mit dem Ball nach vorne, nicht um ihn herumlaufen. Wer vor dem
    // Ball steht, zog ihn früher mit zurück Richtung eigenes Tor.
    const carrying = ball.lastTouch === p.id && ball.lastAction === 'dribble' && dBall < 1.1 && !ball.holder;
    if (carrying) return carryIntent(m, p, oppGoal, wall);
    // Anlaufen: Auf „locker" trabt der Gegner eher hin, auf „hart" sprintet er früh.
    const k = aiSkill(m, p);
    const intensity = k < 1 ? 0.8 : 1;
    const ls = m.looseSpot?.[p.team];
    if (ls && dBall > 1.2) {
      const dl = dist2d(p.pos, ls), k = INERTIA.on ? arriveScale(p, dl) : 1, n = norm(ls.x - p.pos.x, ls.z - p.pos.z);
      return { move: { x: n.x * k, z: n.z * k }, sprint: k >= 1 && dl > 1 && p.stamina > 0.25 };
    }
    const mv = norm(ax - p.pos.x, az - p.pos.z);
    const press = fst.pressZone === 'high';
    return { move: { x: mv.x * intensity, z: mv.z * intensity }, sprint: dBall > (press ? 1.2 : k > 1 ? 2 : k < 1 ? 5 : 3) && p.stamina > (press ? 0.32 : 0.3) };
  }

  p.dribbleDir = null;
  const t = m.tactics[p.id] ?? clampToPitch(pitch, p.home.x * 0.5 + ball.pos.x * 0.7, p.home.z + ball.pos.z * 0.3, 1.2);
  const dx = t.x - p.pos.x;
  const dz = t.z - p.pos.z;
  const d = len(dx, dz);
  if (d < 0.4) return { move: { x: 0, z: 0 }, sprint: false };
  const n = norm(dx, dz);
  // Weit weg von der eigenen Zone (nach Ballverlust): zurück in die Position, aber zügig.
  const urgent = t.type === 'cover' || t.type === 'mark' || t.type === 'receive' || t.type === 'run' || (t.type === 'zone' && d > 4);
  // Lauf für den Doppelpass: volles Tempo in den Raum.
  if (t.type === 'run') return { move: d < 0.3 ? { x: 0, z: 0 } : n, sprint: d > 1.5 && p.stamina > 0.25 };
  if (t.type === 'receive') {
    // Dem Ball entgegen: volle Kraft bis zum Treffpunkt, dann abbremsen und annehmen.
    p.dribbleDir = norm(oppGoal.x - p.pos.x, -p.pos.z * 0.3);
    // Wand beim Doppelpass: direkt zurück in den Lauf, ohne den Ball erst anzunehmen.
    if (!p.pending && m.combo?.wall === p.id && dist2d(p.pos, ball.pos) < 1.8 && ball.pos.y < 1.1) {
      const back = comboReturn(m, p, true);
      if (back && back !== 'wait') p.pending = back;
    }
    // Direktabnahme: Kommt der Pass in guter Lage an, wird gleich abgezogen – wer die
    // Technik hat, öfter. Nicht aus der eigenen Hälfte, nicht mit dem Rücken zum Tor.
    if (!p.pending && dist2d(p.pos, ball.pos) < 1.8 && ball.pos.y < 1.1 && p.firstTry !== m.pass && shotOn(m, p, oppGoal)) {
      p.firstTry = m.pass;
      if (m.rng.chance(sure(0.35 + 0.45 * cap1(vs(m, p, 'technique')), vs(m, p, 'technique')))) {
        const gw = pitch.goalHalfWidth;
        p.pending = { type: 'shoot', power: clamp(0.35 + dist2d(p.pos, oppGoal) / 20, 0.4, 0.9), target: { x: oppGoal.x, z: (m.rng.chance(0.5) ? 1 : -1) * m.rng.range(gw * 0.4, gw * 1.0) }, ttl: 0.35, first: true };
      }
    }
    if (d < 0.3) return { move: { x: 0, z: 0 }, sprint: false };
    // Trägheit: rechtzeitig abbremsen, sonst läuft er über den Treffpunkt hinaus (Bremsweg v² / 2a).
    const arrive = INERTIA.on ? arriveScale(p, d) : 1;
    const n2 = norm(dx, dz);
    return { move: { x: n2.x * arrive, z: n2.z * arrive }, sprint: arrive >= 1 && d > 3 && p.stamina > 0.25 };
  }
  // Engagiert nach vorn: Läufe nach vorn (Anbieten vor dem Ball) werden gesprintet – mehr
  // Leute vor dem Ball, dafür fehlen sie beim Ballverlust hinten, und es kostet Kraft.
  const run = t.type === 'support' && dx * attackDir(m, p.team) > 1.5 && commitment(m, p.team) > 0.3;
  // Freilaufen (Punkt 20): Wer sich anbietet, läuft zügig in den freien Raum – vorher Trab (75 %) und Sprint erst ab 9 m Rückstand;
  // gemessen lagen die Anbietenden im Schnitt 7 m hinter ihrem Laufziel und kamen nie an (Rasenplatz, 20 Spiele).
  const offer = SUPPORT_FREE.on && t.type === 'support' && p.role !== 'def';
  const k = urgent || run ? Math.min(1, d / 2) : offer ? Math.min(1, d / 2) : Math.min(1, d / 3) * 0.75;
  return { move: { x: n.x * k, z: n.z * k }, sprint: d > (urgent ? 5 : run ? 3 : offer ? SUPPORT_FREE.sprint : 9) && p.stamina > 0.35 };
}

// Dribbeln: Richtung Tor (leicht versetzt auf die Zielseite), Gegnern vor sich
// seitlich ausweichen, von Wand und Seitenlinie weg. Freie Bahn → antreten.
function carryIntent(m, p, oppGoal, wall) {
  const { pitch } = m;
  const st = styleOf(m, p.team);
  // Flügelspiel: Wer außen ist, bleibt außen und geht bis zur Grundlinie.
  const onWing = Math.abs(p.pos.z) > pitch.halfWidth * 0.4 && (st.cross > 0.7 || st.channel === 'wide');
  // Auch ohne Befehl: Wer außen den Ball hat, bleibt bis zum letzten Drittel außen und zieht erst
  // dann nach innen – vorher liefen alle sofort zur Mitte (gemessen: 74–86 % der Angriffe zentral).
  const keepWide = !onWing && st.channel !== 'centre' && Math.abs(p.pos.z) > pitch.halfWidth * WIDE_LANE && Math.abs(p.pos.x - oppGoal.x) > pitch.halfLength * 0.4;
  // Im letzten Drittel außen und der Flügel vor ihm ist frei: weiter bis zur Grundlinie (dort Flanke
  // oder Rückpass, aiDecide), statt nach innen in die Abwehr zu laufen.
  const s1 = attackDir(m, p.team);
  const flankFree = Math.abs(p.pos.z) > pitch.halfWidth * WIDE_LANE && !m.players.some((o) => o.team !== p.team && o.role !== 'gk' && (o.pos.x - p.pos.x) * s1 > -0.5 && (o.pos.x - p.pos.x) * s1 < 5 && Math.abs(o.pos.z - p.pos.z) < 3);
  const byline = !onWing && !keepWide && st.channel !== 'centre' && flankFree && Math.abs(p.pos.x - oppGoal.x) > pitch.halfLength * 0.12;
  // Zieht nach innen (habits.js, Punkt 29): Außen auf der Seite seines schwachen Fußes geht er im letzten Drittel zur Mitte –
  // außer der Trainer hat ausdrücklich Flügelspiel angesagt (onWing).
  const inside = !onWing && cutsInside(m, p, s1, oppGoal.x, WIDE_LANE);
  let aimZ = inside ? p.pos.z * HABITS.insideAim : onWing || keepWide || byline ? p.pos.z * 0.95 : clamp(p.aimZ ?? 0, -pitch.halfWidth * 0.5, pitch.halfWidth * 0.5);
  if (!onWing && st.channel === 'centre') aimZ *= 0.4;
  // Mitte zu: Stehen vorn im Korridor zwei Gegner, geht es schräg auf die freiere Seite.
  if (!inside && !onWing && !keepWide && !byline && st.channel !== 'centre' && Math.abs(p.pos.x - oppGoal.x) > pitch.halfLength * 0.4) {
    const s0 = attackDir(m, p.team);
    const inLane = (side) => m.players.filter((o) => o.team !== p.team && o.role !== 'gk' && (o.pos.x - p.pos.x) * s0 > 0 && (o.pos.x - p.pos.x) * s0 < 12 && (side === 0 ? Math.abs(o.pos.z - p.pos.z) < 3 : Math.sign(o.pos.z - p.pos.z) === side && Math.abs(o.pos.z - p.pos.z) < 9)).length;
    if (inLane(0) >= 2) {
      const side = inLane(1) <= inLane(-1) ? 1 : -1;
      aimZ = clamp(p.pos.z + side * pitch.halfWidth * 0.5, -pitch.halfWidth * 0.8, pitch.halfWidth * 0.8);
    }
  }
  // Angriffsseite: Wer den Ball führt, trägt ihn auf die gewählte Seite – erst kurz
  // vor dem Strafraum zieht er nach innen.
  if (st.focus && Math.abs(p.pos.x - oppGoal.x) > pitch.halfLength * 0.35) aimZ = aimZ * 0.3 + st.focus * attackDir(m, p.team) * pitch.halfWidth * 0.7;
  let dir = norm(oppGoal.x - p.pos.x, aimZ - p.pos.z);
  let dx = dir.x;
  let dz = dir.z;
  let blocked = false;
  let space = true;
  for (const o of m.players) {
    if (o.team === p.team || o.state !== 'normal') continue;
    const rx = o.pos.x - p.pos.x;
    const rz = o.pos.z - p.pos.z;
    const d = len(rx, rz);
    const ahead = rx * dir.x + rz * dir.z;
    if (d < 5 && ahead > 0 && o.role !== 'gk') space = false;
    if (d > 3.2 || ahead < -0.3) continue;
    if (d < 2.2 && ahead > 0) blocked = true;
    // Seitlich weg vom Gegner: auf die Seite, auf der er nicht steht.
    const side = rx * -dir.z + rz * dir.x >= 0 ? -1 : 1;
    const w = ((3.2 - d) / 3.2) * 0.9;
    dx += -dir.z * side * w;
    dz += dir.x * side * w;
  }
  if (wall.near) {
    dx += wall.x * 0.9;
    dz += wall.z * 0.9;
  }
  // Nie nach hinten dribbeln – höchstens quer.
  const s = attackDir(m, p.team);
  // Ball behaupten: Körper zwischen Gegner und Ball, kaum Bewegung, auf den Nachrücker warten.
  if (m.time - (p.holdUp ?? -9) < 0.35) {
    p.shielding = true;
    return { move: { x: -s * 0.15, z: 0 }, sprint: false };
  }
  if (dx * s < 0.15) dx = s * 0.15;
  dir = norm(dx, dz);
  p.dribbleDir = dir;
  // Zugestellt: abbremsen, Ball behaupten und bald abspielen statt durchzulaufen.
  if (blocked) {
    // Sicher spielen: Körper rein, Ball abschirmen, auf den freien Mann warten.
    if (st.risk < -0.3) p.shielding = true;
    else if (p.decideTimer > (hasProfile(p, 'solist') ? 0.45 : 0.25)) p.decideTimer = hasProfile(p, 'solist') ? 0.45 : 0.25;
    return { move: { x: dir.x * 0.45, z: dir.z * 0.45 }, sprint: false };
  }
  const pace = space ? 1 : 0.7;
  return { move: { x: dir.x * pace, z: dir.z * pace }, sprint: space && p.stamina > 0.5 && Math.abs(p.pos.x - oppGoal.x) > 8 };
}

// Flanke in den Lauf: Wer läuft gerade in den Strafraum (Laufziel aus supportSpot)? Ziel ist sein Laufpunkt,
// nicht seine jetzige Stelle – vorher landeten Flanken im Schnitt 9–16 m neben der Tormitte.
// Art der Hereingabe nach Lage: flach, wenn der Weg am Boden frei ist; halbhoch aus dem Halbfeld; sonst hoch.
// Auf dem 7er-Feld (kleines Tor, wenig Platz im Strafraum) kommen Flanken eher flach oder halbhoch, hohe
// Flanken sind dort die Ausnahme – auf den größeren Feldern die Regel.
function crossInto(m, p, oppGoal) {
  const res = crossIntoRaw(m, p, oppGoal);
  return boxAttackOn(m) && res?.lofted === 'cross' && BOX_ATTACK.lead > 0 ? timedCross(m, p, res) : res;
}
// Timing der Läufe (Nutzerentscheid 2026-12-03 „Timing der Läufe“; Hinweis: „es kommt vor, dass der Stürmer zu früh startet, aber
// auch, dass die Abwehr die Spieler ins Abseits stellt“): Der Flankende holt lead Sekunden aus; mit dem Ansetzen starten die Läufer
// (Reaktion je Spieler gestreut um jitter s) in ihre Lücke, ohne an der Abseitslinie zu warten – wer beim Abspiel drüber ist, steht
// abseits (offside.js). Die Abwehr rückt mit Chance trap heraus (LINES-Schritt wie nach einem Rückpass).
function timedCross(m, p, res) {
  const at = m.time;
  m.crossCall = { team: p.team, at, until: at + BOX_ATTACK.lead + 1.6 };
  for (const q of m.players) if (q.team === p.team && q !== p) q.runStart = at + Math.max(0, m.rng.gauss() * BOX_ATTACK.jitter);
  if (m.rng.chance(BOX_ATTACK.trap)) (m.lineStep ??= [-9, -9])[1 - p.team] = at + LINES.stepTime;
  return { ...res, windupUntil: at + BOX_ATTACK.lead, ttl: (res.ttl ?? 0.3) + BOX_ATTACK.lead };
}
// Läuft dieser Spieler gerade im Timing in den Strafraum (Abseitsgrenze gilt erst wieder nach der Flanke)?
const timedRun = (m, p) => !!m.crossCall && m.crossCall.team === p.team && m.time < m.crossCall.until && p.runStart != null && m.time >= p.runStart;
function crossIntoRaw(m, p, oppGoal) {
  const { pitch } = m;
  const runners = m.players.filter((t) => t.team === p.team && t !== p && t.state === 'normal' && t.supportSpot?.box && m.tactics[t.id]?.type === 'run');
  const small = (pitch.format ?? 7) <= 7;
  const halfSpace = Math.abs(p.pos.z) < pitch.halfWidth * 0.62;
  // BOX_ATTACK (Großfeld): Ohne Läufer zielt die Flanke auf die Zone (erster/zweiter Pfosten, Elfmeterpunkt), die ein Mitspieler in der
  // Flugzeit erreicht (gemessen: Flug ≈ 1,5 s, Landepunkt im Median 8,5 m vor der Grundlinie, nächster Angreifer noch 5 m weg).
  if (!runners.length && boxAttackOn(m)) {
    let pick = null;
    for (const t of m.players) {
      if (t.team !== p.team || t === p || t.state !== 'normal' || t.role === 'gk' || t.role === 'def') continue;
      const gap = boxGap(m, p.team, t);
      if (gap && dist2d(t.pos, gap) < BOX_REACH && (!pick || gap.score > pick.gap.score)) pick = { t, gap };
    }
    if (pick) return { type: 'pass', lofted: 'cross', cone: -1, ttl: 0.3, targetId: pick.t.id, through: { x: pick.gap.x, z: pick.gap.z } };
  }
  if (!runners.length) return small ? { type: 'pass', lofted: 'cross', driven: true, cone: -0.4, ttl: 0.3 } : { type: 'pass', lofted: 'cross', cone: -0.4, ttl: 0.3 };
  // BOX_ATTACK: auf den Läufer, dessen Lücke am freiesten ist; sonst wie bisher auf den, der dem Tor am nächsten läuft.
  const freeAt = (q) => Math.min(...m.players.filter((o) => o.team !== p.team && o.state === 'normal').map((o) => dist2d(o.pos, q.supportSpot)));
  const r = boxAttackOn(m)
    ? runners.reduce((a, b) => (freeAt(a) >= freeAt(b) ? a : b))
    : runners.reduce((a, b) => (dist2d(a.supportSpot, oppGoal) < dist2d(b.supportSpot, oppGoal) ? a : b));
  // BOX_ATTACK: in die Lücke selbst – der Laufpunkt (supportSpot) ist bis zur Flanke auf die Abseitslinie gekürzt (gemessen: Flanken
  // kamen dort bei 11–12 m auf Kopfhöhe), Abseits zählt aber nur beim Abspiel.
  const gap = boxAttackOn(m) ? boxGap(m, p.team, r) : null;
  const spot = gap ? { x: gap.x, z: gap.z } : { x: r.supportSpot.x, z: r.supportSpot.z };
  const base = { type: 'pass', cone: -1, ttl: 0.3, targetId: r.id, through: spot };
  const lane = !m.players.some((o) => o.team !== p.team && o.state === 'normal' && distToSegment(o.pos, p.pos, spot) < 1.3 && dist2d(o.pos, p.pos) > 1);
  const byline = Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.2;
  if (lane && (small || byline)) return { ...base, low: true };
  if (small || halfSpace) return { ...base, lofted: 'cross', driven: true };
  return { ...base, lofted: 'cross' };
}

// Gameplay 2.0 (Punkt 19): Bedrängt darf auch zurück oder quer zum freien Mann gespielt werden. Vorher nur bis rund 100° neben der
// Blickrichtung (cone −0,2) – der Ausweg nach hinten fehlte, gemessen ging fast jeder zweite Pass unter Druck in eine zugestellte Linie.
// cone −0,8: bis rund 145° (Spielwert); welcher Mitspieler es wird, entscheidet die Passwahl samt Passsicherheit (actions.js).
// Ablage (Trägheit): Der Ball ist beim Festmachen nicht immer sofort in Reichweite – der Auftrag gilt etwas länger als
// der normale Pass (0,3 s), sonst verfiel er oft, bevor der Ball rausging (Spielwert, gemessen mit Kennzahlen aus combos.test).
const LAYOFF_TTL = 0.5;
// Lange am Ball (Spielwerte): after – ab so vielen Sekunden Ballführen; k – Zuwachs der Abspielneigung je weitere Sekunde;
// back – so viele Meter darf die Anspielstation dann auch hinter Ballhöhe stehen (ahead-Schwelle 3 m wird um back verschoben).
// Nicht für den Stürmer, der den Ball gerade festmacht (holdUp): Der legt über die Ablage ab (combos.js).
export const CARRY_PASS = { on: true, after: 1.2, k: 0.8, back: 5 };
export const PRESS_OUT = { on: true, cone: -0.8 };
// Langer Ball nur zum freien Stürmer (Balancing-QA V2, docs/BALANCING-QA-14-V2-STYLES.md): Mauern und Konter schlagen den Ball
// aus der eigenen Hälfte nur lang, wenn kein Gegner näher als `radius` Meter an der Spitze steht. Ohne diese Prüfung landete der
// Ball auf dem Kleinfeld fast immer direkt vor dem Tor (Befund I16). `radius` ist ein Spielwert, eingestellt per Messung (2–5 m):
// erst ab 5 m sinkt der Vorteil auch im 7er; hergeleitet: ein hoher Ball über 15–20 m fliegt gut 1,5 s, ein Verteidiger läuft
// darin 6–9 m.
export const LONG_FREE = { on: true, radius: 5 };
export const strikerFree = (m, t) => !LONG_FREE.on || !m.players.some((o) => o.team !== t.team && o.state === 'normal' && dist2d(o.pos, t.pos) < LONG_FREE.radius);

function aiDecide(m, p, oppGoal) {
  const { rng, pitch } = m;
  if (wallPush(pitch, m.ball.pos, 1.2).corner) {
    p.pending = { type: 'pass', ttl: 0.4, cone: -0.9 };
    return;
  }
  const dGoal = dist2d(p.pos, oppGoal);
  const toG = norm(oppGoal.x - p.pos.x, oppGoal.z - p.pos.z);
  const facingDot = p.facing.x * toG.x + p.facing.z * toG.z;
  p.aimZ = rng.range(-2.5, 2.5);

  const st = styleOf(m, p.team);
  const sd = attackDir(m, p.team);
  // Mit dem Rücken zum Tor, Gegner im Nacken: prallen lassen, wenn einer frei nachrückt –
  // sonst den Ball behaupten, bis Hilfe kommt. Nicht ewig: danach wird normal entschieden.
  if (p.role !== 'def' && p.pos.x * sd > -pitch.halfLength * 0.2 && backToGoal(m, p, toG)) {
    const mate = layoffMate(m, p);
    if (mate && rng.chance(Math.min(0.95, (0.45 + 0.35 * soft(p.attrs.passing)) * comboK(m, p)))) {
      p.pending = { type: 'pass', targetId: mate.id, ttl: LAYOFF_TTL, cone: -1 };
      m.layoffBy = { id: p.id, time: m.time };
      m.events.push({ type: 'combo', kind: 'layoff_pass', playerId: p.id, wallId: mate.id });
      return;
    }
    if (m.time - (p.holdUpStart ?? -9) > 3) p.holdUpStart = m.time;
    if (m.time - p.holdUpStart < 0.8 + 1.0 * soft(vs(m, p, 'technique'))) {
      p.holdUp = m.time;
      p.decideTimer = 0.25;
      return;
    }
  }
  // Auf großen Plätzen wird auch von weiter weg abgezogen.
  // Kurze Spiele: früher abziehen, damit überhaupt was passiert.
  // Auf dem großen Platz dauert der Weg nach vorn länger – dort noch etwas mehr.
  const brisk = (shortGame(m) - 1) * (1 + Math.max(0, pitch.halfLength - 20) / 12) * (m.goalPace ?? 1);
  // Kleine Plätze (5er): Die Reichweite schrumpft mit der Feldlänge – sonst ist im Park (34 m) jeder
  // jenseits der Mittellinie schon „in Schussweite" und es gibt fast nur Fernschüsse (gemessen vorher:
  // 59 % der Schüsse aus mehr als 35 % der Feldlänge). Bezug: 7er-Feld (halbe Länge 26 m) bleibt gleich.
  const small = Math.min(1, Math.max(0.75, pitch.halfLength / 22));
  const bigPitch = pitch.halfLength > BIG_PITCH_HL;
  const rawRange = (10 + soft(p.attrs.shooting) * 5 + (hasTrait(p, 'hammer') ? 4 : 0) + st.shoot + st.risk * 0.8 + brisk * 2.5) * small + Math.max(0, (pitch.halfLength - 20) * 0.45);
  // Große Plätze (halbe Länge > 30 m): Reichweite deckeln. Ungedeckelt wuchs sie mit Platzlänge und Raffung auf ~40 m
  // (gemessen: Median 31 m, p90 43 m; echte Profiligen im Mittel ~17 m, CIES 2018/19). Kleinere Plätze bleiben unverändert.
  const range = bigPitch ? Math.min(rawRange, SHOT_RANGE.on ? SHOT_RANGE.cap : BIG_RANGE_CAP) : rawRange;
  // An der Grundlinie: flach zurück in den Rückraum, wenn dort einer frei einläuft.
  if (Math.abs(p.pos.z) > pitch.goalHalfWidth * 1.5) {
    const cb = cutbackMate(m, p, oppGoal);
    if (cb && rng.chance(Math.min(0.95, (0.55 + 0.25 * soft(p.attrs.passing)) * comboK(m, p)))) {
      p.pending = { type: 'pass', targetId: cb.id, ttl: 0.3, cone: -1 };
      m.events.push({ type: 'combo', kind: 'cutback', playerId: p.id, wallId: cb.id });
      return;
    }
  }
  // Flügelspiel: Außen in Tornähe wird geflankt, nicht aus spitzem Winkel geschossen.
  if (st.cross > 0.7 && Math.abs(p.pos.z) > pitch.goalHalfWidth * 2.2 && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.45 && rng.chance(crossK(m) === 1 ? 0.75 : Math.min(0.95, 0.75 * crossK(m)))) {
    p.pending = crossInto(m, p, oppGoal);
    return;
  }
  // Spitzer Winkel außen, ein Mitspieler im Strafraum: flanken statt aus dem Winkel schießen. Vorher kam
  // die Schussweite zuerst, und jeder Außen schoss aus 12 m von der Seite (gemessen: 0,4–1,3 Flanken je Spiel).
  const acute = Math.abs(p.pos.z) > pitch.goalHalfWidth * 2.2 && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.4;
  if (acute && st.channel !== 'centre') {
    const boxMate = m.players.some((t) => t.team === p.team && t !== p && t.role !== 'gk' && Math.abs(t.pos.x - oppGoal.x) < pitch.halfLength * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.2);
    // Ohne Abnehmer im Strafraum nur, wenn er bedrängt wird – sonst kurz warten, bis einer da ist
    // (gemessen: bei 92 % der Flanken stand keiner im Strafraum).
    const pressedA = m.players.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, p.pos) < 2.2);
    if ((boxMate || pressedA) && rng.chance(clamp(st.cross * (boxMate ? 1.2 : 0.6) * crossK(m), 0.15, 0.95))) {
      p.pending = crossInto(m, p, oppGoal);
      return;
    }
  }
  // Frühe Flanke: außen im letzten Drittel, bedrängt oder kein Weg nach vorn – Ball in den Strafraum.
  const deepWide = Math.abs(p.pos.z) > pitch.halfWidth * 0.55 && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.55 && !acute;
  if (deepWide && st.channel !== 'centre') {
    const pressed = m.players.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, p.pos) < 2.5);
    const runner = m.players.some((t) => t.team === p.team && t !== p && t.role !== 'gk' && Math.abs(t.pos.x - oppGoal.x) < pitch.halfLength * 0.32 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.5);
    if (runner && rng.chance(clamp(st.cross * (pressed ? 0.4 : 0.1) * crossK(m), 0.03, 0.9))) {
      p.pending = crossInto(m, p, oppGoal);
      return;
    }
  }
  // Schussauswahl: „hart" wartet auf die bessere Lage, „locker" schießt auch mal überhastet.
  const skill = aiSkill(m, p);
  const facingNeed = skill > 1 ? 0.45 : skill < 1 ? 0 : 0.2;
  // Kein Dauerfeuer: Steht einer direkt in der Schussbahn, wird meist lieber quergelegt
  // oder weitergedribbelt. Und kurz nach dem eigenen Schuss zieht nicht gleich der
  // Nächste ab – außer beim Abstauber direkt vor dem Tor.
  const lane = { x: p.pos.x + toG.x * Math.min(5, dGoal), z: p.pos.z + toG.z * Math.min(5, dGoal) };
  const blockedLane = m.players.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, p.pos) > 0.4 && distToSegment(o.pos, p.pos, lane) < 0.8);
  const justShot = m.time - (m.lastShotAt?.[p.team] ?? -9) < 0.9 && dGoal > 5;
  // Freie Bahn in guter Lage: Dann wird geschossen – auch aus der Drehung.
  const onTarget = shotOn(m, p, oppGoal);
  const hold = !onTarget && ((blockedLane && rng.chance(0.5 - 0.2 * st.risk)) || (justShot && rng.chance(0.6)));
  // Aus der eigenen Hälfte zählt ein Tor nicht – dann gar nicht erst schießen.
  const ownHalf = p.pos.x * attackDir(m, p.team) <= 0.3;
  // Spitzer Winkel: von außen nur aus der Nähe abziehen (gemessen vorher: 12 % der Ballbesitze außen
  // endeten mit einem Schuss von der Seite, kaum einer mit einer Flanke).
  const angleOk = Math.abs(p.pos.z) < pitch.goalHalfWidth * ACUTE_Z || dGoal < ACUTE_SHOT * Math.max(1, pitch.halfLength / 26); // Bezug 7er-Feld
  if (!hold && !ownHalf && angleOk && dGoal < range * (skill > 1 ? 0.9 : 1) && facingDot > (onTarget ? -0.3 : facingNeed)) {
    const gw = pitch.goalHalfWidth;
    p.pending = {
      type: 'shoot',
      power: clamp(0.3 + dGoal / 20, 0.35, 0.95),
      // Die KI zielt auf die Ecken – mal drin, mal knapp daneben.
      target: { x: oppGoal.x, z: (rng.chance(0.5) ? 1 : -1) * rng.range(gw * 0.45, gw * 1.05) },
      ttl: 0.3,
      turn: facingDot < 0.3 || undefined,
    };
    return;
  }
  // Distanzschuss: Wer schießen kann und Platz hat, versucht es auch mal von weiter weg.
  const longRange = range + (bigPitch ? BIG_LONG_EXTRA : 7 * small);
  const space = !m.players.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, p.pos) < 3 && (o.pos.x - p.pos.x) * toG.x + (o.pos.z - p.pos.z) * toG.z > 0);
  if (!hold && !ownHalf && angleOk && dGoal >= range && dGoal < longRange && facingDot > 0.5 && space && (p.attrs.shooting > 0.55 || hasTrait(p, 'hammer')) && rng.chance((0.18 + brisk * 0.12) * (1 + 0.3 * st.risk))) {
    const gw = pitch.goalHalfWidth;
    p.pending = { type: 'shoot', power: 0.95, target: { x: oppGoal.x, z: (rng.chance(0.5) ? 1 : -1) * rng.range(gw * 0.4, gw * 1.0) }, ttl: 0.3 };
    return;
  }
  // Doppelpass: Die Wand spielt direkt in den Lauf zurück.
  const back = comboReturn(m, p);
  if (back === 'wait') {
    p.holdUp = m.time;
    p.decideTimer = 0.12;
    return;
  }
  if (back) {
    p.pending = back;
    return;
  }
  // Pass in die Tiefe: in den Raum hinter der letzten Linie, wenn einer startet. Befehl
  // und Stil machen ihn häufiger – aber liegt der Raum offen da (ein Mitspieler ist klar
  // vor seinem Gegenspieler), sieht ihn jeder mal, ein guter Passspieler öfter. Sonst würde
  // eine aufgerückte Abwehr nie bestraft.
  const tb = throughTarget(m, p);
  if (tb) {
    // Je Entscheidung – der Ballführende entscheidet jetzt öfter selbst, daher etwas seltener.
    const seen = tb.margin > 0.4 ? (0.08 + 0.2 * soft(p.attrs.passing)) * (1 - (MIND.on ? MIND_FX.see * mindWeak(p, 'vision') : 0)) : 0; // Übersicht: wer schwach ist, übersieht ihn öfter (mind.js)
    if (rng.chance(Math.min(0.9, st.through * 0.55 * adherence(m, p) + seen))) {
      p.pending = { type: 'pass', through: tb.point, targetId: tb.target.id, lofted: tb.lofted || undefined, ttl: 0.4, cone: -0.6 };
      return;
    }
  }
  // Konter und Mauern: aus der eigenen Hälfte lang auf die Spitze, die oben lauert.
  const s0 = attackDir(m, p.team);
  if (st.long > 0 && p.pos.x * s0 < pitch.halfLength * 0.1) {
    const striker = m.players.find((t) => t.team === p.team && t.role === 'fwd' && (t.pos.x - p.pos.x) * s0 > 8 && strikerFree(m, t));
    if (striker && rng.chance(st.long)) {
      p.pending = { type: 'pass', lofted: true, targetId: striker.id, ttl: 0.4, cone: -0.3 };
      return;
    }
  }
  // Außen an der Grundlinie: Flanke in die Mitte.
  const wide = Math.abs(p.pos.z) > pitch.halfWidth * (st.cross > 0.7 ? 0.45 : 0.55) && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * (st.cross > 0.7 ? 0.5 : 0.4);
  if (wide && rng.chance(crossK(m) === 1 ? st.cross : Math.min(0.95, st.cross * crossK(m)))) {
    p.pending = crossInto(m, p, oppGoal);
    return;
  }
  const underPressure = m.players.some((o) => {
    if (o.team === p.team) return false;
    const dx = o.pos.x - p.pos.x;
    const dz = o.pos.z - p.pos.z;
    const d = len(dx, dz);
    return d < 2.2 && (dx * toG.x + dz * toG.z) / (d || 1) > 0.2;
  });
  const selfish = hasProfile(p, 'solist') || hasProfile(p, 'ballmagnet') ? 0.75 : hasProfile(p, 'teamplayer') ? 1.2 : 1;
  // Befreiungsschlag: Bedrängt im eigenen Drittel schlägt die Abwehr den Ball lieber weg, als ihn im Aufbau zu verlieren.
  if (underPressure && pitch.boundary === 'lines' && p.role === 'def' && p.pos.x * s0 < -pitch.halfLength * CLEAR_ZONE && rng.chance(CLEAR_CHANCE * (1.2 - cap1(vs(m, p, 'passing'))) * errScale(vs(m, p, 'passing')) * (1 - 0.3 * st.risk))) {
    p.pending = { type: 'pass', ttl: 0.3, cone: -0.2, clear: true };
    return;
  }
  if (underPressure && rng.chance(Math.min(0.95, (0.45 + 0.4 * soft(p.attrs.passing)) * aiSkill(m, p) * st.passRate * (1 - 0.2 * st.risk) * selfish))) {
    p.pending = { type: 'pass', ttl: 0.3, cone: PRESS_OUT.on ? PRESS_OUT.cone : -0.2 };
    return;
  }
  if (rng.chance(0.05 * st.passRate)) {
    p.pending = { type: 'pass', ttl: 0.3, cone: -0.2, optional: true };
    return;
  }
  // Ein Mitspieler steht weiter vorn frei? Dann den Ball laufen lassen, statt allein
  // durch drei Leute zu dribbeln – wie oft, hängt vom Passspiel ab.
  const s = attackDir(m, p.team);
  // Lange am Ball (CARRY_PASS): Wer schon eine Weile dribbelt, sucht zunehmend die Anspielstation – auch quer oder zurück.
  const held = CARRY_PASS.on && m.carry?.id === p.id && m.time - (p.holdUp ?? -9) > 1.5 ? Math.max(0, m.time - m.carry.t0 - CARRY_PASS.after) : 0;
  const open = m.players.find((t) => {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') return false;
    const ahead = (t.pos.x - p.pos.x) * s + (held > 0 ? CARRY_PASS.back : 0);
    const d = dist2d(t.pos, p.pos);
    // Vorne frei – oder außen frei auf gleicher Höhe (Spiel über die Flügel).
    const wideLevel = ahead > -2 && Math.abs(t.pos.z) > pitch.halfWidth * WIDE_LANE && Math.abs(t.pos.z - p.pos.z) > 4 && st.channel !== 'centre';
    if ((ahead < 3 && !wideLevel) || d > 16) return false;
    return !m.players.some((o) => o.team !== p.team && (dist2d(o.pos, t.pos) < 2.5 || distToSegment(o.pos, p.pos, t.pos) < 1.3));
  });
  const sees = MIND.on ? 1 - MIND_FX.open * mindWeak(p, 'vision') : 1; // Übersicht: wer schwach ist, übersieht den Freien öfter (mind.js)
  if (open && rng.chance(Math.min(0.92, (0.25 + 0.35 * soft(p.attrs.passing)) * aiSkill(m, p) * st.passRate * selfish * (1 + CARRY_PASS.k * held) * sees))) p.pending = { type: 'pass', ttl: 0.3, cone: -0.3, optional: true };
}

// Raum hinter der Abwehr: Welcher Mitspieler kommt vor den Verteidigern an den Ball,
// wenn man ihn hinter die letzte Linie spielt? Reines Wettrennen nach Tempo und Weg.
// Balancing-QA I23 (docs/BALANCING-QA-26-I23-ABSEITS.md): 10,6 Abseits je Spiel auf dem Großfeld (Bundesliga etwa 2,4 je Mannschaft,
// statarea.com 2024/25) – 67 % nach Steilpässen, fast immer auf den Stürmer, der beim Abspiel im Median 1,4 m über der Linie stand.
// Mit dem Schalter erkennt der Passgeber eine klare Abseitsstellung mit Chance see und spielt dort nicht hin. see ist ein Spielwert
// (per Messung eingestellt). Schalter aus = wie vorher.
export const OFFSIDE_SENSE = { on: true, see: 0.85 };
export function throughTarget(m, p) {
  const { pitch } = m;
  const s = attackDir(m, p.team);
  const opps = m.players.filter((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal');
  if (!opps.length) return null;
  const lineX = Math.max(...opps.map((o) => o.pos.x * s)); // letzte Linie aus unserer Sicht
  const keeper = m.players.find((o) => o.team !== p.team && o.role === 'gk');
  const speed = (q) => (4.6 + 2.6 * q.attrs.pace + (hasTrait(q, 'schnell') ? 0.6 : 0)) * (0.72 + 0.28 * q.stamina) * 1.25;
  // Reichweite wächst mit dem Feld (bis zum 7er-Rasen 22 m wie bisher; Großfeld weiter).
  const reach = 22 * Math.max(1, pitch.halfLength / 26);
  let best = null;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.role === 'def' || t.state !== 'normal') continue;
    const tx = t.pos.x * s;
    if (tx < p.pos.x * s - 1 || tx < lineX - 10) continue;
    // Steht er im Abseits, sieht der Passgeber das meist (OFFSIDE_SENSE) und spielt ihn nicht an.
    if (OFFSIDE_SENSE.on && pitch.offside && tx > Math.max(lineX, m.ball.pos.x * s) + LEVEL_TOL && m.rng.chance(OFFSIDE_SENSE.see)) continue;
    // Nicht in den Torwartraum – dort holt ihn der Keeper.
    const px = Math.min(Math.max(lineX + 3, tx + 4), pitch.halfLength - keeperBox(pitch).depth - 1);
    if (px < tx + 1.5) continue;
    const point = { x: px * s, z: clamp(t.pos.z + t.vel.z * 0.4, -pitch.halfWidth * 0.8, pitch.halfWidth * 0.8) };
    const d = dist2d(p.pos, point);
    if (d < 6 || d > reach) continue;
    // Wer schon läuft, ist im Vorteil; Verteidiger müssen sich erst umdrehen.
    const runner = dist2d(t.pos, point) / speed(t) - (t.vel.x * s > 2.5 ? 0.3 : 0);
    const chaser = Math.min(...opps.map((o) => dist2d(o.pos, point) / speed(o) + (o.facing.x * s < 0 ? 0.35 : 0.1)));
    const gk = keeper ? dist2d(keeper.pos, point) / (speed(keeper) * 0.9) : Infinity;
    const margin = Math.min(chaser, gk) - runner;
    if (m.debugThrough) (m.debugThrough.margins ??= []).push(+margin.toFixed(2));
    // Risiko: Aggressiv spielt man ihn auch ins Laufduell, sicher nur, wenn er frei ist.
    if (margin < -0.25 - 0.2 * styleOf(m, p.team).risk) continue;
    // Zugestellt? Dann eben gelupft – ungenauer, aber drüber.
    // Wer direkt am Ballführer klebt, ist Druck, kein zugestellter Passweg.
    const lofted = opps.some((o) => dist2d(o.pos, p.pos) > 1.5 && dist2d(o.pos, point) > 2 && distToSegment(o.pos, p.pos, point) < 1.3);
    const score = margin - (lofted ? 0.3 : 0) + (hasProfile(t, 'sprinter') ? 0.25 : 0);
    if (!best || score > best.score) best = { target: t, point, margin, lofted, score };
  }
  return best;
}

// Die KI geht in den Zweikampf, wenn ein Gegner den Ball am Fuß hat. Auf
// hartem Boden stochert sie – gegrätscht wird dort nur von Hitzköpfen.
function chooseTackle(m, p, dBall) {
  const { ball, rng } = m;
  const surface = m.pitch.surface;
  if (p.decideTimer > 0 || dBall < 0.6 || dBall > 2.2 || ball.holder) return null;
  const opp = ball.lastTouch && getPlayer(m, ball.lastTouch);
  if (!opp || opp.team === p.team || opp.role === 'gk' || dist2d(opp.pos, ball.pos) > 1.2) return null;
  const tb = norm(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);
  if (tb.x * p.facing.x + tb.z * p.facing.z < 0.8) return null;
  const tst = styleOf(m, p.team);
  p.decideTimer = (tst.pressZone === 'high' ? 0.7 : tst.press ? 0.8 : 1.3) / aiSkill(m, p); // nicht im Sekundentakt reingehen

  const tough = hasTrait(p, 'hart_im_nehmen');
  let slideChance = surface.hard ? (p.injury ? 0 : tough ? 0.2 : 0.03) : 0.06 + 0.14 * soft(p.attrs.tackling);
  if (m.derby) slideChance *= 1.4; // im Derby geht man dazwischen
  if (p.yellow) slideChance *= 0.3; // mit Gelb vorbelastet lieber vorsichtig
  if (p.cautious) slideChance = 0; // Ansage von der Bank nach Gelb (touchline.js): keine Grätsche mehr
  if (dBall > 0.9 && rng.chance(slideChance)) return 'slide';
  if (dBall < 1.4 && rng.chance((0.15 + 0.25 * soft(p.attrs.tackling)) * aiSkill(m, p) * (p.cautious ? 0.5 : 1))) return 'poke';
  return null;
}

// Mitspieler in Wurfweite, um den im Umkreis von 4 m kein Gegner steht.
function openMate(m, gk) {
  const s = attackDir(m, gk.team);
  let best = null;
  let bestScore = -Infinity;
  for (const t of m.players) {
    if (t.team !== gk.team || t === gk || t.state !== 'normal') continue;
    const d = dist2d(t.pos, gk.pos);
    if (d < 4 || d > 16 || (t.pos.x - gk.pos.x) * s < -1) continue;
    const near = Math.min(...m.players.filter((o) => o.team !== gk.team).map((o) => dist2d(o.pos, t.pos)));
    const lane = m.players.some((o) => o.team !== gk.team && distToSegment(o.pos, gk.pos, t.pos) < 1.5);
    if (near < 4 || lane) continue;
    const score = near - d * 0.1;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

// Befreiungsschlag der Abwehr: im eigenen Drittel (Anteil der halben Länge), Grundchance je Entscheidung unter Druck (gewählt, nicht gemessen).
export const CLEAR_ZONE = 0.3;
export const CLEAR_CHANCE = 0.5;

// Seitlicher Spielraum des Torwarts bei einer Flanke (Anteil der halben Torbreite), Spielwert.
export const KEEPER_CROSS_Z = 0.35;
// Torwart fängt Flanken ab: bis depth Meter vor der Linie, wenn der Ball unter height Meter herunterkommt und er mit speed (m/s)
// rechtzeitig dort ist (Spielwerte, eingemessen auf Eckentore; 3,5 m ließ die Eckentore bei 13 %).
export const KEEPER_CLAIM = { depth: 5.5, height: 2.6, speed: 6.5 };
// Enge Deckung bei Flanken: Abstand des Verteidigers vor seinem Mann zum eigenen Tor hin (m).
export const CROSS_MARK_GAP = 0.3;
// Balancing-QA I7/I14 (docs/BALANCING-QA-25-I7-KOPFBALL.md, Nutzerentscheid 2026-12-03: nur Großfeld): Kopfballtore 3,5 % aller Tore
// (Premier League 13–19 %, Opta über premierleague.com), Kopfbälle aufs Tor 1,0 je Spiel, Verwertung 8,9 % (wie echt ≈ 10 %).
// Es fehlen Flanken (7,6 je Spiel). Mit dem Schalter wird auf dem Großfeld mul-mal so gern geflankt. mul ist ein Spielwert
// (per Messung eingestellt, Ziel 10–15 % Kopfballtore). Schalter aus = wie vorher.
export const BIG_CROSS = { on: false, mul: 1.5 };
// Gemessen: weder mehr Flanken (BIG_CROSS bis ×2,5) noch größere Kopfballreichweite (actions.js HEAD_REACH) bringen Kopfballtore –
// bei vielen Flanken steht keiner zentral im Strafraum. Nutzerentscheid 2026-12-03 „Strafraum-Läufe bauen“: Mit BOX_ATTACK greifen
// bei einer eigenen Flanke bis zu n Mitspieler (Mittelfeld, Sturm) die Zonen erster Pfosten, zweiter Pfosten, Elfmeterpunkt an.
// n ist ein Spielwert (per Messung eingestellt). Schalter aus = wie vorher.
// depth: Abstände vor dem Tor (m), width: seitlich in Torbreiten (½ Tor = 1). Kette der Kopfbälle (Bericht 25 Abschnitt 6): aus 6–9 m
// 18 % Tore je Kopfball aufs Tor, aus 9–12 m 3 % – darum zentral und nah (StatsBomb: 95 % der Kopfbälle aus der Breite des Fünfers).
// lead: Ausholzeit vor der Flanke (s), jitter: Streuung der Reaktion der Läufer (s), trap: Chance, dass die Abwehr herausrückt.
// Spielwerte (lead per Messung; jitter und trap gewählt).
export const BOX_ATTACK = { on: false, n: 2, depth: [4, 6, 8, 10, 12], width: [-1.6, -0.8, 0, 0.8, 1.6], lead: 0, jitter: 0.25, trap: 0.2 };
// Wie weit ein Mitspieler höchstens von der Zone weg sein darf, damit die Flanke dorthin geht: Flugzeit ≈ 1,5 s × Sprint ≈ 7 m/s
// (hergeleitet aus der Messung oben).
const BOX_REACH = 10;
const boxAttackOn = (m) => BOX_ATTACK.on && BOX_ATTACK.n > 0 && (m.pitch.base ?? m.pitch.id) === 'grossfeld';
// Freie Stelle im Strafraum (Nutzerhinweis 2026-12-03: Spieler suchen Räume, sprinten in Schnittstellen): Raster 4–12 m vor dem Tor,
// bis 1,6 Torbreiten zur Seite. Wertung: Abstand zum nächsten Gegner (Lücke) minus Laufweg (erreichbar), dazu leicht zur Mitte.
// avoid: schon vergebene Stellen (≥ 3 m Abstand). Gewichte gewählt (Spielwerte), Wirkung per Messung.
function boxGap(m, team, p, avoid = []) {
  const { pitch } = m;
  const s = attackDir(m, team);
  const gw = pitch.goalHalfWidth;
  let best = null;
  for (const dx of BOX_ATTACK.depth) {
    for (const k of BOX_ATTACK.width) {
      const spot = { x: s * (pitch.halfLength - dx), z: k * gw };
      if (avoid.some((a) => dist2d(a, spot) < 3)) continue;
      let free = 9;
      for (const o of m.players) if (o.team !== team && o.state === 'normal') free = Math.min(free, dist2d(o.pos, spot) * (o.role === 'gk' ? 0.7 : 1));
      const score = free - 0.15 * dist2d(p.pos, spot) - 0.08 * Math.abs(spot.z) - 0.05 * dx;
      if (!best || score > best.score) best = { ...spot, score, free };
    }
  }
  return best;
}
const crossK = (m) => (BIG_CROSS.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' ? BIG_CROSS.mul : 1);
export function keeperIntent(m, p, dt) {
  const { ball, pitch } = m;
  const s = attackDir(m, p.team);
  const goalX = -s * pitch.halfLength;
  const gw = pitch.goalHalfWidth;
  p.dribbleDir = { x: s, z: 0 };

  if (ball.holder === p.id) {
    p.holdTimer += dt;
    p.facing = { x: s, z: 0 };
    // Erst abwerfen, wenn die Gegner aus dem Strafraum sind (spätestens nach 3 s). Die Regel erlaubt 8 s (IFAB Regel 12,
    // seit 1.7.2025; sonst Eckstoß für den Gegner) – der Torwart wird nie vom Menschen gesteuert und bleibt immer darunter.
    // Ist ein Mitspieler frei, wirft er kurz – sonst Abschlag weit nach vorne.
    const crowded = m.players.some((o) => o.team !== p.team && dist2d(o.pos, p.pos) < keeperZone(pitch) * 0.6);
    if (!p.pending && (p.holdTimer > 3 || (p.holdTimer > 1.0 && !crowded))) {
      const free = openMate(m, p);
      p.pending = free ? { type: 'pass', ttl: 0.5, cone: -0.2, targetId: free.id } : { type: 'pass', ttl: 0.5, cone: -0.2, lofted: true, minDist: 9 };
    }
    return { move: { x: 0, z: 0 }, sprint: false };
  }
  p.holdTimer = 0;

  // Außerhalb des Torraums gibt es keine Hände: Hat er den Ball am Fuß, spielt er ihn sofort weg –
  // kurz zum freien Mitspieler oder weit nach vorne.
  if (!ball.holder && !p.pending && ball.lastTouch === p.id && ball.lastAction === 'dribble' && ball.pos.y < 0.7 && dist2d(p.pos, ball.pos) < 1.2 && !inHandZone(pitch, ball.pos, goalX, 0.2)) {
    const free = openMate(m, p);
    p.pending = free ? { type: 'pass', ttl: 0.5, cone: -0.2, targetId: free.id } : { type: 'pass', ttl: 0.5, cone: -0.2, lofted: true, minDist: 9 };
  }

  // Elfmeter: auf der Linie warten, dann eine Ecke raten – wie im Elfmeterschießen.
  const sp = m.setPiece;
  if (sp?.type === 'penalty' && sp.team !== p.team && (!sp.taken || m.time - (m.penaltyKick ?? -9) < 1.2)) {
    if (!sp.taken) {
      p.penaltyDive = m.rng.chance(0.2) ? 0 : m.rng.chance(0.5) ? 1 : -1;
      return { move: { x: 0, z: 0 }, sprint: false };
    }
    if (m.time - m.penaltyKick < keeperReaction(m, p) * 0.8) return { move: { x: 0, z: 0 }, sprint: false };
    const dz = (p.penaltyDive ?? 0) * gw * 0.6 - p.pos.z;
    if (p.penaltyDive && p.diveAnim <= 0) {
      p.diveAnim = 0.5;
      p.diveSide = p.penaltyDive * -s;
    }
    return { move: { x: 0, z: Math.abs(dz) < 0.05 ? 0 : Math.sign(dz) }, sprint: true };
  }

  // Mit nach vorn bei der letzten Ecke (setpieces.js keeperUp): bleibt im gegnerischen Strafraum, bis die Ecke getreten ist und
  // der Ball kurz unterwegs war, dann im Sprint zurück.
  if (p.upFront) {
    const up = p.upFront;
    const cs = m.setPiece;
    if (up.until == null && !(cs?.type === 'corner' && cs.team === p.team && !cs.taken)) up.until = m.time + 2.5;
    if ((up.until == null || m.time < up.until) && ball.pos.x * s > 0 && !(ball.holder != null && m.players.find((o) => o.id === ball.holder)?.team !== p.team)) {
      const spot = { x: s * (pitch.halfLength - Math.min(9, pitch.halfLength * 0.38) + 1.5), z: clamp(ball.pos.z * 0.3, -3, 3) };
      const d = { x: spot.x - p.pos.x, z: spot.z - p.pos.z };
      const l = Math.hypot(d.x, d.z);
      return { move: l < 0.4 ? { x: 0, z: 0 } : { x: d.x / l, z: d.z / l }, sprint: false };
    }
    p.upFront = null;
  }

  let tx = goalX + s * 0.8;
  let tz = clamp(ball.pos.z * 0.4, -gw - 0.2, gw + 0.2);
  // Reaktionszeit: Erst nach einem Moment erkennt der Keeper die Schussrichtung –
  // bis dahin bleibt er, wo er war. Gute Keeper sind schneller.
  const reaction = keeperReaction(m, p);
  const reacting = m.shotTime != null && m.time - m.shotTime < reaction;
  // Flanke des Gegners in der Luft (noch kein Schuss): mittig bleiben, leicht zur Ballseite – dann reagiert er auf den Kopfball.
  // Vorher lief er dorthin, wo die Flanke seine Linie gekreuzt hätte (meist an den Pfosten), und der Kopfball ging in die
  // freie Ecke (real kommen 11–13 % der Kopfbälle aufs Tor rein: MLS 2011–2015, Frauen-WM 2019).
  const crossing = m.pass?.cross && m.pass.team !== p.team && !ball.holder && ball.lastAction !== 'shoot' && ball.lastAction !== 'header';
  if (reacting && p.keeperTz != null) tz = p.keeperTz;
  else if (crossing) tz = clamp(ball.pos.z * 0.15, -gw * KEEPER_CROSS_Z, gw * KEEPER_CROSS_Z);
  else if (ball.vel.x * -s > 2) {
    const t = (tx - ball.pos.x) / ball.vel.x;
    if (t > 0 && t < 2) tz = clamp(ball.pos.z + ball.vel.z * t, -gw - 0.6, gw + 0.6);
  }
  p.keeperTz = tz;
  // Eins gegen eins: Kommt ein Gegner mit Ball frei aufs Tor, geht der Keeper raus
  // und verkürzt den Winkel – auf der Linie zwischen Ball und Tormitte.
  const carrier = ball.lastTouch && getPlayer(m, ball.lastTouch);
  const sweep = pitch.keeperSweep;
  // Großfeld: Bei gegnerischem Ballbesitz im Anflug steht er etwas vor der Linie, auf der Linie zwischen Ball und Tormitte.
  if (sweep && carrier && carrier.team !== p.team && !ball.holder) {
    const dBall = hypot(ball.pos.x - goalX, ball.pos.z);
    if (dBall < 30) {
      const dir0 = norm(ball.pos.x - goalX, ball.pos.z);
      const stance = clamp(sweep.stanceK * dBall - sweep.stanceOff, 0.8, sweep.stanceMax);
      tx = goalX + dir0.x * stance;
    }
  }
  if (!reacting && carrier && carrier.team !== p.team && ball.pos.y < 0.6 && dist2d(carrier.pos, ball.pos) < 1.3) {
    const dGoal = hypot(ball.pos.x - goalX, ball.pos.z);
    const covered = m.players.some((o) => o.team === p.team && o !== p && o.state === 'normal' && distToSegment(o.pos, ball.pos, { x: goalX, z: 0 }) < 1 && dist2d(o.pos, { x: goalX, z: 0 }) < dGoal);
    if (dGoal < (sweep?.duelFrom ?? 11) && !covered) {
      // Nur bis an den Rand des Torraums: weiter draußen dürfte er den Ball nicht mehr mit den Händen spielen
      // (Großfeld: bis zum Strafraum der Simulation, pitch.keeperSweep).
      const out = clamp(dGoal * 0.35, 0.8, sweep?.outMax ?? HAND_ZONE.depth) * (0.7 + 0.3 * soft(p.attrs.keeping));
      const dir = norm(ball.pos.x - goalX, ball.pos.z);
      tx = goalX + dir.x * out;
      tz = dir.z * out;
    }
  }
  // Freie Bälle vor dem Tor holt er sich – ohne Hände (außerhalb des Torraums) aber nur, wenn
  // sie nah am Tor liegen; weiter draußen wäre er mit dem Fuß im Gewühl.
  const dMe = dist2d(p.pos, ball.pos);
  const beaten = m.players.some((o) => o.team !== p.team && dist2d(o.pos, ball.pos) < dMe - 0.5);
  const claim = (sweep?.claim ?? HAND_ZONE.depth) + 0.5;
  if (!ball.holder && !beaten && Math.abs(ball.pos.x - goalX) < claim && Math.abs(ball.pos.z) < Math.max(claim, gw + 1) && ballSpeed(ball) < 6) {
    tx = ball.pos.x;
    tz = ball.pos.z;
  }
  // Flanke in den Fünfmeterraum, wo er die Hände nehmen darf (Großfeld: im ganzen Strafraum): rausgehen und abfangen.
  // Vorher blieb er auf der Linie und hatte bei 1 % der Ecken den ersten Kontakt; Eckentore Großfeld 14,5 % (real 2,6–4,6 %,
  // WM 2022 / Copa América 2021). Mit KEEPER_CLAIM 8 % – dafür weniger Kopfballtore (vom Nutzer so entschieden, 2026-10-29).
  if (crossing && sweep?.handsInBox) {
    const g = 9.81;
    const path = BALL_AIR.on ? flightPath(m) : null; // Bahn mit Luftwiderstand und Effet (Punkt 23)
    for (let i = 0, t = 0.05; path ? i < path.n : t <= 2.5; i++, t += 0.05) {
      const q = path?.at(i);
      if (q) t = q.t;
      const y = q ? q.y : ball.pos.y + ball.vel.y * t - 0.5 * g * t * t;
      if ((q ? q.vy : ball.vel.y - g * t) > 0 || y > KEEPER_CLAIM.height) continue;
      const sx = q ? q.x : ball.pos.x + ball.vel.x * t;
      const sz = q ? q.z : ball.pos.z + ball.vel.z * t;
      if (Math.abs(sx - goalX) < KEEPER_CLAIM.depth && Math.abs(sz) < gw + 2 && dist2d(p.pos, { x: sx, z: sz }) <= KEEPER_CLAIM.speed * t + 0.6) {
        tx = sx;
        tz = sz;
      }
      break;
    }
  }
  const dx = tx - p.pos.x;
  const dz = tz - p.pos.z;
  const d = len(dx, dz);
  if (d < 0.15) return { move: { x: 0, z: 0 }, sprint: false };
  const n = norm(dx, dz);
  const k = Math.min(1, d / 1.5);
  return { move: { x: n.x * k, z: n.z * k }, sprint: d > 2 };
}
