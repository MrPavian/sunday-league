// Kameraregie (Audit P3-14, docs/TAKTIK-KERN-31-REGIE.md): Welcher Ausschnitt des Platzes ist gerade zu sehen? Sonst folgt die Kamera nur dem
// Ball – beim Jubel blieb sie am Netz, während der Torschütze 10 m weiter jubelte. Gleiche Perspektive, nur Ort und Nähe (CameraRig.frame).
// Nur Bild: liest den Spielstand, verändert ihn nicht (gleicher Seed, gleiches Spiel). Elfmeter und Videobeweis: mood.js.
//
// Jede Einstellung nennt, was im Bild sein muss, der Zoom ergibt sich daraus. Alles Spielwerte, Zeiten in s:
// goal – ab at der Torschütze.
// corner, freekick – Ball und Tor, bis hold nach der Ausführung (auf kleinen Plätzen kürzer); Freistöße höchstens near × halbe Platzlänge vom Tor.
// chance – weiter dem Ball nach, nur näher heran (zoom, mit rate): ab from × halbe Platzlänge vor dem Tor, mindestens hold und bis der Ball
// weiter als to weg ist.
// card, sub, miss – Karte, Wechsel an der Linie, Schütze nach einem Schuss knapp vorbei: so lange hold, nur solange der Ball ruht.
// cut – liegt die neue Mitte so viele Meter weit weg, wird geschnitten statt geschwenkt. head – Platz für die Köpfe am oberen Bildrand (m tief).
import { attackDir } from '../sim/players.js';
import { nearMiss } from './mood.js';

export const CAMERA_PLAN = {
  on: true, cut: 18, head: 5,
  goal: { at: 0.5 }, corner: { hold: 1.5 }, freekick: { near: 0.6, hold: 1.2 }, chance: { from: 0.32, to: 0.55, hold: 2.5, zoom: 0.82, rate: 1.2 },
  card: { hold: 1.5 }, sub: { hold: 1.5 }, miss: { hold: 1.4 },
};
const STEP = 1 / 60;
const SET_MIN = 0.7; // Ecke und Freistoß: höchstens so nah heran, sonst fehlt im Bild, wohin der Ball fliegt
const UP = 2.75; // Ein Meter Höhe verschiebt den Ball im Bild so weit wie 2,75 m Platztiefe (Blickwinkel aus CameraRig: 22 / 8)

// Ausschnitt, der alle Punkte mit Rand mx/mz zeigt. Der erste bleibt auch dann im Bild, wenn nicht alle passen (Hochformat).
function cover(kind, points, mx, mz, min) {
  const xs = points.map((p) => p.x), zs = points.map((p) => p.z);
  const x0 = Math.min(...xs) - mx, x1 = Math.max(...xs) + mx, z0 = Math.min(...zs) - mz - CAMERA_PLAN.head, z1 = Math.max(...zs) + mz;
  return { kind, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, key: points[0], min };
}

export function createCameraPlan() {
  let match = null, n = 0, goalAt = 0, cue = null, shooter = null, sp = null, spot = null, takenAt = 0, memo = {}, chance = 0, chanceAt = 0, last;
  const since = (at) => (n - at) * STEP;

  const plan = {
    on: true, // Einstellung des Spielers (ui/prefs.js)
    cuts: 0, // Zähler für die Messung
    // Zoom und Tempo des Zooms, solange die Kamera dem Ball folgt; null = Regie aus.
    near: (m) => (CAMERA_PLAN.on && plan.on ? { zoom: chance && m.phase === 'play' ? CAMERA_PLAN.chance.zoom : 1, rate: CAMERA_PLAN.chance.rate } : null),
    // Nach jedem gezeigten Schritt mit seinen Ereignissen.
    feed(m) {
      if (match !== m && match?.seed !== m.seed) (cue = sp = shooter = null), (chance = 0), (memo = {});
      match = m;
      n++;
      if (m.setPiece !== sp) (sp = m.setPiece), (spot = { ...m.ball.pos }), (takenAt = chance = 0);
      if (sp?.taken && !takenAt) takenAt = n;
      const set = (kind, id) => (cue = { kind, id, at: n, time: m.time });
      for (const e of m.events) {
        if (e.type === 'goal') goalAt = n;
        else if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) shooter = e.playerId;
        else if (e.type === 'card') set('card', e.playerId);
        else if (e.type === 'sub' && cue?.kind !== 'card') set('sub', e.inId);
      }
      if (nearMiss(m, memo) && !cue) set('miss', shooter);
      // time: Bei Höhepunkten springt das Spiel nach vorn, dann ist der Anlass vorbei.
      if (cue && Math.max(since(cue.at), m.time - cue.time) > CAMERA_PLAN[cue.kind].hold) cue = null;
      // Chance: an, sobald der Angreifer am Ball nah genug am Tor ist (chance = Seite des Tors), aus, wenn der Ball wieder weit genug weg ist.
      const { halfLength: hl } = m.pitch, p = m.players.find((q) => q.id === m.ball.lastTouch), far = (side) => Math.hypot(hl - m.ball.pos.x * side, m.ball.pos.z) / hl;
      if (chance && far(chance) > CAMERA_PLAN.chance.to && since(chanceAt) > CAMERA_PLAN.chance.hold) chance = 0;
      if (p && m.phase === 'play' && far(attackDir(m, p.team)) < CAMERA_PLAN.chance.from) (chance = attackDir(m, p.team)), (chanceAt = n);
    },
    // Ausschnitt für dieses Bild oder null (dem Ball folgen).
    shot(m) {
      if (!CAMERA_PLAN.on || !plan.on || !match) return null;
      const P = CAMERA_PLAN, { halfLength: hl, halfWidth: hw, goalHalfWidth: gw } = m.pitch, ball = { x: m.ball.pos.x, z: m.ball.pos.z - UP * m.ball.pos.y };
      if (m.phase === 'goal') {
        const p = since(goalAt) > P.goal.at && m.players.find((q) => q.mood === 'scorer');
        // Punkt darüber: Platz für den Schriftzug mit dem Torschützen, sonst liegt er auf seinem Gesicht.
        return p ? cover('goal', [p.pos, { x: p.pos.x, z: p.pos.z - 8 }], 5, 4) : null;
      }
      if (m.phase !== 'setpiece' && m.phase !== 'play') return null;
      const wait = m.setPiece && !m.setPiece.taken;
      if (cue && m.phase === 'setpiece') {
        const p = m.players.find((q) => q.id === cue.id);
        // Wechsel zum Anstoß: Der Neue steht schon auf seinem Platz, an der Linie ist nichts zu sehen.
        if (p && (cue.kind !== 'sub' || p.pos.z > hw - 2)) return cover(cue.kind, cue.kind === 'card' && m.referee ? [m.referee.pos, p.pos] : [p.pos], 5, 3);
      }
      const goalIn = (side) => [{ x: side * hl, z: -gw }, { x: side * hl, z: gw }];
      const kind = m.setPiece?.type;
      if ((kind === 'corner' || kind === 'freekick') && (wait || (m.ball.lastTouch === m.setPiece.takerId && since(takenAt) < (P[kind].hold * hl) / 52.5))) {
        const side = attackDir(m, m.setPiece.team);
        if (kind === 'corner') return cover(kind, [ball, { x: side * hl * 0.8, z: 0 }, ...goalIn(side)], 2, 1.5, SET_MIN);
        if (Math.hypot(hl - spot.x * side, spot.z) < hl * P.freekick.near) return cover(kind, [ball, ...goalIn(side)], 3, 1.5, SET_MIN);
      }
      return null;
    },
    // Führt die Kamera, wenn die Regie etwas zeigen will; false = dem Ball folgen.
    guide(rig, m, dt) {
      const s = m && !rig.intro && plan.shot(m), ball = m?.ball.pos;
      // Zurück zum Ball: Schnitt, sobald er nicht im Bild ist.
      const cut = !!m && s?.kind !== last && (s ? Math.hypot(s.x - rig.target.x, s.z - rig.target.z) > CAMERA_PLAN.cut : !rig.sees(ball.x, ball.z));
      last = s?.kind;
      if (cut) plan.cuts++;
      if (s) rig.frame(s, dt, cut);
      else if (cut) (rig.snap = true), (rig.zoomNow = 1);
      return !!s;
    },
  };
  return plan;
}
