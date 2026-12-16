// Körper folgt der Simulation (Folgeauftrag 7, render/MatchView.js BODY_SIM, render/player/animate.js leanLayer, miscLayer,
// controlLayer 'fuss'): Neigung nur aus der Geschwindigkeitsänderung der Simulation, Verspringer und flache Annahme nur aus Ereignissen.
import { describe, expect, it } from 'vitest';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';
import { BODY_SIM, bodyLean } from '../src/render/MatchView.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02, belly: 0.3, bald: false, beard: true };
const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const base = { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', speed: 4 };

const pose = (o) => {
  const m = createPlayerModel(look, kit);
  const r = createPlayerModel(look, kit);
  animatePlayer(r, base);
  animatePlayer(m, { ...base, ...o });
  for (const b of Object.values(m.bones)) for (const v of [b.rotation.x, b.rotation.y, b.rotation.z, b.position.y]) expect(Number.isFinite(v)).toBe(true);
  return { m: m.bones, r: r.bones };
};

// Läufer mit Blick nach +z; Geschwindigkeit je Bild vorgeben, Neigung nach n Bildern ablesen.
const lean = (vels, yaw = 0) => {
  const m = {}, o = {};
  const p = { vel: { x: 0, z: 0 }, state: 'normal' };
  for (const [x, z] of vels) {
    p.vel.x = x;
    p.vel.z = z;
    bodyLean(m, p, yaw, 1 / 60, o);
  }
  return o;
};
const ramp = (n, ax, az) => Array.from({ length: n }, (_, i) => [(ax * i) / 60, (az * i) / 60]);

describe('Körper folgt der Simulation', () => {
  it('ist eingeschaltet (Nutzerentscheid 2026-12-16)', () => {
    expect(BODY_SIM.lean).toBe(true);
    expect(BODY_SIM.misc).toBe(true);
    expect(BODY_SIM.foot).toBe(true);
  });

  it('Antritt: Vorlage, Bremsen: Rücklage, gleichmäßiges Tempo: keine Neigung', () => {
    expect(lean(ramp(40, 0, 6)).lean).toBeGreaterThan(0.05);
    expect(lean(ramp(40, 0, -6)).lean).toBeLessThan(-0.05);
    const steady = lean(Array.from({ length: 40 }, () => [0, 5]));
    expect(steady.lean).toBeCloseTo(0, 10);
    expect(steady.roll).toBeCloseTo(0, 10);
  });

  it('kleine Tempo-Korrekturen der KI bleiben unter der Totzone', () => {
    const o = lean(ramp(40, 0, BODY_SIM.leanDz * 0.9));
    expect(o.lean).toBeCloseTo(0, 10);
  });

  it('Kurvenlauf: Neigung zur Seite der Beschleunigung, Vorzeichen gespiegelt', () => {
    const a = lean(ramp(40, 6, 0)).roll;
    const b = lean(ramp(40, -6, 0)).roll;
    expect(Math.abs(a)).toBeGreaterThan(0.05);
    expect(Math.sign(a)).toBe(-Math.sign(b));
  });

  it('Versetzen bei Standards (Tempo-Sprung) zählt nicht', () => {
    expect(lean([[0, 0], [0, 8]]).lean).toBeCloseTo(0, 10);
  });

  it('Pose: Vorlage kippt den Oberkörper nach vorn, Kurvenlage seitlich', () => {
    const f = pose({ lean: 0.2 });
    expect(f.m.spine.rotation.x).toBeCloseTo(f.r.spine.rotation.x + 0.2, 5);
    const s = pose({ roll: 0.15 });
    expect(s.m.spine.rotation.z).toBeCloseTo(s.r.spine.rotation.z + 0.15, 5);
  });

  it('Verspringer: Oberkörper zurück, Arme raus; unter dem Fuß: Blick nach unten', () => {
    const v = pose({ misc: { t: 0.4, side: 1, under: false } });
    expect(v.m.spine.rotation.x).toBeLessThan(v.r.spine.rotation.x - 0.1);
    expect(v.m.upperArmR.rotation.z).toBeGreaterThan(0.5);
    const u = pose({ misc: { t: 0.4, side: -1, under: true } });
    expect(u.m.head.rotation.x).toBeGreaterThan(u.r.head.rotation.x + 0.2);
  });

  it('flache Annahme: Fuß dem Ball entgegen, Blick zum Ball', () => {
    const c = pose({ ctrl: { kind: 'fuss', t: 0.4, side: 1 } });
    expect(c.m.upperLegR.rotation.x).toBeLessThan(-0.3);
    expect(c.m.head.rotation.x).toBeGreaterThan(c.r.head.rotation.x + 0.2);
  });
});
