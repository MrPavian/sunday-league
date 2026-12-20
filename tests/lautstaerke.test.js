// Getrennte Lautstärke (audio/Sound.js, Barrierefreiheit ROADMAP 58): Effekte, Musik, Stadionsprecher einzeln; ungültige Werte
// (Klick auf den Regler ohne Wert) ändern nichts.
import { beforeEach, describe, expect, it } from 'vitest';

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.window ??= { addEventListener() {} };
const { LEVEL_KINDS, Sound } = await import('../src/audio/Sound.js');
const { Music } = await import('../src/audio/Music.js');

beforeEach(() => store.clear());

describe('Getrennte Lautstärke', () => {
  it('drei Regler, gemerkt und beim nächsten Start wieder da; ungültige Werte werden ignoriert', () => {
    expect(LEVEL_KINDS).toEqual(['fx', 'music', 'speech']);
    const a = new Sound();
    a.setLevel('music', 0.4);
    a.setLevel('speech', 0);
    a.setLevel('fx', Number.NaN);
    a.setLevel('gibtsnicht', 0.5);
    a.setVolume(Number.NaN);
    expect(a.levels).toEqual({ fx: 1, music: 0.4, speech: 0 });
    expect(a.volume).toBe(0.8);
    const b = new Sound();
    expect(b.levels).toEqual({ fx: 1, music: 0.4, speech: 0 });
  });

  it('die Musik folgt ihrem Regler (Grundpegel 0,35)', () => {
    const s = new Sound();
    const m = new Music(s);
    expect(m.level()).toBeCloseTo(0.35);
    s.setLevel('music', 0.5);
    expect(m.level()).toBeCloseTo(0.175);
  });
});
