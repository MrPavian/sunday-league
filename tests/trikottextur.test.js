// Trikottextur (render/player/atlas.js KitAtlas): Wer umgekleidet wird (Kapitänsbinde, Ersatztorwart), gibt seine Kachel zurück.
// Vorher war die Textur nach zwei Kapitänswechseln voll, view.sync brach ab, und das Spiel fror ein (2026-12-31).
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { MatchView } from '../src/render/MatchView.js';
import { KitAtlas } from '../src/render/PlayerModel.js';

beforeAll(() => {
  const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 64 : k === 'data' ? new Uint8ClampedArray(4 * 64 * 64) : el()), apply: () => el(), set: () => true });
  vi.stubGlobal('document', { createElement: () => el() });
});

describe('Trikottextur', () => {
  it('eine freie Kachel bekommt der Nächste, mehr als vorgesehen gibt es nicht', () => {
    const a = new KitAtlas({ shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' }, { capacity: 2 });
    expect([a.allocate(), a.allocate()]).toEqual([0, 1]);
    expect(() => a.allocate()).toThrow();
    a.release(0);
    expect(a.allocate()).toBe(0);
    expect(() => a.allocate()).toThrow();
  });

  it('die Kapitänsbinde wandert zwanzigmal, der Torwart wechselt mehrmals: das Bild läuft weiter', () => {
    for (const pitch of ['hinterhof', 'grossfeld']) {
      const m = createMatch({ seed: 4, pitch: PITCHES[pitch], human: false, aiCoach: false }), view = new MatchView(new THREE.Scene(), m), men = m.players.filter((p) => p.team === 0);
      for (let i = 0; i < 20; i++) {
        for (const p of men) delete p.captain;
        men[i % men.length].captain = true;
        if (i % 5 === 4) for (const p of men) p.role = p === men[(i / 5) | 0] ? 'gk' : 'fwd';
        view.sync(m, 1 / 60);
        const tiles = men.map((p) => `${p.role === 'gk'}|${view.models.get(p.id).cloth.tile}`);
        expect(new Set(tiles).size, `${pitch}, Wechsel ${i}`).toBe(men.length); // jeder hat seine eigene Kachel
      }
      view.dispose();
    }
  });
});
