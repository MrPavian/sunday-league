import { Vector3 } from 'three';
import { paintTile } from './atlas.js';
import { HIDDEN } from './bones.js';
import { DRIVE, planDrive } from './drive.js';
import { gestureLayer, celebrateLayer } from './gestures.js';
import { groundLayer } from './ground.js';
import { headerAim, headerDip, headerTurn } from './header.js';
import { catchPose, crouch, HOLD_ARM, keeperDiveLayer, keeperDropLayer, keeperDuckLayer, keeperFumbleLayer, keeperJumpLayer, keeperPunchLayer, keeperReadyLayer, keeperThrowLayer } from './keeper.js';
import { joyNow } from './joy.js';
import { setFace } from './model.js';
import { MOTION } from './motion.js';
import { releaseLayer, releaseLean } from './release.js';
import { RUNUP } from './runup.js';
import { ACTS, acroPose, arm, armTo, clamp01, clearGround, fallPose, foulActPose, IN_BACK, IN_CARRY, IN_FOLLOW, IN_REL, IN_REL_AT, inRunArm, inRunLean, kickPose, legTo, leg, lerp, locomotion, keepLegs, mix3, mixPose, PICK, pickDown, resetPose, risePose, smooth, snapPose, trickPose } from './poses.js';
import { GUARD, leadBall, plantKick, reachFoot, soleFoot } from './stride.js';
import { shotStyle } from './style.js';
import { pressArm, savePose } from './save.js';
import { STRIKE } from './strike.js';
import { downPose, lie, pokePose, slidePose } from './tackle.js';
import { FALL } from '../reactions.js';

// --- Animation ----------------------------------------------------------------------
// animatePlayer wendet eine feste, geordnete Liste kleiner Ebenen an (LAYERS): zuerst das Laufen, darüber nacheinander
// Schuss, Torwart-Haltungen, Einwurf, Kopfball, Trick, Zweikampf, Kontakt, Grätsche, Aufstehen, Hechtsprung, Gesten,
// Jubel und Fouls. Die Reihenfolge ist wichtig – spätere Ebenen überschreiben oder überblenden frühere.
// Gemeinsamer Zustand: das Objekt `st` (Eingaben, model, bn, s = Lauftempo 0…1, hipY, face); eine Ebene liest daraus
// und setzt Knochen sowie st.face. Torwart-Ebenen stehen in keeper.js, Gesten und Jubel in gestures.js.

function limpLayer(st) {
  const { bn, model, s, injured } = st;
  // Mit Schürfwunde humpelt man ein bisschen.
  const hurt = !!injured;
  if (hurt) {
    bn.hips.rotation.z += Math.sin(model.phase) * 0.07 * s;
    st.face = 'pain';
  }
  if (model.cloth && hurt !== model.cloth.plaster) {
    model.cloth.plaster = hurt;
    paintTile(model.cloth);
  }
  model.plaster.visible = hurt;
}

// Neigung aus der Simulation (MatchView BODY_SIM.lean): lean > 0 vor (Antritt), < 0 zurück (Bremsen); roll = Kurvenlage.
function leanLayer(st) {
  const { bn, lean, roll, state } = st;
  if (state !== 'normal' || (!lean && !roll)) return;
  bn.spine.rotation.x += lean;
  bn.head.rotation.x -= lean * 0.7; // der Blick bleibt nach vorn
  bn.spine.rotation.z += roll;
  if (!MOTION.touch) bn.hips.rotation.z += roll * 0.4;
}

// Ball verspringt (MatchView BODY_SIM.misc, Ereignis miscontrol): misc = { t 0…1, side ±1, under }. Verspringer: Ball prallt
// vom Fuß weg, Oberkörper zurück, Arme raus; unter dem Fuß durch: Fuß kommt zu spät, Blick hinterher. Winkel gewählt.
function miscLayer(st) {
  const { bn, misc, state } = st;
  if (!misc || misc.t >= 1 || state !== 'normal') return;
  const k = Math.sin(Math.PI * Math.min(1, misc.t * 1.2));
  const s = misc.side > 0 ? 'R' : 'L';
  if (misc.under) {
    legTo(bn, s, -0.35, 0.25, 0.45, k);
    bn.spine.rotation.x += 0.2 * k;
    bn.head.rotation.x += 0.45 * k;
  } else {
    legTo(bn, s, -0.7, 0.55, 0.2, k);
    bn.spine.rotation.x -= 0.25 * k;
    bn.head.rotation.x += 0.25 * k;
  }
  if (MOTION.touch) clearGround(bn, s, 0.025 * k);
  armTo(bn, 'L', -0.25, 1.0, -0.4, k);
  armTo(bn, 'R', -0.25, 1.0, -0.4, k);
  st.face = 'surprised';
}

const KICK_BONES = ['hips', 'spine', 'head', 'upperArmL', 'upperArmR', 'lowerArmL', 'lowerArmR', 'upperLegL', 'upperLegR', 'lowerLegL', 'lowerLegR', 'footL', 'footR'];
const HIP = new Vector3(), KNEE = new Vector3(), FOOT = new Vector3(), AIM = new Vector3(), JX = new Vector3(), JZ = new Vector3();
// Schussfuß an den Ball (R.bx, R.bz), w 0…1: Die Fußmitte steht REACH_BALL m davor (Ballradius + halbe Fußbreite) und BALL_UP m hoch. Das Knie
// gibt den Abstand zur Hüfte (Kosinussatz), der Oberschenkel dreht vor und zur Seite (kleinste Quadrate); gilt so für jede Fußfläche.
const REACH_BALL = 0.16, BALL_UP = 0.08, STEP = 0.02;
function toBall(m, foot, R, w) {
  if (!(w > 0)) return;
  const side = foot > 0 ? 'R' : 'L', leg = m.bones[`upperLeg${side}`], shin = m.bones[`lowerLeg${side}`], up = leg.rotation, knee = shin.rotation, yaw = R.to ?? m.group.rotation.y;
  const x0 = up.x, z0 = up.z, k0 = knee.x, mid = (out) => (leg.updateWorldMatrix(false, true), m.bones[`foot${side}`].localToWorld(out.set(0, -0.04, 0.09)));
  m.group.updateMatrixWorld(true);
  AIM.set(R.bx - Math.sin(yaw) * REACH_BALL, Math.max(BALL_UP, (R.by ?? 0) - 0.03), R.bz - Math.cos(yaw) * REACH_BALL);
  leg.getWorldPosition(HIP);
  knee.x = Math.max(0.5, k0); // eindeutig gebeugt
  for (let i = 0; i < 3; i++) {
    mid(FOOT), shin.getWorldPosition(KNEE);
    const a = HIP.distanceTo(KNEE), b = KNEE.distanceTo(FOOT), at = (d) => Math.acos(cap((d * d - a * a - b * b) / (2 * a * b), 1));
    if (i === 0) knee.x += at(HIP.distanceTo(AIM)) - at(HIP.distanceTo(FOOT)), mid(FOOT);
    (up.x += STEP), mid(JX).sub(FOOT), (up.x -= STEP);
    (up.z += STEP), mid(JZ).sub(FOOT), (up.z -= STEP);
    FOOT.subVectors(AIM, FOOT);
    const xx = JX.dot(JX), xz = JX.dot(JZ), zz = JZ.dot(JZ), ex = JX.dot(FOOT), ez = JZ.dot(FOOT), det = xx * zz - xz * xz;
    up.x += cap(((ex * zz - ez * xz) / det) * STEP, 0.5);
    up.z += cap(((ez * xx - ex * xz) / det) * STEP, 0.5);
  }
  up.x = lerp(x0, up.x, w);
  up.z = lerp(z0, up.z, w);
  knee.x = lerp(k0, knee.x, w);
}
const cap = (x, a) => Math.max(-a, Math.min(a, x));
// Schussbein beim Abspiel (strike.js), u 0…1 vom Ausholen bis zum Treffer: Das Knie bleibt erst gebeugt (der Fuß kommt unter dem Körper durch), der
// Oberschenkel zieht vor, dann schnellt der Unterschenkel nach. Ausgangslage ist die Haltung beim Treffer, so passt der Weg danach dazu.
function swingLeg(m, foot, S, u) {
  const side = foot > 0 ? 'R' : 'L', up = m.bones[`upperLeg${side}`].rotation, knee = m.bones[`lowerLeg${side}`].rotation;
  if (u <= 0) return void ((knee.x = lerp(knee.x, Math.max(knee.x, STRIKE.knee), S.prep)), (S.thigh = up.x));
  toBall(m, foot, S, 1);
  up.x = lerp(S.thigh, up.x, u);
  up.z *= u;
  knee.x = lerp(STRIKE.knee, knee.x, u * u);
  clearGround(m.bones, side);
}
const KICK_A = new Float32Array(KICK_BONES.length * 3 + 1);
// Zwischen zwei Schusshaltungen a und b (je Zeit, Kraft, Fläche), w 0…1, Oberschenkel des Schussbeins thigh.
function kickBetween(bn, foot, a, b, w, Z, thigh = w) {
  let i = 0;
  kickPose(bn, a[0], a[1], foot, a[2], Z);
  for (const k of KICK_BONES) for (const x of ['x', 'y', 'z']) KICK_A[i++] = bn[k].rotation[x];
  KICK_A[i] = bn.hips.position.y;
  kickPose(bn, b[0], b[1], foot, b[2], Z);
  i = 0;
  for (const k of KICK_BONES) for (const x of ['x', 'y', 'z']) bn[k].rotation[x] = lerp(KICK_A[i++], bn[k].rotation[x], k === (foot > 0 ? 'upperLegR' : 'upperLegL') ? thigh : w);
  bn.hips.position.y = lerp(KICK_A[i], bn.hips.position.y, w);
  clearGround(bn, foot > 0 ? 'R' : 'L');
}
// Schuss nach dem Anlauf (runup.js): Der Zeitpunkt ist bekannt, das Bein schwingt vor dem Kontakt durch (kickPrep 1…2). Mit welcher Fläche er
// trifft, steht erst beim Schuss fest: aus der erwarteten weich hinüber.
function runupKick({ bn, model, dt, kickAnim, kickPrep, kickFoot, kickSurf }, R, kt, P, Z) {
  if (kickAnim <= 0 && R.prep > 0) {
    (R.surf = kickSurf), (R.power = P);
    const u = kickPrep - 1, own = R === model.strike; // Abspiel (strike.js)
    if (own) kickBetween(bn, kickFoot, [0.35, P, kickSurf], [0.5, P, kickSurf], Math.max(0, u) ** 2, Z, u > 0 ? 1 : 0); // kickW blendet das Ausholen ein, das Schussbein führt swingLeg
    else if (u > 0) kickBetween(bn, kickFoot, [0.35, P, kickSurf], [0.5, P, kickSurf], u ** 2, Z, Math.sin((u * Math.PI) / 2)); // erst der Oberschenkel, dann schnellt der Unterschenkel nach vorn (Kellis & Katis 2007)
    else kickPose(bn, kt, P, kickFoot, kickSurf, Z);
    return void (R.reach = u);
  }
  R.blend = R.surf === undefined ? 1 : Math.min(1, (R.blend ?? 0) + dt / RUNUP.blend);
  const t = Math.max(0.5, kt);
  if (R.blend < 1) kickBetween(bn, kickFoot, [t, R.power, R.surf], [t, P, kickSurf], R.blend, Z);
  else kickPose(bn, kt, P, kickFoot, kickSurf, Z);
  if (R.surf === undefined) return;
  R.reach = 1 - R.since / RUNUP.free; // nach dem Kontakt wieder frei
  R.since += dt;
}
function kickLayer(st) {
  const { bn, model, dt, state, kick, kickAnim, kickTail, kickPrep, kickFoot, kickSurf } = st;
  // Schuss/Pass als Schicht über dem Laufen: Ausholen (kickPrep) blendet ein, Kontakt und Durchschwung
  // (kickAnim), danach klingt es aus (kickTail) und geht weich ins Laufen zurück. Eine Aktion ohne
  // Ausholen blendet in ~3 Bildern ein.
  const kTarget = kickAnim > 0 ? 1 : kickTail > 0 ? smooth(0, 1, kickTail) : smooth(0, 1, kickPrep);
  const kPrev = model.kickW ?? 0;
  model.kickW = model.strike && !model.strike.hit ? Math.max(kPrev, Math.min(1, model.strike.prep)) : kTarget > kPrev && dt > 0 ? Math.min(kTarget, kPrev + dt / 0.05) : kTarget;
  const poke = st.tackle?.kind === 'poke' ? st.tackle : null;
  if (model.kickW > 0 && !poke && (state === 'normal' || state === 'poke')) {
    const t0 = 1 - kickAnim / 0.3;
    // Nach dem Kontakt (0,47) läuft der Durchschwung etwas langsamer, das Ausklingen hängt sich bei 0,8 an.
    const kt = kickAnim > 0 ? (t0 < 0.47 ? t0 : 0.47 + (t0 - 0.47) * 0.62) : kickTail > 0 ? 0.8 + 0.2 * (1 - kickTail) : 0.35 * Math.min(1, kickPrep);
    const base = snapPose(model);
    const P = kick === 'pass' ? 0.55 : 1, R = model.strike ?? model.runup, Z = shotStyle(model);
    if (R) runupKick(st, R, kt, P, Z);
    else kickPose(bn, kt, P, kickFoot, kickSurf, Z);
    if (R && R === model.strike) bn[kickFoot > 0 ? 'upperLegR' : 'upperLegL'].rotation.y *= R.leg; // Körper steht schräg zum Ziel
    if (MOTION.stand) bn[kickFoot > 0 ? 'footR' : 'footL'].rotation.y = 0; // Fußspitze nicht mehr wie im Stand nach außen: Die Fläche zeigt zum Ball
    mixPose(model, base, model.kickW);
    st.face = 'effort';
  }
  if (!MOTION.kick && !MOTION.touch && !MOTION.tackle) return;
  if (poke) return void (plantKick(model, poke.side === 'L' ? 'R' : 'L', dt, state === 'poke', st.speed), pokePose(model, poke), (st.face = 'effort'));
  const on = MOTION.kick && model.kickW > 0 && state === 'normal' && kickSurf !== 'hacke', side = on ? kickFoot : takeSide(st);
  plantKick(model, side > 0 ? 'L' : 'R', dt, side !== 0, st.speed);
  const R = model.strike ?? model.runup;
  if (on && R && R === model.strike && !R.out) swingLeg(model, kickFoot, R, Math.max(0, R.reach));
  else if (on && R?.reach > 0) toBall(model, kickFoot, R, R.reach);
  else if (on && model.release && !model.release.throws) releaseLean(bn, model.release), toBall(model, kickFoot, model.release, model.release.reach); // Abschlag aus der Hand (release.js)
}

function holdLayer(st) {
  const { bn, s, state, dive, holding, tinRun, tinT, catchKind, catchT, pick } = st;
  // Einwurf mit Anlauf: Ball erst vor dem Bauch, dann hinter dem Kopf (tinRun), beide Arme werfen über
  // den Kopf nach vorn (tinT, Loslassen bei IN_REL_AT), der Schwung zieht den Oberkörper nach, ein Fuß
  // steigt vor, das andere Bein schleift nach.
  if (pick > 0 && !(tinRun > 0 || tinT > 0) && state === 'normal' && !dive) {
    // Einwurf nach dem Aufstellen: bückt sich nach dem Ball und nimmt ihn vor den Bauch.
    const a = mix3(IN_CARRY, PICK.arm, pickDown(pick)), w = smooth(0, 0.3, pick);
    for (const S of ['L', 'R']) armTo(bn, S, a[0], a[1], a[2], w);
    bn.spine.rotation.x = lerp(bn.spine.rotation.x, lerp(0.1, PICK.bend, pickDown(pick)), w);
    bn.head.rotation.x = -0.25 * pickDown(pick);
  } else if ((tinRun > 0 || tinT > 0) && state === 'normal' && !dive) {
    let a = inRunArm(tinRun);
    let lean = inRunLean(tinRun);
    let g = 0;
    if (tinT > 0) {
      const toRel = smooth(0, IN_REL_AT, tinT);
      const to = tinT < IN_REL_AT ? mix3(IN_BACK, IN_REL, toRel) : mix3(IN_REL, IN_FOLLOW, smooth(IN_REL_AT, 1, tinT));
      const leanTo = tinT < IN_REL_AT ? lerp(-0.15, 0.2, toRel) : lerp(0.2, 0.35, smooth(IN_REL_AT, 1, tinT));
      const into = smooth(0, 0.08, tinT); // aus der Haltung des Anlaufs heraus, auch bei frühem Wurf
      a = mix3(a, to, into);
      lean = lerp(lean, leanTo, into);
      g = toRel;
    }
    const w = pick > 0 ? 1 : smooth(0, 0.1, tinRun); // die ersten Bilder aus der Laufbewegung heraus
    armTo(bn, 'L', a[0], a[1], a[2], w);
    armTo(bn, 'R', a[0], a[1], a[2], w);
    bn.spine.rotation.x = lerp(bn.spine.rotation.x, lean + 0.12 * s, w);
    bn.head.rotation.x = -0.1 * g;
    if (g > 0) {
      bn.upperLegL.rotation.x = lerp(bn.upperLegL.rotation.x, -0.5, g);
      bn.lowerLegL.rotation.x = lerp(bn.lowerLegL.rotation.x, 0.35, g);
      bn.footL.rotation.x = lerp(bn.footL.rotation.x, 0.1, g);
      bn.upperLegR.rotation.x = lerp(bn.upperLegR.rotation.x, 0.4, g);
      bn.lowerLegR.rotation.x = lerp(bn.lowerLegR.rotation.x, 0.55, g);
      bn.footR.rotation.x = lerp(bn.footR.rotation.x, 0.7, g);
      bn.hips.position.y -= 0.05 * g;
    }
    st.face = 'effort';
  } else if (holding === 'chest') {
    arm(bn, 'L', ...HOLD_ARM);
    arm(bn, 'R', ...HOLD_ARM);
    if (catchKind && catchT < 1) catchPose(bn, catchKind, catchT);
  } else if (holding === 'overhead') {
    arm(bn, 'L', -2.85, 0.12, -0.75); // Einwurf
    arm(bn, 'R', -2.85, 0.12, -0.75);
  }
}

function headerLayer(st) {
  const { bn, model, headAnim, headPrep, headJump, head } = st;
  if (head) {
    if (head.on || head.w > 0) headerAim(model, head);
    if (head.on) st.face = 'effort';
    return;
  }
  if (headAnim > 0 || headPrep > 0) {
    // Kopfball: Anlauf und Absprung (Knie federn kurz ein, dann strecken sich die Beine, ein Knie zieht hoch, die Arme
    // schwingen mit) → Oberkörper und Kopf zurück → nach vorn schnappen → KONTAKT bei t = 0,5 (höchster Punkt, Kopf schnellt
    // vor) → Landung (Knie federn ab, Arme gehen auseinander) → aufrichten. Vor dem Kontakt treibt headPrep die Bewegung
    // (MatchView sieht den Ball kommen), danach der Kopfball der Simulation (headAnim 0,3 → 0).
    const t = headAnim > 0 ? 0.5 + 0.5 * (1 - headAnim / 0.3) : 0.5 * Math.min(1, headPrep);
    const jmp = headAnim > 0 ? headJump : 1;
    const air = Math.sin(Math.min(1, t < 0.5 ? t : 0.5 + (t - 0.5) * 1.25) * Math.PI); // nach dem Kontakt geht es schneller runter
    const crouchIn = (1 - smooth(0, 0.16, t)) * (headPrep > 0 && headAnim <= 0 ? smooth(0, 0.05, t) : 0); // Einfedern vor dem Absprung
    const land = smooth(0.74, 0.9, t) * (1 - smooth(0.93, 1, t)); // Aufkommen: tief in die Knie, dann hoch
    bn.hips.position.y += air * 0.32 * jmp - 0.07 * crouchIn * jmp - 0.09 * land * jmp;
    const snap = t < 0.38 ? -(t / 0.38) : t < 0.55 ? lerp(-1, 1, (t - 0.38) / 0.17) : lerp(1, 0.2, (t - 0.55) / 0.45);
    bn.spine.rotation.x = 0.35 * snap + 0.12 * land;
    bn.head.rotation.x = 0.4 * snap;
    const up = air * jmp;
    // Beine: in der Luft Schere (ein Knie hoch, das andere angezogen), bei der Landung beide Knie gebeugt.
    leg(bn, 'L', -0.35 - 0.55 * up - 0.25 * land, 0.8 + 0.3 * up + 0.35 * land, 0.3);
    leg(bn, 'R', 0.1 - 0.15 * up - 0.15 * land, 0.9 + 0.1 * up + 0.3 * land, 0.3);
    // Arme: schwingen beim Absprung nach oben-außen, beim Kontakt zur Seite für Balance, bei der Landung nach unten.
    const sw = 1 - smooth(0.5, 0.85, t);
    arm(bn, 'L', lerp(-0.7, -1.45, up * sw), lerp(0.55, 0.95, up), -0.6 + 0.3 * up * sw);
    arm(bn, 'R', lerp(-0.7, -1.45, up * sw), lerp(0.55, 0.95, up), -0.6 + 0.3 * up * sw);
    st.face = 'effort';
  }
}

// Ballannahme (Gameplay 2.0, Punkt 27): hoher Ball mit der Brust (Oberkörper zurück, Arme seitlich) oder dem Oberschenkel
// (Knie hoch, Arme zum Ausbalancieren). ctrl = { kind: 'brust'|'schenkel'|'fuss', t 0…1 }. Winkel gewählt, Vorzeichen wie bei den Gesten
// (spine.rotation.x < 0 = zurück, upperLeg.rotation.x < 0 = nach vorn).
// Ballannahme mit Fuß oder Oberschenkel: welches Bein zum Ball geht (±1), 0 = keine. Im schnellen Lauf wird der Ball im Schritt
// mitgenommen, kein Standbein.
const TAKE_RUN = 4;
const THIGH_STAND = 1.5; // darüber (m/s) läuft er bei der Oberschenkel-Annahme weiter, statt auf einem Bein stehen zu bleiben (Spielwert)
// Im Lauf nimmt das Bein den Ball, das gerade schwingt, sonst rutschte das andere über den Boden. Stehen beide, das hintere (es hebt gleich ab). ±1
export function thighSide(model, other) {
  const f = model.fp;
  if (!f || f.idle) return other; // im Stand
  if (f.L.on !== f.R.on) return f.L.on ? 1 : -1;
  const back = model.bones.upperLegL.rotation.x > model.bones.upperLegR.rotation.x ? -1 : 1;
  return f.L.on ? back : -back;
}
function takeSide({ ctrl, reach, state, speed, misc }) {
  if (!MOTION.touch || state !== 'normal' || speed > TAKE_RUN) return 0;
  if (reach?.w > 0.05) return reach.side;
  if (ctrl?.kind === 'schenkel' && ctrl.t < 0.8 && speed < THIGH_STAND) return ctrl.side;
  return misc && misc.t < 0.8 ? misc.side : 0;
}

function controlLayer(st) {
  const { bn, model, ctrl, reach } = st;
  if (MOTION.touch && reach?.w > 0 && st.state === 'normal') {
    // Innenseite des Fußes an den Ball, Oberkörper darüber, Blick zum Ball (MatchView receive).
    const s = reach.side > 0 ? 'R' : 'L', w = reach.w;
    if (reach.sole) soleFoot(model, s, reach.x, reach.z, w);
    else if (st.speed <= TAKE_RUN || !model.fp[s].on) reachFoot(model, s, reach.x, reach.z, w);
    armTo(bn, 'L', -0.15, 0.55, -0.4, w);
    armTo(bn, 'R', -0.15, 0.55, -0.4, w);
    bn.spine.rotation.x += 0.12 * w;
    bn.head.rotation.x += 0.35 * w;
    return;
  }
  if (st.lead?.w > 0 && st.state === 'normal') return leadBall(model, st.lead);
  if (!ctrl || ctrl.t >= 1) return;
  const k = Math.sin(Math.PI * Math.min(1, ctrl.t * 1.25));
  if (ctrl.kind === 'brust') {
    bn.spine.rotation.x -= 0.38 * k;
    bn.head.rotation.x += 0.3 * k;
    armTo(bn, 'L', -0.55, 0.95, -0.45, k);
    armTo(bn, 'R', -0.55, 0.95, -0.45, k);
  } else if (ctrl.kind === 'fuss') {
    if (MOTION.touch && reach) return; // schon oben; ohne Ballposition die einfache Bewegung
    // Flache Annahme (BODY_SIM.foot): Fuß dem Ball entgegen, Knie locker zum Abfedern, Blick zum Ball.
    const s = ctrl.side > 0 ? 'R' : 'L';
    legTo(bn, s, -0.45, 0.35, 0.3, k);
    armTo(bn, 'L', -0.15, 0.55, -0.4, k);
    armTo(bn, 'R', -0.15, 0.55, -0.4, k);
    bn.spine.rotation.x += 0.12 * k;
    bn.head.rotation.x += 0.35 * k;
  } else {
    const s = ctrl.side > 0 ? 'R' : 'L';
    legTo(bn, s, -1.35, 1.25, 0.35, k);
    if (MOTION.touch) clearGround(bn, s, 0.025 * k);
    armTo(bn, 'L', -0.3, 0.85, -0.35, k);
    armTo(bn, 'R', -0.3, 0.85, -0.35, k);
    bn.spine.rotation.x += 0.15 * k;
    bn.head.rotation.x += 0.35 * k;
  }
}

// Mauer beim Freistoß (Punkt 27): Mit dem Schuss springt sie hoch und dreht sich weg, Hände schützend vor dem Körper.
// wallJump 0…1 (Anteil der Sprungzeit).
function wallLayer(st) {
  const { bn, wallJump } = st;
  if (!(wallJump > 0) || wallJump >= 1) return;
  const k = Math.sin(Math.PI * wallJump);
  bn.hips.position.y += 0.3 * k;
  bn.hips.rotation.y += 1.1 * Math.min(1, wallJump * 2.5) * (1 - wallJump * 0.3);
  legTo(bn, 'L', -0.5, 1.0, 0.3, k);
  legTo(bn, 'R', -0.35, 0.85, 0.3, k);
  armTo(bn, 'L', -1.35, 0.15, -1.7, k);
  armTo(bn, 'R', -0.6, 0.25, -1.5, k);
  bn.spine.rotation.x += 0.2 * k;
}

// Über die Grätsche springen (reactions.js slideDodger): hop 0…1 – kurzer Hüpfer, Knie angezogen, Arme zur Balance raus.
function hopLayer(st) {
  const { bn, hop, model } = st;
  if (!(hop > 0) || hop >= 1) return;
  const k = Math.sin(Math.PI * hop) * (model.runup?.hop ? RUNUP.hop : 1);
  bn.hips.position.y += 0.38 * k;
  legTo(bn, 'L', -0.9, 1.5, 0.2, k);
  legTo(bn, 'R', -0.4, 1.1, 0.2, k);
  armTo(bn, 'L', -0.4, 1.0, -0.4, k);
  armTo(bn, 'R', -0.4, 1.0, -0.4, k);
  bn.spine.rotation.x += 0.15 * k;
}

// Schuss mit dem Bein blocken (reactions.js LEG_BLOCK): blockT 0…1, blockX/blockZ – Ball seitlich/vor der Figur (m). Das Bein auf der
// Ballseite geht gestreckt zum Ball, das andere beugt sich, die Hüfte sinkt, bis der Standfuß steht; Arme am Körper.
function legBlockLayer(st) {
  const { bn, state, blockT, blockX, blockZ } = st;
  if (!(blockT >= 0) || blockT >= 1 || state !== 'normal') return;
  const k = smooth(0, 0.12, blockT) * (1 - smooth(0.35, 1, blockT));
  const s = Math.sign(bn.upperLegL.position.x) === (Math.sign(blockX) || 1) ? 'L' : 'R', o = s === 'L' ? 'R' : 'L';
  const out = Math.sign(bn[`upperLeg${s}`].position.x);
  const a = Math.atan2(blockZ, Math.abs(blockX)); // 0 = genau seitlich, π/2 = genau vorn
  const fwd = Math.max(-0.4, Math.min(1, Math.sin(a))), lat = Math.cos(a);
  legTo(bn, s, -0.15 - 0.75 * fwd, 0.12, 0.05, k);
  legTo(bn, o, -0.75, 1.25, -0.45, k);
  bn[`upperLeg${s}`].rotation.z = lerp(bn[`upperLeg${s}`].rotation.z, out * 0.95 * lat, k);
  bn[`upperLeg${o}`].rotation.z = lerp(bn[`upperLeg${o}`].rotation.z, -out * 0.12, k);
  bn.hips.position.x += out * 0.14 * lat * k;
  bn.hips.position.y -= Math.max(0, soleGap(bn, o)) * k;
  bn.spine.rotation.z += out * 0.3 * lat * k;
  bn.spine.rotation.x += 0.22 * k;
  armTo(bn, 'L', 0.45, 0.35, -0.5, k);
  armTo(bn, 'R', 0.45, 0.35, -0.5, k);
  st.face = 'effort';
}

// Höhe der Sohle über dem Boden (m) aus den Gelenkwinkeln, ohne Matrizen.
function soleGap(bn, s) {
  const u = bn[`upperLeg${s}`], l = bn[`lowerLeg${s}`], f = bn[`foot${s}`], b = Math.cos(u.rotation.z), sh = l.rotation.x, a = u.rotation.x;
  return bn.hips.position.y + u.position.y + l.position.y * b * Math.cos(a) + f.position.y * (Math.cos(sh) * b * Math.cos(a) - Math.sin(sh) * Math.sin(a)) - 0.08;
}

function trickLayer(st) {
  const { bn, state, kickAnim, trick, trickT, trickSide } = st;
  if (trick && state === 'normal' && kickAnim <= 0) {
    trickPose(bn, trick, trickT, trickSide);
    st.face = 'effort';
  }
}

function fooledLayer(st) {
  const { bn, state, fooled } = st;
  // Ausgetrickst: Gewicht auf der falschen Seite, Oberkörper hängt hinterher.
  if (fooled > 0 && state === 'normal') {
    const k = Math.sin(Math.min(1, fooled) * Math.PI);
    bn.spine.rotation.z += 0.5 * k;
    bn.spine.rotation.x -= 0.2 * k;
    bn.hips.rotation.z -= 0.22 * k;
    bn.hips.position.x -= 0.1 * k;
    leg(bn, 'L', -0.2 * k, 0.5 * k, 0.1);
    bn.upperLegL.rotation.z = -0.45 * k; // Bein rutscht zur falschen Seite weg
    bn.upperArmL.rotation.z -= 1.0 * k;
    bn.upperArmR.rotation.z += 0.6 * k;
    st.face = 'surprised';
  }
}

const duelTurn = (dir) => Math.max(-0.7, Math.min(0.7, dir - (dir >= 0 ? 1.5708 : -1.5708)));

// Hüfte verstellen, bevor die Füße aufsetzen (MOTION.touch, poses.js locomotion): Zweikampf, Rempler und Kurvenlage wie in den Schichten.
function hipsFirst(model, state, dive, duel, duelDir, duelPush, hit, roll, head, tackle, save, ax, az, speed, ready, wide, split) {
  const d = duel > 0 && !dive ? duel : 0, h = hit && !dive ? Math.sin(Math.min(1, hit.t) * Math.PI) : 0, on = MOTION.touch && state === 'normal';
  model.hipY = on ? (0.06 + 0.03 * duelPush) * d + 0.03 * h : 0;
  model.hipTurn = on ? -0.3 * duelTurn(duelDir) * d - (h ? 0.12 * h * hit.side : 0) : 0;
  model.hipRoll = on ? 0.4 * roll : 0;
  model.hipX = head?.sx ?? 0;
  model.hipZ = head?.sz ?? 0;
  if (MOTION.drive) {
    const run = state === 'normal' && !dive && !save?.up, D = planDrive(model, run ? ax : 0, run ? az : 0);
    (model.hipX -= D.x * DRIVE.hip), (model.hipZ -= D.z * DRIVE.hip), (model.hipY += D.dip);
  }
  if (save) (model.hipX += save.sx), (model.hipZ += save.sz), (model.hipY += save.dip);
  if (tackle?.w) (model.hipX += tackle.sx), (model.hipZ += tackle.sz), (model.hipY += tackle.dip);
  if (MOTION.joy && model.joy.y < 0) model.hipY -= model.joy.y; // Hüpfen: in die Knie
  if (model.pick > 0) model.hipY += PICK.dip * pickDown(model.pick); // Ball vom Boden aufheben
  if (head) (model.hipY += headerDip(head)), (model.hipTurn += headerTurn(head));
  if (MOTION.keeper) {
    const up = state === 'normal' && !dive ? crouch(clamp01(speed / 7.5)) : 0; // Torwart in Bereitschaft (keeper.js keeperReadyLayer)
    (model.guard = Math.max(ready, wide) * up), (model.broad = wide * up);
    model.hipY += GUARD.dip[0] * model.guard + GUARD.dip[1] * model.broad - Math.min(0, split);
  } else model.guard = model.broad = 0;
}

function duelLayer(st) {
  const { bn, state, dive, duel, duelDir, duelShield, duelPush, duelHold, duelHeld, duelAt } = st;
  // Zweikampf um den Ball: Schulter rein. Der Oberkörper dreht die Schulter zum Gegner (duelDir: 0 = vorn,
  // positiv = rechts), lehnt sich gegen ihn, die Beine gehen breit und tief, der Arm auf seiner Seite ist
  // als Ellbogen vorgeschoben, der andere gleicht aus. Abschirmen (duelShield): Rücken zum Gegner, Arme
  // seitlich-hinten als Abstand. Armwinkel per Gitter-Suche: Faust 5 cm von Schulterhöhe vor der Brust
  // (Ellbogen raus), freier Arm 6 cm von waagerecht seitlich, Abschirm-Arm 0,2 cm.
  if (duel > 0 && state === 'normal' && !dive) {
    const k = duel;
    const near = duelDir >= 0 ? 'R' : 'L';
    const far = near === 'R' ? 'L' : 'R';
    // Schulter in Richtung Gegner drehen (höchstens ~40°), Oberkörper gegen ihn lehnen.
    const turn = duelTurn(duelDir);
    const push = duelPush;
    bn.spine.rotation.y += turn * 0.9 * k;
    if (!MOTION.touch) bn.hips.rotation.y -= turn * 0.3 * k;
    bn.spine.rotation.x += lerp(0.2 + 0.15 * push, 0.3, duelShield) * k;
    bn.spine.rotation.z -= 0.2 * Math.sin(duelDir) * k * (1 + push);
    bn.head.rotation.x -= 0.12 * k;
    if (!MOTION.touch) {
      bn.hips.position.y -= (0.06 + 0.03 * push) * k;
      bn.upperLegL.rotation.z -= 0.12 * k;
      bn.upperLegR.rotation.z += 0.12 * k;
      bn.lowerLegL.rotation.x += 0.25 * k;
      bn.lowerLegR.rotation.x += 0.25 * k;
    }
    armTo(bn, near, lerp(-0.95, -1.3, push), 1.35, -2.2, k);
    armTo(bn, far, 0.75, 1.1, -0.05, k);
    if (duelShield > 0) {
      armTo(bn, near, 0.6, 0.6, 0, duelShield * k);
      armTo(bn, far, 0.6, 0.6, 0, duelShield * k);
    }
    // Am Trikot halten (reactions.js duelHold): der Arm zum Gegner greift lang nach vorn-außen; der Gehaltene schlägt den Arm
    // nach hinten weg und lehnt sich nach vorn, um loszukommen.
    if (duelHold > 0) armTo(bn, near, -1.45, 0.55, -0.25, duelHold * k);
    if (duelHeld > 0) {
      armTo(bn, near, 0.7, 0.75, -0.5, duelHeld * k);
      bn.spine.rotation.x += 0.12 * duelHeld * k;
    }
    st.face = 'effort';
  }
  // Arm ausgefahren, Hand am Gegner (auch beim Halten am Trikot) – nicht, solange der hinter ihm ist (abschirmen) oder ihn festhält.
  if (duelAt || st.model.press?.w > 0) pressArm(st.model, duelDir >= 0 ? 'R' : 'L', duelAt, state === 'normal' && !dive && Math.abs(duelDir) < 2.2 ? smooth(0.05, 0.4, duel) * (1 - duelShield) * (1 - duelHeld) : 0, st.dt);
}

function contactLayer(st) {
  const { bn, state, dive, hit } = st;
  // Kontakt (Rempler, Zweikampf, Ball an den Körper): kurz zurückweichen, Schulter dreht weg,
  // Kopf ruckt, Arme gehen auseinander – dann erholt er sich (Sinusbogen über ~0,35 s).
  if (hit && state === 'normal' && !dive) {
    const k = Math.sin(Math.min(1, hit.t) * Math.PI);
    bn.spine.rotation.x -= 0.28 * k;
    bn.spine.rotation.y += 0.32 * k * hit.side;
    if (!MOTION.touch) bn.hips.rotation.y -= 0.12 * k * hit.side;
    bn.head.rotation.x -= 0.18 * k;
    bn.head.rotation.z += 0.14 * k * hit.side;
    bn.upperArmL.rotation.z -= 0.45 * k;
    bn.upperArmR.rotation.z += 0.45 * k;
    if (!MOTION.touch) bn.hips.position.y -= 0.03 * k;
    st.face = 'pain';
  }
}

function stateLayer(st) {
  const { bn, model, dt, state, slideT } = st;
  // Grätsche: Füße voran, führendes Bein gestreckt, das andere angewinkelt, eine Hand stützt.
  if (state === 'tackle' && st.tackle) {
    slidePose(model, st.tackle);
    st.face = 'effort';
  } else if (state === 'tackle') {
    const slideBase = slideT >= 0 ? snapPose(model) : null; // aus dem Lauf weich in die Grätsche
    bn.hips.position.y = 0.3;
    bn.hips.rotation.x = -1.1;
    bn.hips.rotation.y = 0;
    bn.spine.rotation.set(0.45, 0, 0);
    leg(bn, 'L', -0.45, 0.02, 0.3);
    leg(bn, 'R', 0.15, 1.45, 0.2);
    arm(bn, 'R', 0.7, 0.35, -0.2);
    arm(bn, 'L', -0.4, 1.1, -0.5);
    bn.head.rotation.x = 0.35;
    if (slideBase) mixPose(model, slideBase, smooth(0, 0.2, slideT));
    st.face = 'effort';
  } else if (state === 'complain') {
    // Meckern: Arme hoch, fuchteln.
    model.phase += dt * 4;
    const w = Math.sin(model.phase * 3) * 0.4;
    arm(bn, 'L', -2.3 + w, 0.3, -0.4);
    arm(bn, 'R', -2.3 - w, 0.3, -0.4);
    bn.head.rotation.x = -0.15;
    st.face = 'angry';
  } else if (state === 'down' && st.tackle) {
    downPose(model, st.tackle);
    st.face = 'pain';
  } else if (state === 'down') {
    // Gefoult: bäuchlings hin.
    bn.hips.position.y = 0.2;
    bn.hips.rotation.set(1.45, 0, 0);
    bn.spine.rotation.set(0.05, 0, 0.05);
    leg(bn, 'L', 0.05, 0.35, 0.4);
    leg(bn, 'R', 0.1, 0.1, 0.4);
    arm(bn, 'L', -2.5, 0.35, -0.35);
    arm(bn, 'R', -2.2, 0.5, -0.6);
    bn.head.rotation.x = -0.45;
    st.face = 'pain';
  }
}

function getUpLayer(st) {
  const { bn, model, hipY, getUp } = st;
  // Aufstehen nach Grätsche oder Sturz: k = 1 liegt noch, 0 steht. Erst Oberkörper hoch
  // (aus der Rückenlage bzw. vom Bauch), dann auf die Hand gestützt in die Hocke, dann hoch.
  if (getUp) {
    risePose(bn, getUp.from, 1 - getUp.k, hipY, 1, getUp.from === 'tackle' && st.tackle?.side === 'R');
    if (getUp.from === 'tackle' && st.tackle) mixPose(model, (snapPose(model), lie(model, st.tackle.side), model.snap), 1 - smooth(0, 0.4, 1 - getUp.k)); // aus der Rutschlage
    st.face = getUp.from === 'down' ? 'pain' : 'effort';
  }
}

function acroLayer(st) {
  const { bn, hipY, state, acro, acroT } = st;
  if (state === 'acro' || (acro && acroT < 1)) {
    acroPose(bn, acro ?? 'fallrueck', acroT, hipY);
    st.face = 'effort';
  }
}

function coverLayer(st) {
  const { bn, state, dive, cover } = st;
  // Gewitter: Hände über dem Kopf, geduckt (cover 0…1).
  if (cover > 0 && state === 'normal' && !dive) {
    arm(bn, 'L', -2.5 * cover, 0.45 * cover, -1.9 * cover);
    arm(bn, 'R', -2.5 * cover, 0.45 * cover, -1.9 * cover);
    bn.spine.rotation.x += 0.28 * cover;
    bn.head.rotation.x += 0.2 * cover;
    st.face = 'effort';
  }
}

function saveLayer(st) {
  if (!st.save?.up) return;
  savePose(st.model, st.save, st.hipY);
  st.face = 'effort';
}

function foulLayer(st) {
  const { bn, model, hipY, state, dive, act, actT, actS, actVr, actW } = st, slid = st.tackle && st.getUp?.from === 'tackle';
  // Foul: Sturz, Taumeln und Griffe (act, nur Darstellung; reactions.js foulPlan/foulFrame) – überlagern alles andere, weich ein
  // und aus (actW). Liegt der Gefoulte laut Simulation (state down), spielt nur der Sturz selbst; danach übernimmt die Sim-Pose.
  // Wer gerade aus der Grätsche aufsteht (slid), taumelt nicht.
  let actGround = false;
  const spec = act && actW > 0 && !dive && !slid && state !== 'tackle' && state !== 'acro' ? ACTS[act] : null;
  if (spec) {
    const base = snapPose(model);
    if (spec[0] === 'fall') {
      fallPose(bn, spec[1] === 'air' ? 'back' : spec[1], actT, spec[2], actS, actVr, hipY);
      if (spec[1] === 'air') {
        // Im Kopfballduell springen beide: bis zur Landung in der Luft, Beine angezogen, die Arme rudern.
        const air = Math.sin(Math.PI * clamp01(actT / 0.42));
        bn.hips.position.y += 0.3 * air;
        legTo(bn, 'L', -0.9, 1.1, 0.3, 0.8 * air);
        legTo(bn, 'R', 0.1, 0.7, 0.3, 0.8 * air);
      }
      actGround = spec[2] === 1 && actT > FALL.yank + FALL.down * 0.5 && actT < FALL.yank + FALL.down + FALL.lie + FALL.up * 0.35;
      st.face = actT < FALL.yank + FALL.down + FALL.lie ? (spec[2] === 1 ? 'pain' : 'surprised') : 'pain';
    } else {
      foulActPose(bn, act, actT, actS, actVr);
      st.face = 'effort';
    }
    if (MOTION.drive && spec[2] === 0 && spec[1] !== 'air' && !model.fp?.idle) keepLegs(model, base); // im Lauf taumelt nur der Oberkörper
    mixPose(model, base, actW);
  }
  st.actGround = actGround;
}

// Schatten-Hub, Bodenkontakt und Gesicht (zuletzt, weil alle Ebenen davor das Gesicht setzen).
function finishLayer(st) {
  const { bn, model, hipY, state, dive, getUp, tired, faceHint, celebrate, actGround } = st;
  // Wie hoch der Körper über dem Boden ist (für den Kontaktschatten).
  model.lift = Math.max(0, bn.hips.position.y - hipY);
  model.grounded = actGround || state === 'tackle' || state === 'down' || state === 'acro' || (!!dive && (dive.rec ?? 0) < 0.5) || !!st.save?.up || (getUp?.k ?? 0) > 0.4;
  if (tired && st.face === 'neutral') st.face = 'exhausted'; // steht oder trabt, aber ausgepumpt
  if (faceHint && !celebrate && st.face !== 'pain') st.face = faceHint;
  setFace(model, st.face);
}

// Die Ebenen in fester Reihenfolge.
const LAYERS = [
  limpLayer, // Schürfwunde: humpeln, Pflaster
  leanLayer, // Vorlage, Rücklage, Kurvenlage aus der Simulation
  kickLayer, // Schuss und Pass (Ausholen, Kontakt, Ausklingen)
  keeperReadyLayer, // Torwart: Bereitschaft, Breitmachen
  keeperThrowLayer, // Torwart: Abwurf
  keeperDropLayer, // Torwart: Abschlag aus der Hand
  releaseLayer, // Torwart: Abschlag und Abwurf mit Vorlauf, je nach Typ
  holdLayer, // Einwurf mit Anlauf, Ball an der Brust bzw. über dem Kopf
  keeperJumpLayer, // Torwart: Absprung zum hohen Ball
  keeperPunchLayer, // Torwart: Fausten
  headerLayer, // Kopfball
  controlLayer, // Ballannahme mit Brust, Oberschenkel oder flach mit dem Fuß
  miscLayer, // Ball verspringt
  wallLayer, // Mauer springt hoch und dreht sich weg
  hopLayer, // über die Grätsche springen
  legBlockLayer, // Schuss mit dem Bein blocken
  trickLayer, // Trick am Ball
  fooledLayer, // ausgetrickst
  duelLayer, // Zweikampf, Abschirmen
  contactLayer, // Kontakt, Rempler
  keeperDuckLayer, // Torwart: wegducken
  stateLayer, // Grätsche, Meckern, Gefoult am Boden
  getUpLayer, // Aufstehen
  acroLayer, // Fallrückzieher, Seitfallzieher
  keeperDiveLayer, // Torwart: Hechtsprung
  saveLayer, // Torwart: Parade mit Ziel
  keeperFumbleLayer, // Torwart: Abpraller
  coverLayer, // Gewitter: Hände über den Kopf
  gestureLayer, // Gesten bei Vorfällen, Aufwärmen, Schiri, Fan
  celebrateLayer, // Torjubel, Gegentor
  foulLayer, // Foul: Sturz, Taumeln, Griffe
  groundLayer, // nichts steckt im Boden
  finishLayer, // Schatten-Hub, Bodenkontakt, Gesicht setzen
];

// Der gemeinsame Zustand wird je Aufruf neu gefüllt und wiederverwendet (keine Zuteilung pro Bild).
const st = {};

// Zusätzlich zur Simulation (nur Darstellung, von MatchView abgeleitet):
// headPrep 0…1 – Kopfball kommt gleich (Anlauf, Absprung, Kopf zurück), headJump 0…1 – wie
// hoch nach dem Kontakt gesprungen wird, hit { t 0…1, side } – kurzer Kontakt/Rempler,
// tired – ausgepumpt (reactions.js tiredFace), duck 0…1 – Torwart duckt sich weg, face – Ausdruck für einen Moment (z. B. überrascht),
// kickPrep 0…1 – Schuss/Pass ist geplant: ausholen (die Simulation führt ihn als „pending“),
// trick/trickT/trickSide – Trick am Ball, acro/acroT – Fall-/Seitfallzieher, fooled 0…1 –
// ausgetrickst, steht kurz auf dem falschen Fuß.
// split – Auftaktsprung des Torwarts (keeper.js splitStep): m über (+) bzw. unter (−) seiner Haltung.
// Torwart: catchKind 'kopf'|'brust'|'tief' + catchT 0…1 (Fangen, danach zieht er den Ball an die Brust),
// punchStyle 'beide'|'links'|'rechts' (Fausten), wide 0…1 (Breitmachen im 1 gegen 1), fumble 0…1
// (Abpraller: Hände klappen zurück), drop 0…1 (Abschlag aus der Hand: Ball fallen lassen, Volley).
// Fluss: kickTail 1 → 0 (Ausklingen nach dem Schuss, weich zurück ins Laufen), kickFoot ±1 (rechtes/linkes
// Schussbein, je nach Ballseite), kickSurf Fläche des Fußes (sim/footwork.js; null = ohne), tinRun 0…1 (Einwurf: Anlauf und Ballhalten hinter dem Kopf), tinT 0…1 (Wurf, Loslassen
// bei IN_REL_AT), duel 0…1 (Zweikampf: Schulter rein) mit duelDir (Richtung des Gegners, Bogenmaß von vorn
// nach rechts), duelShield 0…1 (Ball abschirmen: Rücken zum Gegner) und duelPush 0…1 (Kontakt: kurzer Stoß).
// Fouls: act (Name der Pose, ACTS), actT (Sekunden seit dem Foul), actS (Seite ±1), actVr (Variation 0…1, nie Zufall), actW (Überblendung 0…1);
// carry 0…1 – Ballführung (kurze Schritte, Blick zum Ball); slideT 0…1 – Fortschritt der Grätsche (weich hineinrutschen).
export function animatePlayer(model, { speed, dt, kickAnim, headAnim, holding, state, injured, dive, celebrate, sad, kick = 'shot', headPrep = 0, headJump = 1, hit = null, duck = 0, face: faceHint = null, tired = false, kickPrep = 0, trick = null, trickT = 0, trickSide = 1, acro = null, acroT = 0, fooled = 0, ready = 0, split = 0, throwT = 0, jump = 0, punch = 0, getUp = null, cover = 0, gesture = null, catchKind = null, catchT = 0, punchStyle = 'beide', wide = 0, fumble = 0, drop = 0, kickTail = 0, kickFoot = 1, kickSurf = null, tinRun = 0, tinT = 0, pick = 0, duel = 0, duelDir = 0, duelShield = 0, duelPush = 0, duelHold = 0, duelHeld = 0, act = null, actT = 0, actS = 1, actVr = 0, actW = 1, carry = 0, lead = null, duelAt = null, alert = 0, slideT = -1, ctrl = null, reach = null, head = null, tackle = null, save = null, wallJump = 0, hop = 0, blockT = -1, blockX = 0, blockZ = 0, lean = 0, roll = 0, ax = 0, az = 0, misc = null }) {
  const bn = model.bones;
  if (MOTION.joy) celebrate = joyNow(model, { celebrate, sad, gesture: dive || state !== 'normal' ? null : gesture, busy: dive || save || state !== 'normal', speed, dt });
  resetPose(model);
  model.bones.hood.scale.setScalar(HIDDEN);
  // Eigener Stand (motion.js) nur in Ruhe: Griffe, Stürze und Paraden rechnen mit der Grundstellung.
  model.calm = state === 'normal' && !act && !dive && !(slideT >= 0) ? Math.min(1, (model.calm ?? 1) + dt / 0.3) : 0;
  const busy = gesture || kickPrep > 0 || kickAnim > 0; // Geste oder Schuss: Gewicht wieder in die Mitte, nur die Füße bleiben stehen
  model.own = Math.max(0, Math.min(1, (model.own ?? (busy ? 0 : 1)) + (busy ? -dt / 0.12 : dt / 0.3)));
  model.pick = state === 'normal' && !dive ? pick : 0;
  hipsFirst(model, state, dive, duel, duelDir, duelPush, hit, roll, head, tackle, save, ax, az, speed, holding ? 0 : ready, holding ? 0 : wide, split);
  const s = locomotion(model, speed, dt, carry, alert);
  st.model = model;
  st.bn = bn;
  st.s = s;
  st.hipY = model.rest.hips[1] - (model.fp?.sink ?? 0); // Standhöhe dieser Figur (stride.js): Stürze und Paraden beginnen und enden dort
  st.face = s > 0.85 ? 'effort' : 'neutral';
  st.actGround = false;
  st.speed = speed;
  st.dt = dt;
  st.kickAnim = kickAnim;
  st.headAnim = headAnim;
  st.holding = holding;
  st.state = state;
  st.injured = injured;
  st.dive = dive;
  st.celebrate = celebrate;
  st.sad = sad;
  st.kick = kick;
  st.headPrep = headPrep;
  st.headJump = headJump;
  st.hit = hit;
  st.reach = reach;
  st.head = head;
  st.duck = duck;
  st.faceHint = faceHint;
  st.tired = tired;
  st.kickPrep = kickPrep;
  st.trick = trick;
  st.trickT = trickT;
  st.trickSide = trickSide;
  st.acro = acro;
  st.acroT = acroT;
  st.fooled = fooled;
  st.ready = ready;
  st.split = split;
  st.throwT = throwT;
  st.jump = jump;
  st.ctrl = ctrl;
  st.lead = lead;
  st.duelAt = duelAt;
  st.lean = lean;
  st.roll = roll;
  st.misc = misc;
  st.wallJump = wallJump;
  st.hop = hop;
  st.blockT = blockT;
  st.blockX = blockX;
  st.blockZ = blockZ;
  st.punch = punch;
  st.getUp = getUp;
  st.cover = cover;
  st.gesture = gesture;
  st.catchKind = catchKind;
  st.catchT = catchT;
  st.punchStyle = punchStyle;
  st.wide = wide;
  st.fumble = fumble;
  st.drop = drop;
  st.kickTail = kickTail;
  st.kickFoot = kickFoot;
  st.kickSurf = kickSurf;
  st.tinRun = tinRun;
  st.pick = pick;
  st.tinT = tinT;
  st.duel = duel;
  st.duelDir = duelDir;
  st.duelShield = duelShield;
  st.duelPush = duelPush;
  st.duelHold = duelHold;
  st.duelHeld = duelHeld;
  st.act = act;
  st.actT = actT;
  st.actS = actS;
  st.actVr = actVr;
  st.actW = actW;
  st.carry = carry;
  st.slideT = slideT;
  st.tackle = tackle;
  st.save = save;
  for (let i = 0; i < LAYERS.length; i++) LAYERS[i](st);
}

// Ruhige Pose für Zuschauer (stehen oder sitzen) – ohne Laufzyklus.
export function posePlayer(model, { sitting = false } = {}) {
  resetPose(model);
  const bn = model.bones;
  if (sitting) {
    bn.hips.position.y -= 0.4;
    leg(bn, 'L', -1.45, 1.45, 0);
    leg(bn, 'R', -1.45, 1.45, 0);
  }
  // Hände in die Hüften oder verschränkt – Zuschauer stehen nur rum.
  arm(bn, 'L', -0.2, 0.25, -1.0);
  arm(bn, 'R', -0.2, 0.25, -1.0);
}
