// Vor dem Anpfiff (Roadmap 74 h, MOTION.prelude, render/prelude.js): Mannschaftskreis und Seitenwahl, dann laufen alle an ihre Plätze.
import { describe, expect, it } from 'vitest';
import { createPrelude, PRELUDE } from '../src/render/prelude.js';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

const DT = 1 / 60;
// Spielt die Szene ab (skip: Tippen nach so vielen Sekunden) und misst: Abstand zweier Figuren, größtes Tempo, Dauer, Ziel.
function play(venue, seed, skip = Infinity) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false }), before = JSON.stringify(m.players.map((p) => [p.pos, p.vel]));
  const pre = createPrelude(m), men = [...m.players.map((p) => ({ id: p.id, pos: p.pos })), ...(m.referee ? [{ id: 'schiri', pos: m.referee.pos }] : [])], last = new Map(), r = { near: 9, fast: 0, ready: 0, done: 0, kreis: 0, end: 0, gestures: new Set() };
  let t = 0;
  for (; !pre.done && t < 20; t += DT) {
    if (t >= skip) pre.skip();
    pre.update(DT);
    if (pre.ready) r.ready ||= t;
    const at = men.map(({ id, pos }) => {
      const o = pre.of(id, pos.x, pos.z, 0, DT);
      if (o) r.gestures.add(o.gesture);
      return o ? { id, x: o.x, z: o.z } : { id, x: pos.x, z: pos.z };
    });
    for (const a of at) {
      const w = last.get(a.id);
      if (w) r.fast = Math.max(r.fast, Math.hypot(a.x - w.x, a.z - w.z) / DT);
      last.set(a.id, a);
    }
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) r.near = Math.min(r.near, Math.hypot(at[i].x - at[j].x, at[i].z - at[j].z));
  }
  r.done = t;
  r.end = Math.max(...men.map(({ id, pos }) => Math.hypot(last.get(id).x - pos.x, last.get(id).z - pos.z)));
  expect(JSON.stringify(m.players.map((p) => [p.pos, p.vel]))).toBe(before);
  return r;
}

describe('Vor dem Anpfiff', () => {
  it.each(['hinterhof', 'parkplatz', 'halle', 'park', 'rasenplatz', 'sportplatz', 'grossfeld'])('%s: niemand steht im anderen, niemand springt, alle kommen an', (venue) => {
    for (const seed of [1, 2, 3]) {
      const r = play(venue, seed);
      expect(r.near, `Seed ${seed}`).toBeGreaterThan(0.4);
      expect(r.fast).toBeLessThan(PRELUDE.fast * 1.05);
      expect(r.end).toBeLessThan(0.02);
      expect(r.ready).toBeLessThan(PRELUDE.hold + 3.2); // so lange wartet der Anstoß höchstens
      expect([...r.gestures]).toEqual(expect.arrayContaining(['kreis', 'klatschen', 'handschlag']));
    }
  });

  it('Tippen überspringt: Sie laufen gleich los, ohne zu springen', () => {
    const all = play('grossfeld', 1), r = play('grossfeld', 1, 0.5);
    expect(r.ready).toBeLessThan(all.ready - 2);
    expect(r.fast).toBeLessThan(PRELUDE.fast * 1.05);
    expect(r.end).toBeLessThan(0.02);
  });
});
