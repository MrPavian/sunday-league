// Kameraregie (src/render/cameraplan.js): zeigt Ecke, Jubel, Karte und Wechsel, verliert den Ball nicht und ändert das Spiel nicht.
import { describe, expect, it } from 'vitest';
import { CameraRig } from '../src/render/CameraRig.js';
import { createCameraPlan } from '../src/render/cameraplan.js';
import { crowdMood } from '../src/render/mood.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';

const SCREENS = { quer: [640, 360], hoch: [360, 780] };
// Spiel mit Kamera, die ersten steps Schritte (30 Bilder/s): seen(kind, m, rig, screen) nach jedem Bild.
function film(pitch, seed, view, steps, seen) {
  const m = createMatch({ seed, pitch: PITCHES[pitch], human: false });
  const bounds = { x: m.pitch.halfLength + 5, z: m.pitch.halfWidth * 0.35 };
  const cams = Object.entries(SCREENS).map(([screen, [w, h]]) => {
    const rig = new CameraRig({ viewHeight: view, viewHeightPortrait: view });
    rig.depth = m.pitch.halfWidth;
    rig.resize(w, h);
    return { screen, rig, plan: createCameraPlan() };
  });
  for (let k = 0; m.phase !== 'ended' && k < steps; k++) {
    stepMatch(m, undefined, 1 / 60);
    for (const c of cams) c.plan.feed(m);
    m.events.length = 0;
    if (k % 2) continue;
    const focus = crowdMood(m).focus, last = m.players.find((p) => p.id === m.ball.lastTouch), ball = m.ball;
    for (const { screen, rig, plan } of cams) {
      const led = plan.guide(rig, focus ? null : m, 1 / 30);
      if (!led) {
        const { zoom, rate } = plan.near(m);
        rig.setZoom(focus?.zoom ?? zoom, rate);
        rig.follow((focus ?? ball.pos).x, (focus ?? ball.pos).z, 1 / 30, bounds, last ? attackDir(m, last.team) : 0, view > 16 ? 0.4 : 0, ball.vel.x);
      }
      seen(led ? plan.shot(m).kind : null, m, rig, screen);
    }
  }
  return m;
}

describe('Kameraregie', () => {
  // Startwert 6 statt 4 (Großfeld) und 3 (Park): Mit dem Aufstellen (lineup.js) braucht der Test ein Spiel, in dem Tor und Ecke früh fallen.
  it.each([['grossfeld', 6, 19, 5000], ['park', 6, 12.5, 16000]])('%s: zeigt Schützen und Ecken, der Ball bleibt im Bild', (pitch, seed, view, steps) => {
    const kinds = new Set(), live = { quer: 0, hoch: 0 }, lost = { quer: 0, hoch: 0 }, wrong = [];
    film(pitch, seed, view, steps, (kind, m, rig, screen) => {
      if (kind) kinds.add(kind);
      const see = (p) => rig.sees(p.x, p.z);
      // Jubel: kurz vor dem Anstoß steht der Torschütze im Bild.
      if (kind === 'goal' && m.phaseTimer < 0.5 && !see(m.players.find((p) => p.mood === 'scorer').pos)) wrong.push('Schütze nicht im Bild');
      if (kind === 'corner' && m.phase === 'play' && !m.setPiece.taken) {
        if (!see(m.ball.pos)) wrong.push(`Ecke ${screen}: Ball nicht im Bild`);
        if (screen === 'quer' && !see({ x: attackDir(m, m.setPiece.team) * m.pitch.halfLength, z: 0 })) wrong.push('Ecke: Tor nicht im Bild');
      }
      // Kurze Schnitte nur, solange der Ball ruht.
      if (['card', 'sub', 'miss'].includes(kind) && m.phase !== 'setpiece') wrong.push(`${kind} bei laufendem Ball`);
      if (m.phase === 'play' && m.setPiece?.taken !== false) {
        live[screen]++;
        if (!see(m.ball.pos)) lost[screen]++;
      }
    });
    expect([...new Set(wrong)]).toEqual([]);
    expect([...kinds]).toEqual(expect.arrayContaining(['goal', 'corner']));
    for (const s of Object.keys(SCREENS)) expect(lost[s] / live[s], s).toBeLessThan(0.02);
  });

  it('ändert den Spielstand nicht, ausgeschaltet folgt die Kamera nur dem Ball', () => {
    const m = createMatch({ seed: 5, pitch: PITCHES.park, human: false });
    const plan = createCameraPlan(), rig = new CameraRig({ viewHeight: 12.5 });
    rig.resize(640, 360);
    for (let k = 0; k < 3000; k++) {
      stepMatch(m, undefined, 1 / 60);
      const before = k % 50 ? null : JSON.stringify(m);
      plan.feed(m);
      plan.guide(rig, m, 1 / 60);
      if (before) expect(JSON.stringify(m)).toBe(before);
      plan.on = false;
      expect([plan.shot(m), plan.near(m)]).toEqual([null, null]);
      plan.on = true;
      m.events.length = 0;
    }
  });
});
