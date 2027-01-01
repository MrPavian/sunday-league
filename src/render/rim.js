// Leute am Spielfeldrand (ROADMAP 80, Nutzerwunsch 2026-12-28): Ordner, Polizei, Balljungen, Sanitäter, Kameraleute, Fotografen, Moderator
// und Kommentatoren – nur Darstellung, ohne three.js und DOM (tests/rim.test.js). Sie sind Teil der Zuschauer-Instanzen (crowd.js), wie der
// Betreuerstab: kein zusätzlicher Draw Call. Ihre Sachen (Kamera, Tisch, Trage) baut rimGear.js in die Kulisse.
// Quellen: mindestens zwei Ordner mit Binde oder Leibchen bei Verbandsspielen der Herren (Württembergischer Fußballverband 2023, Sicherheit im
// Amateurfußball), mindestens acht Balljungen bei Bundesspielen (DFB, Durchführungsbestimmungen § 36), Fotografen mit Leibchen hinter den
// Toren (Medienrichtlinien 2026/27) – Links in der ROADMAP, Punkt 80. Alle übrigen Zahlen, Orte, Tempi und Farben sind Spielwerte.
import { bandeX } from '../sim/shelter.js';
import { minute90 } from '../sim/minute.js';
import { carryGoal, carrySide } from './hurtoff.js';

export const RIM = { on: true };

// Spiele ohne Karriere: Liga aus der Platzgröße geschätzt (wie sim/benchcrew.js), mit Ausbau und im Stadion höher.
const LEVEL_OF = { 5: 2, 7: 4, 9: 6, 11: 9 };
export const rimLevel = (pitch, level) => (pitch.id === 'stadion' ? 12 : level ?? (pitch.stage ? 12 : LEVEL_OF[pitch.format] ?? 1));

// So viele je Liga (1 Freizeitliga … 8 Oberliga, 9 Regionalliga, 10 3. Liga, 12 1. Liga). derby und polizei kommen nur bei hitzigen Spielen.
export function rimCount(level) {
  const by = (...steps) => steps.reduce((n, [from, k]) => (level >= from ? k : n), 0);
  return {
    ordner: by([2, 2], [8, 4], [10, 8]),
    derby: by([8, 2]),
    polizei: by([9, 2]),
    ballkind: by([8, 4], [10, 8]),
    sani: by([8, 2], [10, 4]),
    kamera: by([9, 1], [10, 3]),
    foto: by([9, 2], [10, 4], [12, 6]),
    moderator: by([10, 1]),
    kommentar: by([10, 2]),
  };
}

const side = (z) => (z > 0 ? Math.PI : 0); // Blick von der langen Seite aufs Feld
const SKEW = 1; // hinter den Toren schräg zum Feld (rad): Die schlanken Figuren im Stadion sind flach, von der Seite sähe man sie nicht

// Plätze aller, die es hier geben kann, in der Reihenfolge, in der sie besetzt werden. share: Anteil auf schwachen Geräten (quality.js spectators).
export function rimSpots(pitch, level, share = 1) {
  if (!pitch) return [];
  const { halfLength: hl, halfWidth: hw } = pitch, gw = pitch.goalHalfWidth ?? 3.66;
  const n = rimCount(rimLevel(pitch, level));
  const take = (role, list, extra) => list.slice(0, Math.ceil(n[role] * share)).map((s) => ({ rim: role, sitting: false, ...extra, ...s }));
  if (pitch.id === 'ascheplatz') return take('ordner', [1, -1].map((s) => ({ x: s * 12, z: -hw - 3.4, facing: Math.PI })));
  if ((pitch.format ?? 5) < 7 || pitch.id === 'halle') return [];
  // Ordner in der Lücke zwischen zwei Werbebanden, Blick zu den Zuschauern; im Stadion hinter der geschlossenen Bande.
  const gap = (bandeX(hl, 5) + bandeX(hl, 6)) / 2 + (pitch.format < 11 ? 0 : 1.5), arena = pitch.id === 'stadion', out = arena ? 3.3 : 2.4;
  const guards = [1, -1].map((s) => ({ x: s * gap, z: -hw - out, facing: Math.PI }));
  if (pitch.format < 11) return take('ordner', guards);
  const end = (s, x, z, away = false) => ({ x: s * (hl + x), z, facing: away ? s * (Math.PI - SKEW) : -s * SKEW });
  const all = [
    ...take('ordner', [
      ...guards,
      ...[1, -1].map((s) => ({ x: s * 10.4, z: -hw - 3.4, facing: Math.PI })), // neben der Tribüne
      ...[1, -1].flatMap((z) => [1, -1].map((s) => end(s, arena ? 5.9 : 4.9, z * hw * 0.45, true))), // vor den Rängen hinter den Toren
    ]),
    ...take('derby', [1, -1].map((s) => ({ x: s * (gap - 2.7), z: -hw - out, facing: Math.PI })), { rim: 'ordner', derby: true }),
    ...take('polizei', [1.7, 2.6].map((d) => end(1, arena ? 5.9 : 4.9, hw * 0.45 + d, true)), { derby: true }), // vor dem Gästeblock (venues/stands.js)
    // Balljungen: je Tor zwei, dazu an jeder Seitenlinie zwei. Jeder läuft nur auf seinem Stück (lane) hinter der Linie.
    ...take('ballkind', [
      ...[[1, 1], [-1, -1]].map(([s, z]) => kid(s, z)),
      { x: 0.82 * hl, z: -hw - 1.75, facing: 0, lane: ['x', 0.72 * hl, hl] },
      { x: -0.45 * hl, z: hw + 1.95, facing: Math.PI, lane: ['x', -hl, -5] },
      ...[[1, -1], [-1, 1]].map(([s, z]) => kid(s, z)),
      { x: -0.82 * hl, z: -hw - 1.75, facing: 0, lane: ['x', -hl, -0.72 * hl] },
      { x: 0.45 * hl, z: hw + 1.95, facing: Math.PI, lane: ['x', 5, hl] },
    ]),
    // Sanitäter auf ihrer Bank neben der Aufwärmbahn (reactions.js warmupSpot, bis 0,65 der halben Länge)
    ...take('sani', [1, -1].flatMap((s) => [0, 0.7].map((d) => ({ x: s * (0.65 * hl + 1.5 + d), z: -hw - 1.6, facing: 0, sitting: true })))),
    ...take('kamera', [{ x: 2, z: hw + 2.05, facing: Math.PI }, ...[1, -1].map((s) => end(s, 2.7, -s * (gw + 0.7)))]),
    ...take('foto', [gw + 6.4, -gw - 6.4, gw + 8].flatMap((z) => [1, -1].map((s) => end(s, 2.9, s * z))), { sitting: true }),
    ...take('moderator', [{ x: 5.5, z: -hw - 1.7, facing: 0 }]),
    ...take('kommentar', [16.5, 17.3].map((x) => ({ x, z: -hw - 3.4, facing: 0, sitting: true }))),
  ];
  return all;
  function kid(s, z) {
    const from = gw + 1.8, to = gw + 4.6;
    return { ...end(s, 2.3, z * (gw + 3.2)), lane: ['z', z > 0 ? from : -to, z > 0 ? to : -from] };
  }
}

// Nur bei hitzigen Spielen da (Derby, Trainer-Rivale: match.derby).
export const rimThere = (spot, match) => !spot.derby || !!match?.derby;

// Kleidung: Oberteil, Streifen, Hose, Kragen, Kopf (null: Haare). home: Trikotfarbe des Gastgebers (Balljungen).
export function rimKit(role, home = 0x2f6fb5) {
  switch (role) {
    case 'ordner': return { top: 0xd6dc2a, trim: 0xeef0f0, bottom: 0x2b2f36, scarf: 0x2b2f36 }; // Warnweste
    case 'polizei': return { top: 0x1e2a48, trim: 0xc9cfd6, bottom: 0x1a2238, scarf: 0x1e2a48, hat: 0x1a2238 };
    case 'ballkind': return { top: home, trim: 0xeef0f0, bottom: 0x232a33, scarf: home };
    case 'sani': return { top: 0xd9531e, trim: 0xeef0f0, bottom: 0x7a2320, scarf: 0xd9531e };
    case 'kamera': return { top: 0x26282c, trim: 0x8a9096, bottom: 0x3b4252, scarf: 0x26282c, hat: 0x26282c };
    case 'foto': return { top: 0x2f9e7a, trim: 0xeef0f0, bottom: 0x2b2f36, scarf: 0x2b2f36 }; // Leibchen
    case 'moderator': return { top: 0x2c3a63, trim: 0xeef0f0, bottom: 0x2c3a63, scarf: 0xeef0f0 };
    default: return { top: 0x4a5058, trim: 0xeef0f0, bottom: 0x2b2f36, scarf: 0xeef0f0, hat: 0x1a1716 }; // Kommentatoren mit Kopfhörer
  }
}
// Aussehen: look kommt fest aus dem Spiel (coaches.js); Balljungen sind Jugendspieler, rund 1,5 m groß, ohne Glatze und graues Haar.
const KID = { height: 0.82, bald: false, beard: false }, YOUNG = 0x5a3a20;
export const rimLook = (role, look) => (role === 'ballkind' ? { ...look, ...KID, hair: look.bald || look.hair === 0x8a8a8a ? YOUNG : look.hair } : look);

// Laufen: Tempi in m/s; reach: So weit läuft einer für einen Ball; so tief ins Feld gehen die Sanitäter; hand: so lange reicht er den Ball an (s).
export const RIM_RUN = { kid: 4.2, sani: 5, back: 1.7, reach: 16, deep: 14, hand: 1.1, gap: 0.9 };
const RESTARTS = ['throwin', 'corner', 'goalkick'];

// Wohin er will: Ziel { x, z, act } oder null (an seinem Platz). memo: gemeinsamer Zustand aller (wer den Ball holt).
function kidGoal(spots, i, match, memo) {
  const sp = match.phase === 'setpiece' ? match.setPiece : null;
  if (!sp || !RESTARTS.includes(sp.type)) return null;
  if (memo.sp !== sp) {
    // Der Nächste holt ihn: Ort ist der Ball, begrenzt auf das Stück des Balljungen.
    const b = match.ball.pos, { halfLength: hl, halfWidth: hw } = match.pitch;
    (memo.sp = sp), (memo.kid = -1), (memo.at = match.time);
    let best = RIM_RUN.reach;
    spots.forEach((s, k) => {
      if (s.rim !== 'ballkind') return;
      const [axis, lo, hi] = s.lane, behind = axis === 'z';
      if (sp.type === 'goalkick' ? !behind || Math.sign(s.x) !== Math.sign(b.x) : behind || Math.sign(s.z) !== Math.sign(b.z)) return;
      const to = Math.max(lo, Math.min(hi, b[axis])), off = Math.abs(b[axis] - to), d = Math.abs(to - s[axis]) + off;
      if (off < 6 && d < best && Math.abs(b.x) < hl + 1 && Math.abs(b.z) < hw + 1) (best = d), (memo.kid = k), (memo.to = to);
    });
  }
  if (memo.kid !== i) return null;
  const s = spots[i];
  return s.lane[0] === 'x' ? { x: memo.to, z: s.z } : { x: s.x, z: memo.to };
}
function medicGoal(spots, i, match, memo) {
  if (memo.carry && Math.sign(spots[i].x) === memo.carry.side) return carryGoal(memo.carry, spots, i); // Trage
  const p = match.players.find((q) => q.mustLeave && q.state === 'down' && q.knock?.out);
  if (!p) return null;
  const s = spots[i], hw = match.pitch.halfWidth, carry = carrySide(p, p.pos, spots);
  if ((carry || Math.sign(p.pos.x || 1)) !== Math.sign(s.x)) return null; // jede Bank ihre Hälfte, mit der Trage die, die zu zweit ist
  const near = spots.findIndex((o) => o.rim === 'sani' && Math.sign(o.x) === Math.sign(s.x)) === i ? -1 : 1; // einer links, einer rechts von ihm
  const x = p.pos.x + near * RIM_RUN.gap;
  return p.pos.z < RIM_RUN.deep - hw || carry ? { x, z: p.pos.z, act: 'hilft', look: p.pos } : { x, z: -hw - 0.9 }; // zu weit weg: bis an die Linie
}

// Ein Bild weiter. st: je Person { x, z, facing, run, act }; ändert st, gibt true zurück, solange er unterwegs ist.
// act: 'reicht' (Ball anreichen), 'hilft' (kniet beim Verletzten), 'traegt' (Trage), 'spricht' (Mikrofon), 'foto', 'film', 'redet', 'wacht', null.
export function stepRim(spots, i, st, match, dt, memo) {
  const s = spots[i];
  if (st.x == null) (st.x = s.x), (st.z = s.z), (st.facing = s.facing);
  let goal = null;
  if (s.rim === 'ballkind') goal = kidGoal(spots, i, match, memo);
  else if (s.rim === 'sani') goal = medicGoal(spots, i, match, memo);
  const to = goal ?? s, dx = to.x - st.x, dz = to.z - st.z, d = Math.hypot(dx, dz);
  const step = (goal ? RIM_RUN[s.rim === 'sani' ? 'sani' : 'kid'] : RIM_RUN.back) * dt;
  st.home = !goal && d < 0.01;
  if (d > step) {
    (st.x += (dx / d) * step), (st.z += (dz / d) * step), (st.facing = Math.atan2(dx, dz)), (st.run = goal ? 2 : 1), (st.act = null), (st.there = 0);
    return true;
  }
  (st.x = to.x), (st.z = to.z), (st.run = 0);
  const look = goal?.look ?? match.ball.pos;
  st.facing = goal ? Math.atan2(look.x - st.x, look.z - st.z) : s.facing;
  st.there = goal ? (st.there ?? 0) + dt : 0;
  if (st.act === 'traegt' || goal?.act === 'traegt') st.run = goal?.act === 'traegt' ? 1 : 0; // geht mit der Trage mit
  st.act = goal?.act ?? (goal && s.rim === 'ballkind' ? (st.there < RIM_RUN.hand ? 'reicht' : null) : rest(s, match));
  return !st.home;
}
// Was einer an seinem Platz tut.
function rest(s, match) {
  switch (s.rim) {
    case 'ordner':
    case 'polizei': return 'wacht';
    case 'kamera': return 'film';
    case 'foto': return match.ball.pos.x * Math.sign(s.x) > match.pitch.halfLength * 0.4 ? 'foto' : null; // Der Ball ist vor seinem Tor
    case 'moderator': return ['halftime', 'ended'].includes(match.phase) || minute90(match) < 1.5 ? 'spricht' : null;
    case 'kommentar': return 'redet';
    default: return null;
  }
}
